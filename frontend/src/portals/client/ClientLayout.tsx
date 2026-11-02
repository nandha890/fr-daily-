import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { FindingRootsLogo } from '../../components/common/FindingRootsLogo';
import { platformApi } from '../../services/api';
import {
  Users,
  GitFork,
  FileCheck2,
  UserCheck,
  CalendarCheck,
  CheckSquare,
  Briefcase,
  TrendingUp,
  Award,
  CreditCard,
  UserX,
  LogOut,
  Building2,
  ChevronRight,
  Menu,
  X,
  Sparkles
} from 'lucide-react';

export default function ClientLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeModules, setActiveModules] = useState<string[]>([]);

  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson ? JSON.parse(userJson) : null;
  const tenantSlug = localStorage.getItem('frdaily_tenant') || user?.tenantId || 'acme';

  useEffect(() => {
    // Fetch active modules for this tenant's subscription
    platformApi.getActiveModules(tenantSlug)
      .then((res) => {
        if (res.data.data) {
          setActiveModules(res.data.data);
        }
      })
      .catch(() => {
        // Fallback default modules for resilience
        setActiveModules(['EMPLOYEE_MANAGEMENT', 'ATTENDANCE', 'LEAVE_MANAGEMENT', 'TASK_MANAGEMENT', 'DOCUMENT_MANAGEMENT', 'ONBOARDING']);
      });
  }, [tenantSlug]);

  const handleLogout = () => {
    localStorage.removeItem('frdaily_token');
    localStorage.removeItem('frdaily_user');
    localStorage.removeItem('frdaily_tenant');
    navigate('/auth/login');
  };

  // Check module enablement (if activeModules is populated)
  const isModuleActive = (moduleKey: string) => {
    if (activeModules.length === 0) return true; // loading or all permitted
    return activeModules.includes(moduleKey);
  };

  const navItems = [
    {
      name: 'Employee Directory',
      path: '/portal/client/employees',
      icon: Users,
      module: 'EMPLOYEE_MANAGEMENT',
    },
    {
      name: 'Org Hierarchy',
      path: '/portal/client/org-structure',
      icon: GitFork,
      module: 'EMPLOYEE_MANAGEMENT',
    },
    {
      name: 'Onboarding & Kit',
      path: '/portal/client/onboarding',
      icon: UserCheck,
      module: 'ONBOARDING',
    },
    {
      name: 'Document Verification',
      path: '/portal/client/documents',
      icon: FileCheck2,
      module: 'DOCUMENT_MANAGEMENT',
    },
    {
      name: 'Attendance & Shifts',
      path: '/portal/client/attendance',
      icon: CalendarCheck,
      module: 'ATTENDANCE',
    },
    {
      name: 'Leave Management',
      path: '/portal/client/leave',
      icon: CalendarCheck,
      module: 'LEAVE_MANAGEMENT',
    },
    {
      name: 'Tasks & Priorities',
      path: '/portal/client/tasks',
      icon: CheckSquare,
      module: 'TASK_MANAGEMENT',
    },
    {
      name: 'Hiring & Requisitions',
      path: '/portal/client/hiring',
      icon: Briefcase,
      module: 'HIRING',
    },
    {
      name: 'Performance & OKRs',
      path: '/portal/client/performance',
      icon: TrendingUp,
      module: 'PERFORMANCE',
    },
    {
      name: 'Skill & Acceleration',
      path: '/portal/client/skills',
      icon: Award,
      module: 'SKILL_DEVELOPMENT',
    },
    {
      name: 'Payroll & Payslips',
      path: '/portal/client/payroll',
      icon: CreditCard,
      module: 'PAYROLL',
    },
    {
      name: 'Exit & Alumni',
      path: '/portal/client/alumni',
      icon: UserX,
      module: 'ALUMNI_TRACKING',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <FindingRootsLogo />
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-in-out md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <FindingRootsLogo />
        </div>

        {/* Tenant Organization Context Pill */}
        <div className="mx-4 mt-4 p-3 bg-gradient-to-r from-emerald-50 to-blue-50 border border-emerald-100/60 rounded-xl">
          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-800 uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Client Workspace</span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-sm font-bold text-slate-800 capitalize">{tenantSlug} Org</span>
            <span className="text-[10px] bg-emerald-600 text-white font-medium px-2 py-0.5 rounded-full uppercase">
              Isolated
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Client Modules
          </div>

          {navItems.map((item) => {
            const active = location.pathname.startsWith(item.path);
            const enabled = isModuleActive(item.module);
            const Icon = item.icon;

            if (!enabled) {
              return (
                <div
                  key={item.path}
                  className="flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-300 rounded-lg cursor-not-allowed select-none group"
                  title="Module not included in current subscription plan"
                >
                  <div className="flex items-center space-x-3">
                    <Icon className="w-4 h-4 text-slate-300" />
                    <span>{item.name}</span>
                  </div>
                  <span className="text-[10px] bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                    Locked
                  </span>
                </div>
              );
            }

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 shadow-sm border border-emerald-100'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span>{item.name}</span>
                </div>
                {active && <ChevronRight className="w-3.5 h-3.5 text-emerald-600" />}
              </Link>
            );
          })}
        </nav>

        {/* User Card & Logout */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow-sm">
                {user?.fullName?.charAt(0) || 'U'}
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-slate-800 truncate">{user?.fullName || 'Client User'}</p>
                <p className="text-[10px] text-slate-500 font-medium truncate">
                  {user?.roles?.[0]?.replace('ROLE_', '') || 'STAFF'}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-200/60">
            <span>FR DAILY Client Suite</span>
            <span className="flex items-center text-emerald-600 font-medium">
              <Sparkles className="w-3 h-3 mr-1" /> v1.0
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center space-x-3">
            <h1 className="text-base font-bold text-slate-800 tracking-tight">
              {navItems.find((n) => location.pathname.startsWith(n.path))?.name || 'Client Workspace'}
            </h1>
            <span className="text-slate-300">|</span>
            <span className="text-xs text-slate-500 font-medium">
              Multi-tenant Isolated Workspace ({tenantSlug})
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <Link
              to="/portal/employee"
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors"
            >
              Switch to Self-Service Employee View
            </Link>
          </div>
        </header>

        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
