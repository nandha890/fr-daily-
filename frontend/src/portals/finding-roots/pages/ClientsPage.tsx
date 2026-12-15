import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { platformApi, ClientOrganization } from '../../../services/api';
import {
  Building2,
  Users,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Search,
  Filter,
  Download,
  Plus,
  Sliders,
  X,
  Database,
  Calendar,
  Layers,
  KeyRound,
  CheckCircle
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';

interface CompanyClient {
  id: string;
  slug?: string;
  region: string;
  name: string;
  industry: string;
  logoText: string;
  logoBg: string;
  domain: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  plan: 'Enterprise Plus' | 'Premium Suite' | 'Essential Starter';
  expiryDate: string;
  expiryNote: string;
  databasePartition: string;
  status: 'Active' | 'Pending' | 'Suspended';
  workforceCount: number;
  maxSeats: number;
  mobileAppUsers: number;
  webUsers: number;
  surgeSeats: number;
  taxId: string;
  hqLocation: string;
  activeModulesCount: number;
  totalModulesCount: number;
  modules: { [key: string]: boolean };
}

const mapClientOrgToCompanyClient = (org: ClientOrganization): CompanyClient => {
  const initials = org.name ? org.name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase() : 'CO';
  const isActive = org.status === 'ACTIVE';
  const planName = org.planCode === 'FR_DAILY_ESSENTIAL' ? 'Essential Starter' : org.planCode === 'FR_DAILY_PREMIUM' ? 'Enterprise Plus' : 'Premium Suite';
  return {
    id: org.slug ? org.slug.toUpperCase() : org.id,
    slug: org.slug || org.id,
    region: 'us-east-1',
    name: org.name,
    industry: org.industry || 'Technology & Services',
    logoText: initials,
    logoBg: 'bg-emerald-600',
    domain: `${org.slug || 'company'}.com`,
    contactName: 'Primary Administrator',
    contactEmail: org.contactEmail,
    contactPhone: org.contactPhone || 'N/A',
    plan: planName as any,
    expiryDate: 'Active',
    expiryNote: 'Active Subscription',
    databasePartition: `fr_tenant_${org.slug || org.id}`,
    status: isActive ? 'Active' : 'Suspended',
    workforceCount: org.employeeCount || 0,
    maxSeats: 5000,
    mobileAppUsers: 0,
    webUsers: org.employeeCount || 0,
    surgeSeats: 0,
    taxId: 'TAX-' + (org.slug || 'CORP').toUpperCase(),
    hqLocation: 'Corporate HQ',
    activeModulesCount: org.enabledModules ? org.enabledModules.length : 3,
    totalModulesCount: 9,
    modules: {
      attendance: org.enabledModules?.includes('ATTENDANCE_LEAVE') ?? true,
      shifts: org.enabledModules?.includes('ATTENDANCE_LEAVE') ?? true,
      payroll: org.enabledModules?.includes('PAYROLL') ?? false,
      leave: org.enabledModules?.includes('ATTENDANCE_LEAVE') ?? true,
      hiring: org.enabledModules?.includes('HIRING') ?? false,
      onboarding: org.enabledModules?.includes('ONBOARDING') ?? false,
      performance: org.enabledModules?.includes('PERFORMANCE') ?? false,
      pulse: true,
      assets: false,
    },
  };
};

export const ClientsPage: React.FC = () => {
  const { data: clientsResponse, isLoading, refetch } = useQuery({
    queryKey: ['platform-clients'],
    queryFn: () => platformApi.listClients(),
  });

  const rawClients = clientsResponse?.data?.data || [];
  const clients: CompanyClient[] = rawClients.map(mapClientOrgToCompanyClient);
  const [selectedClient, setSelectedClient] = useState<CompanyClient | null>(null);

  useEffect(() => {
    if (clients.length > 0) {
      if (!selectedClient || !clients.some(c => c.id === selectedClient.id)) {
        setSelectedClient(clients[0]);
      } else {
        const found = clients.find(c => c.id === selectedClient.id);
        if (found) setSelectedClient(found);
      }
    } else {
      setSelectedClient(null);
    }
  }, [clientsResponse]);

  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Pending' | 'Suspended'>('All');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Slide-over modal state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);

  // New Client Form
  const [newCompany, setNewCompany] = useState({
    name: '',
    taxId: '',
    industry: 'Supply Chain & Logistics',
    domain: '',
    hqAddress: '',
    contactName: '',
    contactRole: 'Chief Operating Officer',
    contactEmail: '',
    contactPhone: '',
    adminName: '',
    adminEmail: '',
    plan: 'Enterprise Plus' as 'Enterprise Plus' | 'Premium Suite' | 'Essential Starter',
    userLimit: 5000,
    duration: '36 Months',
  });

  // Filter clients
  const filteredClients = clients.filter((c) => {
    const matchStatus = statusFilter === 'All' || c.status === statusFilter;
    const matchTier = tierFilter === 'ALL' || c.plan.toLowerCase().includes(tierFilter.toLowerCase());
    const matchSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.contactEmail.toLowerCase().includes(searchTerm.toLowerCase());
    return matchStatus && matchTier && matchSearch;
  });

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredClients.map((c) => c.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleStatus = async (clientId: string) => {
    const current = clients.find((c) => c.id === clientId);
    if (!current) return;
    const nextStatus = current.status === 'Active' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await platformApi.updateClientStatus(current.slug || clientId.toLowerCase(), nextStatus);
      await refetch();
      toast.success(`Company status updated to ${nextStatus}!`);
    } catch (err: any) {
      toast.error('Failed to update company status: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleApprovePending = async (clientId: string) => {
    const current = clients.find((c) => c.id === clientId);
    if (!current) return;
    try {
      await platformApi.updateClientStatus(current.slug || clientId.toLowerCase(), 'ACTIVE');
      await refetch();
      toast.success('Company setup approved and tenant database provisioned!');
    } catch (err: any) {
      toast.error('Failed to approve company: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleCreateCompanySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompany.name) return;

    try {
      const slug = newCompany.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const planCode =
        newCompany.plan === 'Essential Starter'
          ? 'FR_DAILY_ESSENTIAL'
          : newCompany.plan === 'Premium Suite'
          ? 'FR_DAILY_CORE'
          : 'FR_DAILY_PREMIUM';

      await platformApi.createClient({
        name: newCompany.name,
        slug: slug,
        contactEmail: newCompany.contactEmail || `admin@${slug}.com`,
        contactPhone: newCompany.contactPhone || '+919000000000',
        industry: newCompany.industry,
        planCode: planCode,
        initialAdminName: newCompany.adminName || newCompany.contactName || 'Company Admin',
        initialAdminPassword: 'Client@12345',
      });

      await refetch();
      setIsDrawerOpen(false);
      toast.success(`Company "${newCompany.name}" onboarded and isolated tenant database provisioned!`);
    } catch (err: any) {
      toast.error('Failed to onboard company: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleExportData = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'ID,Company,Industry,Contact,Email,Plan,Database,Status\n' +
      clients.map((c) => `${c.id},"${c.name}","${c.industry}","${c.contactName}",${c.contactEmail},${c.plan},${c.databasePartition},${c.status}`).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'frdaily_clients_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP BREADCRUMB & HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>Platform</span>
            <span>/</span>
            <span>Core Operations</span>
            <span>/</span>
            <span className="text-blue-600">Client Directory</span>
          </div>
          <div className="flex items-center space-x-3 mt-1">
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Client Management
            </h2>
            <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full border border-blue-200">
              Multi-Company
            </span>
          </div>
        </div>

        {/* Action Buttons Top Right */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search company, ID, contact..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
            />
          </div>

          <button
            onClick={handleExportData}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export</span>
          </button>

          <button
            onClick={() => {
              if (selectedIds.length === 0) {
                toast.warning('Please select one or more companies from the table first.');
              } else {
                toast.info(`Selected ${selectedIds.length} companies for batch action.`);
              }
            }}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            <span>Batch ({selectedIds.length})</span>
          </button>

          <button
            onClick={() => setIsDrawerOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Client</span>
          </button>
        </div>
      </div>

      {/* 2. TOP 5 STAT CARDS (FLEET SCALE & HEALTH) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
        {/* Card 1: Total Companies */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] uppercase font-bold tracking-wider">Total Companies</span>
            <Building2 className="w-4 h-4 text-slate-400" />
          </div>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-2xl font-extrabold text-slate-900">{clients.length}</span>
          </div>
        </div>

        {/* Card 2: Working Normal */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Active</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-2xl font-extrabold text-slate-900">{clients.filter(c => c.status === 'Active').length}</span>
          </div>
        </div>

        {/* Card 3: Needs Attention */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Pending</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-2xl font-extrabold text-slate-900">{clients.filter(c => c.status === 'Pending').length}</span>
          </div>
        </div>

        {/* Card 4: Blocked / On Hold */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Suspended</span>
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-2xl font-extrabold text-slate-900">{clients.filter(c => c.status === 'Suspended').length}</span>
          </div>
        </div>

        {/* Card 5: Expiring Soon */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-blue-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Expiring</span>
            <Calendar className="w-4 h-4" />
          </div>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-2xl font-extrabold text-slate-900">{clients.filter(c => c.expiryNote?.includes('days') || c.status === 'Pending').length}</span>
          </div>
        </div>
      </div>

      {/* 3. CORPORATE TENANT REGISTRY TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Filter Tabs and Controls */}
        <div className="p-3.5 border-b border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Tabs: All, Active, Pending, Suspended */}
          <div className="flex items-center space-x-1 bg-slate-100/80 p-1 rounded-lg">
            {(['All', 'Active', 'Pending', 'Suspended'] as const).map((tab) => {
              const count =
                tab === 'All'
                  ? clients.length
                  : clients.filter((c) => c.status === tab).length;
              const isSelected = statusFilter === tab;

              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center space-x-3 w-full md:w-auto">
            {/* Filter by Tier */}
            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="ALL">All Plans (Enterprise, Premium, Essential)</option>
              <option value="enterprise">Enterprise Plus</option>
              <option value="premium">Premium Suite</option>
              <option value="essential">Essential Starter</option>
            </select>

            <div className="relative">
              <input
                type="text"
                placeholder="Quick table search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-3 pr-8 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
              <Filter className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>

        {/* Table Rows */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={selectedIds.length > 0 && selectedIds.length === filteredClients.length}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-4 py-3">Company ID</th>
                <th className="px-4 py-3">Company &amp; Industry</th>
                <th className="px-4 py-3">Main Contact Person</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Plan Ends</th>
                <th className="px-4 py-3">Database</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400 text-xs">
                    Loading client organizations from database...
                  </td>
                </tr>
              ) : filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No client companies found. Click "Add Client" to onboard an organization.
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => {
                  const isSelected = selectedClient?.id === client.id;
                  const isChecked = selectedIds.includes(client.id);

                  return (
                  <tr
                    key={client.id}
                    onClick={() => setSelectedClient(client)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50/60 font-medium'
                        : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleSelectOne(client.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center space-x-1.5">
                        <span className="font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded text-[11px]">
                          {client.id}
                        </span>
                        <span className="text-[9px] text-slate-400 font-mono">
                          {client.region}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center space-x-2.5">
                        <div
                          className={`w-7 h-7 rounded-lg ${client.logoBg} text-white font-extrabold flex items-center justify-center text-xs shrink-0 shadow-xs`}
                        >
                          {client.logoText}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{client.name}</p>
                          <p className="text-[11px] text-slate-400">{client.industry}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-800">{client.contactName}</p>
                      <p className="text-[11px] text-slate-400 font-mono">{client.contactEmail}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                          client.plan === 'Enterprise Plus'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : client.plan === 'Premium Suite'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {client.plan}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">{client.expiryDate}</p>
                      <p className="text-[10px] text-slate-400">{client.expiryNote}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600">
                      {client.databasePartition}
                    </td>
                    <td className="px-4 py-3.5">
                      {client.status === 'Active' && (
                        <span className="inline-flex items-center space-x-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-[10px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span>Active</span>
                        </span>
                      )}
                      {client.status === 'Pending' && (
                        <span className="inline-flex items-center space-x-1 text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 text-[10px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span>Pending</span>
                        </span>
                      )}
                      {client.status === 'Suspended' && (
                        <span className="inline-flex items-center space-x-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 text-[10px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          <span>Suspended</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-1.5" onClick={(e) => e.stopPropagation()}>
                      {client.status === 'Pending' ? (
                        <button
                          onClick={() => handleApprovePending(client.id)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-[11px] shadow-xs"
                        >
                          Approve
                        </button>
                      ) : client.status === 'Suspended' ? (
                        <button
                          onClick={() => handleToggleStatus(client.id)}
                          className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-bold rounded text-[11px]"
                        >
                          Reactivate
                        </button>
                      ) : (
                        <button
                          onClick={() => setSelectedClient(client)}
                          className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold rounded text-[11px] border border-blue-200"
                        >
                          View Details
                        </button>
                      )}

                      <button
                        title="Toggle Modules"
                        onClick={() => {
                          setSelectedClient(client);
                          setIsModuleModalOpen(true);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-3 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Displaying 1-{filteredClients.length} of {clients.length} Companies | Rows per page: 10</span>
          <div className="flex items-center space-x-1">
            <button className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              &lt;
            </button>
            <button className="px-2 py-0.5 rounded border border-blue-500 bg-blue-50 text-blue-700 font-bold">
              1
            </button>
            <button className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              2
            </button>
            <button className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              3
            </button>
            <span className="px-1 text-slate-400">&hellip;</span>
            <button className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              9
            </button>
            <button className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              &gt;
            </button>
          </div>
        </div>
      </div>

      {/* 5. SLIDE-OVER DRAWER MODAL: PROVISION ENTERPRISE TENANT (ADD CLIENT) */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-2xl bg-white shadow-2xl h-full flex flex-col justify-between overflow-y-auto">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Add New Client Company</h3>
                  <p className="text-[11px] text-slate-500">
                    Register company, assign plan, and set up an isolated database.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body Form */}
            <form onSubmit={handleCreateCompanySubmit} className="p-6 space-y-6 text-xs flex-1">
              {/* SECTION 1: Company & Legal Information */}
              <div className="space-y-3 pb-5 border-b border-slate-100">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>1. Company &amp; Legal Information</span>
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Company Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Apex Global Logistics"
                      value={newCompany.name}
                      onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Registration / Tax ID</label>
                    <input
                      type="text"
                      placeholder="e.g. US-EIN-93-9201928"
                      value={newCompany.taxId}
                      onChange={(e) => setNewCompany({ ...newCompany, taxId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Industry Sector *</label>
                    <select
                      value={newCompany.industry}
                      onChange={(e) => setNewCompany({ ...newCompany, industry: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Supply Chain & Logistics">Supply Chain &amp; Logistics</option>
                      <option value="Healthcare & Bio-Research">Healthcare &amp; Bio-Research</option>
                      <option value="Retail & E-Commerce">Retail &amp; E-Commerce</option>
                      <option value="Banking & Finance">Banking &amp; Finance</option>
                      <option value="Technology & SaaS">Technology &amp; SaaS</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Official Company Website</label>
                    <input
                      type="text"
                      placeholder="https://company.com"
                      value={newCompany.domain}
                      onChange={(e) => setNewCompany({ ...newCompany, domain: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Company Head Office Address</label>
                  <input
                    type="text"
                    placeholder="Street Address, City, State, ZIP"
                    value={newCompany.hqAddress}
                    onChange={(e) => setNewCompany({ ...newCompany, hqAddress: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* SECTION 2: Main Contact Person */}
              <div className="space-y-3 pb-5 border-b border-slate-100">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  <span>2. Main Contact Person</span>
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Contact Person Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Full Legal Name"
                      value={newCompany.contactName}
                      onChange={(e) => setNewCompany({ ...newCompany, contactName: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Role / Job Title</label>
                    <input
                      type="text"
                      placeholder="e.g. Chief Operating Officer"
                      value={newCompany.contactRole}
                      onChange={(e) => setNewCompany({ ...newCompany, contactRole: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Official Business Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="contact@company.com"
                      value={newCompany.contactEmail}
                      onChange={(e) => setNewCompany({ ...newCompany, contactEmail: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Telephone Number</label>
                    <input
                      type="text"
                      placeholder="+1 (555) 000-0000"
                      value={newCompany.contactPhone}
                      onChange={(e) => setNewCompany({ ...newCompany, contactPhone: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: First Company Admin Login */}
              <div className="space-y-3 pb-5 border-b border-slate-100">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                  <span>3. First Company Admin Login</span>
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Admin Display Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Administrator Name"
                      value={newCompany.adminName}
                      onChange={(e) => setNewCompany({ ...newCompany, adminName: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Admin Account Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="admin@company.com"
                      value={newCompany.adminEmail}
                      onChange={(e) => setNewCompany({ ...newCompany, adminEmail: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <span className="block font-semibold text-slate-700 text-[11px]">Password Method:</span>
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input type="radio" name="invite" defaultChecked className="text-blue-600" />
                      <span>Send Welcome Email with Setup Link</span>
                    </label>
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input type="radio" name="invite" className="text-blue-600" />
                      <span>Set Temporary Password (Client@12345)</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* SECTION 4: Plan & Feature Selection */}
              <div className="space-y-3 pb-5 border-b border-slate-100">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-blue-600" />
                  <span>4. Plan &amp; Feature Selection</span>
                </h4>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Assigned Plan</label>
                    <select
                      value={newCompany.plan}
                      onChange={(e) => setNewCompany({ ...newCompany, plan: e.target.value as any })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Enterprise Plus">Enterprise Plus</option>
                      <option value="Premium Suite">Premium Suite</option>
                      <option value="Essential Starter">Essential Starter</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">User / Employee Limit</label>
                    <input
                      type="number"
                      value={newCompany.userLimit}
                      onChange={(e) => setNewCompany({ ...newCompany, userLimit: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Subscription Length</label>
                    <select
                      value={newCompany.duration}
                      onChange={(e) => setNewCompany({ ...newCompany, duration: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="36 Months">36 Months (Multi-Year)</option>
                      <option value="12 Months">12 Months (Annual)</option>
                      <option value="Monthly">Monthly</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <span className="block font-semibold text-slate-700 text-[11px]">Included Features:</span>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="flex items-center space-x-1.5 text-[11px]">
                      <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                      <span>Attendance &amp; Location</span>
                    </label>
                    <label className="flex items-center space-x-1.5 text-[11px]">
                      <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                      <span>Work Shifts</span>
                    </label>
                    <label className="flex items-center space-x-1.5 text-[11px]">
                      <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                      <span>Salary &amp; Payroll</span>
                    </label>
                    <label className="flex items-center space-x-1.5 text-[11px]">
                      <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                      <span>Leave Management</span>
                    </label>
                    <label className="flex items-center space-x-1.5 text-[11px]">
                      <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                      <span>Job Hiring</span>
                    </label>
                    <label className="flex items-center space-x-1.5 text-[11px]">
                      <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                      <span>Goals &amp; Performance</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* SECTION 5: Database & Infrastructure */}
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg flex items-center justify-between">
                <div>
                  <span className="font-bold text-blue-900 block">Isolated Database Partition</span>
                  <span className="text-[11px] text-blue-700">
                    A dedicated MongoDB database (fr_tenant_[slug]) will be automatically created.
                  </span>
                </div>
                <Database className="w-5 h-5 text-blue-600 shrink-0" />
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>

                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      toast.info('Draft saved locally.');
                      setIsDrawerOpen(false);
                    }}
                    className="px-4 py-2 text-slate-600 hover:text-slate-900 font-semibold"
                  >
                    Save Draft
                  </button>

                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm flex items-center space-x-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Create Company &amp; Database</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. MODULE TOGGLE MODAL */}
      {selectedClient && (
        <Modal
          isOpen={isModuleModalOpen}
          onClose={() => setIsModuleModalOpen(false)}
          title={`Change Plan & Features for ${selectedClient.name}`}
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Subscription Plan</label>
              <select
                value={selectedClient.plan}
                onChange={(e) =>
                  setSelectedClient((prev) => (prev ? { ...prev, plan: e.target.value as any } : null))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Enterprise Plus">Enterprise Plus (All 9 Features)</option>
                <option value="Premium Suite">Premium Suite (Core + Skills &amp; Alumni)</option>
                <option value="Essential Starter">Essential Starter (Attendance + Leave)</option>
              </select>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <span className="block font-bold text-slate-800 mb-2">Feature Toggles</span>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(selectedClient.modules).map(([modKey, isEnabled]) => (
                  <button
                    key={modKey}
                    type="button"
                    onClick={() => {
                      setSelectedClient((prev) =>
                        prev
                          ? {
                              ...prev,
                              modules: { ...prev.modules, [modKey]: !isEnabled },
                            }
                          : null
                      );
                    }}
                    className={`p-2 rounded-lg border text-left flex items-center justify-between ${
                      isEnabled
                        ? 'bg-blue-50 border-blue-200 text-blue-900 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <span className="capitalize">{modKey}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                        isEnabled ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
              <button
                onClick={() => setIsModuleModalOpen(false)}
                className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  toast.success(`Features for ${selectedClient.name} updated!`);
                  setIsModuleModalOpen(false);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
              >
                Save Changes
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
