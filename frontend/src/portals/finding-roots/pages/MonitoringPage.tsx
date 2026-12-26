import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Building2,
  Users,
  Activity,
  Server,
  Database,
  Cpu,
  RefreshCw,
  Clock,
  FileText,
  ArrowRight,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { platformApi } from '../../../services/api';
import { StatCard } from '../../../components/common/StatCard';
import { Badge } from '../../../components/common/Badge';
import { useDateFormat, formatDisplayDateTime } from '../../../utils/dateFormat';

const formatUptime = (totalSeconds?: number): string => {
  if (!totalSeconds || totalSeconds <= 0) return '0s';
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
};

export const MonitoringPage: React.FC = () => {
  const dateFmt = useDateFormat();

  const {
    data: statsResponse,
    isLoading: statsLoading,
    isFetching: statsFetching,
    refetch: refetchStats,
  } = useQuery({
    queryKey: ['platform-monitoring-stats'],
    queryFn: () => platformApi.getMonitoringStats(),
    refetchInterval: 15000,
  });

  const {
    data: storageResponse,
    isLoading: storageLoading,
    refetch: refetchStorage,
  } = useQuery({
    queryKey: ['platform-storage-stats'],
    queryFn: () => platformApi.getStorageStats(),
    refetchInterval: 30000,
  });

  const { data: logsResponse, refetch: refetchLogs } = useQuery({
    queryKey: ['platform-audit-logs'],
    queryFn: () => platformApi.getAuditLogs(),
    refetchInterval: 30000,
  });

  const stats = statsResponse?.data?.data;
  const storageStats = storageResponse?.data?.data || [];
  const auditLogs = (logsResponse?.data?.data || []).slice(0, 6);

  const handleRefreshAll = () => {
    refetchStats();
    refetchStorage();
    refetchLogs();
  };

  const heapUsed = stats?.heapUsedMb ?? 0;
  const heapMax = Math.max(1, stats?.heapMaxMb ?? 1);
  const heapPct = Math.min(100, Math.round((heapUsed / heapMax) * 100));
  const mongoOk = stats?.mongoConnected !== false;
  const isHealthy = mongoOk && !(stats?.systemHealthStatus || '').startsWith('CRITICAL');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Monitoring</h1>
          <p className="text-xs text-slate-500 mt-1">
            Live database checks, real account counts, server memory usage, and activity alerts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {stats?.timestamp && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 bg-white border border-slate-200 px-3 py-1.5 rounded-lg">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Last check: {formatDisplayDateTime(stats.timestamp, dateFmt)}
            </span>
          )}
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={statsFetching}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${statsFetching ? 'animate-spin' : ''}`} />
            <span>Refresh Live</span>
          </button>
        </div>
      </div>

      {statsLoading ? (
        <div className="p-8 text-center text-xs text-slate-500 bg-white rounded-xl border border-slate-200">
          Loading live server and database numbers...
        </div>
      ) : (
        <>
          {/* Live Key Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Active Companies"
              value={stats?.activeClients ?? 0}
              subtitle={`${stats?.totalClients ?? 0} total (${stats?.suspendedClients ?? 0} inactive)`}
              icon={<Building2 className="h-5 w-5" />}
              accentColor="emerald"
            />
            <StatCard
              title="Total Real Users"
              value={stats?.totalUsersAcrossPlatform ?? 0}
              subtitle={`${stats?.platformStaffCount ?? 0} Finding Roots staff • ${stats?.clientUsersCount ?? 0} client users`}
              icon={<Users className="h-5 w-5" />}
              accentColor="blue"
            />
            <StatCard
              title="Database Response"
              value={mongoOk ? `${stats?.databaseLatencyMs ?? 1} ms` : 'Offline'}
              subtitle={`${stats?.activeTenantDatabases ?? 1} active databases • ${stats?.totalMongoDocuments ?? 0} saved records`}
              icon={<Database className="h-5 w-5" />}
              accentColor={mongoOk ? 'indigo' : 'amber'}
            />
            <StatCard
              title="Server Status"
              value={isHealthy ? 'Healthy' : 'Needs Check'}
              subtitle={`Uptime: ${formatUptime(stats?.uptimeSeconds)} • RAM ${heapPct}% (${heapUsed}/${heapMax} MB)`}
              icon={<Activity className="h-5 w-5" />}
              accentColor={isHealthy ? 'emerald' : 'amber'}
            />
          </div>

          {/* Live Infrastructure & Server Resources */}
          <div className="fr-card p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Server className="h-4 w-4 text-emerald-600" /> Live System Checks
              </h2>
              <Badge variant={isHealthy ? 'emerald' : 'amber'} size="sm">
                {stats?.systemHealthStatus || 'Checking...'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                <Database className={`h-5 w-5 mt-0.5 ${mongoOk ? 'text-emerald-600' : 'text-rose-600'}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">MongoDB Atlas Connection</span>
                    <Badge variant={mongoOk ? 'emerald' : 'rose'} size="sm">
                      {mongoOk ? 'Online' : 'Offline'}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Ping time: <strong>{stats?.databaseLatencyMs ?? '-'} ms</strong> across{' '}
                    <strong>{stats?.activeTenantDatabases ?? 1}</strong> databases ({stats?.totalMongoDocuments ?? 0} total documents).
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                <Cpu className="h-5 w-5 text-blue-600 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">Backend Server Resources</span>
                    <Badge variant={heapPct < 85 ? 'blue' : 'amber'} size="sm">
                      {heapPct}% RAM
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Memory: <strong>{heapUsed} MB</strong> / {heapMax} MB &bull; {stats?.availableProcessors ?? 1} CPU cores &bull; Java {stats?.javaVersion || '21'}
                  </p>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full rounded-full ${heapPct < 75 ? 'bg-blue-600' : heapPct < 90 ? 'bg-amber-500' : 'bg-rose-600'}`}
                      style={{ width: `${heapPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                {stats?.recentFailedAuditCount ? (
                  <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-indigo-600 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">Security &amp; Activity Logs</span>
                    <Badge variant={stats?.recentFailedAuditCount ? 'amber' : 'indigo'} size="sm">
                      {stats?.recentAuditCount ?? auditLogs.length} Events
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    {stats?.recentFailedAuditCount
                      ? `${stats.recentFailedAuditCount} failed action(s) recorded recently.`
                      : 'All recent login and admin actions succeeded normally.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Real Database Storage Breakdown */}
          <div className="fr-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Database className="h-4 w-4 text-blue-600" /> Live Database Breakdown
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Actual tables, saved records, and storage size from MongoDB for every company.
                </p>
              </div>
              <Link
                to="/portal/finding-roots/maintenance"
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700"
              >
                <span>Open Backup Tools</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {storageLoading ? (
              <div className="p-6 text-center text-xs text-slate-500">Reading MongoDB databases...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Database Name</th>
                      <th className="px-5 py-3">Company Code</th>
                      <th className="px-5 py-3">Tables</th>
                      <th className="px-5 py-3">Saved Records</th>
                      <th className="px-5 py-3">Data Size</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {storageStats.map((db) => (
                      <tr key={db.databaseName} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3 font-mono font-bold text-slate-900">{db.databaseName}</td>
                        <td className="px-5 py-3">
                          <code className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[11px] border border-slate-200">
                            {db.tenantSlug}
                          </code>
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-700">{db.collectionCount}</td>
                        <td className="px-5 py-3 font-bold text-slate-900">{db.totalDocuments.toLocaleString()}</td>
                        <td className="px-5 py-3 text-slate-500">
                          {db.dataSizeKb !== undefined ? `${db.dataSizeKb.toFixed(1)} KB` : '-'}
                        </td>
                        <td className="px-5 py-3">
                          <Badge variant={db.status === 'ONLINE' ? 'emerald' : db.status === 'INACTIVE' ? 'slate' : 'rose'} size="sm">
                            {db.status === 'ONLINE' ? 'Online' : db.status === 'INACTIVE' ? 'Inactive' : 'Issue'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Live Activity Feed */}
          <div className="fr-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">Recent Platform Activity</h2>
              </div>
              <Link
                to="/portal/finding-roots/audit-logs"
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700"
              >
                <span>View Full Activity Log</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {auditLogs.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No recent platform actions recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Time</th>
                      <th className="px-5 py-3">User</th>
                      <th className="px-5 py-3">Action</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                          {formatDisplayDateTime(log.timestamp, dateFmt)}
                        </td>
                        <td className="px-5 py-3">
                          <div className="font-semibold text-slate-900">{log.userEmail}</div>
                          <div className="text-[10px] text-slate-400">{log.userRole}</div>
                        </td>
                        <td className="px-5 py-3">
                          <Badge variant="blue">{log.action}</Badge>
                        </td>
                        <td className="px-5 py-3">
                          <Badge variant={log.status === 'SUCCESS' ? 'emerald' : 'rose'} size="sm">
                            {log.status}
                          </Badge>
                        </td>
                        <td className="px-5 py-3 max-w-xs truncate text-slate-600">
                          {log.details || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
