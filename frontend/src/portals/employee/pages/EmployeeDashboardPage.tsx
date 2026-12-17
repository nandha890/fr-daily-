import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  CalendarCheck,
  ListTodo,
  TrendingUp,
  MapPin,
  Play,
  Square,
  ArrowRight,
  Sparkles,
  Megaphone,
  RefreshCw
} from 'lucide-react';
import { clientEmployeeService, ClientAttendanceRecord } from '../../../services/clientEmployeeService';
import { clientApi } from '../../../services/api';
import { toast } from '../../../components/common/Toast';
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
import { formatDateWithWeekday, useDateFormat } from '../../../utils/dateFormat';

const ANNOUNCEMENTS_STORAGE_KEY = 'frdaily_client_announcements';
const CLIENT_TASKS_STORAGE_KEY = 'frdaily_client_org_tasks';

export default function EmployeeDashboardPage() {
  const dateFmt = useDateFormat();
  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson ? JSON.parse(userJson) : null;
  const employeeName = user?.fullName || 'Nandha';
  const employeeId = user?.employeeId || 'EMP-001';

  // Live Clock State
  const [currentTime, setCurrentTime] = useState(new Date());

  // Attendance Punch State
  const [todayRecord, setTodayRecord] = useState<ClientAttendanceRecord | null>(null);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);
  const [workLocation, setWorkLocation] = useState('Detecting live phone GPS location...');
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [geofenceConfig, setGeofenceConfig] = useState<GeofenceConfig>(DEFAULT_GEOFENCE_CONFIG);
  const [geofenceError, setGeofenceError] = useState<string | null>(null);

  // Announcements from Client Admin (Shared Real-Time Connection)
  const [announcements] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem(ANNOUNCEMENTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return [
        {
          id: 'anc-001',
          title: 'Diwali Festival Operational Schedules & Holiday Allowances',
          author: 'Nandha Mancha (Operations Lead)',
          timeAgo: '2 hours ago',
          views: 18,
          iconBg: 'bg-amber-100 text-amber-700',
        },
        {
          id: 'anc-002',
          title: 'New Biometric & Geofenced Punch Protocol Rollout',
          author: 'Nandha Mancha (Managing Director)',
          timeAgo: '1 day ago',
          views: 34,
          iconBg: 'bg-emerald-100 text-emerald-700',
        },
      ];
    } catch {
      return [];
    }
  });

  // Tasks State
  const [tasksCount, setTasksCount] = useState({ total: 4, pending: 2, completed: 2 });
  const [leaveBalance, setLeaveBalance] = useState({
    casualAvailable: 12,
    sickAvailable: 10,
    earnedAvailable: 15,
  });
  const [todayChecklist, setTodayChecklist] = useState([
    { id: 't1', title: 'Review Q4 Warehouse Inventory Audit sheets', done: true, time: '09:30 AM' },
    { id: 't2', title: 'Coordinate Outbound Freight Logistics Dispatch with driver fleet', done: false, time: '11:00 AM' },
    { id: 't3', title: 'Log weekly temperature readings on refrigerated transport vans', done: false, time: '02:30 PM' },
    { id: 't4', title: 'Complete end-of-day logistics handover summary', done: false, time: '05:30 PM' },
  ]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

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
      setWorkLocation(label);
      setGeofenceError(null);
    } catch (err: any) {
      const cached = getCachedLoginLocation();
      if (cached?.label) {
        setWorkLocation(cached.label);
        setGeofenceError(null);
      } else {
        setWorkLocation('Live GPS unavailable — turn on device location');
        setGeofenceError(err?.message || 'Please allow Location access on your phone/browser.');
      }
    } finally {
      setDetectingLocation(false);
    }
  };

  useEffect(() => {
    loadTodayAttendance();
    loadTasksData();
    clientApi
      .getMyLeaveBalance()
      .then((res) => {
        const b = res.data?.data;
        if (b) {
          setLeaveBalance({
            casualAvailable: Number(b.casualAvailable ?? 12),
            sickAvailable: Number(b.sickAvailable ?? 10),
            earnedAvailable: Number(b.earnedAvailable ?? 15),
          });
        }
      })
      .catch(() => {});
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
  }, [employeeId, employeeName]);

  const getTodayIstDate = () =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

  const loadTodayAttendance = async () => {
    const todayStr = getTodayIstDate();
    try {
      const res = await clientApi.getTodayAttendance();
      const b = res.data?.data;
      if (b) {
        const formatInstant = (iso?: string | null) =>
          iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
        const isDone = Boolean(b.clockOut);
        const mapped: ClientAttendanceRecord = {
          id: b.id,
          employeeId: b.employeeId || employeeId,
          employeeName: employeeName,
          department: user?.department || 'Logistics & Supply Chain',
          date: b.date || todayStr,
          loginTime: formatInstant(b.clockIn),
          logoutTime: formatInstant(b.clockOut),
          clockInTimestamp: b.clockIn ? new Date(b.clockIn).getTime() : undefined,
          clockOutTimestamp: b.clockOut ? new Date(b.clockOut).getTime() : undefined,
          durationMinutes: b.durationMinutes ?? null,
          status: isDone ? 'COMPLETED' : 'LOGGED_IN',
          location: b.location || workLocation,
          clockOutLocation: b.clockOutLocation ?? undefined,
          clockInLatitude: b.clockInLatitude ?? undefined,
          clockInLongitude: b.clockInLongitude ?? undefined,
          clockOutLatitude: b.clockOutLatitude ?? undefined,
          clockOutLongitude: b.clockOutLongitude ?? undefined,
          notes: b.notes || 'Synced with MongoDB',
          distanceFromOfficeMeters: b.distanceFromOfficeMeters ?? undefined,
          geofenceVerified: b.geofenceVerified ?? undefined,
          geofenceStatus: b.geofenceStatus ?? undefined,
        };
        setTodayRecord(mapped);
        setIsClockedIn(!isDone);
        return;
      }

      // Server responded cleanly with no active punch for today — clear any stale local cache
      clientEmployeeService.clearAttendanceForEmployeeDate(employeeId, todayStr);
      setTodayRecord(null);
      setIsClockedIn(false);
      return;
    } catch { }

    const records = clientEmployeeService.getAttendanceRecords();
    const rec = records.find(
      (r) =>
        (r.employeeId === employeeId || r.employeeName.toLowerCase().includes(employeeName.toLowerCase())) &&
        r.date === todayStr
    );
    if (rec) {
      setTodayRecord(rec);
      setIsClockedIn(rec.status === 'LOGGED_IN');
    } else {
      setTodayRecord(null);
      setIsClockedIn(false);
    }
  };

  const loadTasksData = async () => {
    try {
      const res = await clientApi.getMyTasks();
      const apiTasks = res.data?.data;
      if (Array.isArray(apiTasks) && apiTasks.length > 0) {
        const pending = apiTasks.filter((t: any) => t.status !== 'DONE' && t.status !== 'COMPLETED').length;
        const completed = apiTasks.filter((t: any) => t.status === 'DONE' || t.status === 'COMPLETED').length;
        setTasksCount({ total: apiTasks.length, pending, completed });
        return;
      }
    } catch { }

    try {
      const data = localStorage.getItem(CLIENT_TASKS_STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        const myTasks = parsed.filter(
          (t: any) =>
            t.assignedToEmployeeId === employeeId ||
            (t.assignedToName && t.assignedToName.toLowerCase().includes(employeeName.toLowerCase()))
        );
        if (myTasks.length > 0) {
          const pending = myTasks.filter((t: any) => t.status !== 'COMPLETED').length;
          const completed = myTasks.filter((t: any) => t.status === 'COMPLETED').length;
          setTasksCount({ total: myTasks.length, pending, completed });
        }
      }
    } catch (e) { }
  };

  const handleClockIn = async () => {
    if (isClockedIn || todayRecord?.status === 'COMPLETED' || todayRecord?.status === 'HALF_DAY') {
      toast.error('Only 1 clock-in is allowed per day.');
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

      const now = new Date();
      let timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      let dbId: string | undefined;
      let startTs = now.getTime();
      let serverDistance = geoCheck.distanceMeters;
      let serverGeoStatus: string | undefined;
      let serverGeoVerified: boolean | undefined;
      const liveLocLabel =
        geoCheck.cachedLabel ||
        (geoCheck.latitude !== undefined && geoCheck.longitude !== undefined
          ? await resolveLiveLocationLabel(geoCheck.latitude, geoCheck.longitude)
          : getCachedLoginLocation()?.label || workLocation);
      setWorkLocation(liveLocLabel);

      let savedLocation = liveLocLabel;
      try {
        const res = await clientApi.clockIn({
          location: liveLocLabel,
          notes: 'Clocked in via Live Phone GPS',
          latitude: geoCheck.latitude,
          longitude: geoCheck.longitude,
        });
        const data = res.data?.data;
        if (data) {
          if (data.clockIn) {
            startTs = new Date(data.clockIn).getTime();
            timeStr = new Date(data.clockIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          }
          dbId = data.id;
          if (data.location) savedLocation = data.location;
          if (typeof data.distanceFromOfficeMeters === 'number') {
            serverDistance = data.distanceFromOfficeMeters;
          }
          serverGeoStatus = data.geofenceStatus ?? undefined;
          serverGeoVerified = data.geofenceVerified ?? undefined;
        }
      } catch (apiErr: any) {
        const msg =
          apiErr?.response?.data?.message ||
          'Could not reach server to save your clock-in. Please wait a few seconds and try again.';
        setGeofenceError(msg);
        toast.error(msg);
        setPunchLoading(false);
        return;
      }

      const newRecord = clientEmployeeService.recordAttendance({
        id: dbId,
        employeeId: employeeId,
        employeeName: employeeName,
        department: user?.department || 'Logistics & Supply Chain',
        date: getTodayIstDate(),
        loginTime: timeStr,
        logoutTime: null,
        clockInTimestamp: startTs,
        durationMinutes: null,
        status: 'LOGGED_IN',
        location: savedLocation,
        clockInLatitude: geoCheck.latitude,
        clockInLongitude: geoCheck.longitude,
        notes: 'Clocked in via Live Phone GPS',
        distanceFromOfficeMeters: serverDistance,
        geofenceVerified: serverGeoVerified,
        geofenceStatus: serverGeoStatus,
      });
      setTodayRecord(newRecord);
      setIsClockedIn(true);
      toast.success(`Clocked in at ${timeStr}. Live working location saved: ${liveLocLabel}. Only 1 login allowed today.`);
    } catch (e: any) {
      toast.error('Could not clock in: ' + (e.message || 'Please try again'));
    } finally {
      setPunchLoading(false);
    }
  };

  const handleClockOut = async () => {
    if (!todayRecord || todayRecord.logoutTime) {
      toast.error('Only 1 clock-out is allowed per day.');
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

      const now = new Date();
      let timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const fallbackStart = todayRecord.clockInTimestamp || now.getTime();
      let durationMins = Math.max(1, Math.round((now.getTime() - fallbackStart) / 60000));
      const liveOutLabel =
        geoCheck.cachedLabel ||
        (geoCheck.latitude !== undefined && geoCheck.longitude !== undefined
          ? await resolveLiveLocationLabel(geoCheck.latitude, geoCheck.longitude)
          : getCachedLoginLocation()?.label || todayRecord.location || workLocation);
      let savedOutLocation = liveOutLabel;

      try {
        const res = await clientApi.clockOut({
          location: liveOutLabel,
          notes: (todayRecord.notes || '') + ' | Clocked out successfully at end of shift',
          latitude: geoCheck.latitude,
          longitude: geoCheck.longitude,
        });
        const data = res.data?.data;
        if (data) {
          if (data.clockOut) {
            timeStr = new Date(data.clockOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          }
          if (typeof data.durationMinutes === 'number') {
            durationMins = data.durationMinutes;
          }
          if (data.clockOutLocation) savedOutLocation = data.clockOutLocation;
        }
      } catch (apiErr: any) {
        const rawMsg = apiErr?.response?.data?.message || '';
        if (rawMsg.toLowerCase().includes('no clock-in record found')) {
          clientEmployeeService.clearAttendanceForEmployeeDate(employeeId, getTodayIstDate());
          setTodayRecord(null);
          setIsClockedIn(false);
          const resetMsg = 'Your earlier clock-in was only cached locally. Status reset — please click Start Work (Clock In) again.';
          setGeofenceError(resetMsg);
          toast.error(resetMsg);
          setPunchLoading(false);
          return;
        }
        const msg =
          rawMsg || 'Could not reach server to save your clock-out. Please try again.';
        setGeofenceError(msg);
        toast.error(msg);
        setPunchLoading(false);
        return;
      }

      const updated = clientEmployeeService.recordAttendance({
        ...todayRecord,
        logoutTime: timeStr,
        clockOutTimestamp: now.getTime(),
        clockOutLocation: savedOutLocation,
        clockOutLatitude: geoCheck.latitude,
        clockOutLongitude: geoCheck.longitude,
        status: 'COMPLETED',
        durationMinutes: durationMins,
        notes: (todayRecord.notes || '') + ` | Completed (${formatWorkedDuration(durationMins)})`,
      });
      setTodayRecord(updated);
      setIsClockedIn(false);
      toast.success(`Clocked out at ${timeStr}. Total Attendance Marked: ${formatWorkedDuration(durationMins)}.`);
    } catch (e: any) {
      toast.error('Could not clock out: ' + (e.message || 'Please try again'));
    } finally {
      setPunchLoading(false);
    }
  };

  const toggleTask = (id: string) => {
    setTodayChecklist((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const next = !t.done;
          if (next) toast.success(`Completed: ${t.title}`);
          return { ...t, done: next };
        }
        return t;
      })
    );
  };

  const formattedDate = formatDateWithWeekday(currentTime, dateFmt);

  const formattedTime = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="space-y-6">
      {/* Top Welcome Card matching Client Admin layout and colors */}
      <div className="bg-gradient-to-r from-[#003B73] via-[#0055A5] to-[#0077CC] text-white rounded-2xl p-6 sm:p-7 shadow-xs relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-semibold backdrop-blur-sm mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Nandha Logistics (nandha-org) &bull; Employee Self-Service</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Welcome back, {employeeName}!
            </h1>
            <p className="text-blue-100 text-xs sm:text-sm mt-1 max-w-xl">
              Here is your daily operational desk. Record attendance, check company jobs, track assigned tasks, and apply for leaves.
            </p>
          </div>

          <div className="text-left md:text-right bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/20 shrink-0">
            <div className="text-xs text-blue-200 font-medium">{formattedDate}</div>
            <div className="text-2xl font-black tracking-tight text-white font-mono mt-0.5">
              {formattedTime}
            </div>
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
                className={`w-3 h-3 rounded-full ${isClockedIn ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'
                  }`}
              ></span>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Today&apos;s Live Attendance Status
              </span>
            </div>

            <div className="flex items-center space-x-3">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                {isClockedIn
                  ? 'You are Currently On Duty'
                  : todayRecord?.status === 'COMPLETED'
                    ? 'Shift Completed for Today'
                    : 'You have not Clocked In yet today'}
              </h2>
            </div>

            <p className="text-xs text-slate-500 max-w-lg leading-relaxed">
              {isClockedIn ? (
                <>
                  You clocked in at <strong className="text-slate-800">{todayRecord?.loginTime}</strong>. Only 1 clock-in is allowed per day. Click End Work when your shift ends.
                </>
              ) : todayRecord?.status === 'COMPLETED' || todayRecord?.status === 'HALF_DAY' ? (
                <>
                  Shift completed today: <strong className="text-slate-800">{todayRecord.loginTime}</strong> &rarr;{' '}
                  <strong className="text-slate-800">{todayRecord.logoutTime}</strong>{' '}
                  (<strong className="text-emerald-700">{formatWorkedDuration(todayRecord.durationMinutes)}</strong> logged). Login is locked until tomorrow.
                </>
              ) : (
                <>
                  Work from anywhere — your live GPS location is saved automatically when you start and end work (once per day).
                </>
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
                onClick={() => detectLiveDeviceLocation(geofenceConfig)}
                disabled={detectingLocation}
                className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                title="Refresh live GPS location"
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
                className="w-full sm:w-auto px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-sm tracking-wide shadow-md shadow-emerald-600/20 hover:shadow-emerald-600/30 transition-all flex items-center justify-center space-x-3 active:scale-[0.98] cursor-pointer disabled:opacity-50"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>{punchLoading ? 'SAVING LOCATION...' : 'START WORK (CLOCK IN)'}</span>
              </button>
            )}

            {isClockedIn && !todayRecord?.logoutTime && (
              <button
                onClick={handleClockOut}
                disabled={punchLoading}
                className="w-full sm:w-auto px-8 py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-sm tracking-wide shadow-md shadow-rose-600/20 hover:shadow-rose-600/30 transition-all flex items-center justify-center space-x-3 active:scale-[0.98] cursor-pointer disabled:opacity-50"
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
              to="/portal/employee/attendance"
              className="w-full sm:w-auto px-5 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs tracking-wide transition flex items-center justify-center space-x-2"
            >
              <span>View Shift History</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Summary Stat Cards matching Client Admin Colors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center space-x-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isClockedIn ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'
            }`}>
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

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <ListTodo className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">My Tasks Today</div>
            <div className="text-base font-black text-slate-900 mt-0.5">
              {tasksCount.pending} Pending
            </div>
            <div className="text-[11px] text-slate-500">
              {tasksCount.completed} completed today
            </div>
          </div>
        </div>

        <Link
          to="/portal/employee/attendance?tab=leaves&apply=1"
          className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center space-x-4 hover:border-purple-300 transition-colors"
        >
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Leaves Available</div>
            <div className="text-base font-black text-slate-900 mt-0.5">
              {leaveBalance.casualAvailable + leaveBalance.sickAvailable + leaveBalance.earnedAvailable} Days Left
            </div>
            <div className="text-[11px] text-slate-500">
              Casual: {leaveBalance.casualAvailable} &bull; Sick: {leaveBalance.sickAvailable} &bull; Paid: {leaveBalance.earnedAvailable}
            </div>
          </div>
        </Link>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Attendance Rate</div>
            <div className="text-base font-black text-slate-900 mt-0.5">96% Present</div>
            <div className="text-[11px] text-slate-500">19 shifts logged in Nov</div>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Daily Checklist + Announcements from Admin */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 spans): Today's Work Checklist */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Today&apos;s Work Checklist</h2>
              <p className="text-xs text-slate-500">Click the circle to mark what you have finished.</p>
            </div>
            <Link
              to="/portal/employee/tasks"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
            >
              <span>All Tasks ({tasksCount.total})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {todayChecklist.map((task) => (
              <div
                key={task.id}
                onClick={() => toggleTask(task.id)}
                className={`p-3.5 rounded-xl border transition-all flex items-start space-x-3 cursor-pointer ${task.done
                    ? 'bg-slate-50/80 border-slate-200 text-slate-400'
                    : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-xs text-slate-800'
                  }`}
              >
                <button
                  type="button"
                  className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border transition ${task.done
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 bg-white hover:border-blue-500'
                    }`}
                >
                  {task.done && <CheckCircle2 className="w-4 h-4 text-white" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium leading-snug ${task.done ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                    {task.title}
                  </p>
                  <span className="text-[10px] text-slate-400 mt-1 block">Scheduled: {task.time}</span>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${task.done ? 'bg-slate-200 text-slate-600' : 'bg-blue-50 text-blue-700'
                    }`}
                >
                  {task.done ? 'Done' : 'To Do'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column (1 span): Announcements from Client Admin */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
                <Megaphone className="w-4 h-4 text-blue-600" />
                <span>Company Announcements</span>
              </div>
              <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                Admin Synced
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              {announcements.map((anc) => (
                <div key={anc.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="font-bold text-slate-900 text-xs leading-snug">{anc.title}</div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span>{anc.author}</span>
                    <span>{anc.timeAgo}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Shift Timing Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-2.5 text-xs">
            <h2 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Shift Timings</h2>
            <div className="flex justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
              <span className="text-slate-600">Day Shift:</span>
              <span className="font-bold text-slate-900">09:00 AM - 06:00 PM</span>
            </div>
            <div className="flex justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
              <span className="text-slate-600">Reporting Lead:</span>
              <span className="font-bold text-blue-600">Nandha Mancha</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
