import React, { useState, useEffect } from 'react';
import {
  CalendarOff,
  Search,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  Trash2,
  Check,
  X
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { clientApi } from '../../../services/api';
import {
  clientEmployeeService,
  ClientStaffEmployee,
  ClientLeaveRequest
} from '../../../services/clientEmployeeService';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

const LEAVE_TYPES = [
  { value: 'FESTIVAL', label: 'Festival Holiday Leave', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'CASUAL', label: 'Casual Leave (CL)', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'SICK', label: 'Sick Leave (SL)', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'PAID', label: 'Paid Time Off (PTO)', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'EMERGENCY', label: 'Emergency Leave', color: 'bg-rose-50 text-rose-700 border-rose-200' },
];

export default function LeaveManagementPage() {
  const dateFmt = useDateFormat();
  const userJson = localStorage.getItem('frdaily_user');
  const currentUser = userJson ? JSON.parse(userJson) : null;
  const rawRoles: string[] = Array.isArray(currentUser?.roles) ? currentUser.roles : [];
  const isReportingManager = rawRoles.includes('CLIENT_RM1') || rawRoles.includes('ROLE_CLIENT_RM1');

  const [employees, setEmployees] = useState<ClientStaffEmployee[]>([]);
  const [leaves, setLeaves] = useState<ClientLeaveRequest[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');

  // Add Leave Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [leaveType, setLeaveType] = useState<'CASUAL' | 'SICK' | 'PAID' | 'EMERGENCY' | 'FESTIVAL'>('CASUAL');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [initialStatus, setInitialStatus] = useState<'APPROVED' | 'PENDING'>('APPROVED');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    let empList = clientEmployeeService.getEmployees();
    try {
      const res = await clientApi.getEmployees();
      if (res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        const backendStaff: ClientStaffEmployee[] = res.data.data.map((b: any) => ({
          id: b.id || `emp-${b.employeeId}`,
          employeeId: b.employeeId,
          fullName: `${b.firstName || ''} ${b.lastName || ''}`.trim() || b.fullName || b.employeeId,
          email: b.email || 'staff@nandhalogistics.com',
          phone: b.phone || '+91 98000 00000',
          department: b.department || 'Operations',
          designation: b.designation || 'Specialist',
          role: b.designation || 'Staff Member',
          status: 'ACTIVE',
          joiningDate: b.joiningDate || '2026-01-01',
        }));

        const idSet = new Set(empList.map((s) => s.employeeId));
        for (const bs of backendStaff) {
          if (!idSet.has(bs.employeeId)) {
            empList.push(bs);
          }
        }
      }
    } catch {}

    setEmployees(empList);
    if (empList.length > 0 && !selectedEmpId) {
      setSelectedEmpId(empList[0].employeeId);
    }
    const leaveList = clientEmployeeService.getLeaves();
    setLeaves(leaveList);
  };

  const handleCreateLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((x) => x.employeeId === selectedEmpId);
    if (!emp) {
      toast.error('Please select an employee.');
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

    const created = clientEmployeeService.addLeave({
      employeeId: emp.employeeId,
      employeeName: emp.fullName,
      department: emp.department,
      leaveType,
      startDate,
      endDate,
      reason: reason.trim() || 'Personal / General leave',
      status: initialStatus,
    });

    toast.success(`Leave request ${created.leaveCode} created for ${emp.fullName}!`);
    loadData();
    setAddModalOpen(false);
    setReason('');
  };

  const handleStatusChange = (id: string, newStatus: 'APPROVED' | 'REJECTED') => {
    clientEmployeeService.updateLeaveStatus(id, newStatus);
    toast.success(`Leave status updated to ${newStatus === 'APPROVED' ? 'Approved' : 'Rejected'}!`);
    loadData();
  };

  const handleDeleteLeave = (leave: ClientLeaveRequest) => {
    if (window.confirm(`Delete leave record ${leave.leaveCode} for ${leave.employeeName}?`)) {
      clientEmployeeService.deleteLeave(leave.id);
      toast.success('Leave record removed.');
      loadData();
    }
  };

  // Filtered List
  const filtered = leaves.filter((item) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      item.employeeName.toLowerCase().includes(q) ||
      item.employeeId.toLowerCase().includes(q) ||
      item.leaveCode.toLowerCase().includes(q) ||
      item.department.toLowerCase().includes(q) ||
      item.reason.toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === 'ALL' || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const pendingCount = leaves.filter((l) => l.status === 'PENDING').length;
  const approvedCount = leaves.filter((l) => l.status === 'APPROVED').length;
  const rejectedCount = leaves.filter((l) => l.status === 'REJECTED').length;

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* 1. HEADER                                                     */}
      {/* ------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Company Staff Operations</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Employee Leave Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Approve, schedule, and record employee leaves, festival holidays, and medical time-off.
          </p>
        </div>

        {!isReportingManager && (
          <button
            onClick={() => {
              if (employees.length > 0 && !selectedEmpId) {
                setSelectedEmpId(employees[0].employeeId);
              }
              setAddModalOpen(true);
            }}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer self-start sm:self-center"
          >
            <Plus className="w-4 h-4" />
            <span>Apply Employee Leave</span>
          </button>
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. DYNAMIC KPI STAT CARDS                                     */}
      {/* ------------------------------------------------------------- */}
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
          <p className="text-[11px] text-slate-500 mt-0.5">All staff leave records</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Pending Review
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-600 font-mono mt-2">
            {pendingCount}
          </div>
          <p className="text-[11px] text-amber-600 mt-0.5">Needs manager signoff</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Approved
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600 font-mono mt-2">
            {approvedCount}
          </div>
          <p className="text-[11px] text-emerald-600 mt-0.5">Granted &amp; scheduled</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Rejected
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600 font-mono mt-2">
            {rejectedCount}
          </div>
          <p className="text-[11px] text-rose-600 mt-0.5">Declined requests</p>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. FILTER TABS & SEARCH BAR                                   */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center space-x-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              statusFilter === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            All Leaves ({leaves.length})
          </button>
          <button
            onClick={() => setStatusFilter('PENDING')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              statusFilter === 'PENDING'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            Pending Review ({pendingCount})
          </button>
          <button
            onClick={() => setStatusFilter('APPROVED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              statusFilter === 'APPROVED'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            Approved ({approvedCount})
          </button>
          <button
            onClick={() => setStatusFilter('REJECTED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              statusFilter === 'REJECTED'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            Rejected ({rejectedCount})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search staff, code, or reason..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 bg-slate-50 focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. LEAVES TABLE                                               */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3.5">Leave Code &amp; Staff</th>
                <th className="px-5 py-3.5">Leave Category</th>
                <th className="px-5 py-3.5">Dates &amp; Duration</th>
                <th className="px-5 py-3.5">Reason</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Approval Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    <CalendarOff className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700 text-sm">No leave requests found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click &quot;Apply Employee Leave&quot; above to add a new request.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const typeObj = LEAVE_TYPES.find((t) => t.value === item.leaveType) || LEAVE_TYPES[1];

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* 1. Code & Employee */}
                      <td className="px-5 py-4">
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {item.leaveCode}
                          </span>
                          <p className="font-bold text-slate-900 text-sm mt-0.5">{item.employeeName}</p>
                          <p className="text-[11px] text-slate-400 font-mono">
                            {item.employeeId} &bull; {item.department}
                          </p>
                        </div>
                      </td>

                      {/* 2. Type */}
                      <td className="px-5 py-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold border ${typeObj.color}`}>
                          {typeObj.label}
                        </span>
                      </td>

                      {/* 3. Dates & Duration */}
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-800">
                          {formatDisplayDate(item.startDate, dateFmt)} &rarr; {formatDisplayDate(item.endDate, dateFmt)}
                        </p>
                        <span className="inline-block mt-0.5 text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {item.daysCount} Day{item.daysCount === 1 ? '' : 's'}
                        </span>
                      </td>

                      {/* 4. Reason */}
                      <td className="px-5 py-4 max-w-xs">
                        <p className="text-slate-700 font-medium leading-relaxed">{item.reason}</p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Applied: {formatDisplayDate(item.appliedAt, dateFmt)}
                        </p>
                      </td>

                      {/* 5. Status */}
                      <td className="px-5 py-4">
                        {item.status === 'APPROVED' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Check className="w-3 h-3 text-emerald-600" />
                            Approved
                          </span>
                        ) : item.status === 'REJECTED' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <X className="w-3 h-3 text-rose-600" />
                            Rejected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3 text-amber-600" />
                            Pending Review
                          </span>
                        )}
                      </td>

                      {/* 6. Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end space-x-1.5">
                          {item.status === 'PENDING' && (
                            <>
                              <button
                                onClick={() => handleStatusChange(item.id, 'APPROVED')}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleStatusChange(item.id, 'REJECTED')}
                                className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold border border-rose-200 transition-colors cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleDeleteLeave(item)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Delete leave"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 5. ADD LEAVE MODAL                                            */}
      {/* ------------------------------------------------------------- */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Apply Employee Leave"
      >
        <form onSubmit={handleCreateLeave} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Select Company Employee *
            </label>
            <select
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 bg-white"
              required
            >
              {employees.map((e) => (
                <option key={e.employeeId} value={e.employeeId}>
                  {e.fullName} ({e.employeeId} &bull; {e.department})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Leave Category *</label>
              <select
                value={leaveType}
                onChange={(e: any) => setLeaveType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 bg-white"
              >
                {LEAVE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Initial Status</label>
              <select
                value={initialStatus}
                onChange={(e: any) => setInitialStatus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 bg-white"
              >
                <option value="APPROVED">Directly Approved</option>
                <option value="PENDING">Pending Review</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">End Date *</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Reason for Leave *</label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Diwali celebrations, family event, medical rest"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              required
            />
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              Create Leave
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
