import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { clientApi, OnboardingChecklist } from '../../../services/api';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import {
  UserCheck,
  CheckCircle2,
  Laptop,
  CreditCard,
  GraduationCap,
  Building2,
  PhoneCall,
  Plus,
  RefreshCw,
  Sparkles,
  Search,
  Briefcase,
  Gift,
  Check,
  Trash2,
  ArrowRight
} from 'lucide-react';

interface EnhancedOnboardingItem extends OnboardingChecklist {
  department?: string;
  role?: string;
  kitType?: string;
  startDate?: string;
}

const STORAGE_KEY = 'frdaily_onboarding_checklists';

// Initial realistic starter joiners so non-tech users always have clear examples
const DEFAULT_CHECKLISTS: EnhancedOnboardingItem[] = [
  {
    id: 'onb-001',
    employeeId: 'EMP-001',
    employeeName: 'Nandhu',
    department: 'Engineering & Tech',
    role: 'Full Stack Engineer',
    kitType: 'Full Office & Tech Pack',
    startDate: '2026-11-01',
    welcomeKitIssued: true,
    systemAssetIssued: true,
    idCardIssued: true,
    mandatoryTrainingCompleted: true,
    bankDetailsSubmitted: false,
    emergencyContactSubmitted: false,
    progressPercent: 67,
    overallStatus: 'IN_PROGRESS',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'onb-002',
    employeeId: 'EMP-002',
    employeeName: 'Rahul Sharma',
    department: 'Sales & Growth',
    role: 'Account Executive',
    kitType: 'Standard Remote Pack',
    startDate: '2026-11-05',
    welcomeKitIssued: true,
    systemAssetIssued: true,
    idCardIssued: true,
    mandatoryTrainingCompleted: true,
    bankDetailsSubmitted: true,
    emergencyContactSubmitted: false,
    progressPercent: 83,
    overallStatus: 'IN_PROGRESS',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'onb-003',
    employeeId: 'EMP-003',
    employeeName: 'Priya Verma',
    department: 'Product & Design',
    role: 'UI/UX Designer',
    kitType: 'Full Office & Tech Pack',
    startDate: '2026-10-25',
    welcomeKitIssued: true,
    systemAssetIssued: true,
    idCardIssued: true,
    mandatoryTrainingCompleted: true,
    bankDetailsSubmitted: true,
    emergencyContactSubmitted: true,
    progressPercent: 100,
    overallStatus: 'COMPLETED',
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
  },
];

const TASK_DEFINITIONS = [
  {
    key: 'welcomeKitIssued' as const,
    title: 'Welcome Kit & Swag',
    description: 'T-shirt, notebook, coffee mug & company welcome bag',
    icon: Gift,
    category: 'Welcome Swag',
  },
  {
    key: 'systemAssetIssued' as const,
    title: 'Work Laptop & Gear',
    description: 'Pre-configured laptop, power charger & wireless mouse',
    icon: Laptop,
    category: 'IT Hardware',
  },
  {
    key: 'idCardIssued' as const,
    title: 'Office ID & Access Pass',
    description: 'Building access card, door pass & biometric registration',
    icon: CreditCard,
    category: 'Office Access',
  },
  {
    key: 'mandatoryTrainingCompleted' as const,
    title: 'First-Week Orientation',
    description: 'Company values, team introduction & safety guidelines',
    icon: GraduationCap,
    category: 'Orientation',
  },
  {
    key: 'bankDetailsSubmitted' as const,
    title: 'Bank & Salary Account',
    description: 'Salary direct-deposit details and identity documents',
    icon: Building2,
    category: 'Payroll & HR',
  },
  {
    key: 'emergencyContactSubmitted' as const,
    title: 'Emergency Contact Info',
    description: 'Family contact number and healthcare contact details',
    icon: PhoneCall,
    category: 'Safety & HR',
  },
];

export default function OnboardingPage() {
  const [checklists, setChecklists] = useState<EnhancedOnboardingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_PROGRESS' | 'COMPLETED'>('ALL');

  // Form state for creating a new onboarding record
  const [empId, setEmpId] = useState('');
  const [empName, setEmpName] = useState('');
  const [department, setDepartment] = useState('Engineering & Tech');
  const [role, setRole] = useState('Software Developer');
  const [kitType, setKitType] = useState('Full Office & Tech Pack');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [submitting, setSubmitting] = useState(false);

  // Load from local storage or backend
  const loadChecklists = async () => {
    try {
      setLoading(true);
      // First check local storage cache
      const localData = localStorage.getItem(STORAGE_KEY);
      let mergedList: EnhancedOnboardingItem[] = DEFAULT_CHECKLISTS;
      if (localData) {
        try {
          const parsed = JSON.parse(localData);
          if (Array.isArray(parsed) && parsed.length > 0) {
            mergedList = parsed;
          }
        } catch (e) {
          console.warn('Error parsing cached checklists:', e);
        }
      }

      // Try fetching from backend API
      try {
        const res = await clientApi.getOnboardingChecklists();
        if (res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
          const apiItems = res.data.data;
          // Merge API items with local metadata (department, role, kitType)
          const updated = [...mergedList];
          for (const apiItem of apiItems) {
            const idx = updated.findIndex((x) => x.employeeId === apiItem.employeeId);
            if (idx >= 0) {
              updated[idx] = { ...updated[idx], ...apiItem };
            } else {
              updated.push({
                ...apiItem,
                department: 'General Staff',
                role: 'Team Member',
                kitType: 'Standard Welcome Pack',
                startDate: new Date().toISOString().split('T')[0],
              });
            }
          }
          mergedList = updated;
        }
      } catch (apiErr) {
        // Backend might be offline or initializing - smoothly fallback to cached data
        console.info('Backend sync deferred, using local onboarding records.');
      }

      setChecklists(mergedList);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mergedList));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChecklists();
  }, []);

  // Recalculate percent and status
  const calculateProgress = (item: Partial<EnhancedOnboardingItem>) => {
    const totalTasks = TASK_DEFINITIONS.length;
    let completedCount = 0;
    for (const t of TASK_DEFINITIONS) {
      if (item[t.key]) completedCount++;
    }
    const percent = Math.round((completedCount / totalTasks) * 100);
    const overallStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' =
      percent === 100 ? 'COMPLETED' : percent === 0 ? 'NOT_STARTED' : 'IN_PROGRESS';
    return { percent, overallStatus };
  };

  // Quick next employee ID generator
  const getNextEmployeeId = () => {
    const existingNums = checklists
      .map((c) => {
        const match = c.employeeId.match(/\d+/);
        return match ? parseInt(match[0], 10) : 0;
      })
      .filter((n) => !isNaN(n));
    const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1;
    return `EMP-${String(nextNum).padStart(3, '0')}`;
  };

  const handleOpenAddModal = () => {
    setEmpId(getNextEmployeeId());
    setEmpName('');
    setDepartment('Engineering & Tech');
    setRole('Software Developer');
    setKitType('Full Office & Tech Pack');
    setStartDate(new Date().toISOString().split('T')[0]);
    setIsNewModalOpen(true);
  };

  // Create new onboarding checklist
  const handleCreateChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empId.trim() || !empName.trim()) {
      toast.error('Please enter both Employee ID and Full Name.');
      return;
    }

    // Check if ID already exists
    if (checklists.some((c) => c.employeeId.toLowerCase() === empId.trim().toLowerCase())) {
      toast.error(`Employee ID "${empId.trim()}" is already in onboarding.`);
      return;
    }

    setSubmitting(true);

    const newItem: EnhancedOnboardingItem = {
      id: `onb-${Date.now()}`,
      employeeId: empId.trim(),
      employeeName: empName.trim(),
      department,
      role,
      kitType,
      startDate,
      welcomeKitIssued: false,
      systemAssetIssued: false,
      idCardIssued: false,
      mandatoryTrainingCompleted: false,
      bankDetailsSubmitted: false,
      emergencyContactSubmitted: false,
      progressPercent: 0,
      overallStatus: 'NOT_STARTED',
      createdAt: new Date().toISOString(),
    };

    // Optimistically add to state and local storage immediately
    const updatedList = [newItem, ...checklists];
    setChecklists(updatedList);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));

    toast.success(`Welcome journey started for ${empName.trim()}!`);
    setIsNewModalOpen(false);
    setSubmitting(false);

    // Sync with backend API in the background
    try {
      await clientApi.createOnboardingChecklist(empId.trim(), empName.trim());
    } catch (err: any) {
      console.info('Backend registration logged locally. Continuing seamlessly.');
    }
  };

  // Toggle single milestone task
  const handleToggleTask = async (
    employeeId: string,
    taskKey: string,
    currentVal: boolean
  ) => {
    const newVal = !currentVal;

    // Optimistic update
    const updated = checklists.map((item) => {
      if (item.employeeId === employeeId) {
        const copy: any = { ...item, [taskKey]: newVal };
        const { percent, overallStatus } = calculateProgress(copy);
        return {
          ...copy,
          progressPercent: percent,
          overallStatus,
          completedAt: percent === 100 ? new Date().toISOString() : undefined,
        };
      }
      return item;
    });

    setChecklists(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    const targetEmp = updated.find((x) => x.employeeId === employeeId);
    if (targetEmp && targetEmp.progressPercent === 100) {
      toast.success(`🎉 ${targetEmp.employeeName || 'Employee'} is now 100% Onboarded!`);
    }

    // Background sync to backend
    try {
      await clientApi.updateOnboardingTask(employeeId, taskKey, newVal);
    } catch (err) {
      console.info('Task milestone update saved locally.');
    }
  };

  // Mark all 6 milestones complete in 1 click
  const handleMarkAllComplete = async (employeeId: string) => {
    const updated = checklists.map((item) => {
      if (item.employeeId === employeeId) {
        return {
          ...item,
          welcomeKitIssued: true,
          systemAssetIssued: true,
          idCardIssued: true,
          mandatoryTrainingCompleted: true,
          bankDetailsSubmitted: true,
          emergencyContactSubmitted: true,
          progressPercent: 100,
          overallStatus: 'COMPLETED' as const,
          completedAt: new Date().toISOString(),
        };
      }
      return item;
    });

    setChecklists(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    toast.success('All onboarding tasks marked complete!');

    // Update backend for each task
    for (const t of TASK_DEFINITIONS) {
      try {
        await clientApi.updateOnboardingTask(employeeId, t.key, true);
      } catch (e) {
        // Ignored
      }
    }
  };

  // Delete an onboarding record
  const handleDelete = (item: EnhancedOnboardingItem) => {
    if (window.confirm(`Remove onboarding tracker for ${item.employeeName || item.employeeId}?`)) {
      const remaining = checklists.filter((c) => c.employeeId !== item.employeeId);
      setChecklists(remaining);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
      toast.success('Onboarding record removed.');
    }
  };

  // Filtered list
  const filteredList = checklists.filter((item) => {
    const term = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !term ||
      (item.employeeName && item.employeeName.toLowerCase().includes(term)) ||
      item.employeeId.toLowerCase().includes(term) ||
      (item.department && item.department.toLowerCase().includes(term)) ||
      (item.role && item.role.toLowerCase().includes(term));

    if (!matchesSearch) return false;

    if (statusFilter === 'COMPLETED') {
      return item.progressPercent === 100;
    }
    if (statusFilter === 'IN_PROGRESS') {
      return item.progressPercent < 100;
    }
    return true;
  });

  // KPI Calculations
  const activeCount = checklists.filter((c) => c.progressPercent < 100).length;
  const completedCount = checklists.filter((c) => c.progressPercent === 100).length;
  const welcomeKitsGiven = checklists.filter((c) => c.welcomeKitIssued).length;
  const laptopsGiven = checklists.filter((c) => c.systemAssetIssued).length;
  const averageReadiness =
    checklists.length > 0
      ? Math.round(checklists.reduce((acc, c) => acc + c.progressPercent, 0) / checklists.length)
      : 0;

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* 1. PAGE HEADER & QUICK ACTIONS                                */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center space-x-1">
              <Gift className="w-3.5 h-3.5 text-emerald-600" />
              <span>First 30 Days Experience</span>
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs text-slate-500 font-medium">Simple 6-Step Checklist</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
            Employee Onboarding &amp; Welcome Kit
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Track equipment delivery, welcome swag, building access, and first-week orientation so
            every new joiner feels welcome from Day 1.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            onClick={loadChecklists}
            className="p-2.5 text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all cursor-pointer"
            title="Refresh List"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>

          <Link
            to="/portal/client/documents"
            className="inline-flex items-center space-x-2 px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl shadow-2xs transition-all"
          >
            <UserCheck className="w-4 h-4 text-blue-600" />
            <span>Joining Papers &amp; KYC</span>
          </Link>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold rounded-xl shadow-xs hover:shadow transition-all cursor-pointer transform hover:-translate-y-0.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Joiner</span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. KPI STATS BANNER                                           */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Active In Onboarding */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              In Onboarding
            </p>
            <p className="text-2xl font-black text-blue-600 mt-1 font-mono">{activeCount}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Active orientation</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Welcome Kits Delivered */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Welcome Kits
            </p>
            <p className="text-2xl font-black text-amber-600 mt-1 font-mono">
              {welcomeKitsGiven}
              <span className="text-xs text-slate-400 font-normal"> / {checklists.length}</span>
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">Swag boxes delivered</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
        </div>

        {/* Workstation & Laptops Issued */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Laptops Issued
            </p>
            <p className="text-2xl font-black text-indigo-600 mt-1 font-mono">
              {laptopsGiven}
              <span className="text-xs text-slate-400 font-normal"> / {checklists.length}</span>
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">Ready for work</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Laptop className="w-5 h-5" />
          </div>
        </div>

        {/* Fully Ready (100%) */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              100% Ready
            </p>
            <p className="text-2xl font-black text-emerald-600 mt-1 font-mono">{completedCount}</p>
            <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">
              Avg. readiness: {averageReadiness}%
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. SEARCH & STATUS FILTER BAR                                */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Status Filter Tabs */}
        <div className="flex items-center space-x-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              statusFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            All Joiners ({checklists.length})
          </button>
          <button
            onClick={() => setStatusFilter('IN_PROGRESS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              statusFilter === 'IN_PROGRESS'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
          >
            In Progress ({activeCount})
          </button>
          <button
            onClick={() => setStatusFilter('COMPLETED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              statusFilter === 'COMPLETED'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            Ready to Work ({completedCount})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, ID or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 bg-slate-50 focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. ONBOARDING JOURNEY CARDS                                   */}
      {/* ------------------------------------------------------------- */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white p-12 text-center text-slate-400 rounded-2xl border border-slate-200/80 shadow-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-600" />
            <p className="text-xs font-semibold text-slate-600">Loading onboarding checklists...</p>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="bg-white p-12 text-center text-slate-400 rounded-2xl border border-slate-200/80 shadow-xs">
            <UserCheck className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">No joiners found</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              No employee matches your current filter. Click &quot;Add New Joiner&quot; to begin
              onboarding.
            </p>
            <button
              onClick={handleOpenAddModal}
              className="mt-4 inline-flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Joiner</span>
            </button>
          </div>
        ) : (
          filteredList.map((item) => {
            const isCompleted = item.progressPercent === 100;
            const initial = item.employeeName ? item.employeeName.charAt(0).toUpperCase() : 'E';

            return (
              <div
                key={item.id || item.employeeId}
                className={`bg-white rounded-2xl border transition-all duration-200 shadow-xs hover:shadow-md p-5 sm:p-6 ${
                  isCompleted ? 'border-emerald-200/90' : 'border-slate-200/80'
                }`}
              >
                {/* Card Top Row: Employee Profile + Progress Bar + Actions */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  {/* Left: Avatar + Identity */}
                  <div className="flex items-center space-x-3.5">
                    <div
                      className={`w-12 h-12 rounded-2xl font-black text-lg flex items-center justify-center shrink-0 shadow-xs text-white ${
                        isCompleted
                          ? 'bg-gradient-to-tr from-emerald-600 to-teal-600'
                          : 'bg-gradient-to-tr from-blue-600 to-indigo-600'
                      }`}
                    >
                      {initial}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="text-base font-bold text-slate-900">
                          {item.employeeName || 'New Joiner'}
                        </h3>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {item.employeeId}
                        </span>
                        {isCompleted && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <Sparkles className="w-3 h-3 text-emerald-600" />
                            <span>100% Ready</span>
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-500 font-medium">
                        <span className="text-slate-700 font-semibold">
                          {item.role || 'Staff Member'}
                        </span>
                        <span>•</span>
                        <span>{item.department || 'General'}</span>
                        {item.kitType && (
                          <>
                            <span>•</span>
                            <span className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded text-[11px] font-medium border border-amber-200/60">
                              🎁 {item.kitType}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Progress Meter & Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 w-full md:w-auto shrink-0">
                    <div className="text-left sm:text-right min-w-[120px]">
                      <div className="flex items-center justify-end space-x-1.5">
                        <span className="text-xs font-black text-slate-900 font-mono">
                          {item.progressPercent}%
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">Completed</span>
                      </div>
                      <div className="w-32 h-2.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden border border-slate-200/60">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isCompleted
                              ? 'bg-emerald-500'
                              : 'bg-gradient-to-r from-blue-500 to-indigo-500'
                          }`}
                          style={{ width: `${item.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    {!isCompleted && (
                      <button
                        onClick={() => handleMarkAllComplete(item.employeeId)}
                        className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl border border-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
                        title="Mark all 6 onboarding tasks as finished"
                      >
                        ✓ Mark All Done
                      </button>
                    )}

                    <button
                      onClick={() => handleDelete(item)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Remove Tracker"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Card Bottom: The 6 Milestone Checklist Buttons */}
                <div className="pt-4">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                    Onboarding Steps (Click to toggle complete)
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {TASK_DEFINITIONS.map((task) => {
                      const isDone = Boolean((item as any)[task.key]);
                      const Icon = task.icon;

                      return (
                        <button
                          key={task.key}
                          type="button"
                          onClick={() => handleToggleTask(item.employeeId, task.key, isDone)}
                          className={`flex items-start justify-between p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer ${
                            isDone
                              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950 hover:bg-emerald-100/70'
                              : 'bg-slate-50/70 border-slate-200/80 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start space-x-2.5 pr-2">
                            <div
                              className={`p-1.5 rounded-lg mt-0.5 shrink-0 ${
                                isDone
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-slate-200/70 text-slate-600'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-xs font-bold leading-tight">{task.title}</p>
                              <p
                                className={`text-[10px] mt-0.5 leading-snug line-clamp-1 ${
                                  isDone ? 'text-emerald-700' : 'text-slate-400'
                                }`}
                              >
                                {task.description}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 mt-0.5">
                            {isDone ? (
                              <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              </div>
                            ) : (
                              <div className="w-5 h-5 rounded-full border-2 border-slate-300 hover:border-slate-400 bg-white" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 5. REDESIGNED "ADD NEW JOINER" MODAL                          */}
      {/* ------------------------------------------------------------- */}
      <Modal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        title="Start Employee Onboarding Journey"
      >
        <form onSubmit={handleCreateChecklist} className="space-y-4 pt-1">
          {/* Friendly Guidance Banner */}
          <div className="p-3 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100 rounded-xl flex items-start space-x-3 text-xs">
            <Gift className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-emerald-900">Prepare New Joiner Experience</p>
              <p className="text-[11px] text-emerald-700 mt-0.5">
                This sets up a 6-step checklist for welcome kit, workstation laptop, office ID pass,
                and HR verification.
              </p>
            </div>
          </div>

          {/* Full Name & Employee ID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Employee Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Nandhuu or Rahul Sharma"
                value={empName}
                onChange={(e) => setEmpName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-slate-900"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">Employee ID *</label>
                <button
                  type="button"
                  onClick={() => setEmpId(getNextEmployeeId())}
                  className="text-[10px] text-emerald-600 hover:text-emerald-700 font-bold underline cursor-pointer"
                >
                  Auto-Generate
                </button>
              </div>
              <input
                type="text"
                required
                placeholder="e.g. EMP-004"
                value={empId}
                onChange={(e) => setEmpId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-slate-900 bg-slate-50 focus:bg-white"
              />
            </div>
          </div>

          {/* Department & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg text-slate-800 bg-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Engineering & Tech">Engineering &amp; Tech</option>
                <option value="Product & Design">Product &amp; Design</option>
                <option value="Sales & Growth">Sales &amp; Growth</option>
                <option value="People & Culture">People &amp; Culture (HR)</option>
                <option value="Finance & Operations">Finance &amp; Operations</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Role / Job Title</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Software Engineer"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Welcome Kit & Equipment Package */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Select Welcome Kit &amp; Equipment Pack
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {[
                {
                  id: 'Full Office & Tech Pack',
                  title: 'Full Office Pack',
                  desc: 'Laptop + ID Badge + Swag Box',
                  icon: Briefcase,
                },
                {
                  id: 'Standard Remote Pack',
                  title: 'Remote Tech Pack',
                  desc: 'Laptop + Digital Access',
                  icon: Laptop,
                },
                {
                  id: 'Welcome Swag Pack',
                  title: 'Welcome Swag',
                  desc: 'Hoodie, Mug & Notebook',
                  icon: Gift,
                },
              ].map((pack) => {
                const isSelected = kitType === pack.id;
                const Icon = pack.icon;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setKitType(pack.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/80 text-emerald-900 shadow-2xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mb-1 ${
                        isSelected ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    />
                    <p className="font-bold text-[11px]">{pack.title}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{pack.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Joining Date */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Joining Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          {/* Live Preview Pill */}
          {empName.trim() && (
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-bold flex items-center justify-center text-xs">
                  {empName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-slate-900 text-xs">{empName}</p>
                  <p className="text-[10px] text-slate-500 font-mono">
                    {empId} • {department}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                Ready to Launch
              </span>
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex justify-end space-x-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsNewModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center space-x-1.5"
            >
              <span>{submitting ? 'Creating...' : 'Start Onboarding'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
