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
  UserCheck
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import {
  frEmployeeService,
  FrEmployee,
  FrTask
} from '../../../services/frEmployeeService';
import { useDateFormat, formatDisplayDate } from '../../../utils/dateFormat';
import {
  canAssignFrTask,
  canMonitorFrEmployee,
  getStoredFrUser,
  inferFrRoleFromEmployee,
  normalizeFrRole
} from '../../../utils/frRoleAccess';

const PRIORITIES = [
  { value: 'HIGH', label: 'High Priority', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { value: 'MEDIUM', label: 'Medium Priority', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'LOW', label: 'Low Priority', color: 'bg-blue-50 text-blue-700 border-blue-200' },
];

export const FrEmployeeTaskPage: React.FC = () => {
  const dateFmt = useDateFormat();
  const currentUser = getStoredFrUser();
  const callerRole = normalizeFrRole(currentUser.roles);
  const callerEmpId = currentUser.employeeId || 'FR-ADM-01';
  const callerName = currentUser.fullName || 'Nandha Super Admin';
  const canDeleteTasks = callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN' || callerRole === 'FR_MANAGER';

  const [employees, setEmployees] = useState<FrEmployee[]>([]);
  const [tasks, setTasks] = useState<FrTask[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // Selected Employee for Flip Card Task Review
  const [reviewEmployee, setReviewEmployee] = useState<FrEmployee | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewTab, setReviewTab] = useState<'ALL' | 'COMPLETED' | 'IN_PROGRESS'>('ALL');

  // Add Task Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [employeeTab, setEmployeeTab] = useState<'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'>('ALL');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [priority, setPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [initialStatus, setInitialStatus] = useState<'PENDING' | 'IN_PROGRESS'>(
    callerRole === 'FR_EMPLOYEE' ? 'PENDING' : 'IN_PROGRESS'
  );

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const allEmps = frEmployeeService.getEmployees();
    const visibleEmps = allEmps.filter((emp) =>
      canMonitorFrEmployee(callerRole, callerEmpId, emp.employeeId, inferFrRoleFromEmployee(emp))
    );
    const assignableEmps = visibleEmps.filter((emp) =>
      canAssignFrTask(callerRole, callerEmpId, emp.employeeId, inferFrRoleFromEmployee(emp))
    );
    setEmployees(visibleEmps);
    if (!selectedEmpId && assignableEmps.length > 0) {
      setSelectedEmpId(assignableEmps[0].employeeId);
    } else if (!selectedEmpId && visibleEmps.length > 0) {
      setSelectedEmpId(visibleEmps[0].employeeId);
    }
    const taskList = frEmployeeService.getTasks();
    setTasks(taskList);
  };

  const assignableEmployees = useMemo(
    () =>
      employees.filter((emp) =>
        canAssignFrTask(callerRole, callerEmpId, emp.employeeId, inferFrRoleFromEmployee(emp))
      ),
    [employees, callerRole, callerEmpId]
  );

  const handleOpenReview = (emp: FrEmployee) => {
    setReviewEmployee(emp);
    setIsFlipped(false); // starts on profile or day-wise
    setReviewTab('ALL');
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Please enter a task title.');
      return;
    }
    const emp = assignableEmployees.find((x) => x.employeeId === selectedEmpId);
    if (!emp) {
      toast.error('You are not allowed to assign a task to this staff member.');
      return;
    }

    const assignerName = callerName;

    const created = frEmployeeService.addTask({
      title: title.trim(),
      description: description.trim() || 'Internal operational task.',
      assignedToEmployeeId: emp.employeeId,
      assignedToName: emp.fullName,
      assignedBy: assignerName,
      department: emp.department,
      priority,
      dueDate,
      status: initialStatus,
    });

    toast.success(`Task ${created.taskCode} assigned to ${emp.fullName}!`);
    loadData();
    setAddModalOpen(false);

    // Reset Form
    setTitle('');
    setDescription('');
  };

  const handleUpdateStatus = (id: string, newStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED') => {
    frEmployeeService.updateTaskStatus(id, newStatus);
    const label =
      newStatus === 'COMPLETED' ? 'Completed' : newStatus === 'IN_PROGRESS' ? 'In Progress' : 'Pending';
    toast.success(`Task updated to ${label}!`);
    loadData();
  };

  const handleDeleteTask = (task: FrTask) => {
    if (window.confirm(`Delete task ${task.taskCode}: "${task.title}"?`)) {
      frEmployeeService.deleteTask(task.id);
      toast.success('Task removed.');
      loadData();
    }
  };

  // Filtered Employees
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

  // Calculate Tasks per Employee
  const employeeTaskStats = useMemo(() => {
    const map = new Map<
      string,
      { total: number; completed: number; inProgress: number; tasks: FrTask[] }
    >();
    employees.forEach((emp) => {
      const empTasks = tasks.filter(
        (t) =>
          t.assignedToEmployeeId === emp.employeeId ||
          t.assignedToName.toLowerCase() === emp.fullName.toLowerCase()
      );
      const completed = empTasks.filter((t) => t.status === 'COMPLETED').length;
      const inProgress = empTasks.filter((t) => t.status === 'IN_PROGRESS').length;
      map.set(emp.employeeId, {
        total: empTasks.length,
        completed,
        inProgress,
        tasks: empTasks,
      });
    });
    return map;
  }, [employees, tasks]);

  // Tasks for currently reviewed employee
  const reviewedEmployeeTasks = useMemo(() => {
    if (!reviewEmployee) return [];
    return tasks.filter(
      (t) =>
        t.assignedToEmployeeId === reviewEmployee.employeeId ||
        t.assignedToName.toLowerCase() === reviewEmployee.fullName.toLowerCase()
    );
  }, [reviewEmployee, tasks]);

  // Filtered reviewed tasks
  const filteredReviewTasks = useMemo(() => {
    if (reviewTab === 'COMPLETED') {
      return reviewedEmployeeTasks.filter((t) => t.status === 'COMPLETED');
    }
    if (reviewTab === 'IN_PROGRESS') {
      return reviewedEmployeeTasks.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'PENDING');
    }
    return reviewedEmployeeTasks;
  }, [reviewedEmployeeTasks, reviewTab]);

  // Group reviewed tasks Day-Wise (by completed date, or creation date, or due date)
  const dayWiseTasks = useMemo(() => {
    const groups: { [date: string]: FrTask[] } = {};

    filteredReviewTasks.forEach((t) => {
      // Prioritize completed date if done, otherwise createdAt, then dueDate
      const dateKey = t.completedAt || t.createdAt || t.dueDate || 'Current Sprint';
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(t);
    });

    // Sort dates descending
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

  // Employee self-service filtered task list (To Do / In Progress / Completed)
  const myTasks = useMemo(() => {
    return tasks.filter(
      (t) =>
        t.assignedToEmployeeId.toUpperCase() === callerEmpId.toUpperCase() ||
        t.assignedToName.toLowerCase() === callerName.toLowerCase()
    );
  }, [tasks, callerEmpId, callerName]);

  const myTodoCount = myTasks.filter((t) => t.status === 'PENDING').length;
  const myInProgressCount = myTasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const myCompletedCount = myTasks.filter((t) => t.status === 'COMPLETED').length;

  const filteredMyTasks = useMemo(() => {
    return myTasks.filter((t) => {
      const matchesTab = employeeTab === 'ALL' || t.status === employeeTab;
      if (!matchesTab) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.taskCode.toLowerCase().includes(q)
      );
    });
  }, [myTasks, employeeTab, searchTerm]);

  const addTaskModal = (
    <Modal
      isOpen={addModalOpen}
      onClose={() => setAddModalOpen(false)}
      title={callerRole === 'FR_EMPLOYEE' ? 'Add Task to Work Desk' : 'Assign New Task to Employee'}
    >
      <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
        {callerRole !== 'FR_EMPLOYEE' ? (
          <div>
            <label className="block font-bold text-slate-700 mb-1">Select Employee *</label>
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
        ) : (
          <div className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
            Assigned To: {callerName} ({callerEmpId})
          </div>
        )}

        <div>
          <label className="block font-bold text-slate-700 mb-1">Task Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Build Payment Gateway Integration"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Task Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed description of what needs to be delivered..."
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
              <option value="PENDING">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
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
            className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm cursor-pointer"
          >
            {callerRole === 'FR_EMPLOYEE' ? 'Add Task' : 'Assign Task'}
          </button>
        </div>
      </form>
    </Modal>
  );

  if (callerRole === 'FR_EMPLOYEE') {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <ListTodo className="w-4 h-4 text-blue-600" />
              <span>Employee Tasks &bull; My Work Desk</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
              Employee Tasks &bull; To Do, In Progress &amp; Completed
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              View tasks assigned to you and move any task between To Do, In Progress, and Completed in 1 click.
            </p>
          </div>

          <button
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs transition cursor-pointer self-start sm:self-center"
          >
            <Plus className="w-4 h-4" />
            <span>Add My Task</span>
          </button>
        </div>

        {/* 4 Summary Cards matching Client Employee Tasks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Assigned</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{myTasks.length}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Tasks on your desk</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <ListTodo className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">To Do</p>
              <p className="text-2xl font-bold text-slate-800 mt-1 font-mono">{myTodoCount}</p>
              <p className="text-[11px] text-slate-500 font-semibold mt-0.5">Ready to start</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <ListTodo className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">In Progress</p>
              <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{myInProgressCount}</p>
              <p className="text-[11px] text-amber-600 font-semibold mt-0.5">Currently working</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Completed</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{myCompletedCount}</p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Finished tasks</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Filter Tabs (All / To Do / In Progress / Completed) + Search */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search task by title or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center space-x-1 self-start sm:self-auto overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {(['ALL', 'PENDING', 'IN_PROGRESS', 'COMPLETED'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setEmployeeTab(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  employeeTab === tab
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab === 'ALL'
                  ? `All (${myTasks.length})`
                  : tab === 'PENDING'
                  ? `To Do (${myTodoCount})`
                  : tab === 'IN_PROGRESS'
                  ? `In Progress (${myInProgressCount})`
                  : `Completed (${myCompletedCount})`}
              </button>
            ))}
          </div>
        </div>

        {/* Employee Task Cards with To Do / In Progress / Completed Controls */}
        <div className="space-y-3">
          {filteredMyTasks.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-400">
              <ListTodo className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">No tasks in this category</p>
              <p className="text-xs text-slate-400 mt-1">
                Switch tabs or click &quot;Add My Task&quot; to add a task to your desk.
              </p>
            </div>
          ) : (
            filteredMyTasks.map((task) => {
              const prioObj = PRIORITIES.find((p) => p.value === task.priority) || PRIORITIES[1];
              const isCompleted = task.status === 'COMPLETED';
              const isInProgress = task.status === 'IN_PROGRESS';
              return (
                <div
                  key={task.id}
                  className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {task.taskCode}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${prioObj.color}`}>
                        {prioObj.label}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isCompleted
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isInProgress
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {isCompleted ? 'Completed' : isInProgress ? 'In Progress' : 'To Do'}
                      </span>
                      <span className="text-xs text-slate-500 flex items-center space-x-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Due: {formatDisplayDate(task.dueDate, dateFmt)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold">
                        <UserCheck className="w-3 h-3 text-blue-600" />
                        <span>Assigned by: {task.assignedBy || 'Reporting Manager'}</span>
                      </span>
                    </div>

                    <h3 className={`text-sm font-bold text-slate-900 ${isCompleted ? 'line-through text-slate-400' : ''}`}>
                      {task.title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">{task.description}</p>
                  </div>

                  {/* Direct 1-Click Transitions: Keep In Progress / Mark Completed / Reopen */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                    {!isInProgress && (
                      <button
                        onClick={() => handleUpdateStatus(task.id, 'IN_PROGRESS')}
                        className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>{isCompleted ? 'Keep In Progress' : 'In Progress'}</span>
                      </button>
                    )}

                    {!isCompleted && (
                      <button
                        onClick={() => handleUpdateStatus(task.id, 'COMPLETED')}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs flex items-center space-x-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Completed</span>
                      </button>
                    )}

                    {task.status !== 'PENDING' && (
                      <button
                        onClick={() => handleUpdateStatus(task.id, 'PENDING')}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>To Do</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {addTaskModal}
      </div>
    );
  }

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
            Finding Roots Employee Tasks
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Table list of staff in the company. Click &quot;Task Review&quot; beside any employee to open their day-wise task flip card.
          </p>
        </div>

        <button
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Task</span>
        </button>
      </div>

      {/* Search & Overview Banner */}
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
              {employees.length} active employee{employees.length !== 1 ? 's' : ''} &bull; {tasks.length} internal tasks assigned
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-auto sm:min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search employee by name, ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50/50"
          />
        </div>
      </div>

      {/* TABLE LIST OF EMPLOYEES IN THE COMPANY */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-sm font-bold text-slate-800">Company Employees</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Click the <strong className="text-blue-600">&quot;Task Review&quot;</strong> button beside any employee to open their interactive day-wise flip card.
            </p>
          </div>
          <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold">
            {filteredEmployees.length} Staff Listed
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
                    <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700 text-sm">No employees found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Check your search term or add an internal staff member.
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
                          title={`Click to open flip card task review for ${emp.fullName}`}
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>Task Review</span>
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

      {/* ============================================================ */}
      {/* 3D FLIP CARD REVIEW MODAL                                    */}
      {/* ============================================================ */}
      {reviewEmployee && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-transparent my-auto">
            {/* Flip Card Controls Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 bg-white/95 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl shadow-lg border border-slate-200">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse shrink-0" />
                <span className="text-xs font-bold text-slate-800 truncate">
                  Employee Task Review &bull; {reviewEmployee.fullName} ({reviewEmployee.employeeId})
                </span>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                {/* 3D Flip Toggle Button */}
                <button
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
                  title="Click to flip between Employee Profile and Day-Wise Tasks"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Flip to {isFlipped ? 'Profile Overview' : 'Day-Wise Tasks'}</span>
                </button>

                <button
                  onClick={() => setReviewEmployee(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  title="Close Review"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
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
                  className="w-full h-full bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 sm:p-6 flex flex-col justify-between space-y-5 sm:space-y-6"
                >
                  {/* Front Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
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

                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Active Staff
                    </span>
                  </div>

                  {/* Completion Circle / Meter */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
                      <p className="text-xs font-bold text-slate-500">Total Assigned</p>
                      <p className="text-2xl font-black text-slate-900 mt-1 font-mono">
                        {reviewedEmployeeTasks.length}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Internal tasks</p>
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

                  {/* Performance Rate Banner */}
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

                  {/* Big Call to Action Button to FLIP */}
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

                      {/* Filter Tabs */}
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
                          {/* Day Header Badge */}
                          <div className="flex items-center space-x-2 sticky top-0 bg-white py-1 z-10">
                            <Calendar className="w-3.5 h-3.5 text-blue-600" />
                            <span className="font-bold font-mono text-xs text-slate-800">
                              {group.date === 'Current Sprint' ? group.date : formatDisplayDate(group.date, dateFmt)}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400">
                              ({group.items.length} task{group.items.length > 1 ? 's' : ''})
                            </span>
                            <div className="flex-1 border-t border-slate-200" />
                          </div>

                          {/* Tasks on this Day */}
                          <div className="space-y-2 pl-3 border-l-2 border-blue-200 ml-1.5">
                            {group.items.map((task) => {
                              const isDone = task.status === 'COMPLETED';
                              const prioObj = PRIORITIES.find((p) => p.value === task.priority) || {
                                label: task.priority,
                                color: 'bg-slate-100 text-slate-700 border-slate-200',
                              };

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
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded">
                                          {task.taskCode}
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${prioObj.color}`}
                                        >
                                          {prioObj.label}
                                        </span>
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold">
                                          <UserCheck className="w-3 h-3 text-blue-600" />
                                          <span>Assigned by: {task.assignedBy || 'Nandha Super Admin'}</span>
                                        </span>
                                      </div>
                                      <h4 className="font-bold text-slate-900 text-xs">
                                        {task.title}
                                      </h4>
                                      <p className="text-[11px] text-slate-500">{task.description}</p>
                                    </div>

                                    {/* Task Status Pill */}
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
                                        {(canDeleteTasks || task.assignedBy === callerName) && (
                                          <button
                                            onClick={() => handleDeleteTask(task)}
                                            title="Delete task"
                                            className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer p-0.5 rounded"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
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

      {/* CREATE NEW TASK MODAL */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Assign New Task to Employee"
      >
        <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Select Employee *</label>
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
              placeholder="e.g. Build Payment Gateway Integration"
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
                <option value="PENDING">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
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
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
            >
              Assign Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
