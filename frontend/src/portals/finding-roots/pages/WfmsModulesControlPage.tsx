import React, { useState } from 'react';
import {
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Building2,
  FileCheck2,
  Search,
  Plus,
  RotateCcw,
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
  Activity,
  Download,
  Check,
  X,
  ExternalLink
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';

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

const INITIAL_OVERRIDES: TenantOverride[] = [
  {
    id: 'OVR-01',
    clientId: 'CL-084',
    companyName: 'Nexus Omni Logistics',
    planTier: 'Core Tier',
    moduleTarget: 'MOD-07: Perf & Appraisal',
    direction: 'FORCED_ENABLE',
    reasonTag: 'Trial Test',
    effectiveStatus: 'Active'
  },
  {
    id: 'OVR-02',
    clientId: 'CL-019',
    companyName: 'Biologix Healthcare',
    planTier: 'Premium Tier',
    moduleTarget: 'MOD-02: Hire (ATS)',
    direction: 'FORCED_BLOCK',
    reasonTag: 'Policy Rule',
    effectiveStatus: 'Locked Inactive'
  },
  {
    id: 'OVR-03',
    clientId: 'CL-104',
    companyName: 'Helios FinTech Systems',
    planTier: 'Core Tier',
    moduleTarget: 'MOD-07: Perf & Appraisal',
    direction: 'FORCED_ENABLE',
    reasonTag: 'Special Permission',
    effectiveStatus: 'Active'
  }
];

export const WfmsModulesControlPage: React.FC = () => {
  const [modules, setModules] = useState<ModuleItem[]>(INITIAL_MODULES);
  const [selectedModule, setSelectedModule] = useState<ModuleItem>(INITIAL_MODULES[6]); // Performance & Appraisal (MOD-07)
  const [overrides, setOverrides] = useState<TenantOverride[]>(INITIAL_OVERRIDES);
  const [stagedChangesCount, setStagedChangesCount] = useState(2);

  // Tabs
  const [activeTab, setActiveTab] = useState<'toggles' | 'overrides' | 'graph' | 'monitoring'>('toggles');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilterTenant, setSelectedFilterTenant] = useState('ALL');

  // Modals
  const [isAddModuleModalOpen, setIsAddModuleModalOpen] = useState(false);
  const [isNewOverrideModalOpen, setIsNewOverrideModalOpen] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);

  // Add Module Form
  const [newModuleName, setNewModuleName] = useState('');
  const [newModuleCode, setNewModuleCode] = useState('');
  const [newModuleDetails, setNewModuleDetails] = useState('');
  const [newModuleTier, setNewModuleTier] = useState<'All Plans' | 'Core+' | 'Premium Only'>('Core+');

  // New Override Form
  const [ovrCompany, setOvrCompany] = useState('Nexus Omni Logistics (CL-084)');
  const [ovrModule, setOvrModule] = useState('MOD-07: Perf & Appraisal');
  const [ovrDirection, setOvrDirection] = useState<'FORCED_ENABLE' | 'FORCED_BLOCK'>('FORCED_ENABLE');
  const [ovrReason, setOvrReason] = useState('Trial Test');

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
    alert(`Success: ${stagedChangesCount} configuration changes applied immediately to all companies!`);
    setStagedChangesCount(0);
  };

  // Reset to Plan Override
  const handleResetOverride = (overrideId: string) => {
    setOverrides(prev => prev.filter(o => o.id !== overrideId));
    alert('Override removed! Company will now follow standard plan rules.');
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
    alert(`Module "${newModuleName}" created successfully!`);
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
    alert(`Special rule added for ${ovrCompany}!`);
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
            <span>Platform</span>
            <span>&gt;</span>
            <span>Super Admin Governance</span>
            <span>&gt;</span>
            <span className="text-blue-600">WFMS Modules Orchestration Engine</span>
          </div>

          <div className="flex items-center space-x-3 mt-1">
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
              WFMS Modules Control
            </h1>
            <span className="text-[11px] font-extrabold bg-blue-100 text-blue-700 px-2 py-0.5 rounded uppercase tracking-wider">
              Multi-Tenant Module Orchestration
            </span>
          </div>

          <div className="flex items-center space-x-3 mt-1.5">
            <div className="flex items-center space-x-1.5 text-xs text-emerald-700 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Live Sync Active &bull; Instant Propagation</span>
            </div>
            <span className="text-slate-300">|</span>
            <p className="text-xs text-slate-500">
              Centrally control WFMS core micro-modules across the platform, manage plan rules, and set special company settings.
            </p>
          </div>
        </div>

        {/* Right Info Badges */}
        <div className="flex items-center space-x-2 self-start lg:self-auto">
          <div className="bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-right shadow-2xs">
            <span className="block text-[10px] text-slate-400 uppercase font-mono">Schema Rev</span>
            <span className="text-xs font-bold text-slate-800 font-mono">2024.11.08</span>
          </div>
          <button
            onClick={() => alert('Snapshot captured: All module states saved to audit vault.')}
            className="flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
          >
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>Version Snapshot</span>
          </button>
        </div>
      </div>

      {/* 2. TOP METRIC CARDS (6 CARDS) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Card 1: TOTAL MODULES */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Modules</span>
            <Layers className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            {modules.length} <span className="text-xs font-medium text-slate-500">Core Modules</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
            <span>Registry</span>
            <span className="font-semibold text-slate-600">v4.2 Canonical</span>
          </div>
        </div>

        {/* Card 2: GLOBALLY ENABLED */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Globally Enabled</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            {enabledCount} <span className="text-xs font-medium text-emerald-600">Live &amp; Active</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
            <span>Fleet Availability</span>
            <span className="font-semibold text-emerald-600">98.4%</span>
          </div>
        </div>

        {/* Card 3: GLOBALLY DISABLED */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Globally Disabled</span>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            {disabledCount} <span className="text-xs font-medium text-amber-600">Inactive</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
            <span>MOD-08 Maint.</span>
            <span className="font-semibold text-amber-600">Progress OKR</span>
          </div>
        </div>

        {/* Card 4: TENANT OVERRIDES */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Tenant Overrides</span>
            <Sliders className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            14 <span className="text-xs font-medium text-slate-500">Exceptions</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
            <span>Enforced</span>
            <span className="font-semibold text-blue-600">6 Gated Clients</span>
          </div>
        </div>

        {/* Card 5: PLAN BOUNDARIES */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Plan Boundaries</span>
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            3 <span className="text-xs font-medium text-slate-500">Tiers Enforced</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
            <span>Essential / Growth / Ent</span>
            <span className="font-semibold text-slate-600">4 / 7 / 9 max</span>
          </div>
        </div>

        {/* Card 6: STAGED CONFIGS */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Staged Configs</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            {stagedChangesCount} <span className="text-xs font-medium text-amber-600">Staged Ready</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
            <span>Pending</span>
            <span className="font-semibold text-amber-600">Requires Apply</span>
          </div>
        </div>
      </div>

      {/* 3. QUICK ACTION BAR */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => alert('Global Configuration: Default timeouts and API gateway limits are verified healthy.')}
          className="flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
        >
          <Sliders className="w-3.5 h-3.5 text-slate-500" />
          <span>Configure Global Modules</span>
        </button>

        <button
          onClick={() => setIsAddModuleModalOpen(true)}
          className="flex items-center space-x-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Module</span>
        </button>

        <button
          onClick={() => setIsNewOverrideModalOpen(true)}
          className="flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
        >
          <Building2 className="w-3.5 h-3.5 text-blue-600" />
          <span>Manage Tenant Overrides</span>
        </button>

        <button
          onClick={() => {
            setModules(INITIAL_MODULES);
            setOverrides(INITIAL_OVERRIDES);
            setSelectedModule(INITIAL_MODULES[6]);
            setStagedChangesCount(0);
            alert('Reset to system default modules successfully!');
          }}
          className="flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
          <span>Reset to Default</span>
        </button>

        <button
          onClick={handleApplyChanges}
          disabled={stagedChangesCount === 0}
          className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all shadow-2xs ${
            stagedChangesCount > 0
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white animate-pulse'
              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Check className="w-3.5 h-3.5" />
          <span>Apply Changes ({stagedChangesCount} Staged)</span>
        </button>

        <button
          onClick={() => setIsAuditModalOpen(true)}
          className="flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors ml-auto"
        >
          <FileCheck2 className="w-3.5 h-3.5 text-slate-500" />
          <span>View Audit Logs</span>
        </button>
      </div>

      {/* 4. WORKSPACE VIEW SWITCHER TABS */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('toggles')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'toggles'
                ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Global Module Toggles (9)</span>
          </button>

          <button
            onClick={() => setActiveTab('overrides')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'overrides'
                ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Tenant Module Overrides (14)</span>
          </button>

          <button
            onClick={() => setActiveTab('graph')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'graph'
                ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Module Dependency Graph</span>
          </button>

          <button
            onClick={() => setActiveTab('monitoring')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'monitoring'
                ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            <span>Status &amp; Real-time Monitoring</span>
          </button>
        </div>

        <div className="flex items-center space-x-2 text-[11px] text-slate-500">
          <span>Auto-sync interval: 30s</span>
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
        </div>
      </div>

      {/* 5. MAIN TWO-COLUMN SPLIT: LEFT TABLE + RIGHT INSPECTOR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: MODULES REGISTRY & OVERRIDES (7 COLS) */}
        <div className="lg:col-span-7 space-y-6">
          {/* A) Platform Canonical WFMS Modules Registry */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>Platform Canonical WFMS Modules Registry</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Core definitions compiled from findingroots.wfms.spec_v4
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter modules by key..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500 w-44"
                  />
                </div>
                <button
                  onClick={() => alert('Exporting modules list as CSV...')}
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
                    <th className="w-8 px-3 py-2.5 text-center">
                      <input type="checkbox" className="rounded border-slate-300 text-blue-600 focus:ring-0" />
                    </th>
                    <th className="px-3 py-2.5">ID</th>
                    <th className="px-3 py-2.5">WFMS Module &amp; Details</th>
                    <th className="px-3 py-2.5 text-center">Global Toggle</th>
                    <th className="px-3 py-2.5">Entitlement</th>
                    <th className="px-3 py-2.5">Dependencies</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredModules.map((mod) => {
                    const IconComponent = mod.icon;
                    const isSelected = selectedModule.id === mod.id;
                    return (
                      <tr
                        key={mod.id}
                        onClick={() => setSelectedModule(mod)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-50/60 font-semibold'
                            : 'hover:bg-slate-50/60'
                        }`}
                      >
                        <td className="px-3 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => setSelectedModule(mod)}
                            className="rounded border-slate-300 text-blue-600 focus:ring-0"
                          />
                        </td>

                        <td className="px-3 py-3 font-mono text-[11px] text-slate-500 font-bold whitespace-nowrap">
                          {mod.id}
                        </td>

                        <td className="px-3 py-3">
                          <div className="flex items-start space-x-2.5">
                            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5 border border-blue-100">
                              <IconComponent className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center space-x-2">
                                <span className="font-extrabold text-slate-900 text-xs">
                                  {mod.name}
                                </span>
                                {isSelected && (
                                  <span className="text-[9px] font-extrabold bg-blue-600 text-white px-1.5 py-0.2 rounded uppercase">
                                    Inspecting
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-400 truncate mt-0.5 max-w-[200px]">
                                {mod.details}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Interactive iOS style Toggle Switch */}
                        <td className="px-3 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => handleToggleModule(mod.id)}
                            className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors mx-auto ${
                              mod.enabled ? 'bg-blue-600' : 'bg-slate-300'
                            }`}
                          >
                            <div
                              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                                mod.enabled ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </td>

                        <td className="px-3 py-3 whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                              mod.entitlement === 'All Plans'
                                ? 'bg-slate-100 text-slate-700'
                                : mod.entitlement === 'Core+'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-purple-50 text-purple-700 border border-purple-200'
                            }`}
                          >
                            {mod.entitlement === 'All Plans' ? 'All Tiers' : mod.entitlement === 'Core+' ? 'Growth+' : 'Enterprise'}
                          </span>
                        </td>

                        <td className="px-3 py-3 text-[10px] text-slate-400 whitespace-nowrap">
                          {mod.dependencies}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="p-3 bg-slate-50/80 border-t border-slate-200 flex flex-wrap items-center justify-between text-[10px] text-slate-500 gap-2">
              <span>Showing 9 of 9 canonical modules &bull; Next platform release in 14 days</span>
              <span className="font-mono text-slate-400">Fast Cache: Active (Redis-01) &bull; Cluster latency: 14ms</span>
            </div>
          </div>

          {/* B) Tenant-Specific Overrides Preview */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                  <Sliders className="w-4 h-4 text-blue-600" />
                  <span>Tenant-Specific Overrides Preview</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Direct exceptions overriding subscription defaults
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <select
                  value={selectedFilterTenant}
                  onChange={(e) => setSelectedFilterTenant(e.target.value)}
                  className="text-xs border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 bg-white"
                >
                  <option value="ALL">All Override Tenants (6 Clients)</option>
                  <option value="CL-084">CL-084: Nexus Omni</option>
                  <option value="CL-019">CL-019: Biologix</option>
                  <option value="CL-104">CL-104: Helios</option>
                </select>

                <button
                  onClick={() => setIsNewOverrideModalOpen(true)}
                  className="flex items-center space-x-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Override Rule</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="px-3 py-2.5">Client ID</th>
                    <th className="px-3 py-2.5">Company Name</th>
                    <th className="px-3 py-2.5">Plan Tier</th>
                    <th className="px-3 py-2.5">Module Target</th>
                    <th className="px-3 py-2.5">Override Direction</th>
                    <th className="px-3 py-2.5">Effective Status</th>
                    <th className="px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overrides.map((ovr) => (
                    <tr key={ovr.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-3 py-3 font-mono font-bold text-slate-700 text-[11px]">
                        {ovr.clientId}
                      </td>
                      <td className="px-3 py-3 font-bold text-slate-900">
                        {ovr.companyName}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {ovr.planTier}
                      </td>
                      <td className="px-3 py-3 font-mono text-[11px] text-blue-700">
                        {ovr.moduleTarget}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            ovr.direction === 'FORCED_ENABLE'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {ovr.direction === 'FORCED_ENABLE' ? 'FORCED_ENABLE' : 'FORCED_BLOCK'} ({ovr.reasonTag})
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex items-center space-x-1 text-[10px] font-bold ${
                            ovr.effectiveStatus === 'Active' ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              ovr.effectiveStatus === 'Active' ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          <span>{ovr.effectiveStatus === 'Active' ? 'Active Gate' : 'Locked Inactive'}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          onClick={() => handleResetOverride(ovr.id)}
                          className="px-2 py-1 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 rounded text-[10px] font-semibold"
                        >
                          Reset to Plan
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: INSPECTOR PANEL (5 COLS) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-5">
          {/* Top Inspector Header */}
          <div className="flex items-start justify-between pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-extrabold bg-blue-600 text-white px-2 py-0.5 rounded font-mono">
                  {selectedModule.id}
                </span>
                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200">
                  Active in {selectedModule.activeTenants} Tenants
                </span>
              </div>
              <h2 className="text-base font-extrabold text-slate-900 mt-1 tracking-tight">
                {selectedModule.name}
              </h2>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                Engine ID: '{selectedModule.code}'
              </p>
            </div>

            <div className="flex items-center space-x-1.5 text-slate-400">
              <button
                onClick={() => alert(`Opening details for ${selectedModule.name}`)}
                className="p-1 hover:text-slate-600"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSelectedModule(modules[0])}
                className="p-1 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* SECTION A: GLOBAL ENGINE CONFIGURATION */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              A. Global Engine Configuration
            </h4>

            {/* Global Switch Card */}
            <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  Global System Availability
                </span>
                <span className="text-[10px] text-slate-500">
                  Toggles master presence across all cluster gates
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleToggleModule(selectedModule.id)}
                className={`w-10 h-6 flex items-center rounded-full p-0.5 transition-colors ${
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

            {/* Eligible Subscription Plans */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                Eligible Subscription Plans
              </label>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleTogglePlanCheckbox('essential')}
                  className={`p-2.5 rounded-lg border text-center transition-all ${
                    selectedModule.plans.essential
                      ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold'
                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-[10px]">{selectedModule.plans.essential ? '✓' : '○'}</div>
                  <span>Essential</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTogglePlanCheckbox('core')}
                  className={`p-2.5 rounded-lg border text-center transition-all ${
                    selectedModule.plans.core
                      ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold'
                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-[10px]">{selectedModule.plans.core ? '✓' : '○'}</div>
                  <span>Growth+</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTogglePlanCheckbox('premium')}
                  className={`p-2.5 rounded-lg border text-center transition-all ${
                    selectedModule.plans.premium
                      ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold'
                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-[10px]">{selectedModule.plans.premium ? '✓' : '○'}</div>
                  <span>Enterprise</span>
                </button>
              </div>
            </div>

            {/* Warning Card: Hard Dependencies Bound */}
            <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl flex items-start space-x-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <div className="text-[11px] text-amber-900 leading-relaxed">
                <strong className="block font-bold">Hard Dependencies Bound</strong>
                Requires People Mgmt (MOD-04) &amp; Attendance (MOD-05). Disabling this module will immediately impact 14 dependent client workflows and lock active appraisal reviews.
              </div>
            </div>
          </div>

          {/* SECTION B: MULTI-TENANT RULE ENFORCEMENT */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              B. Multi-Tenant Rule Enforcement
            </h4>

            {/* Formula Box */}
            <div className="p-3 bg-slate-900 text-slate-200 font-mono text-[10px] rounded-xl overflow-x-auto leading-relaxed border border-slate-800">
              <span className="text-emerald-400">RULE:</span> TENANT_ACCESS = (GLOBAL_TOGGLE == ON) &amp;&amp; (PLAN_ENTITLED == TRUE) &amp;&amp; (TENANT_OVERRIDE != BLOCKED) &amp;&amp; (RBAC_GRANTED == TRUE)
            </div>

            {/* Overrides breakdown */}
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="font-bold text-slate-700">Active Overrides Breakdown</span>
              <span className="text-[11px] font-mono text-blue-600 font-bold">4 Active Rules</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Grandfathered</span>
                <span className="font-extrabold text-slate-800">2 Tenants</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] text-slate-400 block">POC Sandboxes</span>
                <span className="font-extrabold text-slate-800">2 Tenants</span>
              </div>
            </div>
          </div>

          {/* SECTION C: MAINTENANCE & DIAGNOSTICS */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              C. Maintenance &amp; Diagnostics
            </h4>

            {/* Maintenance Mode Switch */}
            <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-200">
              <div>
                <span className="text-xs font-bold text-slate-800 block">
                  Module Maintenance Mode
                </span>
                <span className="text-[10px] text-slate-400">
                  Temporarily returns HTTP 503 for non-superadmins
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleMaintenance}
                className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors ${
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

            {/* Diagnostic Details */}
            <div className="space-y-1.5 text-[10px] text-slate-500">
              <div className="flex justify-between">
                <span className="text-slate-400">Microservice Endpoint:</span>
                <span className="font-mono text-slate-700 font-bold">{selectedModule.endpoint}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Gateway Health:</span>
                <span className="text-emerald-600 font-semibold flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span>Healthy (12ms latency)</span>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Database Partitions:</span>
                <span className="font-mono text-slate-700">{selectedModule.dbCollections.join(', ')}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons in Inspector */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <button
              onClick={() => {
                alert(`Configuration changes for ${selectedModule.name} saved!`);
                setStagedChangesCount(c => Math.max(0, c - 1));
              }}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors flex items-center justify-center space-x-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Changes</span>
            </button>

            <button
              onClick={() => alert(`Running automated sandbox test for ${selectedModule.name}... Result: 100% PASS`)}
              className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center space-x-1.5"
            >
              <Server className="w-3.5 h-3.5 text-slate-500" />
              <span>Staging Sandbox Test</span>
            </button>

            <button
              onClick={() => {
                if (confirm(`Are you sure you want to disable ${selectedModule.name} across all 78 active client companies?`)) {
                  handleToggleModule(selectedModule.id);
                }
              }}
              className="w-full py-2 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-1.5"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
              <span>Disable Globally (Affects 78 Tenants)</span>
            </button>
          </div>

          {/* Configuration Audit Trail */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Configuration Audit Trail
            </span>
            <div className="space-y-1.5 text-[10px] text-slate-500">
              <div className="p-2 bg-slate-50 rounded border border-slate-100">
                <p className="font-semibold text-slate-800">
                  USR-0912 (Marcus Vance) enabled Enterprise POC override for CL-084 (Nexus Omni)
                </p>
                <p className="text-slate-400 mt-0.5">14 minutes ago via Super Admin Webhook</p>
              </div>

              <div className="p-2 bg-slate-50 rounded border border-slate-100">
                <p className="font-semibold text-slate-800">
                  System Health Check verified zero orphan dependencies across 9 modules
                </p>
                <p className="text-slate-400 mt-0.5">1 hour ago via Scheduler Daemon</p>
              </div>
            </div>
          </div>
        </div>
      </div>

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
              <option value="Nexus Omni Logistics (CL-084)">Nexus Omni Logistics (CL-084)</option>
              <option value="Biologix Healthcare (CL-019)">Biologix Healthcare (CL-019)</option>
              <option value="Helios FinTech Systems (CL-104)">Helios FinTech Systems (CL-104)</option>
              <option value="Acme Corporation (CL-001)">Acme Corporation (CL-001)</option>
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
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">MOD-08 (Progress OKRs) toggled OFF</span>
              <span className="text-[10px] text-slate-400">Today, 02:45 AM</span>
            </div>
            <p className="text-[11px] text-slate-600 mt-1">
              Changed by Marcus Vance (Platform Super Admin). Reason: Scheduled database index update.
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">Trial override applied for Nexus Omni</span>
              <span className="text-[10px] text-slate-400">Yesterday, 18:20 PM</span>
            </div>
            <p className="text-[11px] text-slate-600 mt-1">
              Enabled MOD-07 (Performance &amp; Appraisal) on Core plan for 30-day proof of concept.
            </p>
          </div>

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
