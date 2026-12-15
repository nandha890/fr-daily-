import React, { useState } from 'react';
import {
  UserMinus,
  CheckCircle2,
  Clock,
  Award,
  Send
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';

const ALUMNI_STORAGE_KEY = 'frdaily_client_alumni';

export default function EmployeeExitPage() {
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [reason, setReason] = useState('Career Progression / Relocation');
  const [intendedLastDay, setIntendedLastDay] = useState('2026-12-31');
  const [handoverNotes, setHandoverNotes] = useState('Handing over warehouse checklist and dispatch route spreadsheets to Rahul Sharma.');

  const clearances = [
    { title: 'Operational Project & Shift Handover', status: 'Completed', notes: 'Completed with Operations Lead Nandha Mancha' },
    { title: 'Company Scanner Tablet & Asset Return', status: 'In Progress', notes: 'Scheduled for inspection on last working day' },
    { title: 'Finance & Expense Claims No-Dues', status: 'Completed', notes: 'All travel bills settled' },
    { title: 'HR Clearance & Experience Letter', status: 'Eligible', notes: 'Digital verifiable experience certificate generated on exit' },
  ];

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const userJson = localStorage.getItem('frdaily_user');
      const currentUser = userJson ? JSON.parse(userJson) : null;
      const saved = localStorage.getItem(ALUMNI_STORAGE_KEY);
      const list = saved ? JSON.parse(saved) : [];
      const newExit = {
        id: `EXT-${Date.now().toString().slice(-4)}`,
        name: currentUser?.fullName || 'Nandha',
        role: currentUser?.designation || 'Operations Specialist',
        department: currentUser?.department || 'Logistics & Supply Chain',
        resignationDate: new Date().toISOString().split('T')[0],
        lastWorkingDay: intendedLastDay,
        reason: reason || handoverNotes,
        assetReturned: false,
        duesCleared: false,
        handoverDone: false,
        relievingLetterIssued: false,
        status: 'Serving Notice',
        notes: handoverNotes,
      };
      const updated = [newExit, ...list];
      localStorage.setItem(ALUMNI_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {}

    toast.success('Your formal offboarding notice and handover notes have been logged for HR review.');
    setIsRequestModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <UserMinus className="w-4 h-4 text-blue-600" />
            <span>Offboarding &bull; Handover &bull; Alumni</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Exit &amp; Alumni Network</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent handover checklist, clearance certification, and lifetime alumni network benefits.
          </p>
        </div>

        <button
          onClick={() => setIsRequestModalOpen(true)}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Request Exit Clearance</span>
        </button>
      </div>

      {/* 3 Summary Cards matching Client Admin */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Employment Status</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">Active</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Good standing at Nandha Logistics</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Notice Period</p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">30 Days</p>
            <p className="text-[11px] text-blue-600 font-semibold mt-0.5">Standard employment policy</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Alumni Privileges</p>
            <p className="text-2xl font-bold text-purple-600 mt-1 font-mono">Guaranteed</p>
            <p className="text-[11px] text-purple-600 font-semibold mt-0.5">Re-hire &amp; experience verification</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Handover & Clearance Progress Checklist */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Official Clearance &amp; Handover Workflow</h2>
            <p className="text-xs text-slate-500">Track clearance approvals from operations, IT, and finance departments.</p>
          </div>
          <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
            Self-Service Verified
          </span>
        </div>

        <div className="space-y-3">
          {clearances.map((c, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-900">{c.title}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">{c.notes}</p>
              </div>
              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                  c.status === 'Completed'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : c.status === 'In Progress'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}
              >
                {c.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Modal: Request Exit Clearance */}
      <Modal isOpen={isRequestModalOpen} onClose={() => setIsRequestModalOpen(false)} title="Request Formal Clearance">
        <form onSubmit={handleSubmitRequest} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Reason for Offboarding</label>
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
            <label className="block font-bold text-slate-700 mb-1">Intended Last Working Day</label>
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
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
            >
              Submit Notice
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
