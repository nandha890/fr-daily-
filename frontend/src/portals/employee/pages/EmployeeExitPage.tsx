import React, { useEffect, useMemo, useState } from 'react';
import {
  UserMinus,
  CheckCircle2,
  Clock,
  Award,
  Send,
  Key,
  Laptop,
  CheckSquare,
  FileCheck
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { useDateFormat, formatDisplayDate } from '../../../utils/dateFormat';

const ALUMNI_STORAGE_KEY = 'frdaily_client_alumni';

interface ClientExitRecord {
  id: string;
  employeeId?: string;
  email?: string;
  name: string;
  role: string;
  department: string;
  resignationDate: string;
  lastWorkingDay: string;
  reason: string;
  notes?: string;
  assetReturned: boolean;
  duesCleared: boolean;
  handoverDone: boolean;
  relievingLetterIssued: boolean;
  status: string;
}

function getSignedInClientEmployee() {
  try {
    const raw = localStorage.getItem('frdaily_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readAllExitRecords(): ClientExitRecord[] {
  try {
    const saved = localStorage.getItem(ALUMNI_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function EmployeeExitPage() {
  const dateFmt = useDateFormat();
  const currentUser = getSignedInClientEmployee();
  const myEmpId = (currentUser?.employeeId || '').trim();
  const myEmail = (currentUser?.email || '').trim().toLowerCase();
  const myName = (currentUser?.fullName || 'Nandha').trim();

  const [allRecords, setAllRecords] = useState<ClientExitRecord[]>(() => readAllExitRecords());
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [reason, setReason] = useState('Career Progression / Relocation');
  const [intendedLastDay, setIntendedLastDay] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [handoverNotes, setHandoverNotes] = useState('');

  useEffect(() => {
    const refresh = () => setAllRecords(readAllExitRecords());
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  const myExitRecords = useMemo(() => {
    const idLower = myEmpId.toLowerCase();
    const nameLower = myName.toLowerCase();
    return allRecords.filter((rec) => {
      if (idLower && rec.employeeId && rec.employeeId.trim().toLowerCase() === idLower) {
        return true;
      }
      if (myEmail && rec.email && rec.email.trim().toLowerCase() === myEmail) {
        return true;
      }
      if (!rec.employeeId && !rec.email && nameLower && rec.name && rec.name.trim().toLowerCase() === nameLower) {
        return true;
      }
      return false;
    });
  }, [allRecords, myEmpId, myEmail, myName]);

  const latestRecord = myExitRecords[0] || null;
  const completedStepsCount = latestRecord
    ? [
        latestRecord.assetReturned,
        latestRecord.handoverDone,
        latestRecord.duesCleared,
        latestRecord.relievingLetterIssued,
      ].filter(Boolean).length
    : 0;

  const clearances = [
    {
      title: 'Company ID Badge, Keys & Asset Return',
      notes: 'Return access badge, keys, tablet, or company devices to Operations/IT',
      done: latestRecord?.assetReturned ?? false,
      icon: Key,
    },
    {
      title: 'Daily Work & File Handover',
      notes: latestRecord?.notes || 'Complete task handover with your reporting manager and team',
      done: latestRecord?.handoverDone ?? false,
      icon: Laptop,
    },
    {
      title: 'Final Salary & Dues Settlement',
      notes: 'Payroll, reimbursement claims, and leave encashment verification',
      done: latestRecord?.duesCleared ?? false,
      icon: CheckSquare,
    },
    {
      title: 'Relieving & Experience Certificate',
      notes: 'Official exit letter issued once the steps above are cleared by HR',
      done: latestRecord?.relievingLetterIssued ?? false,
      icon: FileCheck,
    },
  ];

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (latestRecord && latestRecord.status === 'Serving Notice') {
      toast.info('You already have an active exit clearance request in progress.');
      setIsRequestModalOpen(false);
      return;
    }

    const newExit: ClientExitRecord = {
      id: `EXT-${Date.now().toString().slice(-4)}`,
      employeeId: myEmpId || undefined,
      email: myEmail || undefined,
      name: myName,
      role: currentUser?.designation || 'Employee',
      department: currentUser?.department || 'Operations',
      resignationDate: new Date().toISOString().split('T')[0],
      lastWorkingDay: intendedLastDay,
      reason: reason || 'Resignation',
      notes: handoverNotes.trim() || 'Pending handover briefing with reporting manager.',
      assetReturned: false,
      duesCleared: false,
      handoverDone: false,
      relievingLetterIssued: false,
      status: 'Serving Notice',
    };

    const updated = [newExit, ...readAllExitRecords()];
    localStorage.setItem(ALUMNI_STORAGE_KEY, JSON.stringify(updated));
    setAllRecords(updated);
    toast.success('Your self-exit request has been submitted for HR and Manager review.');
    setIsRequestModalOpen(false);
    setHandoverNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <UserMinus className="w-4 h-4 text-blue-600" />
            <span>My Self-Exit &bull; Handover &bull; Alumni</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Exit &amp; Alumni</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Submit your resignation notice, track your 4-step clearance progress, and view alumni status.
          </p>
        </div>

        <button
          onClick={() => setIsRequestModalOpen(true)}
          disabled={latestRecord?.status === 'Serving Notice'}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{latestRecord?.status === 'Serving Notice' ? 'Exit Request Active' : 'Request My Exit'}</span>
        </button>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">My Employment Status</p>
            <p
              className={`text-2xl font-bold mt-1 font-mono ${
                latestRecord?.status === 'Serving Notice'
                  ? 'text-amber-600'
                  : latestRecord?.status === 'Completed'
                  ? 'text-blue-600'
                  : 'text-emerald-600'
              }`}
            >
              {latestRecord ? latestRecord.status : 'Active'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {myName} {myEmpId ? `(${myEmpId})` : ''}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {latestRecord ? 'Target Last Day' : 'Standard Notice Period'}
            </p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">
              {latestRecord ? formatDisplayDate(latestRecord.lastWorkingDay, dateFmt) : '30 Days'}
            </p>
            <p className="text-[11px] text-blue-600 font-semibold mt-0.5">
              {latestRecord ? `Applied: ${formatDisplayDate(latestRecord.resignationDate, dateFmt)}` : 'Standard employment policy'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Clearance Progress</p>
            <p className="text-2xl font-bold text-purple-600 mt-1 font-mono">
              {latestRecord ? `${completedStepsCount} / 4` : '0 Requests'}
            </p>
            <p className="text-[11px] text-purple-600 font-semibold mt-0.5">
              {latestRecord ? 'Tracked with HR & Manager' : 'Alumni verification ready'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Live Handover & Clearance Checklist */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {latestRecord ? `My Clearance Checklist (${latestRecord.id})` : 'Self-Service Exit & Clearance Workflow'}
            </h2>
            <p className="text-xs text-slate-500">
              {latestRecord
                ? `Reason: ${latestRecord.reason} • Live clearance status updated by HR & Management`
                : 'You currently have no active exit request. Use "Request My Exit" above if you plan to resign.'}
            </p>
          </div>
          <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
            {latestRecord ? `${completedStepsCount}/4 Cleared` : 'Self-Only View'}
          </span>
        </div>

        <div className="space-y-3">
          {clearances.map((c, idx) => {
            const StepIcon = c.icon;
            return (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-start space-x-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-600 flex items-center justify-center shrink-0">
                    <StepIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-slate-900">{c.title}</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5 break-words">{c.notes}</p>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                    !latestRecord
                      ? 'bg-slate-100 text-slate-500 border-slate-200'
                      : c.done
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {!latestRecord ? 'Not Started' : c.done ? '✓ Cleared' : 'Pending Review'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal: Request Exit Clearance */}
      <Modal isOpen={isRequestModalOpen} onClose={() => setIsRequestModalOpen(false)} title="Request My Exit Clearance">
        <form onSubmit={handleSubmitRequest} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Employee</label>
            <input
              type="text"
              disabled
              value={`${myName}${myEmpId ? ` (${myEmpId})` : ''}`}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-600 font-semibold"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Reason for Leaving</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
            >
              <option value="Career Progression / Relocation">Career Progression / Higher Studies</option>
              <option value="Personal / Family Reasons">Personal / Family Reasons</option>
              <option value="Health / Medical Rest">Health / Medical Rest</option>
              <option value="Other Opportunity">Other Opportunity</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Intended Last Working Day *</label>
            <input
              type="date"
              required
              value={intendedLastDay}
              onChange={(e) => setIntendedLastDay(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Handover &amp; Project Summary Notes</label>
            <textarea
              rows={3}
              required
              value={handoverNotes}
              onChange={(e) => setHandoverNotes(e.target.value)}
              placeholder="State which colleague will take over your active daily duties..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsRequestModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-sm"
            >
              Submit Exit Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
