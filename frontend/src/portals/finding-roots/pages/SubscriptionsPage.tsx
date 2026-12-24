import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  Building2,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Search,
  Download,
  RefreshCw,
  Plus,
  Sliders,
  Check,
  Sparkles,
  Layers,
  LayoutDashboard,
  Briefcase,
  UserCheck as OnboardIcon,
  Users,
  CalendarCheck,
  Wallet,
  MessageSquareWarning,
  TrendingUp,
  GraduationCap,
  FileText,
  ListTodo,
  UserMinus
} from 'lucide-react';
import { platformApi } from '../../../services/api';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { useDateFormat, formatDisplayDate } from '../../../utils/dateFormat';

interface PlanBlueprint {
  id: string;
  planCode: string;
  name: string;
  billingCycle: string;
  priceFormatted: string;
  annualPriceFormatted: string;
  seatLimit: number;
  modulesSummary: string;
  modulesIncluded: string[];
  clientCount: number;
  status: 'Active' | 'Draft' | 'Archived';
  isPopular?: boolean;
}

interface ClientSubscriptionItem {
  id: string;
  subId: string;
  clientId: string;
  companyName: string;
  slug: string;
  industry: string;
  contactEmail: string;
  contactPhone: string;
  joinedDate: string;
  enabledModules: string[];
  planCode: string;
  planName: string;
  seatsUsed: number;
  seatLimit: number;
  contractExpiry: string;
  billingTerms: string;
  annualCost: string;
  status: 'Active' | 'Expiring' | 'Inactive';
}

const MODULE_LABELS: Record<string, string> = {
  WELCOME: 'Overview',
  HIRING: 'Hire',
  ONBOARDING: 'Onboard',
  PEOPLE: 'People Management',
  ATTENDANCE_LEAVE: 'Attendance & Leave',
  PAYROLL: 'Payroll',
  RELATIONS: 'Employee Relations',
  PERFORMANCE: 'Performance & Appraisal',
  TRAIN_ACCELERATE: 'Train & Accelerate',
  POLICIES: 'HR Policies',
  TASK_MANAGEMENT: 'Task Management',
  PROGRESS: 'Performance & Appraisal',
  EXIT_ALUMNI: 'Exit & Alumni',
};

const CANONICAL_MODULES = [
  { id: 'MOD-01', name: 'Overview', desc: 'Home screen and quick summary', tier: 'All Plans', icon: LayoutDashboard, iconBg: 'bg-blue-50 text-blue-600', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'MOD-02', name: 'Hire', desc: 'Post jobs and hire new staff', tier: 'Core & Premium', icon: Briefcase, iconBg: 'bg-emerald-50 text-emerald-600', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'MOD-03', name: 'Onboard', desc: 'Joining papers and setup steps', tier: 'Core & Premium', icon: OnboardIcon, iconBg: 'bg-teal-50 text-teal-600', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'MOD-04', name: 'People Management', desc: 'Staff directory and team list', tier: 'All Plans', icon: Users, iconBg: 'bg-indigo-50 text-indigo-600', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'MOD-05', name: 'Attendance & Leave', desc: 'Daily clock-in, hours, and leaves', tier: 'All Plans', icon: CalendarCheck, iconBg: 'bg-cyan-50 text-cyan-600', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'MOD-06', name: 'Payroll', desc: 'Monthly salaries and payslips', tier: 'Core & Premium', icon: Wallet, iconBg: 'bg-emerald-50 text-emerald-700', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'MOD-07', name: 'Employee Relations', desc: 'Staff complaints and support cases', tier: 'Premium Only', icon: MessageSquareWarning, iconBg: 'bg-amber-50 text-amber-600', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'MOD-08', name: 'Performance & Appraisal', desc: 'Work scores, reviews, and raises', tier: 'Premium Only', icon: TrendingUp, iconBg: 'bg-purple-50 text-purple-600', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'MOD-09', name: 'Train & Accelerate', desc: 'Staff courses and learning files', tier: 'Core & Premium', icon: GraduationCap, iconBg: 'bg-sky-50 text-sky-600', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'MOD-10', name: 'HR Policies', desc: 'Company rules and compliance docs', tier: 'Premium Only', icon: FileText, iconBg: 'bg-slate-100 text-slate-700', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'MOD-11', name: 'Task Management', desc: 'Daily work assignments and tracking', tier: 'Core & Premium', icon: ListTodo, iconBg: 'bg-violet-50 text-violet-600', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'MOD-12', name: 'Exit & Alumni', desc: 'Resignations and final settlement', tier: 'Core & Premium', icon: UserMinus, iconBg: 'bg-rose-50 text-rose-600', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
];

export const SubscriptionsPage: React.FC = () => {
  const dateFmt = useDateFormat();
  const { data: clientsResponse, refetch: refetchClients } = useQuery({
    queryKey: ['platform-clients'],
    queryFn: () => platformApi.listClients(),
  });

  const rawClients = clientsResponse?.data?.data || [];

  // Default blueprints
  const defaultPlans: PlanBlueprint[] = [
    {
      id: 'PLN-ENT-01',
      planCode: 'FR_DAILY_PREMIUM',
      name: 'Enterprise Plus Dedicated',
      billingCycle: 'Billed Annually',
      priceFormatted: '$42,000 / yr',
      annualPriceFormatted: '$42,000/yr',
      seatLimit: 15000,
      modulesSummary: 'All 9 Modules',
      modulesIncluded: CANONICAL_MODULES.map(m => m.name),
      clientCount: rawClients.filter(c => c.planCode === 'FR_DAILY_PREMIUM').length,
      status: 'Active',
      isPopular: true,
    },
    {
      id: 'PLN-PREM-02',
      planCode: 'FR_DAILY_CORE',
      name: 'Premium Growth Suite',
      billingCycle: 'Billed Monthly',
      priceFormatted: '$3,800 / mo',
      annualPriceFormatted: '$45,600/yr',
      seatLimit: 5000,
      modulesSummary: '7 Core Modules',
      modulesIncluded: CANONICAL_MODULES.filter(m => m.id !== 'MOD-04' && m.id !== 'MOD-08').map(m => m.name),
      clientCount: rawClients.filter(c => c.planCode === 'FR_DAILY_CORE').length,
      status: 'Active',
    },
    {
      id: 'PLN-ESS-03',
      planCode: 'FR_DAILY_ESSENTIAL',
      name: 'Essential Starter Core',
      billingCycle: 'Billed Annually',
      priceFormatted: '$1,500 / mo',
      annualPriceFormatted: '$18,000/yr',
      seatLimit: 1000,
      modulesSummary: '4 Basic Modules',
      modulesIncluded: ['Welcome & Dashboard', 'People Directory', 'Attendance & Leaves', 'Hiring & Jobs (ATS)'],
      clientCount: rawClients.filter(c => c.planCode === 'FR_DAILY_ESSENTIAL').length,
      status: 'Active',
    },
    {
      id: 'PLN-POC-04',
      planCode: 'FR_DAILY_TRIAL',
      name: 'Enterprise Free Trial',
      billingCycle: '14-Day Evaluation',
      priceFormatted: 'FREE',
      annualPriceFormatted: '$0',
      seatLimit: 250,
      modulesSummary: 'All 9 (Trial Limit)',
      modulesIncluded: CANONICAL_MODULES.map(m => m.name),
      clientCount: rawClients.filter(c => c.planCode === 'FR_DAILY_TRIAL').length,
      status: 'Active',
    },
  ];

  const [plansList, setPlansList] = useState<PlanBlueprint[]>(defaultPlans);

  // Map clients to subscription rows
  const clientSubscriptions: ClientSubscriptionItem[] = rawClients.map((client, index) => {
    const isEnterprise = client.planCode === 'FR_DAILY_PREMIUM';
    const isCore = client.planCode === 'FR_DAILY_CORE';
    const planName = isEnterprise
      ? 'FR DAILY Premium'
      : isCore
      ? 'FR DAILY Core'
      : 'FR DAILY Essential';
    const seatLimit = isEnterprise ? 1000 : isCore ? 250 : 50;
    const cost = isEnterprise ? '$299 / month' : isCore ? '$149 / month' : '$49 / month';
    const terms = isEnterprise ? 'Paid Yearly' : 'Paid Monthly';

    return {
      id: client.id,
      subId: `SUB-${8401 + index}`,
      clientId: client.id,
      companyName: client.name,
      slug: client.slug || client.id.toLowerCase(),
      industry: client.industry || 'General Business',
      contactEmail: client.contactEmail || 'Not set',
      contactPhone: client.contactPhone || 'Not set',
      joinedDate: client.createdAt || '',
      enabledModules: Array.isArray(client.enabledModules) ? client.enabledModules : [],
      planCode: client.planCode,
      planName,
      seatsUsed: client.employeeCount || 0,
      seatLimit,
      contractExpiry: index === 0 ? '2027-11-30' : '2026-10-15',
      billingTerms: terms,
      annualCost: cost,
      status: client.status === 'ACTIVE' ? 'Active' : 'Inactive',
    };
  });

  // State
  const [selectedSub, setSelectedSub] = useState<ClientSubscriptionItem>(
    clientSubscriptions[0] || {
      id: 'default-sub',
      subId: 'SUB-NONE',
      clientId: 'CL-000',
      companyName: 'No Company Selected',
      slug: 'none',
      industry: 'General Business',
      contactEmail: 'Not set',
      contactPhone: 'Not set',
      joinedDate: '',
      enabledModules: [],
      planCode: 'FR_DAILY_CORE',
      planName: 'No Active Plan',
      seatsUsed: 0,
      seatLimit: 250,
      contractExpiry: 'N/A',
      billingTerms: 'None',
      annualCost: '$0',
      status: 'Active',
    }
  );

  const [activeTab, setActiveTab] = useState<'all' | 'plans' | 'clients' | 'matrix'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreatePlanModalOpen, setIsCreatePlanModalOpen] = useState(false);
  const [isAssignPlanModalOpen, setIsAssignPlanModalOpen] = useState(false);
  const [isInspectorModalOpen, setIsInspectorModalOpen] = useState(false);

  // New plan form state
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanPrice, setNewPlanPrice] = useState('2500');
  const [newPlanSeats, setNewPlanSeats] = useState('2000');
  const [newPlanBilling, setNewPlanBilling] = useState('Billed Monthly');

  // Assign plan form state
  const [assignTargetClient, setAssignTargetClient] = useState(rawClients[0]?.slug || '');
  const [assignTargetPlan, setAssignTargetPlan] = useState('FR_DAILY_PREMIUM');

  // Filtered lists
  const filteredPlans = plansList.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.modulesSummary.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSubs = clientSubscriptions.filter(s =>
    s.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.subId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.planName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Handlers
  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanName) return;

    const created: PlanBlueprint = {
      id: `PLN-CUSTOM-0${plansList.length + 1}`,
      planCode: `FR_CUSTOM_${plansList.length + 1}`,
      name: newPlanName,
      billingCycle: newPlanBilling,
      priceFormatted: `$${newPlanPrice} / mo`,
      annualPriceFormatted: `$${Number(newPlanPrice) * 12} / yr`,
      seatLimit: Number(newPlanSeats) || 1000,
      modulesSummary: 'All 9 Modules',
      modulesIncluded: CANONICAL_MODULES.map(m => m.name),
      clientCount: 0,
      status: 'Active',
    };

    setPlansList([...plansList, created]);
    setIsCreatePlanModalOpen(false);
    setNewPlanName('');
    toast.success(`Created subscription plan "${newPlanName}"!`);
  };

  const handleAssignPlan = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success(`Assigned plan to ${assignTargetClient}!`);
    setIsAssignPlanModalOpen(false);
  };

  const handleToggleSubStatus = async () => {
    const nextStatus = selectedSub.status === 'Active' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await platformApi.updateClientStatus(selectedSub.slug, nextStatus);
      await refetchClients();
      setSelectedSub(prev => ({
        ...prev,
        status: nextStatus === 'ACTIVE' ? 'Active' : 'Inactive',
      }));
      toast.success(`Company subscription status updated to ${nextStatus === 'ACTIVE' ? 'Active' : 'Inactive'}!`);
    } catch (err: any) {
      toast.error('Failed to update status: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleRenewNow = () => {
    toast.success(`Subscription renewed for ${selectedSub.companyName}! Next renewal date: ${formatDisplayDate('2028-11-30', dateFmt)}.`);
  };

  const handleExport = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredSubs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'company-subscriptions.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6">
      {/* =========================================================================
          1. HEADER & ACTIONS
          ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center space-x-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>Super Admin</span>
            <span>&gt;</span>
            <span className="text-blue-600">Subscriptions &amp; Plans</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mt-1.5">
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight whitespace-nowrap">
              Subscription &amp; Plans
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              <span>Live Plan Engine</span>
            </span>
          </div>

          <p className="text-xs text-slate-500 mt-1">
            Manage company plans, staff limits, and included system modules.
          </p>
        </div>

        {/* Top Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExport}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export Data</span>
          </button>

          <button
            onClick={() => setIsCreatePlanModalOpen(true)}
            className="flex items-center space-x-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Plan</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          2. SUMMARY METRIC CARDS (5 ALIGNED CARDS)
          ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Card 1: Total Plans */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between min-h-[104px]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">Total Plans</span>
            <Layers className="w-4 h-4 text-blue-600 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono my-1">
            {plansList.length}
          </div>
          <p className="text-[11px] text-slate-400">Available company tiers</p>
        </div>

        {/* Card 2: Active Companies */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between min-h-[104px]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 whitespace-nowrap">Active Companies</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono my-1">
            {clientSubscriptions.filter(s => s.status === 'Active').length}
          </div>
          <p className="text-[11px] text-slate-400">Paying client workspaces</p>
        </div>

        {/* Card 3: Free Trials */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between min-h-[104px]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 whitespace-nowrap">Free Trials</span>
            <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono my-1">
            {clientSubscriptions.filter(s => s.planCode === 'FR_DAILY_TRIAL').length}
          </div>
          <p className="text-[11px] text-slate-400">14-day trial accounts</p>
        </div>

        {/* Card 4: Expiring Soon */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between min-h-[104px]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 whitespace-nowrap">Expiring Soon</span>
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono my-1">
            {clientSubscriptions.filter(s => s.status === 'Expiring').length}
          </div>
          <p className="text-[11px] text-slate-400">Renewal in next 30 days</p>
        </div>

        {/* Card 5: Inactive */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between min-h-[104px]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 whitespace-nowrap">Inactive</span>
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono my-1">
            {clientSubscriptions.filter(s => s.status === 'Inactive').length}
          </div>
          <p className="text-[11px] text-slate-400">Inactive subscriptions</p>
        </div>
      </div>

      {/* =========================================================================
          3. NAVIGATION TABS & SEARCH
          ========================================================================= */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'all'
                ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Views
          </button>

          <button
            onClick={() => setActiveTab('plans')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'plans'
                ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Subscription Plans ({plansList.length})
          </button>

          <button
            onClick={() => setActiveTab('clients')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'clients'
                ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Company Subscriptions ({clientSubscriptions.length})
          </button>

          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'matrix'
                ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Features by Plan (9 Modules)
          </button>
        </div>

        {/* Right Search Input & Payment Status */}
        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search plans, companies, IDs..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50/50"
            />
          </div>

          <div className="hidden lg:flex items-center space-x-1.5 text-[11px] font-semibold text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Stripe Billing: Connected</span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          4. MAIN CONTENT AREA: FULL WIDTH TABLES & FEATURES MATRIX
          ========================================================================= */}
      <div className="w-full space-y-6">
          {/* SECTION A: SUBSCRIPTION PLANS TABLE */}
          {(activeTab === 'all' || activeTab === 'plans') && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-blue-600" />
                    <span>Subscription Plans &amp; Pricing</span>
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Core pricing packages available to offer client companies.
                  </p>
                </div>

                <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                  {filteredPlans.length} Plans Available
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="px-4 py-3">Plan Name</th>
                      <th className="px-4 py-3">Price &amp; Billing</th>
                      <th className="px-4 py-3">Employee Limit</th>
                      <th className="px-4 py-3">Included Tools</th>
                      <th className="px-4 py-3">Companies</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPlans.map((plan) => (
                      <tr
                        key={plan.id}
                        className="hover:bg-slate-50/60 transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{plan.name}</span>
                            {plan.isPopular && (
                              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 border border-blue-200">
                                Popular
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                            {plan.id}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="font-extrabold text-slate-900">{plan.priceFormatted}</div>
                          <span className="text-[10px] text-slate-400">{plan.billingCycle}</span>
                        </td>

                        <td className="px-4 py-3.5 font-bold text-slate-700">
                          {plan.seatLimit.toLocaleString()} Seats
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            {plan.modulesSummary}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 font-bold text-slate-700">
                          {plan.clientCount} Companies
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>{plan.status}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION B: CLIENT COMPANIES & PLANS */}
          {(activeTab === 'all' || activeTab === 'clients') && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Client Companies &amp; Plans</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Companies using FR Daily, their plan, staff count, and renewal date.
                    </p>
                  </div>
                </div>

                <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full self-start sm:self-auto">
                  {filteredSubs.length} {filteredSubs.length === 1 ? 'Company' : 'Companies'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="px-5 py-3">Company</th>
                      <th className="px-5 py-3">Plan</th>
                      <th className="px-5 py-3">Staff Used</th>
                      <th className="px-5 py-3">Renewal Date</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                          No companies found. Click "Assign Plan to Client" to add a plan.
                        </td>
                      </tr>
                    ) : (
                      filteredSubs.map((sub) => (
                        <tr
                          key={sub.id}
                          onClick={() => {
                            setSelectedSub(sub);
                            setIsInspectorModalOpen(true);
                          }}
                          className="cursor-pointer hover:bg-blue-50/40 transition-colors"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                                {sub.companyName.substring(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900 text-sm">{sub.companyName}</div>
                                <div className="text-[11px] text-slate-500">
                                  {sub.industry} &bull; {sub.contactEmail}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span className="inline-flex px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/80 font-bold text-[11px]">
                              {sub.planName}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span className="font-bold text-slate-900">{sub.seatsUsed}</span>
                            <span className="text-slate-400 text-[11px]"> of {sub.seatLimit.toLocaleString()} staff</span>
                          </td>

                          <td className="px-5 py-4 text-slate-600 font-medium">
                            {sub.contractExpiry === 'N/A' ? 'N/A' : formatDisplayDate(sub.contractExpiry, dateFmt)}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                sub.status === 'Active'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  sub.status === 'Active' ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              <span>{sub.status}</span>
                            </span>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedSub(sub);
                                setIsInspectorModalOpen(true);
                              }}
                              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION C: MODULES INCLUDED BY PLAN (REDESIGNED WITH EXACT EXISTING MODULE NAMES) */}
          {(activeTab === 'all' || activeTab === 'matrix') && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Modules Included by Plan
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      All company modules in FR Daily and which plan includes each module.
                    </p>
                  </div>
                </div>

                <Link
                  to="/portal/finding-roots/modules-control"
                  className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold hover:bg-blue-100 transition-colors whitespace-nowrap self-start sm:self-auto"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Configure Tool Settings</span>
                </Link>
              </div>

              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 bg-slate-50/30">
                {CANONICAL_MODULES.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <div
                      key={mod.id}
                      className="p-4 bg-white border border-slate-200/90 rounded-xl flex items-start justify-between gap-3 hover:border-slate-300 hover:shadow-2xs transition-all"
                    >
                      <div className="flex items-start space-x-3 min-w-0">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${mod.iconBg}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 leading-snug">
                            {mod.name}
                          </h4>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                            {mod.desc}
                          </p>
                        </div>
                      </div>

                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 whitespace-nowrap ${mod.color}`}>
                        {mod.tier}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
      </div>

      {/* =========================================================================
          FULL COMPANY DETAILS MODAL (ALL DATA IN BASIC ENGLISH)
          ========================================================================= */}
      <Modal
        isOpen={isInspectorModalOpen}
        onClose={() => setIsInspectorModalOpen(false)}
        title="Company Full Details"
      >
        <div className="space-y-5">
          {/* Header Banner */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-xs">
                {selectedSub.companyName.substring(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-slate-900 truncate">
                  {selectedSub.companyName}
                </h3>
                <p className="text-xs text-slate-500 truncate">
                  {selectedSub.industry} &bull; Code: {selectedSub.slug}
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full shrink-0 ${
                selectedSub.status === 'Active'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  selectedSub.status === 'Active' ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
              <span>{selectedSub.status}</span>
            </span>
          </div>

          {/* 1. Company Contact & Joining Information */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Company Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                <span className="text-[11px] text-slate-400 block">Contact Email</span>
                <span className="font-bold text-slate-900 break-all mt-0.5 block">
                  {selectedSub.contactEmail}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                <span className="text-[11px] text-slate-400 block">Phone Number</span>
                <span className="font-bold text-slate-900 mt-0.5 block">
                  {selectedSub.contactPhone}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                <span className="text-[11px] text-slate-400 block">Business Type</span>
                <span className="font-bold text-slate-900 mt-0.5 block">
                  {selectedSub.industry}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                <span className="text-[11px] text-slate-400 block">Date Joined</span>
                <span className="font-bold text-slate-900 mt-0.5 block">
                  {selectedSub.joinedDate ? formatDisplayDate(selectedSub.joinedDate, dateFmt) : 'Recently'}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Plan & Payment Details */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Plan &amp; Renewal
            </h4>
            <div className="rounded-xl border border-slate-200/80 divide-y divide-slate-100 text-xs bg-white">
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-slate-500">Current Plan</span>
                <span className="font-bold text-slate-900">{selectedSub.planName}</span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-slate-500">Payment Schedule</span>
                <span className="font-semibold text-slate-800">{selectedSub.billingTerms}</span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-slate-500">Plan Price</span>
                <span className="font-bold text-blue-600">{selectedSub.annualCost}</span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-slate-500">Next Renewal Date</span>
                <span className="font-semibold text-slate-800">
                  {selectedSub.contractExpiry === 'N/A' ? 'N/A' : formatDisplayDate(selectedSub.contractExpiry, dateFmt)}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Staff Count & Limit */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-bold text-slate-800">Staff Members Added</span>
              <span className="font-bold text-blue-600">
                {selectedSub.seatsUsed} of {selectedSub.seatLimit.toLocaleString()} staff
              </span>
            </div>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{
                  width: `${Math.min(100, Math.max(selectedSub.seatsUsed > 0 ? 4 : 0, Math.round((selectedSub.seatsUsed / selectedSub.seatLimit) * 100)))}%`,
                }}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              {selectedSub.seatsUsed} {selectedSub.seatsUsed === 1 ? 'person is' : 'people are'} currently using this company account.
            </p>
          </div>

          {/* 4. Features Turned On for This Company */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Features Enabled for This Company
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/70">
              {(selectedSub.enabledModules.length > 0
                ? selectedSub.enabledModules.map((code) => MODULE_LABELS[code] || code)
                : CANONICAL_MODULES.map((m) => m.name)
              ).map((label) => (
                <div key={label} className="flex items-center gap-1.5 text-[11px] font-medium">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Action Buttons */}
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                onClick={() => {
                  handleRenewNow();
                  setIsInspectorModalOpen(false);
                }}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Renew Plan</span>
              </button>

              <button
                onClick={() => {
                  toast.success(`Plan date extended by 1 year for ${selectedSub.companyName}.`);
                  setIsInspectorModalOpen(false);
                }}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Add 1 Extra Year
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setIsInspectorModalOpen(false);
                  setIsAssignPlanModalOpen(true);
                }}
                className="w-full py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Change Plan
              </button>

              <button
                onClick={() => {
                  handleToggleSubStatus();
                  setIsInspectorModalOpen(false);
                }}
                className={`w-full py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  selectedSub.status === 'Active'
                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                {selectedSub.status === 'Active' ? 'Mark Inactive' : 'Reactivate'}
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* =========================================================================
          5. MODALS
          ========================================================================= */}
      {/* MODAL 1: CREATE NEW PLAN */}
      <Modal
        isOpen={isCreatePlanModalOpen}
        onClose={() => setIsCreatePlanModalOpen(false)}
        title="Create New Subscription Plan"
      >
        <form onSubmit={handleCreatePlan} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Plan Name *</label>
            <input
              type="text"
              value={newPlanName}
              onChange={(e) => setNewPlanName(e.target.value)}
              placeholder="e.g., Growth Plus Custom"
              required
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Monthly Price ($) *</label>
              <input
                type="number"
                value={newPlanPrice}
                onChange={(e) => setNewPlanPrice(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Employee Limit *</label>
              <input
                type="number"
                value={newPlanSeats}
                onChange={(e) => setNewPlanSeats(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Billing Frequency</label>
            <select
              value={newPlanBilling}
              onChange={(e) => setNewPlanBilling(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-800 bg-white"
            >
              <option value="Billed Monthly">Billed Monthly</option>
              <option value="Billed Annually">Billed Annually</option>
              <option value="14-Day Free Trial">14-Day Free Trial</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreatePlanModalOpen(false)}
              className="px-3.5 py-2 border border-slate-300 text-slate-700 rounded-lg font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700"
            >
              Create Plan
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: ASSIGN PLAN TO COMPANY */}
      <Modal
        isOpen={isAssignPlanModalOpen}
        onClose={() => setIsAssignPlanModalOpen(false)}
        title="Assign Plan to Client Company"
      >
        <form onSubmit={handleAssignPlan} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Select Company</label>
            <select
              value={assignTargetClient}
              onChange={(e) => setAssignTargetClient(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-800 bg-white"
            >
              {rawClients.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name} ({c.slug})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Choose Subscription Plan</label>
            <select
              value={assignTargetPlan}
              onChange={(e) => setAssignTargetPlan(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-800 bg-white"
            >
              {plansList.map((p) => (
                <option key={p.id} value={p.planCode}>
                  {p.name} — {p.priceFormatted} ({p.seatLimit.toLocaleString()} Seats)
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAssignPlanModalOpen(false)}
              className="px-3.5 py-2 border border-slate-300 text-slate-700 rounded-lg font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700"
            >
              Confirm Plan Assignment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
