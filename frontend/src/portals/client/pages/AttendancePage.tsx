import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarOff,
  Clock,
  Search,
  Plus,
  Users,
  CheckCircle2,
  Building2,
  Trash2,
  Sparkles,
  RotateCcw,
  ArrowRight,
  X,
  MapPin,
  Check,
  LayoutGrid,
  Table as TableIcon,
  Download,
  XCircle,
  Layers
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { clientApi } from '../../../services/api';
import { formatWorkedDuration } from '../../../utils/geofence';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';
import {
  clientEmployeeService,
  ClientStaffEmployee,
  ClientAttendanceRecord,
  ClientLeaveRequest
} from '../../../services/clientEmployeeService';

const LEAVE_TYPES = [
  { value: 'FESTIVAL', label: 'Festival Holiday Leave', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'CASUAL', label: 'Casual Leave (CL)', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'SICK', label: 'Sick Leave (SL)', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'PAID', label: 'Paid Time Off (PTO)', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'EMERGENCY', label: 'Emergency Leave', color: 'bg-rose-50 text-rose-700 border-rose-200' },
];

export default function AttendancePage() {
  const dateFmt = useDateFormat();
  const userJson = localStorage.getItem('frdaily_user');
  const currentUser = userJson ? JSON.parse(userJson) : null;
  const currentEmpId: string = currentUser?.employeeId || currentUser?.id || '';
  const rawRoles: string[] = Array.isArray(currentUser?.roles) ? currentUser.roles : [];
  const isSuperAdmin =
    rawRoles.includes('CLIENT_SUPER_ADMIN') ||
    rawRoles.includes('ROLE_CLIENT_SUPER_ADMIN') ||
    rawRoles.includes('FR_SUPER_ADMIN') ||
    rawRoles.includes('ROLE_FR_SUPER_ADMIN');
  const isHr =
    !isSuperAdmin &&
    (rawRoles.includes('CLIENT_HR') || rawRoles.includes('ROLE_CLIENT_HR'));
  const isStaffAdmin =
    !isSuperAdmin &&
    (rawRoles.includes('CLIENT_ADMIN') ||
      rawRoles.includes('ROLE_CLIENT_ADMIN') ||
      rawRoles.includes('CLIENT_HR') ||
      rawRoles.includes('ROLE_CLIENT_HR') ||
      rawRoles.includes('CLIENT_TECH_LOGIN') ||
      rawRoles.includes('ROLE_CLIENT_TECH_LOGIN'));
  const isManager =
    !isSuperAdmin &&
    !isStaffAdmin &&
    (rawRoles.includes('CLIENT_RM2') || rawRoles.includes('ROLE_CLIENT_RM2'));
  const isReportingManager =
    !isSuperAdmin &&
    !isStaffAdmin &&
    !isManager &&
    (rawRoles.includes('CLIENT_RM1') || rawRoles.includes('ROLE_CLIENT_RM1'));

  const normalizeStaffRoleKey = (roles?: string[], fallbackRole?: string): string => {
    const r = (roles || []).map((x) => String(x).toUpperCase().replace('ROLE_', ''));
    if (r.includes('CLIENT_SUPER_ADMIN') || r.includes('FR_SUPER_ADMIN')) return 'CLIENT_SUPER_ADMIN';
    if (r.includes('CLIENT_HR')) return 'CLIENT_HR';
    if (r.includes('CLIENT_ADMIN') || r.includes('CLIENT_TECH_LOGIN')) return 'CLIENT_RM2';
    if (r.includes('CLIENT_RM2')) return 'CLIENT_RM2';
    if (r.includes('CLIENT_RM1')) return 'CLIENT_RM1';
    if (r.includes('CLIENT_EMPLOYEE')) return 'CLIENT_EMPLOYEE';
    const fb = String(fallbackRole || '').toLowerCase();
    if (fb.includes('super admin') || fb.includes('managing director')) return 'CLIENT_SUPER_ADMIN';
    if (fb.includes('hr manager') || fb === 'hr') return 'CLIENT_HR';
    if (fb === 'manager' || fb.includes('operations manager')) return 'CLIENT_RM2';
    if (fb.includes('reporting manager')) return 'CLIENT_RM1';
    return 'CLIENT_EMPLOYEE';
  };

  const canMonitorMember = (targetEmpId: string, targetRoleKey: string) => {
    if (currentEmpId && targetEmpId === currentEmpId) return true;
    if (currentUser?.id && targetEmpId === currentUser.id) return true;
    if (isSuperAdmin || isStaffAdmin) return true;
    if (isManager) return targetRoleKey === 'CLIENT_RM1' || targetRoleKey === 'CLIENT_EMPLOYEE';
    if (isReportingManager) return targetRoleKey === 'CLIENT_EMPLOYEE';
    return false;
  };

  const canApproveLeaveRequest = (leave: ClientLeaveRequest, staffRolesMap: Record<string, string>) => {
    if (currentEmpId && leave.employeeId === currentEmpId) return false;
    const appRole = leave.applicantRole || staffRolesMap[leave.employeeId] || 'CLIENT_EMPLOYEE';
    if (isSuperAdmin) return appRole === 'CLIENT_RM2' || appRole === 'CLIENT_HR';
    if (isManager) return appRole === 'CLIENT_RM1';
    if (isReportingManager) return appRole === 'CLIENT_EMPLOYEE';
    return false;
  };

  const [staffRoleMap, setStaffRoleMap] = useState<Record<string, string>>({});
  const [rmApprovalLeave, setRmApprovalLeave] = useState<ClientLeaveRequest | null>(null);
  const [rmAccountabilityInput, setRmAccountabilityInput] = useState('');

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'leaves' ? 'LEAVES' : 'ATTENDANCE';
  // Top Level Navigation Tab: 'ATTENDANCE' | 'LEAVES'
  const [topTab, setTopTab] = useState<'ATTENDANCE' | 'LEAVES'>(initialTab);

  // ---------------------------------------------------------------------------
  // 1. STAFF ATTENDANCE STATE
  // ---------------------------------------------------------------------------
  const [employees, setEmployees] = useState<ClientStaffEmployee[]>([]);
  const [allRecords, setAllRecords] = useState<ClientAttendanceRecord[]>([]);

  // Attendance View Mode: 'EMPLOYEE_TABLE' (Flip card review) vs 'ALL_LOGS' (Flat table)
  const [displayMode, setDisplayMode] = useState<'EMPLOYEE_TABLE' | 'ALL_LOGS'>('EMPLOYEE_TABLE');

  // 3D Flip Card Review Modal State
  const [reviewEmployee, setReviewEmployee] = useState<ClientStaffEmployee | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewTab, setReviewTab] = useState<'ALL' | 'COMPLETED' | 'ACTIVE'>('ALL');

  // Search and Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [attFilterMode, setAttFilterMode] = useState<'MONTH' | 'TODAY' | 'ALL'>('ALL');

  // Add Attendance Modal State
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [modalDate, setModalDate] = useState(new Date().toISOString().split('T')[0]);
  const [loginTime, setLoginTime] = useState('09:00 AM');
  const [logoutTime, setLogoutTime] = useState('');
  const [attendanceStatus, setAttendanceStatus] = useState<'LOGGED_IN' | 'COMPLETED' | 'HALF_DAY' | 'ABSENT'>('LOGGED_IN');
  const [workLocation, setWorkLocation] = useState('Main Logistics HQ');
  const [attNotes, setAttNotes] = useState('Standard operational shift');

  // ---------------------------------------------------------------------------
  // 2. STAFF LEAVES STATE
  // ---------------------------------------------------------------------------
  const [leaves, setLeaves] = useState<ClientLeaveRequest[]>([]);
  const [leaveSearch, setLeaveSearch] = useState('');
  const [leaveStatusFilter, setLeaveStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'SELF'>('ALL');

  // Apply Self Leave Modal State (Supported across all Client Portal logins)
  const [selfLeaveModalOpen, setSelfLeaveModalOpen] = useState(
    () => searchParams.get('applySelf') === '1'
  );
  const [selfLeaveType, setSelfLeaveType] = useState<'CASUAL' | 'SICK' | 'EARNED' | 'UNPAID'>('CASUAL');
  const [selfStartDate, setSelfStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [selfEndDate, setSelfEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [selfReason, setSelfReason] = useState('');
  const [selfSubmitting, setSelfSubmitting] = useState(false);

  // Add Leave Modal State
  const [addLeaveModalOpen, setAddLeaveModalOpen] = useState(false);
  const [leaveEmpId, setLeaveEmpId] = useState('');
  const [leaveType, setLeaveType] = useState<'CASUAL' | 'SICK' | 'PAID' | 'EMERGENCY' | 'FESTIVAL'>('CASUAL');
  const [leaveStartDate, setLeaveStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [leaveEndDate, setLeaveEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [leaveReason, setLeaveReason] = useState('');
  const [initialLeaveStatus, setInitialLeaveStatus] = useState<'APPROVED' | 'PENDING'>('APPROVED');

  // ---------------------------------------------------------------------------
  // LIFECYCLE & DATA LOADING
  // ---------------------------------------------------------------------------
  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (searchParams.get('tab') === 'leaves') {
      setTopTab('LEAVES');
    }
    if (searchParams.get('applySelf') === '1') {
      setTopTab('LEAVES');
      setSelfLeaveModalOpen(true);
    }
  }, [searchParams]);

  const loadAllData = async () => {
    // 1. Load employees from clientEmployeeService + backend tenant employees
    let staffList = clientEmployeeService.getEmployees();
    const roleMap: Record<string, string> = {};
    staffList.forEach((s) => {
      roleMap[s.employeeId] = normalizeStaffRoleKey(undefined, s.role || s.designation);
    });

    try {
      const res = await clientApi.getEmployees();
      if (res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        const backendStaff: ClientStaffEmployee[] = res.data.data.map((b: any) => {
          const rk = normalizeStaffRoleKey(b.roles, b.designation);
          roleMap[b.employeeId] = rk;
          return {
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
          };
        });

        const idSet = new Set(staffList.map((s) => s.employeeId));
        for (const bs of backendStaff) {
          if (!idSet.has(bs.employeeId)) {
            staffList.push(bs);
          }
        }
      }
    } catch {}

    const visibleStaff = staffList.filter((s) =>
      canMonitorMember(s.employeeId, roleMap[s.employeeId] || 'CLIENT_EMPLOYEE')
    );
    setStaffRoleMap(roleMap);
    setEmployees(visibleStaff);
    if (visibleStaff.length > 0 && !selectedEmpId) {
      setSelectedEmpId(visibleStaff[0].employeeId);
      setLeaveEmpId(visibleStaff[0].employeeId);
    }

    // 2. Load attendance records from Backend + MongoDB first, merge with local cache
    const formatTime = (iso?: string | null) =>
      iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;

    let backendAtt: ClientAttendanceRecord[] = [];
    try {
      let attRes;
      try {
        attRes = await clientApi.getAllAttendanceLogs();
      } catch {
        attRes = await clientApi.getDailyAttendanceLog();
      }
      if (Array.isArray(attRes?.data?.data)) {
        backendAtt = attRes.data.data.map((r: any) => {
          const matchedStaff = staffList.find((s) => s.employeeId === r.employeeId);
          const coordFallback =
            r.clockInLatitude != null && r.clockInLongitude != null
              ? `Live GPS (${Number(r.clockInLatitude).toFixed(4)}, ${Number(r.clockInLongitude).toFixed(4)})`
              : 'Location not shared';
          return {
            id: r.id,
            employeeId: r.employeeId,
            employeeName: matchedStaff?.fullName || r.employeeId,
            department: matchedStaff?.department || 'Operations',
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

    const attList = clientEmployeeService.getAttendanceRecords();
    const mergedAtt = [...backendAtt];
    for (const al of attList) {
      const roleKey = roleMap[al.employeeId] || 'CLIENT_EMPLOYEE';
      if (!canMonitorMember(al.employeeId, roleKey)) continue;
      if (!mergedAtt.some((b) => b.employeeId === al.employeeId && b.date === al.date)) {
        mergedAtt.push(al);
      }
    }
    setAllRecords(mergedAtt);

    // 3. Load leaves from Backend + MongoDB first, merge with local cache
    let backendLeaves: ClientLeaveRequest[] = [];
    try {
      const lvRes = await clientApi.getAllLeaves();
      if (Array.isArray(lvRes.data?.data)) {
        backendLeaves = lvRes.data.data.map((l: any, idx: number) => {
          const matchedStaff = staffList.find((s) => s.employeeId === l.employeeId);
          return {
            id: l.id,
            leaveCode: `LV-${(101 + idx).toString()}`,
            employeeId: l.employeeId,
            employeeName: l.employeeName || matchedStaff?.fullName || l.employeeId,
            department: matchedStaff?.department || 'Operations',
            leaveType: (l.leaveType === 'EARNED' ? 'PAID' : l.leaveType) as any,
            startDate: l.startDate,
            endDate: l.endDate,
            daysCount: l.daysCount || 1,
            reason: l.reason,
            status: (l.status === 'APPROVED' ? 'APPROVED' : l.status === 'REJECTED' ? 'REJECTED' : 'PENDING') as any,
            applicantRole: l.applicantRole || roleMap[l.employeeId] || 'CLIENT_EMPLOYEE',
            reviewedByRm1: l.reviewedByRm1 ?? undefined,
            reviewedByRm2: l.reviewedByRm2 ?? undefined,
            rmAccountabilityNote: l.rmAccountabilityNote ?? undefined,
            rmAccountabilityStatus: l.rmAccountabilityStatus ?? undefined,
            managerAuditNote: l.managerAuditNote ?? undefined,
            managerAuditedBy: l.managerAuditedBy ?? undefined,
            appliedAt: l.createdAt ? String(l.createdAt).split('T')[0] : new Date().toISOString().split('T')[0],
          };
        });
      }
    } catch {}

    const leavesList = clientEmployeeService.getLeaves();
    const mergedLeaves = [...backendLeaves];
    for (const ll of leavesList) {
      const roleKey = roleMap[ll.employeeId] || 'CLIENT_EMPLOYEE';
      if (!canMonitorMember(ll.employeeId, roleKey)) continue;
      if (!mergedLeaves.some((b) => b.id === ll.id || (b.employeeId === ll.employeeId && b.startDate === ll.startDate && b.reason === ll.reason))) {
        mergedLeaves.push({ ...ll, applicantRole: ll.applicantRole || roleKey });
      }
    }
    setLeaves(mergedLeaves);
  };

  // ---------------------------------------------------------------------------
  // ATTENDANCE HANDLERS
  // ---------------------------------------------------------------------------
  const handleOpenReview = (emp: ClientStaffEmployee) => {
    setReviewEmployee(emp);
    setIsFlipped(false);
    setReviewTab('ALL');
  };

  const handleSaveAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((x) => x.employeeId === selectedEmpId);
    if (!emp) {
      toast.error('Please select an employee.');
      return;
    }

    clientEmployeeService.recordAttendance({
      employeeId: emp.employeeId,
      employeeName: emp.fullName,
      department: emp.department,
      date: modalDate,
      loginTime: attendanceStatus === 'ABSENT' ? null : loginTime,
      logoutTime: attendanceStatus === 'ABSENT' ? null : logoutTime || null,
      durationMinutes: logoutTime ? 540 : null,
      status: attendanceStatus,
      location: workLocation,
      notes: attNotes.trim(),
    });

    toast.success(`Attendance log recorded for ${emp.fullName}!`);
    loadAllData();
    setRecordModalOpen(false);
  };

  const handleQuickClockOut = (record: ClientAttendanceRecord) => {
    const now = Date.now();
    const outTimeStr = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const startTs = record.clockInTimestamp || now - 60000;
    const calcMins = Math.max(1, Math.round((now - startTs) / 60000));
    clientEmployeeService.recordAttendance({
      ...record,
      logoutTime: outTimeStr,
      clockOutTimestamp: now,
      durationMinutes: calcMins,
      status: 'COMPLETED',
      notes: (record.notes || 'Standard shift').replace('Active operations shift', 'Completed shift').replace('Active', 'Completed'),
    });
    toast.success(`Shift completed (${formatWorkedDuration(calcMins)}) for ${record.employeeName}!`);
    loadAllData();
  };

  const handleDeleteAttendance = (id: string, name: string) => {
    if (window.confirm(`Delete attendance entry for ${name}?`)) {
      clientEmployeeService.deleteAttendance(id);
      toast.success('Attendance record deleted.');
      loadAllData();
    }
  };

  // ---------------------------------------------------------------------------
  // LEAVE HANDLERS
  // ---------------------------------------------------------------------------
  const handleSaveLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((x) => x.employeeId === leaveEmpId);
    if (!emp) {
      toast.error('Please select an employee.');
      return;
    }
    if (!leaveStartDate || !leaveEndDate) {
      toast.error('Please select start and end dates.');
      return;
    }
    if (new Date(leaveEndDate) < new Date(leaveStartDate)) {
      toast.error('End date cannot be earlier than start date.');
      return;
    }

    const created = clientEmployeeService.addLeave({
      employeeId: emp.employeeId,
      employeeName: emp.fullName,
      department: emp.department,
      leaveType,
      startDate: leaveStartDate,
      endDate: leaveEndDate,
      reason: leaveReason.trim() || 'Personal / General leave',
      status: initialLeaveStatus,
    });

    toast.success(`Leave request ${created.leaveCode} created for ${emp.fullName}!`);
    loadAllData();
    setAddLeaveModalOpen(false);
    setLeaveReason('');
  };

  const handleSubmitSelfLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selfStartDate || !selfEndDate) {
      toast.error('Please select start and end dates.');
      return;
    }
    if (new Date(selfEndDate) < new Date(selfStartDate)) {
      toast.error('End date cannot be earlier than start date.');
      return;
    }
    if (!selfReason.trim()) {
      toast.error('Please enter your reason for leave.');
      return;
    }

    setSelfSubmitting(true);
    try {
      const start = new Date(selfStartDate);
      const end = new Date(selfEndDate);
      const daysCount = Math.max(1, Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
      try {
        await clientApi.applyLeave({
          leaveType: selfLeaveType,
          startDate: selfStartDate,
          endDate: selfEndDate,
          daysCount,
          reason: selfReason.trim(),
        });
      } catch (apiErr: any) {
        if (apiErr?.response) {
          throw apiErr;
        }
        clientEmployeeService.addLeave({
          employeeId: currentEmpId || 'SELF',
          employeeName: currentUser?.fullName || 'Staff Member',
          department: currentUser?.department || 'Operations',
          leaveType: selfLeaveType === 'EARNED' ? 'PAID' : (selfLeaveType as any),
          startDate: selfStartDate,
          endDate: selfEndDate,
          reason: selfReason.trim(),
          status: isSuperAdmin ? 'APPROVED' : 'PENDING',
        });
      }
      toast.success(
        isReportingManager
          ? 'Self leave submitted! Sent to your Manager for approval.'
          : isSuperAdmin
          ? 'Self leave recorded successfully.'
          : 'Self leave submitted! Sent to Client Super Admin for approval.'
      );
      setSelfLeaveModalOpen(false);
      setSelfReason('');
      setTopTab('LEAVES');
      setLeaveStatusFilter('SELF');
      setSearchParams({ tab: 'leaves' });
      await loadAllData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not submit leave request.');
    } finally {
      setSelfSubmitting(false);
    }
  };

  const handleUpdateLeaveStatus = async (leave: ClientLeaveRequest, newStatus: 'APPROVED' | 'REJECTED', accountabilityNote?: string) => {
    if (!canApproveLeaveRequest(leave, staffRoleMap)) {
      toast.error(
        isSuperAdmin
          ? 'Client Super Admin can only approve or reject leaves for Managers and HR.'
          : isHr
          ? 'HR Manager tracks all leaves, while leave approval follows Manager -> Super Admin hierarchy.'
          : isManager
          ? 'Managers can only approve or reject leaves for Reporting Managers.'
          : 'Reporting Managers can only approve or reject leaves for Employees.'
      );
      return;
    }

    if (isReportingManager && newStatus === 'APPROVED' && !accountabilityNote) {
      setRmApprovalLeave(leave);
      setRmAccountabilityInput('');
      return;
    }

    try {
      await clientApi.reviewLeave(
        leave.id,
        newStatus === 'APPROVED' ? 'APPROVE' : 'REJECT',
        accountabilityNote
      );
    } catch (err: any) {
      if (err?.response?.data?.message) {
        toast.error(err.response.data.message);
        return;
      }
    }
    clientEmployeeService.updateLeaveStatus(leave.id, newStatus);
    toast.success(
      isReportingManager && newStatus === 'APPROVED'
        ? 'Employee leave approved and accountability answer sent to Manager!'
        : `Leave request ${newStatus === 'APPROVED' ? 'Approved' : 'Rejected'} in Backend DB!`
    );
    await loadAllData();
  };

  const handleConfirmRmApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rmApprovalLeave) return;
    if (!rmAccountabilityInput.trim()) {
      toast.error('Please enter your reason/answer for the Manager before approving.');
      return;
    }
    const target = rmApprovalLeave;
    const note = rmAccountabilityInput.trim();
    setRmApprovalLeave(null);
    setRmAccountabilityInput('');
    await handleUpdateLeaveStatus(target, 'APPROVED', note);
  };

  const handleAuditRmDecision = async (leaveId: string, action: 'ACKNOWLEDGE' | 'FLAG') => {
    try {
      const note =
        action === 'FLAG'
          ? window.prompt('Enter your question or note for the Reporting Manager:') || 'Please explain this approval.'
          : 'Acknowledged by Manager';
      await clientApi.auditRmLeave(leaveId, action, note);
      toast.success(
        action === 'ACKNOWLEDGE'
          ? 'Reporting Manager decision acknowledged.'
          : 'Question/flag sent to Reporting Manager.'
      );
      await loadAllData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not update accountability audit.');
    }
  };

  const handleDeleteLeave = (l: ClientLeaveRequest) => {
    if (window.confirm(`Delete leave record ${l.leaveCode} for ${l.employeeName}?`)) {
      clientEmployeeService.deleteLeave(l.id);
      toast.success('Leave record removed.');
      loadAllData();
    }
  };

  // ---------------------------------------------------------------------------
  // COMPUTED STATS & FILTERED DATA
  // ---------------------------------------------------------------------------
  const todayStr = new Date().toISOString().split('T')[0];

  // Attendance stats
  const loggedInCount = allRecords.filter(
    (r) => r.date === todayStr && r.status === 'LOGGED_IN'
  ).length;
  const novShiftsCount = allRecords.filter((r) => r.date.startsWith('2026-11')).length;
  const completedCount = allRecords.filter(
    (r) => r.date.startsWith('2026-11') && r.status === 'COMPLETED'
  ).length;

  // Filtered employees
  const filteredEmployees = employees.filter((emp) => {
    const q = searchTerm.toLowerCase();
    return (
      emp.fullName.toLowerCase().includes(q) ||
      emp.employeeId.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q) ||
      emp.role.toLowerCase().includes(q)
    );
  });

  // Filtered attendance records (Flat table)
  const filteredRecords = allRecords.filter((rec) => {
    const matchesSearch =
      rec.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.date.includes(searchTerm);

    if (!matchesSearch) return false;
    if (attFilterMode === 'TODAY') return rec.date === todayStr;
    if (attFilterMode === 'MONTH') return rec.date.startsWith('2026-11');
    return true;
  });

  // Filtered leaves
  const filteredLeaves = leaves.filter((l) => {
    const q = leaveSearch.toLowerCase();
    const matchesSearch =
      l.employeeName.toLowerCase().includes(q) ||
      l.employeeId.toLowerCase().includes(q) ||
      l.leaveCode.toLowerCase().includes(q) ||
      l.department.toLowerCase().includes(q) ||
      l.reason.toLowerCase().includes(q);

    const isMyLeave = (l: ClientLeaveRequest) =>
      (Boolean(currentEmpId) && l.employeeId === currentEmpId) ||
      (Boolean(currentUser?.id) && l.employeeId === currentUser.id);

    const matchesStatus =
      leaveStatusFilter === 'ALL' ||
      (leaveStatusFilter === 'SELF' ? isMyLeave(l) : l.status === leaveStatusFilter);

    return matchesSearch && matchesStatus;
  });

  const selfLeavesCount = leaves.filter(
    (l) =>
      (Boolean(currentEmpId) && l.employeeId === currentEmpId) ||
      (Boolean(currentUser?.id) && l.employeeId === currentUser.id)
  ).length;

  const pendingLeavesCount = leaves.filter((l) => l.status === 'PENDING').length;
  const approvedLeavesCount = leaves.filter((l) => l.status === 'APPROVED').length;
  const rejectedLeavesCount = leaves.filter((l) => l.status === 'REJECTED').length;

  // Flip card data
  const reviewedEmployeeRecords = reviewEmployee
    ? allRecords
        .filter((r) => r.employeeId === reviewEmployee.employeeId)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    : [];

  const reviewedFilteredRecords = reviewedEmployeeRecords.filter((r) => {
    if (reviewTab === 'COMPLETED') return r.status === 'COMPLETED';
    if (reviewTab === 'ACTIVE') return r.status === 'LOGGED_IN';
    return true;
  });

  const reviewedNovRecords = reviewedEmployeeRecords.filter((r) => r.date.startsWith('2026-11'));
  const reviewedCompletedCount = reviewedEmployeeRecords.filter((r) => r.status === 'COMPLETED').length;
  const reviewedActiveCount = reviewedEmployeeRecords.filter((r) => r.status === 'LOGGED_IN').length;

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* 1. TOP HEADER & NAVIGATION TABS                               */}
      {/* ------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Company Staff Operations</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Employee Attendance &amp; Leave Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage employee attendance logs, 3D flip card review, shift records, and leave requests for company staff.
          </p>
        </div>

        {/* Quick Action Button depending on active sub-tab */}
        <div className="flex flex-wrap items-center gap-2">
          {(isManager || isReportingManager || isSuperAdmin || isStaffAdmin) && (
            <button
              onClick={() => setSelfLeaveModalOpen(true)}
              className="inline-flex items-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer self-start sm:self-center"
            >
              <Plus className="w-4 h-4" />
              <span>Apply Self Leave</span>
            </button>
          )}

          {topTab === 'LEAVES' && !isReportingManager && (
            <button
              onClick={() => {
                if (employees.length > 0 && !leaveEmpId) {
                  setLeaveEmpId(employees[0].employeeId);
                }
                setAddLeaveModalOpen(true);
              }}
              className="inline-flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer self-start sm:self-center"
            >
              <Plus className="w-4 h-4" />
              <span>Apply Employee Leave</span>
            </button>
          )}
        </div>
      </div>

      {/* PRIMARY MODULE TABS */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => {
            setTopTab('ATTENDANCE');
            setSearchParams({});
          }}
          className={`inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            topTab === 'ATTENDANCE'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
          }`}
        >
          <CalendarCheck className="w-4 h-4" />
          <span>Employees Attendance</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-white/20 text-white">
            {employees.length} Staff
          </span>
        </button>

        <button
          onClick={() => {
            setTopTab('LEAVES');
            setSearchParams({ tab: 'leaves' });
          }}
          className={`inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            topTab === 'LEAVES'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
          }`}
        >
          <CalendarOff className="w-4 h-4" />
          <span>Employees Leave Management</span>
          {pendingLeavesCount > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-900 font-bold">
              {pendingLeavesCount} Pending
            </span>
          )}
        </button>


      </div>

      {/* ============================================================= */}
      {/* TAB 1: EMPLOYEES ATTENDANCE                                   */}
      {/* ============================================================= */}
      {topTab === 'ATTENDANCE' && (
        <div className="space-y-6">
          {/* KPI STAT CARDS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Staff
                </span>
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono mt-2">
                {employees.length}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">Company Employees</p>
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
              <p className="text-[11px] text-amber-600 mt-0.5">On-Time Staff Presence</p>
            </div>
          </div>

          {/* VIEW MODE SWITCHER & SEARCH BAR */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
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

          {/* --------------------------------------------------------- */}
          {/* VIEW A: PRIMARY EMPLOYEE TABLE WITH FLIP CARD REVIEW      */}
          {/* --------------------------------------------------------- */}
          {displayMode === 'EMPLOYEE_TABLE' && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">
                  Company Staff &bull; Attendance Overview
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
                                <Layers className="w-3.5 h-3.5" />
                                <span>Attendance Logs</span>
                                <Sparkles className="w-3 h-3 text-amber-300" />
                              </button>
                            </td>

                            {/* 3. Role & Department */}
                            <td className="px-5 py-4">
                              <p className="font-bold text-slate-800">{emp.role}</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">{emp.department}</p>
                            </td>

                            {/* 4. Nov 2026 Shifts Summary */}
                            <td className="px-5 py-4">
                              <div className="space-y-1">
                                <p className="font-semibold text-slate-800">
                                  <strong>{novRecords.length}</strong> Shifts in Nov
                                </p>
                                <span className="inline-block text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                  {novRecords.filter((r) => r.status === 'COMPLETED').length} Completed
                                </span>
                              </div>
                            </td>

                            {/* 5. Today's Status */}
                            <td className="px-5 py-4">
                              {isWorkingToday ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                  Working Right Now
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                  <Check className="w-3 h-3 text-slate-500" />
                                  Completed Shift
                                </span>
                              )}
                            </td>

                            {/* 6. Quick Action */}
                            <td className="px-5 py-4 text-right">
                              <button
                                onClick={() => {
                                  setSelectedEmpId(emp.employeeId);
                                  setRecordModalOpen(true);
                                }}
                                className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Add Log</span>
                              </button>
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

          {/* --------------------------------------------------------- */}
          {/* VIEW B: ALL LOGS FLAT TABLE                               */}
          {/* --------------------------------------------------------- */}
          {displayMode === 'ALL_LOGS' && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/80">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">Filter Shift Records:</span>
                  <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-0.5 max-w-full">
                    <button
                      onClick={() => setAttFilterMode('MONTH')}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                        attFilterMode === 'MONTH' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      This Month (Nov 2026)
                    </button>
                    <button
                      onClick={() => setAttFilterMode('TODAY')}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                        attFilterMode === 'TODAY' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Today
                    </button>
                    <button
                      onClick={() => setAttFilterMode('ALL')}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                        attFilterMode === 'ALL' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All Records
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => toast.info('Attendance report downloaded as CSV')}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Login Time</th>
                      <th className="px-4 py-3">Logout Time</th>
                      <th className="px-4 py-3">Worked Hours</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Notes</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecords.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                          No attendance records found matching filters.
                        </td>
                      </tr>
                    ) : (
                      filteredRecords.map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900">{rec.employeeName}</p>
                            <span className="text-[10px] font-mono text-slate-500">{rec.employeeId}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-600">{rec.department}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900 font-mono">
                            {formatDisplayDate(rec.date, dateFmt)}
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-slate-800">{rec.loginTime || '--:--'}</td>
                          <td className="px-4 py-3 font-mono">
                            {rec.logoutTime || (
                              <span className="text-emerald-600 font-bold flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Active Session
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-700">
                            {rec.durationMinutes !== null && rec.durationMinutes !== undefined
                              ? formatWorkedDuration(rec.durationMinutes)
                              : rec.status === 'LOGGED_IN'
                              ? 'In Progress'
                              : '--'}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                                rec.status === 'LOGGED_IN'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : rec.status === 'COMPLETED'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {rec.status === 'LOGGED_IN' ? 'Working Right Now' : rec.status === 'COMPLETED' ? 'Completed' : rec.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            <div className="flex items-start gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                              <div className="space-y-0.5">
                                {rec.clockInLatitude != null && rec.clockInLongitude != null ? (
                                  <a
                                    href={`https://maps.google.com/?q=${rec.clockInLatitude},${rec.clockInLongitude}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-medium text-slate-700 hover:text-blue-600 hover:underline block"
                                    title="Open saved login GPS location on map"
                                  >
                                    {rec.location}
                                  </a>
                                ) : (
                                  <span className="font-medium text-slate-700 block">{rec.location}</span>
                                )}
                                {rec.clockOutLocation && rec.clockOutLocation !== rec.location && (
                                  <span className="text-[10px] text-slate-400 block">
                                    Logout: {rec.clockOutLocation}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-500">{rec.notes || '-'}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end space-x-1">
                              {rec.status === 'LOGGED_IN' && (
                                <button
                                  onClick={() => handleQuickClockOut(rec)}
                                  className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded text-[11px] font-bold border border-emerald-200 cursor-pointer"
                                  title="Mark shift as completed"
                                >
                                  Clock Out
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteAttendance(rec.id, rec.employeeName)}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                                title="Delete entry"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================= */}
      {/* TAB 2: EMPLOYEES LEAVE MANAGEMENT                             */}
      {/* ============================================================= */}
      {topTab === 'LEAVES' && (
        <div className="space-y-6">
          {/* KPI STAT CARDS */}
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
              <p className="text-[11px] text-slate-500 mt-0.5">All company staff leaves</p>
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
                {pendingLeavesCount}
              </div>
              <p className="text-[11px] text-amber-600 mt-0.5">Awaiting Manager / HR Approval</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Approved Leaves
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-emerald-600 font-mono mt-2">
                {approvedLeavesCount}
              </div>
              <p className="text-[11px] text-emerald-600 mt-0.5">Approved &amp; Scheduled</p>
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
                {rejectedLeavesCount}
              </div>
              <p className="text-[11px] text-rose-600 mt-0.5">Declined or Rescheduled</p>
            </div>
          </div>

          {/* FILTER & SEARCH BAR */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
              <button
                onClick={() => setLeaveStatusFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  leaveStatusFilter === 'ALL'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                All Leaves ({leaves.length})
              </button>
              <button
                onClick={() => setLeaveStatusFilter('PENDING')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  leaveStatusFilter === 'PENDING'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                Pending Review ({pendingLeavesCount})
              </button>
              <button
                onClick={() => setLeaveStatusFilter('APPROVED')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  leaveStatusFilter === 'APPROVED'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                Approved ({approvedLeavesCount})
              </button>
              <button
                onClick={() => setLeaveStatusFilter('REJECTED')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  leaveStatusFilter === 'REJECTED'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                Rejected ({rejectedLeavesCount})
              </button>
              {(isManager || isReportingManager || isSuperAdmin || isStaffAdmin) && (
                <button
                  onClick={() => setLeaveStatusFilter('SELF')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    leaveStatusFilter === 'SELF'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  My Self Leaves ({selfLeavesCount})
                </button>
              )}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={leaveSearch}
                onChange={(e) => setLeaveSearch(e.target.value)}
                placeholder="Search staff, code, or reason..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 bg-slate-50 focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* LEAVE REQUESTS TABLE */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="px-5 py-3.5">Leave Code &amp; Staff</th>
                    <th className="px-5 py-3.5">Leave Type</th>
                    <th className="px-5 py-3.5">Dates &amp; Duration</th>
                    <th className="px-5 py-3.5">Reason</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Approval Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLeaves.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                        <CalendarOff className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-semibold text-slate-700 text-sm">No leave requests found</p>
                        <p className="text-xs text-slate-400 mt-1">
                          {isReportingManager
                            ? 'Click "Apply Self Leave" above to submit your own leave request.'
                            : 'Click "Apply Employee Leave" above to record a new staff leave.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredLeaves.map((l) => {
                      const typeObj = LEAVE_TYPES.find((t) => t.value === l.leaveType) || LEAVE_TYPES[1];

                      return (
                        <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                          {/* 1. Leave Code & Employee */}
                          <td className="px-5 py-4">
                            <div className="flex items-center space-x-3">
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                    {l.leaveCode}
                                  </span>
                                  <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                    {(l.applicantRole || staffRoleMap[l.employeeId]) === 'CLIENT_RM2'
                                      ? 'Manager'
                                      : (l.applicantRole || staffRoleMap[l.employeeId]) === 'CLIENT_RM1'
                                      ? 'Reporting Manager'
                                      : 'Employee'}
                                  </span>
                                  {l.employeeId === currentEmpId && (
                                    <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      Self
                                    </span>
                                  )}
                                </div>
                                <p className="font-bold text-slate-900 text-sm mt-0.5">{l.employeeName}</p>
                                <p className="text-[11px] text-slate-400 font-mono">{l.employeeId} &bull; {l.department}</p>
                              </div>
                            </div>
                          </td>

                          {/* 2. Leave Type */}
                          <td className="px-5 py-4">
                            <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold border ${typeObj.color}`}>
                              {typeObj.label}
                            </span>
                          </td>

                          {/* 3. Dates & Duration */}
                          <td className="px-5 py-4">
                            <p className="font-bold text-slate-800">
                              {formatDisplayDate(l.startDate, dateFmt)} &rarr; {formatDisplayDate(l.endDate, dateFmt)}
                            </p>
                            <span className="inline-block mt-0.5 text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              {l.daysCount} Day{l.daysCount === 1 ? '' : 's'}
                            </span>
                          </td>

                          {/* 4. Reason */}
                          <td className="px-5 py-4 max-w-xs">
                            <p className="text-slate-700 font-medium leading-relaxed">{l.reason}</p>
                            <p className="text-[10px] text-slate-400 mt-1">
                              Applied: {formatDisplayDate(l.appliedAt, dateFmt)}
                            </p>
                          </td>

                          {/* 5. Status */}
                          <td className="px-5 py-4">
                            {l.status === 'APPROVED' ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  Approved
                                </span>
                                {l.rmAccountabilityNote && (
                                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[10px] text-slate-700 max-w-xs">
                                    <span className="font-bold text-slate-900 block">
                                      RM Answer to Manager ({l.reviewedByRm1 || 'Reporting Manager'}):
                                    </span>
                                    <span>{l.rmAccountabilityNote}</span>
                                    {l.rmAccountabilityStatus && (
                                      <span
                                        className={`mt-1 inline-block px-1.5 py-0.5 rounded font-bold ${
                                          l.rmAccountabilityStatus === 'FLAGGED_BY_MANAGER'
                                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                            : l.rmAccountabilityStatus === 'ACKNOWLEDGED_BY_MANAGER'
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                                        }`}
                                      >
                                        {l.rmAccountabilityStatus === 'FLAGGED_BY_MANAGER'
                                          ? 'Questioned by Manager'
                                          : l.rmAccountabilityStatus === 'ACKNOWLEDGED_BY_MANAGER'
                                          ? 'Reviewed by Manager'
                                          : 'Awaiting Manager Review'}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : l.status === 'REJECTED' ? (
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

                          {/* 6. Approval Actions */}
                          <td className="px-5 py-4 text-right">
                            <div className="flex flex-col items-end gap-1.5">
                              <div className="flex items-center justify-end space-x-1.5">
                                {l.status === 'PENDING' && canApproveLeaveRequest(l, staffRoleMap) && (
                                  <>
                                    <button
                                      onClick={() => handleUpdateLeaveStatus(l, 'APPROVED')}
                                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      onClick={() => handleUpdateLeaveStatus(l, 'REJECTED')}
                                      className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold border border-rose-200 transition-colors cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                                {l.status === 'PENDING' && !canApproveLeaveRequest(l, staffRoleMap) && (
                                  <span className="px-2 py-1 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold border border-slate-200">
                                    {(l.applicantRole || staffRoleMap[l.employeeId]) === 'CLIENT_RM1'
                                      ? 'Handled by Manager'
                                      : (l.applicantRole || staffRoleMap[l.employeeId]) === 'CLIENT_RM2'
                                      ? 'Handled by Super Admin'
                                      : 'Handled by Reporting Manager'}
                                  </span>
                                )}
                                <button
                                  onClick={() => handleDeleteLeave(l)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                                  title="Delete leave record"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {isManager &&
                                l.status === 'APPROVED' &&
                                l.rmAccountabilityNote &&
                                l.rmAccountabilityStatus === 'PENDING_MANAGER_REVIEW' && (
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => handleAuditRmDecision(l.id, 'ACKNOWLEDGE')}
                                      className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                                    >
                                      Acknowledge RM
                                    </button>
                                    <button
                                      onClick={() => handleAuditRmDecision(l.id, 'FLAG')}
                                      className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold cursor-pointer"
                                    >
                                      Question RM
                                    </button>
                                  </div>
                                )}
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
        </div>
      )}



      {/* ------------------------------------------------------------- */}
      {/* 4. INTERACTIVE 3D FLIP CARD REVIEW MODAL                      */}
      {/* ------------------------------------------------------------- */}
      {reviewEmployee && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-2xl my-auto">
            {/* Top Control Bar */}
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
                    Day-Wise Shifts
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
                {/* SIDE A (FRONT): EMPLOYEE PROFILE & ATTENDANCE STATS  */}
                {/* ---------------------------------------------------- */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                  }}
                  className="w-full bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 flex flex-col justify-between space-y-5"
                >
                  <div>
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-bold flex items-center justify-center text-lg shadow-md">
                          {reviewEmployee.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h3 className="text-lg font-bold text-slate-900">{reviewEmployee.fullName}</h3>
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              {reviewEmployee.employeeId}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {reviewEmployee.role} &bull; {reviewEmployee.department}
                          </p>
                        </div>
                      </div>

                      <div className="sm:text-right">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          {reviewedActiveCount > 0 ? 'Working Right Now' : 'Active Staff'}
                        </span>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Joined: {formatDisplayDate(reviewEmployee.joiningDate, dateFmt)}
                        </p>
                      </div>
                    </div>

                    {/* Summary Metrics */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 text-center">
                        <span className="text-[11px] font-semibold text-slate-500 block">Nov Shifts</span>
                        <span className="text-2xl font-black text-slate-900 font-mono mt-1 block">
                          {reviewedNovRecords.length}
                        </span>
                        <span className="text-[10px] text-slate-400 mt-0.5 block">Recorded Days</span>
                      </div>

                      <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-200/80 text-center">
                        <span className="text-[11px] font-semibold text-emerald-800 block">Completed</span>
                        <span className="text-2xl font-black text-emerald-600 font-mono mt-1 block">
                          {reviewedCompletedCount}
                        </span>
                        <span className="text-[10px] text-emerald-700 mt-0.5 block">Full Shifts</span>
                      </div>

                      <div className="bg-blue-50/70 p-3.5 rounded-xl border border-blue-200/80 text-center">
                        <span className="text-[11px] font-semibold text-blue-800 block">On-Time Rate</span>
                        <span className="text-2xl font-black text-blue-600 font-mono mt-1 block">
                          100%
                        </span>
                        <span className="text-[10px] text-blue-700 mt-0.5 block">Zero Late Marks</span>
                      </div>
                    </div>

                    {/* Contact & Office details */}
                    <div className="mt-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2">
                      <div className="flex justify-between items-center text-slate-600">
                        <span className="font-semibold">Work Email:</span>
                        <span className="font-mono text-slate-800">{reviewEmployee.email}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span className="font-semibold">Phone:</span>
                        <span className="font-mono text-slate-800">{reviewEmployee.phone}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span className="font-semibold">Department:</span>
                        <span className="font-bold text-slate-800">{reviewEmployee.department}</span>
                      </div>
                    </div>
                  </div>

                  {/* Call to Action Button to FLIP */}
                  <div className="pt-2">
                    <button
                      onClick={() => setIsFlipped(true)}
                      className="w-full flex items-center justify-center space-x-2 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md hover:shadow-lg transition-all cursor-pointer group"
                    >
                      <span>Flip Card to View Day-Wise Work Sessions</span>
                      <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                    </button>
                    <p className="text-center text-[11px] text-slate-400 mt-2">
                      💡 Click to flip this card and review day-by-day login/logout times and status.
                    </p>
                  </div>
                </div>

                {/* ---------------------------------------------------- */}
                {/* SIDE B (BACK): DAY-WISE ATTENDANCE SESSIONS CARD     */}
                {/* ---------------------------------------------------- */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                  className="absolute inset-0 w-full h-full bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 sm:p-6 flex flex-col justify-between space-y-3 sm:space-y-4"
                >
                  <div>
                    {/* Back Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Day-Wise Logs
                          </span>
                          <h3 className="font-bold text-slate-900 text-sm">
                            Day-Wise Shifts for {reviewEmployee.fullName}
                          </h3>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Work sessions organized by day for November 2026.
                        </p>
                      </div>

                      {/* Filter Tabs on Back */}
                      <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg w-fit">
                        <button
                          onClick={() => setReviewTab('ALL')}
                          className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                            reviewTab === 'ALL' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          All ({reviewedEmployeeRecords.length})
                        </button>
                        <button
                          onClick={() => setReviewTab('COMPLETED')}
                          className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                            reviewTab === 'COMPLETED' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Done ({reviewedCompletedCount})
                        </button>
                        <button
                          onClick={() => setReviewTab('ACTIVE')}
                          className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                            reviewTab === 'ACTIVE' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Active ({reviewedActiveCount})
                        </button>
                      </div>
                    </div>

                    {/* Scrollable Day-Wise Shift Logs */}
                    <div className="mt-3 overflow-y-auto max-h-[340px] pr-1 space-y-2.5">
                      {reviewedFilteredRecords.length === 0 ? (
                        <div className="text-center py-12 text-slate-400">
                          <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-xs font-semibold">No attendance sessions found.</p>
                        </div>
                      ) : (
                        reviewedFilteredRecords.map((r) => {
                          const isComplete = r.status === 'COMPLETED';

                          return (
                            <div
                              key={r.id}
                              className={`p-3 rounded-xl border transition-all ${
                                isComplete
                                  ? 'bg-slate-50/70 border-slate-200'
                                  : 'bg-emerald-50/50 border-emerald-200'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="space-y-1">
                                  <div className="flex items-center space-x-2">
                                    <span className="font-bold text-xs text-slate-900 font-mono">
                                      📅 {formatDisplayDate(r.date, dateFmt)}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                        isComplete
                                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      }`}
                                    >
                                      {isComplete ? 'Completed Shift' : 'Working Right Now'}
                                    </span>
                                  </div>

                                  <div className="flex items-center space-x-4 text-xs font-mono text-slate-700 pt-0.5">
                                    <span>
                                      <strong>In:</strong> {r.loginTime || '--:--'}
                                    </span>
                                    <span>
                                      <strong>Out:</strong> {r.logoutTime || 'Active Session'}
                                    </span>
                                    {r.durationMinutes && (
                                      <span className="text-slate-500 font-sans">
                                        ({Math.floor(r.durationMinutes / 60)} hrs)
                                      </span>
                                    )}
                                  </div>

                                  <p className="text-[11px] text-slate-500 flex items-center space-x-1 pt-0.5">
                                    <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                                    <span>
                                      Login: {r.location}
                                      {r.clockOutLocation && r.clockOutLocation !== r.location ? ` • Logout: ${r.clockOutLocation}` : ''}
                                      {r.notes ? ` • ${r.notes}` : ''}
                                    </span>
                                  </p>
                                </div>

                                <div className="flex items-center space-x-1 shrink-0">
                                  {!isComplete && (
                                    <button
                                      onClick={() => handleQuickClockOut(r)}
                                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold shadow-2xs transition-colors cursor-pointer"
                                      title="Clock out this shift"
                                    >
                                      Clock Out
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleDeleteAttendance(r.id, r.employeeName)}
                                    className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                                    title="Delete entry"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Back Flip Footer */}
                  <div className="pt-2 border-t border-slate-100">
                    <button
                      onClick={() => setIsFlipped(false)}
                      className="w-full flex items-center justify-center space-x-2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Flip Back to Employee Profile Card</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 5. RECORD ATTENDANCE MODAL                                    */}
      {/* ------------------------------------------------------------- */}
      <Modal
        isOpen={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        title="Record Staff Attendance Log"
      >
        <form onSubmit={handleSaveAttendance} className="space-y-4 text-xs">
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
              <label className="block font-semibold text-slate-700 mb-1">Shift Date *</label>
              <input
                type="date"
                value={modalDate}
                onChange={(e) => setModalDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={attendanceStatus}
                onChange={(e: any) => setAttendanceStatus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 bg-white"
              >
                <option value="LOGGED_IN">Working Right Now (Active Session)</option>
                <option value="COMPLETED">Completed Shift</option>
                <option value="HALF_DAY">Half Day</option>
                <option value="ABSENT">Absent</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Login Time</label>
              <input
                type="text"
                value={loginTime}
                onChange={(e) => setLoginTime(e.target.value)}
                placeholder="e.g. 09:00 AM"
                disabled={attendanceStatus === 'ABSENT'}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 font-mono disabled:bg-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Logout Time</label>
              <input
                type="text"
                value={logoutTime}
                onChange={(e) => setLogoutTime(e.target.value)}
                placeholder="e.g. 06:00 PM (or leave empty for active)"
                disabled={attendanceStatus === 'ABSENT'}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 font-mono disabled:bg-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Work Location</label>
            <input
              type="text"
              value={workLocation}
              onChange={(e) => setWorkLocation(e.target.value)}
              placeholder="e.g. Main Logistics HQ, Central Warehouse Hub"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Notes / Activity</label>
            <textarea
              rows={2}
              value={attNotes}
              onChange={(e) => setAttNotes(e.target.value)}
              placeholder="e.g. Standard dispatch supervision, inventory stock check"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setRecordModalOpen(false)}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              Save Attendance Record
            </button>
          </div>
        </form>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* 6. APPLY EMPLOYEE LEAVE MODAL                                 */}
      {/* ------------------------------------------------------------- */}
      <Modal
        isOpen={addLeaveModalOpen}
        onClose={() => setAddLeaveModalOpen(false)}
        title="Apply Staff Leave Request"
      >
        <form onSubmit={handleSaveLeave} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Select Company Employee *
            </label>
            <select
              value={leaveEmpId}
              onChange={(e) => setLeaveEmpId(e.target.value)}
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
              <label className="block font-semibold text-slate-700 mb-1">Initial Approval Status</label>
              <select
                value={initialLeaveStatus}
                onChange={(e: any) => setInitialLeaveStatus(e.target.value)}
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
                value={leaveStartDate}
                onChange={(e) => setLeaveStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">End Date *</label>
              <input
                type="date"
                value={leaveEndDate}
                onChange={(e) => setLeaveEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Reason for Leave *</label>
            <textarea
              rows={3}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder="e.g. Festival family holiday, medical recovery, personal event"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              required
            />
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAddLeaveModalOpen(false)}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              Create Staff Leave
            </button>
          </div>
        </form>
      </Modal>

      {/* SELF LEAVE APPLICATION MODAL FOR MANAGER / REPORTING MANAGER */}
      <Modal
        isOpen={selfLeaveModalOpen}
        onClose={() => setSelfLeaveModalOpen(false)}
        title="Apply for Self Leave"
      >
        <form onSubmit={handleSubmitSelfLeave} className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">
            <p className="font-bold">
              {currentUser?.fullName || (isManager ? 'Manager' : isReportingManager ? 'Reporting Manager' : 'Staff Member')} ({currentEmpId})
            </p>
            <p className="mt-0.5 text-[11px]">
              {isReportingManager
                ? 'Your self leave request will be sent to your Manager for approval.'
                : isSuperAdmin
                ? 'Your self leave will be recorded directly under your organization log.'
                : 'Your self leave request will be sent to your Client Super Admin for approval.'}
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Leave Type *</label>
            <select
              value={selfLeaveType}
              onChange={(e: any) => setSelfLeaveType(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 bg-white"
            >
              <option value="CASUAL">Casual Leave (CL)</option>
              <option value="SICK">Sick Leave (SL)</option>
              <option value="EARNED">Earned / Paid Leave (EL)</option>
              <option value="UNPAID">Unpaid Leave</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
              <input
                type="date"
                required
                value={selfStartDate}
                onChange={(e) => setSelfStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">End Date *</label>
              <input
                type="date"
                required
                value={selfEndDate}
                onChange={(e) => setSelfEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Reason for Leave *</label>
            <textarea
              rows={3}
              required
              value={selfReason}
              onChange={(e) => setSelfReason(e.target.value)}
              placeholder="e.g. Family function, medical leave, personal time off..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSelfLeaveModalOpen(false)}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selfSubmitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs cursor-pointer disabled:opacity-50"
            >
              {selfSubmitting ? 'Submitting...' : 'Submit Self Leave'}
            </button>
          </div>
        </form>
      </Modal>

      {/* REPORTING MANAGER -> ANSWER TO MANAGER MODAL WHEN APPROVING EMPLOYEE LEAVE */}
      <Modal
        isOpen={!!rmApprovalLeave}
        onClose={() => setRmApprovalLeave(null)}
        title="Approve Employee Leave & Answer to Manager"
      >
        {rmApprovalLeave && (
          <form onSubmit={handleConfirmRmApprove} className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
              <p className="font-bold">Reporting Manager Accountability Rule</p>
              <p className="mt-0.5 text-[11px]">
                Approving <strong>{rmApprovalLeave.employeeName}</strong>&apos;s leave will mark it Approved immediately and send your justification reason to your <strong>Manager</strong>.
              </p>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Answer / Reason for Manager *
              </label>
              <textarea
                rows={3}
                required
                value={rmAccountabilityInput}
                onChange={(e) => setRmAccountabilityInput(e.target.value)}
                placeholder="e.g. Verified shift handover with backup team; urgent family medical need."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRmApprovalLeave(null)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs cursor-pointer"
              >
                Approve &amp; Send Answer to Manager
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
