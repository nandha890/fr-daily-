import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Database, Download, CheckCircle2 } from 'lucide-react';
import { platformApi } from '../../../services/api';
import { Badge } from '../../../components/common/Badge';

export const TechLoginToolsPage: React.FC = () => {
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const { data: storageResponse, isLoading, refetch } = useQuery({
    queryKey: ['platform-storage-stats'],
    queryFn: () => platformApi.getStorageStats(),
  });

  const storageStats = storageResponse?.data?.data || [];

  const backupMutation = useMutation({
    mutationFn: (slug: string) => platformApi.triggerBackup(slug),
    onSuccess: (res) => {
      setBackupMessage(res.data.message || 'Backup initiated successfully');
      setTimeout(() => setBackupMessage(null), 5000);
      refetch();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tech Login Maintenance Tools</h1>
          <p className="text-xs text-slate-500 mt-1">
            Database diagnostics, per-tenant collection inspections, and manual backup triggers.
          </p>
        </div>
      </div>

      {backupMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
          <span>{backupMessage}</span>
        </div>
      )}

      {/* Databases Overview Table */}
      <div className="fr-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-600" /> Multi-Tenant Database Fleet
          </h2>
          <span className="text-xs text-slate-400">
            {storageStats.length} provisioned databases
          </span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-500">Inspecting database fleet...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Database Name</th>
                  <th className="px-5 py-3.5">Tenant Slug</th>
                  <th className="px-5 py-3.5">Collections</th>
                  <th className="px-5 py-3.5">Estimated Volume</th>
                  <th className="px-5 py-3.5">State</th>
                  <th className="px-5 py-3.5 text-right">Maintenance Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {storageStats.map((item) => (
                  <tr key={item.databaseName} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-4 font-mono font-bold text-slate-900">
                      {item.databaseName}
                    </td>
                    <td className="px-5 py-4">
                      <code className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[11px] border border-slate-200">
                        {item.tenantSlug}
                      </code>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-700">
                      {item.collectionCount} collections
                    </td>
                    <td className="px-5 py-4 text-slate-500">
                      ~{item.totalDocuments} records
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={item.status === 'ONLINE' ? 'emerald' : 'slate'} size="sm">
                        {item.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => backupMutation.mutate(item.tenantSlug)}
                        disabled={backupMutation.isPending}
                        className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-lg shadow-xs transition-colors"
                      >
                        <Download className="h-3 w-3" /> Trigger Snapshot
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
