import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  UserCheck,
  Sliders,
  Briefcase,
  Users,
  CalendarCheck,
  CalendarOff,
  Wallet,
  TrendingUp,
  GraduationCap,
  ListTodo,
  UserMinus,
  ShieldCheck,
  UserCog,
  LogOut,
  Bell,
  HelpCircle,
  Search,
  Menu,
  X
} from 'lucide-react';
import { FindingRootsLogo } from '../../components/common/FindingRootsLogo';
import { ensurePlatformSession } from '../../services/api';

export const FindingRootsLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');

  // Guarantee a fresh, non-expired Finding Roots platform session on mount
  useEffect(() => {
    let active = true;
    ensurePlatformSession(false)
      .then(() => {
        if (active) {
          queryClient.invalidateQueries({ queryKey: ['platform-clients'] });
          queryClient.invalidateQueries({ queryKey: ['platform-monitoring-stats'] });
          queryClient.invalidateQueries({ queryKey: ['platform-plans'] });
        }
      })
      .catch((err) => {
        console.error('Auto platform auth fallback failed:', err);
      });
    return () => {
      active = false;
    };
  }, [queryClient]);

  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson
    ? JSON.parse(userJson)
    : { fullName: 'Nandha Super Admin', email: 'nandha.naiduuu@gmail.com', roles: ['FR_SUPER_ADMIN'] };

  const handleSignOut = () => {
    localStorage.removeItem('frdaily_token');
    localStorage.removeItem('frdaily_user');
    localStorage.removeItem('frdaily_tenant');
    navigate('/auth/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Top Bar */}
      <div className="md:hidden sticky top-0 bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex items-center justify-between z-30 shadow-2xs">
        <FindingRootsLogo size="sm" />
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Toggle Menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* LEFT SIDEBAR NAVIGATION */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 max-w-[82vw] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-in-out md:static md:translate-x-0 md:shrink-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <FindingRootsLogo size="sm" />
        </div>

        {/* Scrollable Navigation Sections */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {/* SECTION 1: CORE OPERATIONS */}
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Core Operations
            </div>

            {/* Dashboard */}
            <NavLink
              to="/portal/finding-roots/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                  isActive || location.pathname === '/portal/finding-roots'
                    ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <LayoutDashboard className="w-4 h-4 text-blue-600" />
              <span>Dashboard</span>
            </NavLink>

            {/* Client Management */}
            <NavLink
              to="/portal/finding-roots/clients"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Building2 className="w-4 h-4 text-slate-500" />
              <span>Client Management</span>
            </NavLink>

            {/* Subscription & Plans */}
            <NavLink
              to="/portal/finding-roots/subscriptions"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <CreditCard className="w-4 h-4 text-slate-500" />
              <span>Subscription &amp; Plans</span>
            </NavLink>

            {/* User & Access (RBAC) */}
            <NavLink
              to="/portal/finding-roots/users-rbac"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <UserCheck className="w-4 h-4 text-slate-500" />
              <span>User &amp; Access (RBAC)</span>
            </NavLink>

            {/* WFMS Modules Control */}
            <NavLink
              to="/portal/finding-roots/modules-control"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Sliders className="w-4 h-4 text-slate-500" />
              <span>WFMS Modules Control</span>
            </NavLink>
          </div>

          {/* SECTION 2: FINDING ROOTS INTERNAL WORKFORCE */}
          <div className="space-y-1 pt-3 border-t border-slate-100">
            <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Finding Roots Team
            </div>

            {/* Hire */}
            <NavLink
              to="/portal/finding-roots/hire"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Briefcase className="w-4 h-4 text-slate-500" />
              <span>Hire</span>
            </NavLink>

            {/* Onboard */}
            <NavLink
              to="/portal/finding-roots/onboard"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <UserCheck className="w-4 h-4 text-slate-500" />
              <span>Onboard</span>
            </NavLink>

            {/* Employee Directory */}
            <NavLink
              to="/portal/finding-roots/employees"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Users className="w-4 h-4 text-slate-500" />
              <span>Employee Directory</span>
            </NavLink>

            {/* Employee Management */}
            <NavLink
              to="/portal/finding-roots/employee-management"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <UserCog className="w-4 h-4 text-slate-500" />
              <span>Employee Management</span>
            </NavLink>

            {/* Employee Attendance */}
            <NavLink
              to="/portal/finding-roots/attendance"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <CalendarCheck className="w-4 h-4 text-slate-500" />
              <span>Employee Attendance</span>
            </NavLink>

            {/* Employee Leave Management */}
            <NavLink
              to="/portal/finding-roots/leaves"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <CalendarOff className="w-4 h-4 text-slate-500" />
              <span>Employee Leave Management</span>
            </NavLink>

            {/* Payroll */}
            <NavLink
              to="/portal/finding-roots/payroll"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Wallet className="w-4 h-4 text-slate-500" />
              <span>Payroll</span>
            </NavLink>

            {/* Performance & Appraisal */}
            <NavLink
              to="/portal/finding-roots/performance"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <TrendingUp className="w-4 h-4 text-slate-500" />
              <span>Performance &amp; Appraisal</span>
            </NavLink>

            {/* Train & Accelerate */}
            <NavLink
              to="/portal/finding-roots/training"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <GraduationCap className="w-4 h-4 text-slate-500" />
              <span>Train &amp; Accelerate</span>
            </NavLink>

            {/* Task Management */}
            <NavLink
              to="/portal/finding-roots/tasks"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <ListTodo className="w-4 h-4 text-slate-500" />
              <span>Employee Tasks</span>
            </NavLink>

            {/* Exit & Alumni */}
            <NavLink
              to="/portal/finding-roots/exit"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <UserMinus className="w-4 h-4 text-slate-500" />
              <span>Exit &amp; Alumni</span>
            </NavLink>

            {/* Users & Roles */}
            <NavLink
              to="/portal/finding-roots/team-roles"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <ShieldCheck className="w-4 h-4 text-slate-500" />
              <span>Users &amp; Roles</span>
            </NavLink>
          </div>
        </div>

        {/* Sidebar Footer with Build Version & Sign Out */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mb-2 px-1">
            <span>MODE</span>
            <span className="font-bold text-slate-600">FR-CORE-PROD-V4.2</span>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center space-x-2 px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN VIEWPORT CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP SYSTEM BAR */}
        <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sticky top-0 z-20 shadow-xs">
          {/* Left Title & System Identifiers */}
          <div className="flex items-center space-x-3 min-w-0">
            <span className="text-[11px] sm:text-xs font-extrabold text-slate-800 tracking-tight truncate hidden md:inline">
              FR DAILY &bull; WORKFORCE MANAGEMENT SYSTEM &bull; PLATFORM SUPER ADMIN
            </span>
          </div>

          {/* Right Controls: Search, Notifications, User */}
          <div className="flex items-center space-x-2 sm:space-x-3 flex-1 md:flex-initial justify-end min-w-0">
            {/* Quick Global Search */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = headerSearch.trim().toLowerCase();
                if (!q) return;
                if (q.includes('client') || q.includes('org')) navigate('/portal/finding-roots/clients');
                else if (q.includes('sub') || q.includes('plan')) navigate('/portal/finding-roots/subscriptions');
                else if (q.includes('rbac')) navigate('/portal/finding-roots/users-rbac');
                else if (q.includes('role') || q.includes('user')) navigate('/portal/finding-roots/team-roles');
                else if (q.includes('mod')) navigate('/portal/finding-roots/modules-control');
                else if (q.includes('hire')) navigate('/portal/finding-roots/hire');
                else if (q.includes('onboard')) navigate('/portal/finding-roots/onboard');
                else if (q.includes('payroll') || q.includes('salary')) navigate('/portal/finding-roots/payroll');
                else if (q.includes('perf') || q.includes('apprais')) navigate('/portal/finding-roots/performance');
                else if (q.includes('train')) navigate('/portal/finding-roots/training');
                else if (q.includes('exit') || q.includes('alumni')) navigate('/portal/finding-roots/exit');
                else if (q.includes('leave')) navigate('/portal/finding-roots/leaves');
                else if (q.includes('task')) navigate('/portal/finding-roots/tasks');
                else if (q.includes('att')) navigate('/portal/finding-roots/attendance');
                else if (q.includes('emp') || q.includes('people')) navigate('/portal/finding-roots/employees');
                else navigate('/portal/finding-roots/clients');
                setHeaderSearch('');
              }}
              className="relative flex-1 sm:flex-initial sm:w-56 lg:w-64 max-w-xs min-w-0"
            >
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Search clients, plans, or users..."
                className="w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </form>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={() => navigate('/portal/finding-roots/audit-logs')}
              title="Audit Logs & System Notifications"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 relative cursor-pointer shrink-0"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
            </button>

            {/* Help */}
            <button
              type="button"
              onClick={() => navigate('/portal/finding-roots/support')}
              title="System Health & Tech Support"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* User Profile Avatar */}
            <div className="flex items-center space-x-2 pl-2 border-l border-slate-200 shrink-0">
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shadow-xs">
                {user.fullName?.charAt(0) || 'S'}
              </div>
            </div>
          </div>
        </header>

        {/* MAIN BODY OUTLET */}
        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 overflow-y-auto min-w-0">
          <div className="max-w-[1600px] w-full mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
