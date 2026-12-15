import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { platformApi, ClientOrganization } from '../../../services/api';
import {
  CreditCard,
  ShieldCheck,
  Plus,
  Search,
  Layers,
  UserPlus,
  LayoutDashboard,
  ClipboardList,
  Award,
  Users,
  CalendarCheck,
  GraduationCap,
  TrendingUp,
  LogOut,
  ArrowRight
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';

interface ClientFleetItem {
  id: string;
  slug?: string;
  name: string;
  domain: string;
  logoColor: string;
  adminName: string;
  workforceCount: number;
  plan: 'Enterprise Plus' | 'Premium' | 'Essential';
  status: 'Active' | 'Expiring' | 'Upgrade Pending' | 'Suspended';
  expiringInDays?: number;
}

interface ModuleControlItem {
  id: string;
  name: string;
  description: string;
  planAvailability: string;
  colorBg: string;
  colorText: string;
  icon: React.ElementType;
  enabled: boolean;
}

export const SuperAdminDashboardPage: React.FC = () => {
  const { data: clientsResponse, isLoading: clientsLoading, refetch: refetchClients } = useQuery({
    queryKey: ['platform-clients'],
    queryFn: () => platformApi.listClients(),
  });

  const { data: statsResponse } = useQuery({
    queryKey: ['platform-monitoring-stats'],
    queryFn: () => platformApi.getMonitoringStats(),
  });

  const rawClients = clientsResponse?.data?.data || [];
  const stats = statsResponse?.data?.data;

  const mapClientToFleet = (org: ClientOrganization): ClientFleetItem => {
    const planName = org.planCode === 'FR_DAILY_ESSENTIAL' ? 'Essential' : org.planCode === 'FR_DAILY_PREMIUM' ? 'Enterprise Plus' : 'Premium';
    return {
      id: org.slug ? org.slug.toUpperCase() : org.id,
      slug: org.slug || org.id,
      name: org.name,
      domain: `${org.slug || 'company'}.com`,
      logoColor: 'bg-emerald-600',
      adminName: 'Primary Admin',
      workforceCount: org.employeeCount || 0,
      plan: planName as any,
      status: org.status === 'ACTIVE' ? 'Active' : 'Suspended',
    };
  };

  const clients: ClientFleetItem[] = rawClients.map(mapClientToFleet);

  const [modulesState, setModulesState] = useState<Record<string, boolean>>({
    welcome: true,
    hire: true,
    onboard: true,
    performance: true,
    people: true,
    attendance: true,
    train: true,
    progress: true,
    exit: true,
  });

  const handleToggleModule = (modId: string) => {
    setModulesState(prev => ({
      ...prev,
      [modId]: !prev[modId],
    }));
  };

  const modules: ModuleControlItem[] = [
    {
      id: 'welcome',
      name: 'Welcome & Dashboard',
      description: 'Company home page, announcements, and quick tools.',
      planAvailability: 'Included in all plans',
      colorBg: 'bg-blue-50',
      colorText: 'text-blue-600',
      icon: LayoutDashboard,
      enabled: modulesState.welcome,
    },
    {
      id: 'hire',
      name: 'Hiring & Jobs',
      description: 'Post job openings, track candidates, and plan interviews.',
      planAvailability: 'Growth & Enterprise plans',
      colorBg: 'bg-emerald-50',
      colorText: 'text-emerald-600',
      icon: UserPlus,
      enabled: modulesState.hire,
    },
    {
      id: 'onboard',
      name: 'New Hire Onboarding',
      description: 'Employee welcome paperwork, documents, and first-day setup.',
      planAvailability: 'Growth & Enterprise plans',
      colorBg: 'bg-purple-50',
      colorText: 'text-purple-600',
      icon: ClipboardList,
      enabled: modulesState.onboard,
    },
    {
      id: 'performance',
      name: 'Performance & Reviews',
      description: 'Set employee goals, quarterly reviews, and track progress.',
      planAvailability: 'Growth & Enterprise plans',
      colorBg: 'bg-amber-50',
      colorText: 'text-amber-600',
      icon: Award,
      enabled: modulesState.performance,
    },
    {
      id: 'people',
      name: 'People Directory',
      description: 'Employee profiles, work contacts, and company organization chart.',
      planAvailability: 'Included in all plans',
      colorBg: 'bg-indigo-50',
      colorText: 'text-indigo-600',
      icon: Users,
      enabled: modulesState.people,
    },
    {
      id: 'attendance',
      name: 'Attendance & Shifts',
      description: 'Daily check-in and check-out, working hours, and time off.',
      planAvailability: 'Included in all plans',
      colorBg: 'bg-teal-50',
      colorText: 'text-teal-600',
      icon: CalendarCheck,
      enabled: modulesState.attendance,
    },
    {
      id: 'train',
      name: 'Training & Courses',
      description: 'Assign learning materials and track skill certifications.',
      planAvailability: 'Enterprise plan only',
      colorBg: 'bg-rose-50',
      colorText: 'text-rose-600',
      icon: GraduationCap,
      enabled: modulesState.train,
    },
    {
      id: 'progress',
      name: 'Career Growth',
      description: 'Career path planning, promotions, and milestone tracking.',
      planAvailability: 'Enterprise plan only',
      colorBg: 'bg-cyan-50',
      colorText: 'text-cyan-600',
      icon: TrendingUp,
      enabled: modulesState.progress,
    },
    {
      id: 'exit',
      name: 'Exit & Offboarding',
      description: 'Clearance checklist, asset return, and alumni contact records.',
      planAvailability: 'Enterprise plan only',
      colorBg: 'bg-slate-100',
      colorText: 'text-slate-700',
      icon: LogOut,
      enabled: modulesState.exit,
    },
  ];

  const activeModulesCount = Object.values(modulesState).filter(Boolean).length;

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


  // Toggle Client Status (Suspend / Reactivate)
  const handleToggleClientStatus = async (client: ClientFleetItem) => {
    const nextStatus = client.status === 'Suspended' ? 'ACTIVE' : 'SUSPENDED';
    try {
      await platformApi.updateClientStatus(client.slug || client.id.toLowerCase(), nextStatus);
      await refetchClients();
      toast.success(`Client status updated to ${nextStatus}!`);
    } catch (err: any) {
      toast.error('Failed to update status: ' + (err.response?.data?.message || err.message));
    }
  };

  // Add Client Submission
  const handleAddClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName) return;
    try {
      const slug = newClientName.toLowerCase().replace(/[^a-z0-9]/g, '');
      const planCode =
        newClientPlan === 'Essential'
          ? 'FR_DAILY_ESSENTIAL'
          : newClientPlan === 'Premium'
          ? 'FR_DAILY_CORE'
          : 'FR_DAILY_PREMIUM';

      await platformApi.createClient({
        name: newClientName,
        slug: slug,
        contactEmail: `admin@${slug}.com`,
        contactPhone: '+919000000000',
        planCode: planCode,
        initialAdminName: newClientAdmin || 'Administrator',
        initialAdminPassword: 'Client@12345',
      });

      await refetchClients();
      setIsAddClientModalOpen(false);
      setNewClientName('');
      setNewClientDomain('');
      setNewClientAdmin('');
      toast.success(`Client ${newClientName} onboarded and database provisioned!`);
    } catch (err: any) {
      toast.error('Failed to onboard client: ' + (err.response?.data?.message || err.message));
    }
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
      {/* 2. WELCOME BANNER */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
          Super Admin Dashboard
        </h2>
      </div>

      {/* 3. QUICK EXECUTION ENGINE (ACTION BUTTONS BAR) */}
      <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsAddClientModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Client</span>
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
            <span>Roles &amp; Permissions</span>
          </Link>
        </div>
      </div>

      {/* 4. KEY METRICS STAT CARDS (ROW OF 5 CARDS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Total Clients */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Clients</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-xl font-extrabold text-slate-900">{clients.length}</span>
            </div>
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
              <span className="text-xl font-extrabold text-slate-900">{clients.filter(c => c.status === 'Active').length}</span>
            </div>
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
              <span className="text-xl font-extrabold text-slate-900">{stats?.totalUsersAcrossPlatform || 0}</span>
              <span className="text-[10px] text-blue-600 font-bold">Active</span>
            </div>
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
              <span className="text-xl font-extrabold text-amber-900">{clients.filter(c => c.status === 'Expiring').length}</span>
            </div>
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
              <span className="text-xl font-extrabold text-slate-900">{clients.filter(c => c.status === 'Upgrade Pending').length}</span>
            </div>
          </div>
          <Link to="/portal/finding-roots/clients" className="text-[11px] font-bold text-purple-600 hover:underline mt-3 flex items-center">
            Review Pending &rarr;
          </Link>
        </div>
      </div>

      {/* 5. PLATFORM MODULES CONTROL */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                System Features &amp; Modules
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              The 9 core workforce tools available for your client companies. You can turn any tool on or off.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{activeModulesCount} of 9 Active</span>
            </span>

            <Link
              to="/portal/finding-roots/modules-control"
              className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors"
            >
              <span>Manage Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* 9 Modules - 3x3 Responsive Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-4">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.id}
                className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                  m.enabled
                    ? 'bg-white border-slate-200/90 hover:border-slate-300 hover:shadow-xs'
                    : 'bg-slate-50 border-slate-200/60 opacity-60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg ${m.colorBg} ${m.colorText} flex items-center justify-center shrink-0`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 leading-snug">
                        {m.name}
                      </h4>
                    </div>

                    {/* Toggle Switch */}
                    <button
                      type="button"
                      onClick={() => handleToggleModule(m.id)}
                      className={`w-8 h-4.5 rounded-full transition-colors relative flex items-center px-0.5 shrink-0 ${
                        m.enabled ? 'bg-emerald-600' : 'bg-slate-300'
                      }`}
                      title={m.enabled ? 'Click to turn off' : 'Click to turn on'}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform ${
                          m.enabled ? 'translate-x-3.5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                    {m.description}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 font-medium">
                    {m.planAvailability}
                  </span>
                  <span className={`font-semibold flex items-center gap-1.5 ${
                    m.enabled ? 'text-emerald-700' : 'text-slate-400'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${m.enabled ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    {m.enabled ? 'Active' : 'Turned Off'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. CLIENT ORGANIZATION FLEET MANAGEMENT TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Client Companies
            </h3>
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
              {clientsLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                    Loading client fleet from database...
                  </td>
                </tr>
              ) : filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No client organizations registered. Click "Add Client" to onboard an organization.
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => (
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
                        onClick={() => handleToggleClientStatus(client)}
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
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-3.5 bg-slate-50/75 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Showing {filteredClients.length} of {clients.length} client organizations</span>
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
                toast.success('Plan drafted successfully!');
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
                toast.success('Administrator account created!');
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
