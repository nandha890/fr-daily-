import React, { useState, useEffect } from 'react';
import { clientApi, OnboardingChecklist } from '../../../services/api';
import { Badge } from '../../../components/common/Badge';
import { Modal } from '../../../components/common/Modal';
import {
  UserCheck,
  CheckCircle2,
  Circle,
  Package,
  Laptop,
  CreditCard,
  GraduationCap,
  Building,
  PhoneCall,
  PlusCircle,
  RefreshCw,
  Sparkles
} from 'lucide-react';

export default function OnboardingPage() {
  const [checklists, setChecklists] = useState<OnboardingChecklist[]>([]);
  const [loading, setLoading] = useState(true);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchChecklists = async () => {
    try {
      setLoading(true);
      const res = await clientApi.getOnboardingChecklists();
      if (res.data.data) {
        setChecklists(res.data.data);
      }
    } catch (err: any) {
      console.error('Failed to load checklists:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChecklists();
  }, []);

  const handleCreateChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);
      await clientApi.createOnboardingChecklist(employeeId, employeeName);
      setIsNewModalOpen(false);
      setEmployeeId('');
      setEmployeeName('');
      await fetchChecklists();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to initiate onboarding checklist.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleTask = async (empId: string, taskKey: string, currentVal: boolean) => {
    try {
      // Optimistic update
      setChecklists((prev) =>
        prev.map((c) => {
          if (c.employeeId === empId) {
            return {
              ...c,
              [taskKey]: !currentVal,
            };
          }
          return c;
        })
      );

      const res = await clientApi.updateOnboardingTask(empId, taskKey, !currentVal);
      if (res.data.data) {
        setChecklists((prev) =>
          prev.map((c) => (c.employeeId === empId ? res.data.data : c))
        );
      }
    } catch (err: any) {
      alert('Failed to update task: ' + (err.response?.data?.message || err.message));
      fetchChecklists();
    }
  };

  const taskDefs = [
    { key: 'welcomeKitIssued', label: 'Welcome Kit Issued', icon: Package },
    { key: 'systemAssetIssued', label: 'Workstation / Laptop Issued', icon: Laptop },
    { key: 'idCardIssued', label: 'ID Badge & Access Pass', icon: CreditCard },
    { key: 'mandatoryTrainingCompleted', label: 'Compliance & IT Security Training', icon: GraduationCap },
    { key: 'bankDetailsSubmitted', label: 'Bank & Payroll Details', icon: Building },
    { key: 'emergencyContactSubmitted', label: 'Emergency Contact Info', icon: PhoneCall },
  ];

  const completedCount = checklists.filter((c) => c.overallStatus === 'COMPLETED').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Employee Onboarding & Welcome Kit
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Track asset provisioning, orientation checklists, and welcome kits for new joiners.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => fetchChecklists()}
            className="p-2 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsNewModalOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Initiate Onboarding</span>
          </button>
        </div>
      </div>

      {/* Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Active Onboarding</p>
            <p className="text-xl font-bold text-blue-600 mt-1">
              {checklists.filter((c) => c.overallStatus !== 'COMPLETED').length}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Fully Onboarded</p>
            <p className="text-xl font-bold text-emerald-600 mt-1">{completedCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Average Readiness</p>
            <p className="text-xl font-bold text-slate-800 mt-1">
              {checklists.length > 0
                ? Math.round(
                    checklists.reduce((acc, c) => acc + c.progressPercent, 0) / checklists.length
                  )
                : 0}
              %
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-50 text-slate-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Checklist Cards List */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white p-12 text-center text-slate-400 rounded-xl border border-slate-200/80">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-600" />
            <p className="text-xs">Loading onboarding trackers...</p>
          </div>
        ) : checklists.length === 0 ? (
          <div className="bg-white p-12 text-center text-slate-400 rounded-xl border border-slate-200/80">
            <UserCheck className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">No Active Onboarding Checklists</p>
            <p className="text-xs text-slate-400 mt-1">
              Click &quot;Initiate Onboarding&quot; to begin tracking an employee&apos;s setup journey.
            </p>
          </div>
        ) : (
          checklists.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 transition-all hover:shadow-md"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-sm shadow-xs">
                    {item.employeeName?.charAt(0) || 'E'}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {item.employeeName || 'New Employee'}
                    </h4>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">
                      Employee ID: {item.employeeId}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="text-xs font-semibold text-slate-700">
                      {item.progressPercent}% Completed
                    </p>
                    <div className="w-32 h-2 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-blue-500 transition-all duration-300"
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                  </div>
                  <Badge
                    variant={
                      item.overallStatus === 'COMPLETED'
                        ? 'emerald'
                        : item.overallStatus === 'IN_PROGRESS'
                        ? 'blue'
                        : 'slate'
                    }
                  >
                    {item.overallStatus}
                  </Badge>
                </div>
              </div>

              {/* Milestones grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-4">
                {taskDefs.map((task) => {
                  const isDone = Boolean((item as any)[task.key]);
                  const Icon = task.icon;

                  return (
                    <button
                      key={task.key}
                      onClick={() => handleToggleTask(item.employeeId, task.key, isDone)}
                      className={`flex items-center justify-between p-3 rounded-lg border text-left transition-all ${
                        isDone
                          ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                          : 'bg-slate-50/50 border-slate-200 text-slate-600 hover:bg-slate-100/80'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <Icon
                          className={`w-4 h-4 ${isDone ? 'text-emerald-600' : 'text-slate-400'}`}
                        />
                        <span className="text-xs font-medium">{task.label}</span>
                      </div>
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* New Checklist Modal */}
      <Modal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        title="Initiate Employee Onboarding"
      >
        <form onSubmit={handleCreateChecklist} className="space-y-4">
          {error && (
            <div className="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Employee ID *</label>
            <input
              type="text"
              required
              placeholder="e.g. EMP-002"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Employee Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Rahul Sharma"
              value={employeeName}
              onChange={(e) => setEmployeeName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsNewModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50"
            >
              {submitting ? 'Creating Checklist...' : 'Start Onboarding'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
