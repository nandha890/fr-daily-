import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  ShieldCheck,
  Plus,
  Search,
  Layers,
  TrendingUp,
  Clock,
  ShieldAlert,
  Server,
  FileText,
  UserPlus
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';

interface ClientFleetItem {
  id: string;
  name: string;
  domain: string;
  logoColor: string;
  adminName: string;
  workforceCount: number;
  plan: 'Enterprise Plus' | 'Premium' | 'Essential';
  status: 'Active' | 'Expiring' | 'Upgrade Pending' | 'Suspended';
  expiringInDays?: number;
}

const INITIAL_CLIENTS: ClientFleetItem[] = [
  {
    id: 'CL-084',
    name: 'Nexus Omni Logistics',
    domain: 'nexuslogistics.com',
    logoColor: 'bg-emerald-600',
    adminName: 'Marcus Vance',
    workforceCount: 8450,
    plan: 'Enterprise Plus',
    status: 'Active',
  },
  {
    id: 'CL-083',
    name: 'Biologix Therapeutics',
    domain: 'biologixrx.com',
    logoColor: 'bg-blue-600',
    adminName: 'Dr. Evelyn Chen',
    workforceCount: 3120,
    plan: 'Enterprise Plus',
    status: 'Active',
  },
  {
    id: 'CL-079',
    name: 'Quantum Retail Ltd',
    domain: 'quantumretail.io',
    logoColor: 'bg-amber-600',
    adminName: 'Alistair Wright',
    workforceCount: 14200,
    plan: 'Premium',
    status: 'Expiring',
    expiringInDays: 14,
  },
  {
    id: 'CL-074',
    name: 'Helios Fintech Global',
    domain: 'heliosfintech.com',
    logoColor: 'bg-indigo-600',
    adminName: 'S. Jenkins',
    workforceCount: 1890,
    plan: 'Enterprise Plus',
    status: 'Expiring',
    expiringInDays: 22,
  },
  {
    id: 'CL-068',
    name: 'Vanguard Logistics APAC',
    domain: 'vanguardapac.com',
    logoColor: 'bg-purple-600',
    adminName: 'Rajesh K. Mehta',
    workforceCount: 9840,
    plan: 'Premium',
    status: 'Upgrade Pending',
  },
  {
    id: 'CL-051',
    name: 'Starlight Media Corp',
    domain: 'starlightmedia.com',
    logoColor: 'bg-slate-700',
    adminName: 'Priya S. Nambiar',
    workforceCount: 850,
    plan: 'Essential',
    status: 'Suspended',
  },
];

interface ModuleControlItem {
  id: string;
  name: string;
  shortDesc: string;
  activeOrgs: number;
  totalOrgs: number;
  enabled: boolean;
}

const INITIAL_MODULES: ModuleControlItem[] = [
  { id: 'welcome', name: 'Welcome', shortDesc: 'Portal & Quick Start', activeOrgs: 84, totalOrgs: 84, enabled: true },
  { id: 'hire', name: 'Hire', shortDesc: 'Jobs & Interviews', activeOrgs: 75, totalOrgs: 84, enabled: true },
  { id: 'onboard', name: 'Onboard', shortDesc: 'Docs & Welcome Kit', activeOrgs: 81, totalOrgs: 84, enabled: true },
  { id: 'performance', name: 'Performance', shortDesc: 'Goals & Reviews', activeOrgs: 84, totalOrgs: 84, enabled: true },
  { id: 'people', name: 'People Mgmt', shortDesc: 'Directory & Org Tree', activeOrgs: 84, totalOrgs: 84, enabled: true },
  { id: 'attendance', name: 'Attendance', shortDesc: 'Clock In & Leaves', activeOrgs: 72, totalOrgs: 84, enabled: true },
  { id: 'train', name: 'Train & Accel', shortDesc: 'Courses & Skills', activeOrgs: 63, totalOrgs: 84, enabled: true },
  { id: 'progress', name: 'Progress', shortDesc: 'Career Milestones', activeOrgs: 67, totalOrgs: 84, enabled: true },
  { id: 'exit', name: 'Exit & Alumni', shortDesc: 'Clearance & Network', activeOrgs: 59, totalOrgs: 84, enabled: true },
];

export const SuperAdminDashboardPage: React.FC = () => {
  const [clients, setClients] = useState<ClientFleetItem[]>(INITIAL_CLIENTS);
  const [modules, setModules] = useState<ModuleControlItem[]>(INITIAL_MODULES);
  const [planFilter, setPlanFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [isAddClientModalOpen, setIsAddClientModalOpen] = useState(false);
  const [isCreatePlanModalOpen, setIsCreatePlanModalOpen] = useState(false);
  const [isCreateAdminModalOpen, setIsCreateAdminModalOpen] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientDomain, setNewClientDomain] = useState('');
  const [newClientAdmin, setNewClientAdmin] = useState('');
  const [newClientPlan, setNewClientPlan] = useState<'Enterprise Plus' | 'Premium' | 'Essential'>('Enterprise Plus');

  // Toggle Module
  const handleToggleModule = (modId: string) => {
    setModules((prev) =>
      prev.map((m) => (m.id === modId ? { ...m, enabled: !m.enabled } : m))
    );
  };

  // Toggle Client Status (Suspend / Reactivate)
  const handleToggleClientStatus = (clientId: string) => {
    setClients((prev) =>
      prev.map((c) => {
        if (c.id === clientId) {
          const nextStatus = c.status === 'Suspended' ? 'Active' : 'Suspended';
          return { ...c, status: nextStatus };
        }
        return c;
      })
    );
  };

  // Add Client Submission
  const handleAddClientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName) return;
    const newId = `CL-0${clients.length + 85}`;
    const newEntry: ClientFleetItem = {
      id: newId,
      name: newClientName,
      domain: newClientDomain || `${newClientName.toLowerCase().replace(/\s+/g, '')}.com`,
      logoColor: 'bg-emerald-600',
      adminName: newClientAdmin || 'System Administrator',
      workforceCount: 100,
      plan: newClientPlan,
      status: 'Active',
    };
    setClients([newEntry, ...clients]);
    setIsAddClientModalOpen(false);
    setNewClientName('');
    setNewClientDomain('');
    setNewClientAdmin('');
  };

  const filteredClients = clients.filter((c) => {
    const matchPlan = planFilter === 'ALL' || c.plan === planFilter;
    const matchStatus = statusFilter === 'ALL' || c.status.toLowerCase().includes(statusFilter.toLowerCase());
    const matchSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.adminName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.id.toLowerCase().includes(searchTerm.toLowerCase());
    return matchPlan && matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* 1. TOP CLUSTER HEALTH & LIVE METRICS RIBBON */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3 text-xs">
          <div className="flex items-center space-x-1.5 font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Cluster Healthy — 18/18 Nodes Online</span>
          </div>
          <span className="text-slate-400">|</span>
          <span className="text-slate-500 font-medium">Cluster ping: <strong className="text-slate-700 font-mono">38ms</strong></span>
        </div>

        <div className="flex items-center space-x-6 text-xs divide-x divide-slate-200">
          <div className="pl-4 first:pl-0">
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Active ARR Fleet</p>
            <p className="text-sm font-extrabold text-slate-900 font-mono">$3,480,200</p>
          </div>
          <div className="pl-6">
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Sync Uptime</p>
            <p className="text-sm font-extrabold text-emerald-600 font-mono">99.982%</p>
          </div>
          <div className="pl-6">
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">API Gate Rate</p>
            <p className="text-sm font-extrabold text-blue-600 font-mono">1,420 req/s</p>
          </div>
        </div>
      </div>

      {/* 2. WELCOME BANNER */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
          Welcome, Super Admin — Platform Overview &amp; Multi-Tenant Control
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Global cluster state across 84 enterprise tenants, 68,420 provisioned workforce records, and 9 canonical WFMS services.
        </p>
      </div>

      {/* 3. QUICK EXECUTION ENGINE (ACTION BUTTONS BAR) */}
      <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsAddClientModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Client</span>
          </button>
          <button
            onClick={() => setIsCreatePlanModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            <CreditCard className="w-3.5 h-3.5 text-slate-500" />
            <span>Create Plan</span>
          </button>
          <button
            onClick={() => setIsCreateAdminModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-slate-500" />
            <span>Create Admin User</span>
          </button>
          <Link
            to="/portal/finding-roots/audit-logs"
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
            <span>Manage Roles &amp; Permissions</span>
          </Link>
          <Link
            to="/portal/finding-roots/monitoring"
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            <span>View Reports</span>
          </Link>
        </div>

        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-lg">
            <Server className="w-3.5 h-3.5 text-emerald-600" />
            <span>System Health (18 Nodes)</span>
          </span>
        </div>
      </div>

      {/* 4. KEY METRICS STAT CARDS (ROW OF 7 CARDS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* Total Clients */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Clients</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-xl font-extrabold text-slate-900">84</span>
              <span className="text-[10px] text-emerald-600 font-bold">+4 this mo</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 leading-tight">
              Registered legal client organizations on multi-tenant state.
            </p>
          </div>
          <Link to="/portal/finding-roots/clients" className="text-[11px] font-bold text-blue-600 hover:underline mt-3 flex items-center">
            View All Clients &rarr;
          </Link>
        </div>

        {/* Active Clients */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Active Clients</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-xl font-extrabold text-slate-900">78</span>
              <span className="text-[10px] text-emerald-600 font-bold">92.8% SLA Safe</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 leading-tight">
              Operating within normal contract and resource limits.
            </p>
          </div>
          <Link to="/portal/finding-roots/clients" className="text-[11px] font-bold text-emerald-600 hover:underline mt-3 flex items-center">
            View Active Clients &rarr;
          </Link>
        </div>

        {/* Total Users */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Users</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-xl font-extrabold text-slate-900">4,210</span>
              <span className="text-[10px] text-blue-600 font-bold">Ops &amp; Admins</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 leading-tight">
              Client Admins, Tech Operators, privileged personnel.
            </p>
          </div>
          <Link to="/portal/finding-roots/monitoring" className="text-[11px] font-bold text-blue-600 hover:underline mt-3 flex items-center">
            View All Users &rarr;
          </Link>
        </div>

        {/* Expiring Subscriptions (Amber Alert) */}
        <div className="bg-amber-50/50 p-3.5 rounded-xl border border-amber-200 shadow-xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-amber-700 tracking-wider">Expiring Subscriptions</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-xl font-extrabold text-amber-900">6</span>
              <span className="text-[10px] text-amber-700 font-bold">&lt;30 Days ($42K ARR)</span>
            </div>
            <p className="text-[11px] text-amber-800/80 mt-1 leading-tight">
              Renewal invoices drafted; sequences triggered.
            </p>
          </div>
          <Link to="/portal/finding-roots/subscriptions" className="text-[11px] font-bold text-amber-800 hover:underline mt-3 flex items-center">
            View Expiring &rarr;
          </Link>
        </div>

        {/* Pending Approvals */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Pending Approvals</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-xl font-extrabold text-slate-900">5</span>
              <span className="text-[10px] text-purple-600 font-bold">Quotas &amp; Upgrades</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 leading-tight">
              Seat expansions, API tier upgrades and custom exports.
            </p>
          </div>
          <Link to="/portal/finding-roots/clients" className="text-[11px] font-bold text-purple-600 hover:underline mt-3 flex items-center">
            Review Pending &rarr;
          </Link>
        </div>

        {/* Total Employees */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Employees</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-xl font-extrabold text-slate-900">68,420</span>
              <span className="text-[10px] text-emerald-600 font-bold">+1,240 W-o-W</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 leading-tight">
              Active workforce profiles managed inside daily tenant operations.
            </p>
          </div>
          <Link to="/portal/finding-roots/monitoring" className="text-[11px] font-bold text-emerald-600 hover:underline mt-3 flex items-center">
            View Employees &rarr;
          </Link>
        </div>

        {/* System Status */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">System Status</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-xl font-extrabold text-emerald-600">99.98%</span>
              <span className="text-[10px] text-slate-600 font-bold">18 Pods Green</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 leading-tight">
              Mesh latency: 26ms &bull; Zero P0/P1 incidents logged in 45 days.
            </p>
          </div>
          <Link to="/portal/finding-roots/maintenance" className="text-[11px] font-bold text-emerald-600 hover:underline mt-3 flex items-center">
            View System Health &rarr;
          </Link>
        </div>
      </div>

      {/* 5. WFMS CANONICAL MODULE MESH CONTROL */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600" />
              <span>WFMS Canonical Module Mesh Control</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Global capability registry across 9 core workforce domains. Changes here reflect instantaneously in client tenant feature flags.
            </p>
          </div>
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Global Override Status: 9 / 9 Active</span>
          </span>
        </div>

        {/* 9 Modules Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3 mt-4">
          {modules.map((m) => (
            <div
              key={m.id}
              className={`p-3 rounded-xl border transition-all text-center flex flex-col justify-between ${
                m.enabled
                  ? 'bg-slate-50/70 border-slate-200 hover:border-emerald-300'
                  : 'bg-slate-100/60 border-slate-200 opacity-60'
              }`}
            >
              <div>
                <p className="text-xs font-bold text-slate-900 leading-tight">{m.name}</p>
                <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{m.shortDesc}</p>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-slate-600 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {m.activeOrgs}/{m.totalOrgs} Orgs
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleModule(m.id)}
                  className={`w-7 h-4 rounded-full transition-colors relative flex items-center px-0.5 ${
                    m.enabled ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                  title={m.enabled ? 'Disable Module Globally' : 'Enable Module Globally'}
                >
                  <span
                    className={`w-3 h-3 rounded-full bg-white transition-transform ${
                      m.enabled ? 'translate-x-3' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. CLIENT ORGANIZATION FLEET MANAGEMENT TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Client Organization Fleet Management
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Real-time provision status, tenant administrators, employee counts, plan packages and immediate actions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search clients..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Plan filter */}
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="ALL">All Subscription Plans</option>
              <option value="Enterprise Plus">Enterprise Plus</option>
              <option value="Premium">Premium</option>
              <option value="Essential">Essential</option>
            </select>

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="ALL">All Statuses</option>
              <option value="active">Active</option>
              <option value="expiring">Expiring</option>
              <option value="upgrade">Upgrade Pending</option>
              <option value="suspended">Suspended</option>
            </select>

            <button
              onClick={() => setIsAddClientModalOpen(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Client</span>
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3">Client ID</th>
                <th className="px-4 py-3">Organization &amp; Domain</th>
                <th className="px-4 py-3">Tenant Administrator</th>
                <th className="px-4 py-3 text-right">Workforce Count</th>
                <th className="px-4 py-3">Assigned Plan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action Gate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredClients.map((client) => (
                <tr key={client.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-slate-700">
                    {client.id}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center space-x-2.5">
                      <div
                        className={`w-7 h-7 rounded-lg ${client.logoColor} text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-xs`}
                      >
                        {client.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{client.name}</p>
                        <p className="text-[11px] text-slate-400 font-mono">{client.domain}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 font-medium">
                    {client.adminName}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-slate-800">
                    {client.workforceCount.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                        client.plan === 'Enterprise Plus'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : client.plan === 'Premium'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {client.plan}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {client.status === 'Active' && (
                      <span className="inline-flex items-center space-x-1.5 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-[10px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>Active</span>
                      </span>
                    )}
                    {client.status === 'Expiring' && (
                      <span className="inline-flex items-center space-x-1.5 text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 text-[10px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                        <span>Expiring ({client.expiringInDays}d)</span>
                      </span>
                    )}
                    {client.status === 'Upgrade Pending' && (
                      <span className="inline-flex items-center space-x-1.5 text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200 text-[10px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        <span>Upgrade Pending</span>
                      </span>
                    )}
                    {client.status === 'Suspended' && (
                      <span className="inline-flex items-center space-x-1.5 text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 text-[10px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        <span>Suspended</span>
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => handleToggleClientStatus(client.id)}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded border transition-colors ${
                        client.status === 'Suspended'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200'
                      }`}
                    >
                      {client.status === 'Suspended' ? 'Reactivate' : 'Suspend'}
                    </button>
                    <Link
                      to="/portal/finding-roots/clients"
                      className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded text-[11px] font-semibold"
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-3.5 bg-slate-50/75 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Showing 1 to {filteredClients.length} of 84 client organizations</span>
          <div className="flex items-center space-x-1">
            <button className="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50">
              Previous
            </button>
            <button className="px-2.5 py-1 rounded border border-blue-500 bg-blue-50 text-blue-700 font-bold">
              1
            </button>
            <button className="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              2
            </button>
            <button className="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              3
            </button>
            <span className="px-1 text-slate-400">&hellip;</span>
            <button className="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              14
            </button>
            <button className="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              Next
            </button>
          </div>
        </div>
      </div>

      {/* 7. BOTTOM 3-COLUMN PANELS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel 1: Recent Platform Activity (Live Feed) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <span>Recent Platform Activity</span>
              </h4>
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                Live Feed
              </span>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              <div className="flex items-start space-x-2.5">
                <span className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-slate-800 font-semibold leading-tight">
                    New client registered: Nexus Omni Logistics
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">By Dr. C. A. &bull; 4 minutes ago</p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-slate-800 font-semibold leading-tight">
                    Subscription activated: Biologix Therapeutics
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Enterprise Plus &bull; 4 minutes ago</p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <span className="w-2 h-2 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-slate-800 font-semibold leading-tight">
                    Subscription expiring: Quantum Retail Ltd
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Renewal invoice queued &bull; 1 hour ago</p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <span className="w-2 h-2 rounded-full bg-purple-500 mt-1.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-slate-800 font-semibold leading-tight">
                    Admin account created: S. Jenkins
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Helios Fintech Global &bull; 2 hours ago</p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5">
                <span className="w-2 h-2 rounded-full bg-slate-500 mt-1.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-slate-800 font-semibold leading-tight">
                    Role permissions updated: Super Admin
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Security matrix synced &bull; 2 hours ago</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/portal/finding-roots/audit-logs"
              className="text-xs font-bold text-blue-600 hover:underline flex items-center justify-between"
            >
              <span>View All Activity</span>
              <span>&rarr;</span>
            </Link>
          </div>
        </div>

        {/* Panel 2: Alerts & Notifications (4 Critical) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Alerts &amp; Notifications</span>
              </h4>
              <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                4 Critical
              </span>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/80">
                <p className="font-bold text-amber-900">Subscriptions Expiring Soon</p>
                <p className="text-[11px] text-amber-700 mt-0.5">
                  Fintex Fintech &amp; Tentakin renewals before end of cycle.
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200/80">
                <p className="font-bold text-rose-900">Auth Threshold Exceeded</p>
                <p className="text-[11px] text-rose-700 mt-0.5">
                  IP 155.188.4.12: failed Super Admin subnet session.
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200/80">
                <p className="font-bold text-emerald-900">AP-South-1 Node Latency Resolved</p>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  Vanguard company inventory buffer &lt;2,500 employee seats.
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-200/80">
                <p className="font-bold text-blue-900">Pending Administrative Approvals</p>
                <p className="text-[11px] text-blue-700 mt-0.5">
                  5 organization tier upgrades awaiting Super Admin review.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/portal/finding-roots/monitoring"
              className="text-xs font-bold text-blue-600 hover:underline flex items-center justify-between"
            >
              <span>View All Alerts</span>
              <span>&rarr;</span>
            </Link>
          </div>
        </div>

        {/* Panel 3: Platform Usage & Analytics */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span>Platform Usage &amp; Analytics</span>
              </h4>
              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                Monthly
              </span>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-slate-600 font-medium">Active Client Fleet Ratio</span>
                  <span className="font-bold text-slate-900">78 / 84 Orgs (92.8%)</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: '92.8%' }} />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <p className="text-[11px] text-slate-500 font-medium mb-1">Plan Tier Distribution</p>
                <p className="font-bold text-slate-800 text-[11px]">
                  Enterprise 45% &bull; Premium 40% &bull; Essential 15%
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Active Module Adoption
                </p>

                <div>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="text-slate-600">Attendance &amp; Leave</span>
                    <span className="font-bold text-slate-800">90% (76/84)</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: '90%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="text-slate-600">People Management (Core)</span>
                    <span className="font-bold text-slate-800">94% (79/84)</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: '94%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="text-slate-600">Progress &amp; OKRs</span>
                    <span className="font-bold text-slate-800">72% (61/84)</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-purple-500 rounded-full" style={{ width: '72%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="text-slate-600">Exit &amp; Alumni Network</span>
                    <span className="font-bold text-slate-800">42% (35/84)</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full" style={{ width: '42%' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/portal/finding-roots/monitoring"
              className="text-xs font-bold text-blue-600 hover:underline flex items-center justify-between"
            >
              <span>View Analytics</span>
              <span>&rarr;</span>
            </Link>
          </div>
        </div>
      </div>

      {/* MODAL 1: ADD NEW CLIENT */}
      <Modal
        isOpen={isAddClientModalOpen}
        onClose={() => setIsAddClientModalOpen(false)}
        title="Onboard New Client Organization"
      >
        <form onSubmit={handleAddClientSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Organization Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Acme Corporation"
              value={newClientName}
              onChange={(e) => setNewClientName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Company Domain</label>
            <input
              type="text"
              placeholder="e.g. acmecorp.com"
              value={newClientDomain}
              onChange={(e) => setNewClientDomain(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tenant Administrator Name</label>
            <input
              type="text"
              placeholder="e.g. Rajesh Kumar"
              value={newClientAdmin}
              onChange={(e) => setNewClientAdmin(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Subscription Plan</label>
            <select
              value={newClientPlan}
              onChange={(e) => setNewClientPlan(e.target.value as any)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="Enterprise Plus">Enterprise Plus (All 9 Modules)</option>
              <option value="Premium">Premium (Core + Skills &amp; Alumni)</option>
              <option value="Essential">Essential (Directory + Attendance + Leave)</option>
            </select>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddClientModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm"
            >
              Provision Tenant DB &amp; Onboard
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: CREATE PLAN */}
      <Modal
        isOpen={isCreatePlanModalOpen}
        onClose={() => setIsCreatePlanModalOpen(false)}
        title="Create New Subscription Plan"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Plan Name *</label>
            <input
              type="text"
              defaultValue="Enterprise Scale"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Price ($) *</label>
            <input
              type="number"
              defaultValue="499"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Max Employee Limit</label>
            <input
              type="number"
              defaultValue="5000"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              onClick={() => setIsCreatePlanModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                alert('Plan drafted successfully!');
                setIsCreatePlanModalOpen(false);
              }}
              className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg"
            >
              Save Plan
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL 3: CREATE ADMIN USER */}
      <Modal
        isOpen={isCreateAdminModalOpen}
        onClose={() => setIsCreateAdminModalOpen(false)}
        title="Create Platform Administrator"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              placeholder="e.g. John Doe"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
            <input
              type="email"
              placeholder="e.g. admin.new@findingroots.com"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Role *</label>
            <select className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="FR_ADMIN">Admin (use, view, edit, maintain)</option>
              <option value="FR_TECH_LOGIN">Tech Login (use, view, edit, change, maintain, store, backup)</option>
              <option value="FR_HR">HR (use, view, assign / delegate)</option>
              <option value="FR_SUPER_ADMIN">Super Admin (full powers)</option>
            </select>
          </div>
          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              onClick={() => setIsCreateAdminModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                alert('Administrator account created!');
                setIsCreateAdminModalOpen(false);
              }}
              className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg"
            >
              Create Account
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
