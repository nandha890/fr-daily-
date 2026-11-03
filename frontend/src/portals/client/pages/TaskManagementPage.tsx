import React, { useState, useEffect } from 'react';
import {
  Plus,
  Clock,
  User,
  CheckCircle2,
  Filter,
  ArrowRight
} from 'lucide-react';
import { clientApi } from '../../../services/api';
import { FindingRootsLogo } from '../../../components/common/FindingRootsLogo';
import { Modal } from '../../../components/common/Modal';

interface TaskCard {
  id: string;
  title: string;
  description: string;
  assignedTo: string;
  assignedToName: string;
  priority: 'LOW' | 'MED' | 'HIGH' | 'URGENT';
  status: 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE';
  dueDate: string;
  progressPercent: number;
}

export default function TaskManagementPage() {
  const [tasks, setTasks] = useState<TaskCard[]>([
    {
      id: 'TSK-101',
      title: 'Update Employee Benefits Policy Document',
      description: 'Review annual medical insurance tiers and update PDF handbook.',
      assignedTo: 'EMP-003',
      assignedToName: 'Alex Rivera',
      priority: 'HIGH',
      status: 'TODO',
      dueDate: '2026-11-12',
      progressPercent: 0
    },
    {
      id: 'TSK-102',
      title: 'Fix Database Multi-Tenant Indexing',
      description: 'Ensure collection indexes are built properly for new company databases.',
      assignedTo: 'EMP-002',
      assignedToName: 'Tech Lead',
      priority: 'URGENT',
      status: 'IN_PROGRESS',
      dueDate: '2026-11-06',
      progressPercent: 65
    },
    {
      id: 'TSK-103',
      title: 'Verify New Joining KYC Documents',
      description: 'Check government ID cards and college marksheets for 3 incoming hires.',
      assignedTo: 'EMP-001',
      assignedToName: 'HR Specialist',
      priority: 'MED',
      status: 'REVIEW',
      dueDate: '2026-11-08',
      progressPercent: 90
    },
    {
      id: 'TSK-104',
      title: 'Conduct Monthly Payroll Run & Payslip Generation',
      description: 'Calculate salary deductions and generate monthly tax slips.',
      assignedTo: 'EMP-001',
      assignedToName: 'Operations Admin',
      priority: 'HIGH',
      status: 'DONE',
      dueDate: '2026-10-31',
      progressPercent: 100
    }
  ]);

  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [filterPriority, setFilterPriority] = useState('ALL');

  // New task form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedToName, setAssignedToName] = useState('Alex Rivera');
  const [priority, setPriority] = useState<'LOW' | 'MED' | 'HIGH' | 'URGENT'>('MED');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    clientApi.getAllTasks()
      .then((res) => {
        if (res.data.data && res.data.data.length > 0) {
          setTasks(res.data.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !dueDate) {
      alert('Please fill out the task title and due date.');
      return;
    }

    try {
      await clientApi.createTask({
        title,
        description,
        assignedTo: 'EMP-003',
        assignedToName,
        priority,
        dueDate
      });
    } catch {
      // Demo fallback
    }

    const newTask: TaskCard = {
      id: `TSK-${Date.now().toString().slice(-4)}`,
      title,
      description,
      assignedTo: 'EMP-003',
      assignedToName,
      priority,
      status: 'TODO',
      dueDate,
      progressPercent: 0
    };

    setTasks([newTask, ...tasks]);
    setIsNewTaskModalOpen(false);
    setTitle('');
    setDescription('');
    setDueDate('');
    alert('Task created and added to the board!');
  };

  const handleMoveStatus = async (taskId: string, newStatus: 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE') => {
    try {
      await clientApi.updateTaskStatus(taskId, newStatus, newStatus === 'DONE' ? 100 : 50);
    } catch {
      // Demo fallback
    }

    setTasks(tasks.map(t => {
      if (t.id === taskId) {
        return {
          ...t,
          status: newStatus,
          progressPercent: newStatus === 'DONE' ? 100 : newStatus === 'IN_PROGRESS' ? 50 : newStatus === 'REVIEW' ? 85 : 0
        };
      }
      return t;
    }));
  };

  const getPriorityBadge = (p: TaskCard['priority']) => {
    switch (p) {
      case 'URGENT':
        return <span className="bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded">Urgent</span>;
      case 'HIGH':
        return <span className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded">High</span>;
      case 'MED':
        return <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold px-2 py-0.5 rounded">Medium</span>;
      default:
        return <span className="bg-slate-100 text-slate-600 text-[10px] font-medium px-2 py-0.5 rounded">Low</span>;
    }
  };

  const columns: Array<{ status: TaskCard['status']; label: string; count: number; color: string }> = [
    { status: 'TODO', label: 'To Do', count: tasks.filter(t => t.status === 'TODO').length, color: 'border-slate-300' },
    { status: 'IN_PROGRESS', label: 'In Progress', count: tasks.filter(t => t.status === 'IN_PROGRESS').length, color: 'border-blue-400' },
    { status: 'REVIEW', label: 'Under Review', count: tasks.filter(t => t.status === 'REVIEW').length, color: 'border-amber-400' },
    { status: 'DONE', label: 'Completed', count: tasks.filter(t => t.status === 'DONE').length, color: 'border-emerald-500' }
  ];

  const filteredTasks = tasks.filter(t => {
    if (filterPriority !== 'ALL' && t.priority !== filterPriority) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <FindingRootsLogo size="sm" />
            <span className="text-slate-300">|</span>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Team Priorities</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Task Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Organize team assignments, manage project deliverables, and track progress on the board.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-600">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Priority:</span>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="font-bold text-slate-800 bg-transparent focus:outline-none"
            >
              <option value="ALL">All Tasks</option>
              <option value="URGENT">Urgent Only</option>
              <option value="HIGH">High Priority</option>
              <option value="MED">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          <button
            onClick={() => setIsNewTaskModalOpen(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Task</span>
          </button>
        </div>
      </div>

      {/* 4-COLUMN KANBAN BOARD */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {columns.map((col) => {
          const colTasks = filteredTasks.filter(t => t.status === col.status);
          return (
            <div key={col.status} className="bg-slate-50/70 rounded-xl border border-slate-200/90 p-3 space-y-3">
              {/* Column Header */}
              <div className={`flex items-center justify-between pb-2 border-b-2 ${col.color}`}>
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-slate-800 text-xs">{col.label}</h3>
                  <span className="w-5 h-5 rounded-full bg-white border border-slate-200 text-slate-600 text-[11px] font-bold flex items-center justify-center font-mono">
                    {col.count}
                  </span>
                </div>
              </div>

              {/* Tasks List */}
              <div className="space-y-3 min-h-[350px]">
                {colTasks.length === 0 ? (
                  <div className="p-4 text-center border-2 border-dashed border-slate-200 rounded-lg text-slate-400 text-xs">
                    No tasks here
                  </div>
                ) : (
                  colTasks.map((task) => (
                    <div
                      key={task.id}
                      className="bg-white rounded-xl border border-slate-200 shadow-xs p-3.5 space-y-2 hover:shadow-sm transition-shadow"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-slate-400">{task.id}</span>
                        {getPriorityBadge(task.priority)}
                      </div>

                      <h4 className="text-xs font-bold text-slate-900 leading-snug">
                        {task.title}
                      </h4>

                      <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                        {task.description}
                      </p>

                      {/* Progress Bar */}
                      <div className="pt-1">
                        <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                          <span>Progress</span>
                          <span className="font-mono font-bold">{task.progressPercent}%</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              task.status === 'DONE' ? 'bg-emerald-500' : 'bg-blue-600'
                            }`}
                            style={{ width: `${task.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                        <div className="flex items-center space-x-1">
                          <User className="w-3 h-3 text-slate-400" />
                          <span className="font-medium text-slate-700 truncate max-w-[100px]">
                            {task.assignedToName}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1 font-mono">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{task.dueDate}</span>
                        </div>
                      </div>

                      {/* Quick Move Action Buttons */}
                      <div className="pt-2 flex items-center justify-end space-x-1">
                        {task.status === 'TODO' && (
                          <button
                            onClick={() => handleMoveStatus(task.id, 'IN_PROGRESS')}
                            className="flex items-center space-x-1 text-[10px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 px-2 py-1 rounded"
                          >
                            <span>Start</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                        {task.status === 'IN_PROGRESS' && (
                          <button
                            onClick={() => handleMoveStatus(task.id, 'REVIEW')}
                            className="flex items-center space-x-1 text-[10px] font-bold text-amber-600 hover:text-amber-800 bg-amber-50 px-2 py-1 rounded"
                          >
                            <span>Review</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                        {task.status === 'REVIEW' && (
                          <button
                            onClick={() => handleMoveStatus(task.id, 'DONE')}
                            className="flex items-center space-x-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-800 bg-emerald-50 px-2 py-1 rounded"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Done</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE NEW TASK MODAL */}
      <Modal
        isOpen={isNewTaskModalOpen}
        onClose={() => setIsNewTaskModalOpen(false)}
        title="Create New Team Task"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Task Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Update employee handbook policy"
              className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain the steps required to complete this task..."
              className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Assign To</label>
              <select
                value={assignedToName}
                onChange={(e) => setAssignedToName(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white text-slate-800"
              >
                <option value="Alex Rivera">Alex Rivera (Staff Scientist)</option>
                <option value="Sarah Connor">Sarah Connor (HR Lead)</option>
                <option value="David Kim">David Kim (Software Engineer)</option>
                <option value="Elena Rostova">Elena Rostova (Tech Support)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Priority Level</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white text-slate-800"
              >
                <option value="LOW">Low</option>
                <option value="MED">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Due Date</label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
            />
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsNewTaskModalOpen(false)}
              className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-lg text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-xs"
            >
              Add Task to Board
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
