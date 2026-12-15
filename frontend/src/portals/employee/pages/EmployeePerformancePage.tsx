import React, { useState } from 'react';
import {
  TrendingUp,
  CheckCircle2,
  Star,
  Calendar,
  Plus
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';

const REVIEWS_STORAGE_KEY = 'frdaily_client_performance_reviews';

export default function EmployeePerformancePage() {
  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson ? JSON.parse(userJson) : null;
  const employeeName = user?.fullName || 'Nandha';
  const employeeId = user?.employeeId || 'EMP-001';

  const [reviews, setReviews] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const myReviews = parsed.filter(
            (r: any) =>
              r.employeeId === employeeId ||
              (r.name && r.name.toLowerCase().includes(employeeName.toLowerCase()))
          );
          if (myReviews.length > 0) return myReviews;
        }
      }
      return [
        {
          id: 'REV-101',
          name: employeeName,
          employeeId: employeeId,
          role: 'Operations Specialist',
          dept: 'Logistics & Supply Chain',
          cycle: 'Q4 2026 Appraisal',
          score: '4.8 / 5.0',
          status: 'Completed',
          feedback: 'Exceptional inventory accuracy and route coordination during peak festival dispatch.',
        },
      ];
    } catch {
      return [];
    }
  });

  const [isSelfAppraisalOpen, setIsSelfAppraisalOpen] = useState(false);
  const [selfScore, setSelfScore] = useState('4.8');
  const [achievements, setAchievements] = useState('Completed 100% of warehouse physical count audits with zero variance.');
  const [goalsForNextQuarter, setGoalsForNextQuarter] = useState('Optimize fleet loading turnaround by 15 minutes.');

  const goals = [
    {
      title: 'Dispatch On-Time Delivery Rate',
      target: '98%',
      current: '97.4%',
      progress: 97,
      status: 'On Track',
      color: 'bg-emerald-500',
    },
    {
      title: 'Inventory Count Reconciliation Accuracy',
      target: '99%',
      current: '99.2%',
      progress: 100,
      status: 'Exceeded',
      color: 'bg-blue-500',
    },
    {
      title: 'Warehouse Safety & Equipment Compliance',
      target: '100%',
      current: '100%',
      progress: 100,
      status: 'Completed',
      color: 'bg-purple-500',
    },
    {
      title: 'Monthly Training Modules Completion',
      target: '4 Courses',
      current: '3 Courses',
      progress: 75,
      status: 'In Progress',
      color: 'bg-amber-500',
    },
  ];

  const handleSubmitSelfAppraisal = (e: React.FormEvent) => {
    e.preventDefault();
    const newRev = {
      id: `REV-${Date.now().toString().slice(-4)}`,
      name: employeeName,
      role: 'Operations Specialist',
      dept: 'Logistics & Supply Chain',
      cycle: 'Q4 2026 Self-Appraisal',
      score: `${parseFloat(selfScore).toFixed(1)} / 5.0`,
      status: 'Pending Review',
      feedback: `Self-Appraisal: ${achievements} | Next Goals: ${goalsForNextQuarter}`,
    };
    const updated = [newRev, ...reviews];
    setReviews(updated);
    try {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {}

    toast.success('Your self-assessment has been submitted to Operations Lead Nandha Mancha!');
    setIsSelfAppraisalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            <span>Appraisal &bull; Objective Key Results</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Performance &amp; Appraisal &bull; My Scorecard</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time appraisal metrics synced with Client Admin. Track quarterly ratings, achievements, and manager feedback.
          </p>
        </div>

        <button
          onClick={() => setIsSelfAppraisalOpen(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Submit Self-Appraisal</span>
        </button>
      </div>

      {/* 3 Summary Cards matching Client Admin */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Current Rating</p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">4.8 / 5.0</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Grade A (Operations Excellence)</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Milestone Completion</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">94%</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">3 of 4 Goals Achieved</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Attendance Score</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1 font-mono">96%</p>
            <p className="text-[11px] text-indigo-600 font-semibold mt-0.5">On-Time Shift Log Rate</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Real-Time Appraisal Records Synced with Admin */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            Official Appraisal Cycles &bull; Nandha Logistics
          </h2>
          <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
            Admin Connected
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {reviews.map((r, idx) => (
            <div key={idx} className="p-4 hover:bg-slate-50/60 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-900">{r.cycle}</span>
                  <span className="text-slate-400">&bull;</span>
                  <span className="font-semibold text-blue-600">{r.role}</span>
                </div>
                <p className="text-slate-600 mt-1 max-w-xl">&quot;{r.feedback || 'Appraisal evaluation on track'}&quot;</p>
              </div>

              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <span className="font-mono text-sm font-black text-slate-900">{r.score}</span>
                  <span className="text-[10px] text-slate-400 block">Rating</span>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                    r.status === 'Completed'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {r.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Goals Progress */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Current Work Goals &amp; Targets (Q4 2026)</h2>
            <p className="text-xs text-slate-500">Key performance indicators defined by Operations Lead.</p>
          </div>
          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            3 on Track
          </span>
        </div>

        <div className="space-y-3">
          {goals.map((goal, idx) => (
            <div key={idx} className="space-y-1.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">{goal.title}</span>
                <span className="font-bold text-slate-700">
                  {goal.current} / Target: {goal.target}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full ${goal.color} transition-all duration-500 rounded-full`}
                  style={{ width: `${Math.min(100, goal.progress)}%` }}
                ></div>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                <span>Progress: {goal.progress}%</span>
                <span className="font-semibold text-blue-600">{goal.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Self-Appraisal Modal */}
      <Modal isOpen={isSelfAppraisalOpen} onClose={() => setIsSelfAppraisalOpen(false)} title="Submit Self-Appraisal Feedback">
        <form onSubmit={handleSubmitSelfAppraisal} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Your Self Rating (1.0 to 5.0)</label>
            <input
              type="number"
              step="0.1"
              min="1.0"
              max="5.0"
              required
              value={selfScore}
              onChange={(e) => setSelfScore(e.target.value)}
              className="w-32 px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono font-bold"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Key Achievements &amp; Highlights</label>
            <textarea
              rows={3}
              required
              value={achievements}
              onChange={(e) => setAchievements(e.target.value)}
              placeholder="Detail your major wins this quarter..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Goals &amp; Improvements for Next Quarter</label>
            <textarea
              rows={2}
              value={goalsForNextQuarter}
              onChange={(e) => setGoalsForNextQuarter(e.target.value)}
              placeholder="What skills or workflows will you elevate..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsSelfAppraisalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
            >
              Submit Appraisal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
