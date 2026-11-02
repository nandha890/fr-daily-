import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Plus,
  AlertTriangle,
  ToggleLeft,
  ToggleRight,
  Settings,
} from 'lucide-react';
import { platformApi, ClientOrganization } from '../../../services/api';
import { Badge } from '../../../components/common/Badge';
import { Modal } from '../../../components/common/Modal';

export const ClientsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedClientForModules, setSelectedClientForModules] = useState<ClientOrganization | null>(null);

  // Form State for New Client
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    contactEmail: '',
    contactPhone: '',
    industry: 'Technology',
    employeeCount: 25,
    planCode: 'FR_DAILY_CORE',
    initialAdminPassword: 'Client@12345',
  });

  const { data: clientsResponse, isLoading } = useQuery({
    queryKey: ['platform-clients'],
    queryFn: () => platformApi.listClients(),
  });

  const clients = clientsResponse?.data?.data || [];

  const createMutation = useMutation({
    mutationFn: (newClient: any) => platformApi.createClient(newClient),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-clients'] });
      setIsAddModalOpen(false);
      setFormData({
        name: '',
        slug: '',
        contactEmail: '',
        contactPhone: '',
        industry: 'Technology',
        employeeCount: 25,
        planCode: 'FR_DAILY_CORE',
        initialAdminPassword: 'Client@12345',
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      platformApi.updateClientStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-clients'] });
    },
  });

  const toggleModuleMutation = useMutation({
    mutationFn: ({ id, moduleType, enabled }: { id: string; moduleType: string; enabled: boolean }) =>
      platformApi.toggleModule(id, moduleType, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-clients'] });
    },
  });

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    const autoSlug = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    setFormData((prev) => ({ ...prev, name, slug: autoSlug }));
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const availableModules = [
    { key: 'WELCOME', name: 'Welcome & Announcements' },
    { key: 'PEOPLE', name: 'People & Org Structure' },
    { key: 'ATTENDANCE_LEAVE', name: 'Attendance & Leaves' },
    { key: 'TASK_MANAGEMENT', name: 'Task Management' },
    { key: 'PERFORMANCE', name: 'Performance & OKRs' },
    { key: 'PAYROLL', name: 'Payroll Management' },
    { key: 'HIRING', name: 'Hire & Requisitions' },
    { key: 'ONBOARDING', name: 'Onboarding & Checklist' },
    { key: 'TRAIN_ACCELERATE', name: 'Train & Accelerate' },
    { key: 'PROGRESS', name: 'Milestones & Progress' },
    { key: 'EXIT_ALUMNI', name: 'Exit & Alumni Network' },
  ];

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Client Organizations</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage client tenants, provision dedicated isolated MongoDB databases, and configure subscriptions.
          </p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="fr-btn-primary text-xs gap-2"
        >
          <Plus className="h-4 w-4" /> Onboard New Client
        </button>
      </div>

      {/* Clients Table Card */}
      <div className="fr-card overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading client organizations...</div>
        ) : clients.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <Building2 className="h-8 w-8 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold">No client organizations onboarded yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Organization</th>
                  <th className="px-5 py-3.5">Tenant Slug</th>
                  <th className="px-5 py-3.5">Subscription Plan</th>
                  <th className="px-5 py-3.5">Employees</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((client) => (
                  <tr key={client.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{client.name}</div>
                      <div className="text-[11px] text-slate-400">{client.contactEmail}</div>
                    </td>
                    <td className="px-5 py-4">
                      <code className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[11px] border border-slate-200">
                        {client.slug}
                      </code>
                    </td>
                    <td className="px-5 py-4">
                      <Badge
                        variant={
                          client.planCode.includes('PREMIUM')
                            ? 'indigo'
                            : client.planCode.includes('CORE')
                            ? 'blue'
                            : 'emerald'
                        }
                      >
                        {client.planCode.replace('FR_DAILY_', '')}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-700">
                      {client.employeeCount} staff
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={client.status === 'ACTIVE' ? 'emerald' : 'rose'}>
                        {client.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-right space-x-2">
                      <button
                        onClick={() => setSelectedClientForModules(client)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 transition-colors"
                      >
                        <Settings className="h-3 w-3" /> Modules
                      </button>
                      <button
                        onClick={() =>
                          statusMutation.mutate({
                            id: client.id,
                            status: client.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors ${
                          client.status === 'ACTIVE'
                            ? 'text-rose-600 bg-rose-50 hover:bg-rose-100 border-rose-200'
                            : 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                        }`}
                      >
                        {client.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Onboard New Client Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Onboard New Client Organization"
        subtitle="This provisions a new physically isolated MongoDB database: fr_tenant_{slug}"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={handleNameChange}
              placeholder="e.g. Wayne Enterprises"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tenant Slug (DB name)</label>
              <input
                type="text"
                required
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase() })}
                placeholder="wayne"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-400">Database: fr_tenant_{formData.slug || 'slug'}</span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subscription Plan</label>
              <select
                value={formData.planCode}
                onChange={(e) => setFormData({ ...formData, planCode: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                <option value="FR_DAILY_ESSENTIAL">FR DAILY Essential ($49/mo)</option>
                <option value="FR_DAILY_CORE">FR DAILY Core ($149/mo)</option>
                <option value="FR_DAILY_PREMIUM">FR DAILY Premium ($299/mo)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email (Super Admin)</label>
              <input
                type="email"
                required
                value={formData.contactEmail}
                onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                placeholder="admin@wayne.com"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
              <input
                type="text"
                required
                value={formData.contactPhone}
                onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                placeholder="+919876543299"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Industry</label>
              <input
                type="text"
                value={formData.industry}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Password</label>
              <input
                type="password"
                required
                value={formData.initialAdminPassword}
                onChange={(e) => setFormData({ ...formData, initialAdminPassword: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {createMutation.isError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              <span>{(createMutation.error as any)?.response?.data?.message || 'Failed to create organization'}</span>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="fr-btn-secondary text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="fr-btn-primary text-xs"
            >
              {createMutation.isPending ? 'Provisioning...' : 'Provision Tenant & Create Client'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Module Toggle Modal */}
      {selectedClientForModules && (
        <Modal
          isOpen={!!selectedClientForModules}
          onClose={() => setSelectedClientForModules(null)}
          title={`Module Permissions: ${selectedClientForModules.name}`}
          subtitle={`Plan: ${selectedClientForModules.planCode} | Slug: ${selectedClientForModules.slug}`}
          maxWidth="lg"
        >
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              Toggle specific modules on or off for this client. Module changes take effect immediately across all client user sessions.
            </p>
            <div className="divide-y divide-slate-100">
              {availableModules.map((mod) => {
                const isEnabled = selectedClientForModules.enabledModules?.includes(mod.key);
                return (
                  <div key={mod.key} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{mod.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{mod.key}</p>
                    </div>
                    <button
                      onClick={() => {
                        toggleModuleMutation.mutate({
                          id: selectedClientForModules.id,
                          moduleType: mod.key,
                          enabled: !isEnabled,
                        });
                        setSelectedClientForModules((prev) =>
                          prev
                            ? {
                                ...prev,
                                enabledModules: isEnabled
                                  ? prev.enabledModules.filter((m) => m !== mod.key)
                                  : [...prev.enabledModules, mod.key],
                              }
                            : null
                        );
                      }}
                      className="text-slate-400 hover:text-emerald-600 transition-colors"
                    >
                      {isEnabled ? (
                        <ToggleRight className="h-6 w-6 text-emerald-600" />
                      ) : (
                        <ToggleLeft className="h-6 w-6 text-slate-300" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
