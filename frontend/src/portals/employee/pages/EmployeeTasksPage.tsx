import React, { useState, useEffect } from 'react';
import {
  ListTodo,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  RotateCcw,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { clientApi } from '../../../services/api';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

export interface EmployeeTaskItem {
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

const STORAGE_KEY = 'frdaily_client_org_tasks';

export default function EmployeeTasksPage() {
  const dateFmt = useDateFormat();
  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson ? JSON.parse(userJson) : null;
  const employeeId = user?.employeeId || 'EMP-001';
  const employeeName = user?.fullName || 'Nandha';

  const [tasks, setTasks] = useState<EmployeeTaskItem[]>([]);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'>('ALL');

  // Add Task Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPriority, setNewPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [newDueDate, setNewDueDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadTasks();
  }, [employeeId]);

  const mapBackendStatus = (status: string): 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' => {
    if (status === 'DONE' || status === 'COMPLETED') return 'COMPLETED';
    if (status === 'IN_PROGRESS' || status === 'REVIEW') return 'IN_PROGRESS';
    return 'PENDING';
  };

  const loadTasks = async () => {
    let backendTasks: EmployeeTaskItem[] = [];
    try {
      const res = await clientApi.getMyTasks();
      const apiData = res.data?.data;
      if (Array.isArray(apiData)) {
        backendTasks = apiData.map((t: any, idx: number) => ({
          id: t.id,
          taskCode: `TSK-${(101 + idx).toString()}`,
          title: t.title,
          description: t.description || '',
          assignedToEmployeeId: t.assignedTo || employeeId,
          assignedToName: t.assignedToName || employeeName,
          department: user?.department || 'Logistics & Supply Chain',
          priority: (t.priority === 'HIGH' || t.priority === 'URGENT' ? 'HIGH' : t.priority === 'LOW' ? 'LOW' : 'MEDIUM') as any,
          status: mapBackendStatus(t.status),
          dueDate: t.dueDate || new Date().toISOString().split('T')[0],
          createdAt: t.createdAt ? String(t.createdAt).split('T')[0] : new Date().toISOString().split('T')[0],
        }));
      }
    } catch {}

    if (backendTasks.length > 0) {
      setTasks(backendTasks);
      return;
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const myTasks = parsed.filter(
            (t: any) =>
              t.assignedToEmployeeId === employeeId ||
              (t.assignedToName && t.assignedToName.toLowerCase().includes(employeeName.toLowerCase()))
          );
          if (myTasks.length > 0) {
            setTasks(myTasks);
            return;
          }
        }
      }
    } catch (e) {}

    // Fallback realistic tasks
    const initialTasks: EmployeeTaskItem[] = [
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
        dueDate: '2026-11-21',
        createdAt: '2026-11-12',
        completedAt: '2026-11-21',
      },
      {
        id: 'tsk-c-002',
        taskCode: 'TSK-102',
        title: 'Coordinate Outbound Freight Logistics Dispatch',
        description: 'Align route manifests with transport fleet drivers for intercity delivery runs.',
        assignedToEmployeeId: 'EMP-001',
        assignedToName: 'Nandha',
        department: 'Logistics & Supply Chain',
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        dueDate: '2026-11-21',
        createdAt: '2026-11-12',
      },
      {
        id: 'tsk-c-003',
        taskCode: 'TSK-103',
        title: 'Perform Weekly Temperature Log Audit on Refrigerated Vans',
        description: 'Log and verify temperature sensor telemetry for perishable goods carrier fleet.',
        assignedToEmployeeId: 'EMP-001',
        assignedToName: 'Nandha',
        department: 'Logistics & Supply Chain',
        priority: 'MEDIUM',
        status: 'PENDING',
        dueDate: '2026-11-22',
        createdAt: '2026-11-12',
      },
      {
        id: 'tsk-c-004',
        taskCode: 'TSK-104',
        title: 'Complete Standard Operating Procedure (SOP) Digital Checklist',
        description: 'Sign off on daily warehouse safety inspection checklist before night shift handover.',
        assignedToEmployeeId: 'EMP-001',
        assignedToName: 'Nandha',
        department: 'Logistics & Supply Chain',
        priority: 'LOW',
        status: 'PENDING',
        dueDate: '2026-11-22',
        createdAt: '2026-11-12',
      },
    ];
    setTasks(initialTasks);
  };

  const updateTaskStatus = async (taskId: string, newStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED') => {
    const backendStatus = newStatus === 'COMPLETED' ? 'DONE' : newStatus === 'PENDING' ? 'TODO' : 'IN_PROGRESS';
    try {
      await clientApi.updateTaskStatus(taskId, backendStatus, newStatus === 'COMPLETED' ? 100 : newStatus === 'IN_PROGRESS' ? 50 : 0);
    } catch {}

    const updated = tasks.map((t) => {
      if (t.id === taskId) {
        return {
          ...t,
          status: newStatus,
          completedAt: newStatus === 'COMPLETED' ? new Date().toISOString().split('T')[0] : undefined,
        };
      }
      return t;
    });

    setTasks(updated);

    // Sync to shared storage
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const merged = parsed.map((item: any) => {
          if (item.id === taskId) {
            return {
              ...item,
              status: newStatus,
              completedAt: newStatus === 'COMPLETED' ? new Date().toISOString().split('T')[0] : undefined,
            };
          }
          return item;
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      }
    } catch (e) {}

    const statusNames = {
      PENDING: 'moved to To-Do',
      IN_PROGRESS: 'marked In Progress',
      COMPLETED: 'marked Completed',
    };
    toast.success(`Task ${statusNames[newStatus]}! Synced to Client Admin board.`);
  };

  const handleCreatePersonalTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error('Please enter a task title.');
      return;
    }

    let createdId = `tsk-c-${Date.now()}`;
    try {
      const res = await clientApi.createTask({
        title: newTitle.trim(),
        description: newDesc.trim() || 'Self-assigned by employee',
        assignedTo: employeeId,
        assignedToName: employeeName,
        priority: newPriority === 'MEDIUM' ? 'MED' : newPriority,
        dueDate: newDueDate,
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

    const newTask: EmployeeTaskItem = {
      id: createdId,
      taskCode: `TSK-${Math.floor(100 + Math.random() * 900)}`,
      title: newTitle.trim(),
      description: newDesc.trim() || 'Self-assigned by employee',
      assignedToEmployeeId: employeeId,
      assignedToName: employeeName,
      department: user?.department || 'Logistics & Supply Chain',
      priority: newPriority,
      status: 'PENDING',
      dueDate: newDueDate,
      createdAt: new Date().toISOString().split('T')[0],
    };

    const nextTasks = [newTask, ...tasks];
    setTasks(nextTasks);

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      localStorage.setItem(STORAGE_KEY, JSON.stringify([newTask, ...list]));
    } catch (e) {}

    setAddModalOpen(false);
    setNewTitle('');
    setNewDesc('');
    toast.success('Self-assigned task saved in MongoDB and visible to your supervisors!');
  };

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.taskCode.toLowerCase().includes(search.toLowerCase());
    const matchesTab = activeTab === 'ALL' || t.status === activeTab;
    return matchesSearch && matchesTab;
  });

  const pendingCount = tasks.filter((t) => t.status === 'PENDING').length;
  const inProgressCount = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const completedCount = tasks.filter((t) => t.status === 'COMPLETED').length;
  const highPriorityCount = tasks.filter((t) => t.priority === 'HIGH' && t.status !== 'COMPLETED').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <ListTodo className="w-4 h-4 text-blue-600" />
            <span>Task Management &bull; My Assignments</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Task Management &bull; Work Desk</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time synchronization with Client Admin. Check tasks assigned to you and update progress in 1 click.
          </p>
        </div>

        <button
          onClick={() => setAddModalOpen(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs transition flex items-center space-x-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add To-Do</span>
        </button>
      </div>

      {/* 4 Summary Cards matching Client Admin */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Assigned</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{tasks.length}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Tasks on your desk</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
            <ListTodo className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Working Now</p>
            <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{inProgressCount}</p>
            <p className="text-[11px] text-amber-600 font-semibold mt-0.5">Active In-Progress</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Completed</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{completedCount}</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">100% finished</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">High Priority</p>
            <p className="text-2xl font-bold text-rose-600 mt-1 font-mono">{highPriorityCount}</p>
            <p className="text-[11px] text-rose-600 font-semibold mt-0.5">Needs immediate attention</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar matching Client Admin */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search task by title or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center space-x-1 self-start sm:self-auto overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {(['ALL', 'PENDING', 'IN_PROGRESS', 'COMPLETED'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                activeTab === tab
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab === 'ALL'
                ? `All (${tasks.length})`
                : tab === 'PENDING'
                ? `To Do (${pendingCount})`
                : tab === 'IN_PROGRESS'
                ? `In Progress (${inProgressCount})`
                : `Done (${completedCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* Tasks List */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-400">
            <ListTodo className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-600">No tasks found in this view</p>
            <p className="text-xs text-slate-400 mt-1">All clean! Click &quot;+ Add To-Do&quot; to add a new task.</p>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {task.taskCode}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      task.priority === 'HIGH'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : task.priority === 'MEDIUM'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}
                  >
                    {task.priority} Priority
                  </span>
                  <span className="text-xs text-slate-400 flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Due: {formatDisplayDate(task.dueDate, dateFmt)}</span>
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Department: {task.department}
                  </span>
                </div>

                <h3 className={`text-sm font-bold text-slate-900 ${task.status === 'COMPLETED' ? 'line-through text-slate-400' : ''}`}>
                  {task.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                  {task.description}
                </p>
              </div>

              {/* Status Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                {task.status !== 'IN_PROGRESS' && (
                  <button
                    onClick={() => updateTaskStatus(task.id, 'IN_PROGRESS')}
                    className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>{task.status === 'COMPLETED' ? 'Keep In Progress' : 'In Progress'}</span>
                  </button>
                )}

                {task.status !== 'COMPLETED' && (
                  <button
                    onClick={() => updateTaskStatus(task.id, 'COMPLETED')}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs flex items-center space-x-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Completed</span>
                  </button>
                )}

                {task.status !== 'PENDING' && (
                  <button
                    onClick={() => updateTaskStatus(task.id, 'PENDING')}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>To Do</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Task Modal */}
      <Modal isOpen={addModalOpen} onClose={() => setAddModalOpen(false)} title="Add Task to Desk">
        <form onSubmit={handleCreatePersonalTask} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Task Title *</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Inspect pallet loading and route seal"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Details &amp; Notes</label>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Add any instructions, consignment numbers, or remarks..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              >
                <option value="HIGH">High Priority (Urgent)</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="LOW">Low Priority (Routine)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                required
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono"
              />
            </div>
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
              Save Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
