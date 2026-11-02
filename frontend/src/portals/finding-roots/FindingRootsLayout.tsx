import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  UserCheck,
  Sliders,
  Settings,
  BarChart2,
  Shield,
  Server,
  LifeBuoy,
  LogOut,
  Bell,
  HelpCircle,
  Search,
  ChevronDown,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';
import { FindingRootsLogo } from '../../components/common/FindingRootsLogo';

export const FindingRootsLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clientMgmtOpen, setClientMgmtOpen] = useState(true);
  const [subscriptionOpen, setSubscriptionOpen] = useState(true);
  const [rbacOpen, setRbacOpen] = useState(true);
  const [modulesOpen, setModulesOpen] = useState(true);

  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson
    ? JSON.parse(userJson)
    : { fullName: 'Super Admin', email: 'fr.superadmin@findingroots.com', roles: ['FR_SUPER_ADMIN'] };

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
        <FindingRootsLogo size="sm" subtitle="Super Admin Platform" />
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
          <FindingRootsLogo size="sm" subtitle="SUPER ADMIN PLATFORM" />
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
            <div>
              <button
                type="button"
                onClick={() => setClientMgmtOpen(!clientMgmtOpen)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <div className="flex items-center space-x-2.5">
                  <Building2 className="w-4 h-4 text-slate-500" />
                  <span>Client Management</span>
                </div>
                {clientMgmtOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {clientMgmtOpen && (
                <div className="ml-7 pl-2 border-l border-slate-200 space-y-1 mt-1 text-[11px]">
                  <NavLink
                    to="/portal/finding-roots/clients"
                    className={({ isActive }) =>
                      `block px-2.5 py-1.5 rounded font-medium transition-colors ${
                        isActive ? 'text-blue-700 bg-blue-50 font-bold' : 'text-slate-500 hover:text-slate-900'
                      }`
                    }
                  >
                    All Clients
                  </NavLink>
                  <NavLink
                    to="/portal/finding-roots/clients"
                    className="block px-2.5 py-1.5 rounded font-medium text-slate-500 hover:text-slate-900"
                  >
                    Add New Client
                  </NavLink>
                  <NavLink
                    to="/portal/finding-roots/clients"
                    className="block px-2.5 py-1.5 rounded font-medium text-slate-500 hover:text-slate-900"
                  >
                    Client Details &amp; Status
                  </NavLink>
                </div>
              )}
            </div>

            {/* Subscription & Plans */}
            <div>
              <button
                type="button"
                onClick={() => setSubscriptionOpen(!subscriptionOpen)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <div className="flex items-center space-x-2.5">
                  <CreditCard className="w-4 h-4 text-slate-500" />
                  <span>Subscription &amp; Plans</span>
                </div>
                {subscriptionOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {subscriptionOpen && (
                <div className="ml-7 pl-2 border-l border-slate-200 space-y-1 mt-1 text-[11px]">
                  <NavLink
                    to="/portal/finding-roots/subscriptions"
                    className={({ isActive }) =>
                      `block px-2.5 py-1.5 rounded font-medium transition-colors ${
                        isActive ? 'text-blue-700 bg-blue-50 font-bold' : 'text-slate-500 hover:text-slate-900'
                      }`
                    }
                  >
                    Plans &amp; Pricing
                  </NavLink>
                  <NavLink
                    to="/portal/finding-roots/subscriptions"
                    className="block px-2.5 py-1.5 rounded font-medium text-slate-500 hover:text-slate-900"
                  >
                    Client Subscriptions
                  </NavLink>
                  <NavLink
                    to="/portal/finding-roots/subscriptions"
                    className="block px-2.5 py-1.5 rounded font-medium text-slate-500 hover:text-slate-900"
                  >
                    Feature Entitlements
                  </NavLink>
                  <NavLink
                    to="/portal/finding-roots/subscriptions"
                    className="block px-2.5 py-1.5 rounded font-medium text-slate-500 hover:text-slate-900"
                  >
                    Renewals &amp; Billing
                  </NavLink>
                </div>
              )}
            </div>

            {/* User & Access (RBAC) */}
            <div>
              <button
                type="button"
                onClick={() => setRbacOpen(!rbacOpen)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <div className="flex items-center space-x-2.5">
                  <UserCheck className="w-4 h-4 text-slate-500" />
                  <span>User &amp; Access (RBAC)</span>
                </div>
                {rbacOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {rbacOpen && (
                <div className="ml-7 pl-2 border-l border-slate-200 space-y-1 mt-1 text-[11px]">
                  <NavLink
                    to="/portal/finding-roots/audit-logs"
                    className="block px-2.5 py-1.5 rounded font-medium text-slate-500 hover:text-slate-900"
                  >
                    Platform Administrators
                  </NavLink>
                  <NavLink
                    to="/portal/finding-roots/audit-logs"
                    className="block px-2.5 py-1.5 rounded font-medium text-slate-500 hover:text-slate-900"
                  >
                    Tech Users
                  </NavLink>
                  <NavLink
                    to="/portal/finding-roots/clients"
                    className="block px-2.5 py-1.5 rounded font-medium text-slate-500 hover:text-slate-900"
                  >
                    Client Administrators
                  </NavLink>
                  <NavLink
                    to="/portal/finding-roots/audit-logs"
                    className="block px-2.5 py-1.5 rounded font-medium text-slate-500 hover:text-slate-900"
                  >
                    Roles &amp; Permissions Matrix
                  </NavLink>
                </div>
              )}
            </div>

            {/* WFMS Modules Control */}
            <div>
              <button
                type="button"
                onClick={() => setModulesOpen(!modulesOpen)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <div className="flex items-center space-x-2.5">
                  <Sliders className="w-4 h-4 text-slate-500" />
                  <span>WFMS Modules Control</span>
                </div>
                {modulesOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              {modulesOpen && (
                <div className="ml-7 pl-2 border-l border-slate-200 space-y-1 mt-1 text-[11px]">
                  <NavLink
                    to="/portal/finding-roots/dashboard"
                    className="block px-2.5 py-1.5 rounded font-medium text-blue-700 hover:text-blue-900"
                  >
                    Global Module Toggles
                  </NavLink>
                  <NavLink
                    to="/portal/finding-roots/clients"
                    className="block px-2.5 py-1.5 rounded font-medium text-slate-500 hover:text-slate-900"
                  >
                    Tenant Module Overrides
                  </NavLink>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 2: PLATFORM GOVERNANCE */}
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Platform Governance
            </div>

            <NavLink
              to="/portal/finding-roots/monitoring"
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  isActive ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <Settings className="w-4 h-4 text-slate-500" />
              <span>Platform Config &amp; Defaults</span>
            </NavLink>

            <NavLink
              to="/portal/finding-roots/monitoring"
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  isActive ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <BarChart2 className="w-4 h-4 text-slate-500" />
              <span>Reports &amp; Analytics</span>
            </NavLink>

            <NavLink
              to="/portal/finding-roots/audit-logs"
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  isActive ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <Shield className="w-4 h-4 text-slate-500" />
              <span>Security &amp; Audit Logs</span>
            </NavLink>

            <NavLink
              to="/portal/finding-roots/maintenance"
              className={({ isActive }) =>
                `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  isActive ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <Server className="w-4 h-4 text-slate-500" />
              <span>System Health &amp; Infrastructure</span>
            </NavLink>

            <NavLink
              to="/portal/finding-roots/maintenance"
              className="flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <LifeBuoy className="w-4 h-4 text-slate-500" />
              <span>Support &amp; Escalations</span>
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

            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600 text-white uppercase tracking-wider">
                Role: Root Super Admin
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                Platform Scope: Global Multi-Tenant
              </span>
            </div>
          </div>

          {/* Right Controls: Search, Nodes Health, Notifications, User */}
          <div className="flex items-center space-x-3">
            {/* Quick Global Search */}
            <div className="relative hidden xl:block w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search clients, plans, or users..."
                className="w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Nodes Active Pill */}
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>All 18 Nodes Active</span>
            </span>

            {/* Notification Bell */}
            <button
              title="Notifications"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 relative"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
            </button>

            {/* Help */}
            <button
              title="Help"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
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
