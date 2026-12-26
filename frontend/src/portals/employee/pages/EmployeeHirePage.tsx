import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Search,
  Users,
  MapPin,
  Clock,
  CheckCircle2,
  Send,
  UserPlus
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { clientApi } from '../../../services/api';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

interface PositionItem {
  id: string;
  title: string;
  department: string;
  openings: number;
  status: 'Open' | 'Filled';
  location?: string;
  experience?: string;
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
const REFERRALS_STORAGE_KEY = 'frdaily_client_referrals';

const DEFAULT_POSITIONS: PositionItem[] = [
  {
    id: 'POS-1',
    title: 'Senior Dispatch Coordinator',
    department: 'Warehouse Operations',
    openings: 2,
    status: 'Open',
    location: 'Central Warehouse Hub',
    experience: '2-4 Years',
  },
  {
    id: 'POS-2',
    title: 'Interstate Transport Fleet Driver',
    department: 'Fleet Operations',
    openings: 4,
    status: 'Open',
    location: 'Fleet Depot & Yard',
    experience: '3+ Years Heavy Commercial',
  },
  {
    id: 'POS-3',
    title: 'Logistics Route & Inventory Associate',
    department: 'Logistics & Supply Chain',
    openings: 1,
    status: 'Open',
    location: 'Main Logistics HQ',
    experience: '1-3 Years',
  },
  {
    id: 'POS-4',
    title: 'Operations Shift Lead',
    department: 'Operations',
    openings: 1,
    status: 'Open',
    location: 'Hyderabad Regional Depot',
    experience: '4+ Years',
  },
];

function getSignedInUser() {
  try {
    const raw = localStorage.getItem('frdaily_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function EmployeeHirePage() {
  const dateFmt = useDateFormat();
  const currentUser = getSignedInUser();
  const myEmpId = (currentUser?.employeeId || 'EMP-001').trim();
  const myName = (currentUser?.fullName || 'Employee').trim();

  const [positions, setPositions] = useState<PositionItem[]>(() => {
    try {
      const saved = localStorage.getItem(POSITIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      localStorage.setItem(POSITIONS_STORAGE_KEY, JSON.stringify(DEFAULT_POSITIONS));
      return DEFAULT_POSITIONS;
    } catch {
      return DEFAULT_POSITIONS;
    }
  });

  const [referrals, setReferrals] = useState<ReferralRecord[]>(() => {
    try {
      const saved = localStorage.getItem(REFERRALS_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('All departments');

  // Referral Modal State
  const [isReferralOpen, setIsReferralOpen] = useState(false);
  const [selectedPos, setSelectedPos] = useState<PositionItem | null>(null);
  const [candidateName, setCandidateName] = useState('');
  const [candidatePhone, setCandidatePhone] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [referralNotes, setReferralNotes] = useState('');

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
          } catch {}
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const departments = useMemo(() => {
    const unique = Array.from(new Set(positions.map((p) => p.department).filter(Boolean)));
    return ['All departments', ...unique];
  }, [positions]);

  const filtered = positions.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = selectedDept === 'All departments' || p.department === selectedDept;
    return matchesSearch && matchesDept;
  });

  const openPositionsList = positions.filter((p) => p.status === 'Open');
  const totalOpenings = openPositionsList.reduce((acc, p) => acc + p.openings, 0);

  const myReferrals = useMemo(
    () =>
      referrals.filter(
        (r) => r.referredByEmployeeId.trim().toLowerCase() === myEmpId.toLowerCase()
      ),
    [referrals, myEmpId]
  );

  const handleOpenReferral = (pos: PositionItem | null) => {
    setSelectedPos(pos || openPositionsList[0] || positions[0] || null);
    setIsReferralOpen(true);
  };

  const handleSubmitReferral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateName.trim() || !candidatePhone.trim()) {
      toast.error('Please enter your friend or contact name and phone number.');
      return;
    }

    const pos = selectedPos || openPositionsList[0] || positions[0];
    const newRef: ReferralRecord = {
      id: `REF-${Date.now().toString().slice(-4)}`,
      positionId: pos?.id,
      positionTitle: pos?.title || 'General Opening',
      department: pos?.department || 'Operations',
      candidateName: candidateName.trim(),
      candidatePhone: candidatePhone.trim(),
      candidateEmail: candidateEmail.trim() || 'candidate@referral.internal',
      notes: referralNotes.trim() || 'Recommended by employee referral.',
      referredByEmployeeId: myEmpId,
      referredByName: myName,
      status: 'Submitted',
      createdAt: new Date().toISOString().split('T')[0],
    };

    const updated = [newRef, ...referrals];
    setReferrals(updated);
    try {
      localStorage.setItem(REFERRALS_STORAGE_KEY, JSON.stringify(updated));
    } catch {}

    toast.success(`Referral submitted for ${candidateName}! HR and Hiring Lead can now review it.`);
    setIsReferralOpen(false);
    setCandidateName('');
    setCandidatePhone('');
    setCandidateEmail('');
    setReferralNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Briefcase className="w-4 h-4 text-blue-600" />
            <span>Openings &bull; Friend Referrals</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Hire &bull; Open Positions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            See open jobs in the company and refer your friends or people you know.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          <span className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs border border-blue-200">
            {totalOpenings} Active Openings
          </span>
          <button
            type="button"
            onClick={() => handleOpenReferral(null)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Refer a Friend</span>
          </button>
        </div>
      </div>

      {/* 3 Metric Cards matching Client Admin */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Open Job Vacancies</p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">{totalOpenings}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Across {openPositionsList.length} open roles</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">My Referrals Sent</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{myReferrals.length}</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Friends &amp; contacts referred</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Referral Program</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1 font-mono">Open</p>
            <p className="text-[11px] text-indigo-600 font-semibold mt-0.5">Direct review by HR &amp; Managers</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search role by title or department..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Department:</span>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="w-full sm:w-auto max-w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Job Openings Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-800">Current Company Job Openings</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((pos) => (
            <div
              key={pos.id}
              className="bg-white p-5 rounded-xl border border-slate-200 hover:border-blue-300 shadow-xs transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {pos.department}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-2">{pos.title}</h3>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      pos.status === 'Open'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {pos.openings} {pos.openings === 1 ? 'Vacancy' : 'Vacancies'} &bull; {pos.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-3 font-medium">
                  {pos.location && (
                    <span className="flex items-center space-x-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{pos.location}</span>
                    </span>
                  )}
                  {pos.experience && (
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{pos.experience}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs gap-2">
                <span className="text-[11px] font-semibold text-slate-400 font-mono">{pos.id}</span>
                <button
                  type="button"
                  disabled={pos.status !== 'Open'}
                  onClick={() => handleOpenReferral(pos)}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-lg font-bold text-xs transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                  <span>Refer Friend</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* My Submitted Referrals */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-800">My Friend Referrals</h2>
            <p className="text-[11px] text-slate-500">People you referred for openings at the company.</p>
          </div>
          <span className="text-xs font-bold text-slate-500 font-mono">{myReferrals.length} Referred</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Friend / Candidate</th>
                <th className="px-4 py-3">Job Opening</th>
                <th className="px-4 py-3">Referred On</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myReferrals.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                    You have not referred anyone yet. Click &quot;Refer Friend&quot; on any opening above.
                  </td>
                </tr>
              ) : (
                myReferrals.map((ref) => (
                  <tr key={ref.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{ref.candidateName}</p>
                      <p className="text-[11px] text-slate-500">{ref.candidatePhone} &bull; {ref.candidateEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{ref.positionTitle}</p>
                      <p className="text-[11px] text-slate-500">{ref.department}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDisplayDate(ref.createdAt, dateFmt)}</td>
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
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Refer a Candidate */}
      <Modal
        isOpen={isReferralOpen}
        onClose={() => setIsReferralOpen(false)}
        title={selectedPos ? `Refer for: ${selectedPos.title}` : 'Refer a Friend'}
      >
        <form onSubmit={handleSubmitReferral} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Job Opening *</label>
            <select
              value={selectedPos?.id || ''}
              onChange={(e) => {
                const found = positions.find((p) => p.id === e.target.value) || null;
                setSelectedPos(found);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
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
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
              placeholder="e.g. Ramesh Reddy"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={candidatePhone}
                onChange={(e) => setCandidatePhone(e.target.value)}
                placeholder="+91 98765 00000"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={candidateEmail}
                onChange={(e) => setCandidateEmail(e.target.value)}
                placeholder="ramesh@gmail.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Why do you recommend them?</label>
            <textarea
              rows={2}
              value={referralNotes}
              onChange={(e) => setReferralNotes(e.target.value)}
              placeholder="Mention their prior experience, work habits, or skills..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsReferralOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-xs"
            >
              Submit Referral
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
