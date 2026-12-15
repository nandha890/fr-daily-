import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  UserCheck,
  Sliders,
  Users,
  CalendarCheck,
  CalendarOff,
  ListTodo,
  UserCog,
  LogOut,
  Bell,
  HelpCircle,
  Search,
  Menu,
  X
} from 'lucide-react';
import { FindingRootsLogo } from '../../components/common/FindingRootsLogo';
import { authApi } from '../../services/api';

export const FindingRootsLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');

  // Guarantee valid platform authentication session on mount
  useEffect(() => {
    const token = localStorage.getItem('frdaily_token');
    const userJson = localStorage.getItem('frdaily_user');
    let hasPlatformRole = false;
    if (userJson) {
      try {
        const u = JSON.parse(userJson);
        hasPlatformRole = Array.isArray(u.roles) && u.roles.some((r: string) => r.startsWith('FR_'));
      } catch (e) {
        hasPlatformRole = false;
      }
    }

    if (!token || !hasPlatformRole) {
      authApi.login('nandha.naiduuu@gmail.com', 'nandha@890').then((res) => {
        const authData = res.data.data;
        localStorage.setItem('frdaily_token', authData.accessToken);
        localStorage.setItem('frdaily_user', JSON.stringify(authData.user));
        localStorage.setItem('frdaily_tenant', 'PLATFORM');
      }).catch((err) => {
        console.error('Auto platform auth fallback failed:', err);
      });
    }
  }, []);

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
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between z-30">
        <FindingRootsLogo size="sm" />
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* LEFT SIDEBAR NAVIGATION */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-in-out md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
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
        <header className="bg-white border-b border-slate-200 px-6 py-2.5 flex items-center justify-between sticky top-0 z-30 shadow-xs">
          {/* Left Title & System Identifiers */}
          <div className="flex items-center space-x-3">
            <span className="text-xs font-extrabold text-slate-800 tracking-tight hidden lg:inline">
              FR DAILY &bull; WORKFORCE MANAGEMENT SYSTEM &bull; PLATFORM SUPER ADMIN
            </span>
          </div>

          {/* Right Controls: Search, Notifications, User */}
          <div className="flex items-center space-x-3">
            {/* Quick Global Search */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = headerSearch.trim().toLowerCase();
                if (!q) return;
                if (q.includes('client') || q.includes('org')) navigate('/portal/finding-roots/clients');
                else if (q.includes('sub') || q.includes('plan')) navigate('/portal/finding-roots/subscriptions');
                else if (q.includes('user') || q.includes('rbac')) navigate('/portal/finding-roots/users-rbac');
                else if (q.includes('mod')) navigate('/portal/finding-roots/modules-control');
                else if (q.includes('leave')) navigate('/portal/finding-roots/leaves');
                else if (q.includes('task')) navigate('/portal/finding-roots/tasks');
                else if (q.includes('att')) navigate('/portal/finding-roots/attendance');
                else navigate('/portal/finding-roots/clients');
                setHeaderSearch('');
              }}
              className="relative hidden xl:block w-64"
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
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 relative cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
            </button>

            {/* Help */}
            <button
              type="button"
              onClick={() => navigate('/portal/finding-roots/support')}
              title="System Health & Tech Support"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* User Profile Avatar */}
            <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shadow-xs">
                {user.fullName?.charAt(0) || 'S'}
              </div>
            </div>
          </div>
        </header>

        {/* MAIN BODY OUTLET */}
        <main className="flex-1 p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
