import { Routes, Route, Link } from 'react-router-dom';
import { Layers, ShieldCheck, Sparkles, Building2, UserCircle2 } from 'lucide-react';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Brand Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-fr-emerald to-fr-blue flex items-center justify-center text-white shadow-md">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900">FR <span className="text-fr-emerald">DAILY</span></span>
              <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-semibold">By Finding Roots</span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <Link to="/portal/finding-roots" className="text-xs font-medium text-slate-600 hover:text-fr-emerald transition-colors flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-fr-emerald" /> Finding Roots Portal
            </Link>
            <Link to="/portal/client" className="text-xs font-medium text-slate-600 hover:text-fr-blue transition-colors flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-fr-blue" /> Client Portal
            </Link>
            <Link to="/portal/employee" className="text-xs font-medium text-slate-600 hover:text-indigo-600 transition-colors flex items-center gap-1.5">
              <UserCircle2 className="h-4 w-4 text-indigo-500" /> Employee Portal
            </Link>
            <Link to="/auth/login" className="fr-btn-primary text-xs">
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="text-center max-w-3xl mx-auto mb-12">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold mb-4">
                  <Sparkles className="h-3.5 w-3.5" /> Next-Gen Multi-Tenant Workforce SaaS
                </div>
                <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight sm:text-5xl">
                  Unified HR, Attendance &amp; Performance for <span className="text-transparent bg-clip-text bg-gradient-to-r from-fr-emerald to-fr-blue">Growing Companies</span>
                </h1>
                <p className="mt-4 text-lg text-slate-600">
                  Built for MSMEs, startups, GCCs, and high-growth teams. Dedicated database-per-tenant isolation, 9 end-to-end workflows, and role-tailored portals.
                </p>
              </div>

              {/* 3 Portals Quick Access Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="fr-card p-6">
                  <div className="h-12 w-12 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Finding Roots Portal</h3>
                  <p className="text-sm text-slate-500 mt-2">
                    Platform owner administration: client provisioning, dynamic module switching, system health telemetry, and backups.
                  </p>
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Internal Access</span>
                    <Link to="/portal/finding-roots" className="text-xs font-semibold text-fr-emerald hover:underline">
                      Explore Portal &rarr;
                    </Link>
                  </div>
                </div>

                <div className="fr-card p-6">
                  <div className="h-12 w-12 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center mb-4">
                    <Building2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Client Organization Portal</h3>
                  <p className="text-sm text-slate-500 mt-2">
                    Tenant-isolated operations: employee records, KYC verification, shift attendance, goals, tasks, and leave approvals.
                  </p>
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Client Admin / HR / RM</span>
                    <Link to="/portal/client" className="text-xs font-semibold text-fr-blue hover:underline">
                      Explore Portal &rarr;
                    </Link>
                  </div>
                </div>

                <div className="fr-card p-6">
                  <div className="h-12 w-12 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center mb-4">
                    <UserCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Employee Portal</h3>
                  <p className="text-sm text-slate-500 mt-2">
                    Personal self-service: 1-click attendance clock-in, 5-point Energy Meter, daily tasks, calendar, documents, and reviews.
                  </p>
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Employee Self-Service</span>
                    <Link to="/portal/employee" className="text-xs font-semibold text-indigo-600 hover:underline">
                      Explore Portal &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          } />
        </Routes>
      </main>

      {/* Brand Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-slate-900">FR DAILY</span>
            <span>&bull;</span>
            <span>A Finding Roots SaaS Platform</span>
          </div>
          <div>
            <span>Strict Database-Per-Tenant Isolation &bull; End-to-End Enterprise RBAC</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
