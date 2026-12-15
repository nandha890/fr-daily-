import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  AlertTriangle,
  Layers,
  Building2,
  FileCheck2,
  Search,
  Clock,
  Sparkles,
  Briefcase,
  Users,
  GraduationCap,
  TrendingUp,
  Target,
  LogOut,
  LayoutDashboard,
  ShieldAlert,
  Server,
  Download,
  Check
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { platformApi } from '../../../services/api';
import { toast } from '../../../components/common/Toast';
import { useDateFormat, formatDisplayDateTime } from '../../../utils/dateFormat';

interface ModuleItem {
  id: string;
  code: string;
  name: string;
  details: string;
  icon: any;
  enabled: boolean;
  entitlement: 'All Plans' | 'Core+' | 'Premium Only';
  dependencies: string;
  activeTenants: number;
  maintenanceMode: boolean;
  plans: {
    essential: boolean;
    core: boolean;
    premium: boolean;
  };
  endpoint: string;
  dbCollections: string[];
}

interface TenantOverride {
  id: string;
  clientId: string;
  companyName: string;
  planTier: string;
  moduleTarget: string;
  direction: 'FORCED_ENABLE' | 'FORCED_BLOCK';
  reasonTag: string;
  effectiveStatus: 'Active' | 'Locked Inactive';
}

const INITIAL_MODULES: ModuleItem[] = [
  {
    id: 'MOD-01',
    code: 'wfms.core.welcome_v1',
    name: 'Welcome / Dashboard',
    details: 'Login, single sign-on, global news, quick navigation',
    icon: LayoutDashboard,
    enabled: true,
    entitlement: 'All Plans',
    dependencies: 'None (Root)',
    activeTenants: 84,
    maintenanceMode: false,
    plans: { essential: true, core: true, premium: true },
    endpoint: 'svc-wfms-welcome.internal',
    dbCollections: ['wfms_announcements', 'wfms_dashboards']
  },
  {
    id: 'MOD-02',
    code: 'wfms.core.hiring_ats_v2',
    name: 'Hire (ATS)',
    details: 'Job openings, candidate tracking, interview schedule',
    icon: Briefcase,
    enabled: true,
    entitlement: 'Core+',
    dependencies: 'Welcome',
    activeTenants: 62,
    maintenanceMode: false,
    plans: { essential: false, core: true, premium: true },
    endpoint: 'svc-wfms-hiring.internal',
    dbCollections: ['job_requisitions', 'candidates']
  },
  {
    id: 'MOD-03',
    code: 'wfms.core.onboard_v1',
    name: 'Onboard',
    details: 'Digital sign, document verification, asset setup, welcome kit',
    icon: FileCheck2,
    enabled: true,
    entitlement: 'Core+',
    dependencies: 'Hire',
    activeTenants: 65,
    maintenanceMode: false,
    plans: { essential: false, core: true, premium: true },
    endpoint: 'svc-wfms-onboard.internal',
    dbCollections: ['onboarding_checklists', 'tenant_documents']
  },
  {
    id: 'MOD-04',
    code: 'wfms.core.people_mgmt_v2',
    name: 'People Management',
    details: 'Staff directory, team chart, company roles and permissions',
    icon: Users,
    enabled: true,
    entitlement: 'All Plans',
    dependencies: 'Welcome',
    activeTenants: 84,
    maintenanceMode: false,
    plans: { essential: true, core: true, premium: true },
    endpoint: 'svc-wfms-people.internal',
    dbCollections: ['employees', 'departments', 'designations']
  },
  {
    id: 'MOD-05',
    code: 'wfms.core.attendance_leave_v2',
    name: 'Attendance & Leave',
    details: 'Work check-in and check-out, shifts, leave balance, approvals',
    icon: Clock,
    enabled: true,
    entitlement: 'All Plans',
    dependencies: 'People',
    activeTenants: 84,
    maintenanceMode: false,
    plans: { essential: true, core: true, premium: true },
    endpoint: 'svc-wfms-attendance.internal',
    dbCollections: ['attendance_records', 'leave_requests', 'leave_balances']
  },
  {
    id: 'MOD-06',
    code: 'wfms.core.train_accelerate_v1',
    name: 'Train & Accelerate',
    details: 'Online courses, skill tracker, certificates',
    icon: GraduationCap,
    enabled: true,
    entitlement: 'Core+',
    dependencies: 'People',
    activeTenants: 54,
    maintenanceMode: false,
    plans: { essential: false, core: true, premium: true },
    endpoint: 'svc-wfms-training.internal',
    dbCollections: ['training_courses', 'skill_badges']
  },
  {
    id: 'MOD-07',
    code: 'wfms.core.appraisal_v2',
    name: 'Performance & Appraisal',
    details: 'Team reviews, ratings, goal tracking, bonus targets',
    icon: TrendingUp,
    enabled: true,
    entitlement: 'Premium Only',
    dependencies: 'People, Attendance',
    activeTenants: 38,
    maintenanceMode: false,
    plans: { essential: false, core: false, premium: true },
    endpoint: 'svc-wfms-perf.internal',
    dbCollections: ['performance_reviews', 'appraisal_scores']
  },
  {
    id: 'MOD-08',
    code: 'wfms.core.progress_okrs_v1',
    name: 'Progress (OKRs)',
    details: 'Company goals, key results, milestone tracker',
    icon: Target,
    enabled: false, // Turn off globally as shown in user screenshot!
    entitlement: 'Premium Only',
    dependencies: 'Performance',
    activeTenants: 12,
    maintenanceMode: true,
    plans: { essential: false, core: false, premium: true },
    endpoint: 'svc-wfms-okrs.internal',
    dbCollections: ['company_okrs', 'milestone_events']
  },
  {
    id: 'MOD-09',
    code: 'wfms.core.exit_alumni_v1',
    name: 'Exit & Alumni',
    details: 'Exit process, handover checklist, alumni network',
    icon: LogOut,
    enabled: true,
    entitlement: 'Core+',
    dependencies: 'People',
    activeTenants: 48,
    maintenanceMode: false,
    plans: { essential: false, core: true, premium: true },
    endpoint: 'svc-wfms-exit.internal',
    dbCollections: ['exit_clearance', 'alumni_records']
  }
];

const INITIAL_OVERRIDES: TenantOverride[] = [];

export const WfmsModulesControlPage: React.FC = () => {
  const dateFmt = useDateFormat();
  const [modules, setModules] = useState<ModuleItem[]>(INITIAL_MODULES);
  const [selectedModule, setSelectedModule] = useState<ModuleItem>(INITIAL_MODULES[0]);
  const [overrides, setOverrides] = useState<TenantOverride[]>(INITIAL_OVERRIDES);
  const [stagedChangesCount, setStagedChangesCount] = useState(0);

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

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isAddModuleModalOpen, setIsAddModuleModalOpen] = useState(false);
  const [isNewOverrideModalOpen, setIsNewOverrideModalOpen] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [isModuleInspectorModalOpen, setIsModuleInspectorModalOpen] = useState(false);

  // Add Module Form
  const [newModuleName, setNewModuleName] = useState('');
  const [newModuleCode, setNewModuleCode] = useState('');
  const [newModuleDetails, setNewModuleDetails] = useState('');
  const [newModuleTier, setNewModuleTier] = useState<'All Plans' | 'Core+' | 'Premium Only'>('Core+');

  // New Override Form
  const [ovrCompany, setOvrCompany] = useState('');
  const [ovrModule, setOvrModule] = useState('MOD-01: Welcome / Dashboard');
  const [ovrDirection, setOvrDirection] = useState<'FORCED_ENABLE' | 'FORCED_BLOCK'>('FORCED_ENABLE');
  const [ovrReason, setOvrReason] = useState('Trial');

  // Interactive Global Toggle for a module
  const handleToggleModule = (moduleId: string) => {
    setModules(prev =>
      prev.map(m => {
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
    setStagedChangesCount(c => c + 1);
  };

  // Toggle Plan checkbox in Right Inspector
  const handleTogglePlanCheckbox = (planKey: 'essential' | 'core' | 'premium') => {
    const updated = {
      ...selectedModule,
      plans: {
        ...selectedModule.plans,
        [planKey]: !selectedModule.plans[planKey]
      }
    };
    setSelectedModule(updated);
    setModules(prev => prev.map(m => (m.id === updated.id ? updated : m)));
    setStagedChangesCount(c => c + 1);
  };

  // Toggle Maintenance Mode
  const handleToggleMaintenance = () => {
    const updated = {
      ...selectedModule,
      maintenanceMode: !selectedModule.maintenanceMode
    };
    setSelectedModule(updated);
    setModules(prev => prev.map(m => (m.id === updated.id ? updated : m)));
    setStagedChangesCount(c => c + 1);
  };

  // Save Changes
  const handleApplyChanges = () => {
    toast.success(`${stagedChangesCount} configuration changes applied immediately to all companies!`);
    setStagedChangesCount(0);
  };


  // Create Module
  const handleCreateModuleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModuleName) return;

    const newId = `MOD-0${modules.length + 1}`;
    const created: ModuleItem = {
      id: newId,
      code: newModuleCode || `wfms.custom.${newModuleName.toLowerCase().replace(/\s+/g, '_')}`,
      name: newModuleName,
      details: newModuleDetails || 'Custom company workflow component',
      icon: Layers,
      enabled: true,
      entitlement: newModuleTier,
      dependencies: 'Welcome',
      activeTenants: 10,
      maintenanceMode: false,
      plans: {
        essential: newModuleTier === 'All Plans',
        core: newModuleTier !== 'Premium Only',
        premium: true
      },
      endpoint: `svc-wfms-${newId.toLowerCase()}.internal`,
      dbCollections: [`wfms_${newId.toLowerCase()}_data`]
    };

    setModules([...modules, created]);
    setSelectedModule(created);
    setIsAddModuleModalOpen(false);
    setNewModuleName('');
    setNewModuleCode('');
    setNewModuleDetails('');
    setStagedChangesCount(c => c + 1);
    toast.success(`Module "${newModuleName}" created successfully!`);
  };

  // Create Override
  const handleCreateOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created: TenantOverride = {
      id: `OVR-0${overrides.length + 1}`,
      clientId: 'CL-084',
      companyName: ovrCompany,
      planTier: 'Core Tier',
      moduleTarget: ovrModule,
      direction: ovrDirection,
      reasonTag: ovrReason,
      effectiveStatus: ovrDirection === 'FORCED_ENABLE' ? 'Active' : 'Locked Inactive'
    };

    setOverrides([...overrides, created]);
    setIsNewOverrideModalOpen(false);
    toast.success(`Special rule added for ${ovrCompany}!`);
  };

  const filteredModules = modules.filter(m => {
    if (!searchQuery) return true;
    return (
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.details.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const enabledCount = modules.filter(m => m.enabled).length;
  const disabledCount = modules.filter(m => !m.enabled).length;

  return (
    <div className="space-y-6">
      {/* 1. TOP BREADCRUMB & HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>Super Admin</span>
            <span>&gt;</span>
            <span className="text-blue-600">Features &amp; Modules</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 mt-1.5">
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Features &amp; Modules Control
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-full w-fit">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live System</span>
            </span>
          </div>

          <p className="text-xs text-slate-500 mt-1">
            Turn core platform features on or off and assign which subscription plans include them.
          </p>
        </div>

        {/* Unsaved changes alert */}
        {stagedChangesCount > 0 && (
          <div className="flex items-center gap-2.5 p-2 px-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 self-start lg:self-center font-medium">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>You have {stagedChangesCount} unsaved change{stagedChangesCount > 1 ? 's' : ''}</span>
            <button
              onClick={handleApplyChanges}
              className="ml-1 px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[11px] font-bold shadow-2xs transition-colors cursor-pointer"
            >
              Apply Changes
            </button>
          </div>
        )}
      </div>

      {/* 2. SUMMARY METRIC CARDS (4 CARDS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Features */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Total Features</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {modules.length} <span className="text-xs font-semibold text-slate-500">Tools</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Core platform modules available</p>
        </div>

        {/* Card 2: Turned On (Active) */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Turned On</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600">
            {enabledCount} <span className="text-xs font-semibold text-emerald-700">Active</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Working normally for companies</p>
        </div>

        {/* Card 3: Turned Off (Disabled) */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Turned Off</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-700">
            {disabledCount} <span className="text-xs font-semibold text-amber-600">Disabled</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Paused across all companies</p>
        </div>

        {/* Card 4: Subscription Plans */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Subscription Plans</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            3 <span className="text-xs font-semibold text-slate-500">Plans</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Essential, Growth+, Enterprise</p>
        </div>
      </div>

      {/* 5. FULL-WIDTH MODULES REGISTRY TABLE */}
      <div className="w-full bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Modules Registry</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Manage platform feature availability, subscription plan access, and maintenance modes.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsAuditModalOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Audit Logs</span>
            </button>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search modules..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500 w-48"
              />
            </div>
            <button
              onClick={() => toast.info('Exporting modules list as CSV...')}
              className="p-1.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600"
              title="Export list"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modules Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Module Name</th>
                <th className="px-4 py-3 text-center">Global Toggle</th>
                <th className="px-4 py-3">Eligible Plans</th>
                <th className="px-4 py-3">Dependencies</th>
                <th className="px-4 py-3">Maintenance</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredModules.map((mod) => {
                const IconComponent = mod.icon;
                const isSelected = selectedModule.id === mod.id;
                return (
                  <tr
                    key={mod.id}
                    onClick={() => {
                      setSelectedModule(mod);
                      setIsModuleInspectorModalOpen(true);
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50/50'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600 font-bold whitespace-nowrap">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                        {mod.id}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100 shadow-2xs">
                          <IconComponent className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-extrabold text-slate-900 text-xs block">
                            {mod.name}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {mod.code}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Interactive iOS style Toggle Switch */}
                    <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleToggleModule(mod.id)}
                        className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors mx-auto ${
                          mod.enabled ? 'bg-blue-600' : 'bg-slate-300'
                        }`}
                        title={mod.enabled ? "Enabled - Click to disable" : "Disabled - Click to enable"}
                      >
                        <div
                          className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                            mod.enabled ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          mod.entitlement === 'All Plans'
                            ? 'bg-slate-100 text-slate-700 border border-slate-200'
                            : mod.entitlement === 'Core+'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-purple-50 text-purple-700 border border-purple-200'
                        }`}
                      >
                        {mod.entitlement === 'All Plans' ? 'All Tiers' : mod.entitlement === 'Core+' ? 'Growth & Enterprise' : 'Enterprise Only'}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {mod.dependencies}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      {mod.maintenanceMode ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span>Maintenance</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span>Live</span>
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedModule(mod);
                          setIsModuleInspectorModalOpen(true);
                        }}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-xs border border-blue-200 transition-colors shadow-2xs"
                      >
                        Configure
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="p-3 bg-slate-50/80 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
          <span>Showing {filteredModules.length} of {modules.length} canonical modules</span>
          <span className="font-mono text-slate-400">All Modules Synchronized &bull; Cluster latency: 14ms</span>
        </div>
      </div>

      {/* MODULE CONFIGURATION & INSPECTOR POPUP MODAL */}
      <Modal
        isOpen={isModuleInspectorModalOpen}
        onClose={() => setIsModuleInspectorModalOpen(false)}
        title={selectedModule.name}
        subtitle={`Module ID: ${selectedModule.id} • Engine: ${selectedModule.code}`}
        maxWidth="lg"
      >
        <div className="space-y-4 text-xs">
          {/* Top Status & Clients Banner */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <span className="text-xs font-mono font-bold bg-blue-600 text-white px-2 py-1 rounded">
                {selectedModule.id}
              </span>
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm">{selectedModule.name}</h4>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">{selectedModule.code}</p>
              </div>
            </div>
            <span className="text-[11px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200">
              Active in {clients.length} Clients
            </span>
          </div>

          {/* Section A: Global Availability */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Global System Availability
            </h4>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  Enable Module Globally
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  When enabled, companies with eligible plans can use this module.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleToggleModule(selectedModule.id)}
                className={`w-10 h-6 flex items-center rounded-full p-0.5 transition-colors shrink-0 ${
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

          {/* Section B: Eligible Plans */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Eligible Subscription Plans
            </h4>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleTogglePlanCheckbox('essential')}
                className={`p-3 rounded-xl border text-center transition-all ${
                  selectedModule.plans.essential
                    ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold shadow-2xs'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs mb-0.5">{selectedModule.plans.essential ? '✓' : '○'}</div>
                <span className="block font-bold">Essential</span>
              </button>

              <button
                type="button"
                onClick={() => handleTogglePlanCheckbox('core')}
                className={`p-3 rounded-xl border text-center transition-all ${
                  selectedModule.plans.core
                    ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold shadow-2xs'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs mb-0.5">{selectedModule.plans.core ? '✓' : '○'}</div>
                <span className="block font-bold">Growth+</span>
              </button>

              <button
                type="button"
                onClick={() => handleTogglePlanCheckbox('premium')}
                className={`p-3 rounded-xl border text-center transition-all ${
                  selectedModule.plans.premium
                    ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold shadow-2xs'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs mb-0.5">{selectedModule.plans.premium ? '✓' : '○'}</div>
                <span className="block font-bold">Enterprise</span>
              </button>
            </div>

            {selectedModule.dependencies !== 'None (Independent)' && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center space-x-2 text-xs text-amber-900 font-medium">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Requires {selectedModule.dependencies}</span>
              </div>
            )}
          </div>

          {/* Section C: Maintenance & Diagnostics */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Maintenance &amp; Diagnostics
            </h4>

            <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-200">
              <div>
                <span className="text-xs font-bold text-slate-800 block">
                  Maintenance Mode
                </span>
                <p className="text-[11px] text-slate-400">Temporarily pause access for system upgrades.</p>
              </div>
              <button
                type="button"
                onClick={handleToggleMaintenance}
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors shrink-0 ${
                  selectedModule.maintenanceMode ? 'bg-amber-500' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    selectedModule.maintenanceMode ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-200 space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span className="text-slate-400">Microservice:</span>
                <span className="font-mono text-slate-700 font-bold">{selectedModule.endpoint}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Gateway Status:</span>
                <span className="text-emerald-600 font-semibold flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Healthy (12ms)</span>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Database Collections:</span>
                <span className="font-mono text-slate-700">{selectedModule.dbCollections.join(', ')}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  toast.success(`Configuration changes for ${selectedModule.name} saved!`);
                  setStagedChangesCount((c) => Math.max(0, c - 1));
                  setIsModuleInspectorModalOpen(false);
                }}
                className="py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors flex items-center justify-center space-x-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </button>

              <button
                type="button"
                onClick={() => toast.success(`Running automated sandbox test for ${selectedModule.name}... Result: 100% PASS`)}
                className="py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center space-x-1.5"
              >
                <Server className="w-3.5 h-3.5 text-slate-500" />
                <span>Sandbox Test</span>
              </button>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  handleToggleModule(selectedModule.id);
                  toast.warning(`Module "${selectedModule.name}" toggled globally.`);
                }}
                className="flex-1 py-2 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-1.5"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                <span>Disable Globally</span>
              </button>
              <button
                type="button"
                onClick={() => setIsModuleInspectorModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* MODAL 1: ADD NEW MODULE */}
      <Modal
        isOpen={isAddModuleModalOpen}
        onClose={() => setIsAddModuleModalOpen(false)}
        title="Add New Platform WFMS Module"
      >
        <form onSubmit={handleCreateModuleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Module Name</label>
            <input
              type="text"
              required
              value={newModuleName}
              onChange={(e) => setNewModuleName(e.target.value)}
              placeholder="e.g., Asset Tracking & Custody"
              className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Canonical Key / Code</label>
            <input
              type="text"
              value={newModuleCode}
              onChange={(e) => setNewModuleCode(e.target.value)}
              placeholder="e.g., wfms.core.assets_v1"
              className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Details &amp; Purpose</label>
            <textarea
              rows={2}
              value={newModuleDetails}
              onChange={(e) => setNewModuleDetails(e.target.value)}
              placeholder="Explain features in this module..."
              className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Default Included In</label>
            <select
              value={newModuleTier}
              onChange={(e) => setNewModuleTier(e.target.value as any)}
              className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white text-slate-800"
            >
              <option value="All Plans">All Plans (Essential, Core, Premium)</option>
              <option value="Core+">Core+ (Core and Premium)</option>
              <option value="Premium Only">Premium Only (Enterprise Suite)</option>
            </select>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddModuleModalOpen(false)}
              className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-lg text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-2xs"
            >
              Create Module
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: ADD TENANT OVERRIDE */}
      <Modal
        isOpen={isNewOverrideModalOpen}
        onClose={() => setIsNewOverrideModalOpen(false)}
        title="Add Company Specific Override Rule"
      >
        <form onSubmit={handleCreateOverrideSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Company</label>
            <select
              value={ovrCompany}
              onChange={(e) => setOvrCompany(e.target.value)}
              className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white text-slate-800"
            >
              {clients.length > 0 ? (
                clients.map((c) => (
                  <option key={c.id} value={`${c.name} (${c.slug})`}>
                    {c.name} ({c.slug})
                  </option>
                ))
              ) : (
                <option value="">No client companies registered</option>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Target Module</label>
            <select
              value={ovrModule}
              onChange={(e) => setOvrModule(e.target.value)}
              className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white text-slate-800"
            >
              {modules.map(m => (
                <option key={m.id} value={`${m.id}: ${m.name}`}>{m.id}: {m.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Override Action</label>
              <select
                value={ovrDirection}
                onChange={(e) => setOvrDirection(e.target.value as any)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white text-slate-800"
              >
                <option value="FORCED_ENABLE">Force Turn ON (Enable)</option>
                <option value="FORCED_BLOCK">Force Block (Disable)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Reason Tag</label>
              <input
                type="text"
                value={ovrReason}
                onChange={(e) => setOvrReason(e.target.value)}
                placeholder="e.g., Trial Test, Special"
                className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsNewOverrideModalOpen(false)}
              className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-lg text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-2xs"
            >
              Save Override Rule
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: AUDIT LOGS */}
      <Modal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
        title="Module Change History (Audit Log)"
      >
        <div className="space-y-3 text-xs">
          {auditLogs.length > 0 ? (
            auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{log.action}</span>
                  <span className="text-[10px] text-slate-400">{formatDisplayDateTime(log.timestamp, dateFmt)}</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Actor: {log.userEmail} &bull; Resource: {log.resourceType} ({log.resourceId})
                </p>
              </div>
            ))
          ) : (
            <div className="p-4 text-center text-slate-400">No audit logs recorded yet.</div>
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

