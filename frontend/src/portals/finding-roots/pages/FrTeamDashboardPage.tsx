import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  ShieldCheck,
  AlertCircle,
  Building2,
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
  TrendingUp,
  GraduationCap,
  FileText,
  UserMinus,
  ListTodo,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Sparkles,
  Eye,
  Flag
} from 'lucide-react';
import { frEmployeeService, FrAttendanceRecord, FrLeaveRequest, FrTask } from '../../../services/frEmployeeService';
import { FrTeamPerformancePanel } from '../components/FrTeamPerformancePanel';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import {
  DEFAULT_GEOFENCE_CONFIG,
  verifyGeofenceForPunch,
  formatWorkedDuration,
  getCurrentGpsPosition,
  resolveLiveLocationLabel,
  saveCapturedLoginLocation,
  getCachedLoginLocation
} from '../../../utils/geofence';
import { formatDateWithWeekday, formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';
import {
  canApproveFrLeave,
  canMonitorFrEmployee,
  getFrRoleLabel,
  getRequiredApproverLabel,
  getStoredFrUser,
  inferFrRoleFromEmployee,
  isFrGovernanceRole,
  normalizeFrRole,
  FrCanonicalRole
} from '../../../utils/frRoleAccess';
import { SuperAdminDashboardPage } from './SuperAdminDashboardPage';

interface FrAnnouncement {
  id: string;
  title: string;
  message: string;
  audience: string;
  postedBy: string;
  date: string;
  views?: number;
}

const FR_ANNOUNCEMENTS_KEY = 'frdaily_finding_roots_announcements';

const DEFAULT_FR_ANNOUNCEMENTS: FrAnnouncement[] = [
  {
    id: 'fr-ann-1',
    title: 'Weekly Team Meeting on Friday',
    message: 'All Finding Roots staff will meet on Friday at 4:00 PM to check client updates and weekly work.',
    audience: 'All Finding Roots Staff',
    postedBy: 'Nandha',
    date: new Date().toISOString().split('T')[0],
    views: 12,
  },
  {
    id: 'fr-ann-2',
    title: 'Mark Daily Attendance',
    message: 'Please mark your attendance when you start work and update your tasks before you leave.',
    audience: 'All Team Members',
    postedBy: 'HR Team',
    date: new Date().toISOString().split('T')[0],
    views: 18,
  },
];

const formatLiveDuration = (totalSeconds: number) => {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs
    .toString()
    .padStart(2, '0')}`;
};

const getTimeGreeting = (d: Date) => {
  const h = d.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

// ============================================================================
// 1. EMPLOYEE DASHBOARD (MATCHING CLIENT EMPLOYEE SELF-SERVICE DASHBOARD)
// ============================================================================
const FrEmployeeSelfDashboard: React.FC = () => {
  const dateFmt = useDateFormat();
  const user = getStoredFrUser();
  const employeeName = user?.fullName || 'ram';
  const employeeId = user?.employeeId || 'FR-002';
  const reportingLead = user?.reportingManagerName || 'Kiran Patel';

  const [currentTime, setCurrentTime] = useState(new Date());
  const [todayRecord, setTodayRecord] = useState<FrAttendanceRecord | null>(null);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);
  const [workLocation, setWorkLocation] = useState('Detecting live device GPS location...');
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [geofenceError, setGeofenceError] = useState<string | null>(null);

  const [myTasks, setMyTasks] = useState<FrTask[]>([]);
  const [myLeaves, setMyLeaves] = useState<FrLeaveRequest[]>([]);
  const [shiftCount, setShiftCount] = useState(0);

  const [announcements] = useState<FrAnnouncement[]>(() => {
    try {
      const saved = localStorage.getItem(FR_ANNOUNCEMENTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    localStorage.setItem(FR_ANNOUNCEMENTS_KEY, JSON.stringify(DEFAULT_FR_ANNOUNCEMENTS));
    return DEFAULT_FR_ANNOUNCEMENTS;
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const detectLiveDeviceLocation = async () => {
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
      setWorkLocation(label);
      setGeofenceError(null);
    } catch (err: any) {
      const cached = getCachedLoginLocation();
      if (cached?.label) {
        setWorkLocation(cached.label);
        setGeofenceError(null);
      } else {
        setWorkLocation('Live GPS unavailable — turn on device location');
        setGeofenceError(err?.message || 'Please allow Location access on your browser.');
      }
    } finally {
      setDetectingLocation(false);
    }
  };

  const loadData = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const records = frEmployeeService.getAttendanceRecords();
    const myLogs = records.filter(
      (r) =>
        r.employeeId.toUpperCase() === employeeId.toUpperCase() ||
        r.employeeName.toLowerCase() === employeeName.toLowerCase()
    );
    setShiftCount(myLogs.length);
    const today = myLogs.find((r) => r.date === todayStr) || null;
    setTodayRecord(today);
    setIsClockedIn(Boolean(today && today.status === 'LOGGED_IN' && !today.logoutTime));

    const tasks = frEmployeeService
      .getTasks()
      .filter(
        (t) =>
          t.assignedToEmployeeId.toUpperCase() === employeeId.toUpperCase() ||
          t.assignedToName.toLowerCase() === employeeName.toLowerCase()
      );
    setMyTasks(tasks);

    const leaves = frEmployeeService
      .getLeaves()
      .filter((l) => l.employeeId.toUpperCase() === employeeId.toUpperCase());
    setMyLeaves(leaves);
  };

  useEffect(() => {
    loadData();
    detectLiveDeviceLocation();
  }, [employeeId, employeeName]);

  const handleClockIn = async () => {
    if (isClockedIn || todayRecord?.logoutTime) {
      toast.error('Only 1 clock-in is allowed per day.');
      return;
    }
    setPunchLoading(true);
    setGeofenceError(null);
    try {
      const geo = await verifyGeofenceForPunch({
        ...DEFAULT_GEOFENCE_CONFIG,
        officeLocationName: 'Finding Roots HQ',
      });
      if (!geo.allowed) {
        const msg = geo.error || 'Outside Finding Roots HQ geofence.';
        setGeofenceError(msg);
        toast.error(msg);
        return;
      }
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const liveLoc =
        geo.cachedLabel ||
        (geo.latitude !== undefined && geo.longitude !== undefined
          ? await resolveLiveLocationLabel(geo.latitude, geo.longitude)
          : getCachedLoginLocation()?.label || workLocation);
      setWorkLocation(liveLoc);
      localStorage.setItem(
        `frdaily_fr_clockin_ts_${employeeId}_${now.toISOString().split('T')[0]}`,
        String(now.getTime())
      );
      frEmployeeService.recordAttendance({
        employeeId,
        employeeName,
        department: user?.department || 'Engineering & Development',
        date: now.toISOString().split('T')[0],
        loginTime: timeStr,
        logoutTime: null,
        durationMinutes: null,
        status: 'LOGGED_IN',
        location: liveLoc,
        notes: 'Clocked in from Employee Dashboard',
      });
      toast.success(`Clocked in at ${timeStr}.`);
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Could not clock in.');
    } finally {
      setPunchLoading(false);
    }
  };

  const handleClockOut = async () => {
    if (!todayRecord || todayRecord.logoutTime) return;
    setPunchLoading(true);
    try {
      const geo = await verifyGeofenceForPunch({
        ...DEFAULT_GEOFENCE_CONFIG,
        officeLocationName: 'Finding Roots HQ',
      });
      if (!geo.allowed) {
        toast.error(geo.error || 'Outside Finding Roots HQ geofence.');
        return;
      }
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const startTs = Number(
        localStorage.getItem(`frdaily_fr_clockin_ts_${employeeId}_${now.toISOString().split('T')[0]}`) ||
          now.getTime() - 60000
      );
      const mins = Math.max(1, Math.round((now.getTime() - startTs) / 60000));
      frEmployeeService.recordAttendance({
        ...todayRecord,
        logoutTime: timeStr,
        durationMinutes: mins,
        status: 'COMPLETED',
        notes: `Completed (${formatWorkedDuration(mins)})`,
      });
      toast.success(`Clocked out at ${timeStr}. Worked: ${formatWorkedDuration(mins)}.`);
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Could not clock out.');
    } finally {
      setPunchLoading(false);
    }
  };

  const handleToggleTaskDone = (task: FrTask) => {
    const nextStatus = task.status === 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED';
    frEmployeeService.updateTaskStatus(task.id, nextStatus);
    toast.success(nextStatus === 'COMPLETED' ? `Completed: ${task.title}` : `Reopened: ${task.title}`);
    loadData();
  };

  const pendingTasks = myTasks.filter((t) => t.status !== 'COMPLETED').length;
  const completedTasks = myTasks.filter((t) => t.status === 'COMPLETED').length;
  const approvedDaysUsed = myLeaves
    .filter((l) => l.status === 'APPROVED')
    .reduce((sum, l) => sum + (l.daysCount || 0), 0);
  const pendingLeaveCount = myLeaves.filter((l) => l.status === 'PENDING').length;

  const formattedDate = formatDateWithWeekday(currentTime, dateFmt);
  const formattedTime = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="space-y-6">
      {/* Top Welcome Card matching Client Employee Dashboard */}
      <div className="bg-gradient-to-r from-[#003B73] via-[#0055A5] to-[#0077CC] text-white rounded-2xl p-6 sm:p-7 shadow-xs relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-semibold backdrop-blur-sm mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Finding Roots ({employeeId}) &bull; Employee Self-Service</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Welcome back, {employeeName}!
            </h1>
            <p className="text-blue-100 text-xs sm:text-sm mt-1 max-w-xl">
              Here is your daily work desk. Mark attendance, track assigned tasks, view payslips, and apply for leaves.
            </p>
          </div>

          <div className="text-left md:text-right bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/20 shrink-0">
            <div className="text-xs text-blue-200 font-medium">{formattedDate}</div>
            <div className="text-2xl font-black tracking-tight text-white font-mono mt-0.5">{formattedTime}</div>
            <div className="text-[11px] text-blue-100 mt-0.5">Shift: 09:00 AM - 06:00 PM (IST)</div>
          </div>
        </div>
      </div>

      {/* Primary Punch Card: 1-Click Clock In / Clock Out */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span
                className={`w-3 h-3 rounded-full ${isClockedIn ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}
              />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Today&apos;s Live Attendance Status
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              {isClockedIn
                ? 'You are Currently On Duty'
                : todayRecord?.status === 'COMPLETED'
                ? 'Shift Completed for Today'
                : 'You have not Clocked In yet today'}
            </h2>

            <p className="text-xs text-slate-500 max-w-lg leading-relaxed">
              {isClockedIn ? (
                <>
                  You clocked in at <strong className="text-slate-800">{todayRecord?.loginTime}</strong>. Only 1 clock-in is allowed per day. Click End Work when your shift finishes.
                </>
              ) : todayRecord?.logoutTime ? (
                <>
                  Shift completed today: <strong className="text-slate-800">{todayRecord.loginTime}</strong> &rarr;{' '}
                  <strong className="text-slate-800">{todayRecord.logoutTime}</strong> (
                  <strong className="text-emerald-700">{formatWorkedDuration(todayRecord.durationMinutes)}</strong>). Locked until tomorrow.
                </>
              ) : (
                <>Your live GPS location is saved automatically when you start and end work (once per day).</>
              )}
            </p>

            {geofenceError && (
              <div className="mt-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                {geofenceError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-slate-600">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="font-medium">Live Working Location (Auto-Saved):</span>
              <span className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800">
                {todayRecord?.location || workLocation}
              </span>
              <button
                type="button"
                onClick={detectLiveDeviceLocation}
                disabled={detectingLocation}
                className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${detectingLocation ? 'animate-spin' : ''}`} />
                <span>{detectingLocation ? 'Locating...' : 'Refresh GPS'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            {!isClockedIn && !todayRecord?.logoutTime && (
              <button
                onClick={handleClockIn}
                disabled={punchLoading}
                className="w-full sm:w-auto px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-sm tracking-wide shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center space-x-3 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>{punchLoading ? 'SAVING LOCATION...' : 'START WORK (CLOCK IN)'}</span>
              </button>
            )}

            {isClockedIn && !todayRecord?.logoutTime && (
              <button
                onClick={handleClockOut}
                disabled={punchLoading}
                className="w-full sm:w-auto px-8 py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-sm tracking-wide shadow-md shadow-rose-600/20 transition-all flex items-center justify-center space-x-3 cursor-pointer disabled:opacity-50"
              >
                <Square className="w-5 h-5 fill-white" />
                <span>{punchLoading ? 'SAVING LOCATION...' : 'END WORK (CLOCK OUT)'}</span>
              </button>
            )}

            {Boolean(todayRecord?.logoutTime) && (
              <div className="px-5 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Completed Today ({formatWorkedDuration(todayRecord?.durationMinutes)}) &bull; Locked Until Tomorrow</span>
              </div>
            )}

            <Link
              to="/portal/finding-roots/attendance"
              className="w-full sm:w-auto px-5 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs tracking-wide transition flex items-center justify-center space-x-2"
            >
              <span>View Shift History</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Summary Stat Cards matching Client Employee Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center space-x-4">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              isClockedIn ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'
            }`}
          >
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Shift Status</div>
            <div className="text-base font-black text-slate-900 mt-0.5">
              {isClockedIn ? 'On Duty' : todayRecord?.status === 'COMPLETED' ? 'Finished' : 'Not Started'}
            </div>
            <div className="text-[11px] text-slate-500">
              {isClockedIn ? `Since ${todayRecord?.loginTime}` : '09:00 AM - 06:00 PM'}
            </div>
          </div>
        </div>

        <Link
          to="/portal/finding-roots/tasks"
          className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center space-x-4 hover:border-blue-300 transition-colors"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <ListTodo className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">My Tasks</div>
            <div className="text-base font-black text-slate-900 mt-0.5">{pendingTasks} Pending</div>
            <div className="text-[11px] text-slate-500">{completedTasks} completed</div>
          </div>
        </Link>

        <Link
          to="/portal/finding-roots/leaves"
          className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center space-x-4 hover:border-purple-300 transition-colors"
        >
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Leaves Used</div>
            <div className="text-base font-black text-slate-900 mt-0.5">{approvedDaysUsed} Days Approved</div>
            <div className="text-[11px] text-slate-500">
              {pendingLeaveCount} pending &bull; Click to apply leave
            </div>
          </div>
        </Link>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Attendance Logs</div>
            <div className="text-base font-black text-slate-900 mt-0.5">{shiftCount} Shifts</div>
            <div className="text-[11px] text-slate-500">Live recorded shifts</div>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Today's Work Checklist + Company Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Today&apos;s Work Checklist</h2>
              <p className="text-xs text-slate-500">Click any task circle to mark it done.</p>
            </div>
            <Link
              to="/portal/finding-roots/tasks"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
            >
              <span>All Tasks ({myTasks.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {myTasks.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No tasks assigned yet.</p>
            ) : (
              myTasks.slice(0, 6).map((task) => {
                const isDone = task.status === 'COMPLETED';
                return (
                  <div
                    key={task.id}
                    onClick={() => handleToggleTaskDone(task)}
                    className={`p-3.5 rounded-xl border transition-all flex items-start space-x-3 cursor-pointer ${
                      isDone
                        ? 'bg-slate-50/80 border-slate-200 text-slate-400'
                        : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-xs text-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border transition shrink-0 ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 bg-white hover:border-blue-500'
                      }`}
                    >
                      {isDone && <CheckCircle2 className="w-4 h-4 text-white" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-medium leading-snug ${isDone ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                        {task.title}
                      </p>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        Due: {formatDisplayDate(task.dueDate, dateFmt)} &bull; Assigned by: {task.assignedBy || reportingLead}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        isDone ? 'bg-slate-200 text-slate-600' : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {isDone ? 'Done' : 'To Do'}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
                <Megaphone className="w-4 h-4 text-blue-600" />
                <span>Team Announcements</span>
              </div>
              <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                Team Synced
              </span>
            </div>
            <div className="space-y-2.5 text-xs">
              {announcements.map((anc) => (
                <div key={anc.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="font-bold text-slate-900 text-xs leading-snug">{anc.title}</div>
                  {anc.message && <p className="text-[11px] text-slate-600 leading-snug">{anc.message}</p>}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span>{anc.postedBy}</span>
                    <span>{formatDisplayDate(anc.date, dateFmt)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-2.5 text-xs">
            <h2 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Shift Timings</h2>
            <div className="flex justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
              <span className="text-slate-600">Day Shift:</span>
              <span className="font-bold text-slate-900">09:00 AM - 06:00 PM</span>
            </div>
            <div className="flex justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
              <span className="text-slate-600">Reporting Lead:</span>
              <span className="font-bold text-blue-600">{reportingLead}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. MANAGER / REPORTING MANAGER / HR DASHBOARD (MATCHING CLIENT PORTAL OVERVIEW)
// ============================================================================
const FrManagementDashboard: React.FC = () => {
  const dateFmt = useDateFormat();
  const user = getStoredFrUser();
  const callerRole = normalizeFrRole(user.roles);
  const callerEmpId = user.employeeId || 'FR-MGR-01';
  const userFullName = user.fullName || 'Finding Roots Lead';
  const userFirstName = userFullName.split(' ')[0] || 'Team';
  const roleLabel = getFrRoleLabel(callerRole);

  const isManager = callerRole === 'FR_MANAGER';
  const isReportingManager = callerRole === 'FR_REPORTING_MANAGER';
  const isHr = callerRole === 'FR_HR';

  const reportingHierarchySummary = isManager
    ? `Reports to: ${user.reportingManagerName || 'Nandha Super Admin'} (Super Admin) • Oversees Reporting Managers, Operations Admin, Tech Support & Employees.`
    : isReportingManager
    ? `Reports to: ${user.reportingManagerName || 'Aarav Sharma'} (Manager) • Direct Supervisor for Employees (Level-1 Leave Approval & Daily Tasks).`
    : isHr
    ? `Reports to: ${user.reportingManagerName || 'Nandha Super Admin'} (Super Admin) • Full Access to All 9 Finding Roots HR Operations Modules.`
    : 'Finding Roots Management Workspace';

  const [currentTime, setCurrentTime] = useState(new Date());
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [todayRecord, setTodayRecord] = useState<FrAttendanceRecord | null>(null);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [adminLocation, setAdminLocation] = useState('Detecting live device GPS location...');
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);
  const [geofenceError, setGeofenceError] = useState<string | null>(null);

  const [refreshTick, setRefreshTick] = useState(0);
  const [taskMatrixPage, setTaskMatrixPage] = useState(1);
  const [selectedLeave, setSelectedLeave] = useState<FrLeaveRequest | null>(null);
  const [newNoticeTitle, setNewNoticeTitle] = useState('');
  const [newNoticeAudience, setNewNoticeAudience] = useState('All Finding Roots Staff');
  const [announcements, setAnnouncements] = useState<FrAnnouncement[]>(() => {
    try {
      const saved = localStorage.getItem(FR_ANNOUNCEMENTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    localStorage.setItem(FR_ANNOUNCEMENTS_KEY, JSON.stringify(DEFAULT_FR_ANNOUNCEMENTS));
    return DEFAULT_FR_ANNOUNCEMENTS;
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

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

  const detectLiveDeviceLocation = async () => {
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
        setGeofenceError(err?.message || 'Please allow Location access on your browser.');
      }
    } finally {
      setDetectingLocation(false);
    }
  };

  useEffect(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const records = frEmployeeService.getAttendanceRecords();
    const rec = records.find(
      (r) => r.employeeId.toUpperCase() === callerEmpId.toUpperCase() && r.date === todayStr
    );
    if (rec) {
      setTodayRecord(rec);
      const active = rec.status === 'LOGGED_IN' && !rec.logoutTime;
      setIsClockedIn(active);
      if (active) {
        const startTs = Number(
          localStorage.getItem(`frdaily_fr_clockin_ts_${callerEmpId}_${todayStr}`) || Date.now()
        );
        setSessionStartTime(startTs);
        setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startTs) / 1000)));
      }
    } else {
      setTodayRecord(null);
      setIsClockedIn(false);
    }
    detectLiveDeviceLocation();
  }, [callerEmpId, refreshTick]);

  const handleClockIn = async () => {
    if (isClockedIn || todayRecord?.logoutTime) {
      toast.error('Only 1 clock-in is allowed per calendar day.');
      return;
    }
    setPunchLoading(true);
    setGeofenceError(null);
    try {
      const geo = await verifyGeofenceForPunch({
        ...DEFAULT_GEOFENCE_CONFIG,
        officeLocationName: 'Finding Roots HQ',
      });
      if (!geo.allowed) {
        const msg = geo.error || 'Outside Finding Roots HQ geofence.';
        setGeofenceError(msg);
        toast.error(msg);
        return;
      }
      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const liveLoc =
        geo.cachedLabel ||
        (geo.latitude !== undefined && geo.longitude !== undefined
          ? await resolveLiveLocationLabel(geo.latitude, geo.longitude)
          : getCachedLoginLocation()?.label || adminLocation);
      setAdminLocation(liveLoc);
      localStorage.setItem(`frdaily_fr_clockin_ts_${callerEmpId}_${todayStr}`, String(now.getTime()));
      frEmployeeService.recordAttendance({
        employeeId: callerEmpId,
        employeeName: userFullName,
        department: user.department || 'Finding Roots Management',
        date: todayStr,
        loginTime: timeStr,
        logoutTime: null,
        durationMinutes: null,
        status: 'LOGGED_IN',
        location: liveLoc,
        notes: 'Clocked in from Dashboard',
      });
      setSessionStartTime(now.getTime());
      setElapsedSeconds(0);
      setIsClockedIn(true);
      setRefreshTick((t) => t + 1);
      toast.success(`Clocked in at ${timeStr}.`);
    } catch (err: any) {
      toast.error(err?.message || 'Clock-in failed.');
    } finally {
      setPunchLoading(false);
    }
  };

  const handleClockOut = async () => {
    if (!todayRecord || todayRecord.logoutTime) return;
    setPunchLoading(true);
    try {
      const geo = await verifyGeofenceForPunch({
        ...DEFAULT_GEOFENCE_CONFIG,
        officeLocationName: 'Finding Roots HQ',
      });
      if (!geo.allowed) {
        toast.error(geo.error || 'Outside Finding Roots HQ geofence.');
        return;
      }
      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const startTs = Number(
        localStorage.getItem(`frdaily_fr_clockin_ts_${callerEmpId}_${todayStr}`) ||
          sessionStartTime ||
          now.getTime() - 60000
      );
      const mins = Math.max(1, Math.round((now.getTime() - startTs) / 60000));
      frEmployeeService.recordAttendance({
        ...todayRecord,
        logoutTime: timeStr,
        durationMinutes: mins,
        status: 'COMPLETED',
        notes: `Completed (${formatWorkedDuration(mins)})`,
      });
      setIsClockedIn(false);
      setRefreshTick((t) => t + 1);
      toast.success(`Clocked out at ${timeStr}. Attendance: ${formatWorkedDuration(mins)}.`);
    } catch (err: any) {
      toast.error(err?.message || 'Clock-out failed.');
    } finally {
      setPunchLoading(false);
    }
  };

  const dashboardData = useMemo(() => {
    const allStaff = frEmployeeService.getEmployees();
    const roleMap = new Map<string, FrCanonicalRole>();
    allStaff.forEach((e) => roleMap.set(e.employeeId.toUpperCase(), inferFrRoleFromEmployee(e)));

    const visibleStaff = allStaff.filter((e) =>
      canMonitorFrEmployee(callerRole, callerEmpId, e.employeeId, inferFrRoleFromEmployee(e))
    );
    const visibleIds = new Set(visibleStaff.map((e) => e.employeeId.toUpperCase()));

    const allAttendance = frEmployeeService.getAttendanceRecords();
    const todayStr = new Date().toISOString().split('T')[0];
    const activeTodayIds = new Set(
      allAttendance
        .filter(
          (a) =>
            a.date === todayStr &&
            visibleIds.has(a.employeeId.toUpperCase()) &&
            (a.status === 'LOGGED_IN' || a.status === 'COMPLETED')
        )
        .map((a) => a.employeeId.toUpperCase())
    );

    const allLeaves = frEmployeeService.getLeaves();
    const pendingLeavesForMe = allLeaves.filter((l) => {
      if (l.status !== 'PENDING') return false;
      const appRole = l.applicantRole
        ? normalizeFrRole(l.applicantRole)
        : roleMap.get(l.employeeId.toUpperCase()) || 'FR_EMPLOYEE';
      return canApproveFrLeave(callerRole, callerEmpId, l.employeeId, appRole);
    });

    const allTasks = frEmployeeService.getTasks();
    const flagIdSet = new Set(
      frEmployeeService.getPerformanceFlags().map((f) => f.employeeId.trim().toUpperCase())
    );
    const taskMatrix = visibleStaff.map((emp) => {
      const empTasks = allTasks.filter(
        (t) =>
          t.assignedToEmployeeId.toUpperCase() === emp.employeeId.toUpperCase() ||
          t.assignedToName.toLowerCase() === emp.fullName.toLowerCase()
      );
      const todo = empTasks.filter((t) => t.status === 'PENDING').length;
      const working = empTasks.filter((t) => t.status === 'IN_PROGRESS').length;
      const done = empTasks.filter((t) => t.status === 'COMPLETED').length;
      const urgent = empTasks.filter((t) => t.status !== 'COMPLETED' && t.priority === 'HIGH').length;
      const pct = empTasks.length > 0 ? Math.round((done / empTasks.length) * 100) : 0;
      return {
        id: emp.id,
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        designation: emp.designation || emp.role,
        todo,
        working,
        done,
        urgent,
        total: empTasks.length,
        pct,
        isFlagged: flagIdSet.has(emp.employeeId.trim().toUpperCase()),
      };
    });

    const doneTasksTotal = taskMatrix.reduce((s, r) => s + r.done, 0);
    const allTasksTotal = taskMatrix.reduce((s, r) => s + r.total, 0);
    const attendanceRatePct =
      visibleStaff.length > 0 ? Math.round((activeTodayIds.size / visibleStaff.length) * 100) : 0;

    return {
      visibleStaff,
      activeTodayCount: activeTodayIds.size,
      attendanceRatePct,
      pendingLeavesForMe,
      taskMatrix,
      doneTasksTotal,
      allTasksTotal,
      roleMap,
    };
  }, [callerRole, callerEmpId, refreshTick]);

  const handleReviewLeave = (leave: FrLeaveRequest, decision: 'APPROVED' | 'REJECTED') => {
    const appRole = leave.applicantRole
      ? normalizeFrRole(leave.applicantRole)
      : dashboardData.roleMap.get(leave.employeeId.toUpperCase()) || 'FR_EMPLOYEE';
    if (!canApproveFrLeave(callerRole, callerEmpId, leave.employeeId, appRole)) {
      toast.error(`Only ${getRequiredApproverLabel(appRole)} can review this leave.`);
      return;
    }
    frEmployeeService.updateLeaveStatus(leave.id, decision, userFullName);
    toast.success(`Leave ${leave.leaveCode} ${decision === 'APPROVED' ? 'approved' : 'rejected'}!`);
    setSelectedLeave(null);
    setRefreshTick((t) => t + 1);
  };

  const handlePublishNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoticeTitle.trim()) {
      toast.warning('Please enter a notice headline first.');
      return;
    }
    const created: FrAnnouncement = {
      id: `fr-ann-${Date.now()}`,
      title: newNoticeTitle.trim(),
      message: `${newNoticeAudience} update posted from ${roleLabel} Dashboard.`,
      audience: newNoticeAudience,
      postedBy: userFirstName,
      date: new Date().toISOString().split('T')[0],
      views: 1,
    };
    const updated = [created, ...announcements];
    setAnnouncements(updated);
    localStorage.setItem(FR_ANNOUNCEMENTS_KEY, JSON.stringify(updated));
    setNewNoticeTitle('');
    toast.success('Finding Roots announcement published!');
  };

  const handleDeleteAnnouncement = (id: string) => {
    const updated = announcements.filter((a) => a.id !== id);
    setAnnouncements(updated);
    localStorage.setItem(FR_ANNOUNCEMENTS_KEY, JSON.stringify(updated));
    toast.success('Announcement removed.');
  };

  const pendingCount = dashboardData.pendingLeavesForMe.length;

  return (
    <div className="space-y-6">
      {/* 1. GREETING & STATUS BANNER (Exact Client Overview Design) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200/80 text-blue-600 flex items-center justify-center shrink-0 shadow-2xs">
            <span className="text-2xl">👋</span>
          </div>
          <div>
            <div className="flex items-center space-x-2.5 flex-wrap gap-y-1">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {getTimeGreeting(currentTime)}, {userFirstName}
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200">
                {roleLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center text-slate-700 font-semibold">
                <Building2 className="w-3.5 h-3.5 mr-1 text-slate-400" />
                Finding Roots Internal ({callerEmpId})
              </span>
              <span>&bull;</span>
              <span>{formatDateWithWeekday(currentTime, dateFmt)}</span>
              <span>&bull;</span>
              <span>{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            </p>
            <p className="text-[11px] text-blue-700 font-semibold mt-1">{reportingHierarchySummary}</p>
          </div>
        </div>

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

      {/* 2. LIVE SHIFT PUNCH CARD (Matching Client Overview Design) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-5 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white mb-1">
                {roleLabel} Shift Punch
              </span>
              <h2 className="text-lg font-bold text-white tracking-tight">Your Daily Clock-In / Clock-Out</h2>
              <p className="text-xs text-blue-100">
                Start your working hours with one click. Your attendance and location save automatically.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 bg-white/10 px-4 py-2.5 rounded-xl border border-white/20 shrink-0 self-start md:self-auto">
            <Clock className="w-5 h-5 text-blue-200" />
            <div>
              <div className="text-lg font-black font-mono tracking-wider">
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
              <div className="text-[11px] text-blue-100">{formatDateWithWeekday(currentTime, dateFmt)}</div>
            </div>
          </div>
        </div>

        <div className="p-5">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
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

            <div className="flex flex-col sm:flex-row sm:items-end gap-3 w-full md:w-auto">
              <div className="flex-1 md:min-w-[260px]">
                <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    <span>Live Working Location (Auto-Saved)</span>
                  </span>
                  <button
                    type="button"
                    onClick={detectLiveDeviceLocation}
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
                  onClick={handleClockIn}
                  disabled={punchLoading}
                  className="inline-flex items-center space-x-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>{punchLoading ? 'Checking GPS...' : 'Clock In Now'}</span>
                </button>
              ) : isClockedIn && !todayRecord?.logoutTime ? (
                <button
                  onClick={handleClockOut}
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

      {/* 3. HR MANAGER 9 CONNECTED MODULES (Exact parity with Client HR) */}
      {isHr && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600">
                HR Daily Workspace
              </span>
              <h2 className="text-base font-bold text-slate-900">Your 9 Connected HR Modules</h2>
              <p className="text-xs text-slate-500">
                Click any card below to manage hiring, onboarding, attendance, payroll, relations, appraisals, training, policies, or exits.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { num: '1', title: 'Recruitment & Hiring', desc: 'Post jobs, check interviews, and hire internal staff', to: '/portal/finding-roots/hire', icon: Briefcase, badge: 'bg-blue-50 text-blue-600' },
              { num: '2', title: 'Employee Onboarding', desc: 'Joining checklists, welcome setup, and asset verification', to: '/portal/finding-roots/onboard', icon: UserCheck, badge: 'bg-emerald-50 text-emerald-600' },
              { num: '3', title: 'Attendance & Leave', desc: 'Track daily work hours, shifts, and staff leaves', to: '/portal/finding-roots/attendance', icon: CalendarCheck, badge: 'bg-indigo-50 text-indigo-600' },
              { num: '4', title: 'Payroll Management', desc: 'Prepare monthly salaries, deductions, and payslips', to: '/portal/finding-roots/payroll', icon: Wallet, badge: 'bg-teal-50 text-teal-600' },
              { num: '5', title: 'Performance Management', desc: 'Review scores, appraisals, and promotions', to: '/portal/finding-roots/performance', icon: TrendingUp, badge: 'bg-purple-50 text-purple-600' },
              { num: '6', title: 'Training & Development', desc: 'Organize staff learning courses, links, and guides', to: '/portal/finding-roots/training', icon: GraduationCap, badge: 'bg-sky-50 text-sky-600' },
              { num: '7', title: 'HR Policies & Compliance', desc: 'Keep internal rules and labour law documents up to date', to: '/portal/finding-roots/policies', icon: FileText, badge: 'bg-slate-100 text-slate-700' },
              { num: '8', title: 'Exit Management', desc: 'Handle resignations, notice periods, and settlements', to: '/portal/finding-roots/exit', icon: UserMinus, badge: 'bg-rose-50 text-rose-600' },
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

      {/* 4. TOP 4 METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Team Staff</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight font-mono">
            {dashboardData.visibleStaff.length}
          </div>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">Staff in your reporting scope</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Active Today</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight font-mono">
            {dashboardData.activeTodayCount}
          </div>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">Clocked in across team today</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Pending Approvals</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-black text-slate-900 tracking-tight font-mono">{pendingCount}</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                Action required
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {pendingCount === 0 ? 'All caught up' : `${pendingCount} leave request(s) waiting`}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Tasks Completed</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight font-mono">
            {dashboardData.doneTasksTotal} / {dashboardData.allTasksTotal}
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-1">Live Finding Roots team tasks</p>
        </div>
      </div>

      {/* 5. ROLE-SPECIFIC MONITOR & SELF-LEAVE SHORTCUT CARDS (Exact Client Parity) */}
      {isManager && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
              Manager Team Control &amp; Leave Review
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Approve leaves from Reporting Manager, Operations Admin, and Tech Support, or apply for your own leave (goes to Super Admin).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Link
              to="/portal/finding-roots/leaves"
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              + Apply Self Leave
            </Link>
            <Link
              to="/portal/finding-roots/tasks"
              className="px-3.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200"
            >
              Assign Team Tasks
            </Link>
          </div>
        </div>
      )}

      {isReportingManager && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
              Reporting Manager Leave &amp; Team Attendance
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Approve employee leaves, track daily team attendance, or apply for your own leave (sent to Manager).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Link
              to="/portal/finding-roots/leaves"
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              + Apply Self Leave
            </Link>
            <Link
              to="/portal/finding-roots/attendance"
              className="px-3.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200"
            >
              Monitor Attendance
            </Link>
          </div>
        </div>
      )}

      {/* 6. MAIN 2-COLUMN SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN (8 COLS): PENDING APPROVALS + ANNOUNCEMENTS + TASK MATRIX */}
        <div className="lg:col-span-8 space-y-6">
          {/* A. THINGS WAITING FOR YOU */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Things waiting for you</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 font-mono">
                  {pendingCount} items
                </span>
              </div>
              <Link to="/portal/finding-roots/leaves" className="text-xs font-bold text-blue-600 hover:text-blue-800">
                Open Leave Console
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200/60 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                    <th className="px-4 py-3">Leave ID &amp; Type</th>
                    <th className="px-4 py-3">Requester</th>
                    <th className="px-4 py-3">Dates &amp; Reason</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dashboardData.pendingLeavesForMe.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400 text-xs">
                        All caught up! No pending leave approvals waiting for you right now.
                      </td>
                    </tr>
                  ) : (
                    dashboardData.pendingLeavesForMe.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-4 py-3.5">
                          <div className="font-mono text-[11px] font-bold text-blue-600">{req.leaveCode}</div>
                          <div className="text-[11px] font-semibold text-slate-700">{req.leaveType}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-800">{req.employeeName}</p>
                          <p className="text-[10px] text-slate-400">{req.employeeId} &bull; {req.department}</p>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          <div className="font-semibold text-slate-800">
                            {formatDisplayDate(req.startDate, dateFmt)} &rarr; {formatDisplayDate(req.endDate, dateFmt)} ({req.daysCount}d)
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-xs">{req.reason}</div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            onClick={() => setSelectedLeave(req)}
                            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs cursor-pointer"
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

          {/* B. TEAM ANNOUNCEMENTS */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-blue-600" />
                <span>Finding Roots Team Announcements</span>
              </h3>
            </div>

            <form onSubmit={handlePublishNotice} className="p-3 bg-slate-50/70 border border-slate-200/90 rounded-xl space-y-2">
              <p className="text-[11px] font-bold text-slate-700">Post an announcement for Finding Roots staff</p>
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  value={newNoticeTitle}
                  onChange={(e) => setNewNoticeTitle(e.target.value)}
                  placeholder="Notice headline (e.g. Weekly Sync at 4 PM...)"
                  className="w-full sm:flex-1 text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <select
                  value={newNoticeAudience}
                  onChange={(e) => setNewNoticeAudience(e.target.value)}
                  className="w-full sm:w-44 text-xs px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-slate-700"
                >
                  <option value="All Finding Roots Staff">All Finding Roots Staff</option>
                  <option value="Engineering & Operations">Engineering &amp; Operations</option>
                  <option value="HR & Support">HR &amp; Support</option>
                </select>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer shrink-0 inline-flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Publish Notice</span>
                </button>
              </div>
            </form>

            <div className="space-y-2.5 pt-1">
              {announcements.map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-white border border-slate-200/90 rounded-xl flex items-center justify-between gap-3"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                      <Megaphone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 truncate">{item.title}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {formatDisplayDate(item.date, dateFmt)} by {item.postedBy} &bull; {item.audience}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      <span>{item.views || 1}</span>
                    </span>
                    <button
                      onClick={() => handleDeleteAnnouncement(item.id)}
                      className="text-slate-300 hover:text-rose-500 p-1 rounded cursor-pointer"
                      title="Remove announcement"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* C. INTERNAL EMPLOYEE PERFORMANCE GRAPH & MATRIX (Manager & Reporting Manager) */}
          {(isManager || isReportingManager) && (
            <FrTeamPerformancePanel
              refreshToken={refreshTick}
              onFlagChange={() => setRefreshTick((t) => t + 1)}
            />
          )}
        </div>

        {/* RIGHT COLUMN (4 COLS): LIVE PULSE + TEAM TASK MATRIX */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Team Live Pulse
                </span>
                <h3 className="text-sm font-extrabold text-slate-900 tracking-tight mt-0.5">
                  Work Login &amp; Attendance Rate
                </h3>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">Today Presence Rate</span>
                <span className="font-mono font-extrabold text-emerald-700">{dashboardData.attendanceRatePct}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${dashboardData.attendanceRatePct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                {dashboardData.activeTodayCount} of {dashboardData.visibleStaff.length} staff clocked in today.
              </p>
            </div>
          </div>

          {/* TEAM TASK MATRIX (Paginated 5 per page) */}
          {(() => {
            const MATRIX_PAGE_SIZE = 5;
            const totalMatrixPages = Math.max(
              1,
              Math.ceil(dashboardData.taskMatrix.length / MATRIX_PAGE_SIZE)
            );
            const safeMatrixPage = Math.min(taskMatrixPage, totalMatrixPages);
            const pagedMatrix = dashboardData.taskMatrix.slice(
              (safeMatrixPage - 1) * MATRIX_PAGE_SIZE,
              safeMatrixPage * MATRIX_PAGE_SIZE
            );

            return (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">Team Task Matrix</h3>
                  <Link
                    to="/portal/finding-roots/tasks"
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {pagedMatrix.map((row) => (
                    <div key={row.id} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-900 truncate">{row.fullName}</p>
                            {row.isFlagged && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200 text-[9px] font-bold shrink-0">
                                <Flag className="w-2.5 h-2.5" />
                                <span>Flagged</span>
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 truncate">
                            {row.employeeId} &bull; {row.designation}
                          </p>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          {row.pct}%
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                        <div className="py-1 rounded bg-white border border-slate-200/70">
                          <span className="text-slate-400 font-bold">To Do:</span> <strong>{row.todo}</strong>
                        </div>
                        <div className="py-1 rounded bg-white border border-blue-200/70">
                          <span className="text-blue-600 font-bold">Active:</span> <strong>{row.working}</strong>
                        </div>
                        <div className="py-1 rounded bg-white border border-emerald-200/70">
                          <span className="text-emerald-600 font-bold">Done:</span> <strong>{row.done}</strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {totalMatrixPages > 1 && (
                  <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      {(safeMatrixPage - 1) * MATRIX_PAGE_SIZE + 1}–
                      {Math.min(safeMatrixPage * MATRIX_PAGE_SIZE, dashboardData.taskMatrix.length)} of{' '}
                      {dashboardData.taskMatrix.length}
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setTaskMatrixPage((p) => Math.max(1, p - 1))}
                        disabled={safeMatrixPage === 1}
                        className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
                      >
                        Prev
                      </button>
                      {Array.from({ length: totalMatrixPages }, (_, i) => i + 1).map((pg) => (
                        <button
                          key={pg}
                          type="button"
                          onClick={() => setTaskMatrixPage(pg)}
                          className={`px-2 py-0.5 rounded border font-bold cursor-pointer ${
                            safeMatrixPage === pg
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {pg}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setTaskMatrixPage((p) => Math.min(totalMatrixPages, p + 1))}
                        disabled={safeMatrixPage === totalMatrixPages}
                        className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Review Leave Modal */}
      <Modal
        isOpen={Boolean(selectedLeave)}
        onClose={() => setSelectedLeave(null)}
        title={`Review Leave Request ${selectedLeave?.leaveCode || ''}`}
      >
        {selectedLeave && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="font-bold text-slate-900">
                {selectedLeave.employeeName} ({selectedLeave.employeeId})
              </p>
              <p className="text-slate-600">
                {selectedLeave.leaveType} &bull; {formatDisplayDate(selectedLeave.startDate, dateFmt)} &rarr;{' '}
                {formatDisplayDate(selectedLeave.endDate, dateFmt)} ({selectedLeave.daysCount} day(s))
              </p>
              <p className="text-slate-700 pt-1">
                <strong>Reason:</strong> {selectedLeave.reason}
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleReviewLeave(selectedLeave, 'REJECTED')}
                className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold cursor-pointer"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => handleReviewLeave(selectedLeave, 'APPROVED')}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold cursor-pointer"
              >
                Approve Leave
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const FrTeamDashboardPage: React.FC = () => {
  const user = getStoredFrUser();
  const role = normalizeFrRole(user.roles);
  if (role === 'FR_EMPLOYEE') {
    return <FrEmployeeSelfDashboard />;
  }
  return <FrManagementDashboard />;
};

export const FindingRootsDashboardRouter: React.FC = () => {
  const user = getStoredFrUser();
  const role = normalizeFrRole(user.roles);
  if (isFrGovernanceRole(role)) {
    return <SuperAdminDashboardPage />;
  }
  return <FrTeamDashboardPage />;
};
