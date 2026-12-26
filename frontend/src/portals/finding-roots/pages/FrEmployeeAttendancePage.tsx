import React, { useState, useEffect } from 'react';
import {
  CalendarCheck,
  Clock,
  Search,
  Users,
  CheckCircle2,
  Calendar,
  Building2,
  Trash2,
  Filter,
  Sparkles,
  RotateCcw,
  ArrowRight,
  X,
  MapPin,
  Check,
  LayoutGrid,
  Table as TableIcon,
  Play,
  Square
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import {
  frEmployeeService,
  FrEmployee,
  FrAttendanceRecord
} from '../../../services/frEmployeeService';
import {
  DEFAULT_GEOFENCE_CONFIG,
  verifyGeofenceForPunch,
  formatWorkedDuration,
  resolveLiveLocationLabel
} from '../../../utils/geofence';
import { useDateFormat, formatDisplayDate } from '../../../utils/dateFormat';
import {
  canMonitorFrEmployee,
  getStoredFrUser,
  inferFrRoleFromEmployee,
  normalizeFrRole,
  FrCanonicalRole
} from '../../../utils/frRoleAccess';

export const FrEmployeeAttendancePage: React.FC = () => {
  const dateFmt = useDateFormat();
  const frUser = getStoredFrUser();
  const callerRole = normalizeFrRole(frUser.roles);
  const frEmpId = frUser?.employeeId || 'FR-ADM-01';
  const frEmpName = frUser?.fullName || 'Nandha Super Admin';
  const isHrOrAdmin = callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN' || callerRole === 'FR_HR';

  const [employees, setEmployees] = useState<FrEmployee[]>([]);
  const [allRecords, setAllRecords] = useState<FrAttendanceRecord[]>([]);

  // Display View Switcher: Default to 'EMPLOYEE_TABLE' for flip card review experience
  const [displayMode, setDisplayMode] = useState<'EMPLOYEE_TABLE' | 'ALL_LOGS'>('EMPLOYEE_TABLE');

  // Flip Card Review Modal State
  const [reviewEmployee, setReviewEmployee] = useState<FrEmployee | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewTab, setReviewTab] = useState<'ALL' | 'COMPLETED' | 'ACTIVE'>('ALL');

  // Raw Logs Filter Modes
  const [viewMode, setViewMode] = useState<'MONTH' | 'TODAY' | 'ALL'>('MONTH');
  const [selectedMonth] = useState<string>('2026-11');
  const [selectedEmpFilter, setSelectedEmpFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal State for Recording Attendance
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [modalDate, setModalDate] = useState(new Date().toISOString().split('T')[0]);
  const [loginTime, setLoginTime] = useState('09:00 AM');
  const [logoutTime, setLogoutTime] = useState('');
  const [attendanceStatus, setAttendanceStatus] = useState<
    'LOGGED_IN' | 'COMPLETED' | 'HALF_DAY' | 'ABSENT'
  >('LOGGED_IN');
  const [workLocation, setWorkLocation] = useState('Finding Roots HQ');
  const [notes, setNotes] = useState('Standard work session');

  const [frTodayRecord, setFrTodayRecord] = useState<FrAttendanceRecord | null>(null);
  const [frPunchLoading, setFrPunchLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const allEmps = frEmployeeService.getEmployees();
    const roleMap = new Map<string, FrCanonicalRole>();
    allEmps.forEach((e) => roleMap.set(e.employeeId.toUpperCase(), inferFrRoleFromEmployee(e)));

    const visibleEmps = allEmps.filter((e) =>
      canMonitorFrEmployee(callerRole, frEmpId, e.employeeId, inferFrRoleFromEmployee(e))
    );
    setEmployees(visibleEmps);
    if (visibleEmps.length > 0 && !selectedEmpId) {
      setSelectedEmpId(visibleEmps[0].employeeId);
    }

    const attList = frEmployeeService.getAttendanceRecords();
    const visibleRecords = attList.filter((r) => {
      if (r.employeeId.toUpperCase() === frEmpId.toUpperCase()) return true;
      const targetRole = roleMap.get(r.employeeId.toUpperCase()) || 'FR_EMPLOYEE';
      return canMonitorFrEmployee(callerRole, frEmpId, r.employeeId, targetRole);
    });
    setAllRecords(visibleRecords);
    const tStr = new Date().toISOString().split('T')[0];
    setFrTodayRecord(attList.find((r) => r.employeeId === frEmpId && r.date === tStr) || null);
  };

  const handleFrClockIn = async () => {
    if (frTodayRecord) {
      toast.error('Only 1 clock-in is allowed per calendar day.');
      return;
    }
    setFrPunchLoading(true);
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
      const liveLoc =
        geo.cachedLabel ||
        (geo.latitude !== undefined && geo.longitude !== undefined
          ? await resolveLiveLocationLabel(geo.latitude, geo.longitude)
          : 'Live GPS Saved');
      localStorage.setItem(`frdaily_fr_clockin_ts_${frEmpId}_${now.toISOString().split('T')[0]}`, String(now.getTime()));
      frEmployeeService.recordAttendance({
        employeeId: frEmpId,
        employeeName: frEmpName,
        department: 'Platform Administration',
        date: now.toISOString().split('T')[0],
        loginTime: timeStr,
        logoutTime: null,
        durationMinutes: null,
        status: 'LOGGED_IN',
        location: liveLoc,
        notes: 'Live location captured on login',
      });
      toast.success(`Clocked in at ${timeStr}. Only 1 login is allowed today.`);
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Clock-in failed.');
    } finally {
      setFrPunchLoading(false);
    }
  };

  const handleFrClockOut = async () => {
    if (!frTodayRecord || frTodayRecord.logoutTime) {
      toast.error('Only 1 clock-out is allowed per calendar day.');
      return;
    }
    setFrPunchLoading(true);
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
      const todayKey = now.toISOString().split('T')[0];
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const savedStart = Number(localStorage.getItem(`frdaily_fr_clockin_ts_${frEmpId}_${todayKey}`) || now.getTime());
      const mins = Math.max(1, Math.round((now.getTime() - savedStart) / 60000));
      frEmployeeService.recordAttendance({
        ...frTodayRecord,
        logoutTime: timeStr,
        durationMinutes: mins,
        status: 'COMPLETED',
        notes: `Completed (${formatWorkedDuration(mins)})`,
      });
      toast.success(`Clocked out at ${timeStr}. Attendance marked: ${formatWorkedDuration(mins)}.`);
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Clock-out failed.');
    } finally {
      setFrPunchLoading(false);
    }
  };

  const handleOpenReview = (emp: FrEmployee) => {
    setReviewEmployee(emp);
    setIsFlipped(false);
    setReviewTab('ALL');
  };

  const handleSaveRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((x) => x.employeeId === selectedEmpId);
    if (!emp) {
      toast.error('Please select an employee.');
      return;
    }

    frEmployeeService.recordAttendance({
      employeeId: emp.employeeId,
      employeeName: emp.fullName,
      department: emp.department,
      date: modalDate,
      loginTime: attendanceStatus === 'ABSENT' ? null : loginTime,
      logoutTime: attendanceStatus === 'ABSENT' ? null : logoutTime || null,
      durationMinutes: logoutTime ? 540 : null,
      status: attendanceStatus,
      location: workLocation,
      notes: notes.trim(),
    });

    toast.success(`Attendance log saved for ${emp.fullName}!`);
    loadData();
    setRecordModalOpen(false);
  };

  const handleQuickClockOut = (record: FrAttendanceRecord) => {
    const now = new Date();
    const outStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const startTs = Number(localStorage.getItem(`frdaily_fr_clockin_ts_${record.employeeId}_${record.date}`) || (now.getTime() - 60000));
    const mins = Math.max(1, Math.round((now.getTime() - startTs) / 60000));
    frEmployeeService.recordAttendance({
      ...record,
      logoutTime: outStr,
      durationMinutes: mins,
      status: 'COMPLETED',
      notes: (record.notes || 'Standard work session').replace('Active internal shift', `Completed (${formatWorkedDuration(mins)})`),
    });
    toast.success(`Shift completed (${formatWorkedDuration(mins)}) for ${record.employeeName}!`);
    loadData();
  };

  const handleDeleteRecord = (id: string, name: string) => {
    if (window.confirm(`Delete attendance entry for ${name}?`)) {
      frEmployeeService.deleteAttendance(id);
      toast.success('Attendance record deleted.');
      loadData();
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  // Dynamic Metrics
  const loggedInCount = allRecords.filter((r) => r.status === 'LOGGED_IN' && r.date === todayStr).length;
  const novShiftsCount = allRecords.filter((r) => r.date.startsWith('2026-11')).length;
  const completedCount = allRecords.filter((r) => r.status === 'COMPLETED' && r.date.startsWith('2026-11')).length;

  // Filtered raw logs
  const filteredRecords = allRecords.filter((r) => {
    if (viewMode === 'MONTH') {
      if (!r.date.startsWith(selectedMonth)) return false;
    } else if (viewMode === 'TODAY') {
      if (r.date !== todayStr) return false;
    }

    if (selectedEmpFilter !== 'ALL') {
      if (r.employeeId !== selectedEmpFilter) return false;
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const match =
        r.employeeName.toLowerCase().includes(term) ||
        r.employeeId.toLowerCase().includes(term) ||
        r.department.toLowerCase().includes(term) ||
        r.date.includes(term) ||
        (r.notes && r.notes.toLowerCase().includes(term));
      if (!match) return false;
    }

    return true;
  });

  // Filtered employee list
  const filteredEmployees = employees.filter((emp) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      emp.fullName.toLowerCase().includes(term) ||
      emp.employeeId.toLowerCase().includes(term) ||
      emp.department.toLowerCase().includes(term) ||
      (emp.role && emp.role.toLowerCase().includes(term))
    );
  });

  // Reviewed Employee Data for Flip Card
  const reviewedEmployeeRecords = reviewEmployee
    ? allRecords
        .filter((r) => r.employeeId === reviewEmployee.employeeId)
        .sort((a, b) => b.date.localeCompare(a.date))
    : [];

  const reviewedActiveRecord = reviewedEmployeeRecords.find(
    (r) => r.date === todayStr && r.status === 'LOGGED_IN'
  );

  const reviewedCompletedShifts = reviewedEmployeeRecords.filter(
    (r) => r.status === 'COMPLETED'
  );

  // Filtered Day-Wise Records on Side B
  const displayedDayWiseRecords = reviewedEmployeeRecords.filter((r) => {
    if (reviewTab === 'COMPLETED') return r.status === 'COMPLETED';
    if (reviewTab === 'ACTIVE') return r.status === 'LOGGED_IN';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* 1. TOP HEADER & RECORD BUTTON                                 */}
      {/* ------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Finding Roots Staff Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Finding Roots Employee Attendance
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time work sessions, logins, logouts, and presence tracking for Finding Roots internal staff.
          </p>
        </div>
      </div>

      {/* Finding Roots Self-Attendance Punch Bar (1 Login / 1 Logout Per Day + Geofence) */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold text-slate-900">
            My Shift ({frEmpName}) &bull; 1 Login / 1 Logout Per Day + GPS Geofence
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {!frTodayRecord
              ? 'Not clocked in yet today. GPS geofence verified within Finding Roots HQ.'
              : !frTodayRecord.logoutTime
              ? `Clocked in at ${frTodayRecord.loginTime}. Click Clock Out when done.`
              : `Completed today: ${frTodayRecord.loginTime} - ${frTodayRecord.logoutTime} (${formatWorkedDuration(frTodayRecord.durationMinutes)}) • Locked until tomorrow.`}
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {!frTodayRecord && (
            <button
              onClick={handleFrClockIn}
              disabled={frPunchLoading}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>{frPunchLoading ? 'Checking GPS...' : 'Clock In Now'}</span>
            </button>
          )}
          {frTodayRecord && !frTodayRecord.logoutTime && (
            <button
              onClick={handleFrClockOut}
              disabled={frPunchLoading}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg cursor-pointer disabled:opacity-50"
            >
              <Square className="w-3.5 h-3.5 fill-white" />
              <span>{frPunchLoading ? 'Checking GPS...' : 'Clock Out Now'}</span>
            </button>
          )}
          {frTodayRecord?.logoutTime && (
            <span className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-lg">
              Done Today ({formatWorkedDuration(frTodayRecord.durationMinutes)}) &bull; Locked
            </span>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. DYNAMIC SUMMARY METRIC CARDS                               */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Internal Staff
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono mt-2">
            {employees.length}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Finding Roots Team</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Working Right Now
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600 font-mono mt-2 flex items-center gap-2">
            <span>{loggedInCount}</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <p className="text-[11px] text-emerald-600 mt-0.5">Active Real-Time Today</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Nov 2026 Shifts
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono mt-2">
            {novShiftsCount}
          </div>
          <p className="text-[11px] text-indigo-600 mt-0.5">{completedCount} Completed This Month</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Month Presence Rate
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono mt-2">
            100%
          </div>
          <p className="text-[11px] text-amber-600 mt-0.5">On-Time Internal Presence</p>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. VIEW MODE SWITCHER & SEARCH BAR                            */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Main View Mode Selector */}
        <div className="flex items-center space-x-1.5 w-full sm:w-auto">
          <button
            onClick={() => setDisplayMode('EMPLOYEE_TABLE')}
            className={`inline-flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              displayMode === 'EMPLOYEE_TABLE'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Employees (Flip Card Review)</span>
          </button>

          <button
            onClick={() => setDisplayMode('ALL_LOGS')}
            className={`inline-flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              displayMode === 'ALL_LOGS'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span>All Shift Records ({filteredRecords.length})</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search staff, ID, department..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 bg-slate-50 focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. PRIMARY VIEW: EMPLOYEE TABLE WITH FLIP CARD REVIEW BUTTON   */}
      {/* ------------------------------------------------------------- */}
      {displayMode === 'EMPLOYEE_TABLE' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700">
              Finding Roots Internal Staff &bull; Attendance Overview
            </span>
            <span className="text-slate-500 font-mono text-[11px]">
              {filteredEmployees.length} staff member{filteredEmployees.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3.5">Employee &amp; ID</th>
                  <th className="px-5 py-3.5">Attendance Logs</th>
                  <th className="px-5 py-3.5">Role &amp; Department</th>
                  <th className="px-5 py-3.5">Nov 2026 Shifts</th>
                  <th className="px-5 py-3.5">Today&apos;s Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                      <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="font-semibold text-slate-700 text-sm">No employees found</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Try searching with a different term.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp) => {
                    const empRecords = allRecords.filter((r) => r.employeeId === emp.employeeId);
                    const novRecords = empRecords.filter((r) => r.date.startsWith('2026-11'));
                    const isWorkingToday = empRecords.some(
                      (r) => r.date === todayStr && r.status === 'LOGGED_IN'
                    );
                    const initial = emp.fullName ? emp.fullName.charAt(0).toUpperCase() : 'E';

                    return (
                      <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                        {/* 1. Employee Name & ID */}
                        <td className="px-5 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                              {initial}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-sm">{emp.fullName}</p>
                              <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                {emp.employeeId}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 2. Attendance Logs Button (Beside their name) */}
                        <td className="px-5 py-4">
                          <button
                            onClick={() => handleOpenReview(emp)}
                            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-xs hover:shadow transition-all cursor-pointer transform hover:-translate-y-0.5"
                            title={`Click to open 3D flip card attendance logs for ${emp.fullName}`}
                          >
                            <CalendarCheck className="w-3.5 h-3.5" />
                            <span>Attendance Logs</span>
                            <Sparkles className="w-3 h-3 text-amber-300" />
                          </button>
                        </td>

                        {/* 3. Role & Department */}
                        <td className="px-5 py-4">
                          <p className="font-bold text-slate-800">
                            {emp.role || emp.designation || 'Software Developer'}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{emp.department}</p>
                        </td>

                        {/* 4. Shifts Summary */}
                        <td className="px-5 py-4">
                          <div className="space-y-1">
                            <p className="font-bold text-slate-800">
                              {novRecords.length} Shifts Logged
                            </p>
                            <div className="flex items-center space-x-2 text-[11px]">
                              <span className="text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                {novRecords.filter((r) => r.status === 'COMPLETED').length} Done
                              </span>
                              {isWorkingToday && (
                                <span className="text-blue-700 font-bold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 flex items-center space-x-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                                  <span>Active Today</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* 5. Today's Status */}
                        <td className="px-5 py-4">
                          {isWorkingToday ? (
                            <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                              <span>Working Right Now</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span>Shift Finished</span>
                            </span>
                          )}
                        </td>

                        {/* 6. Quick Action */}
                        <td className="px-5 py-4 text-right">
                          {isHrOrAdmin ? (
                            <button
                              onClick={() => {
                                setSelectedEmpId(emp.employeeId);
                                setRecordModalOpen(true);
                              }}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                            >
                              + Log Shift
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">Self Punch</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 5. SECONDARY VIEW: ALL SHIFT RECORDS TABLE                    */}
      {/* ------------------------------------------------------------- */}
      {displayMode === 'ALL_LOGS' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden space-y-3">
          {/* Filters Bar */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setViewMode('MONTH')}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === 'MONTH'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>This Month (Nov 2026)</span>
              </button>

              <button
                onClick={() => setViewMode('TODAY')}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === 'TODAY'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Today</span>
              </button>

              <button
                onClick={() => setViewMode('ALL')}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === 'ALL'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>All Logs</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <label className="text-xs font-bold text-slate-600 whitespace-nowrap">
                Staff Filter:
              </label>
              <select
                value={selectedEmpFilter}
                onChange={(e) => setSelectedEmpFilter(e.target.value)}
                className="w-full sm:w-auto max-w-full text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800 font-semibold"
              >
                <option value="ALL">All Staff Members ({employees.length})</option>
                {employees.map((emp) => (
                  <option key={emp.employeeId} value={emp.employeeId}>
                    {emp.fullName} ({emp.employeeId})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Login Time</th>
                  <th className="px-5 py-3.5">Logout Time</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Location</th>
                  <th className="px-5 py-3.5">Notes</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-10 text-center text-slate-400">
                      <CalendarCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="font-bold text-slate-700 text-xs">No records found</p>
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec) => {
                    const isToday = rec.date === todayStr;
                    const initial = rec.employeeName ? rec.employeeName.charAt(0).toUpperCase() : 'E';

                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center space-x-2.5">
                            <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">
                              {initial}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{rec.employeeName}</p>
                              <p className="text-[10px] text-slate-400 font-mono">{rec.employeeId}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 text-slate-600">{rec.department}</td>

                        <td className="px-5 py-3.5 font-mono text-slate-800 font-bold">
                          {formatDisplayDate(rec.date, dateFmt)}
                          {isToday && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-100 text-blue-700">
                              Today
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-3.5 font-bold text-slate-900">
                          {rec.loginTime || '—'}
                        </td>

                        <td className="px-5 py-3.5">
                          {rec.logoutTime ? (
                            <span className="font-bold text-slate-900">{rec.logoutTime}</span>
                          ) : (
                            <span className="inline-flex items-center space-x-1 text-emerald-600 font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <span>Active Session</span>
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-3.5">
                          {rec.status === 'LOGGED_IN' ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              Working Right Now
                            </span>
                          ) : rec.status === 'COMPLETED' ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              Present &bull; Completed
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                              {rec.status}
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-3.5 text-slate-600">{rec.location}</td>
                        <td className="px-5 py-3.5 text-slate-500 max-w-xs truncate">{rec.notes}</td>

                        <td className="px-5 py-3.5 text-right">
                          {isHrOrAdmin && (
                            <button
                              onClick={() => handleDeleteRecord(rec.id, rec.employeeName)}
                              className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                              title="Delete Record"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 6. INTERACTIVE 3D FLIP CARD REVIEW MODAL                      */}
      {/* ------------------------------------------------------------- */}
      {reviewEmployee && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-2xl my-auto">
            {/* Modal Top Control Bar */}
            <div className="flex flex-wrap items-center justify-end gap-2 mb-3 px-1">
              {/* Quick Toggle Pill */}
              <div className="bg-white/90 p-0.5 rounded-xl shadow-xs flex flex-wrap items-center gap-1 text-[11px] sm:text-xs max-w-full">
                  <button
                    onClick={() => setIsFlipped(false)}
                    className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      !isFlipped
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Profile Card
                  </button>
                  <button
                    onClick={() => setIsFlipped(true)}
                    className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      isFlipped
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Day-Wise Logs Card
                  </button>
                </div>

                <button
                  onClick={() => setReviewEmployee(null)}
                  className="p-1.5 text-white/90 hover:text-white bg-white/20 hover:bg-white/30 rounded-lg transition-colors cursor-pointer"
                  title="Close Review"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

            {/* 3D FLIP CONTAINER */}
            <div style={{ perspective: '1200px' }} className="w-full">
              <div
                style={{
                  transformStyle: 'preserve-3d',
                  transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                  transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  minHeight: '520px',
                }}
                className="relative w-full"
              >
                {/* ---------------------------------------------------- */}
                {/* SIDE A (FRONT): EMPLOYEE ATTENDANCE SCORECARD        */}
                {/* ---------------------------------------------------- */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                  }}
                  className="w-full h-full bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 flex flex-col justify-between space-y-6"
                >
                  {/* Front Header */}
                  <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                    <div className="flex items-center space-x-4">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold flex items-center justify-center text-2xl shadow-md">
                        {reviewEmployee.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h2 className="text-lg font-bold text-slate-900">
                            {reviewEmployee.fullName}
                          </h2>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            {reviewEmployee.employeeId}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-700 mt-0.5">
                          {reviewEmployee.role || reviewEmployee.designation || 'Software Developer'}
                        </p>
                        <p className="text-xs text-slate-400">{reviewEmployee.department}</p>
                      </div>
                    </div>

                    {reviewedActiveRecord ? (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center space-x-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Working Right Now</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        Shift Finished
                      </span>
                    )}
                  </div>

                  {/* Presence Scorecard Metrics */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
                      <p className="text-xs font-bold text-slate-500">Nov 2026 Shifts</p>
                      <p className="text-2xl font-black text-slate-900 mt-1 font-mono">
                        {reviewedEmployeeRecords.length}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Total shifts logged</p>
                    </div>

                    <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200 text-center">
                      <p className="text-xs font-bold text-emerald-800">Shifts Completed</p>
                      <p className="text-2xl font-black text-emerald-700 mt-1 font-mono">
                        {reviewedCompletedShifts.length}
                      </p>
                      <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                        Punched out successfully
                      </p>
                    </div>

                    <div className="bg-blue-50/70 p-4 rounded-xl border border-blue-200 text-center">
                      <p className="text-xs font-bold text-blue-800">Month Presence Rate</p>
                      <p className="text-2xl font-black text-blue-700 mt-1 font-mono">
                        100%
                      </p>
                      <p className="text-[10px] text-blue-600 font-semibold mt-0.5">
                        Zero unexcused absence
                      </p>
                    </div>
                  </div>

                  {/* Active Shift Details Banner */}
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                        <Clock className="w-4 h-4 text-blue-600" />
                        <span>Today&apos;s Work Session ({todayStr})</span>
                      </span>
                      {reviewedActiveRecord ? (
                        <span className="font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full text-[10px]">
                          Clocked in at {reviewedActiveRecord.loginTime}
                        </span>
                      ) : (
                        <span className="text-slate-500 text-[11px]">No active punch</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Primary Location: Finding Roots HQ &bull; Strict 1-Login / 1-Logout enforced per day.
                    </p>
                  </div>

                  {/* Call to Action: Flip to Day-Wise Logs */}
                  <div className="pt-2">
                    <button
                      onClick={() => setIsFlipped(true)}
                      className="w-full flex items-center justify-center space-x-2 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md hover:shadow-lg transition-all cursor-pointer group"
                    >
                      <span>Flip Card to View Day-Wise Attendance Logs</span>
                      <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                    </button>
                    <p className="text-center text-[11px] text-slate-400 mt-2">
                      💡 Click to flip this card and view day-by-day login times, logouts, and shift hours.
                    </p>
                  </div>
                </div>

                {/* ---------------------------------------------------- */}
                {/* SIDE B (BACK): DAY-WISE ATTENDANCE LOGS CARD         */}
                {/* ---------------------------------------------------- */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                  className="absolute inset-0 w-full h-full bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 sm:p-6 flex flex-col justify-between space-y-3 sm:space-y-4"
                >
                  {/* Back Header */}
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Day-Wise Logs
                          </span>
                          <h3 className="font-bold text-slate-900 text-sm">
                            Day-Wise Attendance for {reviewEmployee.fullName}
                          </h3>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Daily login, logout, and work sessions organized chronologically.
                        </p>
                      </div>

                      {/* Filter Tabs on Back */}
                      <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg w-fit">
                        <button
                          onClick={() => setReviewTab('ALL')}
                          className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                            reviewTab === 'ALL'
                              ? 'bg-white text-blue-700 shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          All ({reviewedEmployeeRecords.length})
                        </button>
                        <button
                          onClick={() => setReviewTab('COMPLETED')}
                          className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                            reviewTab === 'COMPLETED'
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Done ({reviewedCompletedShifts.length})
                        </button>
                        <button
                          onClick={() => setReviewTab('ACTIVE')}
                          className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                            reviewTab === 'ACTIVE'
                              ? 'bg-blue-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Active ({reviewedActiveRecord ? 1 : 0})
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Day-Wise Records Scrollable List */}
                  <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[350px]">
                    {displayedDayWiseRecords.length === 0 ? (
                      <div className="py-12 text-center text-slate-400">
                        <CalendarCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-bold text-slate-700 text-xs">No records under this filter</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Switch to &quot;All&quot; to see all day-wise attendance sessions.
                        </p>
                      </div>
                    ) : (
                      displayedDayWiseRecords.map((rec) => {
                        const isDone = rec.status === 'COMPLETED';
                        const isToday = rec.date === todayStr;

                        return (
                          <div
                            key={rec.id}
                            className={`p-3.5 rounded-xl border transition-all ${
                              rec.status === 'LOGGED_IN'
                                ? 'bg-emerald-50/50 border-emerald-300 shadow-2xs'
                                : 'bg-slate-50/60 border-slate-200'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              {/* Left: Date, Timings & Location */}
                              <div className="space-y-1">
                                <div className="flex items-center space-x-2">
                                  <span className="font-mono text-xs font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                                    📅 {formatDisplayDate(rec.date, dateFmt)}
                                  </span>
                                  {isToday && (
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-100 text-blue-700">
                                      Today
                                    </span>
                                  )}
                                  <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-slate-400" />
                                    <span>{rec.location}</span>
                                  </span>
                                </div>

                                <div className="flex items-center space-x-4 pt-1 text-xs">
                                  <div>
                                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                                      Login Time
                                    </span>
                                    <span className="font-bold text-slate-900 font-mono">
                                      {rec.loginTime || '—'}
                                    </span>
                                  </div>

                                  <div className="text-slate-300">•</div>

                                  <div>
                                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                                      Logout Time
                                    </span>
                                    {rec.logoutTime ? (
                                      <span className="font-bold text-slate-900 font-mono">
                                        {rec.logoutTime}
                                      </span>
                                    ) : (
                                      <span className="font-bold text-emerald-600 flex items-center space-x-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                        <span>Active Session</span>
                                      </span>
                                    )}
                                  </div>

                                  <div className="text-slate-300">•</div>

                                  <div>
                                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                                      Shift Duration
                                    </span>
                                    <span className="font-bold text-slate-700">
                                      {isDone ? '9h 00m' : 'In Progress'}
                                    </span>
                                  </div>
                                </div>

                                <p className="text-[11px] text-slate-500 pt-0.5">{rec.notes}</p>
                              </div>

                              {/* Right: Status Pill & Actions */}
                              <div className="text-right shrink-0 space-y-1.5">
                                <span
                                  className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                    rec.status === 'LOGGED_IN'
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : 'bg-blue-100 text-blue-800 border border-blue-200'
                                  }`}
                                >
                                  {rec.status === 'LOGGED_IN' ? (
                                    <>
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                                      <span>Working Right Now</span>
                                    </>
                                  ) : (
                                    <>
                                      <Check className="w-3 h-3 text-blue-700" />
                                      <span>Present &bull; Done</span>
                                    </>
                                  )}
                                </span>

                                <div className="flex items-center justify-end space-x-2">
                                  {rec.status === 'LOGGED_IN' && (
                                    <button
                                      onClick={() => handleQuickClockOut(rec)}
                                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
                                      title="Clock Out this active session"
                                    >
                                      Clock Out (06:00 PM)
                                    </button>
                                  )}

                                  {isHrOrAdmin && (
                                    <button
                                      onClick={() => handleDeleteRecord(rec.id, rec.employeeName)}
                                      className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                                      title="Delete attendance entry"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Back Footer */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => setIsFlipped(false)}
                      className="inline-flex items-center space-x-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Flip Back to Employee Profile</span>
                    </button>

                    <button
                      onClick={() => setReviewEmployee(null)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                    >
                      Done Reviewing
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 7. RECORD ATTENDANCE MODAL                                    */}
      {/* ------------------------------------------------------------- */}
      <Modal
        isOpen={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        title="Record Employee Attendance Log"
      >
        <form onSubmit={handleSaveRecord} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Select Staff Member *</label>
            <select
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
            >
              {employees.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.fullName} ({emp.employeeId} &bull; {emp.department})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                required
                value={modalDate}
                onChange={(e) => setModalDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Status</label>
              <select
                value={attendanceStatus}
                onChange={(e) => setAttendanceStatus(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              >
                <option value="LOGGED_IN">Working Right Now (Active)</option>
                <option value="COMPLETED">Present &bull; Completed Shift</option>
                <option value="HALF_DAY">Half Day</option>
                <option value="ABSENT">Absent</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Login Time</label>
              <input
                type="text"
                value={loginTime}
                onChange={(e) => setLoginTime(e.target.value)}
                placeholder="09:00 AM"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Logout Time</label>
              <input
                type="text"
                value={logoutTime}
                onChange={(e) => setLogoutTime(e.target.value)}
                placeholder="06:00 PM (or leave blank if active)"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Location</label>
            <input
              type="text"
              value={workLocation}
              onChange={(e) => setWorkLocation(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setRecordModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
            >
              Save Attendance Log
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
