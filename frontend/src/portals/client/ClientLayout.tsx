import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  UserCheck,
  TrendingUp,
  Users,
  CalendarCheck,
  ListTodo,
  GraduationCap,
  UserMinus,
  ShieldCheck,
  Building2,
  Settings,
  LogOut,
  Search,
  Bell,
  Menu,
  X,
  Wallet,
  FileText
} from 'lucide-react';
import { rbacApi } from '../../services/api';
import { toast } from '../../components/common/Toast';
import { normalizeDateFormat, setActiveDateFormat } from '../../utils/dateFormat';

export default function ClientLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const [user, setUser] = useState<any>(() => {
    const userJson = localStorage.getItem('frdaily_user');
    return userJson ? JSON.parse(userJson) : null;
  });

  useEffect(() => {
    let active = true;
    rbacApi
      .myPermissions()
      .then((res) => {
        if (!active) return;
        const liveUser = res.data?.data;
        if (liveUser) {
          if (liveUser.enabled === false) {
            toast.error('Your login access has been disabled by your administrator.');
            localStorage.removeItem('frdaily_token');
            localStorage.removeItem('frdaily_user');
            localStorage.removeItem('frdaily_tenant');
            navigate('/auth/login');
            return;
          }
          localStorage.setItem('frdaily_user', JSON.stringify(liveUser));
          setUser(liveUser);
        }
      })
      .catch(() => {});
    rbacApi
      .getPreferences()
      .then((res) => {
        if (!active) return;
        if (res.data?.data?.dateFormat) {
          setActiveDateFormat(normalizeDateFormat(res.data.data.dateFormat));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname, navigate]);

  if (!localStorage.getItem('frdaily_token')) {
    return <Navigate to="/auth/login" replace />;
  }

  // Strict permission check: Redirect Client Employees to their self-service workspace
  if (user?.roles?.includes('CLIENT_EMPLOYEE') || user?.roles?.includes('ROLE_CLIENT_EMPLOYEE')) {
    return <Navigate to="/portal/employee/overview" replace />;
  }

  const rawRoles: string[] = Array.isArray(user?.roles) ? user.roles : [];
  const hasClientRole = rawRoles.some((r) => r.startsWith('CLIENT_') || r.startsWith('ROLE_CLIENT_'));
  const hasFrRole = rawRoles.some((r) => r.startsWith('FR_') || r.startsWith('ROLE_FR_'));
  if (hasFrRole && !hasClientRole) {
    return <Navigate to="/portal/finding-roots/dashboard" replace />;
  }

  const isReportingManager = rawRoles.includes('CLIENT_RM1') || rawRoles.includes('ROLE_CLIENT_RM1');
  const isManager = rawRoles.includes('CLIENT_RM2') || rawRoles.includes('ROLE_CLIENT_RM2');
  const isHr = !isManager && !isReportingManager && (rawRoles.includes('CLIENT_HR') || rawRoles.includes('ROLE_CLIENT_HR'));

  const subPath = location.pathname.replace(/^\/portal\/client\/?/, '').split('/')[0].toLowerCase();
  if (isReportingManager && ['payroll', 'policies', 'hr-policies', 'roles', 'users', 'subscription', 'audit-log'].includes(subPath)) {
    return <Navigate to="/portal/client" replace />;
  }
  if (isHr && ['tasks', 'roles', 'users', 'subscription', 'audit-log'].includes(subPath)) {
    return <Navigate to="/portal/client" replace />;
  }

  const formatRoleName = () => {
    if (rawRoles.includes('CLIENT_SUPER_ADMIN') || rawRoles.includes('ROLE_CLIENT_SUPER_ADMIN')) return 'Client Super Admin';
    if (isManager) return 'Manager';
    if (isReportingManager) return 'Reporting Manager';
    if (isHr) return 'HR Manager';
    if (rawRoles.includes('CLIENT_ADMIN') || rawRoles.includes('ROLE_CLIENT_ADMIN')) return 'Client Admin';
    return 'Client Admin';
  };

  // Use name and role from logged in user or defaults
  const userName = user?.fullName || 'Nandha Mancha';
  const userRole = formatRoleName();

  const userInitials =
    userName
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'NM';

  const handleLogout = () => {
    localStorage.removeItem('frdaily_token');
    localStorage.removeItem('frdaily_user');
    localStorage.removeItem('frdaily_tenant');
    navigate('/auth/login');
  };

  // Main menu items scoped by role authority (Reporting Manager < HR / Manager < Super Admin)
  const allMenuItems = [
    {
      name: 'Overview',
      path: '/portal/client',
      exact: true,
      icon: LayoutDashboard,
      allowReportingManager: true,
      allowHr: true,
    },
    {
      name: 'Hire',
      path: '/portal/client/hire',
      icon: Briefcase,
      allowReportingManager: true,
      allowHr: true,
    },
    {
      name: 'Onboard',
      path: '/portal/client/onboard',
      icon: UserCheck,
      allowReportingManager: true,
      allowHr: true,
    },
    {
      name: 'People Management',
      path: '/portal/client/people',
      icon: Users,
      allowReportingManager: true,
      allowHr: true,
    },
    {
      name: 'Attendance & Leave',
      path: '/portal/client/attendance',
      icon: CalendarCheck,
      allowReportingManager: true,
      allowHr: true,
    },
    {
      name: 'Payroll',
      path: '/portal/client/payroll',
      icon: Wallet,
      allowReportingManager: false,
      allowHr: true,
    },
    {
      name: 'Performance & Appraisal',
      path: '/portal/client/performance',
      icon: TrendingUp,
      allowReportingManager: true,
      allowHr: true,
    },
    {
      name: 'Train & Accelerate',
      path: '/portal/client/train',
      icon: GraduationCap,
      allowReportingManager: true,
      allowHr: true,
    },
    {
      name: 'HR Policies',
      path: '/portal/client/policies',
      icon: FileText,
      allowReportingManager: false,
      allowHr: true,
    },
    {
      name: 'Task Management',
      path: '/portal/client/tasks',
      icon: ListTodo,
      allowReportingManager: true,
      allowHr: false,
    },
    {
      name: 'Exit & Alumni',
      path: '/portal/client/exit',
      icon: UserMinus,
      allowReportingManager: true,
      allowHr: true,
    },
    {
      name: 'Users & Roles',
      path: '/portal/client/roles',
      icon: ShieldCheck,
      allowReportingManager: false,
      allowHr: false,
    },
  ];

  const menuItems = isReportingManager
    ? allMenuItems.filter((item) => item.allowReportingManager)
    : isHr
    ? allMenuItems.filter((item) => item.allowHr)
    : allMenuItems;

  const isNavActive = (path: string, exact: boolean = false) => {
    if (exact) {
      return (
        location.pathname === path ||
        location.pathname === `${path}/` ||
        location.pathname === `${path}/overview` ||
        location.pathname === `${path}/dashboard`
      );
    }
    // Match direct path or alias (e.g. /hire or /hiring, /people or /employees)
    if (path === '/portal/client/hire') {
      return location.pathname.startsWith('/portal/client/hire') || location.pathname.startsWith('/portal/client/hiring');
    }
    if (path === '/portal/client/onboard') {
      return location.pathname.startsWith('/portal/client/onboard') || location.pathname.startsWith('/portal/client/onboarding');
    }
    if (path === '/portal/client/people') {
      return location.pathname.startsWith('/portal/client/people') || location.pathname.startsWith('/portal/client/employees');
    }
    if (path === '/portal/client/attendance') {
      return (
        location.pathname.startsWith('/portal/client/attendance') ||
        location.pathname.startsWith('/portal/client/leaves') ||
        location.pathname.startsWith('/portal/client/leave')
      );
    }
    if (path === '/portal/client/policies') {
      return location.pathname.startsWith('/portal/client/policies') || location.pathname.startsWith('/portal/client/hr-policies');
    }
    if (path === '/portal/client/roles') {
      return location.pathname.startsWith('/portal/client/roles') || location.pathname.startsWith('/portal/client/users');
    }
    if (path === '/portal/client/exit') {
      return location.pathname.startsWith('/portal/client/exit') || location.pathname.startsWith('/portal/client/alumni');
    }
    if (path === '/portal/client/train') {
      return location.pathname.startsWith('/portal/client/train') || location.pathname.startsWith('/portal/client/training');
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col md:flex-row font-sans antialiased text-slate-800">
      {/* Mobile Top Header */}
      <div className="md:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex items-center justify-between shadow-2xs">
        <div className="flex items-center space-x-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-white shrink-0">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black tracking-tight text-slate-900 leading-tight">FR DAILY</div>
            <div className="text-[9px] font-medium text-slate-500 leading-tight truncate">Client Portal</div>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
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

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 max-w-[82vw] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-in-out md:static md:translate-x-0 md:shrink-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-100 flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-xs">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-xs font-black tracking-tight text-slate-900 leading-tight">FR DAILY</div>
            <div className="text-[10px] font-medium text-slate-500 leading-tight">Client Portal</div>
          </div>
        </div>

        {/* Menu Section */}
        <div className="flex-1 px-3 py-3 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            MAIN MENU
          </div>

          <div className="space-y-0.5">
            {menuItems.map((item) => {
              const active = isNavActive(item.path, item.exact);
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center space-x-3 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs font-semibold'
                      : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Bottom Options: Settings & Logout */}
        <div className="p-3 border-t border-slate-100 space-y-0.5">
          <Link
            to="/portal/client/settings"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center space-x-3 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
              location.pathname.startsWith('/portal/client/settings')
                ? 'bg-blue-600 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
            }`}
          >
            <Settings className={`w-4 h-4 ${location.pathname.startsWith('/portal/client/settings') ? 'text-white' : 'text-slate-400'}`} />
            <span>Settings</span>
          </Link>

          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-3 py-2 text-xs font-medium rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-colors"
          >
            <LogOut className="w-4 h-4 text-slate-400 group-hover:text-rose-600" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header Bar */}
        <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sticky top-0 z-20 shadow-xs">
          {/* Search Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = searchQuery.trim().toLowerCase();
              if (!q) return;
              const match = menuItems.find((m) => m.name.toLowerCase().includes(q) || m.path.toLowerCase().includes(q));
              if (match) {
                navigate(match.path);
                setSearchQuery('');
              } else if (q.includes('leave')) {
                navigate('/portal/client/attendance?tab=leaves');
                setSearchQuery('');
              } else if (q.includes('salary') || q.includes('payslip') || q.includes('payroll')) {
                navigate('/portal/client/payroll');
                setSearchQuery('');
              } else if (q.includes('polic') || q.includes('rule') || q.includes('compliance')) {
                navigate('/portal/client/policies');
                setSearchQuery('');
              } else if (q.includes('doc') || q.includes('kyc')) {
                navigate('/portal/client/documents');
                setSearchQuery('');
              } else if (q.includes('setting')) {
                navigate('/portal/client/settings');
                setSearchQuery('');
              } else {
                toast.info(`No module matching "${searchQuery}"`);
              }
            }}
            className="relative flex-1 max-w-[200px] sm:max-w-xs md:w-72 lg:w-80 min-w-0"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search modules..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white transition-all"
            />
          </form>

          {/* Right Header Controls */}
          <div className="flex items-center space-x-2 sm:space-x-4 shrink-0">
            {/* Notification Bell with red badge */}
            <button
              type="button"
              onClick={() => {
                navigate('/portal/client/attendance?tab=leaves');
                toast.info('Opened Attendance & Leave alerts');
              }}
              title="Notifications"
              className="relative p-1.5 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white"></span>
            </button>

            {/* User Profile Pill */}
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center space-x-2.5 text-left p-1 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#0a3d62] text-white font-bold flex items-center justify-center text-xs shadow-xs">
                  {userInitials}
                </div>
                <div className="hidden sm:block">
                  <p className="text-xs font-bold text-slate-900 leading-tight">{userName}</p>
                  <p className="text-[10px] text-slate-500 leading-tight capitalize">{userRole}</p>
                </div>
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-slate-100 sm:hidden">
                    <p className="font-bold text-slate-800">{userName}</p>
                    <p className="text-[10px] text-slate-500 capitalize">{userRole}</p>
                  </div>
                  <Link
                    to="/portal/employee"
                    onClick={() => setUserDropdownOpen(false)}
                    className="flex items-center space-x-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
                  >
                    <span>Employee View</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center space-x-2 px-3 py-2 text-rose-600 hover:bg-rose-50 text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Body */}
        <div className="p-3.5 sm:p-5 lg:p-6 flex-1 min-w-0">
          <div className="max-w-[1600px] w-full mx-auto">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}