import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, Search } from 'lucide-react';
import { platformApi } from '../../../services/api';
import { Badge } from '../../../components/common/Badge';
import { useDateFormat, formatDisplayDateTime } from '../../../utils/dateFormat';

export const AuditLogsPage: React.FC = () => {
  const dateFmt = useDateFormat();
  const [searchTerm, setSearchTerm] = useState('');

  const { data: logsResponse, isLoading } = useQuery({
    queryKey: ['platform-audit-logs'],
    queryFn: () => platformApi.getAuditLogs(),
  });

  const logs = logsResponse?.data?.data || [];

  const filteredLogs = logs.filter(
    (log) =>
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.tenantId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Audit Trail &amp; Activity Logs</h1>
          <p className="text-xs text-slate-500 mt-1">
            Tamper-evident record of administrative write actions, status changes, and authentication events.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by action or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="fr-card overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading audit trail...</div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <FileText className="h-8 w-8 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold">No audit logs matching search.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Timestamp</th>
                  <th className="px-5 py-3.5">Tenant</th>
                  <th className="px-5 py-3.5">Actor</th>
                  <th className="px-5 py-3.5">Action</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                      {formatDisplayDateTime(log.timestamp, dateFmt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <code className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] border border-slate-200">
                        {log.tenantId}
                      </code>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{log.userEmail}</div>
                      <div className="text-[10px] text-slate-400">{log.userRole}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="blue">{log.action}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={log.status === 'SUCCESS' ? 'emerald' : 'rose'} size="sm">
                        {log.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 max-w-xs truncate text-slate-600">
                      {log.details || '-'}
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
