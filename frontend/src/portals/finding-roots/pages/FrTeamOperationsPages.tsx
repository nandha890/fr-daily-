import React, { useState, useEffect, useMemo } from 'react';
import {
  Briefcase,
  UserCheck,
  Wallet,
  MessageSquareWarning,
  ShieldCheck,
  Plus,
  Send,
  Search,
  CheckCircle2,
  RefreshCw,
  FileText,
  Printer,
  Users,
  Laptop,
  CreditCard,
  GraduationCap,
  Building2,
  PhoneCall,
  Gift,
  Check,
  Trash2,
  X
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import {
  frEmployeeService,
  FrEmployee,
  FrPosition,
  FrHiredRecord,
  FrReferralRecord,
  FrOnboardingItem,
  FrPayrollRecord,
  FrRelationCase,
  FrHrPolicy
} from '../../../services/frEmployeeService';
import {
  canMonitorFrEmployee,
  FrCanonicalRole,
  getStoredFrUser,
  inferFrRoleFromEmployee,
  normalizeFrRole
} from '../../../utils/frRoleAccess';
import { useDateFormat, formatDisplayDate } from '../../../utils/dateFormat';

const FR_DEPARTMENTS = [
  'Engineering & Development',
  'Platform Operations & Executive',
  'Technical Support & Infrastructure',
  'People Operations & HR',
  'Sales & Client Success',
];

const formatInr = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0);

// ============================================================================
// 1. FINDING ROOTS HIRE PAGE
// ============================================================================
export const FrHirePage: React.FC = () => {
  const dateFmt = useDateFormat();
  const frUser = getStoredFrUser();
  const callerRole = normalizeFrRole(frUser.roles);
  const callerEmpId = (frUser.employeeId || 'FR-ADM-01').trim();
  const callerName = (frUser.fullName || 'Team Member').trim();
  const canManageHiring = callerRole !== 'FR_EMPLOYEE' && callerRole !== 'FR_TECH_LOGIN';

  const [positions, setPositions] = useState<FrPosition[]>([]);
  const [hiredList, setHiredList] = useState<FrHiredRecord[]>([]);
  const [referrals, setReferrals] = useState<FrReferralRecord[]>([]);
  const [selectedHired, setSelectedHired] = useState<FrHiredRecord | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('All departments');

  // Add Position Modal
  const [addPosOpen, setAddPosOpen] = useState(false);
  const [posTitle, setPosTitle] = useState('');
  const [posDept, setPosDept] = useState(FR_DEPARTMENTS[0]);
  const [posOpenings, setPosOpenings] = useState('1');

  // Refer a Friend Modal
  const [referOpen, setReferOpen] = useState(false);
  const [refPosId, setRefPosId] = useState('');
  const [refName, setRefName] = useState('');
  const [refPhone, setRefPhone] = useState('');
  const [refEmail, setRefEmail] = useState('');
  const [refNotes, setRefNotes] = useState('');
  const [activeRefId, setActiveRefId] = useState<string | null>(null);

  // Hire Candidate Modal (directly creates real FR Employee + Hired Record + Onboarding)
  const [hireModalOpen, setHireModalOpen] = useState(false);
  const [hirePosId, setHirePosId] = useState('');
  const [candName, setCandName] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candPhone, setCandPhone] = useState('+91 98765 ');
  const [candRole, setCandRole] = useState('Software Developer');
  const [candDept, setCandDept] = useState(FR_DEPARTMENTS[0]);
  const [candSalary, setCandSalary] = useState('₹7,20,000');
  const [candJoinDate, setCandJoinDate] = useState(new Date().toISOString().split('T')[0]);
  const [offerLetterOpen, setOfferLetterOpen] = useState(false);

  const loadData = () => {
    const pos = frEmployeeService.getPositions();
    const hired = frEmployeeService.getHiredRecords();
    const refs = frEmployeeService.getReferrals();
    setPositions(pos);
    setHiredList(hired);
    setReferrals(refs);
    if (!refPosId && pos.length > 0) {
      setRefPosId(pos[0].id);
    }
    if (hired.length > 0 && !selectedHired) {
      setSelectedHired(hired[0]);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const visibleReferrals = useMemo(() => {
    if (canManageHiring) return referrals;
    return referrals.filter(
      (r) => r.referredByEmployeeId.trim().toLowerCase() === callerEmpId.toLowerCase()
    );
  }, [referrals, canManageHiring, callerEmpId]);

  const handleOpenReferModal = (pos?: FrPosition) => {
    const openFirst = pos || positions.find((p) => p.status === 'Open') || positions[0];
    setRefPosId(openFirst?.id || '');
    setReferOpen(true);
  };

  const handleSubmitReferral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refName.trim() || !refPhone.trim()) {
      toast.error('Please enter your friend name and phone number.');
      return;
    }
    const pos = positions.find((p) => p.id === refPosId) || positions[0];
    const created: FrReferralRecord = {
      id: `FR-REF-${Date.now().toString().slice(-4)}`,
      positionId: pos?.id,
      positionTitle: pos?.title || 'General Opening',
      department: pos?.department || FR_DEPARTMENTS[0],
      candidateName: refName.trim(),
      candidatePhone: refPhone.trim(),
      candidateEmail: refEmail.trim() || 'candidate@referral.internal',
      notes: refNotes.trim() || 'Recommended by Finding Roots team member.',
      referredByEmployeeId: callerEmpId,
      referredByName: callerName,
      status: 'Submitted',
      createdAt: new Date().toISOString().split('T')[0],
    };
    const next = [created, ...referrals];
    frEmployeeService.saveReferrals(next);
    setReferrals(next);
    setReferOpen(false);
    setRefName('');
    setRefPhone('');
    setRefEmail('');
    setRefNotes('');
    toast.success(`Referral submitted for ${created.candidateName}.`);
  };

  const handleUpdateReferralStatus = (id: string, status: 'Submitted' | 'In Review' | 'Hired') => {
    const next = referrals.map((r) => (r.id === id ? { ...r, status } : r));
    frEmployeeService.saveReferrals(next);
    setReferrals(next);
    toast.success(`Referral status updated to ${status}.`);
  };

  const handleAddPosition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!posTitle.trim()) return;
    const created: FrPosition = {
      id: `FR-POS-${Date.now().toString().slice(-4)}`,
      title: posTitle.trim(),
      department: posDept,
      openings: Math.max(1, parseInt(posOpenings, 10) || 1),
      status: 'Open',
      createdAt: new Date().toISOString().split('T')[0],
    };
    const next = [created, ...positions];
    frEmployeeService.savePositions(next);
    setPositions(next);
    setPosTitle('');
    setPosOpenings('1');
    setAddPosOpen(false);
    toast.success(`Job opening "${created.title}" added.`);
  };

  const handleTogglePositionStatus = (id: string) => {
    const next = positions.map((p) =>
      p.id === id ? { ...p, status: p.status === 'Open' ? ('Filled' as const) : ('Open' as const) } : p
    );
    frEmployeeService.savePositions(next);
    setPositions(next);
    toast.success('Position status updated.');
  };

  const handleDeletePosition = (id: string) => {
    const next = positions.filter((p) => p.id !== id);
    frEmployeeService.savePositions(next);
    setPositions(next);
    toast.success('Position removed.');
  };

  const handleHireMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!candName.trim() || !candEmail.trim()) {
      toast.error('Please enter full name and email address.');
      return;
    }

    // 1. Add directly to real Finding Roots Employee Directory
    const createdEmp = frEmployeeService.addEmployee({
      fullName: candName.trim(),
      email: candEmail.trim().toLowerCase(),
      phone: candPhone.trim() || '+91 98765 00000',
      department: candDept,
      designation: candRole.trim() || 'Team Member',
      role: candRole.trim() || 'Team Member',
      status: 'ACTIVE',
      joiningDate: candJoinDate,
    });

    // 2. Sync Onboarding checklist automatically
    frEmployeeService.getOnboardingList();

    // 3. Record Hired entry
    const hireRec: FrHiredRecord = {
      id: `HIRE-${createdEmp.employeeId}`,
      employeeId: createdEmp.employeeId,
      name: createdEmp.fullName,
      position: createdEmp.designation,
      department: createdEmp.department,
      joiningDate: createdEmp.joiningDate,
      manager: 'Nandha Super Admin',
      phone: createdEmp.phone,
      email: createdEmp.email,
      annualSalary: candSalary.trim() || '₹7,20,000',
    };
    const nextHired = [hireRec, ...hiredList];
    frEmployeeService.saveHiredRecords(nextHired);

    // 4. Reduce opening count / mark position filled if linked
    if (hirePosId) {
      const nextPos = positions.map((p) => {
        if (p.id !== hirePosId) return p;
        const remaining = Math.max(0, p.openings - 1);
        return {
          ...p,
          openings: remaining === 0 ? 1 : remaining,
          status: remaining === 0 ? ('Filled' as const) : p.status,
        };
      });
      frEmployeeService.savePositions(nextPos);
    }

    if (activeRefId) {
      const nextRefs = referrals.map((r) => (r.id === activeRefId ? { ...r, status: 'Hired' as const } : r));
      frEmployeeService.saveReferrals(nextRefs);
      setReferrals(nextRefs);
      setActiveRefId(null);
    }

    toast.success(`${createdEmp.fullName} (${createdEmp.employeeId}) hired and added to Finding Roots team & onboarding!`);
    setCandName('');
    setCandEmail('');
    setHirePosId('');
    setHireModalOpen(false);
    loadData();
    setSelectedHired(hireRec);
  };

  const openPositionsCount = positions.filter((p) => p.status === 'Open').reduce((sum, p) => sum + p.openings, 0);
  const filteredPositions = positions.filter((p) => {
    const mSearch = p.title.toLowerCase().includes(searchTerm.toLowerCase());
    const mDept = selectedDept === 'All departments' || p.department === selectedDept;
    return mSearch && mDept;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Briefcase className="w-4 h-4 text-blue-600" />
            <span>{canManageHiring ? 'Finding Roots Staff Management' : 'Openings & Friend Referrals'}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">Hire (Internal Team)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {canManageHiring
              ? 'Post open roles at Finding Roots, review employee friend referrals, and hire new team members.'
              : 'Explore current job openings at Finding Roots and refer your friends or people you know.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleOpenReferModal()}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Refer Friend</span>
          </button>
          {canManageHiring && (
            <>
              <button
                onClick={() => {
                  setActiveRefId(null);
                  setHireModalOpen(true);
                }}
                className="inline-flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>Hire &amp; Add to Team</span>
              </button>
              <button
                onClick={() => setAddPosOpen(true)}
                className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Position</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Top 3 Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Open Positions</p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">{openPositionsCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Active internal openings</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {canManageHiring ? 'Friend Referrals' : 'My Referrals Sent'}
            </p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{visibleReferrals.length}</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
              {canManageHiring ? 'Submitted across team' : 'Friends & contacts referred'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Departments Hiring</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1 font-mono">
              {new Set(positions.filter((p) => p.status === 'Open').map((p) => p.department)).size}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Active teams</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Open Positions Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-800">Open Positions</h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search position..."
                    className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full sm:w-auto max-w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 font-medium"
                >
                  <option value="All departments">All departments</option>
                  {FR_DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Role Title</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Openings</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPositions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                        No open positions found matching your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredPositions.map((pos) => (
                      <tr key={pos.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 font-bold text-slate-900">{pos.title}</td>
                        <td className="px-4 py-3 text-slate-600">{pos.department}</td>
                        <td className="px-4 py-3 font-mono font-bold text-slate-800">{pos.openings}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              pos.status === 'Open'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {pos.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {pos.status === 'Open' && (
                              <button
                                onClick={() => handleOpenReferModal(pos)}
                                className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold rounded-lg cursor-pointer"
                              >
                                Refer
                              </button>
                            )}
                            {canManageHiring && (
                              <>
                                <button
                                  onClick={() => {
                                    setActiveRefId(null);
                                    setHirePosId(pos.id);
                                    setCandRole(pos.title);
                                    setCandDept(pos.department);
                                    setHireModalOpen(true);
                                  }}
                                  className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold rounded-lg cursor-pointer"
                                >
                                  Hire
                                </button>
                                <button
                                  onClick={() => handleTogglePositionStatus(pos.id)}
                                  className="px-2.5 py-1 bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold rounded-lg cursor-pointer"
                                >
                                  {pos.status === 'Open' ? 'Mark Filled' : 'Reopen'}
                                </button>
                                <button
                                  onClick={() => handleDeletePosition(pos.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600"
                                  title="Delete position"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Friend & Team Referrals Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-800">
                  {canManageHiring ? 'Friend & Employee Referrals' : 'My Friend Referrals'}
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {canManageHiring
                    ? 'Candidates referred by Finding Roots employees and managers.'
                    : 'Track friends or contacts you referred for Finding Roots openings.'}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-slate-500">{visibleReferrals.length} Total</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Candidate</th>
                    <th className="px-4 py-3">Opening</th>
                    <th className="px-4 py-3">Referred By</th>
                    <th className="px-4 py-3">Status</th>
                    {canManageHiring && <th className="px-4 py-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleReferrals.length === 0 ? (
                    <tr>
                      <td colSpan={canManageHiring ? 5 : 4} className="px-4 py-8 text-center text-slate-400">
                        No referrals yet. Click &quot;Refer Friend&quot; to refer someone you know.
                      </td>
                    </tr>
                  ) : (
                    visibleReferrals.map((ref) => (
                      <tr key={ref.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{ref.candidateName}</p>
                          <p className="text-[11px] text-slate-500">{ref.candidatePhone} &bull; {ref.candidateEmail}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{ref.positionTitle}</p>
                          <p className="text-[11px] text-slate-500">{ref.department}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          <p className="font-semibold text-slate-800">{ref.referredByName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{ref.referredByEmployeeId}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              ref.status === 'Hired'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : ref.status === 'In Review'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {ref.status}
                          </span>
                        </td>
                        {canManageHiring && (
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {ref.status === 'Submitted' && (
                                <button
                                  onClick={() => handleUpdateReferralStatus(ref.id, 'In Review')}
                                  className="px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold rounded cursor-pointer"
                                >
                                  Review
                                </button>
                              )}
                              {ref.status !== 'Hired' && (
                                <button
                                  onClick={() => {
                                    setActiveRefId(ref.id);
                                    setHirePosId(ref.positionId || '');
                                    setCandName(ref.candidateName);
                                    setCandEmail(ref.candidateEmail);
                                    setCandPhone(ref.candidatePhone);
                                    setCandRole(ref.positionTitle);
                                    setCandDept(ref.department);
                                    setHireModalOpen(true);
                                  }}
                                  className="px-2 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold rounded cursor-pointer"
                                >
                                  Hire
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Hired Staff Table (Management View Only) */}
          {canManageHiring && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-800">Finding Roots Hired Team</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">Live internal joiners synced with Employee Directory.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Role &amp; Department</th>
                      <th className="px-4 py-3">Joining Date</th>
                      <th className="px-4 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {hiredList.map((h) => (
                      <tr
                        key={h.id}
                        onClick={() => setSelectedHired(h)}
                        className={`cursor-pointer transition-colors ${
                          selectedHired?.id === h.id ? 'bg-blue-50/50' : 'hover:bg-slate-50/60'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{h.name}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{h.employeeId}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{h.position}</p>
                          <p className="text-[11px] text-slate-500">{h.department}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{formatDisplayDate(h.joiningDate, dateFmt)}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedHired(h);
                            }}
                            className="px-2.5 py-1 bg-blue-50 text-blue-700 font-bold rounded-lg"
                          >
                            View Offer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Referral Guide (Employee) or Selected Hire Offer Details (Leadership) */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
          {canManageHiring ? (
            <>
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Selected Staff Offer Details
              </h3>
              {selectedHired ? (
                <div className="space-y-3 text-xs">
                  <div>
                    <p className="text-base font-bold text-slate-900">{selectedHired.name}</p>
                    <p className="text-slate-500 font-mono">{selectedHired.employeeId} &bull; {selectedHired.position}</p>
                  </div>
                  <div className="space-y-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Department:</span>
                      <span className="font-semibold text-slate-800 text-right">{selectedHired.department}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Joining Date:</span>
                      <span className="font-semibold text-slate-800">{formatDisplayDate(selectedHired.joiningDate, dateFmt)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Annual Package:</span>
                      <span className="font-bold text-emerald-700 font-mono">{selectedHired.annualSalary}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Email:</span>
                      <span className="font-mono text-slate-800">{selectedHired.email}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setOfferLetterOpen(true)}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>View Offer Letter</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-400">Select a hired employee to view offer details.</p>
              )}
            </>
          ) : (
            <div className="space-y-3 text-xs">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Refer Friends to Finding Roots
              </h3>
              <p className="text-slate-600 leading-relaxed">
                Know a talented developer, support engineer, or specialist? Submit their details for any open role and HR &amp; Managers will review them right away.
              </p>
              <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-200/70 space-y-1">
                <p className="font-bold text-indigo-900">Your Referral Count: {visibleReferrals.length}</p>
                <p className="text-[11px] text-indigo-700">
                  Signed in as {callerName} ({callerEmpId})
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpenReferModal()}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Refer Someone Now</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Refer a Friend Modal */}
      <Modal isOpen={referOpen} onClose={() => setReferOpen(false)} title="Refer a Friend or Contact">
        <form onSubmit={handleSubmitReferral} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Open Role *</label>
            <select
              value={refPosId}
              onChange={(e) => setRefPosId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {positions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.department})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Friend / Candidate Full Name *</label>
            <input
              type="text"
              required
              value={refName}
              onChange={(e) => setRefName(e.target.value)}
              placeholder="e.g. Suresh Verma"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={refPhone}
                onChange={(e) => setRefPhone(e.target.value)}
                placeholder="+91 98765 00000"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={refEmail}
                onChange={(e) => setRefEmail(e.target.value)}
                placeholder="friend@email.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Why do you recommend them?</label>
            <textarea
              rows={2}
              value={refNotes}
              onChange={(e) => setRefNotes(e.target.value)}
              placeholder="Mention their skills, experience, or how you know them..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setReferOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg">
              Submit Referral
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Position Modal */}
      <Modal isOpen={addPosOpen} onClose={() => setAddPosOpen(false)} title="Post Internal Job Opening">
        <form onSubmit={handleAddPosition} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Role Title *</label>
            <input
              type="text"
              required
              value={posTitle}
              onChange={(e) => setPosTitle(e.target.value)}
              placeholder="e.g. Full Stack Engineer"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Department</label>
            <select
              value={posDept}
              onChange={(e) => setPosDept(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {FR_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Number of Openings</label>
            <input
              type="number"
              min="1"
              value={posOpenings}
              onChange={(e) => setPosOpenings(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddPosOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">
              Create Opening
            </button>
          </div>
        </form>
      </Modal>

      {/* Hire Member Modal */}
      <Modal isOpen={hireModalOpen} onClose={() => setHireModalOpen(false)} title="Hire & Add to Finding Roots Team">
        <form onSubmit={handleHireMember} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={candName}
                onChange={(e) => setCandName(e.target.value)}
                placeholder="e.g. Kiran Kumar"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Work Email *</label>
              <input
                type="email"
                required
                value={candEmail}
                onChange={(e) => setCandEmail(e.target.value)}
                placeholder="kiran@findingroots.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Job Role</label>
              <input
                type="text"
                value={candRole}
                onChange={(e) => setCandRole(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Department</label>
              <select
                value={candDept}
                onChange={(e) => setCandDept(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {FR_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={candPhone}
                onChange={(e) => setCandPhone(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Joining Date</label>
              <input
                type="date"
                value={candJoinDate}
                onChange={(e) => setCandJoinDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Package</label>
              <input
                type="text"
                value={candSalary}
                onChange={(e) => setCandSalary(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setHireModalOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg">
              Confirm Hire &amp; Sync Team
            </button>
          </div>
        </form>
      </Modal>

      {/* Offer Letter Modal */}
      <Modal isOpen={offerLetterOpen} onClose={() => setOfferLetterOpen(false)} title="Finding Roots Offer Letter">
        {selectedHired && (
          <div className="space-y-4 text-xs">
            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-2 leading-relaxed">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <strong className="text-sm text-slate-900">Finding Roots Technologies</strong>
                <span className="font-mono text-slate-500">{selectedHired.employeeId}</span>
              </div>
              <p>Dear <strong>{selectedHired.name}</strong>,</p>
              <p>
                We are pleased to confirm your appointment as <strong>{selectedHired.position}</strong> in the{' '}
                <strong>{selectedHired.department}</strong> team at Finding Roots, effective{' '}
                <strong>{formatDisplayDate(selectedHired.joiningDate, dateFmt)}</strong>.
              </p>
              <p>
                Your annual compensation package is <strong>{selectedHired.annualSalary}</strong>, reporting to{' '}
                <strong>{selectedHired.manager}</strong>.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                onClick={() => setOfferLetterOpen(false)}
                className="px-4 py-1.5 border border-slate-200 rounded-lg font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

// ============================================================================
// 2. FINDING ROOTS ONBOARD PAGE
// ============================================================================
const FR_ONBOARD_TASKS = [
  { key: 'welcomeKitIssued' as const, title: 'Welcome Kit & Swag', description: 'T-shirt, notebook, and company welcome pack', icon: Gift },
  { key: 'systemAssetIssued' as const, title: 'Work Laptop & Gear', description: 'Work laptop, charger, and official tool access', icon: Laptop },
  { key: 'idCardIssued' as const, title: 'Office ID & Access Pass', description: 'Finding Roots ID card and building access pass', icon: CreditCard },
  { key: 'mandatoryTrainingCompleted' as const, title: 'First-Week Orientation', description: 'Team introduction and company guidelines', icon: GraduationCap },
  { key: 'bankDetailsSubmitted' as const, title: 'Bank & Salary Account', description: 'Bank account and tax details submitted', icon: Building2 },
  { key: 'emergencyContactSubmitted' as const, title: 'Emergency Contact Info', description: 'Family contact details recorded for HR safety', icon: PhoneCall },
];

export const FrOnboardPage: React.FC = () => {
  const dateFmt = useDateFormat();
  const frUser = getStoredFrUser();
  const callerRole = normalizeFrRole(frUser.roles);
  const callerEmpId = frUser.employeeId || 'FR-002';
  const isEmployeeSelfOnly = callerRole === 'FR_EMPLOYEE' || callerRole === 'FR_TECH_LOGIN';
  const canEditOnboarding =
    callerRole === 'FR_SUPER_ADMIN' ||
    callerRole === 'FR_ADMIN' ||
    callerRole === 'FR_HR' ||
    callerRole === 'FR_MANAGER' ||
    callerRole === 'FR_REPORTING_MANAGER';

  const [checklists, setChecklists] = useState<FrOnboardingItem[]>([]);
  const [search, setSearch] = useState('');

  const loadData = () => {
    const allList = frEmployeeService.getOnboardingList();
    if (isEmployeeSelfOnly) {
      setChecklists(
        allList.filter((item) => item.employeeId.toUpperCase() === callerEmpId.toUpperCase())
      );
      return;
    }

    const allEmps = frEmployeeService.getEmployees();
    const roleMap = new Map<string, FrCanonicalRole>();
    allEmps.forEach((e) => roleMap.set(e.employeeId.toUpperCase(), inferFrRoleFromEmployee(e)));

    const scoped = allList.filter((item) => {
      if (item.employeeId.toUpperCase() === callerEmpId.toUpperCase()) return true;
      const targetRole = roleMap.get(item.employeeId.toUpperCase()) || 'FR_EMPLOYEE';
      return canMonitorFrEmployee(callerRole, callerEmpId, item.employeeId, targetRole);
    });
    setChecklists(scoped);
  };

  useEffect(() => {
    loadData();
  }, [callerEmpId, callerRole]);

  const handleToggleStep = (employeeId: string, key: typeof FR_ONBOARD_TASKS[number]['key']) => {
    if (!canEditOnboarding) {
      toast.info('Onboarding steps are updated by HR or your Manager.');
      return;
    }
    const allList = frEmployeeService.getOnboardingList();
    const updatedAll = allList.map((item) => {
      if (item.employeeId !== employeeId) return item;
      const nextVal = !item[key];
      const nextItem: FrOnboardingItem = { ...item, [key]: nextVal };
      const completedCount = FR_ONBOARD_TASKS.filter((t) => nextItem[t.key]).length;
      const progressPercent = Math.round((completedCount / FR_ONBOARD_TASKS.length) * 100);
      nextItem.progressPercent = progressPercent;
      nextItem.overallStatus =
        completedCount === FR_ONBOARD_TASKS.length
          ? 'COMPLETED'
          : completedCount === 0
          ? 'NOT_STARTED'
          : 'IN_PROGRESS';
      nextItem.updatedAt = new Date().toISOString().split('T')[0];
      return nextItem;
    });
    frEmployeeService.saveOnboardingList(updatedAll);
    loadData();
    toast.success('Onboarding progress updated.');
  };

  const filtered = checklists.filter((c) => {
    if (isEmployeeSelfOnly) return true;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.employeeName.toLowerCase().includes(q) ||
      c.employeeId.toLowerCase().includes(q) ||
      c.department.toLowerCase().includes(q)
    );
  });

  const completedCount = checklists.filter((c) => c.overallStatus === 'COMPLETED').length;
  const inProgressCount = checklists.filter((c) => c.overallStatus !== 'COMPLETED').length;
  const selfChecklist = checklists[0];
  const selfDoneSteps = selfChecklist
    ? FR_ONBOARD_TASKS.filter((t) => selfChecklist[t.key]).length
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <UserCheck className="w-4 h-4 text-blue-600" />
            <span>{isEmployeeSelfOnly ? 'Employee Self-Service' : 'Finding Roots Staff Management'}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            {isEmployeeSelfOnly ? 'My Onboarding Status' : 'Onboard (Internal Team)'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isEmployeeSelfOnly
              ? 'View your personal joining steps, workstation setup, and submitted onboarding details.'
              : 'Track laptop setup, documents, and joining steps for Finding Roots staff in your scope.'}
          </p>
        </div>
        {!isEmployeeSelfOnly && (
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search staff by name or ID..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
            />
          </div>
        )}
      </div>

      {isEmployeeSelfOnly ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Your Completion</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">
              {selfChecklist?.progressPercent ?? 0}%
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Personal onboarding checklist</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Steps Completed</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{selfDoneSteps}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Out of {FR_ONBOARD_TASKS.length} joining items</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Remaining Steps</p>
            <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">
              {FR_ONBOARD_TASKS.length - selfDoneSteps}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Managed by HR Team</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Staff in Scope</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{checklists.length}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Synced with Employee Directory</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Onboarding Done</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{completedCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">All 6 steps completed</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">In Progress</p>
            <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{inProgressCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Pending checklist items</p>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {filtered.map((item) => (
          <div key={item.id} className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{item.employeeName}</h3>
                  <span className="text-[11px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                    {item.employeeId}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.overallStatus === 'COMPLETED'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}
                  >
                    {item.overallStatus === 'COMPLETED' ? 'Completed' : item.overallStatus === 'NOT_STARTED' ? 'Not Started' : 'In Progress'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {item.role} &bull; {item.department} &bull; Joined: {formatDisplayDate(item.joiningDate, dateFmt)}
                </p>
              </div>
              <div className="text-left sm:text-right w-full sm:w-auto sm:min-w-[140px]">
                <div className="text-xs font-bold text-slate-900 font-mono">{item.progressPercent}% Complete</div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full rounded-full ${item.progressPercent === 100 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                    style={{ width: `${item.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {FR_ONBOARD_TASKS.map((task) => {
                const IconComp = task.icon;
                const done = item[task.key];
                return (
                  <button
                    key={task.key}
                    type="button"
                    onClick={() => handleToggleStep(item.employeeId, task.key)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                      done
                        ? 'bg-emerald-50/60 border-emerald-200 text-slate-900'
                        : 'bg-slate-50/60 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        done ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-400'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : <IconComp className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold">{task.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{task.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 3. FINDING ROOTS PAYROLL PAGE
// ============================================================================
export const FrPayrollPage: React.FC = () => {
  const frUser = getStoredFrUser();
  const callerRole = normalizeFrRole(frUser.roles);
  const callerEmpId = frUser.employeeId || 'FR-ADM-01';
  const canManagePayroll =
    callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN' || callerRole === 'FR_HR' || callerRole === 'FR_MANAGER';
  const [records, setRecords] = useState<FrPayrollRecord[]>([]);
  const [employees, setEmployees] = useState<FrEmployee[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedSlip, setSelectedSlip] = useState<FrPayrollRecord | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [empId, setEmpId] = useState('');
  const [payPeriod, setPayPeriod] = useState('November 2026');
  const [basicSalary, setBasicSalary] = useState('40000');
  const [allowances, setAllowances] = useState('15000');
  const [deductions, setDeductions] = useState('4500');
  const [notes, setNotes] = useState('Monthly salary with PF and TDS deductions');

  const loadData = () => {
    const empList = frEmployeeService.getEmployees();
    setEmployees(empList);
    if (empList.length > 0 && !empId) {
      setEmpId(empList[0].employeeId);
    }
    const allSlips = frEmployeeService.getPayrollRecords();
    setRecords(
      canManagePayroll
        ? allSlips
        : allSlips.filter((r) => r.employeeId.toUpperCase() === callerEmpId.toUpperCase())
    );
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerateMonthly = () => {
    const next = frEmployeeService.generateMonthlyPayroll(payPeriod);
    setRecords(next);
    toast.success(`Generated monthly salaries and payslips for ${payPeriod} from live staff attendance & leaves.`);
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmp = employees.find((x) => x.employeeId === empId);
    if (!targetEmp) {
      toast.error('Please select an internal employee.');
      return;
    }
    const basic = Number(basicSalary) || 0;
    const allow = Number(allowances) || 0;
    const ded = Number(deductions) || 0;
    const workedDays = frEmployeeService
      .getAttendanceRecords()
      .filter((a) => a.employeeId === targetEmp.employeeId).length;
    const approvedLeaveDays = frEmployeeService
      .getLeaves()
      .filter((l) => l.employeeId === targetEmp.employeeId && l.status === 'APPROVED')
      .reduce((sum, l) => sum + (l.daysCount || 0), 0);

    const newRec: FrPayrollRecord = {
      id: `fr-pay-${Date.now()}`,
      employeeId: targetEmp.employeeId,
      employeeName: targetEmp.fullName,
      department: targetEmp.department,
      designation: targetEmp.designation || targetEmp.role,
      payPeriod,
      payslipNumber: `FR-PAY-${targetEmp.employeeId.replace('FR-', '')}-${String(records.length + 1).padStart(3, '0')}`,
      basicSalary: basic,
      allowances: allow,
      deductions: ded,
      netSalary: basic + allow - ded,
      workedDays,
      approvedLeaveDays,
      paymentStatus: 'PROCESSED',
      notes,
    };

    const next = [newRec, ...records];
    frEmployeeService.savePayrollRecords(next);
    setRecords(next);
    setAddOpen(false);
    toast.success(`Salary record saved for ${targetEmp.fullName}.`);
  };

  const handleMarkPaid = (rec: FrPayrollRecord) => {
    const next = records.map((r) =>
      r.id === rec.id
        ? { ...r, paymentStatus: 'PAID' as const, paidAt: new Date().toISOString().split('T')[0] }
        : r
    );
    frEmployeeService.savePayrollRecords(next);
    setRecords(next);
    toast.success(`Marked ${rec.employeeName} (${rec.payslipNumber}) as Paid.`);
  };

  const filtered = records.filter((r) => {
    const matchesStatus = statusFilter === 'ALL' || r.paymentStatus === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.employeeName.toLowerCase().includes(q) ||
      r.employeeId.toLowerCase().includes(q) ||
      r.payslipNumber.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const totalNet = records.reduce((s, r) => s + (r.netSalary || 0), 0);
  const totalDeductions = records.reduce((s, r) => s + (r.deductions || 0), 0);
  const paidCount = records.filter((r) => r.paymentStatus === 'PAID').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Wallet className="w-4 h-4 text-emerald-600" />
            <span>Finding Roots Staff Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">Payroll Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Calculate Finding Roots internal team salaries, check attendance &amp; leave sync, and issue payslips.
          </p>
        </div>

        {canManagePayroll && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleGenerateMonthly}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Generate Monthly Payroll</span>
            </button>
            <button
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Salary Entry</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Total Net Salary Payout</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{formatInr(totalNet)}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{records.length} salary slips</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Total Deductions (PF / Tax)</p>
          <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{formatInr(totalDeductions)}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Standard statutory withholdings</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Paid Payslips</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">
            {paidCount} <span className="text-xs text-slate-400 font-normal">/ {records.length}</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Credited to staff accounts</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by employee name, ID, or payslip..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div className="flex items-center gap-2">
          {['ALL', 'PROCESSED', 'PAID'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                statusFilter === st ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? 'All' : st === 'PAID' ? 'Paid' : 'Ready to Pay'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Employee &amp; Slip #</th>
                <th className="px-4 py-3">Month</th>
                <th className="px-4 py-3">Shifts / Leaves</th>
                <th className="px-4 py-3">Basic + Allowances</th>
                <th className="px-4 py-3">Deductions</th>
                <th className="px-4 py-3">Net Pay</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No salary slips yet. Click &quot;Generate Monthly Payroll&quot; above to calculate from active Finding Roots staff.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{rec.employeeName}</p>
                      <p className="text-[11px] text-slate-500">{rec.employeeId} &bull; {rec.payslipNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">{rec.payPeriod}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {rec.workedDays} shifts &bull; {rec.approvedLeaveDays} leave days
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {formatInr(rec.basicSalary)} + {formatInr(rec.allowances)}
                    </td>
                    <td className="px-4 py-3 font-mono text-rose-600">-{formatInr(rec.deductions)}</td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">{formatInr(rec.netSalary)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rec.paymentStatus === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {rec.paymentStatus === 'PAID' ? 'Paid' : 'Ready to Pay'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => setSelectedSlip(rec)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg cursor-pointer"
                      >
                        View Payslip
                      </button>
                      {canManagePayroll && rec.paymentStatus !== 'PAID' && (
                        <button
                          onClick={() => handleMarkPaid(rec)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Salary Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add Finding Roots Salary Entry">
        <form onSubmit={handleCreateCustom} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Employee</label>
            <select
              value={empId}
              onChange={(e) => setEmpId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {employees.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.fullName} ({emp.employeeId})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Pay Month</label>
            <input
              type="text"
              value={payPeriod}
              onChange={(e) => setPayPeriod(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Basic Pay (INR)</label>
              <input type="number" value={basicSalary} onChange={(e) => setBasicSalary(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Allowances</label>
              <input type="number" value={allowances} onChange={(e) => setAllowances(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Deductions</label>
              <input type="number" value={deductions} onChange={(e) => setDeductions(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Notes</label>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">
              Save Salary Entry
            </button>
          </div>
        </form>
      </Modal>

      {/* Payslip Viewer Modal */}
      <Modal isOpen={Boolean(selectedSlip)} onClose={() => setSelectedSlip(null)} title="Finding Roots Salary Payslip">
        {selectedSlip && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <strong className="text-sm text-slate-900">{selectedSlip.employeeName} ({selectedSlip.employeeId})</strong>
                <span className="font-mono text-blue-700 font-bold">{selectedSlip.payslipNumber}</span>
              </div>
              <div className="flex justify-between"><span className="text-slate-500">Pay Period:</span><span className="font-semibold">{selectedSlip.payPeriod}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Department:</span><span className="font-semibold">{selectedSlip.department}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Attendance Synced:</span><span className="font-semibold">{selectedSlip.workedDays} shifts, {selectedSlip.approvedLeaveDays} leaves</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Basic Salary:</span><span className="font-mono">{formatInr(selectedSlip.basicSalary)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Allowances:</span><span className="font-mono text-emerald-700">+{formatInr(selectedSlip.allowances)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Deductions:</span><span className="font-mono text-rose-600">-{formatInr(selectedSlip.deductions)}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                <span>Net Salary Paid:</span>
                <span className="font-mono">{formatInr(selectedSlip.netSalary)}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg">
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button onClick={() => setSelectedSlip(null)} className="px-4 py-1.5 border border-slate-200 rounded-lg font-semibold">
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

// ============================================================================
// 4. FINDING ROOTS EMPLOYEE RELATIONS PAGE
// ============================================================================
export const FrEmployeeRelationsPage: React.FC = () => {
  const dateFmt = useDateFormat();
  const [cases, setCases] = useState<FrRelationCase[]>([]);
  const [employees, setEmployees] = useState<FrEmployee[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [activeCase, setActiveCase] = useState<FrRelationCase | null>(null);

  const [empId, setEmpId] = useState('');
  const [category, setCategory] = useState('WORKPLACE_ISSUE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');

  const [updateStatus, setUpdateStatus] = useState<'OPEN' | 'IN_REVIEW' | 'RESOLVED'>('IN_REVIEW');
  const [resolutionNotes, setResolutionNotes] = useState('');

  const loadData = () => {
    const empList = frEmployeeService.getEmployees();
    setEmployees(empList);
    if (empList.length > 0 && !empId) {
      setEmpId(empList[0].employeeId);
    }
    setCases(frEmployeeService.getRelationsCases());
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    const target = employees.find((x) => x.employeeId === empId);
    if (!target) {
      toast.error('Please select an internal staff member.');
      return;
    }
    const created: FrRelationCase = {
      id: `fr-rel-${Date.now()}`,
      caseCode: `REL-${String(cases.length + 1).padStart(3, '0')}`,
      employeeId: target.employeeId,
      employeeName: target.fullName,
      department: target.department,
      category,
      title: title.trim(),
      description: description.trim(),
      priority,
      status: 'OPEN',
      createdAt: new Date().toISOString().split('T')[0],
    };
    const next = [created, ...cases];
    frEmployeeService.saveRelationsCases(next);
    setCases(next);
    setTitle('');
    setDescription('');
    setCreateOpen(false);
    toast.success(`Case ${created.caseCode} logged for ${target.fullName}.`);
  };

  const handleSaveResolution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase) return;
    const next = cases.map((c) =>
      c.id === activeCase.id
        ? {
            ...c,
            status: updateStatus,
            resolutionNotes: resolutionNotes.trim(),
            updatedAt: new Date().toISOString().split('T')[0],
          }
        : c
    );
    frEmployeeService.saveRelationsCases(next);
    setCases(next);
    setActiveCase(null);
    toast.success(`Case ${activeCase.caseCode} updated.`);
  };

  const filtered = cases.filter((c) => filter === 'ALL' || c.status === filter);
  const openCount = cases.filter((c) => c.status === 'OPEN').length;
  const reviewCount = cases.filter((c) => c.status === 'IN_REVIEW').length;
  const resolvedCount = cases.filter((c) => c.status === 'RESOLVED').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <MessageSquareWarning className="w-4 h-4 text-blue-600" />
            <span>Finding Roots Staff Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">Employee Relations</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track Finding Roots internal team concerns, complaints, and workplace support resolutions.
          </p>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>Log Employee Issue</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Open Issues</p>
          <p className="text-2xl font-bold text-rose-600 mt-1 font-mono">{openCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Waiting for review</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">In Review</p>
          <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{reviewCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Discussion underway</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Resolved Cases</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{resolvedCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Solved &amp; documented</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'OPEN', 'IN_REVIEW', 'RESOLVED'].map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              filter === st ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {st === 'ALL' ? 'All Cases' : st === 'IN_REVIEW' ? 'In Review' : st.charAt(0) + st.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full bg-white p-8 rounded-xl border border-slate-200 text-center text-xs text-slate-400">
            No employee relations cases recorded yet. Click &quot;Log Employee Issue&quot; to add one.
          </div>
        ) : (
          filtered.map((c) => (
            <div key={c.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {c.caseCode} &bull; {c.category.replace(/_/g, ' ')}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 mt-1.5">{c.title}</h3>
                  <p className="text-[11px] text-slate-500">
                    {c.employeeName} ({c.employeeId}) &bull; {c.department}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    c.status === 'RESOLVED'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : c.status === 'IN_REVIEW'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {c.status.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{c.description}</p>
              {c.resolutionNotes && (
                <div className="p-2.5 bg-emerald-50/70 border border-emerald-200/70 rounded-lg text-[11px] text-emerald-900">
                  <strong>Resolution:</strong> {c.resolutionNotes}
                </div>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Logged: {formatDisplayDate(c.createdAt, dateFmt)}</span>
                <button
                  onClick={() => {
                    setActiveCase(c);
                    setUpdateStatus(c.status === 'OPEN' ? 'IN_REVIEW' : c.status);
                    setResolutionNotes(c.resolutionNotes || '');
                  }}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg cursor-pointer"
                >
                  Update / Resolve
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Log Finding Roots Employee Issue">
        <form onSubmit={handleCreateCase} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Staff Member</label>
            <select value={empId} onChange={(e) => setEmpId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
              {employees.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.fullName} ({emp.employeeId})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                <option value="WORKPLACE_ISSUE">Workplace Issue</option>
                <option value="EQUIPMENT_SUPPORT">Equipment / Setup</option>
                <option value="TEAM_FEEDBACK">Team Feedback</option>
                <option value="PAYROLL_QUERY">Salary / Payroll Query</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as any)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Subject *</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="Short summary of the issue" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Details *</label>
            <textarea rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="Describe the concern..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">Save Case</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(activeCase)} onClose={() => setActiveCase(null)} title="Update & Resolve Issue">
        <form onSubmit={handleSaveResolution} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Status</label>
            <select value={updateStatus} onChange={(e) => setUpdateStatus(e.target.value as any)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <option value="OPEN">Open</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Resolution Notes *</label>
            <textarea rows={3} required value={resolutionNotes} onChange={(e) => setResolutionNotes(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveCase(null)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg">Save Resolution</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// 5. FINDING ROOTS HR POLICIES PAGE
// ============================================================================
export const FrHrPoliciesPage: React.FC = () => {
  const dateFmt = useDateFormat();
  const frUser = getStoredFrUser();
  const callerRole = normalizeFrRole(frUser.roles);
  const canManagePolicies =
    callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN' || callerRole === 'FR_HR' || callerRole === 'FR_MANAGER';
  const [policies, setPolicies] = useState<FrHrPolicy[]>([]);
  const [staffCount, setStaffCount] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [viewPolicy, setViewPolicy] = useState<FrHrPolicy | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('LABOUR_LAW');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [complianceStatus, setComplianceStatus] = useState<'COMPLIANT' | 'REVIEW_DUE'>('COMPLIANT');

  const loadData = () => {
    setPolicies(frEmployeeService.getPolicies());
    setStaffCount(frEmployeeService.getEmployees().length);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePublishPolicy = (e: React.FormEvent) => {
    e.preventDefault();
    const created: FrHrPolicy = {
      id: `fr-pol-${Date.now()}`,
      policyCode: `FR-POL-${String(policies.length + 1).padStart(2, '0')}`,
      title: title.trim(),
      category,
      summary: summary.trim(),
      details: details.trim(),
      effectiveDate,
      complianceStatus,
      acknowledgedEmployeeIds: [],
      updatedAt: new Date().toISOString().split('T')[0],
    };
    const next = [created, ...policies];
    frEmployeeService.savePolicies(next);
    setPolicies(next);
    setTitle('');
    setSummary('');
    setDetails('');
    setAddOpen(false);
    toast.success(`Policy "${created.title}" published.`);
  };

  const handleToggleCompliance = (pol: FrHrPolicy) => {
    const next = policies.map((p) =>
      p.id === pol.id
        ? { ...p, complianceStatus: p.complianceStatus === 'COMPLIANT' ? ('REVIEW_DUE' as const) : ('COMPLIANT' as const) }
        : p
    );
    frEmployeeService.savePolicies(next);
    setPolicies(next);
    toast.success(`Updated status for "${pol.title}".`);
  };

  const compliantCount = policies.filter((p) => p.complianceStatus === 'COMPLIANT').length;
  const reviewCount = policies.filter((p) => p.complianceStatus !== 'COMPLIANT').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Finding Roots Staff Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">HR Policies &amp; Compliance</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Maintain Finding Roots internal company rules, attendance guidelines, and labour compliance.
          </p>
        </div>

        {canManagePolicies && (
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer self-start sm:self-center"
          >
            <Plus className="w-4 h-4" />
            <span>Add Company Policy</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Total Active Policies</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{policies.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Shared Finding Roots rules ({staffCount} staff)</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Compliant</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{compliantCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Verified &amp; up to date</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Needs Review</p>
          <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{reviewCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Scheduled updates</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {policies.map((p) => (
          <div key={p.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {p.policyCode} &bull; {p.category.replace(/_/g, ' ')}
                </span>
                <span
                  className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    p.complianceStatus === 'COMPLIANT'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{p.complianceStatus === 'COMPLIANT' ? 'Compliant' : 'Review Due'}</span>
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 mt-2">{p.title}</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{p.summary}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
              <span>Effective: {formatDisplayDate(p.effectiveDate, dateFmt)}</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setViewPolicy(p)}
                  className="inline-flex items-center space-x-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg cursor-pointer"
                >
                  <FileText className="w-3 h-3" />
                  <span>Read</span>
                </button>
                {canManagePolicies && (
                  <button
                    onClick={() => handleToggleCompliance(p)}
                    className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded-lg cursor-pointer"
                  >
                    Toggle Status
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add Finding Roots HR Policy">
        <form onSubmit={handlePublishPolicy} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Policy Title *</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                <option value="LABOUR_LAW">Labour Law</option>
                <option value="WORKPLACE_POLICY">Workplace Policy</option>
                <option value="LEAVE_POLICY">Leave &amp; Attendance</option>
                <option value="SAFETY_COMPLIANCE">Safety &amp; Security</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Effective Date</label>
              <input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Short Summary *</label>
            <input type="text" required value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Full Policy Rules *</label>
            <textarea rows={3} required value={details} onChange={(e) => setDetails(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Compliance Status</label>
            <select value={complianceStatus} onChange={(e) => setComplianceStatus(e.target.value as any)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <option value="COMPLIANT">Compliant</option>
              <option value="REVIEW_DUE">Review Due</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">Publish Policy</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(viewPolicy)} onClose={() => setViewPolicy(null)} title={viewPolicy?.title || 'Policy Details'}>
        {viewPolicy && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="font-mono font-bold text-blue-700">{viewPolicy.policyCode}</span>
              <span>Effective: {formatDisplayDate(viewPolicy.effectiveDate, dateFmt)}</span>
            </div>
            <p className="font-semibold text-slate-800">{viewPolicy.summary}</p>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 leading-relaxed whitespace-pre-line">
              {viewPolicy.details}
            </div>
            <div className="flex justify-end">
              <button onClick={() => setViewPolicy(null)} className="px-4 py-1.5 border border-slate-200 rounded-lg font-semibold">
                <span className="inline-flex items-center gap-1"><X className="w-3.5 h-3.5" /> Close</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

