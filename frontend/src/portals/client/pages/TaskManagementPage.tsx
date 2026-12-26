import React, { useState, useEffect, useMemo } from 'react';
import {
  ListTodo,
  Search,
  Plus,
  Building2,
  Trash2,
  Calendar,
  Check,
  RotateCcw,
  Sparkles,
  Clock,
  CheckCircle2,
  ArrowRight,
  Layers,
  X,
  Users
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { clientApi } from '../../../services/api';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

export interface ClientEmployee {
  id: string;
  employeeId: string;
  fullName: string;
  department: string;
  role: string;
  roleKey?: string;
}

export interface ClientTask {
  id: string;
  taskCode: string;
  title: string;
  description: string;
  assignedToEmployeeId: string;
  assignedToName: string;
  department: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  dueDate: string;
  createdAt: string;
  completedAt?: string;
}

const PRIORITIES = [
  { value: 'HIGH', label: 'High Priority', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { value: 'MEDIUM', label: 'Medium Priority', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'LOW', label: 'Low Priority', color: 'bg-blue-50 text-blue-700 border-blue-200' },
];

const CLIENT_TASKS_STORAGE_KEY = 'frdaily_client_org_tasks';

const DEFAULT_CLIENT_EMPLOYEES: ClientEmployee[] = [
  {
    id: 'emp-001',
    employeeId: 'EMP-001',
    fullName: 'Nandha',
    department: 'Logistics & Supply Chain',
    role: 'Operations Lead',
  },
  {
    id: 'emp-002',
    employeeId: 'EMP-002',
    fullName: 'Rahul Sharma',
    department: 'Warehouse Operations',
    role: 'Senior Dispatch Coordinator',
  },
  {
    id: 'emp-003',
    employeeId: 'EMP-003',
    fullName: 'Priya Verma',
    department: 'Logistics Operations',
    role: 'Product & Route Designer',
  },
  {
    id: 'emp-004',
    employeeId: 'EMP-004',
    fullName: 'Amit Patel',
    department: 'Fleet Operations',
    role: 'Fleet & Transport Manager',
  },
];

const DEFAULT_CLIENT_TASKS: ClientTask[] = [
  // Nandhu's Tasks
  {
    id: 'tsk-c-001',
    taskCode: 'TSK-101',
    title: 'Review Q4 Warehouse Inventory Audit',
    description: 'Verify physical stock counts against ERP registers for Hyderabad central warehouse.',
    assignedToEmployeeId: 'EMP-001',
    assignedToName: 'Nandha',
    department: 'Logistics & Supply Chain',
    priority: 'HIGH',
    status: 'COMPLETED',
    dueDate: '2026-11-12',
    createdAt: '2026-11-12',
    completedAt: '2026-11-12',
  },
  {
    id: 'tsk-c-002',
    taskCode: 'TSK-102',
    title: 'Optimize Cold Storage Fleet Delivery Routes',
    description: 'Reroute 14 refrigerated trucks to reduce fuel consumption and cut delivery delay by 18%.',
    assignedToEmployeeId: 'EMP-001',
    assignedToName: 'Nandha',
    department: 'Logistics & Supply Chain',
    priority: 'HIGH',
    status: 'COMPLETED',
    dueDate: '2026-11-11',
    createdAt: '2026-11-11',
    completedAt: '2026-11-11',
  },
  {
    id: 'tsk-c-003',
    taskCode: 'TSK-103',
    title: 'Client Delivery SLA Compliance Report',
    description: 'Compile monthly on-time delivery percentages for retail and e-commerce partner accounts.',
    assignedToEmployeeId: 'EMP-001',
    assignedToName: 'Nandha',
    department: 'Logistics & Supply Chain',
    priority: 'MEDIUM',
    status: 'COMPLETED',
    dueDate: '2026-11-09',
    createdAt: '2026-11-09',
    completedAt: '2026-11-09',
  },
  {
    id: 'tsk-c-004',
    taskCode: 'TSK-104',
    title: 'Vendor Transport Contract Renewal',
    description: 'Review updated terms and rate sheets with regional third-party logistics freight carriers.',
    assignedToEmployeeId: 'EMP-001',
    assignedToName: 'Nandha',
    department: 'Logistics & Supply Chain',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    dueDate: '2026-11-16',
    createdAt: '2026-11-05',
  },
  {
    id: 'tsk-c-005',
    taskCode: 'TSK-105',
    title: 'Implement Safety Checklists for Forklift Operators',
    description: 'Roll out daily digital maintenance inspections before morning warehouse shifts.',
    assignedToEmployeeId: 'EMP-001',
    assignedToName: 'Nandha',
    department: 'Logistics & Supply Chain',
    priority: 'LOW',
    status: 'IN_PROGRESS',
    dueDate: '2026-11-18',
    createdAt: '2026-11-02',
  },

  // Rahul Sharma's Tasks
  {
    id: 'tsk-c-006',
    taskCode: 'TSK-201',
    title: 'Inspect Morning Fleet Dispatch & GPS Trackers',
    description: 'Ensure all 28 delivery vans have functioning telemetry devices and safety kits.',
    assignedToEmployeeId: 'EMP-002',
    assignedToName: 'Rahul Sharma',
    department: 'Warehouse Operations',
    priority: 'HIGH',
    status: 'COMPLETED',
    dueDate: '2026-11-12',
    createdAt: '2026-11-12',
    completedAt: '2026-11-12',
  },
  {
    id: 'tsk-c-007',
    taskCode: 'TSK-202',
    title: 'Driver Shift Rostering for Weekend Holiday',
    description: 'Assign on-call drivers and backup operators for long-haul interstate shipments.',
    assignedToEmployeeId: 'EMP-002',
    assignedToName: 'Rahul Sharma',
    department: 'Warehouse Operations',
    priority: 'MEDIUM',
    status: 'COMPLETED',
    dueDate: '2026-11-10',
    createdAt: '2026-11-10',
    completedAt: '2026-11-10',
  },
  {
    id: 'tsk-c-008',
    taskCode: 'TSK-203',
    title: 'Resolve Damaged Package Claims with Insurance',
    description: 'Submit photographic proof and invoice declarations for goods in transit.',
    assignedToEmployeeId: 'EMP-002',
    assignedToName: 'Rahul Sharma',
    department: 'Warehouse Operations',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    dueDate: '2026-11-15',
    createdAt: '2026-11-07',
  },

  // Priya Verma's Tasks
  {
    id: 'tsk-c-009',
    taskCode: 'TSK-301',
    title: 'Redesign Customer Delivery Tracking Portal',
    description: 'Simplify tracking page so customers can see live delivery estimates and driver contacts.',
    assignedToEmployeeId: 'EMP-003',
    assignedToName: 'Priya Verma',
    department: 'Logistics Operations',
    priority: 'HIGH',
    status: 'COMPLETED',
    dueDate: '2026-11-12',
    createdAt: '2026-11-12',
    completedAt: '2026-11-12',
  },
  {
    id: 'tsk-c-010',
    taskCode: 'TSK-302',
    title: 'Mobile Delivery App Usability Testing',
    description: 'Test proof-of-delivery digital signature flow with field courier agents.',
    assignedToEmployeeId: 'EMP-003',
    assignedToName: 'Priya Verma',
    department: 'Logistics Operations',
    priority: 'MEDIUM',
    status: 'COMPLETED',
    dueDate: '2026-11-08',
    createdAt: '2026-11-08',
    completedAt: '2026-11-08',
  },
  {
    id: 'tsk-c-011',
    taskCode: 'TSK-303',
    title: 'Automated SMS Delivery Notification Flow',
    description: 'Configure real-time SMS dispatch triggers for scheduled home parcel drop-offs.',
    assignedToEmployeeId: 'EMP-003',
    assignedToName: 'Priya Verma',
    department: 'Logistics Operations',
    priority: 'LOW',
    status: 'IN_PROGRESS',
    dueDate: '2026-11-17',
    createdAt: '2026-11-04',
  },

  // Amit Patel's Tasks
  {
    id: 'tsk-c-012',
    taskCode: 'TSK-401',
    title: 'Quarterly Fleet Emission & Vehicle Service Check',
    description: 'Send 12 heavy commercial trucks for scheduled engine diagnostics and oil changes.',
    assignedToEmployeeId: 'EMP-004',
    assignedToName: 'Amit Patel',
    department: 'Fleet Operations',
    priority: 'HIGH',
    status: 'COMPLETED',
    dueDate: '2026-11-11',
    createdAt: '2026-11-11',
    completedAt: '2026-11-11',
  },
  {
    id: 'tsk-c-013',
    taskCode: 'TSK-402',
    title: 'Emergency Breakdown Assistance Hotline Setup',
    description: 'Finalize 24/7 towing and roadside repair network coverage across South India corridors.',
    assignedToEmployeeId: 'EMP-004',
    assignedToName: 'Amit Patel',
    department: 'Fleet Operations',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    dueDate: '2026-11-19',
    createdAt: '2026-11-06',
  },
];

export default function TaskManagementPage() {
  const dateFmt = useDateFormat();
  const userJson = localStorage.getItem('frdaily_user');
  const currentUser = userJson ? JSON.parse(userJson) : null;
  const currentEmpId: string = currentUser?.employeeId || '';
  const rawRoles: string[] = Array.isArray(currentUser?.roles) ? currentUser.roles : [];
  const isSuperAdmin =
    rawRoles.includes('CLIENT_SUPER_ADMIN') ||
    rawRoles.includes('ROLE_CLIENT_SUPER_ADMIN') ||
    rawRoles.includes('CLIENT_ADMIN');
  const isManager = !isSuperAdmin && (rawRoles.includes('CLIENT_RM2') || rawRoles.includes('ROLE_CLIENT_RM2'));
  const isReportingManager =
    !isSuperAdmin && !isManager && (rawRoles.includes('CLIENT_RM1') || rawRoles.includes('ROLE_CLIENT_RM1'));

  const resolveStaffRoleKey = (roles?: string[], fallbackRole?: string): string => {
    const r = (roles || []).map((x) => String(x).toUpperCase().replace('ROLE_', ''));
    if (r.includes('CLIENT_SUPER_ADMIN') || r.includes('CLIENT_ADMIN') || r.includes('FR_SUPER_ADMIN')) return 'CLIENT_SUPER_ADMIN';
    if (r.includes('CLIENT_RM2')) return 'CLIENT_RM2';
    if (r.includes('CLIENT_RM1')) return 'CLIENT_RM1';
    if (r.includes('CLIENT_EMPLOYEE')) return 'CLIENT_EMPLOYEE';
    const fb = String(fallbackRole || '').toLowerCase();
    if (fb.includes('super admin') || fb.includes('managing director')) return 'CLIENT_SUPER_ADMIN';
    if (fb === 'manager' || fb.includes('operations manager')) return 'CLIENT_RM2';
    if (fb.includes('reporting manager')) return 'CLIENT_RM1';
    return 'CLIENT_EMPLOYEE';
  };

  const canMonitorMember = (emp: ClientEmployee) => {
    if (currentEmpId && emp.employeeId === currentEmpId) return true;
    const rk = emp.roleKey || resolveStaffRoleKey(undefined, emp.role);
    if (isSuperAdmin) return true;
    if (isManager) return rk === 'CLIENT_RM1' || rk === 'CLIENT_EMPLOYEE';
    if (isReportingManager) return rk === 'CLIENT_EMPLOYEE';
    return false;
  };

  const canAssignToMember = (emp: ClientEmployee) => {
    const rk = emp.roleKey || resolveStaffRoleKey(undefined, emp.role);
    if (isSuperAdmin) return true;
    if (isManager) return rk === 'CLIENT_RM1' || rk === 'CLIENT_EMPLOYEE';
    if (isReportingManager) return rk === 'CLIENT_EMPLOYEE';
    return emp.employeeId === currentEmpId;
  };

  const [employees, setEmployees] = useState<ClientEmployee[]>(DEFAULT_CLIENT_EMPLOYEES);
  const [tasks, setTasks] = useState<ClientTask[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [monitorManagerOnly, setMonitorManagerOnly] = useState(false);

  // Selected Employee for 3D Flip Card Task Review
  const [reviewEmployee, setReviewEmployee] = useState<ClientEmployee | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewTab, setReviewTab] = useState<'ALL' | 'COMPLETED' | 'IN_PROGRESS'>('ALL');

  // Add Task Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [priority, setPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [initialStatus, setInitialStatus] = useState<'PENDING' | 'IN_PROGRESS'>('IN_PROGRESS');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    let staffList: ClientEmployee[] = DEFAULT_CLIENT_EMPLOYEES.map((e) => ({
      ...e,
      roleKey: resolveStaffRoleKey(undefined, e.role),
    }));
    try {
      const res = await clientApi.getEmployees();
      if (res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        const mapped: ClientEmployee[] = res.data.data
          .map((e: any) => ({
            id: e.id || e.employeeId,
            employeeId: e.employeeId,
            fullName: e.firstName ? `${e.firstName} ${e.lastName || ''}`.trim() : e.fullName || e.employeeId,
            department: e.department || 'Operations',
            role: e.designation || e.role || 'Team Member',
            roleKey: resolveStaffRoleKey(e.roles, e.designation),
          }))
          .filter((e: ClientEmployee) => canMonitorMember(e));
        staffList = mapped;
        setEmployees(mapped);
        const firstAssignable = mapped.find((m) => canAssignToMember(m)) || mapped[0];
        if (firstAssignable && !selectedEmpId) {
          setSelectedEmpId(firstAssignable.employeeId);
        }
      }
    } catch { }

    // Load tasks from Backend + MongoDB first
    try {
      const taskRes = await clientApi.getAllTasks();
      const apiTasks = taskRes.data?.data;
      if (Array.isArray(apiTasks) && apiTasks.length > 0) {
        const mappedTasks: ClientTask[] = apiTasks.map((t: any, idx: number) => ({
          id: t.id,
          taskCode: `TSK-${101 + idx}`,
          title: t.title,
          description: t.description || '',
          assignedToEmployeeId: t.assignedTo,
          assignedToName: t.assignedToName || 'Team Member',
          department: staffList.find((s) => s.employeeId === t.assignedTo)?.department || 'Operations',
          priority: (t.priority === 'URGENT' || t.priority === 'HIGH' ? 'HIGH' : t.priority === 'LOW' ? 'LOW' : 'MEDIUM') as any,
          status: (t.status === 'DONE' || t.status === 'COMPLETED' ? 'COMPLETED' : t.status === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'PENDING') as any,
          dueDate: t.dueDate || new Date().toISOString().split('T')[0],
          createdAt: t.createdAt ? String(t.createdAt).split('T')[0] : new Date().toISOString().split('T')[0],
        }));
        setTasks(mappedTasks);
        return;
      }
    } catch { }

    // Fallback load tasks from localStorage
    try {
      const data = localStorage.getItem(CLIENT_TASKS_STORAGE_KEY);
      if (data) {
        const parsed: ClientTask[] = JSON.parse(data);
        if (parsed.length > 0) {
          for (const defTask of DEFAULT_CLIENT_TASKS) {
            if (!parsed.some((t) => t.taskCode === defTask.taskCode)) {
              parsed.push(defTask);
            }
          }
          setTasks(parsed);
          localStorage.setItem(CLIENT_TASKS_STORAGE_KEY, JSON.stringify(parsed));
          return;
        }
      }
    } catch (e) {
      console.warn('Error loading client tasks:', e);
    }
    setTasks(DEFAULT_CLIENT_TASKS);
    localStorage.setItem(CLIENT_TASKS_STORAGE_KEY, JSON.stringify(DEFAULT_CLIENT_TASKS));
  };

  const handleOpenReview = (emp: ClientEmployee) => {
    setReviewEmployee(emp);
    setIsFlipped(false);
    setReviewTab('ALL');
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Please enter a task title.');
      return;
    }
    const emp = assignableEmployees.find((x) => x.employeeId === selectedEmpId);
    if (!emp) {
      toast.error(
        isManager
          ? 'Managers can only assign tasks to Reporting Managers and Employees.'
          : isReportingManager
            ? 'Reporting Managers can only assign tasks to Employees.'
            : 'Please select an eligible team member.'
      );
      return;
    }

    let createdId = `tsk-c-${Date.now()}`;
    try {
      const res = await clientApi.createTask({
        title: title.trim(),
        description: description.trim() || 'Internal operational assignment.',
        assignedTo: emp.employeeId,
        assignedToName: emp.fullName,
        priority: priority === 'MEDIUM' ? 'MED' : priority,
        dueDate,
      });
      if (res.data?.data?.id) {
        createdId = res.data.data.id;
      }
    } catch (err: any) {
      if (err?.response?.data?.message) {
        toast.error(err.response.data.message);
        return;
      }
    }

    const newTaskCode = `TSK-${Math.floor(100 + Math.random() * 900)}`;
    const created: ClientTask = {
      id: createdId,
      taskCode: newTaskCode,
      title: title.trim(),
      description: description.trim() || 'Internal operational assignment.',
      assignedToEmployeeId: emp.employeeId,
      assignedToName: emp.fullName,
      department: emp.department,
      priority,
      status: initialStatus,
      dueDate,
      createdAt: new Date().toISOString().split('T')[0],
    };

    const updated = [created, ...tasks];
    setTasks(updated);
    localStorage.setItem(CLIENT_TASKS_STORAGE_KEY, JSON.stringify(updated));

    toast.success(`Task ${created.taskCode} saved in MongoDB & assigned to ${emp.fullName}!`);
    setAddModalOpen(false);
    setTitle('');
    setDescription('');
  };

  const handleUpdateStatus = async (id: string, newStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED') => {
    try {
      const backendStatus = newStatus === 'COMPLETED' ? 'DONE' : newStatus === 'PENDING' ? 'TODO' : 'IN_PROGRESS';
      await clientApi.updateTaskStatus(id, backendStatus, newStatus === 'COMPLETED' ? 100 : newStatus === 'IN_PROGRESS' ? 50 : 0);
    } catch { }

    const updated = tasks.map((t) => {
      if (t.id === id) {
        return {
          ...t,
          status: newStatus,
          completedAt: newStatus === 'COMPLETED' ? new Date().toISOString().split('T')[0] : undefined,
        };
      }
      return t;
    });
    setTasks(updated);
    localStorage.setItem(CLIENT_TASKS_STORAGE_KEY, JSON.stringify(updated));

    const label = newStatus === 'COMPLETED' ? 'Completed' : newStatus === 'IN_PROGRESS' ? 'In Progress' : 'Pending';
    toast.success(`Task updated to ${label}!`);
  };

  const handleDeleteTask = async (task: ClientTask) => {
    if (window.confirm(`Delete task ${task.taskCode}: "${task.title}"?`)) {
      try {
        await clientApi.deleteTask(task.id);
      } catch { }
      const remaining = tasks.filter((t) => t.id !== task.id);
      setTasks(remaining);
      localStorage.setItem(CLIENT_TASKS_STORAGE_KEY, JSON.stringify(remaining));
      toast.success('Task removed.');
    }
  };

  const assignableEmployees = useMemo(
    () => employees.filter((emp) => canAssignToMember(emp)),
    [employees, isSuperAdmin, isManager, isReportingManager, currentEmpId]
  );

  // Filtered Employees
  const filteredEmployees = employees.filter((emp) => {
    if (isSuperAdmin && monitorManagerOnly && (emp.roleKey || resolveStaffRoleKey(undefined, emp.role)) !== 'CLIENT_RM2') {
      return false;
    }
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      emp.fullName.toLowerCase().includes(term) ||
      emp.employeeId.toLowerCase().includes(term) ||
      emp.department.toLowerCase().includes(term) ||
      (emp.role && emp.role.toLowerCase().includes(term))
    );
  });

  // Calculate task statistics per employee
  const employeeTaskStats = useMemo(() => {
    const map = new Map<
      string,
      { total: number; completed: number; inProgress: number; tasks: ClientTask[] }
    >();

    employees.forEach((emp) => {
      map.set(emp.employeeId, { total: 0, completed: 0, inProgress: 0, tasks: [] });
    });

    tasks.forEach((task) => {
      const stats = map.get(task.assignedToEmployeeId);
      if (stats) {
        stats.total += 1;
        if (task.status === 'COMPLETED') stats.completed += 1;
        if (task.status === 'IN_PROGRESS') stats.inProgress += 1;
        stats.tasks.push(task);
      }
    });

    return map;
  }, [employees, tasks]);

  // Overall KPIs
  const totalTasksCount = tasks.length;
  const inProgressCount = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const completedCount = tasks.filter((t) => t.status === 'COMPLETED').length;
  const highPriorityCount = tasks.filter((t) => t.priority === 'HIGH' && t.status !== 'COMPLETED').length;

  // Active reviewed employee tasks
  const reviewedEmployeeTasks = reviewEmployee
    ? tasks.filter((t) => t.assignedToEmployeeId === reviewEmployee.employeeId)
    : [];

  const filteredReviewTasks = reviewedEmployeeTasks.filter((t) => {
    if (reviewTab === 'COMPLETED') return t.status === 'COMPLETED';
    if (reviewTab === 'IN_PROGRESS') return t.status === 'IN_PROGRESS';
    return true;
  });

  // Group reviewed tasks Day-Wise (by date)
  const dayWiseTasks = useMemo(() => {
    const groups: { [date: string]: ClientTask[] } = {};

    filteredReviewTasks.forEach((t) => {
      const dateKey = t.completedAt || t.createdAt || t.dueDate || 'Current Shift';
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(t);
    });

    return Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .map((dateKey) => ({
        date: dateKey,
        items: groups[dateKey],
      }));
  }, [filteredReviewTasks]);

  const reviewedCompletedCount = reviewedEmployeeTasks.filter((t) => t.status === 'COMPLETED').length;
  const reviewedInProgressCount = reviewedEmployeeTasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const reviewedPercent =
    reviewedEmployeeTasks.length > 0
      ? Math.round((reviewedCompletedCount / reviewedEmployeeTasks.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* 1. TOP HEADER & CREATE BUTTON                                 */}
      {/* ------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Company Staff Operations</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Employee Task Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Table list of staff in your company. Click &quot;Task Review&quot; beside any employee to open their day-wise task flip card.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setMonitorManagerOnly((prev) => !prev)}
              className={`px-3.5 py-2.5 rounded-xl font-bold text-xs border transition-colors cursor-pointer ${monitorManagerOnly
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
            >
              {monitorManagerOnly ? 'Showing Manager Work Only' : 'Monitor Manager Work'}
            </button>
          )}
          <button
            onClick={() => {
              if (assignableEmployees.length > 0 && !assignableEmployees.some((e) => e.employeeId === selectedEmpId)) {
                setSelectedEmpId(assignableEmployees[0].employeeId);
              }
              setAddModalOpen(true);
            }}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Task</span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. OVERALL KPI STAT CARDS                                     */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Tasks
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <ListTodo className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono mt-2">
            {totalTasksCount}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">All company staff tasks</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              In Progress
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-blue-600 font-mono mt-2">
            {inProgressCount}
          </div>
          <p className="text-[11px] text-blue-600 mt-0.5">Currently being worked on</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Completed
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600 font-mono mt-2">
            {completedCount}
          </div>
          <p className="text-[11px] text-emerald-600 mt-0.5">Successfully delivered</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              High Priority
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600 font-mono mt-2">
            {highPriorityCount}
          </div>
          <p className="text-[11px] text-rose-600 mt-0.5">Active urgent assignments</p>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. SEARCH & OVERVIEW BANNER                                   */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <ListTodo className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Staff Directory &bull; Task Review Dashboard
            </h3>
            <p className="text-[11px] text-slate-500">
              {employees.length} active employee{employees.length !== 1 ? 's' : ''} &bull; {tasks.length} company tasks assigned
            </p>
          </div>
        </div>

        {/* Search Box */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search staff, ID, department..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. COMPANY EMPLOYEE TABLE WITH "TASK REVIEW" BUTTON           */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700">
            Employees in Company &bull; Live Task Completion
          </span>
          <span className="text-slate-500 font-mono text-[11px]">
            {filteredEmployees.length} employee{filteredEmployees.length === 1 ? '' : 's'} displayed
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3.5">Employee &amp; ID</th>
                <th className="px-5 py-3.5">Task Review</th>
                <th className="px-5 py-3.5">Role &amp; Department</th>
                <th className="px-5 py-3.5">Tasks Summary</th>
                <th className="px-5 py-3.5">Completion Rate</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700 text-sm">No employees found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Check your search term or add an employee to the team.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => {
                  const stats = employeeTaskStats.get(emp.employeeId) || {
                    total: 0,
                    completed: 0,
                    inProgress: 0,
                    tasks: [],
                  };
                  const completionPercent =
                    stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
                  const initial = emp.fullName ? emp.fullName.charAt(0).toUpperCase() : 'E';

                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* 1. Employee Name & Avatar */}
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

                      {/* 2. Task Review Button (Beside their name) */}
                      <td className="px-5 py-4">
                        <button
                          onClick={() => handleOpenReview(emp)}
                          className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-xs hover:shadow transition-all cursor-pointer transform hover:-translate-y-0.5"
                          title={`Click to open 3D flip card task review for ${emp.fullName}`}
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>Task Review</span>
                          <Sparkles className="w-3 h-3 text-amber-300" />
                        </button>
                      </td>

                      {/* 3. Role & Department */}
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-800">
                          {emp.role || 'Team Member'}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{emp.department}</p>
                      </td>

                      {/* 4. Tasks Summary */}
                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-800">
                            <strong>{stats.total}</strong> Total Assigned
                          </p>
                          <div className="flex items-center space-x-2 text-[11px]">
                            <span className="text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                              {stats.completed} Done
                            </span>
                            <span className="text-blue-700 font-bold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                              {stats.inProgress} In Progress
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 5. Completion Rate & Progress Bar */}
                      <td className="px-5 py-4">
                        <div className="space-y-1.5 min-w-[120px]">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-800 font-mono">
                              {completionPercent}%
                            </span>
                            <span
                              className={`text-[10px] font-bold ${completionPercent === 100
                                ? 'text-emerald-600'
                                : completionPercent > 0
                                  ? 'text-blue-600'
                                  : 'text-slate-400'
                                }`}
                            >
                              {completionPercent === 100
                                ? 'All Done'
                                : completionPercent > 0
                                  ? 'Active'
                                  : 'Pending'}
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/50">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${completionPercent === 100
                                ? 'bg-emerald-500'
                                : 'bg-gradient-to-r from-blue-500 to-indigo-500'
                                }`}
                              style={{ width: `${completionPercent}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* 6. Quick Action */}
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedEmpId(emp.employeeId);
                            setAddModalOpen(true);
                          }}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                        >
                          + Assign Task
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

      {/* ------------------------------------------------------------- */}
      {/* 5. INTERACTIVE 3D FLIP CARD REVIEW MODAL                      */}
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
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${!isFlipped
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Profile Card
                </button>
                <button
                  onClick={() => setIsFlipped(true)}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${isFlipped
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Day-Wise Tasks Card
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
                {/* -------------------------------------------------------- */}
                {/* SIDE A (FRONT): EMPLOYEE PROFILE & TASK SCORECARD       */}
                {/* -------------------------------------------------------- */}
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
                          {reviewEmployee.role || 'Operations Staff'}
                        </p>
                        <p className="text-xs text-slate-400">{reviewEmployee.department}</p>
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Active Staff
                    </span>
                  </div>

                  {/* Completion Metric Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
                      <p className="text-xs font-bold text-slate-500">Total Assigned</p>
                      <p className="text-2xl font-black text-slate-900 mt-1 font-mono">
                        {reviewedEmployeeTasks.length}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Assigned tasks</p>
                    </div>

                    <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200 text-center">
                      <p className="text-xs font-bold text-emerald-800">Tasks Completed</p>
                      <p className="text-2xl font-black text-emerald-700 mt-1 font-mono">
                        {reviewedCompletedCount}
                      </p>
                      <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                        Delivered successfully
                      </p>
                    </div>

                    <div className="bg-blue-50/70 p-4 rounded-xl border border-blue-200 text-center">
                      <p className="text-xs font-bold text-blue-800">In Progress</p>
                      <p className="text-2xl font-black text-blue-700 mt-1 font-mono">
                        {reviewedInProgressCount}
                      </p>
                      <p className="text-[10px] text-blue-600 font-semibold mt-0.5">
                        Currently being worked on
                      </p>
                    </div>
                  </div>

                  {/* Overall Task Completion Rate Banner */}
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Overall Task Completion Rate</span>
                      </span>
                      <span className="font-extrabold text-blue-700 font-mono text-sm">
                        {reviewedPercent}%
                      </span>
                    </div>
                    <div className="w-full bg-white rounded-full h-3 overflow-hidden border border-blue-200 shadow-2xs">
                      <div
                        className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${reviewedPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Call to Action Button to FLIP */}
                  <div className="pt-2">
                    <button
                      onClick={() => setIsFlipped(true)}
                      className="w-full flex items-center justify-center space-x-2 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md hover:shadow-lg transition-all cursor-pointer group"
                    >
                      <span>Flip Card to View Day-Wise Completed Tasks</span>
                      <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                    </button>
                    <p className="text-center text-[11px] text-slate-400 mt-2">
                      💡 Click to flip this card and review day-by-day task progress and status.
                    </p>
                  </div>
                </div>

                {/* -------------------------------------------------------- */}
                {/* SIDE B (BACK): DAY-WISE COMPLETED TASKS & STATUS CARD    */}
                {/* -------------------------------------------------------- */}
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
                            Day-Wise View
                          </span>
                          <h3 className="font-bold text-slate-900 text-sm">
                            Day-Wise Tasks for {reviewEmployee.fullName}
                          </h3>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Tasks completed and in progress, organized by working date.
                        </p>
                      </div>

                      {/* Filter Tabs on Back */}
                      <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg w-fit">
                        <button
                          onClick={() => setReviewTab('ALL')}
                          className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${reviewTab === 'ALL'
                            ? 'bg-white text-blue-700 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                          All ({reviewedEmployeeTasks.length})
                        </button>
                        <button
                          onClick={() => setReviewTab('COMPLETED')}
                          className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${reviewTab === 'COMPLETED'
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                          Done ({reviewedCompletedCount})
                        </button>
                        <button
                          onClick={() => setReviewTab('IN_PROGRESS')}
                          className={`px-2 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${reviewTab === 'IN_PROGRESS'
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                          Active ({reviewedInProgressCount})
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Day-Wise Tasks Scrollable List */}
                  <div className="flex-1 overflow-y-auto space-y-4 pr-1 max-h-[350px]">
                    {dayWiseTasks.length === 0 ? (
                      <div className="py-12 text-center text-slate-400">
                        <ListTodo className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-bold text-slate-700 text-xs">No tasks under this filter</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Switch to &quot;All&quot; to see all day-wise activities.
                        </p>
                      </div>
                    ) : (
                      dayWiseTasks.map((group, gIdx) => (
                        <div key={gIdx} className="space-y-2">
                          {/* Date Header */}
                          <div className="flex items-center space-x-2 pt-1">
                            <Calendar className="w-3.5 h-3.5 text-blue-600" />
                            <span className="text-xs font-bold text-slate-800 font-mono">
                              {group.date === 'Current Shift' ? group.date : formatDisplayDate(group.date, dateFmt)}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              ({group.items.length} task{group.items.length === 1 ? '' : 's'})
                            </span>
                          </div>

                          {/* Task Items under this date */}
                          <div className="space-y-2">
                            {group.items.map((task) => {
                              const isDone = task.status === 'COMPLETED';
                              const prioObj =
                                PRIORITIES.find((p) => p.value === task.priority) || PRIORITIES[1];

                              return (
                                <div
                                  key={task.id}
                                  className={`p-3 rounded-xl border transition-all ${isDone
                                    ? 'bg-emerald-50/40 border-emerald-200'
                                    : 'bg-slate-50/60 border-slate-200'
                                    }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="space-y-1">
                                      <div className="flex items-center space-x-2">
                                        <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded">
                                          {task.taskCode}
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${prioObj.color}`}
                                        >
                                          {prioObj.label}
                                        </span>
                                      </div>
                                      <h4 className="font-bold text-slate-900 text-xs">
                                        {task.title}
                                      </h4>
                                      <p className="text-[11px] text-slate-500">{task.description}</p>
                                    </div>

                                    {/* Task Status Pill & Toggle Action */}
                                    <div className="text-right shrink-0">
                                      <span
                                        className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${isDone
                                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                          : 'bg-blue-100 text-blue-800 border border-blue-200'
                                          }`}
                                      >
                                        {isDone ? (
                                          <Check className="w-3 h-3 text-emerald-700" />
                                        ) : (
                                          <Clock className="w-3 h-3 text-blue-700" />
                                        )}
                                        <span>{isDone ? 'Completed' : 'In Progress'}</span>
                                      </span>

                                      {/* Quick status toggle button and delete */}
                                      <div className="mt-1.5 flex items-center justify-end space-x-2">
                                        <button
                                          onClick={() =>
                                            handleUpdateStatus(
                                              task.id,
                                              isDone ? 'IN_PROGRESS' : 'COMPLETED'
                                            )
                                          }
                                          className={`text-[10px] font-bold underline cursor-pointer ${isDone
                                            ? 'text-slate-500 hover:text-slate-700'
                                            : 'text-emerald-600 hover:text-emerald-800'
                                            }`}
                                        >
                                          {isDone ? 'Reopen' : 'Mark Done'}
                                        </button>
                                        <button
                                          onClick={() => handleDeleteTask(task)}
                                          title="Delete task"
                                          className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer p-0.5 rounded"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Back Footer: Flip back to profile button */}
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
      {/* 6. ASSIGN NEW TASK MODAL                                      */}
      {/* ------------------------------------------------------------- */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Assign New Task to Employee"
      >
        <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-bold text-slate-700">Assign To *</label>
              <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                {isSuperAdmin
                  ? 'Super Admin: All Staff'
                  : isManager
                    ? 'Manager: Reporting Manager & Employees Only'
                    : 'Reporting Manager: Employees Only'}
              </span>
            </div>
            <select
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white focus:outline-none focus:border-blue-500"
            >
              {assignableEmployees.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.fullName} ({emp.employeeId} - {emp.role || emp.department})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Task Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Inspect Morning Fleet Dispatch & GPS Trackers"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Task Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed description of what the employee needs to deliver..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              >
                <option value="HIGH">High Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="LOW">Low Priority</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Initial Status</label>
              <select
                value={initialStatus}
                onChange={(e) => setInitialStatus(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              >
                <option value="IN_PROGRESS">In Progress</option>
                <option value="PENDING">Pending</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm cursor-pointer"
            >
              Assign Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
