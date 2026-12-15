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
  UserCheck,
  Plus,
  Sliders,
  Check,
  Sparkles,
  DollarSign,
  Layers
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
  planCode: string;
  planName: string;
  seatsUsed: number;
  seatLimit: number;
  contractExpiry: string;
  billingTerms: string;
  annualCost: string;
  paymentMethod: string;
  taxId: string;
  status: 'Active' | 'Expiring' | 'Suspended';
}

const CANONICAL_MODULES = [
  { id: 'MOD-01', name: 'Welcome & Dashboard', tier: 'All Plans', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'MOD-02', name: 'Hiring & Jobs (ATS)', tier: 'Growth & Enterprise', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'MOD-03', name: 'New Hire Onboarding', tier: 'Growth & Enterprise', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'MOD-04', name: 'Performance & Reviews', tier: 'Enterprise Only', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'MOD-05', name: 'People Directory', tier: 'All Plans', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { id: 'MOD-06', name: 'Attendance & Leaves', tier: 'All Plans', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  { id: 'MOD-07', name: 'Training & Courses', tier: 'Growth & Enterprise', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { id: 'MOD-08', name: 'Career Growth (OKRs)', tier: 'Enterprise Only', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { id: 'MOD-09', name: 'Exit & Offboarding', tier: 'Growth & Enterprise', color: 'bg-slate-100 text-slate-700 border-slate-300' },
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
      ? 'Enterprise Plus Dedicated'
      : isCore
      ? 'Premium Growth Suite'
      : 'Essential Starter Core';
    const seatLimit = isEnterprise ? 15000 : isCore ? 5000 : 1000;
    const cost = isEnterprise ? '$42,000.00 / yr' : isCore ? '$3,800.00 / mo' : '$1,500.00 / mo';
    const terms = isEnterprise ? 'Annual Prepaid' : isCore ? 'Monthly Invoice' : 'Annual Prepaid';

    return {
      id: client.id,
      subId: `SUB-${8401 + index}`,
      clientId: client.id,
      companyName: client.name,
      slug: client.slug || client.id.toLowerCase(),
      planCode: client.planCode,
      planName,
      seatsUsed: client.employeeCount || 24,
      seatLimit,
      contractExpiry: index === 0 ? '2027-11-30' : '2026-10-15',
      billingTerms: terms,
      annualCost: cost,
      paymentMethod: 'Stripe Direct ACH',
      taxId: `US-EIN-94-${client.slug?.toUpperCase() || '3910482'}`,
      status: client.status === 'ACTIVE' ? 'Active' : 'Suspended',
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
      planCode: 'FR_DAILY_CORE',
      planName: 'No Active Subscription',
      seatsUsed: 0,
      seatLimit: 1000,
      contractExpiry: 'N/A',
      billingTerms: 'None',
      annualCost: '$0',
      paymentMethod: 'None',
      taxId: 'N/A',
      status: 'Active',
    }
  );

  const [activeTab, setActiveTab] = useState<'all' | 'plans' | 'clients' | 'matrix'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreatePlanModalOpen, setIsCreatePlanModalOpen] = useState(false);
  const [isAssignPlanModalOpen, setIsAssignPlanModalOpen] = useState(false);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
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
        status: nextStatus === 'ACTIVE' ? 'Active' : 'Suspended',
      }));
      toast.success(`Company subscription status updated to ${nextStatus}!`);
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
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>Super Admin</span>
            <span>&gt;</span>
            <span className="text-blue-600">Subscriptions &amp; Plans</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 mt-1.5">
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Subscription &amp; Plans Management
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 w-fit">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              <span>Live Plan Engine</span>
            </span>
          </div>

          <p className="text-xs text-slate-500 mt-1">
            Manage company pricing packages, seat allowances, and client subscription renewals.
          </p>
        </div>

        {/* Top Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <button
            onClick={handleExport}
            className="flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export Data</span>
          </button>

          <button
            onClick={() => setIsRenewModalOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
            <span>Renew Subscription</span>
          </button>

          <button
            onClick={() => setIsAssignPlanModalOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
          >
            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Assign Plan</span>
          </button>

          <button
            onClick={() => setIsCreatePlanModalOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Plan</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          2. SUMMARY METRIC CARDS (6 CARDS)
          ========================================================================= */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Card 1: Total Plans */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Plans</span>
            <Layers className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 font-mono">
            {plansList.length}
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Enterprise, Growth, Starter</p>
        </div>

        {/* Card 2: Active Subscriptions */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Active Companies</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 font-mono">
            {clientSubscriptions.filter(s => s.status === 'Active').length}
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Paying client workspaces</p>
        </div>

        {/* Card 3: Free Trial Accounts */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">Free Trials</span>
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 font-mono">
            {clientSubscriptions.filter(s => s.planCode === 'FR_DAILY_TRIAL').length}
          </div>
          <p className="text-[10px] text-slate-400 mt-1">14-day evaluation accounts</p>
        </div>

        {/* Card 4: Expiring Soon */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Expiring Soon</span>
            <Clock className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 font-mono">
            {clientSubscriptions.filter(s => s.status === 'Expiring').length}
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Next 30 days renewal</p>
        </div>

        {/* Card 5: Needs Attention */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Suspended</span>
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 font-mono">
            {clientSubscriptions.filter(s => s.status === 'Suspended').length}
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Suspended subscriptions</p>
        </div>

        {/* Card 6: Estimated Monthly Revenue */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Monthly Revenue</span>
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 font-mono">
            ${clientSubscriptions.reduce((acc, sub) => {
              if (sub.status !== 'Active') return acc;
              if (sub.planCode === 'FR_DAILY_PREMIUM') return acc + 3500;
              if (sub.planCode === 'FR_DAILY_CORE') return acc + 3800;
              if (sub.planCode === 'FR_DAILY_ESSENTIAL') return acc + 1500;
              return acc;
            }, 0).toLocaleString()}
          </div>
          <p className="text-[10px] text-emerald-600 font-semibold mt-1">Active client billing</p>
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

          {/* SECTION B: CLIENT SUBSCRIPTIONS LEDGER */}
          {(activeTab === 'all' || activeTab === 'clients') && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    <span>Company Subscriptions Ledger</span>
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Active client contracts, renewal dates, and license usage.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                    {filteredSubs.length} Companies Subscribed
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="px-4 py-3">Company Name</th>
                      <th className="px-4 py-3">Current Plan</th>
                      <th className="px-4 py-3">Seats Used</th>
                      <th className="px-4 py-3">Renewal Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                          No company subscriptions found. Click "Assign Plan to Client" to assign a plan.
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
                          className="cursor-pointer hover:bg-blue-50/50 transition-colors"
                        >
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-slate-900">{sub.companyName}</div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {sub.subId} &bull; {sub.slug}.com
                            </span>
                          </td>

                          <td className="px-4 py-3.5 font-semibold text-slate-800">
                            {sub.planName}
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="font-bold text-slate-900 font-mono">
                              {sub.seatsUsed}
                            </span>
                            <span className="text-slate-400 text-[11px]"> / {sub.seatLimit.toLocaleString()}</span>
                          </td>

                          <td className="px-4 py-3.5 text-slate-600">
                            {sub.contractExpiry === 'N/A' ? 'N/A' : formatDisplayDate(sub.contractExpiry, dateFmt)}
                          </td>

                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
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

                          <td className="px-4 py-3.5 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedSub(sub);
                                setIsInspectorModalOpen(true);
                              }}
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-bold shadow-2xs transition-colors"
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

          {/* SECTION C: 9 CANONICAL MODULES ENTITLEMENT MATRIX */}
          {(activeTab === 'all' || activeTab === 'matrix') && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
                    <Layers className="w-4 h-4 text-purple-600" />
                    <span>System Features by Subscription Plan</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Which workforce tools are automatically enabled for each subscription tier.
                  </p>
                </div>

                <Link
                  to="/portal/finding-roots/modules-control"
                  className="flex items-center space-x-1 px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors w-fit"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Configure Tool Settings</span>
                </Link>
              </div>

              {/* 3x3 Cards Grid for the 9 Modules */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {CANONICAL_MODULES.map((mod, idx) => (
                  <div
                    key={mod.id}
                    className="p-3 bg-slate-50/70 border border-slate-200 rounded-xl flex items-center justify-between hover:border-slate-300 transition-colors"
                  >
                    <div>
                      <span className="text-[10px] font-mono text-slate-400 block">
                        {idx + 1}. {mod.id}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 mt-0.5">
                        {mod.name}
                      </h4>
                    </div>

                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${mod.color}`}>
                      {mod.tier}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
      </div>

      {/* =========================================================================
          CLIENT CARD POPUP MODAL (SIMPLE & USER FRIENDLY)
          ========================================================================= */}
      <Modal
        isOpen={isInspectorModalOpen}
        onClose={() => setIsInspectorModalOpen(false)}
        title="Client Subscription Card"
      >
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-extrabold bg-blue-600 text-white px-2 py-0.5 rounded font-mono">
                  {selectedSub.subId}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    selectedSub.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {selectedSub.status}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 mt-1 tracking-tight">
                {selectedSub.companyName}
              </h3>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                Tax ID: {selectedSub.taxId}
              </p>
            </div>
          </div>

          {/* Simple Details List */}
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Plan Name</span>
              <span className="font-bold text-slate-900">{selectedSub.planName}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Billing Schedule</span>
              <span className="font-semibold text-slate-800">{selectedSub.billingTerms}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Renewal Date</span>
              <span className="font-semibold text-slate-800">{selectedSub.contractExpiry === 'N/A' ? 'N/A' : formatDisplayDate(selectedSub.contractExpiry, dateFmt)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Subscription Cost</span>
              <span className="font-extrabold text-blue-600 font-mono">{selectedSub.annualCost}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Payment Mode</span>
              <span className="font-medium text-slate-700">{selectedSub.paymentMethod}</span>
            </div>
          </div>

          {/* Employee Seat Usage */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-bold text-slate-700">Staff Seats</span>
              <span className="font-mono font-bold text-blue-600">
                {selectedSub.seatsUsed} / {selectedSub.seatLimit.toLocaleString()} Seats
              </span>
            </div>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{
                  width: `${Math.min(100, Math.round((selectedSub.seatsUsed / selectedSub.seatLimit) * 100))}%`,
                }}
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1.5">
              {Math.round((selectedSub.seatsUsed / selectedSub.seatLimit) * 100)}% of total allowance in use.
            </p>
          </div>

          {/* Database Specs */}
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-slate-400 block font-semibold">Database Storage</span>
              <span className="font-mono font-bold text-slate-800 mt-0.5 block truncate">
                fr_tenant_{selectedSub.slug}
              </span>
            </div>
            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-slate-400 block font-semibold">Security Encryption</span>
              <span className="font-mono font-bold text-emerald-700 mt-0.5 block flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                AES-256 Active
              </span>
            </div>
          </div>

          {/* Included Features */}
          <div className="space-y-1.5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Included Features
            </h4>
            <div className="grid grid-cols-2 gap-1.5 text-xs text-slate-700">
              {CANONICAL_MODULES.map((m) => (
                <div key={m.id} className="flex items-center gap-1.5 text-[11px]">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">{m.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  handleRenewNow();
                  setIsInspectorModalOpen(false);
                }}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Renew Now</span>
              </button>

              <button
                onClick={() => {
                  toast.success(`Contract expiry extended by 1 year for ${selectedSub.companyName}.`);
                  setIsInspectorModalOpen(false);
                }}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors"
              >
                Extend Expiry
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setIsInspectorModalOpen(false);
                  setIsAssignPlanModalOpen(true);
                }}
                className="w-full py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold transition-colors"
              >
                Change Plan
              </button>

              <button
                onClick={() => {
                  handleToggleSubStatus();
                  setIsInspectorModalOpen(false);
                }}
                className={`w-full py-2 rounded-lg text-xs font-bold border transition-colors ${
                  selectedSub.status === 'Active'
                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                {selectedSub.status === 'Active' ? 'Suspend Account' : 'Reactivate'}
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

          <div className="grid grid-cols-2 gap-3">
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

      {/* MODAL 3: RENEW SUBSCRIPTION */}
      <Modal
        isOpen={isRenewModalOpen}
        onClose={() => setIsRenewModalOpen(false)}
        title="Renew Company Subscription"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-600">
            Renew the subscription for <strong>{selectedSub.companyName}</strong> under the{' '}
            <strong>{selectedSub.planName}</strong> plan.
          </p>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Current Expiry:</span>
              <span className="font-semibold text-slate-800">{selectedSub.contractExpiry === 'N/A' ? 'N/A' : formatDisplayDate(selectedSub.contractExpiry, dateFmt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">New Expiry (After Renewal):</span>
              <span className="font-bold text-emerald-700">{formatDisplayDate('2028-11-30', dateFmt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Renewal Amount:</span>
              <span className="font-extrabold text-blue-600">{selectedSub.annualCost}</span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsRenewModalOpen(false)}
              className="px-3.5 py-2 border border-slate-300 text-slate-700 rounded-lg font-bold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                handleRenewNow();
                setIsRenewModalOpen(false);
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700"
            >
              Confirm Renewal
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
