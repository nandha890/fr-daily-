import React, { useState } from 'react';
import {
  Briefcase,
  Search,
  Users,
  MapPin,
  Clock,
  CheckCircle2,
  Send
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';

interface PositionItem {
  id: string;
  title: string;
  department: string;
  openings: number;
  status: 'Open' | 'Filled';
  location?: string;
  experience?: string;
}

const POSITIONS_STORAGE_KEY = 'frdaily_client_positions';
const HIRED_STORAGE_KEY = 'frdaily_client_hired';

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

export default function EmployeeHirePage() {
  const [positions] = useState<PositionItem[]>(() => {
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

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('All departments');

  // Referral Modal State
  const [isReferralOpen, setIsReferralOpen] = useState(false);
  const [selectedPos, setSelectedPos] = useState<PositionItem | null>(null);
  const [candidateName, setCandidateName] = useState('');
  const [candidatePhone, setCandidatePhone] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [referralNotes, setReferralNotes] = useState('');

  const departments = ['All departments', 'Warehouse Operations', 'Fleet Operations', 'Logistics & Supply Chain', 'Operations'];

  const filtered = positions.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = selectedDept === 'All departments' || p.department === selectedDept;
    return matchesSearch && matchesDept;
  });

  const totalOpenings = positions.reduce((acc, p) => acc + (p.status === 'Open' ? p.openings : 0), 0);

  const handleOpenReferral = (pos: PositionItem) => {
    setSelectedPos(pos);
    setIsReferralOpen(true);
  };

  const handleSubmitReferral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateName.trim() || !candidatePhone.trim()) {
      toast.error('Please enter candidate name and phone number.');
      return;
    }

    // Save referral into client hired/candidate records
    try {
      const existing = localStorage.getItem(HIRED_STORAGE_KEY);
      const list = existing ? JSON.parse(existing) : [];
      const newCandidate = {
        id: `CAN-${Date.now().toString().slice(-4)}`,
        name: candidateName.trim(),
        initials: candidateName.slice(0, 2).toUpperCase(),
        position: selectedPos?.title || 'Open Position',
        department: selectedPos?.department || 'Operations',
        joiningDate: 'Referred by Nandha (EMP-001)',
        manager: 'Nandha Mancha',
        phone: candidatePhone.trim(),
        email: candidateEmail.trim() || 'candidate@referral.internal',
        annualSalary: 'Negotiable (Referred)',
      };
      const updated = [newCandidate, ...list];
      localStorage.setItem(HIRED_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {}

    toast.success(`Referral submitted for ${candidateName}! HR & Operations Lead have been notified.`);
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
            <span>Recruitment &bull; Employee Referrals</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Hire &bull; Open Positions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View active job openings posted by management. Refer qualified friends or apply for internal job transfers.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs border border-blue-200">
            {totalOpenings} Active Openings Available
          </span>
        </div>
      </div>

      {/* 3 Metric Cards matching Client Admin */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Open Job Vacancies</p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">{totalOpenings}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Across {positions.length} active roles</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Referral Bonus Program</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">₹10,000</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Paid on 90-day hire completion</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Internal Career Mobility</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1 font-mono">100%</p>
            <p className="text-[11px] text-indigo-600 font-semibold mt-0.5">Employees can apply internally</p>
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

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Department:</span>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 hover:border-slate-300 transition-all flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                    {pos.department}
                  </span>
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    {pos.openings} {pos.openings === 1 ? 'Opening' : 'Openings'}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 leading-snug">{pos.title}</h3>

                <div className="flex flex-wrap gap-3 text-xs text-slate-500 pt-1">
                  <span className="flex items-center space-x-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{pos.location || 'Nandha Logistics HQ'}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{pos.experience || 'Full-Time'}</span>
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-medium">Eligible for ₹10k Bonus</span>
                <button
                  onClick={() => handleOpenReferral(pos)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Refer Candidate</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Refer Candidate Modal */}
      <Modal isOpen={isReferralOpen} onClose={() => setIsReferralOpen(false)} title="Refer Candidate for Role">
        {selectedPos && (
          <form onSubmit={handleSubmitReferral} className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-900">
              <p className="font-bold">{selectedPos.title}</p>
              <p className="text-[11px] text-blue-700">{selectedPos.department} &bull; {selectedPos.location}</p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Candidate Full Name *</label>
              <input
                type="text"
                required
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="e.g. Ramesh Reddy"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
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
        )}
      </Modal>
    </div>
  );
}
