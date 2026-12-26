import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  Search,
  Plus,
  MapPin,
  Check,
  XCircle
} from 'lucide-react';
import {
  clientEmployeeService,
  ClientAttendanceRecord,
  ClientLeaveRequest
} from '../../../services/clientEmployeeService';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { clientApi } from '../../../services/api';
import { formatWorkedDuration } from '../../../utils/geofence';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

export default function EmployeeAttendancePage() {
  const dateFmt = useDateFormat();
  const [searchParams, setSearchParams] = useSearchParams();
  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson ? JSON.parse(userJson) : null;
  const employeeName = user?.fullName || 'Nandha';
  const employeeId = user?.employeeId || user?.id || 'EMP-001';

  // Tab: 'ATTENDANCE' | 'LEAVES'
  const [activeTab, setActiveTab] = useState<'ATTENDANCE' | 'LEAVES'>(
    () => (searchParams.get('tab') === 'leaves' ? 'LEAVES' : 'ATTENDANCE')
  );

  // Attendance Records
  const [records, setRecords] = useState<ClientAttendanceRecord[]>([]);
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');

  // Leaves & Live Balance
  const [leaves, setLeaves] = useState<ClientLeaveRequest[]>([]);
  const [leaveBalance, setLeaveBalance] = useState({
    casualAvailable: 12,
    sickAvailable: 10,
    earnedAvailable: 15,
  });
  const [leaveModalOpen, setLeaveModalOpen] = useState(
    () => searchParams.get('apply') === '1'
  );
  const [leaveType, setLeaveType] = useState<'CASUAL' | 'SICK' | 'PAID' | 'EMERGENCY' | 'FESTIVAL'>('CASUAL');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [leaveReason, setLeaveReason] = useState('');
  const [submittingLeave, setSubmittingLeave] = useState(false);

  useEffect(() => {
    loadData();
  }, [employeeId, employeeName]);

  useEffect(() => {
    if (searchParams.get('tab') === 'leaves') {
      setActiveTab('LEAVES');
    }
    if (searchParams.get('apply') === '1') {
      setActiveTab('LEAVES');
      setLeaveModalOpen(true);
    }
  }, [searchParams]);

  const loadData = async () => {
    // 1. Load attendance records from Backend + MongoDB first, merge with local cache
    const formatTime = (iso?: string | null) =>
      iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;

    let backendRecords: ClientAttendanceRecord[] = [];
    try {
      const res = await clientApi.getMyAttendanceHistory();
      if (Array.isArray(res.data?.data)) {
        backendRecords = res.data.data.map((r: any) => {
          const coordFallback =
            r.clockInLatitude != null && r.clockInLongitude != null
              ? `Live GPS (${Number(r.clockInLatitude).toFixed(4)}, ${Number(r.clockInLongitude).toFixed(4)})`
              : 'Location not shared';
          return {
            id: r.id,
            employeeId: r.employeeId || employeeId,
            employeeName: employeeName,
            department: user?.department || 'Logistics & Supply Chain',
            date: r.date,
            loginTime: formatTime(r.clockIn),
            logoutTime: formatTime(r.clockOut),
            durationMinutes: r.durationMinutes ?? null,
            status: (r.clockOut ? (r.status === 'HALF_DAY' ? 'HALF_DAY' : 'COMPLETED') : 'LOGGED_IN') as any,
            location: r.location || coordFallback,
            clockOutLocation: r.clockOutLocation ?? undefined,
            clockInLatitude: r.clockInLatitude ?? undefined,
            clockInLongitude: r.clockInLongitude ?? undefined,
            clockOutLatitude: r.clockOutLatitude ?? undefined,
            clockOutLongitude: r.clockOutLongitude ?? undefined,
            notes: r.notes || '',
          };
        });
      }
    } catch {}

    const allLocalRecords = clientEmployeeService.getAttendanceRecords();
    const myLocalRecords = allLocalRecords.filter((r) => r.employeeId === employeeId);
    const mergedRecords = [...backendRecords];
    for (const lr of myLocalRecords) {
      if (!mergedRecords.some((br) => br.date === lr.date && br.employeeId === lr.employeeId)) {
        mergedRecords.push(lr);
      }
    }
    setRecords(mergedRecords);

    // 2. Load leave requests from Backend + MongoDB first, merge with local cache (strictly self-only)
    let backendLeaves: ClientLeaveRequest[] = [];
    try {
      const lvRes = await clientApi.getMyLeaves();
      if (Array.isArray(lvRes.data?.data)) {
        backendLeaves = lvRes.data.data.map((l: any, idx: number) => ({
          id: l.id,
          leaveCode: `LV-${(101 + idx).toString()}`,
          employeeId: l.employeeId || employeeId,
          employeeName: l.employeeName || employeeName,
          department: user?.department || 'Logistics & Supply Chain',
          leaveType: (l.leaveType === 'EARNED' ? 'PAID' : l.leaveType) as any,
          startDate: l.startDate,
          endDate: l.endDate,
          daysCount: l.daysCount || 1,
          reason: l.reason,
          status: (l.status === 'APPROVED' ? 'APPROVED' : l.status === 'REJECTED' ? 'REJECTED' : 'PENDING') as any,
          reviewedByRm1: l.reviewedByRm1 ?? undefined,
          reviewedByRm2: l.reviewedByRm2 ?? undefined,
          rmAccountabilityNote: l.rmAccountabilityNote ?? undefined,
          rmAccountabilityStatus: l.rmAccountabilityStatus ?? undefined,
          appliedAt: l.createdAt ? String(l.createdAt).split('T')[0] : new Date().toISOString().split('T')[0],
        }));
      }
    } catch {}

    const allLeaves = clientEmployeeService.getLeaves();
    const myLocalLeaves = allLeaves.filter((l) => l.employeeId === employeeId);
    const mergedLeaves = [...backendLeaves];
    for (const ll of myLocalLeaves) {
      if (!mergedLeaves.some((bl) => bl.id === ll.id || (bl.startDate === ll.startDate && bl.reason === ll.reason))) {
        mergedLeaves.push(ll);
      }
    }
    setLeaves(mergedLeaves);

    // 3. Load live leave balances from Backend + MongoDB
    try {
      const balRes = await clientApi.getMyLeaveBalance();
      const bal = balRes.data?.data;
      if (bal) {
        setLeaveBalance({
          casualAvailable: Number(bal.casualAvailable ?? 12),
          sickAvailable: Number(bal.sickAvailable ?? 10),
          earnedAvailable: Number(bal.earnedAvailable ?? 15),
        });
      }
    } catch {}
  };

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      toast.error('Please select start and end dates.');
      return;
    }
    if (new Date(endDate) < new Date(startDate)) {
      toast.error('End date cannot be earlier than start date.');
      return;
    }
    if (!leaveReason.trim()) {
      toast.error('Please enter the reason for your leave.');
      return;
    }

    setSubmittingLeave(true);
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const daysCount = Math.max(1, Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);

      let savedToBackend = false;
      try {
        await clientApi.applyLeave({
          leaveType: leaveType === 'PAID' ? 'EARNED' : leaveType,
          startDate,
          endDate,
          daysCount,
          reason: leaveReason.trim(),
        });
        savedToBackend = true;
      } catch (apiErr: any) {
        if (apiErr?.response) {
          throw apiErr;
        }
      }

      if (!savedToBackend) {
        clientEmployeeService.addLeave({
          employeeId: employeeId,
          employeeName: employeeName,
          department: user?.department || 'Logistics & Supply Chain',
          leaveType: leaveType,
          startDate: startDate,
          endDate: endDate,
          reason: leaveReason.trim(),
          status: 'PENDING',
        });
      }

      await loadData();
      setLeaveModalOpen(false);
      setLeaveReason('');
      setActiveTab('LEAVES');
      setSearchParams({ tab: 'leaves' });
      toast.success(
        savedToBackend
          ? 'Your leave application has been submitted & saved in MongoDB.'
          : 'Your leave application has been saved locally.'
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to submit leave request.');
    } finally {
      setSubmittingLeave(false);
    }
  };

  // Filter attendance records by month and search
  const filteredRecords = records.filter((r) => {
    const matchesMonth = selectedMonth ? r.date.startsWith(selectedMonth) : true;
    const matchesSearch =
      r.date.includes(attendanceSearch) ||
      (r.location && r.location.toLowerCase().includes(attendanceSearch.toLowerCase())) ||
      (r.notes && r.notes.toLowerCase().includes(attendanceSearch.toLowerCase()));
    return matchesMonth && matchesSearch;
  });

  // Calculate monthly stats
  const totalDaysLogged = filteredRecords.length;
  const presentDays = filteredRecords.filter((r) => r.status === 'COMPLETED' || r.status === 'LOGGED_IN').length;
  const halfDays = filteredRecords.filter((r) => r.status === 'HALF_DAY').length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            My Attendance &amp; Leaves
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Check your daily punch records, hours worked, and easily apply for time off.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start max-w-full">
          <button
            onClick={() => setActiveTab('ATTENDANCE')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-2 ${
              activeTab === 'ATTENDANCE'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Shift Attendance ({records.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('LEAVES')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-2 ${
              activeTab === 'LEAVES'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            <span>Leave Requests ({leaves.length})</span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* TAB 1: ATTENDANCE RECORDS */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'ATTENDANCE' && (
        <div className="space-y-4">
          {/* Monthly Metric Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Shifts Logged</span>
              <div className="text-xl font-black text-slate-900 mt-0.5">{totalDaysLogged} Days</div>
              <span className="text-[10px] text-slate-500">In November 2026</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Full Days Worked</span>
              <div className="text-xl font-black text-emerald-700 mt-0.5">{presentDays} Days</div>
              <span className="text-[10px] text-emerald-600">96% On-Time Record</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Half Days</span>
              <div className="text-xl font-black text-amber-700 mt-0.5">{halfDays} Day</div>
              <span className="text-[10px] text-slate-500">Approved half day</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Standard Shift</span>
              <div className="text-xl font-black text-blue-700 mt-0.5">9 Hours</div>
              <span className="text-[10px] text-slate-500">09:00 AM to 06:00 PM</span>
            </div>
          </div>

          {/* Search & Month Filter */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search date or location..."
                value={attendanceSearch}
                onChange={(e) => setAttendanceSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Select Month:</span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full sm:w-auto max-w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All History</option>
                <option value="2026-12">December 2026</option>
                <option value="2026-11">November 2026</option>
                <option value="2026-10">October 2026</option>
              </select>
            </div>
          </div>

          {/* Attendance Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Clock-In Time</th>
                    <th className="py-3 px-4">Clock-Out Time</th>
                    <th className="py-3 px-4">Total Hours</th>
                    <th className="py-3 px-4">Work Location</th>
                    <th className="py-3 px-4">Shift Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="font-medium text-xs">No attendance punches found for this period.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {formatDisplayDate(r.date, dateFmt)}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-emerald-700">
                          {r.loginTime || '--'}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                          {r.logoutTime || (
                            <span className="text-emerald-600 font-sans font-bold text-[11px] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              Active Shift
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-700">
                          {r.durationMinutes !== null && r.durationMinutes !== undefined
                            ? formatWorkedDuration(r.durationMinutes)
                            : r.status === 'LOGGED_IN'
                            ? 'In Progress'
                            : '--'}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          <div className="flex items-start space-x-1.5">
                            <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                            <div>
                              {r.clockInLatitude != null && r.clockInLongitude != null ? (
                                <a
                                  href={`https://maps.google.com/?q=${r.clockInLatitude},${r.clockInLongitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-medium text-slate-700 hover:text-blue-600 hover:underline block"
                                  title="Open saved login GPS location on map"
                                >
                                  {r.location}
                                </a>
                              ) : (
                                <span className="font-medium text-slate-700 block">{r.location}</span>
                              )}
                              {r.clockOutLocation && r.clockOutLocation !== r.location && (
                                <span className="text-[10px] text-slate-400 block">Logout: {r.clockOutLocation}</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              r.status === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : r.status === 'LOGGED_IN'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse'
                                : r.status === 'HALF_DAY'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {r.status === 'COMPLETED'
                              ? 'Present (Completed)'
                              : r.status === 'LOGGED_IN'
                              ? 'Clocked In'
                              : r.status === 'HALF_DAY'
                              ? 'Half Day'
                              : 'Absent'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* TAB 2: MY LEAVES */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'LEAVES' && (
        <div className="space-y-6">
          {/* Leave Balances Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Casual Leave (CL)</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  Total 12 / yr
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">{leaveBalance.casualAvailable} Days Left</div>
              <p className="text-[11px] text-slate-500 mt-1">For personal errands and urgent family matters.</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Sick Leave (SL)</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                  Total 10 / yr
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">{leaveBalance.sickAvailable} Days Left</div>
              <p className="text-[11px] text-slate-500 mt-1">For medical rest and doctor visits.</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Paid Time Off (PTO)</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">
                  Total 15 / yr
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">{leaveBalance.earnedAvailable} Days Left</div>
              <p className="text-[11px] text-slate-500 mt-1">For planned vacations and travel holidays.</p>
            </div>
          </div>

          {/* Action Row: Apply Leave Button */}
          <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Need Time Off?</h3>
              <p className="text-xs text-slate-500">
                Submit an application. Your manager will be notified instantly.
              </p>
            </div>
            <button
              onClick={() => setLeaveModalOpen(true)}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold tracking-wide shadow-sm shadow-blue-500/20 transition flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>+ Apply for Leave</span>
            </button>
          </div>

          {/* Leave History List */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                My Leave Application History
              </h4>
              <span className="text-xs text-slate-500">{leaves.length} Applications</span>
            </div>

            <div className="divide-y divide-slate-100">
              {leaves.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <CalendarCheck className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="text-xs font-medium">You haven&apos;t applied for any leaves yet.</p>
                </div>
              ) : (
                leaves.map((leave) => (
                  <div key={leave.id} className="p-4 hover:bg-slate-50/60 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-xs text-slate-900">{leave.leaveType} LEAVE</span>
                        <span className="text-slate-400">•</span>
                        <span className="text-xs font-semibold text-slate-600">
                          {formatDisplayDate(leave.startDate, dateFmt)} to {formatDisplayDate(leave.endDate, dateFmt)} ({leave.daysCount} {leave.daysCount === 1 ? 'day' : 'days'})
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 max-w-xl">
                        &quot;{leave.reason}&quot;
                      </p>
                      <span className="text-[10px] text-slate-400 block">
                        Applied on: {formatDisplayDate(leave.appliedAt, dateFmt)}
                      </span>
                    </div>

                    <div className="shrink-0">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                          leave.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : leave.status === 'PENDING'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {leave.status === 'APPROVED' && <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />}
                        {leave.status === 'PENDING' && <Clock className="w-3.5 h-3.5 mr-1 text-amber-600" />}
                        {leave.status === 'REJECTED' && <XCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />}
                        {leave.status === 'APPROVED' ? 'Approved by Lead' : leave.status === 'PENDING' ? 'Pending Approval' : 'Rejected'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Apply Leave Modal */}
      <Modal
        isOpen={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        title="Apply for Time Off"
      >
        <form onSubmit={handleApplyLeave} className="space-y-4">
          <p className="text-xs text-slate-500 leading-relaxed">
            Fill in the dates and reason below. Your request will be sent to <strong className="text-slate-800">{user?.reportingManagerName || 'your Reporting Manager'}</strong> for approval.
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Select Leave Type
            </label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as any)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="CASUAL">Casual Leave (Personal & Family Matters)</option>
              <option value="SICK">Sick Leave (Medical & Health Rest)</option>
              <option value="PAID">Paid Time Off (Annual Vacation)</option>
              <option value="EMERGENCY">Emergency Leave (Urgent Event)</option>
              <option value="FESTIVAL">Festival Leave</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                End Date
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Reason in Simple Words
            </label>
            <textarea
              required
              rows={3}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder="e.g. Attending family function, Doctor appointment, Not feeling well..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={() => setLeaveModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-xs font-bold text-slate-600 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingLeave}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm"
            >
              {submittingLeave ? 'Submitting...' : 'Submit Leave Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
