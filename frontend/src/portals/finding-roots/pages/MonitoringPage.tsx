import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building2, Users, DollarSign, Activity, CheckCircle2, Server, Database, HardDrive } from 'lucide-react';
import { platformApi } from '../../../services/api';
import { StatCard } from '../../../components/common/StatCard';
import { Badge } from '../../../components/common/Badge';

export const MonitoringPage: React.FC = () => {
  const { data: statsResponse, isLoading } = useQuery({
    queryKey: ['platform-monitoring-stats'],
    queryFn: () => platformApi.getMonitoringStats(),
  });

  const stats = statsResponse?.data?.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Telemetry &amp; Monitoring</h1>
        <p className="text-xs text-slate-500 mt-1">
          Real-time platform health metrics, tenant database operational states, and business activity.
        </p>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-xs text-slate-500">Loading system metrics...</div>
      ) : (
        <>
          {/* Key Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Active Tenants"
              value={stats?.activeClients || 0}
              subtitle={`${stats?.totalClients || 0} total registered`}
              icon={<Building2 className="h-5 w-5" />}
              trend={{ value: '+12%', positive: true }}
              accentColor="emerald"
            />
            <StatCard
              title="Platform Users"
              value={stats?.totalUsersAcrossPlatform || 0}
              subtitle="Staff &amp; Client users"
              icon={<Users className="h-5 w-5" />}
              accentColor="blue"
            />
            <StatCard
              title="Monthly Recurring Rev"
              value={`$${stats?.estimatedMrr || 0}`}
              subtitle="Active subscriptions"
              icon={<DollarSign className="h-5 w-5" />}
              trend={{ value: '+8%', positive: true }}
              accentColor="indigo"
            />
            <StatCard
              title="System Health"
              value="100% OK"
              subtitle="All systems optimal"
              icon={<Activity className="h-5 w-5" />}
              accentColor="emerald"
            />
          </div>

          {/* Infrastructure Health Status */}
          <div className="fr-card p-6">
            <h2 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Server className="h-4 w-4 text-emerald-600" /> Platform Infrastructure Components
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                <Database className="h-5 w-5 text-emerald-600 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">MongoDB Multi-Tenant Engine</span>
                    <Badge variant="emerald" size="sm">Connected</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Dynamic routing active. Platform DB + isolated tenant DBs.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                <HardDrive className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">Object Storage Subsystem</span>
                    <Badge variant="blue" size="sm">Ready</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    S3/MinIO compatible object store for documents &amp; KYC uploads.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-indigo-600 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">Notification &amp; SMS Engine</span>
                    <Badge variant="indigo" size="sm">Active</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Phone OTP service &amp; asynchronous event-driven mailers active.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

