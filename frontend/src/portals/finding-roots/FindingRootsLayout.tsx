import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  UserCheck,
  Sliders,
  Activity,
  Briefcase,
  Users,
  CalendarCheck,
  CalendarOff,
  Wallet,
  FileText,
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
import {
  canAccessFrModule,
  getFrLandingPath,
  getFrRoleLabel,
  getStoredFrUser,
  isFrGovernanceRole,
  normalizeFrRole
} from '../../utils/frRoleAccess';

interface FrNavItem {
  slug: string;
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CORE_NAV_ITEMS: FrNavItem[] = [
  { slug: 'dashboard', label: 'Dashboard', to: '/portal/finding-roots/dashboard', icon: LayoutDashboard },
  { slug: 'clients', label: 'Client Management', to: '/portal/finding-roots/clients', icon: Building2 },
  { slug: 'subscriptions', label: 'Subscription & Plans', to: '/portal/finding-roots/subscriptions', icon: CreditCard },
  { slug: 'monitoring', label: 'System Monitoring', to: '/portal/finding-roots/monitoring', icon: Activity },
  { slug: 'users-rbac', label: 'User & Access (RBAC)', to: '/portal/finding-roots/users-rbac', icon: UserCheck },
  { slug: 'modules-control', label: 'WFMS Modules Control', to: '/portal/finding-roots/modules-control', icon: Sliders },
];

const TEAM_NAV_ITEMS: FrNavItem[] = [
  { slug: 'hire', label: 'Hire', to: '/portal/finding-roots/hire', icon: Briefcase },
  { slug: 'onboard', label: 'Onboard', to: '/portal/finding-roots/onboard', icon: UserCheck },
  { slug: 'employees', label: 'Employee Directory', to: '/portal/finding-roots/employees', icon: Users },
  { slug: 'employee-management', label: 'Employee Management', to: '/portal/finding-roots/employee-management', icon: UserCog },
  { slug: 'attendance', label: 'Employee Attendance', to: '/portal/finding-roots/attendance', icon: CalendarCheck },
  { slug: 'leaves', label: 'Employee Leave Management', to: '/portal/finding-roots/leaves', icon: CalendarOff },
  { slug: 'payroll', label: 'Payroll', to: '/portal/finding-roots/payroll', icon: Wallet },
  { slug: 'performance', label: 'Performance & Appraisal', to: '/portal/finding-roots/performance', icon: TrendingUp },
  { slug: 'training', label: 'Train & Accelerate', to: '/portal/finding-roots/training', icon: GraduationCap },
  { slug: 'policies', label: 'HR Policies', to: '/portal/finding-roots/policies', icon: FileText },
  { slug: 'tasks', label: 'Employee Tasks', to: '/portal/finding-roots/tasks', icon: ListTodo },
  { slug: 'exit', label: 'Exit & Alumni', to: '/portal/finding-roots/exit', icon: UserMinus },
  { slug: 'team-roles', label: 'Users & Roles', to: '/portal/finding-roots/team-roles', icon: ShieldCheck },
];

export const FindingRootsLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');

  const user = getStoredFrUser();
  const frRole = normalizeFrRole(user.roles);
  const isGovernance = isFrGovernanceRole(frRole);
  const roleLabel = getFrRoleLabel(frRole);

  // Only top platform governance users should auto-refresh /platform/* queries
  useEffect(() => {
    if (!isGovernance) return;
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
  }, [isGovernance, queryClient]);

  // Redirect to login if non-FR user or unauthenticated attempts to stay when signed in as client
  const rawRoles = Array.isArray(user.roles) ? user.roles : [];
  const isClientUser = rawRoles.some((r) => r.startsWith('CLIENT_') || r.startsWith('ROLE_CLIENT_'));
  if (isClientUser) {
    return <Navigate to="/portal/client" replace />;
  }

  // Enforce strict role-based module access inside Finding Roots portal
  if (!canAccessFrModule(frRole, location.pathname)) {
    return <Navigate to={getFrLandingPath(frRole)} replace />;
  }

  const visibleCoreNav = CORE_NAV_ITEMS.filter((item) => {
    if (!isGovernance && item.slug === 'dashboard') return false;
    return canAccessFrModule(frRole, item.slug);
  });
  const visibleTeamNav = [
    ...(!isGovernance
      ? [{ slug: 'dashboard', label: 'Dashboard', to: '/portal/finding-roots/dashboard', icon: LayoutDashboard }]
      : []),
    ...TEAM_NAV_ITEMS.filter((item) => canAccessFrModule(frRole, item.slug)),
  ];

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
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            {roleLabel}
          </span>
        </div>

        {/* Scrollable Navigation Sections */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {/* SECTION 1: CORE OPERATIONS (Platform Governance Roles Only) */}
          {visibleCoreNav.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Core Operations
              </div>
              {visibleCoreNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.slug}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                        isActive || (item.slug === 'dashboard' && location.pathname === '/portal/finding-roots')
                          ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 text-slate-500" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          )}

          {/* SECTION 2: FINDING ROOTS INTERNAL WORKFORCE */}
          <div className={`space-y-1 ${visibleCoreNav.length > 0 ? 'pt-3 border-t border-slate-100' : ''}`}>
            <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Finding Roots Team
            </div>
            {visibleTeamNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.slug}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                      isActive ||
                      (item.slug === 'dashboard' &&
                        (location.pathname === '/portal/finding-roots' || location.pathname === '/portal/finding-roots/'))
                        ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200 shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 text-slate-500" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </div>

        {/* Sidebar Footer with Logged User & Sign Out */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50">
          <div className="mb-2 px-1">
            <div className="text-xs font-bold text-slate-800 truncate">{user.fullName || 'Finding Roots User'}</div>
            <div className="text-[10px] text-slate-500 truncate">
              {user.employeeId || 'FR-TEAM'} &bull; {roleLabel}
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center space-x-2 px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200 transition-colors cursor-pointer"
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
              FR DAILY &bull; FINDING ROOTS INTERNAL PORTAL &bull; {roleLabel.toUpperCase()}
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
                const matched = [...visibleCoreNav, ...visibleTeamNav].find((item) =>
                  item.label.toLowerCase().includes(q) || item.slug.includes(q)
                );
                if (matched) {
                  navigate(matched.to);
                } else {
                  navigate(getFrLandingPath(frRole));
                }
                setHeaderSearch('');
              }}
              className="relative flex-1 sm:flex-initial sm:w-56 lg:w-64 max-w-xs min-w-0"
            >
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Search modules..."
                className="w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </form>

            {/* Notification Bell (Monitoring / Audit for Governance Roles, Leaves/Tasks otherwise) */}
            <button
              type="button"
              onClick={() =>
                navigate(isGovernance ? '/portal/finding-roots/audit-logs' : '/portal/finding-roots/leaves')
              }
              title={isGovernance ? 'Activity Logs & Alerts' : 'Leave Updates'}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 relative cursor-pointer shrink-0"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
            </button>

            {/* Help */}
            {isGovernance && (
              <button
                type="button"
                onClick={() => navigate('/portal/finding-roots/support')}
                title="System Health & Tech Support"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            )}

            {/* User Profile Avatar */}
            <div className="flex items-center space-x-2 pl-2 border-l border-slate-200 shrink-0">
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shadow-xs">
                {user.fullName?.charAt(0)?.toUpperCase() || 'F'}
              </div>
              <span className="hidden lg:inline text-xs font-bold text-slate-700 truncate max-w-[140px]">
                {user.fullName || roleLabel}
              </span>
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
