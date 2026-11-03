import { Routes, Route, Link, Navigate } from 'react-router-dom';
import { ShieldCheck, Sparkles, Building2, UserCircle2, ArrowRight } from 'lucide-react';
import { LoginPage } from './portals/auth/LoginPage';
import { FindingRootsLayout } from './portals/finding-roots/FindingRootsLayout';
import { SuperAdminDashboardPage } from './portals/finding-roots/pages/SuperAdminDashboardPage';
import { ClientsPage } from './portals/finding-roots/pages/ClientsPage';
import { SubscriptionsPage } from './portals/finding-roots/pages/SubscriptionsPage';
import { MonitoringPage } from './portals/finding-roots/pages/MonitoringPage';
import { AuditLogsPage } from './portals/finding-roots/pages/AuditLogsPage';
import { TechLoginToolsPage } from './portals/finding-roots/pages/TechLoginToolsPage';
import { UsersRbacPage } from './portals/finding-roots/pages/UsersRbacPage';
import { WfmsModulesControlPage } from './portals/finding-roots/pages/WfmsModulesControlPage';
import ClientLayout from './portals/client/ClientLayout';
import EmployeeDirectoryPage from './portals/client/pages/EmployeeDirectoryPage';
import OrgStructurePage from './portals/client/pages/OrgStructurePage';
import DocumentVerificationPage from './portals/client/pages/DocumentVerificationPage';
import OnboardingPage from './portals/client/pages/OnboardingPage';
import AttendancePage from './portals/client/pages/AttendancePage';
import LeaveManagementPage from './portals/client/pages/LeaveManagementPage';
import TaskManagementPage from './portals/client/pages/TaskManagementPage';
import HiringPipelinePage from './portals/client/pages/HiringPipelinePage';
import { FindingRootsLogo } from './components/common/FindingRootsLogo';

export default function App() {
  return (
    <Routes>
      {/* Auth Routes */}
      <Route path="/auth/login" element={<LoginPage />} />

      {/* Finding Roots Internal Platform Portal */}
      <Route path="/portal/finding-roots" element={<FindingRootsLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<SuperAdminDashboardPage />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="subscriptions" element={<SubscriptionsPage />} />
        <Route path="monitoring" element={<MonitoringPage />} />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route path="maintenance" element={<TechLoginToolsPage />} />
        <Route path="users-rbac" element={<UsersRbacPage />} />
        <Route path="modules-control" element={<WfmsModulesControlPage />} />
        <Route path="config" element={<MonitoringPage />} />
        <Route path="reports" element={<MonitoringPage />} />
        <Route path="health" element={<TechLoginToolsPage />} />
        <Route path="support" element={<TechLoginToolsPage />} />
      </Route>

      {/* Client Organization Portal */}
      <Route path="/portal/client" element={<ClientLayout />}>
        <Route index element={<Navigate to="employees" replace />} />
        <Route path="employees" element={<EmployeeDirectoryPage />} />
        <Route path="org-structure" element={<OrgStructurePage />} />
        <Route path="documents" element={<DocumentVerificationPage />} />
        <Route path="onboarding" element={<OnboardingPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="leave" element={<LeaveManagementPage />} />
        <Route path="tasks" element={<TaskManagementPage />} />
        <Route path="hiring" element={<HiringPipelinePage />} />
        <Route
          path="*"
          element={
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center">
              <h3 className="text-base font-bold text-slate-800">Module Activated</h3>
              <p className="text-xs text-slate-500 mt-1">This module is available in your subscription plan.</p>
            </div>
          }
        />
      </Route>

      {/* Employee Portal Placeholder (Phase 6) */}
      <Route
        path="/portal/employee/*"
        element={
          <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
            <FindingRootsLogo size="lg" subtitle="Employee Portal" />
            <div className="fr-card p-8 mt-6 max-w-lg">
              <h2 className="text-xl font-bold text-slate-900">Employee Self-Service Hub Ready for Phase 6</h2>
              <p className="text-xs text-slate-500 mt-2">
                Clutter-free experience: 1-click attendance clock-in, 5-point Energy Meter, personal tasks, and documents.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link to="/portal/finding-roots/clients" className="fr-btn-secondary text-xs">
                  Back to Platform Portal
                </Link>
                <Link to="/auth/login" className="fr-btn-primary text-xs">
                  Switch User
                </Link>
              </div>
            </div>
          </div>
        }
      />

      {/* Landing Site / Client Entry Layer */}
      <Route
        path="*"
        element={
          <div className="min-h-screen flex flex-col bg-slate-50">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                <FindingRootsLogo size="md" />

                <div className="flex items-center space-x-4">
                  <Link
                    to="/portal/finding-roots"
                    className="text-xs font-semibold text-slate-600 hover:text-emerald-600 transition-colors hidden sm:flex items-center gap-1.5"
                  >
                    <ShieldCheck className="h-4 w-4 text-emerald-600" /> Finding Roots Portal
                  </Link>
                  <Link
                    to="/portal/client"
                    className="text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors hidden sm:flex items-center gap-1.5"
                  >
                    <Building2 className="h-4 w-4 text-blue-600" /> Client Portal
                  </Link>
                  <Link
                    to="/auth/login"
                    className="fr-btn-primary text-xs flex items-center gap-1"
                  >
                    Sign In <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </header>

            {/* Hero */}
            <main className="flex-1">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
                <div className="text-center max-w-3xl mx-auto mb-14">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold mb-4 shadow-xs">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-600" /> Enterprise Multi-Tenant SaaS
                  </div>
                  <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight sm:text-5xl">
                    The Modern HR &amp; Workforce Engine for{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600">
                      Growing Enterprises
                    </span>
                  </h1>
                  <p className="mt-4 text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
                    Designed by Finding Roots for MSMEs, startups, and GCCs. Physical database-per-tenant isolation, 9 unified workflow stages, 11-permission RBAC, and dedicated role portals.
                  </p>
                  <div className="mt-8 flex items-center justify-center gap-4">
                    <Link to="/auth/login" className="fr-btn-primary text-xs px-6 py-2.5 shadow-md">
                      Launch Portal &rarr;
                    </Link>
                    <Link to="/portal/finding-roots" className="fr-btn-secondary text-xs px-6 py-2.5">
                      Platform Owner Console
                    </Link>
                  </div>
                </div>

                {/* 3 Portals Visual Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                  <div className="fr-card p-6">
                    <div className="h-12 w-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">Finding Roots Portal</h3>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                      For platform owners: provision tenant databases, switch module feature flags per plan, monitor telemetry, and trigger backups.
                    </p>
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400">Platform Internal</span>
                      <Link to="/portal/finding-roots" className="text-xs font-bold text-emerald-600 hover:underline">
                        Open Portal &rarr;
                      </Link>
                    </div>
                  </div>

                  <div className="fr-card p-6">
                    <div className="h-12 w-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                      <Building2 className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">Client Organization Portal</h3>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                      Dedicated tenant-isolated portal for HR, Admins, and Reporting Managers. Manage directory, attendance, leaves, and reviews.
                    </p>
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400">Tenant Isolated</span>
                      <Link to="/portal/client" className="text-xs font-bold text-blue-600 hover:underline">
                        Open Portal &rarr;
                      </Link>
                    </div>
                  </div>

                  <div className="fr-card p-6">
                    <div className="h-12 w-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4">
                      <UserCircle2 className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">Employee Portal</h3>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                      Focused, clutter-free self-service view: live clock-in shift timer, daily Energy Meter rating, priorities, and own documents.
                    </p>
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400">Self-Service</span>
                      <Link to="/portal/employee" className="text-xs font-bold text-indigo-600 hover:underline">
                        Open Portal &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </main>

            {/* Footer */}
            <footer className="bg-white border-t border-slate-200 py-6 text-xs text-slate-500">
              <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <FindingRootsLogo size="sm" showTagline={false} />
                <div className="flex items-center gap-4 text-[11px]">
                  <span>Database-Per-Tenant Isolation</span>
                  <span>&bull;</span>
                  <span>11-Permission RBAC Matrix</span>
                  <span>&bull;</span>
                  <span>Finding Roots &copy; 2026</span>
                </div>
              </div>
            </footer>
          </div>
        }
      />
    </Routes>
  );
}
