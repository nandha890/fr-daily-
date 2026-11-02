import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Building2,
  CreditCard,
  Activity,
  FileText,
  Wrench,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import { FindingRootsLogo } from '../../components/common/FindingRootsLogo';

export const FindingRootsLayout: React.FC = () => {
  const navigate = useNavigate();
  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson ? JSON.parse(userJson) : { fullName: 'Super Admin', email: 'fr.superadmin@findingroots.com', roles: ['FR_SUPER_ADMIN'] };

  const handleSignOut = () => {
    localStorage.removeItem('frdaily_token');
    localStorage.removeItem('frdaily_user');
    localStorage.removeItem('frdaily_tenant');
    navigate('/auth/login');
  };

  const navLinks = [
    { to: '/portal/finding-roots/clients', label: 'Client Organizations', icon: Building2 },
    { to: '/portal/finding-roots/subscriptions', label: 'Subscriptions & Plans', icon: CreditCard },
    { to: '/portal/finding-roots/monitoring', label: 'System Telemetry', icon: Activity },
    { to: '/portal/finding-roots/audit-logs', label: 'Audit Trails', icon: FileText },
    { to: '/portal/finding-roots/maintenance', label: 'Tech Login Tools', icon: Wrench },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <FindingRootsLogo size="sm" subtitle="Finding Roots Portal" />
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
              <ShieldAlert className="h-3.5 w-3.5" /> Platform Owner
            </span>
          </div>

          <div className="flex items-center space-x-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-slate-900">{user.fullName}</p>
              <p className="text-[11px] text-slate-500">{user.email}</p>
            </div>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rose-600 bg-slate-100 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition-colors border border-slate-200"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout Body */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row gap-6">
        {/* Navigation Sidebar */}
        <aside className="w-full md:w-64 flex-shrink-0">
          <div className="bg-white rounded-xl border border-slate-200 shadow-card p-3 space-y-1 sticky top-20">
            <div className="px-3 py-2 text-[11px] uppercase font-bold tracking-wider text-slate-400">
              Platform Controls
            </div>
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{link.label}</span>
                </NavLink>
              );
            })}
          </div>
        </aside>

        {/* Content View */}
        <main className="flex-1 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

