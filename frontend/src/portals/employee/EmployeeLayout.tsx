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
  X
} from 'lucide-react';
import { rbacApi } from '../../services/api';
import { toast } from '../../components/common/Toast';
import { normalizeDateFormat, setActiveDateFormat } from '../../utils/dateFormat';

export default function EmployeeLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const [user, setUser] = useState<any>(() => {
    const userJson = localStorage.getItem('frdaily_user');
    return userJson ? JSON.parse(userJson) : null;
  });

  // Sync live RBAC status from Backend + MongoDB on load & route changes
  useEffect(() => {
    let active = true;
    rbacApi
      .myPermissions()
      .then((res) => {
        if (!active) return;
        const liveUser = res.data?.data;
        if (liveUser) {
          if (liveUser.enabled === false) {
            toast.error('Your login access has been revoked by your company administrator.');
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
      .catch(() => {
        // Keep current cached session if token refresh not needed
      });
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

  const rawRoles: string[] = Array.isArray(user?.roles) ? user.roles : [];
  if (
    rawRoles.some((r) => r.startsWith('FR_') || r.startsWith('ROLE_FR_')) &&
    !rawRoles.some((r) => r.startsWith('CLIENT_') || r.startsWith('ROLE_CLIENT_'))
  ) {
    return <Navigate to="/portal/finding-roots/dashboard" replace />;
  }

  // Use name and role from logged in user or defaults
  const userName = user?.fullName || 'Nandha';
  const userRole = 'Client Employee';
  const userEmail = user?.email || 'mancha.nandha@gmail.com';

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

  const modulePerms: string[] | undefined = user?.modulePermissions;
  const hasModuleAccess = (required?: string[]) => {
    if (!required || required.length === 0) return true;
    if (!Array.isArray(modulePerms) || modulePerms.length === 0) return true;
    return required.some((perm) => modulePerms.includes(perm));
  };

  // Main menu items matching Client Admin layout 100%, filtered by live RBAC module permissions
  const allMenuItems = [
    {
      name: 'Overview',
      path: '/portal/employee/overview',
      alias: ['/portal/employee', '/portal/employee/dashboard'],
      exact: true,
      icon: LayoutDashboard,
    },
    {
      name: 'Hire',
      path: '/portal/employee/hire',
      alias: ['/portal/employee/hiring'],
      icon: Briefcase,
    },
    {
      name: 'Onboard',
      path: '/portal/employee/onboard',
      alias: ['/portal/employee/onboarding'],
      icon: UserCheck,
      requiredPerm: ['ONBOARDING'],
    },
    {
      name: 'People Management',
      path: '/portal/employee/people',
      alias: ['/portal/employee/team', '/portal/employee/employees'],
      icon: Users,
    },
    {
      name: 'Attendance & Leave',
      path: '/portal/employee/attendance',
      alias: ['/portal/employee/leaves', '/portal/employee/leave'],
      icon: CalendarCheck,
      requiredPerm: ['ATTENDANCE', 'LEAVES'],
    },
    {
      name: 'Performance & Appraisal',
      path: '/portal/employee/performance',
      alias: [],
      icon: TrendingUp,
    },
    {
      name: 'Train & Accelerate',
      path: '/portal/employee/train',
      alias: ['/portal/employee/training'],
      icon: GraduationCap,
      requiredPerm: ['TRAINING'],
    },
    {
      name: 'Task Management',
      path: '/portal/employee/tasks',
      alias: ['/portal/employee/task-management'],
      icon: ListTodo,
      requiredPerm: ['TASKS'],
    },
    {
      name: 'Exit & Alumni',
      path: '/portal/employee/exit',
      alias: ['/portal/employee/alumni'],
      icon: UserMinus,
    },
    {
      name: 'Users & Roles',
      path: '/portal/employee/roles',
      alias: ['/portal/employee/profile'],
      icon: ShieldCheck,
    },
  ];

  const menuItems = allMenuItems.filter((item) => hasModuleAccess(item.requiredPerm));

  const isNavActive = (path: string, alias: string[] = [], exact: boolean = false) => {
    if (exact) {
      return (
        location.pathname === path ||
        location.pathname === `${path}/` ||
        alias.includes(location.pathname)
      );
    }
    if (location.pathname.startsWith(path)) return true;
    return alias.some((a) => location.pathname.startsWith(a));
  };

  const matchedProtected = allMenuItems.find(
    (item) => item.requiredPerm && isNavActive(item.path, item.alias, item.exact)
  );
  if (matchedProtected && !hasModuleAccess(matchedProtected.requiredPerm)) {
    return <Navigate to="/portal/employee/overview" replace />;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col md:flex-row font-sans antialiased text-slate-800">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
        <div className="flex items-center space-x-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-white shrink-0">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black tracking-tight text-slate-900 leading-tight">FR DAILY</div>
            <div className="text-[9px] font-medium text-slate-500 leading-tight truncate">Employee Portal &bull; Nandha Logistics</div>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
          aria-label="Toggle Navigation"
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

      {/* Left Sidebar Navigation (Matching Client Admin layout & color codes 100%) */}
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
            <div className="text-[10px] font-medium text-slate-500 leading-tight">Employee Portal &bull; Nandha Logistics</div>
          </div>
        </div>

        {/* Menu Section */}
        <div className="flex-1 px-3 py-3 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            MAIN MENU
          </div>

          <div className="space-y-0.5">
            {menuItems.map((item) => {
              const active = isNavActive(item.path, item.alias, item.exact);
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
            to="/portal/employee/settings"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center space-x-3 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
              location.pathname.startsWith('/portal/employee/settings')
                ? 'bg-blue-600 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
            }`}
          >
            <Settings className={`w-4 h-4 ${location.pathname.startsWith('/portal/employee/settings') ? 'text-white' : 'text-slate-400'}`} />
            <span>Settings</span>
          </Link>

          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-3 py-2 text-xs font-medium rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-slate-400 group-hover:text-rose-600" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header Bar (Matching Client Admin layout & color codes 100%) */}
        <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sticky top-0 z-20 shadow-xs">
          {/* Search Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = searchQuery.trim().toLowerCase();
              if (!q) return;
              const match = menuItems.find(
                (m) => m.name.toLowerCase().includes(q) || m.path.toLowerCase().includes(q)
              );
              if (match) {
                navigate(match.path);
                setSearchQuery('');
              } else if (q.includes('leave')) {
                navigate('/portal/employee/attendance?tab=leaves');
                setSearchQuery('');
              } else if (q.includes('setting')) {
                navigate('/portal/employee/settings');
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
            {/* Shift Badge Indicator */}
            <span className="hidden sm:inline-flex items-center space-x-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
              <span>General Shift (09:00 - 18:00)</span>
            </span>

            {/* Notification Bell with red badge */}
            <button
              type="button"
              onClick={() => {
                navigate('/portal/employee/attendance?tab=leaves');
                toast.info('Opened Attendance & Leave notifications');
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
                <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="font-bold text-slate-900">{userName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{userEmail}</p>
                    <p className="text-[10px] font-mono text-blue-600 font-bold mt-0.5">Nandha Logistics (nandha-org)</p>
                  </div>
                  <Link
                    to="/portal/employee/roles"
                    onClick={() => setUserDropdownOpen(false)}
                    className="block px-3 py-2 text-slate-700 hover:bg-slate-50 font-medium"
                  >
                    My Role &amp; Permissions
                  </Link>
                  <Link
                    to="/portal/employee/settings"
                    onClick={() => setUserDropdownOpen(false)}
                    className="block px-3 py-2 text-slate-700 hover:bg-slate-50 font-medium"
                  >
                    Account Settings
                  </Link>
                  <div className="border-t border-slate-100 my-1"></div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-rose-600 hover:bg-rose-50 font-medium flex items-center space-x-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Viewport for Pages */}
        <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-5 sm:space-y-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
