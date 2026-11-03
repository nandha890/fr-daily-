import React, { useState, useEffect } from 'react';
import {
  Plus,
  UserCheck
} from 'lucide-react';
import { clientApi } from '../../../services/api';
import { FindingRootsLogo } from '../../../components/common/FindingRootsLogo';
import { Modal } from '../../../components/common/Modal';

interface LeaveItem {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveType: 'CASUAL' | 'SICK' | 'EARNED' | 'UNPAID';
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  status: 'PENDING_RM1' | 'PENDING_RM2' | 'APPROVED' | 'REJECTED';
  reviewedByRm1?: string;
  reviewedByRm2?: string;
  rejectionReason?: string;
  createdAt: string;
}

interface LeaveBalance {
  casualAvailable: number;
  casualUsed: number;
  sickAvailable: number;
  sickUsed: number;
  earnedAvailable: number;
  earnedUsed: number;
}

export default function LeaveManagementPage() {
  const [activeTab, setActiveTab] = useState<'my' | 'approvals'>('my');
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);

  // Balances
  const [balance, setBalance] = useState<LeaveBalance>({
    casualAvailable: 10,
    casualUsed: 2,
    sickAvailable: 9,
    sickUsed: 1,
    earnedAvailable: 15,
    earnedUsed: 0
  });

  // Leave records list
  const [leaves, setLeaves] = useState<LeaveItem[]>([
    {
      id: 'LV-201',
      employeeId: 'EMP-003',
      employeeName: 'Alex Rivera',
      leaveType: 'CASUAL',
      startDate: '2026-11-10',
      endDate: '2026-11-11',
      daysCount: 2,
      reason: 'Family visit to hometown',
      status: 'PENDING_RM1',
      createdAt: '2026-11-03'
    },
    {
      id: 'LV-202',
      employeeId: 'EMP-004',
      employeeName: 'David Kim',
      leaveType: 'SICK',
      startDate: '2026-11-05',
      endDate: '2026-11-05',
      daysCount: 1,
      reason: 'Fever and viral checkup',
      status: 'PENDING_RM2',
      reviewedByRm1: 'Marcus Manager',
      createdAt: '2026-11-02'
    },
    {
      id: 'LV-203',
      employeeId: 'EMP-002',
      employeeName: 'Sarah Connor',
      leaveType: 'EARNED',
      startDate: '2026-10-20',
      endDate: '2026-10-24',
      daysCount: 5,
      reason: 'Annual vacation break',
      status: 'APPROVED',
      reviewedByRm1: 'Marcus Manager',
      reviewedByRm2: 'Sarah HR',
      createdAt: '2026-10-10'
    }
  ]);

  // Form state
  const [leaveType, setLeaveType] = useState<'CASUAL' | 'SICK' | 'EARNED' | 'UNPAID'>('CASUAL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [daysCount, setDaysCount] = useState(1);
  const [reason, setReason] = useState('');

  useEffect(() => {
    clientApi.getMyLeaveBalance()
      .then((res) => {
        if (res.data.data) {
          setBalance(res.data.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate || !reason) {
      alert('Please fill out all required fields.');
      return;
    }

    try {
      await clientApi.applyLeave({
        leaveType,
        startDate,
        endDate,
        daysCount,
        reason
      });
    } catch {
      // Demo fallback
    }

    const newLeave: LeaveItem = {
      id: `LV-${Date.now().toString().slice(-4)}`,
      employeeId: 'EMP-ME',
      employeeName: 'Current User',
      leaveType,
      startDate,
      endDate,
      daysCount,
      reason,
      status: 'PENDING_RM1',
      createdAt: new Date().toISOString().split('T')[0]
    };

    setLeaves([newLeave, ...leaves]);
    setIsApplyModalOpen(false);
    setReason('');
    setStartDate('');
    setEndDate('');
    alert('Leave request submitted to your reporting manager!');
  };

  const handleReview = async (id: string, action: 'APPROVE' | 'REJECT') => {
    try {
      await clientApi.reviewLeave(id, action, action === 'APPROVE' ? 'Approved by manager' : 'Rejected');
    } catch {
      // Demo fallback
    }

    setLeaves(leaves.map((l) => {
      if (l.id === id) {
        if (action === 'REJECT') {
          return { ...l, status: 'REJECTED', rejectionReason: 'Declined by reviewer' };
        }
        if (l.status === 'PENDING_RM1') {
          return { ...l, status: 'PENDING_RM2', reviewedByRm1: 'Reviewing Manager 1' };
        }
        return { ...l, status: 'APPROVED', reviewedByRm2: 'HR / Final Manager' };
      }
      return l;
    }));

    alert(`Leave request ${id} ${action === 'APPROVE' ? 'approved' : 'rejected'} successfully.`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <FindingRootsLogo size="sm" />
            <span className="text-slate-300">|</span>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Time Off</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Leave Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Apply for days off, check your remaining holiday balance, and review team requests.
          </p>
        </div>

        <button
          onClick={() => setIsApplyModalOpen(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Apply for Leave</span>
        </button>
      </div>

      {/* 3 LEAVE QUOTA BALANCE CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Casual Leave */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">Casual Leave (CL)</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 font-mono">
              {balance.casualAvailable} <span className="text-xs font-normal text-slate-400">days left</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">{balance.casualUsed} days taken this year</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
            CL
          </div>
        </div>

        {/* Sick Leave */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">Sick Leave (SL)</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 font-mono">
              {balance.sickAvailable} <span className="text-xs font-normal text-slate-400">days left</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">{balance.sickUsed} days taken this year</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-xs">
            SL
          </div>
        </div>

        {/* Earned Leave */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">Earned / Paid Leave (EL)</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 font-mono">
              {balance.earnedAvailable} <span className="text-xs font-normal text-slate-400">days left</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">{balance.earnedUsed} days taken this year</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
            EL
          </div>
        </div>
      </div>

      {/* LEAVE APPLICATIONS & APPROVALS WORKSPACE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Navigation Tabs */}
        <div className="p-4 border-b border-slate-200 flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('my')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'my'
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            My Leave Requests
          </button>
          <button
            onClick={() => setActiveTab('approvals')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'approvals'
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 inline mr-1" />
            Manager Approval Queue
          </button>
        </div>

        {/* Requests Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Leave Type</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Days</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Approval Stage</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaves
                .filter(l => activeTab === 'my' || l.status.startsWith('PENDING'))
                .map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{req.employeeName}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{req.id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 text-slate-700">
                        {req.leaveType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {req.startDate} to {req.endDate}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {req.daysCount} {req.daysCount === 1 ? 'day' : 'days'}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                      {req.reason}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                        req.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : req.status === 'REJECTED'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {req.status === 'PENDING_RM1'
                          ? 'Waiting for Manager 1'
                          : req.status === 'PENDING_RM2'
                          ? 'Waiting for Manager 2 / HR'
                          : req.status === 'APPROVED'
                          ? 'Approved'
                          : 'Rejected'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {req.status.startsWith('PENDING') ? (
                        <div className="flex items-center justify-end space-x-1.5">
                          <button
                            onClick={() => handleReview(req.id, 'APPROVE')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-[11px] shadow-xs"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReview(req.id, 'REJECT')}
                            className="px-2.5 py-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 font-semibold rounded text-[11px]"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">Done</span>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* APPLY LEAVE MODAL */}
      <Modal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        title="Apply for Leave"
      >
        <form onSubmit={handleApplyLeave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Leave Type</label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as any)}
              className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white text-slate-800"
            >
              <option value="CASUAL">Casual Leave ({balance.casualAvailable} days left)</option>
              <option value="SICK">Sick Leave ({balance.sickAvailable} days left)</option>
              <option value="EARNED">Earned / Paid Leave ({balance.earnedAvailable} days left)</option>
              <option value="UNPAID">Unpaid Leave</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Number of Days</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="30"
              required
              value={daysCount}
              onChange={(e) => setDaysCount(parseFloat(e.target.value) || 1)}
              className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Reason for Leave</label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Short explanation for your leave..."
              className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsApplyModalOpen(false)}
              className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-lg text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-xs"
            >
              Submit Application
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
