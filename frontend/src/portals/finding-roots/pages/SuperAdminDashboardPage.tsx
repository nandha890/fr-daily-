import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Plus,
  Sparkles,
  Megaphone,
  Trash2,
  CreditCard,
  PieChart as PieChartIcon,
  ArrowUpRight,
  ListTodo,
  Activity,
  Clock,
  CalendarCheck,
  Flag
} from 'lucide-react';
import { platformApi, ClientOrganization, SubscriptionPlan, ensurePlatformSession } from '../../../services/api';
import { frEmployeeService } from '../../../services/frEmployeeService';
import { FrTeamPerformancePanel } from '../components/FrTeamPerformancePanel';
import { getStoredFrUser, normalizeFrRole } from '../../../utils/frRoleAccess';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { formatDateWithWeekday, formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

const isItCompany = (industry?: string, name?: string): boolean => {
  const text = `${industry || ''} ${name || ''}`.toLowerCase();
  return /\b(it|software|tech|technology|saas|cloud|ai|data|cyber|digital|web|app|computing|telecom)\b/.test(text);
};

const IT_PALETTE = [
  { solid: '#4f46e5', start: '#6366f1', end: '#4338ca' },
  { solid: '#2563eb', start: '#3b82f6', end: '#1d4ed8' },
  { solid: '#0284c7', start: '#0ea5e9', end: '#0369a1' },
  { solid: '#7c3aed', start: '#8b5cf6', end: '#6d28d9' },
];

const NON_IT_PALETTE = [
  { solid: '#059669', start: '#10b981', end: '#047857' },
  { solid: '#0d9488', start: '#14b8a6', end: '#0f766e' },
  { solid: '#d97706', start: '#f59e0b', end: '#b45309' },
  { solid: '#e11d48', start: '#f43f5e', end: '#be123c' },
  { solid: '#65a30d', start: '#84cc16', end: '#4d7c0f' },
];

const polarToCartesian = (cx: number, cy: number, r: number, angleDeg: number) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
};

const describeDonutWedge = (
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
) => {
  const startOuter = polarToCartesian(cx, cy, outerR, endAngle);
  const endOuter = polarToCartesian(cx, cy, outerR, startAngle);
  const startInner = polarToCartesian(cx, cy, innerR, endAngle);
  const endInner = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M', startOuter.x, startOuter.y,
    'A', outerR, outerR, 0, largeArcFlag, 0, endOuter.x, endOuter.y,
    'L', endInner.x, endInner.y,
    'A', innerR, innerR, 0, largeArcFlag, 1, startInner.x, startInner.y,
    'Z',
  ].join(' ');
};

interface FrAnnouncement {
  id: string;
  title: string;
  message: string;
  audience: string;
  postedBy: string;
  date: string;
}

const FR_ANNOUNCEMENTS_KEY = 'frdaily_finding_roots_announcements';

const DEFAULT_FR_ANNOUNCEMENTS: FrAnnouncement[] = [
  {
    id: 'fr-ann-1',
    title: 'Weekly Team Meeting on Friday',
    message: 'All Finding Roots staff will meet on Friday at 4:00 PM to check client updates and weekly work.',
    audience: 'All Finding Roots Staff',
    postedBy: 'Nandha',
    date: new Date().toISOString().split('T')[0],
  },
  {
    id: 'fr-ann-2',
    title: 'Mark Daily Attendance',
    message: 'Please mark your attendance when you start work and update your tasks before you leave.',
    audience: 'All Team Members',
    postedBy: 'HR Team',
    date: new Date().toISOString().split('T')[0],
  },
];

export const SuperAdminDashboardPage: React.FC = () => {
  const dateFmt = useDateFormat();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const storedFrUser = getStoredFrUser();
  const callerRole = normalizeFrRole(storedFrUser.roles);
  const callerEmpId = (storedFrUser.employeeId || 'FR-ADM-01').trim();
  const isSuperAdmin = callerRole === 'FR_SUPER_ADMIN';
  const isOpsAdmin = callerRole === 'FR_ADMIN';
  const isTechSupport = callerRole === 'FR_TECH_LOGIN';

  const ownerUser = useMemo(() => {
    try {
      const raw = localStorage.getItem('frdaily_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const ownerFirstName = (ownerUser?.fullName || 'Nandha').split(' ')[0] || 'Nandha';

  const callWithPlatformSession = async <T,>(requestFn: () => Promise<T>): Promise<T> => {
    await ensurePlatformSession(false);
    try {
      return await requestFn();
    } catch (err: any) {
      const code = err?.response?.status;
      if (code === 401 || code === 403) {
        await ensurePlatformSession(true);
        return await requestFn();
      }
      throw err;
    }
  };

  // Live Platform Queries
  const {
    data: clientsResponse,
    isLoading: clientsLoading,
    isError: clientsError,
    refetch: refetchClients,
  } = useQuery({
    queryKey: ['platform-clients'],
    queryFn: () => callWithPlatformSession(() => platformApi.listClients()),
    retry: 2,
    retryDelay: 1200,
  });

  const { data: statsResponse, refetch: refetchStats } = useQuery({
    queryKey: ['platform-monitoring-stats'],
    queryFn: () => callWithPlatformSession(() => platformApi.getMonitoringStats()),
    retry: 2,
    retryDelay: 1200,
  });

  const { data: plansResponse, refetch: refetchPlans } = useQuery({
    queryKey: ['platform-plans'],
    queryFn: () => callWithPlatformSession(() => platformApi.listPlans()),
    retry: 2,
    retryDelay: 1200,
  });

  const clients: ClientOrganization[] = Array.isArray(clientsResponse?.data?.data)
    ? clientsResponse.data.data
    : [];
  const stats = statsResponse?.data?.data;
  const plans: SubscriptionPlan[] = Array.isArray(plansResponse?.data?.data)
    ? plansResponse.data.data
    : [];

  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);
  const [taskMatrixPage, setTaskMatrixPage] = useState(1);
  const [perfRefreshTick, setPerfRefreshTick] = useState(0);

  // Team Finding Roots Announcements State
  const [announcements, setAnnouncements] = useState<FrAnnouncement[]>(() => {
    try {
      const saved = localStorage.getItem(FR_ANNOUNCEMENTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    localStorage.setItem(FR_ANNOUNCEMENTS_KEY, JSON.stringify(DEFAULT_FR_ANNOUNCEMENTS));
    return DEFAULT_FR_ANNOUNCEMENTS;
  });
  const [isAddAnnouncementOpen, setIsAddAnnouncementOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annAudience, setAnnAudience] = useState('All Finding Roots Staff');

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    const item: FrAnnouncement = {
      id: `fr-ann-${Date.now()}`,
      title: annTitle.trim(),
      message: annMessage.trim(),
      audience: annAudience,
      postedBy: ownerFirstName,
      date: new Date().toISOString().split('T')[0],
    };
    const updated = [item, ...announcements];
    setAnnouncements(updated);
    localStorage.setItem(FR_ANNOUNCEMENTS_KEY, JSON.stringify(updated));
    setAnnTitle('');
    setAnnMessage('');
    setIsAddAnnouncementOpen(false);
    toast.success('Announcement posted for Team Finding Roots!');
  };

  const handleDeleteAnnouncement = (id: string) => {
    const updated = announcements.filter((a) => a.id !== id);
    setAnnouncements(updated);
    localStorage.setItem(FR_ANNOUNCEMENTS_KEY, JSON.stringify(updated));
    toast.success('Announcement removed.');
  };

  // Internal Finding Roots Team Summary & Task Matrix
  const internalTeam = useMemo(() => {
    const staff = frEmployeeService.getEmployees();
    const leaves = frEmployeeService.getLeaves();
    const attendance = frEmployeeService.getAttendanceRecords();
    const tasks = frEmployeeService.getTasks();
    const perfFlags = frEmployeeService.getPerformanceFlags();
    const flagIdSet = new Set(perfFlags.map((f) => f.employeeId.trim().toUpperCase()));
    const todayStr = new Date().toISOString().split('T')[0];
    const presentToday = attendance.filter(
      (a) => a.date === todayStr && (a.status === 'LOGGED_IN' || a.status === 'COMPLETED')
    ).length;
    const pendingLeaves = leaves.filter((l) => l.status === 'PENDING').length;

    const todoTotal = tasks.filter((t) => t.status === 'PENDING').length;
    const workingTotal = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
    const doneTotal = tasks.filter((t) => t.status === 'COMPLETED').length;

    const myTodayAtt = attendance.find(
      (a) =>
        a.date === todayStr &&
        a.employeeId.trim().toLowerCase() === callerEmpId.toLowerCase()
    );
    const myOpenTasks = tasks.filter(
      (t) =>
        t.status !== 'COMPLETED' &&
        (t.assignedToEmployeeId.trim().toLowerCase() === callerEmpId.toLowerCase() ||
          t.assignedToName.trim().toLowerCase() === (storedFrUser.fullName || '').trim().toLowerCase())
    ).length;

    const teamMaxDates = Math.max(
      1,
      new Set(
        attendance
          .filter((a) => a.status === 'LOGGED_IN' || a.status === 'COMPLETED')
          .map((a) => a.date)
      ).size
    );

    const taskMatrix = staff.map((emp) => {
      const empTasks = tasks.filter(
        (t) =>
          t.assignedToEmployeeId === emp.employeeId ||
          t.assignedToName.toLowerCase() === emp.fullName.toLowerCase()
      );
      const todo = empTasks.filter((t) => t.status === 'PENDING').length;
      const working = empTasks.filter((t) => t.status === 'IN_PROGRESS').length;
      const done = empTasks.filter((t) => t.status === 'COMPLETED').length;
      const urgent = empTasks.filter((t) => t.status !== 'COMPLETED' && t.priority === 'HIGH').length;
      const total = empTasks.length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;

      const empAttDays = new Set(
        attendance
          .filter(
            (a) =>
              (a.status === 'LOGGED_IN' || a.status === 'COMPLETED') &&
              (a.employeeId.trim().toLowerCase() === emp.employeeId.trim().toLowerCase() ||
                a.employeeName.trim().toLowerCase() === emp.fullName.trim().toLowerCase())
          )
          .map((a) => a.date)
      ).size;

      const attPct = empAttDays > 0 ? Math.min(100, Math.round((empAttDays / teamMaxDates) * 100)) : 0;
      const performanceScore =
        total > 0 && empAttDays > 0
          ? Math.round(pct * 0.6 + attPct * 0.4)
          : total > 0
          ? Math.round(pct * 0.6)
          : empAttDays > 0
          ? Math.round(attPct * 0.4)
          : 0;

      return {
        id: emp.id,
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        designation: emp.designation,
        todo,
        working,
        done,
        urgent,
        total,
        pct,
        attDays: empAttDays,
        attPct,
        performanceScore,
        isFlagged: flagIdSet.has(emp.employeeId.trim().toUpperCase()),
      };
    });

    return {
      staffCount: staff.length,
      presentToday,
      pendingLeaves,
      todoTotal,
      workingTotal,
      doneTotal,
      myShiftStatus: myTodayAtt ? myTodayAtt.status : 'NOT_LOGGED_IN',
      myOpenTasks,
      taskMatrix,
    };
  }, [callerEmpId, storedFrUser.fullName, perfRefreshTick]);

  // Add New Client Modal
  const [isAddClientOpen, setIsAddClientOpen] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientAdmin, setNewClientAdmin] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientIndustry, setNewClientIndustry] = useState('IT & Software');
  const [newClientPlan, setNewClientPlan] = useState<'FR_DAILY_PREMIUM' | 'FR_DAILY_CORE' | 'FR_DAILY_ESSENTIAL'>('FR_DAILY_PREMIUM');
  const [submitting, setSubmitting] = useState(false);

  const handleAddClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim()) return;
    setSubmitting(true);
    try {
      const slug = newClientName.toLowerCase().replace(/[^a-z0-9]/g, '');
      await platformApi.createClient({
        name: newClientName.trim(),
        slug,
        contactEmail: newClientEmail.trim() || `admin@${slug}.com`,
        contactPhone: '+919000000000',
        industry: newClientIndustry,
        planCode: newClientPlan,
        initialAdminName: newClientAdmin.trim() || 'Client Admin',
        initialAdminPassword: 'Client@12345',
      });
      await refetchClients();
      setIsAddClientOpen(false);
      setNewClientName('');
      setNewClientAdmin('');
      setNewClientEmail('');
      toast.success(`${newClientName.trim()} added!`);
    } catch (err: any) {
      toast.error('Could not add client: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const activeClientsCount = stats?.activeClients ?? clients.filter((c) => c.status === 'ACTIVE').length;
  const totalClientsCount = stats?.totalClients ?? clients.length;
  const totalUsersCount = stats?.totalUsersAcrossPlatform ?? 0;

  const [hoveredPlan, setHoveredPlan] = useState<string | null>(null);

  const planBreakdown = useMemo(() => {
    const basePlans =
      plans.length > 0
        ? plans
        : [
            { id: '1', planCode: 'FR_DAILY_ESSENTIAL', name: 'FR DAILY Essential', priceMonthly: 49, priceYearly: 490, maxEmployees: 50, description: '', includedModules: [], active: true },
            { id: '2', planCode: 'FR_DAILY_CORE', name: 'FR DAILY Core', priceMonthly: 149, priceYearly: 1490, maxEmployees: 250, description: '', includedModules: [], active: true },
            { id: '3', planCode: 'FR_DAILY_PREMIUM', name: 'FR DAILY Premium', priceMonthly: 299, priceYearly: 2990, maxEmployees: 1000, description: '', includedModules: [], active: true },
          ];
    const sorted = [...basePlans].sort((a, b) => (a.maxEmployees || 0) - (b.maxEmployees || 0));
    return sorted.map((p) => {
      const count = clients.filter((c) => c.planCode === p.planCode && c.status === 'ACTIVE').length;
      const share = clients.length > 0 ? Math.round((count / clients.length) * 100) : 0;
      const shortName =
        p.planCode === 'FR_DAILY_ESSENTIAL'
          ? 'Essential'
          : p.planCode === 'FR_DAILY_CORE'
          ? 'Core'
          : p.planCode === 'FR_DAILY_PREMIUM'
          ? 'Premium'
          : p.name.replace('FR DAILY ', '');
      const barGradient =
        p.planCode === 'FR_DAILY_ESSENTIAL'
          ? 'from-sky-400 to-blue-600 shadow-sky-500/20'
          : p.planCode === 'FR_DAILY_CORE'
          ? 'from-indigo-400 to-indigo-600 shadow-indigo-500/20'
          : 'from-emerald-400 to-teal-600 shadow-emerald-500/20';
      const dotColor =
        p.planCode === 'FR_DAILY_ESSENTIAL'
          ? 'bg-blue-500'
          : p.planCode === 'FR_DAILY_CORE'
          ? 'bg-indigo-500'
          : 'bg-emerald-500';
      return { ...p, shortName, companyCount: count, share, barGradient, dotColor };
    });
  }, [plans, clients]);

  const maxPlanCount = Math.max(1, ...planBreakdown.map((p) => p.companyCount));

  const clientStats = useMemo(() => {
    const typeMap = new Map<string, { label: string; isIt: boolean; count: number; staff: number }>();

    clients.forEach((c) => {
      const it = isItCompany(c.industry, c.name);
      const label = (c.industry || '').trim() || (it ? 'IT & Software' : 'General Business');
      const existing = typeMap.get(label);
      if (existing) {
        existing.count += 1;
        existing.staff += c.employeeCount || 0;
      } else {
        typeMap.set(label, { label, isIt: it, count: 1, staff: c.employeeCount || 0 });
      }
    });

    const total = clients.length || 0;
    let itColorIdx = 0;
    let nonItColorIdx = 0;
    const typeSlices = Array.from(typeMap.values())
      .sort((a, b) => b.count - a.count)
      .map((item) => {
        const pal = item.isIt
          ? IT_PALETTE[itColorIdx++ % IT_PALETTE.length]
          : NON_IT_PALETTE[nonItColorIdx++ % NON_IT_PALETTE.length];
        return {
          key: item.label,
          label: item.label,
          isIt: item.isIt,
          count: item.count,
          staff: item.staff,
          pct: total > 0 ? Math.round((item.count / total) * 100) : 0,
          color: pal.solid,
          gradStart: pal.start,
          gradEnd: pal.end,
        };
      });

    return {
      total,
      totalStaff: clients.reduce((s, c) => s + (c.employeeCount || 0), 0),
      typeSlices,
    };
  }, [clients]);

  const activePieSlices = useMemo(() => {
    const base = clientStats.typeSlices;
    const nonZero = base.filter((s) => s.count > 0);
    let currentAngle = 0;

    return {
      legend: base,
      segments: nonZero.map((s, idx) => {
        const fraction = clientStats.total > 0 ? s.count / clientStats.total : 0;
        const sweep = fraction * 360;
        const startAngle = currentAngle;
        const endAngle = currentAngle + sweep;
        currentAngle = endAngle;
        return {
          ...s,
          gradId: `pie-grad-${idx}`,
          startAngle,
          endAngle,
          isFullCircle: fraction >= 0.999,
        };
      }),
    };
  }, [clientStats]);

  const focusedSlice = useMemo(() => {
    if (!hoveredSlice) return null;
    return activePieSlices.legend.find((s) => s.key === hoveredSlice) || null;
  }, [hoveredSlice, activePieSlices]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. HEADER BANNER (DISTINCT OWNER vs OPERATIONS ADMIN vs TECH SUPPORT STYLING) */}
      <div
        className={`text-white rounded-2xl p-6 sm:p-7 shadow-xs relative overflow-hidden ${
          isOpsAdmin
            ? 'bg-gradient-to-r from-slate-900 via-teal-900 to-cyan-700'
            : isTechSupport
            ? 'bg-gradient-to-r from-slate-900 via-indigo-900 to-blue-800'
            : 'bg-gradient-to-r from-[#003B73] via-[#0055A5] to-[#0077CC]'
        }`}
      >
        <div className="absolute right-0 top-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-semibold backdrop-blur-sm mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isOpsAdmin
                  ? 'Finding Roots • Operations Admin Workspace'
                  : isTechSupport
                  ? 'Finding Roots • Technical Support Workspace'
                  : 'Finding Roots • Platform Owner Workspace'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Welcome back, {ownerFirstName}!
            </h1>
            <p className="text-blue-100 text-xs sm:text-sm mt-1 max-w-xl">
              {isOpsAdmin
                ? 'Operations admin view: manage client setups, subscription plans, monitoring alerts, and daily ops tasks.'
                : isTechSupport
                ? 'Technical support view: monitor live server health, review logs, and track assigned support tasks.'
                : 'Platform owner view: see all your clients, plans, team tasks, and notices in one simple place.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
            {(isSuperAdmin || isOpsAdmin) && (
              <button
                type="button"
                onClick={() => setIsAddClientOpen(true)}
                className="inline-flex items-center space-x-1.5 px-4 py-2.5 bg-white text-[#003B73] hover:bg-blue-50 text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Client</span>
              </button>
            )}

            {(isOpsAdmin || isTechSupport) && (
              <Link
                to="/portal/finding-roots/monitoring"
                className="inline-flex items-center space-x-1.5 px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold rounded-xl transition-colors"
              >
                <Activity className="w-4 h-4" />
                <span>System Monitoring</span>
              </Link>
            )}

            <div className="text-left md:text-right bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/20 shrink-0">
              <div className="text-xs text-blue-200 font-medium">
                {formatDateWithWeekday(currentTime, dateFmt)}
              </div>
              <div className="text-2xl font-black tracking-tight text-white font-mono mt-0.5">
                {currentTime.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </div>
              <div className="text-[11px] text-blue-100 mt-0.5">
                {isOpsAdmin
                  ? 'Operations Admin Portal (IST)'
                  : isTechSupport
                  ? 'Tech Support Portal (IST)'
                  : 'Owner Portal (IST)'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Operations Admin / Tech Support Compact Shift & My Tasks Bar */}
      {(isOpsAdmin || isTechSupport) && (
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:px-5 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-teal-600 shrink-0" />
              <span className="text-slate-500 font-medium">My Shift Today:</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  internalTeam.myShiftStatus === 'LOGGED_IN'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : internalTeam.myShiftStatus === 'COMPLETED'
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                {internalTeam.myShiftStatus === 'LOGGED_IN'
                  ? 'Clocked In'
                  : internalTeam.myShiftStatus === 'COMPLETED'
                  ? 'Shift Completed'
                  : 'Not Clocked In'}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <ListTodo className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="text-slate-500 font-medium">My Assigned Tasks:</span>
              <span className="font-extrabold text-slate-900 font-mono">{internalTeam.myOpenTasks} Open</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/portal/finding-roots/attendance"
              className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold"
            >
              <CalendarCheck className="w-3.5 h-3.5" />
              <span>My Attendance</span>
            </Link>
            <Link
              to="/portal/finding-roots/tasks"
              className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
            >
              <span>Open My Tasks</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* 2. TOP 5 SIMPLE METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Total Clients */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Clients</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-2xl font-extrabold text-slate-900">{totalClientsCount}</span>
            </div>
          </div>
          <Link
            to={isTechSupport ? '/portal/finding-roots/monitoring' : '/portal/finding-roots/clients'}
            className="text-[11px] font-bold text-blue-600 hover:underline mt-3 flex items-center"
          >
            {isTechSupport ? 'Check System Health' : 'View All Clients'} &rarr;
          </Link>
        </div>

        {/* Active Clients */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Active Clients</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-2xl font-extrabold text-slate-900">{activeClientsCount}</span>
            </div>
          </div>
          <Link
            to={isTechSupport ? '/portal/finding-roots/monitoring' : '/portal/finding-roots/clients'}
            className="text-[11px] font-bold text-emerald-600 hover:underline mt-3 flex items-center"
          >
            {isTechSupport ? 'View Live Status' : 'View Active Clients'} &rarr;
          </Link>
        </div>

        {/* Total Users */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Users</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-2xl font-extrabold text-slate-900">{totalUsersCount}</span>
              <span className="text-[10px] text-blue-600 font-bold">Active</span>
            </div>
          </div>
          <Link
            to={isTechSupport ? '/portal/finding-roots/employees' : '/portal/finding-roots/users-rbac'}
            className="text-[11px] font-bold text-blue-600 hover:underline mt-3 flex items-center"
          >
            {isTechSupport ? 'View Team Directory' : 'View All Users'} &rarr;
          </Link>
        </div>

        {/* Staff Present Today */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Staff Present Today</p>
            <div className="flex items-baseline space-x-1.5 mt-1">
              <span className="text-2xl font-extrabold text-slate-900">{internalTeam.presentToday}</span>
              <span className="text-[10px] text-slate-500 font-semibold">of {internalTeam.staffCount}</span>
            </div>
          </div>
          <Link to="/portal/finding-roots/attendance" className="text-[11px] font-bold text-emerald-600 hover:underline mt-3 flex items-center">
            View Attendance &rarr;
          </Link>
        </div>

        {/* 5th Card: Pending Leaves (Owner Approval) OR Open Ops Tasks (Admin / Tech) */}
        {isSuperAdmin ? (
          <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200 shadow-2xs flex flex-col justify-between">
            <div>
              <p className="text-[10px] uppercase font-bold text-amber-700 tracking-wider">Pending Leaves</p>
              <div className="flex items-baseline space-x-1.5 mt-1">
                <span className="text-2xl font-extrabold text-amber-900">{internalTeam.pendingLeaves}</span>
              </div>
            </div>
            <Link to="/portal/finding-roots/leaves" className="text-[11px] font-bold text-amber-800 hover:underline mt-3 flex items-center">
              Review Leaves &rarr;
            </Link>
          </div>
        ) : (
          <div className="bg-indigo-50/60 p-4 rounded-xl border border-indigo-200 shadow-2xs flex flex-col justify-between">
            <div>
              <p className="text-[10px] uppercase font-bold text-indigo-700 tracking-wider">Team Open Tasks</p>
              <div className="flex items-baseline space-x-1.5 mt-1">
                <span className="text-2xl font-extrabold text-indigo-900">
                  {internalTeam.todoTotal + internalTeam.workingTotal}
                </span>
              </div>
            </div>
            <Link to="/portal/finding-roots/tasks" className="text-[11px] font-bold text-indigo-700 hover:underline mt-3 flex items-center">
              Manage Tasks &rarr;
            </Link>
          </div>
        )}
      </div>

      {/* 3. MAIN OWNER WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Your Client Companies — Clear & Professional Pie Chart */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-4">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <PieChartIcon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Your Client Companies</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Types of businesses using FR Daily.
                  </p>
                </div>
              </div>

              <Link
                to="/portal/finding-roots/clients"
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 text-xs font-bold text-blue-600 border border-slate-200/70 transition-colors whitespace-nowrap shrink-0"
              >
                <span>See All Clients</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {clientsLoading ? (
              <div className="p-10 text-center text-xs text-slate-400">Loading client chart...</div>
            ) : clientsError ? (
              <div className="p-10 text-center space-y-2.5">
                <p className="text-xs text-slate-500">Could not load client companies right now.</p>
                <button
                  type="button"
                  onClick={async () => {
                    await ensurePlatformSession(true).catch(() => null);
                    await Promise.all([refetchClients(), refetchStats(), refetchPlans()]);
                  }}
                  className="px-4 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            ) : clients.length === 0 ? (
              <div className="p-10 text-center space-y-2.5">
                <p className="text-xs font-semibold text-slate-600">No clients added yet.</p>
                <button
                  type="button"
                  onClick={() => setIsAddClientOpen(true)}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  + Add Client
                </button>
              </div>
            ) : (
              <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center bg-gradient-to-b from-white to-slate-50/40">
                {/* Left: Executive SVG Gradient Donut Chart */}
                <div className="md:col-span-5 flex flex-col items-center justify-center py-2">
                  <div className="relative w-48 h-48 sm:w-56 sm:h-56 flex items-center justify-center">
                    <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible">
                      <defs>
                        {activePieSlices.segments.map((seg) => (
                          <linearGradient key={seg.gradId} id={seg.gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor={seg.gradStart} />
                            <stop offset="100%" stopColor={seg.gradEnd} />
                          </linearGradient>
                        ))}
                        <filter id="pieSoftShadow" x="-15%" y="-15%" width="130%" height="130%">
                          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#0f172a" floodOpacity="0.08" />
                        </filter>
                      </defs>

                      {/* Outer Precision Dial Ring */}
                      <circle
                        cx="120"
                        cy="120"
                        r="110"
                        fill="transparent"
                        stroke="#e2e8f0"
                        strokeWidth="1.5"
                        strokeDasharray="2 6"
                      />

                      {/* Subtle Base Track */}
                      <circle
                        cx="120"
                        cy="120"
                        r="82"
                        fill="transparent"
                        stroke="#f1f5f9"
                        strokeWidth="32"
                      />

                      <g filter="url(#pieSoftShadow)">
                        {activePieSlices.segments.map((seg) => {
                          const isDimmed = hoveredSlice !== null && hoveredSlice !== seg.key;
                          const isActive = hoveredSlice === seg.key;
                          const outerR = isActive ? 102 : 98;
                          const innerR = 64;

                          if (seg.isFullCircle) {
                            const midR = (outerR + innerR) / 2;
                            const strokeW = outerR - innerR;
                            return (
                              <circle
                                key={seg.key}
                                cx="120"
                                cy="120"
                                r={midR}
                                fill="transparent"
                                stroke={`url(#${seg.gradId})`}
                                strokeWidth={strokeW}
                                className="transition-all duration-300 cursor-pointer"
                                style={{ opacity: isDimmed ? 0.35 : 1 }}
                                onMouseEnter={() => setHoveredSlice(seg.key)}
                                onMouseLeave={() => setHoveredSlice(null)}
                              />
                            );
                          }

                          return (
                            <path
                              key={seg.key}
                              d={describeDonutWedge(120, 120, innerR, outerR, seg.startAngle, seg.endAngle)}
                              fill={`url(#${seg.gradId})`}
                              stroke="#ffffff"
                              strokeWidth="2.5"
                              strokeLinejoin="round"
                              className="transition-all duration-300 cursor-pointer"
                              style={{ opacity: isDimmed ? 0.35 : 1 }}
                              onMouseEnter={() => setHoveredSlice(seg.key)}
                              onMouseLeave={() => setHoveredSlice(null)}
                            />
                          );
                        })}
                      </g>
                    </svg>

                    {/* Center Glass Disc Readout */}
                    <div className="absolute w-28 h-28 rounded-full bg-white shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center pointer-events-none px-2">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">
                        {focusedSlice ? 'Share' : 'Total'}
                      </span>
                      <span className="text-2xl font-black text-slate-900 leading-none tracking-tight mt-0.5">
                        {focusedSlice ? `${focusedSlice.pct}%` : clientStats.total}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 truncate max-w-[96px] mt-1">
                        {focusedSlice
                          ? focusedSlice.label
                          : clientStats.total === 1
                          ? '1 Company'
                          : `${clientStats.total} Companies`}
                      </span>
                    </div>
                  </div>

                  {/* Clean Total Staff Caption */}
                  <p className="mt-2 text-[11px] font-medium text-slate-400">
                    {clientStats.totalStaff} {clientStats.totalStaff === 1 ? 'employee' : 'employees'} across all clients
                  </p>
                </div>

                {/* Right: Clean Business Types Breakdown + Minor Color Key */}
                <div className="md:col-span-7 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Business Types
                    </p>
                    <div className="flex items-center space-x-3 text-[11px] text-slate-500">
                      <span className="inline-flex items-center space-x-1.5">
                        <span className="w-2 h-2 rounded-full bg-indigo-500" />
                        <span>Blue = Tech</span>
                      </span>
                      <span className="inline-flex items-center space-x-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>Green / Warm = Other</span>
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {activePieSlices.legend.map((item) => {
                      const active = hoveredSlice === item.key;
                      return (
                        <div
                          key={item.key}
                          onMouseEnter={() => setHoveredSlice(item.key)}
                          onMouseLeave={() => setHoveredSlice(null)}
                          className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                            active
                              ? 'bg-white border-slate-300 shadow-xs'
                              : 'bg-white border-slate-200/80 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center space-x-2.5">
                              <span
                                className="w-3 h-3 rounded-sm shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="font-bold text-slate-900">{item.label}</span>
                            </div>
                            <span className="font-mono font-extrabold text-slate-900 shrink-0">
                              {item.pct}%
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-500 mt-1 pl-5.5">
                            {item.count} {item.count === 1 ? 'company' : 'companies'} &bull; {item.staff} staff
                          </div>

                          <div className="w-full h-1.5 rounded-full bg-slate-100 mt-2.5 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${item.pct}%`,
                                backgroundColor: item.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Client Plans — Clean Vertical Bar Graph (Basic English) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-4">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Client Plans</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Number of companies using each plan.
                  </p>
                </div>
              </div>
              <Link
                to="/portal/finding-roots/subscriptions"
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 text-xs font-bold text-blue-600 border border-slate-200/70 transition-colors whitespace-nowrap shrink-0"
              >
                <span>View Plans</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-6 bg-gradient-to-b from-white to-slate-50/40">
              {/* Bar Graph Area */}
              <div className="relative flex">
                {/* Left Y-Axis Scale */}
                <div className="flex flex-col justify-between pr-3 pb-16 pt-6 text-[10px] font-mono font-bold text-slate-400 select-none text-right w-9 shrink-0">
                  <span>{maxPlanCount}</span>
                  {maxPlanCount > 1 && <span>{Math.ceil(maxPlanCount / 2)}</span>}
                  <span>0</span>
                </div>

                {/* Grid + Bars */}
                <div className="flex-1 flex flex-col">
                  <div className="relative h-48 border-b border-slate-200 flex items-end justify-around px-2 sm:px-6 pt-6">
                    {/* Subtle Horizontal Grid Lines */}
                    <div className="absolute inset-x-0 top-6 border-t border-dashed border-slate-200/80 pointer-events-none" />
                    {maxPlanCount > 1 && (
                      <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-200/80 pointer-events-none" />
                    )}

                    {planBreakdown.map((plan) => {
                      const heightPct = maxPlanCount > 0 ? Math.round((plan.companyCount / maxPlanCount) * 100) : 0;
                      const isActive = hoveredPlan === plan.planCode;
                      const isDimmed = hoveredPlan !== null && !isActive;

                      return (
                        <div
                          key={plan.planCode}
                          onMouseEnter={() => setHoveredPlan(plan.planCode)}
                          onMouseLeave={() => setHoveredPlan(null)}
                          className="relative z-10 flex flex-col items-center justify-end h-full w-20 sm:w-24 cursor-pointer group"
                          style={{ opacity: isDimmed ? 0.55 : 1, transition: 'opacity 200ms ease' }}
                        >
                          {/* Value Label Above Bar */}
                          <span
                            className={`mb-2 px-2 py-0.5 rounded-full text-[11px] font-bold transition-transform ${
                              plan.companyCount > 0
                                ? 'bg-slate-900 text-white shadow-2xs group-hover:-translate-y-0.5'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {plan.companyCount} {plan.companyCount === 1 ? 'client' : 'clients'}
                          </span>

                          {/* Soft Column Background Slot + Filled Bar */}
                          <div className="w-12 sm:w-14 h-[136px] rounded-t-xl bg-slate-100/60 flex items-end justify-center overflow-hidden p-0.5 pb-0">
                            {plan.companyCount > 0 ? (
                              <div
                                className={`w-full rounded-t-lg bg-gradient-to-t ${plan.barGradient} shadow-sm transition-all duration-500 group-hover:brightness-105`}
                                style={{ height: `${Math.max(heightPct, 14)}%` }}
                              />
                            ) : (
                              <div className="w-full h-1.5 rounded-t bg-slate-200" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* X-Axis Labels Under Each Bar */}
                  <div className="grid grid-cols-3 gap-2 pt-3 px-1 sm:px-4">
                    {planBreakdown.map((plan) => (
                      <div
                        key={plan.planCode}
                        onMouseEnter={() => setHoveredPlan(plan.planCode)}
                        onMouseLeave={() => setHoveredPlan(null)}
                        className="text-center cursor-pointer"
                      >
                        <div className="inline-flex items-center justify-center space-x-1.5">
                          <span className={`w-2 h-2 rounded-full ${plan.dotColor}`} />
                          <span className="text-xs font-bold text-slate-900">{plan.shortName}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Up to {plan.maxEmployees.toLocaleString()} staff
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Internal Employee Performance Graph + Exact Matrix (Super Admin & Operations Admin) */}
          {(isSuperAdmin || isOpsAdmin) && (
            <FrTeamPerformancePanel
              refreshToken={perfRefreshTick}
              onFlagChange={() => setPerfRefreshTick((t) => t + 1)}
            />
          )}
        </div>

        {/* Right Column: Team Announcements */}
        <div className="space-y-6">
          {/* Team Finding Roots Internal Announcements */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Megaphone className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Team Notices</h2>
                  <p className="text-[11px] text-slate-500">News for Finding Roots team</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddAnnouncementOpen(true)}
                className="inline-flex items-center space-x-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Post</span>
              </button>
            </div>

            {announcements.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No notices yet. Click "Post" to share an update with your team.
              </p>
            ) : (
              <div className="space-y-3 divide-y divide-slate-100">
                {announcements.map((item) => (
                  <div key={item.id} className="pt-3 first:pt-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-900 leading-snug">{item.title}</h3>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnnouncement(item.id)}
                        title="Delete notice"
                        className="text-slate-300 hover:text-rose-600 transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{item.message}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                        {item.audience}
                      </span>
                      <span>
                        {item.postedBy} &bull; {formatDisplayDate(item.date, dateFmt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Internal Finding Roots Team Task Matrix (Basic English) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <ListTodo className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Team Task Matrix</h2>
                  <p className="text-[11px] text-slate-500">Work status for Finding Roots staff</p>
                </div>
              </div>
              <Link
                to="/portal/finding-roots/tasks"
                className="inline-flex items-center space-x-1 text-xs font-bold text-blue-600 hover:text-blue-800 whitespace-nowrap shrink-0"
              >
                <span>All Tasks</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-5 space-y-4">
              {/* Overall Team Counts */}
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-center">
                  <div className="text-[10px] font-bold uppercase text-slate-400">To Do</div>
                  <div className="text-lg font-extrabold text-slate-800 font-mono mt-0.5">
                    {internalTeam.todoTotal}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200/70 text-center">
                  <div className="text-[10px] font-bold uppercase text-blue-600">Working</div>
                  <div className="text-lg font-extrabold text-blue-900 font-mono mt-0.5">
                    {internalTeam.workingTotal}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-center">
                  <div className="text-[10px] font-bold uppercase text-emerald-700">Done</div>
                  <div className="text-lg font-extrabold text-emerald-900 font-mono mt-0.5">
                    {internalTeam.doneTotal}
                  </div>
                </div>
              </div>

              {/* Per-Employee Matrix Rows (Paginated 5 per page) */}
              {internalTeam.taskMatrix.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">No staff members added yet.</p>
              ) : (() => {
                const MATRIX_PAGE_SIZE = 5;
                const totalMatrixPages = Math.max(
                  1,
                  Math.ceil(internalTeam.taskMatrix.length / MATRIX_PAGE_SIZE)
                );
                const safeMatrixPage = Math.min(taskMatrixPage, totalMatrixPages);
                const pagedRows = internalTeam.taskMatrix.slice(
                  (safeMatrixPage - 1) * MATRIX_PAGE_SIZE,
                  safeMatrixPage * MATRIX_PAGE_SIZE
                );

                return (
                  <div className="space-y-3">
                    {pagedRows.map((row) => (
                      <div
                        key={row.id}
                        className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/30 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center space-x-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-[11px] shrink-0">
                              {row.fullName.substring(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-bold text-slate-900 truncate">{row.fullName}</p>
                                {row.isFlagged && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200 text-[9px] font-bold shrink-0">
                                    <Flag className="w-2.5 h-2.5" />
                                    <span>Flagged</span>
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate">{row.designation}</p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[10px] font-bold">
                              {row.pct}% Done
                            </span>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {row.done} of {row.total} tasks
                            </p>
                          </div>
                        </div>

                        {/* 4-Column Clear Task Breakdown */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center">
                          <div className="py-1.5 px-1 rounded-lg bg-white border border-slate-200/70">
                            <div className="text-[9px] font-bold uppercase text-slate-400">To Do</div>
                            <div className="text-xs font-extrabold text-slate-800 font-mono mt-0.5">{row.todo}</div>
                          </div>
                          <div className="py-1.5 px-1 rounded-lg bg-white border border-blue-200/70">
                            <div className="text-[9px] font-bold uppercase text-blue-600">Working</div>
                            <div className="text-xs font-extrabold text-blue-700 font-mono mt-0.5">{row.working}</div>
                          </div>
                          <div className="py-1.5 px-1 rounded-lg bg-white border border-emerald-200/70">
                            <div className="text-[9px] font-bold uppercase text-emerald-600">Done</div>
                            <div className="text-xs font-extrabold text-emerald-700 font-mono mt-0.5">{row.done}</div>
                          </div>
                          <div
                            className={`py-1.5 px-1 rounded-lg bg-white border ${
                              row.urgent > 0 ? 'border-rose-200 bg-rose-50/40' : 'border-slate-200/70'
                            }`}
                          >
                            <div
                              className={`text-[9px] font-bold uppercase ${
                                row.urgent > 0 ? 'text-rose-600' : 'text-slate-400'
                              }`}
                            >
                              Urgent
                            </div>
                            <div
                              className={`text-xs font-extrabold font-mono mt-0.5 ${
                                row.urgent > 0 ? 'text-rose-700' : 'text-slate-600'
                              }`}
                            >
                              {row.urgent}
                            </div>
                          </div>
                        </div>

                        {/* Completion Bar */}
                        <div className="w-full h-1.5 rounded-full bg-slate-200/70 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}

                    {totalMatrixPages > 1 && (
                      <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span>
                          Showing {(safeMatrixPage - 1) * MATRIX_PAGE_SIZE + 1}–
                          {Math.min(
                            safeMatrixPage * MATRIX_PAGE_SIZE,
                            internalTeam.taskMatrix.length
                          )}{' '}
                          of {internalTeam.taskMatrix.length}
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setTaskMatrixPage((p) => Math.max(1, p - 1))}
                            disabled={safeMatrixPage === 1}
                            className="px-2 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
                          >
                            Prev
                          </button>
                          {Array.from({ length: totalMatrixPages }, (_, i) => i + 1).map((pg) => (
                            <button
                              key={pg}
                              type="button"
                              onClick={() => setTaskMatrixPage(pg)}
                              className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                                safeMatrixPage === pg
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {pg}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              setTaskMatrixPage((p) => Math.min(totalMatrixPages, p + 1))
                            }
                            disabled={safeMatrixPage === totalMatrixPages}
                            className="px-2 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* ADD NEW CLIENT MODAL */}
      <Modal
        isOpen={isAddClientOpen}
        onClose={() => setIsAddClientOpen(false)}
        title="Add New Client"
      >
        <form onSubmit={handleAddClientSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Sunrise Retail Pvt Ltd"
              value={newClientName}
              onChange={(e) => setNewClientName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Person Name</label>
            <input
              type="text"
              placeholder="e.g. Rajesh Kumar"
              value={newClientAdmin}
              onChange={(e) => setNewClientAdmin(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
            <input
              type="email"
              placeholder="e.g. admin@company.com"
              value={newClientEmail}
              onChange={(e) => setNewClientEmail(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Company Type</label>
            <select
              value={newClientIndustry}
              onChange={(e) => setNewClientIndustry(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="IT & Software">IT &amp; Software (IT)</option>
              <option value="Cloud & Tech Services">Cloud &amp; Tech Services (IT)</option>
              <option value="Digital & Data Services">Digital &amp; Data Services (IT)</option>
              <option value="Logistics & Supply Chain">Logistics &amp; Delivery (Non-IT)</option>
              <option value="Retail & Shops">Retail &amp; Shops (Non-IT)</option>
              <option value="Manufacturing & Factory">Factory &amp; Manufacturing (Non-IT)</option>
              <option value="Healthcare & Clinics">Healthcare &amp; Clinics (Non-IT)</option>
              <option value="Education & Schools">Education &amp; Schools (Non-IT)</option>
              <option value="Finance & Banking">Finance &amp; Banking (Non-IT)</option>
              <option value="Food & Hospitality">Food &amp; Hospitality (Non-IT)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Plan</label>
            <select
              value={newClientPlan}
              onChange={(e) => setNewClientPlan(e.target.value as any)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="FR_DAILY_PREMIUM">Premium (All Features)</option>
              <option value="FR_DAILY_CORE">Core (Main Features)</option>
              <option value="FR_DAILY_ESSENTIAL">Essential (Attendance &amp; Staff)</option>
            </select>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddClientOpen(false)}
              className="px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Adding...' : 'Add Client'}
            </button>
          </div>
        </form>
      </Modal>

      {/* POST TEAM NOTICE MODAL */}
      <Modal
        isOpen={isAddAnnouncementOpen}
        onClose={() => setIsAddAnnouncementOpen(false)}
        title="Post Team Notice"
      >
        <form onSubmit={handleCreateAnnouncement} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Monthly Team Meeting"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">For Team</label>
            <select
              value={annAudience}
              onChange={(e) => setAnnAudience(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="All Finding Roots Staff">All Finding Roots Staff</option>
              <option value="Engineering & Development">Engineering &amp; Development</option>
              <option value="Technical Support">Technical Support</option>
              <option value="HR & Operations">HR &amp; Operations</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message *</label>
            <textarea
              rows={3}
              required
              placeholder="Write your notice for Team Finding Roots..."
              value={annMessage}
              onChange={(e) => setAnnMessage(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddAnnouncementOpen(false)}
              className="px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer"
            >
              Post Notice
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
