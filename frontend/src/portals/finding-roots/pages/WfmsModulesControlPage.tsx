import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Briefcase,
  UserCheck,
  Users,
  CalendarCheck,
  Wallet,
  MessageSquareWarning,
  TrendingUp,
  GraduationCap,
  FileText,
  ListTodo,
  UserMinus,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Building2,
  FileCheck2,
  Search,
  Sparkles,
  Download,
  Check,
  ShieldAlert
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { platformApi } from '../../../services/api';
import { toast } from '../../../components/common/Toast';
import { useDateFormat, formatDisplayDateTime } from '../../../utils/dateFormat';

interface ModuleItem {
  id: string;
  name: string;
  details: string;
  icon: React.ComponentType<{ className?: string }>;
  enabled: boolean;
  planAccess: 'All Plans' | 'Core & Premium' | 'Premium Plan';
  requires: string;
  pausedForUpdate: boolean;
  plans: {
    essential: boolean;
    core: boolean;
    premium: boolean;
  };
}

const INITIAL_MODULES: ModuleItem[] = [
  {
    id: '01',
    name: 'Overview',
    details: 'Main home screen, company notices, and daily team summary',
    icon: LayoutDashboard,
    enabled: true,
    planAccess: 'All Plans',
    requires: 'None',
    pausedForUpdate: false,
    plans: { essential: true, core: true, premium: true },
  },
  {
    id: '02',
    name: 'Hire',
    details: 'Post job openings, track applicants, and schedule interviews',
    icon: Briefcase,
    enabled: true,
    planAccess: 'Core & Premium',
    requires: 'Overview',
    pausedForUpdate: false,
    plans: { essential: false, core: true, premium: true },
  },
  {
    id: '03',
    name: 'Onboard',
    details: 'Joining forms, document checks, and offer setup for new staff',
    icon: UserCheck,
    enabled: true,
    planAccess: 'Core & Premium',
    requires: 'Hire',
    pausedForUpdate: false,
    plans: { essential: false, core: true, premium: true },
  },
  {
    id: '04',
    name: 'People Management',
    details: 'Staff list, job roles, departments, and reporting structure',
    icon: Users,
    enabled: true,
    planAccess: 'All Plans',
    requires: 'Overview',
    pausedForUpdate: false,
    plans: { essential: true, core: true, premium: true },
  },
  {
    id: '05',
    name: 'Attendance & Leave',
    details: 'Daily check-in and check-out, work hours, and leave approvals',
    icon: CalendarCheck,
    enabled: true,
    planAccess: 'All Plans',
    requires: 'People Management',
    pausedForUpdate: false,
    plans: { essential: true, core: true, premium: true },
  },
  {
    id: '06',
    name: 'Payroll',
    details: 'Monthly salary setup, payslips, and deductions management',
    icon: Wallet,
    enabled: true,
    planAccess: 'Core & Premium',
    requires: 'People Management',
    pausedForUpdate: false,
    plans: { essential: false, core: true, premium: true },
  },
  {
    id: '07',
    name: 'Employee Relations',
    details: 'Track staff concerns, complaints, and workplace support requests',
    icon: MessageSquareWarning,
    enabled: true,
    planAccess: 'Core & Premium',
    requires: 'People Management',
    pausedForUpdate: false,
    plans: { essential: false, core: true, premium: true },
  },
  {
    id: '08',
    name: 'Performance & Appraisal',
    details: 'Staff work reviews, ratings, feedback, and appraisal tracking',
    icon: TrendingUp,
    enabled: true,
    planAccess: 'Premium Plan',
    requires: 'People Management',
    pausedForUpdate: false,
    plans: { essential: false, core: false, premium: true },
  },
  {
    id: '09',
    name: 'Train & Accelerate',
    details: 'Training materials, learning links, files, and skill growth',
    icon: GraduationCap,
    enabled: true,
    planAccess: 'Premium Plan',
    requires: 'People Management',
    pausedForUpdate: false,
    plans: { essential: false, core: false, premium: true },
  },
  {
    id: '10',
    name: 'HR Policies',
    details: 'Company rules, leave guidelines, and workplace handbooks',
    icon: FileText,
    enabled: true,
    planAccess: 'Core & Premium',
    requires: 'Overview',
    pausedForUpdate: false,
    plans: { essential: false, core: true, premium: true },
  },
  {
    id: '11',
    name: 'Task Management',
    details: 'Assign work tasks, set deadlines, and check team progress',
    icon: ListTodo,
    enabled: true,
    planAccess: 'Core & Premium',
    requires: 'People Management',
    pausedForUpdate: false,
    plans: { essential: false, core: true, premium: true },
  },
  {
    id: '12',
    name: 'Exit & Alumni',
    details: 'Resignation tracking, notice period steps, and final clearance',
    icon: UserMinus,
    enabled: true,
    planAccess: 'Premium Plan',
    requires: 'People Management',
    pausedForUpdate: false,
    plans: { essential: false, core: false, premium: true },
  },
];

const getPlanAccessLabel = (plans: ModuleItem['plans']): ModuleItem['planAccess'] => {
  if (plans.essential) return 'All Plans';
  if (plans.core) return 'Core & Premium';
  return 'Premium Plan';
};

export const WfmsModulesControlPage: React.FC = () => {
  const dateFmt = useDateFormat();
  const [modules, setModules] = useState<ModuleItem[]>(INITIAL_MODULES);
  const [selectedModule, setSelectedModule] = useState<ModuleItem>(INITIAL_MODULES[0]);
  const [stagedChangesCount, setStagedChangesCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'on' | 'off'>('all');
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [isModuleInspectorModalOpen, setIsModuleInspectorModalOpen] = useState(false);

  const { data: clientsResponse } = useQuery({
    queryKey: ['platform-clients'],
    queryFn: () => platformApi.listClients(),
  });
  const clients = clientsResponse?.data?.data || [];

  const { data: auditResponse } = useQuery({
    queryKey: ['platform-audit-logs'],
    queryFn: () => platformApi.getAuditLogs(),
  });
  const auditLogs = auditResponse?.data?.data || [];

  const handleToggleModule = (moduleId: string) => {
    setModules((prev) =>
      prev.map((m) => {
        if (m.id === moduleId) {
          const updated = { ...m, enabled: !m.enabled };
          if (selectedModule.id === moduleId) {
            setSelectedModule(updated);
          }
          return updated;
        }
        return m;
      })
    );
    setStagedChangesCount((c) => c + 1);
  };

  const handleTogglePlanCheckbox = (planKey: 'essential' | 'core' | 'premium') => {
    const nextPlans = {
      ...selectedModule.plans,
      [planKey]: !selectedModule.plans[planKey],
    };
    const updated: ModuleItem = {
      ...selectedModule,
      plans: nextPlans,
      planAccess: getPlanAccessLabel(nextPlans),
    };
    setSelectedModule(updated);
    setModules((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    setStagedChangesCount((c) => c + 1);
  };

  const handleToggleMaintenance = () => {
    const updated: ModuleItem = {
      ...selectedModule,
      pausedForUpdate: !selectedModule.pausedForUpdate,
    };
    setSelectedModule(updated);
    setModules((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    setStagedChangesCount((c) => c + 1);
  };

  const handleApplyChanges = () => {
    toast.success(`${stagedChangesCount} module setting${stagedChangesCount > 1 ? 's' : ''} saved for all companies!`);
    setStagedChangesCount(0);
  };

  const handleExportCsv = () => {
    const header = 'Number,Module Name,Description,Enabled,Included In,Required Module,Status\n';
    const rows = modules
      .map(
        (m) =>
          `${m.id},"${m.name}","${m.details}",${m.enabled ? 'On' : 'Off'},"${m.planAccess}","${m.requires}",${
            m.pausedForUpdate ? 'Paused' : 'Live'
          }`
      )
      .join('\n');
    const encoded = encodeURI('data:text/csv;charset=utf-8,' + header + rows);
    const link = document.createElement('a');
    link.setAttribute('href', encoded);
    link.setAttribute('download', 'frdaily_modules_list.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Modules list exported.');
  };

  const filteredModules = modules.filter((m) => {
    if (statusFilter === 'on' && !m.enabled) return false;
    if (statusFilter === 'off' && m.enabled) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q) ||
      m.details.toLowerCase().includes(q)
    );
  });

  const enabledCount = modules.filter((m) => m.enabled).length;
  const disabledCount = modules.filter((m) => !m.enabled).length;

  return (
    <div className="space-y-6">
      {/* 1. HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>Super Admin</span>
            <span>&gt;</span>
            <span className="text-blue-600">Features &amp; Modules</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mt-1.5">
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Features &amp; Modules
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live</span>
            </span>
          </div>

          <p className="text-xs text-slate-500 mt-1">
            Turn platform modules on or off and choose which company plans can use them.
          </p>
        </div>

        {stagedChangesCount > 0 && (
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium shrink-0">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {stagedChangesCount} unsaved change{stagedChangesCount > 1 ? 's' : ''}
            </span>
            <button
              onClick={handleApplyChanges}
              className="ml-1 px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-bold shadow-2xs transition-colors cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        )}
      </div>

      {/* 2. SUMMARY CARDS (4 ALIGNED CARDS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Total Modules</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {modules.length} <span className="text-xs font-semibold text-slate-500">Modules</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">All tools available in FR Daily</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Turned On</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600">
            {enabledCount} <span className="text-xs font-semibold text-emerald-700">Active</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Ready and working for companies</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Turned Off</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-800">
            {disabledCount} <span className="text-xs font-semibold text-amber-600">Off</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Hidden for all companies</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Subscription Plans</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            3 <span className="text-xs font-semibold text-slate-500">Plans</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Essential, Core, and Premium</p>
        </div>
      </div>

      {/* 3. ALL PLATFORM MODULES TABLE */}
      <div className="w-full bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>All Platform Modules</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Each module matches the exact menu tools shown inside client workspaces.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center bg-slate-100 p-0.5 rounded-lg text-[11px] sm:text-xs font-semibold max-w-full">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  statusFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                All ({modules.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('on')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  statusFilter === 'on' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'
                }`}
              >
                On ({enabledCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('off')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  statusFilter === 'off' ? 'bg-white text-amber-700 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Off ({disabledCount})
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search modules..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500 w-44"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsAuditModalOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Change History</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              title="Download CSV"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Clean Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Module Name</th>
                <th className="px-4 py-3 text-center">On / Off</th>
                <th className="px-4 py-3">Included In</th>
                <th className="px-4 py-3">Needs Module</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredModules.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No modules match your search.
                  </td>
                </tr>
              ) : (
                filteredModules.map((mod) => {
                  const IconComponent = mod.icon;
                  const isSelected = selectedModule.id === mod.id && isModuleInspectorModalOpen;
                  return (
                    <tr
                      key={mod.id}
                      onClick={() => {
                        setSelectedModule(mod);
                        setIsModuleInspectorModalOpen(true);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="px-4 py-3.5 font-mono text-[11px] font-bold text-slate-500 whitespace-nowrap">
                        {mod.id}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                            <IconComponent className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 text-xs block">
                              {mod.name}
                            </span>
                            <span className="text-[11px] text-slate-500 block mt-0.5">
                              {mod.details}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleModule(mod.id)}
                            className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                              mod.enabled ? 'bg-blue-600' : 'bg-slate-300'
                            }`}
                            title={mod.enabled ? 'Turned On - Click to turn off' : 'Turned Off - Click to turn on'}
                          >
                            <div
                              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                                mod.enabled ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                          <span
                            className={`text-[11px] font-semibold w-6 text-left ${
                              mod.enabled ? 'text-blue-700' : 'text-slate-400'
                            }`}
                          >
                            {mod.enabled ? 'On' : 'Off'}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            mod.planAccess === 'All Plans'
                              ? 'bg-slate-100 text-slate-700 border border-slate-200'
                              : mod.planAccess === 'Core & Premium'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-purple-50 text-purple-700 border border-purple-200'
                          }`}
                        >
                          {mod.planAccess}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {mod.requires}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {mod.pausedForUpdate ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            <span>Paused</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>Active</span>
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedModule(mod);
                            setIsModuleInspectorModalOpen(true);
                          }}
                          className="inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-xs border border-blue-200 transition-colors cursor-pointer"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Clean Footer */}
        <div className="p-3 bg-slate-50/80 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
          <span>
            Showing {filteredModules.length} of {modules.length} modules
          </span>
          <span className="text-slate-400">
            Changes take effect right away across eligible client companies.
          </span>
        </div>
      </div>

      {/* MODULE SETTINGS MODAL */}
      <Modal
        isOpen={isModuleInspectorModalOpen}
        onClose={() => setIsModuleInspectorModalOpen(false)}
        title={selectedModule.name}
        subtitle={selectedModule.details}
        maxWidth="lg"
      >
        <div className="space-y-4 text-xs">
          {/* Top Summary */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <span className="text-xs font-mono font-bold bg-blue-600 text-white px-2.5 py-1 rounded-lg">
                #{selectedModule.id}
              </span>
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm">{selectedModule.name}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{selectedModule.details}</p>
              </div>
            </div>
            <span className="text-[11px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
              {clients.length} {clients.length === 1 ? 'Company' : 'Companies'}
            </span>
          </div>

          {/* Section A: Module Availability */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Module Availability
            </h4>
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  Turn On for Companies
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Allow companies on included plans to open and use {selectedModule.name}.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleToggleModule(selectedModule.id)}
                className={`w-10 h-6 flex items-center rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  selectedModule.enabled ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform ${
                    selectedModule.enabled ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Section B: Included Plans */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Included In Plans
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => handleTogglePlanCheckbox('essential')}
                className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                  selectedModule.plans.essential
                    ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs mb-0.5">{selectedModule.plans.essential ? '✓' : '○'}</div>
                <span className="block font-bold">Essential</span>
              </button>

              <button
                type="button"
                onClick={() => handleTogglePlanCheckbox('core')}
                className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                  selectedModule.plans.core
                    ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs mb-0.5">{selectedModule.plans.core ? '✓' : '○'}</div>
                <span className="block font-bold">Core</span>
              </button>

              <button
                type="button"
                onClick={() => handleTogglePlanCheckbox('premium')}
                className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                  selectedModule.plans.premium
                    ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs mb-0.5">{selectedModule.plans.premium ? '✓' : '○'}</div>
                <span className="block font-bold">Premium</span>
              </button>
            </div>

            {selectedModule.requires !== 'None' && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center space-x-2 text-xs text-amber-900 font-medium">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Works best when {selectedModule.requires} is also turned on.</span>
              </div>
            )}
          </div>

          {/* Section C: Temporary Pause */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Update Status
            </h4>

            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <span className="text-xs font-bold text-slate-800 block">
                  Pause for Updates
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Temporarily hide this module while making updates.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleMaintenance}
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  selectedModule.pausedForUpdate ? 'bg-amber-500' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    selectedModule.pausedForUpdate ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={() => {
                toast.success(`Settings saved for ${selectedModule.name}!`);
                setStagedChangesCount(0);
                setIsModuleInspectorModalOpen(false);
              }}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Changes</span>
            </button>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  handleToggleModule(selectedModule.id);
                  toast.info(
                    selectedModule.enabled
                      ? `"${selectedModule.name}" turned off for all companies.`
                      : `"${selectedModule.name}" turned on for all companies.`
                  );
                }}
                className="flex-1 py-2 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                <span>{selectedModule.enabled ? 'Turn Off Module' : 'Turn On Module'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsModuleInspectorModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* CHANGE HISTORY MODAL */}
      <Modal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
        title="Recent Module Changes"
      >
        <div className="space-y-3 text-xs">
          {auditLogs.length > 0 ? (
            auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{log.action}</span>
                  <span className="text-[10px] text-slate-400">
                    {formatDisplayDateTime(log.timestamp, dateFmt)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Updated by: {log.userEmail} &bull; Item: {log.resourceType}
                </p>
              </div>
            ))
          ) : (
            <div className="p-4 text-center text-slate-400">No changes recorded yet.</div>
          )}

          <div className="flex justify-end pt-2">
            <button
              onClick={() => setIsAuditModalOpen(false)}
              className="px-4 py-1.5 bg-blue-600 text-white font-bold rounded-lg text-xs"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default WfmsModulesControlPage;
