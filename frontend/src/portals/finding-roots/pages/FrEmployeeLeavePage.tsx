import React, { useState, useEffect } from 'react';
import {
  CalendarOff,
  Search,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  Trash2
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import {
  frEmployeeService,
  FrEmployee,
  FrLeaveRequest
} from '../../../services/frEmployeeService';
import { useDateFormat, formatDisplayDate } from '../../../utils/dateFormat';
import {
  canApproveFrLeave,
  canMonitorFrEmployee,
  getRequiredApproverLabel,
  getStoredFrUser,
  inferFrRoleFromEmployee,
  normalizeFrRole,
  FrCanonicalRole
} from '../../../utils/frRoleAccess';

const LEAVE_TYPES = [
  { value: 'CASUAL', label: 'Casual Leave (CL)', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'SICK', label: 'Sick Leave (SL)', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'PAID', label: 'Paid Time Off (PTO)', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'EMERGENCY', label: 'Emergency Leave', color: 'bg-rose-50 text-rose-700 border-rose-200' },
];

export const FrEmployeeLeavePage: React.FC = () => {
  const dateFmt = useDateFormat();
  const currentUser = getStoredFrUser();
  const callerRole = normalizeFrRole(currentUser.roles);
  const callerEmpId = currentUser.employeeId || 'FR-ADM-01';
  const callerName = currentUser.fullName || 'Nandha Super Admin';
  const isTopAdminOrHr = callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN' || callerRole === 'FR_HR';

  const [employees, setEmployees] = useState<FrEmployee[]>([]);
  const [leaves, setLeaves] = useState<FrLeaveRequest[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');

  // Add Leave Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState(isTopAdminOrHr ? '' : callerEmpId);
  const [leaveType, setLeaveType] = useState<'CASUAL' | 'SICK' | 'PAID' | 'EMERGENCY'>('CASUAL');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [initialStatus, setInitialStatus] = useState<'APPROVED' | 'PENDING'>(
    callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN' ? 'APPROVED' : 'PENDING'
  );

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const empList = frEmployeeService.getEmployees();
    setEmployees(empList);
    if (!selectedEmpId) {
      setSelectedEmpId(isTopAdminOrHr && empList.length > 0 ? empList[0].employeeId : callerEmpId);
    }
    const allLeaves = frEmployeeService.getLeaves();
    const roleMap = new Map<string, FrCanonicalRole>();
    empList.forEach((e) => roleMap.set(e.employeeId.toUpperCase(), inferFrRoleFromEmployee(e)));

    const visibleLeaves = allLeaves.filter((l) => {
      if (l.employeeId.toUpperCase() === callerEmpId.toUpperCase()) return true;
      const empRole = l.applicantRole
        ? normalizeFrRole(l.applicantRole)
        : roleMap.get(l.employeeId.toUpperCase()) || 'FR_EMPLOYEE';
      return canMonitorFrEmployee(callerRole, callerEmpId, l.employeeId, empRole);
    });
    setLeaves(visibleLeaves);
  };

  const resolveApplicantInfo = (targetId: string) => {
    if (targetId.toUpperCase() === callerEmpId.toUpperCase()) {
      return {
        employeeId: callerEmpId,
        employeeName: callerName,
        department: currentUser.department || 'Finding Roots Internal',
        applicantRole: callerRole,
      };
    }
    const emp = employees.find((x) => x.employeeId === targetId);
    if (!emp) return null;
    return {
      employeeId: emp.employeeId,
      employeeName: emp.fullName,
      department: emp.department,
      applicantRole: inferFrRoleFromEmployee(emp),
    };
  };

  const handleCreateLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = isTopAdminOrHr ? selectedEmpId : callerEmpId;
    const applicant = resolveApplicantInfo(targetId);
    if (!applicant) {
      toast.error('Please select a staff member.');
      return;
    }
    if (!startDate || !endDate) {
      toast.error('Please specify start and end dates.');
      return;
    }
    if (new Date(endDate) < new Date(startDate)) {
      toast.error('End date cannot be earlier than start date.');
      return;
    }

    const isSelfSubmission = applicant.employeeId.toUpperCase() === callerEmpId.toUpperCase();
    const finalStatus: 'APPROVED' | 'PENDING' =
      (callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN') && !isSelfSubmission
        ? initialStatus
        : 'PENDING';

    const created = frEmployeeService.addLeave({
      employeeId: applicant.employeeId,
      employeeName: applicant.employeeName,
      department: applicant.department,
      applicantRole: applicant.applicantRole,
      leaveType,
      startDate,
      endDate,
      reason: reason.trim() || 'Personal / General Leave',
      status: finalStatus,
    });

    toast.success(`Leave request ${created.leaveCode} submitted for ${applicant.employeeName}!`);
    loadData();
    setAddModalOpen(false);
    setReason('');
  };

  const handleStatusChange = (item: FrLeaveRequest, newStatus: 'APPROVED' | 'REJECTED') => {
    const emp = employees.find((e) => e.employeeId.toUpperCase() === item.employeeId.toUpperCase());
    const applicantRole = item.applicantRole
      ? normalizeFrRole(item.applicantRole)
      : inferFrRoleFromEmployee(emp);

    if (!canApproveFrLeave(callerRole, callerEmpId, item.employeeId, applicantRole)) {
      toast.error(`Only ${getRequiredApproverLabel(applicantRole)} can review this leave request.`);
      return;
    }

    frEmployeeService.updateLeaveStatus(item.id, newStatus, callerName);
    toast.success(`Leave status updated to ${newStatus === 'APPROVED' ? 'Approved' : 'Rejected'}!`);
    loadData();
  };

  const handleDeleteLeave = (leave: FrLeaveRequest) => {
    if (!isTopAdminOrHr) return;
    if (window.confirm(`Delete leave record ${leave.leaveCode} for ${leave.employeeName}?`)) {
      frEmployeeService.deleteLeave(leave.id);
      toast.success('Leave record removed.');
      loadData();
    }
  };

  // Filtered List
  const filtered = leaves.filter((item) => {
    const matchesSearch =
      item.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.leaveCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.reason.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const pendingCount = leaves.filter((l) => l.status === 'PENDING').length;
  const approvedCount = leaves.filter((l) => l.status === 'APPROVED').length;
  const rejectedCount = leaves.filter((l) => l.status === 'REJECTED').length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Finding Roots Staff Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Finding Roots Employee Leave Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage time-off, sick days, vacations, and approvals for internal Finding Roots staff.
          </p>
        </div>

        <button
          onClick={() => {
            setSelectedEmpId(callerEmpId);
            setAddModalOpen(true);
          }}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>{isTopAdminOrHr ? 'Apply Self / Staff Leave' : 'Apply Self Leave'}</span>
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Requests
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <CalendarOff className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono mt-2">
            {leaves.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">All recorded requests</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
              Pending Approval
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-600 font-mono mt-2">
            {pendingCount}
          </div>
          <div className="text-[11px] text-amber-600 mt-1">Awaiting Super Admin review</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Approved Leaves
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600 font-mono mt-2">
            {approvedCount}
          </div>
          <div className="text-[11px] text-emerald-600 mt-1">Active / Granted time-off</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Rejected / Cancelled
            </span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-600 font-mono mt-2">
            {rejectedCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Declined applications</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Status Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 md:pb-0">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === 'ALL'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Requests ({leaves.length})
            </button>
            <button
              onClick={() => setStatusFilter('PENDING')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === 'PENDING'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Pending ({pendingCount})
            </button>
            <button
              onClick={() => setStatusFilter('APPROVED')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === 'APPROVED'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Approved ({approvedCount})
            </button>
            <button
              onClick={() => setStatusFilter('REJECTED')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === 'REJECTED'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Rejected ({rejectedCount})
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-auto sm:min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search staff, leave ID, reason..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50/50"
            />
          </div>
        </div>
      </div>

      {/* Leave Requests Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3.5">Leave ID</th>
                <th className="px-5 py-3.5">Staff Member</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Leave Type</th>
                <th className="px-5 py-3.5">Duration &amp; Dates</th>
                <th className="px-5 py-3.5">Reason</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                    <CalendarOff className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-600">No leave requests found</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Click the "Apply / Add Leave Request" button above to record employee leaves in real-time.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const typeObj = LEAVE_TYPES.find((t) => t.value === item.leaveType) || {
                    label: item.leaveType,
                    color: 'bg-slate-100 text-slate-700 border-slate-200',
                  };
                  const empObj = employees.find(
                    (e) => e.employeeId.toUpperCase() === item.employeeId.toUpperCase()
                  );
                  const itemRole = item.applicantRole
                    ? normalizeFrRole(item.applicantRole)
                    : inferFrRoleFromEmployee(empObj);
                  const canApproveThis = canApproveFrLeave(
                    callerRole,
                    callerEmpId,
                    item.employeeId,
                    itemRole
                  );
                  const approverLabel = getRequiredApproverLabel(itemRole);

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-[11px] font-bold text-blue-600">
                        {item.leaveCode}
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center space-x-2.5">
                          <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px] shrink-0">
                            {item.employeeName.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block leading-tight">
                              {item.employeeName}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {item.employeeId}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 font-medium text-slate-700">
                        {item.department}
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${typeObj.color}`}
                        >
                          {typeObj.label}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-800">
                          {item.daysCount} {item.daysCount === 1 ? 'Day' : 'Days'}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          {formatDisplayDate(item.startDate, dateFmt)} &rarr; {formatDisplayDate(item.endDate, dateFmt)}
                        </div>
                      </td>

                      <td className="px-5 py-3.5 text-slate-600 max-w-xs truncate" title={item.reason}>
                        {item.reason}
                      </td>

                      <td className="px-5 py-3.5">
                        {item.status === 'PENDING' && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3" />
                            <span>Pending</span>
                          </span>
                        )}
                        {item.status === 'APPROVED' && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Approved</span>
                          </span>
                        )}
                        {item.status === 'REJECTED' && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3 h-3" />
                            <span>Rejected</span>
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-right space-x-2">
                        {item.status === 'PENDING' && canApproveThis && (
                          <>
                            <button
                              onClick={() => handleStatusChange(item, 'APPROVED')}
                              className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg font-bold text-[11px] transition-colors cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleStatusChange(item, 'REJECTED')}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold text-[11px] transition-colors cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {item.status === 'PENDING' && !canApproveThis && (
                          <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold">
                            Waiting: {approverLabel}
                          </span>
                        )}
                        {isTopAdminOrHr && (
                          <button
                            onClick={() => handleDeleteLeave(item)}
                            title="Delete leave record"
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer inline-flex items-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* MODAL: APPLY / ADD LEAVE REQUEST */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={isTopAdminOrHr ? 'Apply Self / Finding Roots Leave' : 'Apply Self Leave Request'}
      >
        <form onSubmit={handleCreateLeave} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Staff Member *
            </label>
            {isTopAdminOrHr ? (
              <select
                required
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800 bg-white font-medium"
              >
                <option value={callerEmpId}>
                  {callerName} ({callerEmpId}) &bull; Self Leave
                </option>
                {employees
                  .filter((emp) => emp.employeeId.toUpperCase() !== callerEmpId.toUpperCase())
                  .map((emp) => (
                    <option key={emp.employeeId} value={emp.employeeId}>
                      {emp.fullName} ({emp.employeeId}) &bull; {emp.department}
                    </option>
                  ))}
              </select>
            ) : (
              <div className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800">
                {callerName} ({callerEmpId}) &bull; Approval goes to {getRequiredApproverLabel(callerRole)}
              </div>
            )}
          </div>

          <div className={`grid grid-cols-1 ${(callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN') && selectedEmpId.toUpperCase() !== callerEmpId.toUpperCase() ? 'sm:grid-cols-2' : ''} gap-3`}>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Leave Type *
              </label>
              <select
                value={leaveType}
                onChange={(e) =>
                  setLeaveType(e.target.value as 'CASUAL' | 'SICK' | 'PAID' | 'EMERGENCY')
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800 bg-white font-medium"
              >
                {LEAVE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {(callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN') && selectedEmpId.toUpperCase() !== callerEmpId.toUpperCase() && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Approval Decision *
                </label>
                <select
                  value={initialStatus}
                  onChange={(e) =>
                    setInitialStatus(e.target.value as 'APPROVED' | 'PENDING')
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800 bg-white font-medium"
                >
                  <option value="APPROVED">Approve Immediately</option>
                  <option value="PENDING">Save as Pending Review</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                End Date *
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Reason / Remarks
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Annual vacation, family function, medical recovery"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={employees.length === 0}
              className={`px-4 py-2 text-white rounded-lg font-bold text-xs shadow-xs transition-colors ${
                employees.length === 0
                  ? 'bg-slate-300 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 cursor-pointer'
              }`}
            >
              Confirm Leave Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
