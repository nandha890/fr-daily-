import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  ShieldCheck,
  AlertCircle,
  Eye,
  Building2,
  ExternalLink,
  Plus,
  Megaphone,
  Trash2,
  Clock,
  Play,
  Square,
  MapPin,
  RefreshCw,
  Briefcase,
  CalendarCheck,
  Wallet,
  MessageSquareWarning,
  TrendingUp,
  GraduationCap,
  FileText,
  UserMinus
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { clientApi } from '../../../services/api';
import { clientEmployeeService, ClientAttendanceRecord } from '../../../services/clientEmployeeService';
import {
  GeofenceConfig,
  DEFAULT_GEOFENCE_CONFIG,
  verifyGeofenceForPunch,
  formatWorkedDuration,
  getCurrentGpsPosition,
  resolveLiveLocationLabel,
  saveCapturedLoginLocation,
  getCachedLoginLocation
} from '../../../utils/geofence';
import { formatDateWithWeekday, formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

interface ApprovalRequest {
  id: string;
  type: string;
  dotColor: string;
  requester: string;
  department: string;
  details: string;
  submitted: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

interface Announcement {
  id: string;
  title: string;
  author: string;
  audience: string;
  timeAgo: string;
  views: number;
  iconBg: string;
}

const APPROVALS_STORAGE_KEY = 'frdaily_client_approvals';
const ANNOUNCEMENTS_STORAGE_KEY = 'frdaily_client_announcements';

const DEFAULT_APPROVALS: ApprovalRequest[] = [
  {
    id: 'app-001',
    type: 'Festival Leave Request',
    dotColor: 'bg-amber-500',
    requester: 'Rahul Sharma',
    department: 'Engineering & Tech',
    details: '3 days leave requested for Diwali Festival family celebration (Nov 13 - Nov 15)',
    submitted: 'Today, 10:30 AM',
    status: 'PENDING',
  },
  {
    id: 'app-002',
    type: 'New Asset Request',
    dotColor: 'bg-blue-500',
    requester: 'Priya Verma',
    department: 'Product & Design',
    details: 'External 4K Monitor and ergonomic setup requested for design workstation',
    submitted: 'Yesterday, 04:15 PM',
    status: 'PENDING',
  },
];

const DEFAULT_FESTIVAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-001',
    title: '🪔 Diwali Festival Holidays — Office closed on Nov 13 & 14 (Paid Leaves)',
    author: 'HR & People Team',
    audience: 'All Employees',
    timeAgo: 'Today',
    views: 45,
    iconBg: 'bg-amber-100 text-amber-700',
  },
  {
    id: 'ann-002',
    title: '🎉 Harvest Festival & Sweet Distribution — Celebration this Friday at 4 PM',
    author: 'Culture Committee',
    audience: 'All Employees',
    timeAgo: 'Yesterday',
    views: 68,
    iconBg: 'bg-emerald-100 text-emerald-700',
  },
  {
    id: 'ann-003',
    title: '📅 Annual Festival Leave Calendar 2026-2027 is now published',
    author: 'Operations Team',
    audience: 'All Employees',
    timeAgo: '3 days ago',
    views: 92,
    iconBg: 'bg-blue-100 text-blue-700',
  },
];

export const ClientDashboardPage: React.FC = () => {
  const dateFmt = useDateFormat();
  // Current logged in user info
  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson ? JSON.parse(userJson) : null;
  const tenantSlug = localStorage.getItem('frdaily_tenant') || user?.tenantId || 'nandha-org';
  
  // Format Company Name nicely
  const companyName =
    tenantSlug === 'nandha-org' || tenantSlug === 'acme'
      ? 'Nandha Logistics'
      : tenantSlug.includes(' ')
      ? tenantSlug
      : tenantSlug.charAt(0).toUpperCase() + tenantSlug.slice(1) + ' Logistics';

  const userFullName = user?.fullName || 'Nandha Mancha';
  const userFirstName = userFullName.split(' ')[0] || 'Nandha';
  const rawRoles: string[] = Array.isArray(user?.roles) ? user.roles : [];
  const isSuperAdmin = rawRoles.includes('CLIENT_SUPER_ADMIN') || rawRoles.includes('ROLE_CLIENT_SUPER_ADMIN');
  const isManager = rawRoles.includes('CLIENT_RM2') || rawRoles.includes('ROLE_CLIENT_RM2');
  const isReportingManager = rawRoles.includes('CLIENT_RM1') || rawRoles.includes('ROLE_CLIENT_RM1');
  const isHr = !isManager && !isReportingManager && (rawRoles.includes('CLIENT_HR') || rawRoles.includes('ROLE_CLIENT_HR'));
  const userRole = isSuperAdmin
    ? 'Client Super Admin'
    : isManager
    ? 'Manager'
    : isReportingManager
    ? 'Reporting Manager'
    : isHr
    ? 'HR Manager'
    : rawRoles[0]?.replace('ROLE_', '').replace('CLIENT_', '').replace('_', ' ') || 'Client Admin';

  const reportingHierarchySummary = isSuperAdmin
    ? 'Top Authority • Managers, Reporting Managers & all employees report under you.'
    : isManager
    ? `Reports to: ${user?.reportingManagerName || 'Nandha Mancha'} (Client Super Admin) • Supervises Reporting Managers & Employees (Final Leave & Team Authority).`
    : isReportingManager
    ? `Reports to: ${user?.reportingManagerName || 'Vikram Rao'} (Manager) • Direct Supervisor for Employees (Level-1 Leave Approval & Daily Tasks).`
    : isHr
    ? `Reports to: ${user?.reportingManagerName || 'Nandha Mancha'} (Client Super Admin) • Full Access to All 9 HR Operations Modules.`
    : 'Organization Management Workspace';

  // Live real-time clock
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Real-time Employee & Attendance Counts
  const [employeeCount, setEmployeeCount] = useState<number>(1);
  const [activeTodayCount, setActiveTodayCount] = useState<number>(1);

  // ---------------------------------------------------------------------------
  // Admin / Manager Live Clock-In State (1 Punch Per Day + Geofence)
  // ---------------------------------------------------------------------------
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [todayRecord, setTodayRecord] = useState<ClientAttendanceRecord | null>(null);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [adminLocation, setAdminLocation] = useState('Detecting live device GPS location...');
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);
  const [geofenceConfig, setGeofenceConfig] = useState<GeofenceConfig>(DEFAULT_GEOFENCE_CONFIG);
  const [geofenceError, setGeofenceError] = useState<string | null>(null);

  const detectLiveDeviceLocation = async (_cfg?: GeofenceConfig) => {
    setDetectingLocation(true);
    try {
      const gps = await getCurrentGpsPosition();
      const label = await resolveLiveLocationLabel(gps.latitude, gps.longitude);
      saveCapturedLoginLocation({
        label,
        latitude: gps.latitude,
        longitude: gps.longitude,
        capturedAt: new Date().toISOString(),
      });
      setAdminLocation(label);
      setGeofenceError(null);
    } catch (err: any) {
      const cached = getCachedLoginLocation();
      if (cached?.label) {
        setAdminLocation(cached.label);
        setGeofenceError(null);
      } else {
        setAdminLocation('Live GPS unavailable — enable location permission');
        setGeofenceError(err?.message || 'Please allow Location access on your phone/browser.');
      }
    } finally {
      setDetectingLocation(false);
    }
  };

  // Restore shift session from Backend + MongoDB (and local cache)
  useEffect(() => {
    const empCode = user?.employeeId || 'EMP-ADM-01';
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

    clientApi
      .getGeofenceConfig()
      .then((res) => {
        const cfg = res.data?.data || DEFAULT_GEOFENCE_CONFIG;
        setGeofenceConfig(cfg);
        detectLiveDeviceLocation(cfg);
      })
      .catch(() => {
        detectLiveDeviceLocation(DEFAULT_GEOFENCE_CONFIG);
      });

    clientApi
      .getTodayAttendance()
      .then((res) => {
        const b = res.data?.data;
        if (b) {
          const formatInstant = (iso?: string | null) =>
            iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
          const isDone = Boolean(b.clockOut);
          const startMs = b.clockIn ? new Date(b.clockIn).getTime() : Date.now();
          const mapped: ClientAttendanceRecord = {
            id: b.id,
            employeeId: b.employeeId || empCode,
            employeeName: userFullName,
            department: user?.department || 'Management',
            date: b.date || todayStr,
            loginTime: formatInstant(b.clockIn),
            logoutTime: formatInstant(b.clockOut),
            clockInTimestamp: startMs,
            clockOutTimestamp: b.clockOut ? new Date(b.clockOut).getTime() : undefined,
            durationMinutes: b.durationMinutes ?? null,
            status: isDone ? 'COMPLETED' : 'LOGGED_IN',
            location: b.location || adminLocation,
            clockOutLocation: b.clockOutLocation ?? undefined,
            clockInLatitude: b.clockInLatitude ?? undefined,
            clockInLongitude: b.clockInLongitude ?? undefined,
            clockOutLatitude: b.clockOutLatitude ?? undefined,
            clockOutLongitude: b.clockOutLongitude ?? undefined,
            notes: b.notes || '',
            distanceFromOfficeMeters: b.distanceFromOfficeMeters ?? undefined,
            geofenceVerified: b.geofenceVerified ?? undefined,
          };
          setTodayRecord(mapped);
          setIsClockedIn(!isDone);
          if (!isDone) {
            setSessionStartTime(startMs);
            setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
          }
          return;
        }

        // Server responded cleanly with no active punch today — clear stale local cache
        clientEmployeeService.clearAttendanceForEmployeeDate(empCode, todayStr);
        setTodayRecord(null);
        setIsClockedIn(false);
      })
      .catch(() => {
        const localRec = clientEmployeeService
          .getAttendanceRecords()
          .find((r) => r.employeeId === empCode && r.date === todayStr);
        if (localRec) {
          setTodayRecord(localRec);
          const active = localRec.status === 'LOGGED_IN' && !localRec.logoutTime;
          setIsClockedIn(active);
          if (active && localRec.clockInTimestamp) {
            setSessionStartTime(localRec.clockInTimestamp);
            setElapsedSeconds(Math.max(0, Math.floor((Date.now() - localRec.clockInTimestamp) / 1000)));
          }
        }
      });
  }, [user?.employeeId]);

  // Timer interval while clocked in
  useEffect(() => {
    let interval: any = null;
    if (isClockedIn && sessionStartTime) {
      interval = setInterval(() => {
        setElapsedSeconds(Math.floor((Date.now() - sessionStartTime) / 1000));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isClockedIn, sessionStartTime]);

  const formatLiveDuration = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  };

  const handleAdminClockIn = async () => {
    if (isClockedIn || todayRecord?.logoutTime) {
      toast.error('Only 1 clock-in is allowed per calendar day.');
      return;
    }

    setPunchLoading(true);
    setGeofenceError(null);
    try {
      const geoCheck = await verifyGeofenceForPunch(geofenceConfig);
      if (!geoCheck.allowed) {
        const msg = geoCheck.error || 'Outside office geofence. Clock-in blocked.';
        setGeofenceError(msg);
        toast.error(msg);
        setPunchLoading(false);
        return;
      }

      let startMs = Date.now();
      let timeStr = new Date(startMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      let dbId: string | undefined;
      const liveLocLabel =
        geoCheck.cachedLabel ||
        (geoCheck.latitude !== undefined && geoCheck.longitude !== undefined
          ? await resolveLiveLocationLabel(geoCheck.latitude, geoCheck.longitude)
          : getCachedLoginLocation()?.label || adminLocation);
      setAdminLocation(liveLocLabel);
      let savedLocation = liveLocLabel;
      let serverGeoStatus: string | undefined;
      let serverGeoVerified: boolean | undefined;

      try {
        const res = await clientApi.clockIn({
          location: liveLocLabel,
          notes: `Active shift (${userRole})`,
          latitude: geoCheck.latitude,
          longitude: geoCheck.longitude,
        });
        const data = res.data?.data;
        if (data) {
          dbId = data.id;
          if (data.location) savedLocation = data.location;
          if (data.clockIn) {
            startMs = new Date(data.clockIn).getTime();
            timeStr = new Date(startMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          }
          serverGeoStatus = data.geofenceStatus ?? undefined;
          serverGeoVerified = data.geofenceVerified ?? undefined;
        }
      } catch (apiErr: any) {
        const msg =
          apiErr?.response?.data?.message ||
          'Could not reach server to save your clock-in. Please try again.';
        setGeofenceError(msg);
        toast.error(msg);
        setPunchLoading(false);
        return;
      }

      const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
      const rec = clientEmployeeService.recordAttendance({
        id: dbId,
        employeeId: user?.employeeId || 'EMP-ADM-01',
        employeeName: userFullName || 'Nandha Mancha',
        department: user?.department || 'Management',
        date: todayStr,
        loginTime: timeStr,
        logoutTime: null,
        clockInTimestamp: startMs,
        durationMinutes: null,
        status: 'LOGGED_IN',
        location: savedLocation,
        clockInLatitude: geoCheck.latitude,
        clockInLongitude: geoCheck.longitude,
        notes: `Active shift (${userRole})`,
        distanceFromOfficeMeters: geoCheck.distanceMeters,
        geofenceVerified: serverGeoVerified,
        geofenceStatus: serverGeoStatus,
      });

      setTodayRecord(rec);
      setIsClockedIn(true);
      setSessionStartTime(startMs);
      setElapsedSeconds(0);
      toast.success(`Clocked in at ${timeStr}. Only 1 login is allowed today.`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not clock in.');
    } finally {
      setPunchLoading(false);
    }
  };

  const handleAdminClockOut = async () => {
    if (!isClockedIn || todayRecord?.logoutTime) {
      toast.error('Only 1 clock-out is allowed per calendar day.');
      return;
    }

    setPunchLoading(true);
    setGeofenceError(null);
    try {
      const geoCheck = await verifyGeofenceForPunch(geofenceConfig);
      if (!geoCheck.allowed) {
        const msg = geoCheck.error || 'Outside office geofence. Clock-out blocked.';
        setGeofenceError(msg);
        toast.error(msg);
        setPunchLoading(false);
        return;
      }

      const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
      const now = new Date();
      let timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const startMs = sessionStartTime || todayRecord?.clockInTimestamp || now.getTime();
      let durMins = Math.max(1, Math.round((now.getTime() - startMs) / 60000));
      const liveOutLabel =
        geoCheck.cachedLabel ||
        (geoCheck.latitude !== undefined && geoCheck.longitude !== undefined
          ? await resolveLiveLocationLabel(geoCheck.latitude, geoCheck.longitude)
          : getCachedLoginLocation()?.label || todayRecord?.location || adminLocation);
      let savedOutLoc = liveOutLabel;
      let savedLoginLoc = todayRecord?.location || adminLocation;

      try {
        const res = await clientApi.clockOut({
          location: liveOutLabel,
          notes: `Shift completed (${formatWorkedDuration(durMins)})`,
          latitude: geoCheck.latitude,
          longitude: geoCheck.longitude,
        });
        const data = res.data?.data;
        if (data) {
          if (data.clockOut) {
            timeStr = new Date(data.clockOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          }
          if (typeof data.durationMinutes === 'number') {
            durMins = data.durationMinutes;
          }
          if (data.location) savedLoginLoc = data.location;
          if (data.clockOutLocation) savedOutLoc = data.clockOutLocation;
        }
      } catch (apiErr: any) {
        const rawMsg = apiErr?.response?.data?.message || '';
        const empCode = user?.employeeId || 'EMP-ADM-01';
        if (rawMsg.toLowerCase().includes('no clock-in record found')) {
          clientEmployeeService.clearAttendanceForEmployeeDate(empCode, todayStr);
          setTodayRecord(null);
          setIsClockedIn(false);
          setSessionStartTime(null);
          setElapsedSeconds(0);
          const resetMsg = 'Your earlier clock-in was only cached locally. Status reset — please click Clock In again.';
          setGeofenceError(resetMsg);
          toast.error(resetMsg);
          setPunchLoading(false);
          return;
        }
        const msg = rawMsg || 'Could not reach server to save your clock-out. Please try again.';
        setGeofenceError(msg);
        toast.error(msg);
        setPunchLoading(false);
        return;
      }

      const rec = clientEmployeeService.recordAttendance({
        employeeId: user?.employeeId || 'EMP-ADM-01',
        employeeName: userFullName || 'Nandha Mancha',
        department: user?.department || 'Management',
        date: todayStr,
        loginTime: todayRecord?.loginTime || new Date(startMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        logoutTime: timeStr,
        clockInTimestamp: startMs,
        clockOutTimestamp: now.getTime(),
        durationMinutes: durMins,
        status: 'COMPLETED',
        location: savedLoginLoc,
        clockOutLocation: savedOutLoc,
        clockOutLatitude: geoCheck.latitude,
        clockOutLongitude: geoCheck.longitude,
        notes: `Shift completed (${formatWorkedDuration(durMins)})`,
      });

      setTodayRecord(rec);
      setIsClockedIn(false);
      setSessionStartTime(null);
      setElapsedSeconds(0);
      toast.success(`Clocked out at ${timeStr}. Total worked: ${formatWorkedDuration(durMins)}.`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not clock out.');
    } finally {
      setPunchLoading(false);
    }
  };

  useEffect(() => {
    clientApi.getEmployees()
      .then((res) => {
        if (res.data.data && Array.isArray(res.data.data)) {
          setTeamStaff(res.data.data);
          const count = res.data.data.length;
          setEmployeeCount(count > 0 ? count : 1);
        }
      })
      .catch(() => setEmployeeCount(1));

    clientApi.getAllTasks().then((res) => {
      if (Array.isArray(res.data?.data)) setTeamTasks(res.data.data);
    }).catch(() => {});

    clientApi.getAllAttendanceLogs().then((res) => {
      if (Array.isArray(res.data?.data)) {
        setTeamAttendance(res.data.data);
        const todayDate = new Date().toISOString().split('T')[0];
        const activeCount = res.data.data.filter((r: any) => r.date === todayDate).length;
        setActiveTodayCount(activeCount > 0 ? activeCount : 1);
      }
    }).catch(() => {
      const isClocked = localStorage.getItem('frdaily_work_login_start');
      setActiveTodayCount(isClocked ? 1 : 1);
    });

    clientApi.getAllLeaves().then((res) => {
      if (Array.isArray(res.data?.data)) setTeamLeaves(res.data.data);
    }).catch(() => {});
  }, []);

  const [teamStaff, setTeamStaff] = useState<any[]>([]);
  const [teamTasks, setTeamTasks] = useState<any[]>([]);
  const [teamAttendance, setTeamAttendance] = useState<any[]>([]);
  const [teamLeaves, setTeamLeaves] = useState<any[]>([]);

  const reloadOversight = () => {
    clientApi.getAllLeaves().then((res) => {
      if (Array.isArray(res.data?.data)) setTeamLeaves(res.data.data);
    }).catch(() => {});
    clientApi.getAllTasks().then((res) => {
      if (Array.isArray(res.data?.data)) setTeamTasks(res.data.data);
    }).catch(() => {});
    clientApi.getAllAttendanceLogs().then((res) => {
      if (Array.isArray(res.data?.data)) setTeamAttendance(res.data.data);
    }).catch(() => {});
  };

  const handleDashboardAuditRm = async (leaveId: string, action: 'ACKNOWLEDGE' | 'FLAG') => {
    try {
      const notes =
        action === 'FLAG'
          ? window.prompt('Question or note for Reporting Manager:') || 'Please explain this approval.'
          : 'Acknowledged by Manager';
      await clientApi.auditRmLeave(leaveId, action, notes);
      toast.success(action === 'ACKNOWLEDGE' ? 'RM explanation acknowledged.' : 'Question sent to Reporting Manager.');
      reloadOversight();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update RM audit.');
    }
  };

  // Real-time Approval Requests with 2 default mock pending items
  const [approvals, setApprovals] = useState<ApprovalRequest[]>(() => {
    try {
      const saved = localStorage.getItem(APPROVALS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback
    }
    localStorage.setItem(APPROVALS_STORAGE_KEY, JSON.stringify(DEFAULT_APPROVALS));
    return DEFAULT_APPROVALS;
  });

  // Real-time Announcements with default festival leaves mock data in simple English
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => {
    try {
      const saved = localStorage.getItem(ANNOUNCEMENTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback
    }
    localStorage.setItem(ANNOUNCEMENTS_STORAGE_KEY, JSON.stringify(DEFAULT_FESTIVAL_ANNOUNCEMENTS));
    return DEFAULT_FESTIVAL_ANNOUNCEMENTS;
  });

  // Form State for new notice
  const [newNoticeTitle, setNewNoticeTitle] = useState('');
  const [newNoticeAudience, setNewNoticeAudience] = useState('All Employees');
  const [isWriteNoticeModalOpen, setIsWriteNoticeModalOpen] = useState(false);

  // Review Modal State
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRequest | null>(null);

  const handleDeleteAnnouncement = (id: string) => {
    const updated = announcements.filter((a) => a.id !== id);
    setAnnouncements(updated);
    localStorage.setItem(ANNOUNCEMENTS_STORAGE_KEY, JSON.stringify(updated));
    toast.success('Announcement removed.');
  };

  // Quick Post Notice handler (Saves in real-time)
  const handlePublishNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoticeTitle.trim()) {
      toast.warning('Please enter a notice headline first.');
      return;
    }
    const created: Announcement = {
      id: `ANN-${Date.now()}`,
      title: newNoticeTitle.trim(),
      author: userFirstName || 'Client Admin',
      audience: newNoticeAudience,
      timeAgo: 'Just now',
      views: 1,
      iconBg: 'bg-blue-100 text-blue-600',
    };
    const updated = [created, ...announcements];
    setAnnouncements(updated);
    localStorage.setItem(ANNOUNCEMENTS_STORAGE_KEY, JSON.stringify(updated));
    setNewNoticeTitle('');
    setIsWriteNoticeModalOpen(false);
    toast.success('Company announcement published successfully!');
  };

  // Review Actions
  const handleApprove = (id: string) => {
    const updated = approvals.filter((a) => a.id !== id);
    setApprovals(updated);
    localStorage.setItem(APPROVALS_STORAGE_KEY, JSON.stringify(updated));
    setSelectedApproval(null);
    toast.success('Request approved successfully!');
  };

  const handleReject = (id: string) => {
    const updated = approvals.filter((a) => a.id !== id);
    setApprovals(updated);
    localStorage.setItem(APPROVALS_STORAGE_KEY, JSON.stringify(updated));
    setSelectedApproval(null);
    toast.info('Request marked as rejected.');
  };

  const pendingCount = approvals.length;

  return (
    <div className="space-y-6">
      {/* =========================================================================
          1. GREETING & STATUS BANNER
          ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200/80 text-blue-600 flex items-center justify-center shrink-0 shadow-2xs">
            <span className="text-2xl">👋</span>
          </div>
          <div>
            <div className="flex items-center space-x-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Good morning, {userFirstName}
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200">
                {userRole}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center text-slate-700 font-semibold">
                <Building2 className="w-3.5 h-3.5 mr-1 text-slate-400" />
                {companyName}
              </span>
              <span>&bull;</span>
              <span>
                {formatDateWithWeekday(currentTime, dateFmt)}
              </span>
              <span>&bull;</span>
              <span>
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </p>
            <p className="text-[11px] text-blue-700 font-semibold mt-1">
              {reportingHierarchySummary}
            </p>
          </div>
        </div>

        {/* Right Action Pills */}
        <div className="flex items-center space-x-2.5 sm:self-center">
          <div className="flex items-center space-x-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700">
            <span className={`w-2 h-2 rounded-full ${isClockedIn ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
            <span>{isClockedIn ? 'You are Clocked In' : 'You are Offline'}</span>
            <span className="text-slate-300">|</span>
            <span className={isClockedIn ? 'text-emerald-700 font-bold font-mono' : 'text-slate-500 font-medium'}>
              {isClockedIn ? formatLiveDuration(elapsedSeconds) : 'Shift Inactive'}
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          ADMIN LIVE CLOCK-IN CARD (ONLY ON CLIENT OVERVIEW)
          ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-5 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white mb-1">
                Admin Shift Punch
              </span>
              <h2 className="text-lg font-bold text-white tracking-tight">Your Daily Clock-In / Clock-Out</h2>
              <p className="text-xs text-blue-100">
                Start your working hours with one click. Your hours will be saved automatically.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 bg-white/10 px-4 py-2.5 rounded-xl border border-white/20 shrink-0 self-start md:self-auto">
            <Clock className="w-5 h-5 text-blue-200" />
            <div>
              <div className="text-lg font-black font-mono tracking-wider">
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
              <div className="text-[11px] text-blue-100">
                {formatDateWithWeekday(currentTime, dateFmt)}
              </div>
            </div>
          </div>
        </div>

        <div className="p-5">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            {/* Status and timer */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Current Shift Status &bull; 1 Login / 1 Logout Per Day
              </div>
              <div className="flex items-center space-x-3 flex-wrap gap-y-2">
                <span
                  className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-bold ${
                    isClockedIn
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : todayRecord?.logoutTime
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isClockedIn ? 'bg-emerald-500 animate-pulse' : todayRecord?.logoutTime ? 'bg-blue-600' : 'bg-slate-400'
                    }`}
                  />
                  <span>
                    {isClockedIn
                      ? `Working Now (Since ${todayRecord?.loginTime || '--'})`
                      : todayRecord?.logoutTime
                      ? `Completed (${todayRecord.loginTime} - ${todayRecord.logoutTime} • ${formatWorkedDuration(todayRecord.durationMinutes)})`
                      : 'Offline (Not Clocked In Yet)'}
                  </span>
                </span>

                {isClockedIn && (
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold font-mono">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span>Time Worked: {formatLiveDuration(elapsedSeconds)}</span>
                  </div>
                )}
              </div>
              {geofenceError && (
                <div className="mt-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                  {geofenceError}
                </div>
              )}
            </div>

            {/* Live GPS location & Punch button */}
            <div className="flex flex-col sm:flex-row sm:items-end gap-3 w-full md:w-auto">
              <div className="flex-1 md:min-w-[260px]">
                <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    <span>Live Working Location (Auto-Saved)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => detectLiveDeviceLocation(geofenceConfig)}
                    disabled={detectingLocation}
                    className="inline-flex items-center space-x-1 text-[10px] font-bold text-blue-600 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${detectingLocation ? 'animate-spin' : ''}`} />
                    <span>{detectingLocation ? 'Locating...' : 'Refresh GPS'}</span>
                  </button>
                </label>
                <div className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 font-medium text-slate-800 flex items-center justify-between gap-2">
                  <span className="truncate">{todayRecord?.location || adminLocation}</span>
                </div>
              </div>

              {!isClockedIn && !todayRecord?.logoutTime ? (
                <button
                  onClick={handleAdminClockIn}
                  disabled={punchLoading}
                  className="inline-flex items-center space-x-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>{punchLoading ? 'Checking GPS...' : 'Clock In Now'}</span>
                </button>
              ) : isClockedIn && !todayRecord?.logoutTime ? (
                <button
                  onClick={handleAdminClockOut}
                  disabled={punchLoading}
                  className="inline-flex items-center space-x-2 px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <Square className="w-4 h-4 fill-white" />
                  <span>{punchLoading ? 'Checking GPS...' : 'Clock Out Now'}</span>
                </button>
              ) : (
                <div className="px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs rounded-xl shrink-0">
                  Done for Today ({formatWorkedDuration(todayRecord?.durationMinutes)}) &bull; Locked
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* HR Manager Quick Workspace (All 9 Modules Connected) */}
      {isHr && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600">
                HR Daily Workspace
              </span>
              <h2 className="text-base font-bold text-slate-900">Your 9 Connected HR Modules</h2>
              <p className="text-xs text-slate-500">
                Click any card below to manage hiring, joining papers, attendance, salaries, complaints, appraisals, training, rules, or staff exits.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              {
                num: '1',
                title: 'Recruitment & Hiring',
                desc: 'Post jobs, check interviews, and hire new staff',
                to: '/portal/client/hire',
                icon: Briefcase,
                badge: 'bg-blue-50 text-blue-600',
              },
              {
                num: '2',
                title: 'Employee Onboarding',
                desc: 'Joining checklists, welcome setup, and ID verification',
                to: '/portal/client/onboard',
                icon: UserCheck,
                badge: 'bg-emerald-50 text-emerald-600',
              },
              {
                num: '3',
                title: 'Attendance & Leave',
                desc: 'Track daily work hours, shifts, and staff leaves',
                to: '/portal/client/attendance',
                icon: CalendarCheck,
                badge: 'bg-indigo-50 text-indigo-600',
              },
              {
                num: '4',
                title: 'Payroll Management',
                desc: 'Prepare monthly salaries, deductions, and payslips',
                to: '/portal/client/payroll',
                icon: Wallet,
                badge: 'bg-teal-50 text-teal-600',
              },
              {
                num: '5',
                title: 'Employee Relations',
                desc: 'Handle employee issues, complaints, and team conflicts',
                to: '/portal/client/relations',
                icon: MessageSquareWarning,
                badge: 'bg-amber-50 text-amber-600',
              },
              {
                num: '6',
                title: 'Performance Management',
                desc: 'Review scores, annual appraisals, and promotions',
                to: '/portal/client/performance',
                icon: TrendingUp,
                badge: 'bg-purple-50 text-purple-600',
              },
              {
                num: '7',
                title: 'Training & Development',
                desc: 'Organize staff learning courses, guides, and skills',
                to: '/portal/client/train',
                icon: GraduationCap,
                badge: 'bg-sky-50 text-sky-600',
              },
              {
                num: '8',
                title: 'HR Policies & Compliance',
                desc: 'Keep company rules and labour law documents up to date',
                to: '/portal/client/policies',
                icon: FileText,
                badge: 'bg-slate-100 text-slate-700',
              },
              {
                num: '9',
                title: 'Exit Management',
                desc: 'Handle resignations, notice periods, and final settlement',
                to: '/portal/client/exit',
                icon: UserMinus,
                badge: 'bg-rose-50 text-rose-600',
              },
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.to}
                  to={mod.to}
                  className="flex items-start space-x-3 p-3.5 rounded-xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/30 transition-all group"
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${mod.badge}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {mod.num}. {mod.title}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{mod.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          2. TOP 4 METRIC CARDS
          ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Employees */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Total Employees
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight font-mono">
            {employeeCount}
          </div>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <span>&nearr;</span> Active workforce directory
          </p>
        </div>

        {/* Card 2: People Active Today */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              People Active Today
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight font-mono">
            {activeTodayCount}
          </div>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <span>&#10003;</span> Real-time attendance logged
          </p>
        </div>

        {/* Card 3: Pending Approvals */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Pending Approvals
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-black text-slate-900 tracking-tight font-mono">
              {pendingCount}
            </span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                Action required
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {pendingCount === 0 ? 'All caught up' : `${pendingCount} item(s) pending review`}
          </p>
        </div>

        {/* Card 4: Current Plan */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Current Plan
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight">
            Enterprise Plus
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Active &bull; {employeeCount} / 1,500 seats</span>
          </p>
        </div>
      </div>

      {/* =========================================================================
          HIERARCHY OVERSIGHT PANEL (SUPER ADMIN -> MANAGER / MANAGER -> RM AUDIT)
          ========================================================================= */}
      {isSuperAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Manager Close-Monitoring &amp; Company Oversight</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live oversight of Manager attendance, GPS location, tasks progress, and Reporting Manager leave audits.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/portal/client/performance"
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Performance
              </Link>
              <Link
                to="/portal/client/tasks"
                className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200"
              >
                All Tasks
              </Link>
              <Link
                to="/portal/client/attendance"
                className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200"
              >
                All Attendance &amp; Manager Leaves
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {(() => {
              const managers = teamStaff.filter(
                (s) => Array.isArray(s.roles) && s.roles.some((r: string) => r.includes('CLIENT_RM2'))
              );
              const todayDate = new Date().toISOString().split('T')[0];
              const mgrIds = new Set(managers.map((m) => m.employeeId));
              const mgrTodayAtt = teamAttendance.filter((a) => mgrIds.has(a.employeeId) && a.date === todayDate);
              const mgrTasks = teamTasks.filter((t) => mgrIds.has(t.assignedTo));
              const mgrDoneTasks = mgrTasks.filter((t) => t.status === 'DONE' || t.status === 'COMPLETED').length;
              const pendingMgrLeaves = teamLeaves.filter(
                (l) => (l.applicantRole === 'CLIENT_RM2' || mgrIds.has(l.employeeId)) && l.status !== 'APPROVED' && l.status !== 'REJECTED'
              );
              const mgrAuditedCount = teamLeaves.filter((l) => l.managerAuditedBy || l.reviewedByRm2).length;

              return (
                <>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Manager Today&apos;s Presence</p>
                    <p className="font-bold text-slate-900">
                      {managers.map((m) => m.fullName || `${m.firstName} ${m.lastName}`).join(', ') || 'Manager (EMP-MGR-01)'}
                    </p>
                    {mgrTodayAtt.length > 0 ? (
                      <p className="text-[11px] text-emerald-700 font-medium">
                        Logged in &bull; {mgrTodayAtt[0].location || 'Location saved'}
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-500">Not clocked in today yet</p>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Manager Work &amp; Tasks</p>
                    <p className="text-lg font-black text-slate-900 font-mono">
                      {mgrDoneTasks} / {mgrTasks.length} completed
                    </p>
                    <p className="text-[11px] text-blue-700 font-medium">
                      Total company tasks monitored: {teamTasks.length}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Manager Leave Authority</p>
                    <p className="text-lg font-black text-slate-900 font-mono">
                      {pendingMgrLeaves.length} pending for you
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Super Admin approves Manager leaves only &bull; {mgrAuditedCount} RM/Manager decisions logged
                    </p>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {isManager && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                Reporting Manager Leave Accountability Monitor
              </h2>
              <p className="text-xs text-slate-500">
                Whenever Reporting Manager accepts an Employee leave, their answer appears here for your review.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <Link
                to="/portal/client/attendance?tab=leaves&applySelf=1"
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                + Apply Self Leave
              </Link>
              <Link
                to="/portal/client/attendance?tab=leaves"
                className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200"
              >
                Open Full Leave Console
              </Link>
            </div>
          </div>
          {teamLeaves.filter((l) => l.rmAccountabilityNote).length === 0 ? (
            <p className="text-xs text-slate-500 py-2">
              No Employee leaves approved by Reporting Manager pending review right now.
            </p>
          ) : (
            <div className="space-y-2">
              {teamLeaves
                .filter((l) => l.rmAccountabilityNote)
                .slice(0, 5)
                .map((l) => (
                  <div
                    key={l.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {l.employeeName} ({formatDisplayDate(l.startDate, dateFmt)} &rarr; {formatDisplayDate(l.endDate, dateFmt)}, {l.daysCount}d)
                      </p>
                      <p className="text-slate-600 mt-0.5">
                        <strong>RM Answer ({l.reviewedByRm1 || 'Reporting Manager'}):</strong> {l.rmAccountabilityNote}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {l.rmAccountabilityStatus === 'PENDING_MANAGER_REVIEW' ? (
                        <>
                          <button
                            onClick={() => handleDashboardAuditRm(l.id, 'ACKNOWLEDGE')}
                            className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold cursor-pointer"
                          >
                            Acknowledge
                          </button>
                          <button
                            onClick={() => handleDashboardAuditRm(l.id, 'FLAG')}
                            className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-bold cursor-pointer"
                          >
                            Question RM
                          </button>
                        </>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                          {l.rmAccountabilityStatus === 'FLAGGED_BY_MANAGER' ? 'Flagged' : 'Acknowledged'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {isReportingManager && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
              Reporting Manager Leave &amp; Team Attendance
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Approve employee leaves (with answer to Manager), monitor employee attendance, or apply for your own leave (sent to Manager).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Link
              to="/portal/client/attendance?tab=leaves&applySelf=1"
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              + Apply Self Leave
            </Link>
            <Link
              to="/portal/client/attendance?tab=leaves"
              className="px-3.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200"
            >
              Review Employee Leaves
            </Link>
          </div>
        </div>
      )}

      {/* =========================================================================
          3. MAIN CONTENT: 2-COLUMN SECTION
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* =====================================================================
            LEFT COLUMN (8 COLS): APPROVALS, QUICK LINKS, ANNOUNCEMENTS
            ===================================================================== */}
        <div className="lg:col-span-8 space-y-6">
          {/* A. THINGS WAITING FOR YOU */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Things waiting for you
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 font-mono">
                  {pendingCount} items
                </span>
              </div>

              <button
                onClick={() => toast.info('All pending approvals loaded in view')}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors"
              >
                View All Approvals
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200/60 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                    <th className="px-4 py-3">Request Item</th>
                    <th className="px-4 py-3">Requester &amp; Team</th>
                    <th className="px-4 py-3">Details</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {approvals.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400 text-xs">
                        🎉 All caught up! No pending requests waiting for your review.
                      </td>
                    </tr>
                  ) : (
                    approvals.map((req) => (
                      <tr
                        key={req.id}
                        className="hover:bg-slate-50/60 transition-colors cursor-pointer"
                        onClick={() => setSelectedApproval(req)}
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center space-x-2 font-bold text-slate-900">
                            <span className={`w-2 h-2 rounded-full ${req.dotColor}`} />
                            <span>{req.type}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-800">{req.requester}</p>
                          <p className="text-[10px] text-slate-400">{req.department}</p>
                        </td>

                        <td className="px-4 py-3.5 text-slate-600 font-medium">
                          {req.details}
                        </td>

                        <td className="px-4 py-3.5 text-slate-400 font-mono text-[11px]">
                          {req.submitted}
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedApproval(req);
                            }}
                            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold rounded-lg text-xs shadow-2xs transition-colors"
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* C. COMPANY ANNOUNCEMENTS */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-blue-600" />
                <span>Company Announcements</span>
              </h3>

              <button
                onClick={() => setIsWriteNoticeModalOpen(true)}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-2xs transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Write Notice</span>
              </button>
            </div>

            {/* Quick Post Box */}
            <form onSubmit={handlePublishNotice} className="p-3 bg-slate-50/70 border border-slate-200/90 rounded-xl space-y-2">
              <p className="text-[11px] font-bold text-slate-700">
                Post an announcement for all employees
              </p>
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  value={newNoticeTitle}
                  onChange={(e) => setNewNoticeTitle(e.target.value)}
                  placeholder="Notice headline (e.g. Q4 Town Hall, Safety Update...)"
                  className="w-full sm:flex-1 text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />

                <select
                  value={newNoticeAudience}
                  onChange={(e) => setNewNoticeAudience(e.target.value)}
                  className="w-full sm:w-44 text-xs px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-slate-700"
                >
                  <option value="All Employees">All Employees</option>
                  <option value="Corporate & Tech">Corporate &amp; Tech</option>
                  <option value="Operations & Warehouse">Operations &amp; Warehouse</option>
                </select>

                <button
                  type="submit"
                  className="w-full sm:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors shrink-0"
                >
                  Publish Notice
                </button>
              </div>
            </form>

            {/* Announcements List */}
            <div className="space-y-2.5 pt-1">
              {announcements.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-xl">
                  <Megaphone className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-slate-600">No company announcements yet</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Publish a notice above to broadcast updates to your team in real time.
                  </p>
                </div>
              ) : (
                announcements.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-white border border-slate-200/90 rounded-xl flex items-center justify-between hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}>
                        <Megaphone className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 leading-snug">
                          {item.title}
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {item.timeAgo} by {item.author} &bull; Audience: {item.audience}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 shrink-0">
                      <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                        <Eye className="w-3 h-3 text-slate-400" />
                        <span>{item.views} views</span>
                      </span>
                      <button
                        onClick={() => handleDeleteAnnouncement(item.id)}
                        className="text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors p-1 rounded cursor-pointer"
                        title="Remove announcement"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* =====================================================================
            RIGHT COLUMN (4 COLS): LIVE PULSE, PLAN SUMMARY, RECENT ACTIVITY
            ===================================================================== */}
        <div className="lg:col-span-4 space-y-6">
          {/* A. WORK LOGIN & ENERGY METER */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Employee Live Pulse
                </span>
                <h3 className="text-sm font-extrabold text-slate-900 tracking-tight mt-0.5">
                  Work Login &amp; Attendance Rate
                </h3>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Real-time work login check and live presence monitoring across your company.
            </p>

            <div className="space-y-3 pt-1">
              {/* Daily Logged In Progress */}
              <div>
                <div className="flex justify-between text-xs mb-1 font-semibold">
                  <span className="text-slate-600">Daily Logged In</span>
                  <span className="font-mono text-slate-900 font-bold">{activeTodayCount} / {employeeCount}</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.round((activeTodayCount / Math.max(1, employeeCount)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <Link
              to="/portal/client/attendance"
              className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-2 shadow-2xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Real-Time Attendance Log</span>
            </Link>
          </div>
        </div>
      </div>

      {/* =========================================================================
          4. REVIEW MODAL (POPUP CARD)
          ========================================================================= */}
      <Modal
        isOpen={!!selectedApproval}
        onClose={() => setSelectedApproval(null)}
        title={selectedApproval ? `Review: ${selectedApproval.type}` : 'Review Request'}
      >
        {selectedApproval && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Requester</span>
                <span className="font-bold text-slate-900">{selectedApproval.requester}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Department</span>
                <span className="font-semibold text-slate-800">{selectedApproval.department}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Submitted</span>
                <span className="font-mono text-slate-700">{selectedApproval.submitted}</span>
              </div>
              <div className="pt-1">
                <span className="text-slate-500 block mb-1">Details &amp; Justification</span>
                <p className="p-2 bg-white rounded-lg border border-slate-200 font-medium text-slate-800">
                  {selectedApproval.details}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => handleReject(selectedApproval.id)}
                className="px-4 py-2 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg font-bold transition-colors"
              >
                Reject Request
              </button>
              <button
                type="button"
                onClick={() => handleApprove(selectedApproval.id)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold transition-colors shadow-2xs"
              >
                Approve Request
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* =========================================================================
          5. WRITE NOTICE MODAL
          ========================================================================= */}
      <Modal
        isOpen={isWriteNoticeModalOpen}
        onClose={() => setIsWriteNoticeModalOpen(false)}
        title="Create Company Announcement"
      >
        <form onSubmit={handlePublishNotice} className="space-y-4 text-xs">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Notice Headline
            </label>
            <input
              type="text"
              required
              value={newNoticeTitle}
              onChange={(e) => setNewNoticeTitle(e.target.value)}
              placeholder="e.g. Q4 Town Hall Meeting & Product Release"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Target Audience
            </label>
            <select
              value={newNoticeAudience}
              onChange={(e) => setNewNoticeAudience(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
            >
              <option value="All Employees">All Employees</option>
              <option value="Corporate & Tech">Corporate &amp; Tech</option>
              <option value="Operations & Warehouse">Operations &amp; Warehouse</option>
            </select>
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setIsWriteNoticeModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
            >
              Publish Now
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
export default ClientDashboardPage;
