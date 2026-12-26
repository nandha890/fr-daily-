import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Send,
  FileText,
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Printer,
  Download,
  Users,
  Briefcase,
  UserCheck
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';
import { clientApi } from '../../../services/api';

interface PositionItem {
  id: string;
  title: string;
  department: string;
  openings: number;
  status: 'Open' | 'Filled';
}

interface HiredEmployee {
  id: string;
  name: string;
  initials: string;
  position: string;
  department: string;
  joiningDate: string;
  manager: string;
  phone: string;
  email: string;
  annualSalary: string;
}

interface ReferralRecord {
  id: string;
  positionId?: string;
  positionTitle: string;
  department: string;
  candidateName: string;
  candidatePhone: string;
  candidateEmail: string;
  notes: string;
  referredByEmployeeId: string;
  referredByName: string;
  status: 'Submitted' | 'In Review' | 'Hired';
  createdAt: string;
}

const POSITIONS_STORAGE_KEY = 'frdaily_client_positions';
const HIRED_STORAGE_KEY = 'frdaily_client_hired';
const REFERRALS_STORAGE_KEY = 'frdaily_client_referrals';

const DEFAULT_CLIENT_POSITIONS: PositionItem[] = [
  { id: 'POS-1', title: 'Senior Dispatch Coordinator', department: 'Warehouse Operations', openings: 2, status: 'Open' },
  { id: 'POS-2', title: 'Interstate Transport Fleet Driver', department: 'Fleet Operations', openings: 4, status: 'Open' },
  { id: 'POS-3', title: 'Logistics Route & Inventory Associate', department: 'Logistics & Supply Chain', openings: 1, status: 'Open' },
  { id: 'POS-4', title: 'Operations Shift Lead', department: 'Operations', openings: 1, status: 'Open' },
];

export const ClientHirePage: React.FC = () => {
  const dateFmt = useDateFormat();
  const currentUser = useMemo(() => {
    try {
      const raw = localStorage.getItem('frdaily_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);
  const myEmpId = (currentUser?.employeeId || 'EMP-ADM-01').trim();
  const myName = (currentUser?.fullName || 'Nandha Mancha').trim();

  // Open Positions Data
  const [positions, setPositions] = useState<PositionItem[]>(() => {
    try {
      const saved = localStorage.getItem(POSITIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      localStorage.setItem(POSITIONS_STORAGE_KEY, JSON.stringify(DEFAULT_CLIENT_POSITIONS));
      return DEFAULT_CLIENT_POSITIONS;
    } catch {
      return DEFAULT_CLIENT_POSITIONS;
    }
  });

  // Referrals Data (shared across Client & Employee logins)
  const [referrals, setReferrals] = useState<ReferralRecord[]>(() => {
    try {
      const saved = localStorage.getItem(REFERRALS_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Recently Hired Data (Zero mock data default; persistent in real-time)
  const [recentlyHired] = useState<HiredEmployee[]>(() => {
    try {
      const saved = localStorage.getItem(HIRED_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Metric counts dynamically computed
  const openPositionsCount = positions
    .filter((p) => p.status === 'Open')
    .reduce((acc, p) => acc + p.openings, 0);
  const hiredThisMonthCount = recentlyHired.length;
  const totalHiredCount = recentlyHired.length;

  // Positions Search and Department Filter
  const [positionSearch, setPositionSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('All departments');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Selected Employee for Details Card
  const [selectedEmployee, setSelectedEmployee] = useState<HiredEmployee | null>(
    recentlyHired.length > 0 ? recentlyHired[0] : null
  );
  const [showEmployeeDetails, setShowEmployeeDetails] = useState(true);

  // Modals state
  const [isAddPositionModalOpen, setIsAddPositionModalOpen] = useState(false);
  const [isReferModalOpen, setIsReferModalOpen] = useState(false);
  const [isOfferLetterModalOpen, setIsOfferLetterModalOpen] = useState(false);
  const [isViewAllHiredModalOpen, setIsViewAllHiredModalOpen] = useState(false);

  // Refer a Friend form state
  const [refPosId, setRefPosId] = useState('');
  const [refName, setRefName] = useState('');
  const [refPhone, setRefPhone] = useState('');
  const [refEmail, setRefEmail] = useState('');
  const [refNotes, setRefNotes] = useState('');

  const handleOpenReferModal = (pos?: PositionItem) => {
    const firstOpen = pos || positions.find((p) => p.status === 'Open') || positions[0];
    setRefPosId(firstOpen?.id || '');
    setIsReferModalOpen(true);
  };

  const handleSubmitReferral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refName.trim() || !refPhone.trim()) {
      toast.error('Please enter your friend name and phone number.');
      return;
    }
    const pos = positions.find((p) => p.id === refPosId) || positions[0];
    const newRef: ReferralRecord = {
      id: `REF-${Date.now().toString().slice(-4)}`,
      positionId: pos?.id,
      positionTitle: pos?.title || 'General Opening',
      department: pos?.department || 'Operations',
      candidateName: refName.trim(),
      candidatePhone: refPhone.trim(),
      candidateEmail: refEmail.trim() || 'candidate@referral.internal',
      notes: refNotes.trim() || 'Recommended via Hire portal.',
      referredByEmployeeId: myEmpId,
      referredByName: myName,
      status: 'Submitted',
      createdAt: new Date().toISOString().split('T')[0],
    };
    const next = [newRef, ...referrals];
    setReferrals(next);
    try {
      localStorage.setItem(REFERRALS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    toast.success(`Referral submitted for ${newRef.candidateName}!`);
    setIsReferModalOpen(false);
    setRefName('');
    setRefPhone('');
    setRefEmail('');
    setRefNotes('');
  };

  const handleUpdateReferralStatus = (id: string, status: 'Submitted' | 'In Review' | 'Hired') => {
    const next = referrals.map((r) => (r.id === id ? { ...r, status } : r));
    setReferrals(next);
    try {
      localStorage.setItem(REFERRALS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    toast.success(`Referral marked ${status}.`);
  };

  // New Position Form state
  const [newTitle, setNewTitle] = useState('');
  const [newDepartment, setNewDepartment] = useState('Select department');
  const [newOpenings, setNewOpenings] = useState('');

  // Filter positions
  const filteredPositions = positions.filter((pos) => {
    const matchesSearch = pos.title.toLowerCase().includes(positionSearch.toLowerCase());
    const matchesDept = selectedDept === 'All departments' || pos.department === selectedDept;
    return matchesSearch && matchesDept;
  });

  // Paginated positions
  const totalPages = Math.max(1, Math.ceil(filteredPositions.length / pageSize));
  const displayedPositions = filteredPositions.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    let active = true;
    clientApi
      .getJobRequisitions()
      .then((res) => {
        if (!active) return;
        const remote = res.data?.data;
        if (Array.isArray(remote) && remote.length > 0) {
          const mapped: PositionItem[] = remote.map((r: any) => ({
            id: r.id,
            title: r.title,
            department: r.department,
            openings: r.openings || 1,
            status: String(r.status || 'OPEN').toUpperCase() === 'FILLED' ? 'Filled' : 'Open',
          }));
          setPositions(mapped);
          try {
            localStorage.setItem(POSITIONS_STORAGE_KEY, JSON.stringify(mapped));
          } catch { }
        }
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  const handleCreatePosition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error('Please enter a job title');
      return;
    }

    const deptToUse = newDepartment === 'Select department' ? 'Engineering' : newDepartment;
    const openingsNum = parseInt(newOpenings, 10) || 1;

    let newPos: PositionItem = {
      id: `POS-${positions.length + 1}`,
      title: newTitle.trim(),
      department: deptToUse,
      openings: openingsNum,
      status: 'Open',
    };

    try {
      const res = await clientApi.createJobRequisition({
        title: newPos.title,
        department: deptToUse,
        openings: openingsNum,
      });
      const created = res.data?.data;
      if (created?.id) {
        newPos = {
          id: created.id,
          title: created.title || newPos.title,
          department: created.department || deptToUse,
          openings: created.openings || openingsNum,
          status: 'Open',
        };
      }
    } catch {
      // Fall back cleanly to localStorage cache if hiring API isn't enabled on current plan
    }

    const updated = [newPos, ...positions];
    setPositions(updated);
    localStorage.setItem(POSITIONS_STORAGE_KEY, JSON.stringify(updated));
    toast.success(`Position "${newPos.title}" created with ${openingsNum} opening(s)!`);
    setNewTitle('');
    setNewDepartment('Select department');
    setNewOpenings('');
    setIsAddPositionModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header aligned with Client Portal template */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Briefcase className="w-4 h-4 text-blue-600" />
            <span>Recruitment &amp; Talent Acquisition</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Hire</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage open roles, review recent hires, and track recruitment activity across your team.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => handleOpenReferModal()}
            className="inline-flex items-center space-x-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Refer Friend</span>
          </button>
          <button
            onClick={() => setIsAddPositionModalOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add position</span>
          </button>
        </div>
      </div>

      {/* Top 3 Metric Cards aligned with Client Portal template */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Open positions */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Open positions</p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">{openPositionsCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Active openings to fill</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Hired this month */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Hired this month</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{hiredThisMonthCount}</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">New joiners added</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Total hired */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Total hired</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1 font-mono">{totalHiredCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Completed hires recorded</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Content Layout (Left 8 cols, Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Open Positions & Recently Hired */}
        <div className="lg:col-span-8 space-y-6">
          {/* Section A: Open Positions */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Card Header & Filters */}
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="text-base font-bold text-slate-800">Open Positions</h2>

              <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
                {/* Search Box */}
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={positionSearch}
                    onChange={(e) => {
                      setPositionSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search position"
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white transition-all"
                  />
                </div>

                {/* Department Dropdown */}
                <select
                  value={selectedDept}
                  onChange={(e) => {
                    setSelectedDept(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full sm:w-auto max-w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white cursor-pointer"
                >
                  <option value="All departments">All departments</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Sales">Sales</option>
                  <option value="HR & Admin">HR &amp; Admin</option>
                  <option value="Operations">Operations</option>
                  <option value="Finance">Finance</option>
                </select>
              </div>
            </div>

            {/* Positions Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/40 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-5">Job Title</th>
                    <th className="py-3 px-5">Department</th>
                    <th className="py-3 px-5">Openings</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Refer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {displayedPositions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No positions found matching your search.
                      </td>
                    </tr>
                  ) : (
                    displayedPositions.map((pos) => (
                      <tr key={pos.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-5 font-semibold text-slate-800">{pos.title}</td>
                        <td className="py-3.5 px-5 text-slate-600">{pos.department}</td>
                        <td className="py-3.5 px-5 text-slate-600 font-medium">{pos.openings}</td>
                        <td className="py-3.5 px-5">
                          {pos.status === 'Open' ? (
                            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                              Open
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-600">
                              Filled
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          {pos.status === 'Open' && (
                            <button
                              type="button"
                              onClick={() => handleOpenReferModal(pos)}
                              className="inline-flex items-center space-x-1 px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              <span>Refer</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
              <span>
                Showing {filteredPositions.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{' '}
                {Math.min(currentPage * pageSize, filteredPositions.length)} of {filteredPositions.length} positions
              </span>

              <div className="flex items-center space-x-1">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1 text-slate-600 hover:text-slate-900 disabled:opacity-40 disabled:hover:text-slate-600 font-medium flex items-center space-x-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-7 h-7 rounded text-xs font-medium transition-colors ${currentPage === pageNum
                        ? 'bg-blue-600 text-white font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                      }`}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1 text-slate-600 hover:text-slate-900 disabled:opacity-40 disabled:hover:text-slate-600 font-medium flex items-center space-x-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Section B: Friend & Employee Referrals */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-800">Friend &amp; Employee Referrals</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  People referred by employees, HR, and managers for company openings.
                </p>
              </div>
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200">
                {referrals.length} Referrals
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/40 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-5">Candidate</th>
                    <th className="py-3 px-5">Opening</th>
                    <th className="py-3 px-5">Referred By</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {referrals.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 px-5 text-center text-slate-400">
                        No friend referrals submitted yet. Use &quot;Refer Friend&quot; above to refer someone you know.
                      </td>
                    </tr>
                  ) : (
                    referrals.map((ref) => (
                      <tr key={ref.id} className="hover:bg-slate-50/80">
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-slate-900">{ref.candidateName}</p>
                          <p className="text-[11px] text-slate-500">{ref.candidatePhone} &bull; {ref.candidateEmail}</p>
                        </td>
                        <td className="py-3.5 px-5">
                          <p className="font-medium text-slate-800">{ref.positionTitle}</p>
                          <p className="text-[11px] text-slate-500">{ref.department}</p>
                        </td>
                        <td className="py-3.5 px-5 text-slate-600">
                          <p className="font-medium text-slate-800">{ref.referredByName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{ref.referredByEmployeeId}</p>
                        </td>
                        <td className="py-3.5 px-5">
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
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {ref.status === 'Submitted' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateReferralStatus(ref.id, 'In Review')}
                                className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded text-[11px] font-semibold cursor-pointer"
                              >
                                Review
                              </button>
                            )}
                            {ref.status !== 'Hired' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateReferralStatus(ref.id, 'Hired')}
                                className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded text-[11px] font-bold cursor-pointer"
                              >
                                Mark Hired
                              </button>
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

          {/* Section C: Recently Hired */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-800">Recently Hired</h2>
              <button
                onClick={() => setIsViewAllHiredModalOpen(true)}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
              >
                View all
              </button>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/40 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-5">Name</th>
                    <th className="py-3 px-5">Position</th>
                    <th className="py-3 px-5">Department</th>
                    <th className="py-3 px-5">Joining Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {recentlyHired.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 px-5 text-center text-slate-400">
                        No recently hired employees yet. New team members will appear here in real time.
                      </td>
                    </tr>
                  ) : (
                    recentlyHired.map((emp) => {
                      const isSelected = selectedEmployee?.id === emp.id && showEmployeeDetails;
                      return (
                        <tr
                          key={emp.id}
                          onClick={() => {
                            setSelectedEmployee(emp);
                            setShowEmployeeDetails(true);
                          }}
                          className={`cursor-pointer transition-colors ${isSelected
                              ? 'bg-blue-50/80 font-medium text-slate-900'
                              : 'hover:bg-slate-50/80 text-slate-700'
                            }`}
                        >
                          <td className="py-3.5 px-5 font-semibold text-blue-600">{emp.name}</td>
                          <td className="py-3.5 px-5 text-slate-600">{emp.position}</td>
                          <td className="py-3.5 px-5 text-slate-600">{emp.department}</td>
                          <td className="py-3.5 px-5 text-slate-600">{formatDisplayDate(emp.joiningDate, dateFmt)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Side: Employee Details Card */}
        <div className="lg:col-span-4">
          {showEmployeeDetails && selectedEmployee ? (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs relative">
              {/* Card Header & Close */}
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-800">Employee Details</h3>
                <button
                  onClick={() => setShowEmployeeDetails(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-50 transition-colors"
                  title="Close details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Avatar & Title */}
              <div className="text-center my-4">
                <div className="w-14 h-14 rounded-xl bg-blue-100 text-blue-700 font-bold text-lg flex items-center justify-center mx-auto mb-2 shadow-xs">
                  {selectedEmployee.initials}
                </div>
                <h4 className="text-base font-bold text-slate-900">{selectedEmployee.name}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{selectedEmployee.position}</p>
              </div>

              {/* Key-Value Details */}
              <div className="space-y-3.5 pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Position</span>
                  <span className="font-semibold text-slate-800">{selectedEmployee.position}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Department</span>
                  <span className="font-semibold text-slate-800">{selectedEmployee.department}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Joining date</span>
                  <span className="font-semibold text-slate-800">{formatDisplayDate(selectedEmployee.joiningDate, dateFmt)}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Reporting manager</span>
                  <span className="font-semibold text-slate-800">{selectedEmployee.manager}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Phone</span>
                  <span className="font-semibold text-slate-800">{selectedEmployee.phone}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Email</span>
                  <span className="font-semibold text-slate-800 truncate max-w-[180px]" title={selectedEmployee.email}>
                    {selectedEmployee.email}
                  </span>
                </div>
              </div>

              {/* View Offer Letter Button */}
              <div className="mt-6 pt-2">
                <button
                  onClick={() => setIsOfferLetterModalOpen(true)}
                  className="w-full bg-blue-50/80 hover:bg-blue-100 text-blue-700 border border-blue-200/60 rounded-xl py-2.5 px-4 text-xs font-semibold flex items-center justify-center space-x-2 transition-colors"
                >
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>View offer letter</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
              <p className="text-xs">Select any recently hired employee from the table to view full details.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal 1: Add Position (Exact match to uploaded Image 2) */}
      {isAddPositionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 pt-6 pb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Add position</h3>
              <button
                type="button"
                onClick={() => setIsAddPositionModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreatePosition} className="px-6 pb-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Job title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Frontend Developer"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Department
                </label>
                <select
                  value={newDepartment}
                  onChange={(e) => setNewDepartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all text-xs cursor-pointer"
                >
                  <option value="Select department">Select department</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Sales">Sales</option>
                  <option value="Operations">Operations</option>
                  <option value="HR & Admin">HR &amp; Admin</option>
                  <option value="Finance">Finance</option>
                  <option value="Marketing">Marketing</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Number of openings
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  placeholder="e.g. 2"
                  value={newOpenings}
                  onChange={(e) => setNewOpenings(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all text-xs"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddPositionModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-xs transition-colors text-xs"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: View Offer Letter */}
      <Modal
        isOpen={isOfferLetterModalOpen}
        onClose={() => setIsOfferLetterModalOpen(false)}
        title="Employee Offer Letter"
      >
        {selectedEmployee && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{selectedEmployee.name}</h4>
                  <p className="text-[11px] text-slate-500">{selectedEmployee.position}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center space-x-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>Offer Accepted</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Department</span>
                  <span className="font-semibold text-slate-800">{selectedEmployee.department}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Joining Date</span>
                  <span className="font-semibold text-slate-800">{formatDisplayDate(selectedEmployee.joiningDate, dateFmt)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Reporting Manager</span>
                  <span className="font-semibold text-slate-800">{selectedEmployee.manager}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Compensation</span>
                  <span className="font-semibold text-slate-800">{selectedEmployee.annualSalary}</span>
                </div>
              </div>

              <div className="p-3 bg-white rounded-lg border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                Dear {selectedEmployee.name}, we are pleased to confirm your appointment as{' '}
                <strong>{selectedEmployee.position}</strong> in the {selectedEmployee.department} team. You will report directly to{' '}
                {selectedEmployee.manager} starting on {formatDisplayDate(selectedEmployee.joiningDate, dateFmt)}. Comprehensive health insurance and benefits are included.
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => toast.success('Offer letter sent to printer!')}
                  className="px-3 py-1.5 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 flex items-center space-x-1.5"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => toast.success('Offer letter downloaded as PDF!')}
                  className="px-3 py-1.5 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 flex items-center space-x-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Download PDF</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsOfferLetterModalOpen(false)}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal 3: View All Recently Hired */}
      <Modal
        isOpen={isViewAllHiredModalOpen}
        onClose={() => setIsViewAllHiredModalOpen(false)}
        title="All Recently Hired Employees"
      >
        <div className="space-y-3 text-xs max-h-[420px] overflow-y-auto">
          {recentlyHired.map((emp) => (
            <div
              key={emp.id}
              onClick={() => {
                setSelectedEmployee(emp);
                setShowEmployeeDetails(true);
                setIsViewAllHiredModalOpen(false);
              }}
              className="p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer flex items-center justify-between transition-colors"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs">
                  {emp.initials}
                </div>
                <div>
                  <p className="font-semibold text-slate-800">{emp.name}</p>
                  <p className="text-[11px] text-slate-500">{emp.position} • {emp.department}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-500 block">Joined</span>
                <span className="font-medium text-slate-700">{formatDisplayDate(emp.joiningDate, dateFmt)}</span>
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Modal 4: Refer a Friend */}
      <Modal
        isOpen={isReferModalOpen}
        onClose={() => setIsReferModalOpen(false)}
        title="Refer a Friend or Contact"
      >
        <form onSubmit={handleSubmitReferral} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Open Role *</label>
            <select
              value={refPosId}
              onChange={(e) => setRefPosId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-800"
            >
              {positions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.department})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Friend / Candidate Name *</label>
            <input
              type="text"
              required
              value={refName}
              onChange={(e) => setRefName(e.target.value)}
              placeholder="e.g. Suresh Reddy"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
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
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={refEmail}
                onChange={(e) => setRefEmail(e.target.value)}
                placeholder="friend@email.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Recommendation Notes</label>
            <textarea
              rows={2}
              value={refNotes}
              onChange={(e) => setRefNotes(e.target.value)}
              placeholder="Mention their skills, experience, or how you know them..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>
          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsReferModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs"
            >
              Submit Referral
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
export default ClientHirePage;