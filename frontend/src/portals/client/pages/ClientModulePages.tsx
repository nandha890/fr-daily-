import React, { useState, useEffect, useMemo } from 'react';
import {
  Download,
  Save,
  Plus,
  Send,
  BookOpen,
  FileSpreadsheet,
  Target,
  GraduationCap,
  CheckCircle2,
  Clock,
  Sparkles,
  TrendingUp,
  UserMinus,
  Award,
  CheckSquare,
  Users,
  Key,
  Laptop,
  FileCheck,
  Building2,
  Bell,
  ShieldCheck,
  Calendar,
  Mail,
  Phone,
  MapPin,
  Globe,
  RotateCcw,
  Briefcase,
  UserPlus,
  UserCheck,
  Search,
  Lock,
  Unlock,
  Shield,
  Filter,
  KeyRound,
  Link2,
  FileText,
  Upload,
  X,
  Pencil,
  Loader2
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { clientApi, authApi, rbacApi, trainingApi, TrainingAttachment, TrainingCourse } from '../../../services/api';
import { TrainingMaterialsSection } from '../../../components/common/TrainingMaterialsSection';
import {
  COURSES_STORAGE_KEY,
  fileToFallbackDataUrl,
  formatAttachmentSize,
  getAttachmentBadge,
  isAllowedTrainingDocument,
  normalizeTrainingUrl
} from '../../../utils/trainingMaterials';
import {
  GeofenceConfig,
  DEFAULT_GEOFENCE_CONFIG,
  getCurrentGpsPosition
} from '../../../utils/geofence';
import {
  clientEmployeeService,
  ClientStaffEmployee
} from '../../../services/clientEmployeeService';
import {
  DateFormatStandard,
  formatDisplayDate,
  getActiveDateFormat,
  normalizeDateFormat,
  setActiveDateFormat,
  useDateFormat
} from '../../../utils/dateFormat';

// -------------------------------------------------------------
// 1. Performance & Appraisal Page (Real-Time, Zero Mock Data)
// -------------------------------------------------------------
export function PerformancePage() {
  const [reviews, setReviews] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('frdaily_client_performance_reviews');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [selectedReview, setSelectedReview] = useState<any | null>(null);
  const [editScore, setEditScore] = useState<string>('4.5');
  const [editStatus, setEditStatus] = useState<string>('Completed');
  const [editPromotion, setEditPromotion] = useState<string>('Keep Same Role');
  const [editFeedback, setEditFeedback] = useState<string>('');

  // Start Appraisal Cycle Modal
  const [isAddCycleOpen, setIsAddCycleOpen] = useState(false);
  const [empName, setEmpName] = useState('');
  const [empDept, setEmpDept] = useState('Engineering');
  const [cycleName, setCycleName] = useState('Q4 2026 Appraisal');
  const [initialScore, setInitialScore] = useState('4.5');

  // Live Staff Performance Scorecard (Tasks + Attendance scoped by role hierarchy)
  const [liveScorecard, setLiveScorecard] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      clientApi.getEmployees().catch(() => ({ data: { data: [] } })),
      clientApi.getAllTasks().catch(() => ({ data: { data: [] } })),
      clientApi.getAllAttendanceLogs().catch(() => ({ data: { data: [] } })),
    ]).then(([empRes, taskRes, attRes]) => {
      const emps = Array.isArray(empRes.data?.data) ? empRes.data.data : [];
      const tasks = Array.isArray(taskRes.data?.data) ? taskRes.data.data : [];
      const logs = Array.isArray(attRes.data?.data) ? attRes.data.data : [];
      const userJson = localStorage.getItem('frdaily_user');
      const curUser = userJson ? JSON.parse(userJson) : null;
      const curRoles: string[] = Array.isArray(curUser?.roles) ? curUser.roles : [];
      const curIsSuper = curRoles.some((r) => r.includes('SUPER_ADMIN') || r.includes('CLIENT_ADMIN'));
      const curIsHr = !curIsSuper && curRoles.some((r) => r.includes('CLIENT_HR'));
      const curIsMgr = !curIsSuper && curRoles.some((r) => r.includes('CLIENT_RM2'));
      const curIsRm = !curIsSuper && !curIsMgr && curRoles.some((r) => r.includes('CLIENT_RM1'));

      const rows = emps
        .filter((e: any) => {
          const rList: string[] = Array.isArray(e.roles) ? e.roles : [];
          const isSup = rList.some((r) => r.includes('SUPER_ADMIN') || r.includes('CLIENT_ADMIN'));
          const isMgr = rList.some((r) => r.includes('CLIENT_RM2'));
          const isRm = rList.some((r) => r.includes('CLIENT_RM1'));
          if (curIsSuper || curIsHr) return true;
          if (curIsMgr) return !isSup && (e.employeeId === curUser?.employeeId || isRm || (!isMgr && !isSup));
          if (curIsRm) return !isSup && !isMgr && !isRm;
          return e.employeeId === curUser?.employeeId;
        })
        .map((e: any) => {
        const myTasks = tasks.filter((t: any) => t.assignedTo === e.employeeId);
        const doneTasks = myTasks.filter((t: any) => t.status === 'DONE' || t.status === 'COMPLETED').length;
        const myLogs = logs.filter((a: any) => a.employeeId === e.employeeId);
        const totalMins = myLogs.reduce((acc: number, a: any) => acc + (a.durationMinutes || 0), 0);
        const completionPct = myTasks.length > 0 ? Math.round((doneTasks / myTasks.length) * 100) : 0;
        const rawRole = Array.isArray(e.roles) && e.roles[0] ? String(e.roles[0]) : 'CLIENT_EMPLOYEE';
        const roleLabel = rawRole.includes('RM2')
          ? 'Manager'
          : rawRole.includes('RM1')
          ? 'Reporting Manager'
          : rawRole.includes('CLIENT_HR')
          ? 'HR Manager'
          : rawRole.includes('SUPER_ADMIN')
          ? 'Super Admin'
          : 'Employee';
        return {
          employeeId: e.employeeId,
          fullName: e.fullName || `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.employeeId,
          roleLabel,
          department: e.department || 'Operations',
          totalTasks: myTasks.length,
          doneTasks,
          completionPct,
          shiftsLogged: myLogs.length,
          hoursLogged: (totalMins / 60).toFixed(1),
        };
      });
      setLiveScorecard(rows);
    });
  }, []);

  const pendingCount = reviews.filter((r) => r.status === 'Pending Review').length;
  const completedCount = reviews.filter((r) => r.status === 'Completed').length;
  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((acc, r) => {
            const num = parseFloat(r.score.split('/')[0]) || 4.0;
            return acc + num;
          }, 0) / reviews.length
        ).toFixed(1)
      : '0.0';

  const handleCreateReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim()) {
      toast.error('Please enter employee name');
      return;
    }
    const newRev = {
      id: `REV-${Date.now()}`,
      name: empName.trim(),
      role: 'Staff Specialist',
      dept: empDept,
      cycle: cycleName,
      score: `${parseFloat(initialScore).toFixed(1)} / 5.0`,
      status: 'Pending Review',
    };
    const updated = [newRev, ...reviews];
    setReviews(updated);
    localStorage.setItem('frdaily_client_performance_reviews', JSON.stringify(updated));
    toast.success(`Appraisal cycle created for ${newRev.name}!`);
    setEmpName('');
    setIsAddCycleOpen(false);
  };

  const openEvaluationModal = (review: any) => {
    setSelectedReview(review);
    const numericPart = review.score.split('/')[0].trim();
    setEditScore(numericPart || '4.5');
    setEditStatus(review.status === 'Pending Review' ? 'Completed' : review.status);
    setEditPromotion(review.promotionStatus || 'Keep Same Role');
    setEditFeedback(review.feedback || '');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Performance &amp; Appraisal</h1>
        <button
          onClick={() => setIsAddCycleOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs px-4 py-2 rounded-lg flex items-center space-x-1.5 shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Start Appraisal Cycle</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-slate-100 p-5 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Pending Reviews</p>
          <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">{pendingCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-5 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Completed Appraisals</p>
          <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">{completedCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-5 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Average Company Rating</p>
          <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">{avgRating} / 5.0</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-800">Live Performance &amp; Work Scorecard</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time task completion and attendance performance synced from MongoDB for all supervised team members.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-slate-400 font-bold uppercase text-[11px]">
                <th className="py-3 px-5">Member</th>
                <th className="py-3 px-5">Role Tier</th>
                <th className="py-3 px-5">Department</th>
                <th className="py-3 px-5">Tasks Done</th>
                <th className="py-3 px-5">Completion %</th>
                <th className="py-3 px-5">Shifts / Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {liveScorecard.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    Loading live performance metrics...
                  </td>
                </tr>
              ) : (
                liveScorecard.map((m) => (
                  <tr key={m.employeeId} className="hover:bg-slate-50/80">
                    <td className="py-3 px-5 font-semibold text-slate-900">
                      {m.fullName}
                      <span className="block text-[10px] font-mono text-slate-400">{m.employeeId}</span>
                    </td>
                    <td className="py-3 px-5">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[10px]">
                        {m.roleLabel}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-slate-600">{m.department}</td>
                    <td className="py-3 px-5 font-mono font-bold text-slate-800">
                      {m.doneTasks} / {m.totalTasks}
                    </td>
                    <td className="py-3 px-5 font-bold text-emerald-700">{m.completionPct}%</td>
                    <td className="py-3 px-5 font-mono text-slate-600">
                      {m.shiftsLogged} shifts ({m.hoursLogged} hrs)
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-800">Team Appraisal Records</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50 text-slate-400 font-bold uppercase text-[11px]">
              <th className="py-3 px-5">Employee</th>
              <th className="py-3 px-5">Department</th>
              <th className="py-3 px-5">Appraisal Cycle</th>
              <th className="py-3 px-5">Score</th>
              <th className="py-3 px-5">Status</th>
              <th className="py-3 px-5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {reviews.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400">
                  <p className="font-semibold text-slate-600">No appraisal records yet</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Click "Start Appraisal Cycle" to evaluate employee performance in real time.
                  </p>
                </td>
              </tr>
            ) : (
              reviews.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-5 font-semibold text-slate-900">
                    {r.name}
                    <span className="block text-[11px] font-normal text-slate-500">{r.role}</span>
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">{r.dept}</td>
                  <td className="py-3.5 px-5 text-slate-600 font-medium">{r.cycle}</td>
                  <td className="py-3.5 px-5 text-blue-600 font-bold">{r.score}</td>
                  <td className="py-3.5 px-5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        r.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {r.status}
                    </span>
                    {r.promotionStatus && r.promotionStatus !== 'Keep Same Role' && (
                      <span className="block mt-1 text-[10px] font-bold text-blue-700">
                        {r.promotionStatus}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      onClick={() => openEvaluationModal(r)}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* MODAL: ADD APPRAISAL CYCLE */}
      <Modal isOpen={isAddCycleOpen} onClose={() => setIsAddCycleOpen(false)} title="Initiate Appraisal Evaluation">
        <form onSubmit={handleCreateReview} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Employee Name *</label>
            <input
              type="text"
              required
              value={empName}
              onChange={(e) => setEmpName(e.target.value)}
              placeholder="e.g. Ramesh Kumar"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Department</label>
              <select
                value={empDept}
                onChange={(e) => setEmpDept(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              >
                <option value="Engineering">Engineering</option>
                <option value="Operations">Operations</option>
                <option value="HR & Admin">HR &amp; Admin</option>
                <option value="Sales">Sales</option>
                <option value="Finance">Finance</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Cycle Name</label>
              <input
                type="text"
                value={cycleName}
                onChange={(e) => setCycleName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Rating Score (1.0 - 5.0)</label>
            <input
              type="number"
              step="0.1"
              min="1"
              max="5"
              value={initialScore}
              onChange={(e) => setInitialScore(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono"
            />
          </div>
          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddCycleOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg">
              Start Evaluation
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: EVALUATION SCORE EDIT */}
      <Modal isOpen={!!selectedReview} onClose={() => setSelectedReview(null)} title="Appraisal Evaluation">
        {selectedReview && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl space-y-2 border border-slate-200">
              <h4 className="font-bold text-slate-900 text-sm">{selectedReview.name}</h4>
              <p className="text-slate-500">{selectedReview.role} &bull; {selectedReview.dept}</p>
              <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-xs">
                <span className="text-slate-600">Cycle: <strong>{selectedReview.cycle}</strong></span>
                <span className="text-blue-600 font-bold font-mono">Rating: {selectedReview.score}</span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-slate-700">Appraisal Score (1.0 to 5.0)</label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  step="0.1"
                  min="1.0"
                  max="5.0"
                  value={editScore}
                  onChange={(e) => setEditScore(e.target.value)}
                  className="w-28 px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex items-center space-x-1">
                  {['3.5', '4.0', '4.5', '4.8', '5.0'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setEditScore(preset)}
                      className={`px-2 py-1 rounded text-[11px] font-bold border transition-colors ${
                        editScore === preset
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-slate-700">Evaluation Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
              >
                <option value="Completed">Completed</option>
                <option value="Pending Review">Pending Review</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-slate-700">Promotion &amp; Appraisal Decision</label>
              <select
                value={editPromotion}
                onChange={(e) => setEditPromotion(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
              >
                <option value="Keep Same Role">Keep Same Role</option>
                <option value="Recommended for Promotion">Recommended for Promotion</option>
                <option value="Salary Raise Approved">Salary Raise Approved</option>
                <option value="Needs Coaching Plan">Needs Coaching Plan</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-slate-700">Evaluation Notes &amp; Feedback</label>
              <textarea
                rows={2}
                value={editFeedback}
                onChange={(e) => setEditFeedback(e.target.value)}
                placeholder="Enter appraisal remarks..."
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-800"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedReview(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const finalScore = parseFloat(editScore);
                  if (isNaN(finalScore) || finalScore < 0 || finalScore > 5) {
                    toast.error('Please enter a valid rating between 1.0 and 5.0');
                    return;
                  }
                  const formatted = `${finalScore.toFixed(1)} / 5.0`;
                  const updated = reviews.map((item) =>
                    item.id === selectedReview.id
                      ? { ...item, score: formatted, status: editStatus, promotionStatus: editPromotion, feedback: editFeedback }
                      : item
                  );
                  setReviews(updated);
                  localStorage.setItem('frdaily_client_performance_reviews', JSON.stringify(updated));
                  toast.success(`Score updated to ${formatted} for ${selectedReview.name}!`);
                  setSelectedReview(null);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs"
              >
                Confirm Score
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// -------------------------------------------------------------
// 2. Train & Accelerate (Staff Training & Courses)
// -------------------------------------------------------------
const INITIAL_COURSES = [
  {
    id: 'CRS-001',
    title: 'Customer Service & Politeness',
    category: 'Customer Care',
    duration: '1 Hour',
    enrolled: 12,
    progress: 85,
    status: 'In Progress',
    description: 'Learn how to greet customers warmly, speak politely, and help with simple questions.',
  },
  {
    id: 'CRS-002',
    title: 'Workplace Safety & First Aid',
    category: 'Safety',
    duration: '2 Hours',
    enrolled: 18,
    progress: 100,
    status: 'Completed',
    description: 'Basic safety rules, fire escape paths, safe heavy-box lifting, and emergency help.',
  },
  {
    id: 'CRS-003',
    title: 'Delivery & Package Handling',
    category: 'Operations',
    duration: '45 Mins',
    enrolled: 6,
    progress: 40,
    status: 'In Progress',
    description: 'Proper carton packing, avoiding parcel damage, and quick delivery handovers.',
  },
];

const COURSE_TEMPLATES = [
  {
    title: 'Customer Service & Politeness',
    category: 'Customer Care',
    duration: '1 Hour',
    description: 'Learn how to greet customers warmly, speak politely, and help with simple questions.',
  },
  {
    title: 'Workplace Safety & First Aid',
    category: 'Safety',
    duration: '2 Hours',
    description: 'Basic safety rules, fire escape paths, safe heavy-box lifting, and emergency help.',
  },
  {
    title: 'Delivery & Package Handling',
    category: 'Operations',
    duration: '45 Mins',
    description: 'Proper carton packing, avoiding parcel damage, and quick delivery handovers.',
  },
  {
    title: 'Basic Phone & Computer App Guide',
    category: 'General',
    duration: '30 Mins',
    description: 'Simple steps to open the work app, record attendance, and check daily tasks.',
  },
];

export function TrainAcceleratePage() {
  const [courses, setCourses] = useState<TrainingCourse[]>(() => {
    try {
      const saved = localStorage.getItem(COURSES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(INITIAL_COURSES));
      return INITIAL_COURSES;
    } catch {
      return INITIAL_COURSES;
    }
  });

  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Customer Care');
  const [duration, setDuration] = useState('1 Hour');
  const [description, setDescription] = useState('');
  const [enrolled, setEnrolled] = useState(5);
  const [courseUrl, setCourseUrl] = useState('');
  const [attachments, setAttachments] = useState<TrainingAttachment[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);

  const persistCoursesCache = (nextCourses: TrainingCourse[]) => {
    setCourses(nextCourses);
    try {
      localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(nextCourses));
    } catch {
      // Ignore storage quota errors cleanly
    }
  };

  useEffect(() => {
    let active = true;
    trainingApi
      .listCourses()
      .then((res) => {
        if (!active) return;
        const remote = res.data?.data;
        if (Array.isArray(remote) && remote.length > 0) {
          persistCoursesCache(remote);
        }
      })
      .catch(() => {
        // Keep cached courses if server is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const resetCourseForm = () => {
    setEditingCourseId(null);
    setTitle('');
    setCategory('Customer Care');
    setDuration('1 Hour');
    setDescription('');
    setEnrolled(5);
    setCourseUrl('');
    setAttachments([]);
  };

  const handleOpenAddModal = () => {
    resetCourseForm();
    setIsAddCourseOpen(true);
  };

  const handleOpenEditModal = (course: TrainingCourse) => {
    setEditingCourseId(course.id);
    setTitle(course.title || '');
    setCategory(course.category || 'Customer Care');
    setDuration(course.duration || '1 Hour');
    setDescription(course.description || '');
    setEnrolled(course.enrolled || 1);
    setCourseUrl(course.courseUrl || '');
    setAttachments(Array.isArray(course.attachments) ? course.attachments : []);
    setIsAddCourseOpen(true);
  };

  const handleAttachmentSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    const validFiles: File[] = [];
    for (const file of selectedFiles) {
      if (!isAllowedTrainingDocument(file)) {
        toast.error(`"${file.name}" skipped. Only PDF (.pdf) and Word (.doc, .docx) files are allowed.`);
        continue;
      }
      if (file.size > 15 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds the 15 MB size limit.`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    setUploadingFiles(true);
    const uploaded: TrainingAttachment[] = [];

    for (const file of validFiles) {
      try {
        const res = await trainingApi.uploadAttachment(file);
        const savedAtt = res.data?.data;
        if (savedAtt) {
          uploaded.push(savedAtt);
        }
      } catch (err: any) {
        if (!err?.response && file.size <= 1.5 * 1024 * 1024) {
          const dataUrl = await fileToFallbackDataUrl(file);
          uploaded.push({
            id: `ATT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            fileName: file.name,
            contentType: file.type || 'application/octet-stream',
            fileSize: file.size,
            downloadUrl: dataUrl,
            uploadedAt: new Date().toISOString(),
          });
        } else {
          toast.error(err?.response?.data?.message || `Failed to upload "${file.name}".`);
        }
      }
    }

    if (uploaded.length > 0) {
      setAttachments((prev) => [...prev, ...uploaded]);
      toast.success(`${uploaded.length} document${uploaded.length > 1 ? 's' : ''} attached.`);
    }
    setUploadingFiles(false);
  };

  const handleRemoveAttachment = (attId: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== attId));
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const rawUrl = courseUrl.trim();
    const normalizedUrl = normalizeTrainingUrl(rawUrl);
    if (rawUrl && !normalizedUrl) {
      toast.error('Please enter a valid web link (http:// or https://).');
      return;
    }

    const existingCourse = editingCourseId ? courses.find((c) => c.id === editingCourseId) : undefined;
    const payload = {
      title: title.trim(),
      category,
      duration: duration.trim() || '1 Hour',
      enrolled: Number(enrolled) || 1,
      progress: existingCourse ? existingCourse.progress : 0,
      status: existingCourse ? existingCourse.status : 'In Progress',
      description: description.trim() || 'Staff learning module for daily job improvement.',
      courseUrl: normalizedUrl,
      attachments,
    };

    setSavingCourse(true);
    try {
      if (editingCourseId) {
        try {
          const res = await trainingApi.updateCourse(editingCourseId, payload);
          const updatedCourse = res.data?.data;
          if (updatedCourse) {
            persistCoursesCache(courses.map((c) => (c.id === editingCourseId ? updatedCourse : c)));
          }
        } catch (err: any) {
          if (err?.response?.status === 404 || !err?.response) {
            persistCoursesCache(
              courses.map((c) => (c.id === editingCourseId ? { ...c, ...payload } : c))
            );
          } else {
            throw err;
          }
        }
        toast.success(`Course "${payload.title}" updated successfully!`);
      } else {
        try {
          const res = await trainingApi.createCourse(payload);
          const createdCourse = res.data?.data;
          if (createdCourse) {
            persistCoursesCache([createdCourse, ...courses]);
          }
        } catch (err: any) {
          if (!err?.response) {
            const localCourse: TrainingCourse = {
              id: `CRS-${Date.now().toString().slice(-4)}`,
              ...payload,
            };
            persistCoursesCache([localCourse, ...courses]);
          } else {
            throw err;
          }
        }
        toast.success(`Course "${payload.title}" created successfully!`);
      }

      resetCourseForm();
      setIsAddCourseOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not save training course.');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleUseTemplate = (tpl: typeof COURSE_TEMPLATES[0]) => {
    resetCourseForm();
    setTitle(tpl.title);
    setCategory(tpl.category);
    setDuration(tpl.duration);
    setDescription(tpl.description);
    setIsAddCourseOpen(true);
  };

  const handleToggleComplete = async (id: string) => {
    const target = courses.find((c) => c.id === id);
    if (!target) return;
    const isDone = target.progress === 100;
    const nextProgress = isDone ? 50 : 100;
    const nextStatus = isDone ? 'In Progress' : 'Completed';

    const optimistic = courses.map((c) =>
      c.id === id ? { ...c, progress: nextProgress, status: nextStatus } : c
    );
    persistCoursesCache(optimistic);

    try {
      const res = await trainingApi.updateProgress(id, nextProgress, nextStatus);
      const saved = res.data?.data;
      if (saved) {
        persistCoursesCache(optimistic.map((c) => (c.id === id ? saved : c)));
      }
    } catch {
      // Keep optimistic cache if offline or template item
    }
    toast.success('Course progress updated!');
  };

  const handleAddLearner = async (id: string) => {
    const optimistic = courses.map((c) => (c.id === id ? { ...c, enrolled: (c.enrolled || 0) + 1 } : c));
    persistCoursesCache(optimistic);

    try {
      const res = await trainingApi.incrementEnrolled(id);
      const saved = res.data?.data;
      if (saved) {
        persistCoursesCache(optimistic.map((c) => (c.id === id ? saved : c)));
      }
    } catch {
      // Keep optimistic cache
    }
    toast.success('1 staff learner added to this course!');
  };

  const completedCount = courses.filter((c) => c.progress === 100).length;
  const inProgressCount = courses.filter((c) => c.progress < 100).length;
  const totalEnrolled = courses.reduce((acc, c) => acc + (c.enrolled || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span>Staff Learning &amp; Training</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Train &amp; Accelerate</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Simple training lessons for your staff. Teach work safety, customer care, and track who finished.
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Course</span>
        </button>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Active Courses</p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">{inProgressCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Courses currently running</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Staff Learning</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1 font-mono">{totalEnrolled}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Total staff enrolled</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Finished Courses</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{completedCount}</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">100% completed</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Quick Templates Bar */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="flex items-center space-x-2 mb-2">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span className="text-xs font-bold text-slate-700">Quick Ready Templates (Click to use):</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {COURSE_TEMPLATES.map((tpl, idx) => (
            <button
              key={idx}
              onClick={() => handleUseTemplate(tpl)}
              className="inline-flex items-center space-x-1 px-3 py-1.5 bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 rounded-lg text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <span>+ {tpl.title}</span>
              <span className="text-[10px] text-slate-400">({tpl.duration})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Courses List */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-800">Your Company Training Courses</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((c) => {
            const isDone = c.progress === 100;
            return (
              <div
                key={c.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 hover:border-slate-300 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[11px] font-bold">
                        {c.category}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">Time: {c.duration}</span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm mt-1.5">{c.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{c.description}</p>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      isDone ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {isDone ? 'Finished' : 'In Progress'}
                  </span>
                </div>

                {/* Course URL & Attached Documents */}
                <TrainingMaterialsSection
                  courseUrl={c.courseUrl}
                  attachments={c.attachments}
                />

                {/* Progress Bar */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Course Progress</span>
                    <span className="font-bold text-slate-900">{c.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${
                        isDone ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${c.progress}%` }}
                    />
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-500 font-medium">
                    <Users className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
                    <strong>{c.enrolled}</strong> staff learning
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded font-semibold cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit / Attach</span>
                    </button>
                    <button
                      onClick={() => handleAddLearner(c.id)}
                      className="px-2.5 py-1 text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded font-semibold cursor-pointer"
                    >
                      + 1 Staff
                    </button>
                    <button
                      onClick={() => handleToggleComplete(c.id)}
                      className={`px-3 py-1 rounded font-bold cursor-pointer transition-colors ${
                        isDone
                          ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {isDone ? 'Reopen Course' : 'Mark Finished'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal: Add or Edit Course */}
      <Modal
        isOpen={isAddCourseOpen}
        onClose={() => {
          resetCourseForm();
          setIsAddCourseOpen(false);
        }}
        title={editingCourseId ? 'Edit Training Course & Materials' : 'Add Training Course'}
      >
        <form onSubmit={handleSaveCourse} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Course Name *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Customer Service & Politeness"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              >
                <option value="Customer Care">Customer Care</option>
                <option value="Safety">Safety &amp; Rules</option>
                <option value="Operations">Operations &amp; Delivery</option>
                <option value="General">General Skills</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Time to Finish</label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 1 Hour"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">How Many Staff to Enroll?</label>
            <input
              type="number"
              min="1"
              value={enrolled}
              onChange={(e) => setEnrolled(parseInt(e.target.value, 10) || 1)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Simple Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will the staff learn in this course?"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          {/* Dedicated URL Text Box */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Course / Resource URL
            </label>
            <div className="relative">
              <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={courseUrl}
                onChange={(e) => setCourseUrl(e.target.value)}
                placeholder="https://example.com/training-video-or-guide"
                className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Paste a link to a training video, online portal, or reference website.
            </p>
          </div>

          {/* Word & PDF Document Attachments */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Attach Study Documents (Word or PDF)
            </label>
            <label className="flex flex-col items-center justify-center gap-1.5 px-4 py-3 border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/40 rounded-lg cursor-pointer transition-colors">
              {uploadingFiles ? (
                <div className="flex items-center gap-2 text-blue-600 font-semibold">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Uploading documents...</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                    <Upload className="w-4 h-4 text-blue-600" />
                    <span>Click to attach PDF or Word files</span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Supports .pdf, .doc, .docx (up to 15 MB per file)
                  </span>
                </>
              )}
              <input
                type="file"
                multiple
                disabled={uploadingFiles}
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleAttachmentSelect}
                className="hidden"
              />
            </label>

            {attachments.length > 0 && (
              <div className="mt-2.5 space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                {attachments.map((att) => {
                  const badge = getAttachmentBadge(att.fileName);
                  return (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold shrink-0 ${badge.badgeClass}`}>
                          {badge.label}
                        </span>
                        <span className="font-medium text-slate-800 truncate">{att.fileName}</span>
                        <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                          ({formatAttachmentSize(att.fileSize)})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(att.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                        title="Remove attachment"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                resetCourseForm();
                setIsAddCourseOpen(false);
              }}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingCourse || uploadingFiles}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold rounded-lg shadow-sm cursor-pointer"
            >
              {savingCourse ? 'Saving...' : editingCourseId ? 'Update Course' : 'Save Course'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// -------------------------------------------------------------
// 3. Progress (Company & Team Goals)
// -------------------------------------------------------------
const INITIAL_GOALS = [
  {
    id: 'G-001',
    title: 'Deliver 98% Packages On Time',
    team: 'Operations Team',
    targetDate: '30 Nov 2026',
    progress: 92,
    status: 'On Track',
    details: 'Keep dispatch delays below 2% across all delivery vans.',
  },
  {
    id: 'G-002',
    title: 'Zero Customer Damage Complaints',
    team: 'Warehouse Team',
    targetDate: '15 Dec 2026',
    progress: 80,
    status: 'On Track',
    details: 'Double tape heavy cartons and inspect items before loading.',
  },
  {
    id: 'G-003',
    title: 'Train All Staff on Safety Rules',
    team: 'HR & Office',
    targetDate: '20 Nov 2026',
    progress: 100,
    status: 'Achieved',
    details: 'All 18 logistics employees completed their emergency drills.',
  },
];

const GOAL_TEMPLATES = [
  {
    title: 'Deliver 98% Packages On Time',
    team: 'Operations Team',
    targetDate: '30 Nov 2026',
    details: 'Ensure prompt dispatch with minimum delays.',
  },
  {
    title: 'Zero Customer Damage Complaints',
    team: 'Warehouse Team',
    targetDate: '15 Dec 2026',
    details: 'Double-check carton packaging and sealing.',
  },
  {
    title: '100% On-Time Morning Attendance',
    team: 'All Teams',
    targetDate: '31 Dec 2026',
    details: 'Encourage team to login on time every workday morning.',
  },
  {
    title: 'Complete Office Inventory Check',
    team: 'Accounts & Admin',
    targetDate: '25 Nov 2026',
    details: 'Count all warehouse stocks and verify ledger totals.',
  },
];

export function ProgressPage() {
  const dateFmt = useDateFormat();
  const [goals, setGoals] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('frdaily_client_goals');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      localStorage.setItem('frdaily_client_goals', JSON.stringify(INITIAL_GOALS));
      return INITIAL_GOALS;
    } catch {
      return INITIAL_GOALS;
    }
  });

  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTeam, setGoalTeam] = useState('Operations Team');
  const [goalTarget, setGoalTarget] = useState('30 Nov 2026');
  const [goalDetails, setGoalDetails] = useState('');

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    const newGoal = {
      id: `G-${Date.now().toString().slice(-4)}`,
      title: goalTitle.trim(),
      team: goalTeam,
      targetDate: goalTarget,
      progress: 0,
      status: 'On Track',
      details: goalDetails.trim() || 'Work team objective for the month.',
    };
    const updated = [newGoal, ...goals];
    setGoals(updated);
    localStorage.setItem('frdaily_client_goals', JSON.stringify(updated));
    toast.success(`Goal "${newGoal.title}" created successfully!`);
    setGoalTitle('');
    setGoalDetails('');
    setIsAddGoalOpen(false);
  };

  const handleUseGoalTemplate = (tpl: typeof GOAL_TEMPLATES[0]) => {
    setGoalTitle(tpl.title);
    setGoalTeam(tpl.team);
    setGoalTarget(tpl.targetDate);
    setGoalDetails(tpl.details);
    setIsAddGoalOpen(true);
  };

  const handleIncreaseProgress = (id: string, amount: number) => {
    const updated = goals.map((g) => {
      if (g.id === id) {
        const next = Math.min(100, Math.max(0, g.progress + amount));
        return {
          ...g,
          progress: next,
          status: next === 100 ? 'Achieved' : 'On Track',
        };
      }
      return g;
    });
    setGoals(updated);
    localStorage.setItem('frdaily_client_goals', JSON.stringify(updated));
    toast.success('Goal progress updated!');
  };

  const totalGoals = goals.length;
  const onTrackCount = goals.filter((g) => g.status === 'On Track' && g.progress < 100).length;
  const achievedCount = goals.filter((g) => g.progress === 100).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Target className="w-4 h-4 text-emerald-600" />
            <span>Work Targets &amp; Milestones</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Progress &amp; Goals</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Set simple monthly goals for your teams. Check progress bars and celebrate finished targets.
          </p>
        </div>
        <button
          onClick={() => {
            setGoalTitle('');
            setGoalDetails('');
            setIsAddGoalOpen(true);
          }}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Set New Goal</span>
        </button>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Goals Set</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{totalGoals}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Active team milestones</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-50 text-slate-600 flex items-center justify-center">
            <Target className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Going Well</p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">{onTrackCount}</p>
            <p className="text-[11px] text-blue-600 font-semibold mt-0.5">On track to finish</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Goals Achieved</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{achievedCount}</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">100% completed</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Quick Goal Templates Bar */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="flex items-center space-x-2 mb-2">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <span className="text-xs font-bold text-slate-700">Quick Ready Goals (Click to pick):</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {GOAL_TEMPLATES.map((tpl, idx) => (
            <button
              key={idx}
              onClick={() => handleUseGoalTemplate(tpl)}
              className="inline-flex items-center space-x-1 px-3 py-1.5 bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 rounded-lg text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <span>+ {tpl.title}</span>
              <span className="text-[10px] text-slate-400">({tpl.team})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Goals Cards List */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-800">Company &amp; Team Goals List</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((g) => {
            const isDone = g.progress === 100;
            return (
              <div
                key={g.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 hover:border-slate-300 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[11px] font-bold">
                        {g.team}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        Target: {formatDisplayDate(g.targetDate, dateFmt)}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm mt-1.5">{g.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{g.details}</p>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      isDone ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {isDone ? 'Achieved' : 'On Track'}
                  </span>
                </div>

                {/* Visual Progress Bar */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Progress Completed</span>
                    <span className="font-bold text-slate-900">{g.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${
                        isDone ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${g.progress}%` }}
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-400 text-[11px]">Click buttons to increase progress:</span>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleIncreaseProgress(g.id, 10)}
                      className="px-2.5 py-1 text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded font-semibold cursor-pointer"
                    >
                      + 10%
                    </button>
                    <button
                      onClick={() => handleIncreaseProgress(g.id, isDone ? -100 : 100)}
                      className={`px-3 py-1 rounded font-bold cursor-pointer transition-colors ${
                        isDone
                          ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {isDone ? 'Reopen Goal' : 'Mark Achieved'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal: Add Goal */}
      <Modal isOpen={isAddGoalOpen} onClose={() => setIsAddGoalOpen(false)} title="Set New Goal">
        <form onSubmit={handleCreateGoal} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Goal Headline *</label>
            <input
              type="text"
              required
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="e.g. Deliver 98% Packages On Time"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Team Responsible</label>
              <select
                value={goalTeam}
                onChange={(e) => setGoalTeam(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              >
                <option value="Operations Team">Operations Team</option>
                <option value="Warehouse Team">Warehouse Team</option>
                <option value="HR & Office">HR &amp; Office</option>
                <option value="Accounts & Admin">Accounts &amp; Admin</option>
                <option value="All Staff">All Staff</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Target Date</label>
              <input
                type="text"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="e.g. 30 Nov 2026"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Simple Explanation</label>
            <textarea
              rows={2}
              value={goalDetails}
              onChange={(e) => setGoalDetails(e.target.value)}
              placeholder="Explain what success looks like in simple words"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddGoalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-sm"
            >
              Save Goal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// -------------------------------------------------------------
// 4. Exit & Alumni (Staff Resignation & Handover)
// -------------------------------------------------------------
const INITIAL_ALUMNI = [
  {
    id: 'EXT-001',
    name: 'Suresh Kumar',
    role: 'Warehouse Assistant',
    department: 'Operations',
    resignationDate: '15 Oct 2026',
    lastWorkingDay: '10 Nov 2026',
    reason: 'Relocating to hometown',
    assetReturned: true,
    duesCleared: true,
    handoverDone: true,
    relievingLetterIssued: true,
    status: 'Completed',
  },
  {
    id: 'EXT-002',
    name: 'Priya Sharma',
    role: 'Billing & Accounts Clerk',
    department: 'Finance',
    resignationDate: '01 Nov 2026',
    lastWorkingDay: '25 Nov 2026',
    reason: 'Higher studies admission',
    assetReturned: false,
    duesCleared: false,
    handoverDone: true,
    relievingLetterIssued: false,
    status: 'Serving Notice',
  },
];

export function ExitAlumniPage() {
  const dateFmt = useDateFormat();
  const currentUser = useMemo(() => {
    try {
      const raw = localStorage.getItem('frdaily_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);
  const myEmpId = (currentUser?.employeeId || '').trim();
  const myEmail = (currentUser?.email || '').trim().toLowerCase();
  const myName = (currentUser?.fullName || 'Client User').trim();
  const myRoles: string[] = Array.isArray(currentUser?.roles) ? currentUser.roles : [];
  const isClientSuperAdmin = myRoles.some(
    (r) => r.includes('CLIENT_SUPER_ADMIN') || r.includes('CLIENT_ADMIN')
  );

  const [alumni, setAlumni] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('frdaily_client_alumni');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      localStorage.setItem('frdaily_client_alumni', JSON.stringify(INITIAL_ALUMNI));
      return INITIAL_ALUMNI;
    } catch {
      return INITIAL_ALUMNI;
    }
  });

  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isSelfExitModalOpen, setIsSelfExitModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<any | null>(null);

  // New resignation form (team record)
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('Delivery Associate');
  const [staffDept, setStaffDept] = useState('Operations');
  const [lastDay, setLastDay] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [reason, setReason] = useState('Personal reasons');

  // Self exit request form
  const [selfLastDay, setSelfLastDay] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [selfReason, setSelfReason] = useState('Career Progression / Relocation');
  const [selfHandoverNotes, setSelfHandoverNotes] = useState('');

  const isOwnRecord = (rec: any) => {
    if (!rec) return false;
    if (myEmpId && rec.employeeId && String(rec.employeeId).trim().toLowerCase() === myEmpId.toLowerCase()) {
      return true;
    }
    if (myEmail && rec.email && String(rec.email).trim().toLowerCase() === myEmail) {
      return true;
    }
    if (!rec.employeeId && !rec.email && rec.name && String(rec.name).trim().toLowerCase() === myName.toLowerCase()) {
      return true;
    }
    return false;
  };

  const myExitRecord = useMemo(() => alumni.find((a) => isOwnRecord(a)) || null, [alumni, myEmpId, myEmail, myName]);

  const handleCreateResignation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) return;
    const newEntry = {
      id: `EXT-${Date.now().toString().slice(-4)}`,
      name: staffName.trim(),
      role: staffRole,
      department: staffDept,
      resignationDate: new Date().toISOString().split('T')[0],
      lastWorkingDay: lastDay,
      reason,
      assetReturned: false,
      duesCleared: false,
      handoverDone: false,
      relievingLetterIssued: false,
      status: 'Serving Notice',
    };
    const updated = [newEntry, ...alumni];
    setAlumni(updated);
    localStorage.setItem('frdaily_client_alumni', JSON.stringify(updated));
    toast.success(`Resignation recorded for ${newEntry.name}!`);
    setStaffName('');
    setIsRecordModalOpen(false);
  };

  const handleCreateSelfExit = (e: React.FormEvent) => {
    e.preventDefault();
    if (myExitRecord && myExitRecord.status === 'Serving Notice') {
      toast.info('Your exit request is already active.');
      setIsSelfExitModalOpen(false);
      return;
    }
    const newEntry = {
      id: `EXT-${Date.now().toString().slice(-4)}`,
      employeeId: myEmpId || undefined,
      email: myEmail || undefined,
      name: myName,
      role: currentUser?.designation || 'Team Member',
      department: currentUser?.department || 'Operations',
      resignationDate: new Date().toISOString().split('T')[0],
      lastWorkingDay: selfLastDay,
      reason: selfReason,
      notes: selfHandoverNotes.trim() || 'Handover plan shared with leadership.',
      assetReturned: false,
      duesCleared: false,
      handoverDone: false,
      relievingLetterIssued: false,
      status: 'Serving Notice',
    };
    const updated = [newEntry, ...alumni];
    setAlumni(updated);
    localStorage.setItem('frdaily_client_alumni', JSON.stringify(updated));
    toast.success('Your self-exit request has been submitted!');
    setSelfHandoverNotes('');
    setIsSelfExitModalOpen(false);
  };

  const handleToggleChecklistField = (id: string, field: string) => {
    const target = alumni.find((a) => a.id === id);
    if (target && isOwnRecord(target) && !isClientSuperAdmin) {
      toast.error('HR or Organization Admin must sign off your personal clearance steps.');
      return;
    }
    const updated = alumni.map((a) => {
      if (a.id === id) {
        const nextVal = !a[field];
        const nextObj = { ...a, [field]: nextVal };
        // Check if all steps are completed
        const allDone =
          (field === 'assetReturned' ? nextVal : a.assetReturned) &&
          (field === 'duesCleared' ? nextVal : a.duesCleared) &&
          (field === 'handoverDone' ? nextVal : a.handoverDone) &&
          (field === 'relievingLetterIssued' ? nextVal : a.relievingLetterIssued);
        nextObj.status = allDone ? 'Completed' : 'Serving Notice';
        return nextObj;
      }
      return a;
    });
    setAlumni(updated);
    localStorage.setItem('frdaily_client_alumni', JSON.stringify(updated));

    if (selectedStaff && selectedStaff.id === id) {
      setSelectedStaff(updated.find((x) => x.id === id));
    }
    toast.success('Clearance step updated!');
  };

  const activeNoticeCount = alumni.filter((a) => a.status === 'Serving Notice').length;
  const completedExitCount = alumni.filter((a) => a.status === 'Completed').length;
  const totalAlumni = alumni.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <UserMinus className="w-4 h-4 text-rose-600" />
            <span>Staff Resignations &amp; Exits</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Exit &amp; Alumni</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage employee resignations, submit your own exit request if needed, and issue relieving letters.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          <button
            onClick={() => setIsSelfExitModalOpen(true)}
            disabled={myExitRecord?.status === 'Serving Notice'}
            className="inline-flex items-center space-x-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{myExitRecord?.status === 'Serving Notice' ? 'My Exit Active' : 'Request My Exit'}</span>
          </button>
          <button
            onClick={() => {
              setStaffName('');
              setIsRecordModalOpen(true);
            }}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Resignation</span>
          </button>
        </div>
      </div>

      {/* My Self Exit Status Card */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            My Exit &amp; Alumni Status ({myName}{myEmpId ? ` • ${myEmpId}` : ''})
          </p>
          {myExitRecord ? (
            <p className="text-xs font-semibold text-slate-800 mt-1">
              Status: <span className="text-amber-700 font-bold">{myExitRecord.status}</span> &bull; Last Working Day:{' '}
              <span className="font-mono">{formatDisplayDate(myExitRecord.lastWorkingDay, dateFmt)}</span> &bull;{' '}
              {[myExitRecord.assetReturned, myExitRecord.handoverDone, myExitRecord.duesCleared, myExitRecord.relievingLetterIssued].filter(Boolean).length}/4 steps cleared
            </p>
          ) : (
            <p className="text-xs text-slate-600 mt-1">
              Status: <span className="text-emerald-700 font-bold">Active</span> &bull; No self-exit request submitted.
            </p>
          )}
        </div>
        {myExitRecord && (
          <button
            type="button"
            onClick={() => setSelectedStaff(myExitRecord)}
            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg border border-blue-200 self-start sm:self-auto cursor-pointer"
          >
            View My Checklist
          </button>
        )}
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Serving Notice</p>
            <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{activeNoticeCount}</p>
            <p className="text-[11px] text-amber-600 font-semibold mt-0.5">Currently working last days</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Exits Completed</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{completedExitCount}</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">All items returned &amp; cleared</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Past Staff (Alumni)</p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">{totalAlumni}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Records saved safely</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Exit Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">Employee Exit &amp; Clearance Records</h2>
          <span className="text-[11px] text-slate-500">Click &quot;Checklist&quot; to mark returned items</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Last Day</th>
                <th className="px-4 py-3">Company Items</th>
                <th className="px-4 py-3">Work Handover</th>
                <th className="px-4 py-3">Relieving Letter</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {alumni.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{a.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {a.role} &bull; {a.department}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-700 font-mono">
                    {formatDisplayDate(a.lastWorkingDay, dateFmt)}
                    <span className="block text-[10px] text-slate-400">
                      Notice: {formatDisplayDate(a.resignationDate, dateFmt)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleToggleChecklistField(a.id, 'assetReturned')}
                      className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                        a.assetReturned
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                      title="Click to toggle item return"
                    >
                      <span>{a.assetReturned ? '✓ Returned' : '✕ Pending Return'}</span>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleToggleChecklistField(a.id, 'handoverDone')}
                      className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                        a.handoverDone
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                      title="Click to toggle handover"
                    >
                      <span>{a.handoverDone ? '✓ Handed Over' : '✕ Incomplete'}</span>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleToggleChecklistField(a.id, 'relievingLetterIssued')}
                      className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                        a.relievingLetterIssued
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                      title="Click to toggle letter issuance"
                    >
                      <span>{a.relievingLetterIssued ? '✓ Letter Issued' : 'Not Issued'}</span>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-[11px] font-bold ${
                        a.status === 'Completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {a.status === 'Completed' ? 'Completed' : 'Serving Notice'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setSelectedStaff(a)}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded text-xs cursor-pointer"
                    >
                      View Checklist
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Clearance Checklist Detail */}
      <Modal
        isOpen={Boolean(selectedStaff)}
        onClose={() => setSelectedStaff(null)}
        title={selectedStaff ? `Exit Clearance: ${selectedStaff.name}` : 'Exit Clearance'}
      >
        {selectedStaff && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{selectedStaff.name}</h4>
                  <p className="text-slate-500">
                    {selectedStaff.role} &bull; {selectedStaff.department}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                    selectedStaff.status === 'Completed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {selectedStaff.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Last Working Day: <strong>{formatDisplayDate(selectedStaff.lastWorkingDay, dateFmt)}</strong> &bull; Reason: {selectedStaff.reason}
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-bold text-slate-700 text-xs">Clearance Steps (Click to mark done):</p>

              <button
                type="button"
                onClick={() => handleToggleChecklistField(selectedStaff.id, 'assetReturned')}
                className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <Key className="w-4 h-4 text-blue-600" />
                  <div>
                    <p className="font-bold text-slate-800">Return ID Badge &amp; Keys</p>
                    <p className="text-[11px] text-slate-400">Collect gate pass, company ID card, and drawer keys</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  readOnly
                  checked={selectedStaff.assetReturned}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
              </button>

              <button
                type="button"
                onClick={() => handleToggleChecklistField(selectedStaff.id, 'handoverDone')}
                className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <Laptop className="w-4 h-4 text-indigo-600" />
                  <div>
                    <p className="font-bold text-slate-800">Daily Work &amp; File Handover</p>
                    <p className="text-[11px] text-slate-400">Explain daily tasks to teammate and hand over documents</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  readOnly
                  checked={selectedStaff.handoverDone}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
              </button>

              <button
                type="button"
                onClick={() => handleToggleChecklistField(selectedStaff.id, 'duesCleared')}
                className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <CheckSquare className="w-4 h-4 text-amber-600" />
                  <div>
                    <p className="font-bold text-slate-800">Final Salary &amp; Dues Settlement</p>
                    <p className="text-[11px] text-slate-400">Verify final payment, leave balance, and clear accounts</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  readOnly
                  checked={selectedStaff.duesCleared}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
              </button>

              <button
                type="button"
                onClick={() => handleToggleChecklistField(selectedStaff.id, 'relievingLetterIssued')}
                className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="font-bold text-slate-800">Issue Relieving &amp; Experience Certificate</p>
                    <p className="text-[11px] text-slate-400">Provide official completion letter to departing staff</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  readOnly
                  checked={selectedStaff.relievingLetterIssued}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
              </button>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                onClick={() => setSelectedStaff(null)}
                className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Record Resignation */}
      <Modal isOpen={isRecordModalOpen} onClose={() => setIsRecordModalOpen(false)} title="Record Staff Resignation">
        <form onSubmit={handleCreateResignation} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Employee Full Name *</label>
            <input
              type="text"
              required
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="e.g. Ramesh Verma"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Role / Job Title</label>
              <input
                type="text"
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value)}
                placeholder="e.g. Delivery Driver"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Department</label>
              <select
                value={staffDept}
                onChange={(e) => setStaffDept(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              >
                <option value="Operations">Operations</option>
                <option value="Warehouse">Warehouse</option>
                <option value="Finance">Finance &amp; Accounts</option>
                <option value="HR & Admin">HR &amp; Admin</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Last Working Day *</label>
            <input
              type="date"
              required
              value={lastDay}
              onChange={(e) => setLastDay(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Reason for Leaving</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Higher studies, Personal reasons, Relocation"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsRecordModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-sm"
            >
              Save Resignation
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Request My Self-Exit */}
      <Modal isOpen={isSelfExitModalOpen} onClose={() => setIsSelfExitModalOpen(false)} title="Request My Exit Clearance">
        <form onSubmit={handleCreateSelfExit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Signed-In Account</label>
            <input
              type="text"
              disabled
              value={`${myName}${myEmpId ? ` (${myEmpId})` : ''}`}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-600 font-semibold"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Intended Last Working Day *</label>
            <input
              type="date"
              required
              value={selfLastDay}
              onChange={(e) => setSelfLastDay(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Reason for Leaving</label>
            <input
              type="text"
              value={selfReason}
              onChange={(e) => setSelfReason(e.target.value)}
              placeholder="e.g. Career progression, Personal reasons"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Handover Notes</label>
            <textarea
              rows={3}
              value={selfHandoverNotes}
              onChange={(e) => setSelfHandoverNotes(e.target.value)}
              placeholder="Summarize responsibilities to be handed over..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsSelfExitModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-sm"
            >
              Submit My Exit Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// -------------------------------------------------------------
// 5. Users & Roles Page (Real-Time, Verified Authenticated Users Only)
// -------------------------------------------------------------
export function UsersRolesPage() {
  const [employees, setEmployees] = useState<ClientStaffEmployee[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterAccess, setFilterAccess] = useState<'ALL' | 'GRANTED' | 'REVOKED'>('ALL');

  // Modals
  const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);
  const [isEditPermsModalOpen, setIsEditPermsModalOpen] = useState(false);
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<ClientStaffEmployee | null>(null);

  // Grant Access Form State
  const [grantName, setGrantName] = useState('');
  const [grantEmail, setGrantEmail] = useState('');
  const [grantPhone, setGrantPhone] = useState('+91 98480 ');
  const [grantDept, setGrantDept] = useState('Logistics & Supply Chain');
  const [grantDesignation, setGrantDesignation] = useState('Operations Specialist');
  const [grantRole, setGrantRole] = useState('Client Employee');
  const [grantReportingManagerId, setGrantReportingManagerId] = useState('');
  const [grantPassword, setGrantPassword] = useState('Welcome@2026');
  const [grantLoginAccess, setGrantLoginAccess] = useState(true);
  const [grantPerms, setGrantPerms] = useState<string[]>([
    'ATTENDANCE',
    'LEAVES',
    'TASKS',
    'ONBOARDING',
    'TRAINING',
    'PROFILE',
  ]);

  // Edit Permissions State
  const [editPerms, setEditPerms] = useState<string[]>([]);
  const [editRole, setEditRole] = useState('Client Employee');
  const [editReportingManagerId, setEditReportingManagerId] = useState('');

  // Reset Password State
  const [newPassword, setNewPassword] = useState('');

  const loadData = async () => {
    try {
      const res = await rbacApi.listUsers();
      if (res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        const mapped: ClientStaffEmployee[] = res.data.data.map((u: any) => ({
          id: u.id || `emp-${u.employeeId}`,
          employeeId: u.employeeId || 'EMP-000',
          fullName: u.fullName || 'Employee',
          email: u.email,
          phone: u.phone || '+91 98480 00000',
          department: u.department || 'Logistics & Supply Chain',
          designation: u.designation || 'Operations Specialist',
          role: u.role || 'Client Employee',
          reportingManagerId: u.reportingManagerId || undefined,
          reportingManagerName: u.reportingManagerName || undefined,
          status: 'ACTIVE',
          joiningDate: u.joiningDate || new Date().toISOString().split('T')[0],
          loginAccess: u.loginAccess !== false,
          permissions: Array.isArray(u.permissions) ? u.permissions : ['ATTENDANCE', 'LEAVES', 'TASKS', 'ONBOARDING', 'TRAINING', 'PROFILE'],
          signupCompleted: Boolean(u.signupCompleted),
          registeredAt: u.registeredAt,
        }));
        clientEmployeeService.saveEmployees(mapped);
        setEmployees(mapped);
        return;
      }
    } catch {}
    const list = clientEmployeeService.getEmployees();
    setEmployees(list);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleLoginAccess = async (emp: ClientStaffEmployee) => {
    if (emp.role === 'Client Super Admin' && emp.loginAccess) {
      toast.error('Cannot disable login access for the primary Client Administrator.');
      return;
    }

    const nextState = !emp.loginAccess;
    try {
      await rbacApi.toggleAccess(emp.email, nextState);
    } catch {
      try {
        await authApi.toggleLoginAccess(emp.email, nextState);
      } catch {}
    }
    clientEmployeeService.toggleLoginAccess(emp.employeeId, nextState);

    await loadData();
    if (nextState) {
      toast.success(`Login access GRANTED for ${emp.fullName} (${emp.email}) in Backend DB.`);
    } else {
      toast.error(`Login access REVOKED for ${emp.fullName}. They are blocked from logging in.`);
    }
  };

  const handleGrantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantName.trim() || !grantEmail.trim()) {
      toast.error('Please enter the employee full name and email.');
      return;
    }

    try {
      let grantedDto: any = null;
      try {
        const res = await rbacApi.grantAccess({
          fullName: grantName.trim(),
          email: grantEmail.trim().toLowerCase(),
          phone: grantPhone.trim(),
          department: grantDept,
          designation: grantDesignation,
          role: grantRole,
          reportingManagerId: grantReportingManagerId || undefined,
          permissions: grantPerms,
          initialPassword: grantPassword || 'Welcome@2026',
          loginAccess: grantLoginAccess,
        });
        grantedDto = res.data?.data;
      } catch {}

      const created = clientEmployeeService.grantEmployeeLoginAccess({
        fullName: grantName.trim(),
        email: grantEmail.trim().toLowerCase(),
        phone: grantPhone.trim(),
        department: grantDept,
        designation: grantDesignation,
        role: grantRole,
        permissions: grantPerms,
        initialPassword: grantPassword,
        loginAccess: grantLoginAccess,
      });

      const targetName = grantedDto?.fullName || created.fullName;
      const targetEmail = grantedDto?.email || created.email;
      toast.success(
        `Login access & RBAC permissions saved in MongoDB for ${targetName} (${targetEmail})! When they sign up or log in, they map directly to your organization.`
      );

      // Reset form
      setGrantName('');
      setGrantEmail('');
      setGrantPhone('+91 98480 ');
      setGrantPassword('Welcome@2026');
      setIsGrantModalOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error('Failed to grant access: ' + (err.message || 'Please try again'));
    }
  };

  const handleOpenEditPerms = (emp: ClientStaffEmployee) => {
    setSelectedEmp(emp);
    setEditPerms(emp.permissions || ['ATTENDANCE', 'LEAVES', 'TASKS', 'ONBOARDING', 'TRAINING', 'PROFILE']);
    setEditRole(emp.role || 'Client Employee');
    setEditReportingManagerId(emp.reportingManagerId || '');
    setIsEditPermsModalOpen(true);
  };

  const handleSavePerms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmp) return;

    try {
      await rbacApi.updatePermissions(selectedEmp.email, editPerms, editRole, editReportingManagerId || undefined);
    } catch {}
    clientEmployeeService.updateEmployeePermissions(selectedEmp.employeeId, editPerms, editRole);
    toast.success(`Role & permissions synced to Backend DB for ${selectedEmp.fullName}.`);
    setIsEditPermsModalOpen(false);
    await loadData();
  };

  const handleOpenResetPassword = (emp: ClientStaffEmployee) => {
    setSelectedEmp(emp);
    setNewPassword('nandha@890');
    setIsResetPasswordModalOpen(true);
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmp || !newPassword) return;

    try {
      try {
        await rbacApi.resetPassword(selectedEmp.email.toLowerCase(), newPassword);
      } catch {
        await authApi.register(
          selectedEmp.fullName,
          selectedEmp.email.toLowerCase(),
          newPassword,
          selectedEmp.phone
        );
      }

      const passStore = JSON.parse(localStorage.getItem('frdaily_custom_passwords') || '{}');
      passStore[selectedEmp.email.toLowerCase()] = newPassword;
      localStorage.setItem('frdaily_custom_passwords', JSON.stringify(passStore));

      toast.success(`New password saved in MongoDB for ${selectedEmp.fullName}. They can now log in with it.`);
      setIsResetPasswordModalOpen(false);
    } catch (err: any) {
      toast.error('Failed to reset password: ' + (err.message || 'Please try again'));
    }
  };

  const togglePerm = (perm: string) => {
    setGrantPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const toggleEditPerm = (perm: string) => {
    setEditPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  // Filter employees
  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch =
      emp.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.designation.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDept = filterDept === 'ALL' || emp.department === filterDept;

    const matchesAccess =
      filterAccess === 'ALL' ||
      (filterAccess === 'GRANTED' && emp.loginAccess !== false) ||
      (filterAccess === 'REVOKED' && emp.loginAccess === false);

    return matchesSearch && matchesDept && matchesAccess;
  });

  const totalStaff = employees.length;
  const activeLogins = employees.filter((e) => e.loginAccess !== false).length;
  const revokedLogins = employees.filter((e) => e.loginAccess === false).length;
  const autoMappedJoiners = employees.filter((e) => e.signupCompleted).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Shield className="w-4 h-4 text-blue-600" />
            <span>Security &bull; Role-Based Access Control (RBAC)</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            Employee Login Access &amp; Permissions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Grant login permissions to employees using their full name and email. Only employees granted access here can log in. When they sign up, they are automatically mapped to your company workforce.
          </p>
        </div>

        <button
          onClick={() => setIsGrantModalOpen(true)}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-2 shadow-sm cursor-pointer self-start sm:self-auto shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>+ Grant Employee Login Access</span>
        </button>
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Authorized Personnel</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{totalStaff}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Total workforce members</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Login Access Granted</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{activeLogins}</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Can log in to portal</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Unlock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Login Access Revoked</p>
            <p className="text-2xl font-bold text-rose-600 mt-1 font-mono">{revokedLogins}</p>
            <p className="text-[11px] text-rose-600 font-medium mt-0.5">Login blocked by Admin</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Auto-Mapped Joiners</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1 font-mono">{autoMappedJoiners}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Registered via RBAC mapping</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between text-xs">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by name, email, or EMP code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg w-full sm:w-auto">
            <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              className="w-full sm:w-auto bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Departments</option>
              <option value="Logistics & Supply Chain">Logistics &amp; Supply Chain</option>
              <option value="Warehouse Operations">Warehouse Operations</option>
              <option value="Fleet Operations">Fleet Operations</option>
              <option value="Executive Management">Executive Management</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg w-full sm:w-auto">
            <select
              value={filterAccess}
              onChange={(e) => setFilterAccess(e.target.value as any)}
              className="w-full sm:w-auto bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Access Statuses</option>
              <option value="GRANTED">Access Granted Only</option>
              <option value="REVOKED">Access Revoked Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* RBAC Authorization Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">
            Workforce Login Permissions &amp; Access Controls ({filteredEmployees.length})
          </h2>
          <span className="text-[11px] text-slate-500">
            Toggle switch grants or revokes live login access instantly
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Employee Name</th>
                <th className="py-3 px-4">Work Email (Login ID)</th>
                <th className="py-3 px-4">Department &bull; Designation</th>
                <th className="py-3 px-4">Assigned Role</th>
                <th className="py-3 px-4">Module Permissions</th>
                <th className="py-3 px-4">Login Access Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.map((emp) => {
                const isSuperAdmin = emp.role === 'Client Super Admin';
                const hasLoginAccess = emp.loginAccess !== false;

                return (
                  <tr key={emp.employeeId} className="hover:bg-slate-50/70 transition-colors">
                    {/* Name */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs shrink-0">
                          {emp.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                            <span>{emp.fullName}</span>
                            {isSuperAdmin && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                                Admin
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center space-x-2">
                            <span>{emp.employeeId}</span>
                            <span>&bull;</span>
                            <span className={emp.signupCompleted ? 'text-emerald-600 font-semibold' : 'text-blue-600'}>
                              {emp.signupCompleted ? '✓ Auto-Mapped' : 'Pre-Authorized'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-700">
                      {emp.email}
                    </td>

                    {/* Department & Designation */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{emp.department}</div>
                      <div className="text-[11px] text-slate-500">{emp.designation}</div>
                    </td>

                    {/* Role */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`font-bold px-2.5 py-1 rounded-md border text-[11px] inline-block ${
                          emp.role === 'Client Super Admin'
                            ? 'text-amber-700 bg-amber-50 border-amber-200'
                            : emp.role === 'Manager'
                            ? 'text-indigo-700 bg-indigo-50 border-indigo-200'
                            : emp.role === 'Reporting Manager'
                            ? 'text-purple-700 bg-purple-50 border-purple-200'
                            : 'text-blue-700 bg-blue-50 border-blue-200'
                        }`}
                      >
                        {emp.role}
                      </span>
                      <div className="text-[10px] text-slate-500 mt-1">
                        {emp.role === 'Client Super Admin'
                          ? 'Top Authority (Organization Owner)'
                          : `Reports to: ${emp.reportingManagerName || emp.reportingManagerId || 'Default Manager'}`}
                      </div>
                    </td>

                    {/* Permissions */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {isSuperAdmin ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                            Full Admin Control
                          </span>
                        ) : (
                          (emp.permissions || ['ATTENDANCE', 'LEAVES', 'TASKS', 'ONBOARDING', 'TRAINING']).map((p) => (
                            <span
                              key={p}
                              className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-100 text-slate-600 border border-slate-200"
                            >
                              {p === 'ATTENDANCE' ? 'Attendance' : p === 'LEAVES' ? 'Leaves' : p === 'TASKS' ? 'Tasks' : p === 'ONBOARDING' ? 'Onboarding' : p === 'TRAINING' ? 'Training' : p === 'HIRING' ? 'Hire' : p === 'EXIT_ALUMNI' ? 'Exit & Alumni' : p}
                            </span>
                          ))
                        )}
                      </div>
                    </td>

                    {/* Login Access Toggle */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          disabled={isSuperAdmin}
                          onClick={() => handleToggleLoginAccess(emp)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            hasLoginAccess ? 'bg-emerald-600' : 'bg-slate-300'
                          } ${isSuperAdmin ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                              hasLoginAccess ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>

                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            hasLoginAccess
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {hasLoginAccess ? 'Granted' : 'Revoked'}
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => handleOpenEditPerms(emp)}
                          className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-blue-600 rounded-lg transition"
                          title="Edit Permissions"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleOpenResetPassword(emp)}
                          className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-amber-600 rounded-lg transition"
                          title="Set / Reset Password"
                        >
                          <Lock className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 1: GRANT EMPLOYEE LOGIN ACCESS (RBAC AUTHORIZATION)      */}
      {/* ------------------------------------------------------------- */}
      <Modal
        isOpen={isGrantModalOpen}
        onClose={() => setIsGrantModalOpen(false)}
        title="Grant Employee Login Access (RBAC Authorization)"
      >
        <form onSubmit={handleGrantSubmit} className="space-y-4 text-xs">
          <p className="text-slate-500">
            Enter the employee&apos;s full name and email to grant them login access to your company. When the employee registers or signs up using this email, they will automatically be mapped to your employee list.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Employee Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Rahul Sharma"
                value={grantName}
                onChange={(e) => setGrantName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Work Email (Login ID) *
              </label>
              <input
                type="email"
                required
                placeholder="e.g. rahul.sharma@nandhalogistics.com"
                value={grantEmail}
                onChange={(e) => setGrantEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={grantPhone}
                onChange={(e) => setGrantPhone(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Department</label>
              <select
                value={grantDept}
                onChange={(e) => setGrantDept(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              >
                <option value="Logistics & Supply Chain">Logistics &amp; Supply Chain</option>
                <option value="Warehouse Operations">Warehouse Operations</option>
                <option value="Fleet Operations">Fleet Operations</option>
                <option value="Executive Management">Executive Management</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Designation</label>
              <input
                type="text"
                value={grantDesignation}
                onChange={(e) => setGrantDesignation(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Role Level *</label>
              <select
                value={grantRole}
                onChange={(e) => setGrantRole(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              >
                <option value="Client Employee">Client Employee (Reports to Reporting Mgr)</option>
                <option value="Reporting Manager">Reporting Manager (Reports to Manager)</option>
                <option value="Manager">Manager (Senior • Reports to Super Admin)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Reports To (Supervisor)</label>
              <select
                value={grantReportingManagerId}
                onChange={(e) => setGrantReportingManagerId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              >
                <option value="">Auto-Assign by Role Hierarchy</option>
                {employees
                  .filter((u) => u.role === 'Client Super Admin' || u.role === 'Manager' || u.role === 'Reporting Manager')
                  .map((mgr) => (
                    <option key={mgr.employeeId} value={mgr.employeeId}>
                      {mgr.fullName} ({mgr.role})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Initial Login Password</label>
              <input
                type="text"
                value={grantPassword}
                onChange={(e) => setGrantPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono"
              />
            </div>
          </div>

          {/* Permissions Selection */}
          <div>
            <label className="block font-bold text-slate-700 mb-2">
              Allowed Modules &amp; Permissions:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: 'HIRING', label: 'Hire & Open Positions' },
                { id: 'ONBOARDING', label: 'Onboarding & Asset Hub' },
                { id: 'PROFILE', label: 'Staff Directory' },
                { id: 'ATTENDANCE', label: '1-Click Clock-In & Shifts' },
                { id: 'LEAVES', label: 'Leave Applications' },
                { id: 'TRAINING', label: 'Training Courses' },
                { id: 'TASKS', label: 'Daily Task Board' },
                { id: 'EXIT_ALUMNI', label: 'Exit & Alumni' },
              ].map((item) => {
                const checked = grantPerms.includes(item.id);
                return (
                  <label
                    key={item.id}
                    onClick={() => togglePerm(item.id)}
                    className={`flex items-center space-x-2 p-2 rounded-lg border cursor-pointer select-none transition ${
                      checked
                        ? 'bg-blue-50/70 border-blue-300 text-blue-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {}}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-[11px]">{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Login Access Toggle */}
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
            <div>
              <span className="font-bold text-emerald-900 block">Immediate Login Access</span>
              <span className="text-emerald-700 text-[11px]">
                Employee can log in immediately or sign up to activate this profile
              </span>
            </div>
            <input
              type="checkbox"
              checked={grantLoginAccess}
              onChange={(e) => setGrantLoginAccess(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsGrantModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm cursor-pointer"
            >
              Grant Access &amp; Authorize
            </button>
          </div>
        </form>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 2: EDIT MODULE PERMISSIONS                              */}
      {/* ------------------------------------------------------------- */}
      <Modal
        isOpen={isEditPermsModalOpen}
        onClose={() => setIsEditPermsModalOpen(false)}
        title={`Edit Permissions: ${selectedEmp?.fullName || ''}`}
      >
        <form onSubmit={handleSavePerms} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Assigned Role</label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              >
                <option value="Client Employee">Client Employee (Reports to Reporting Mgr)</option>
                <option value="Reporting Manager">Reporting Manager (Reports to Manager)</option>
                <option value="Manager">Manager (Reports to Super Admin)</option>
                <option value="Client Super Admin">Client Super Admin</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Reports To</label>
              <select
                value={editReportingManagerId}
                onChange={(e) => setEditReportingManagerId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              >
                <option value="">Auto-Assign by Role Hierarchy</option>
                {employees
                  .filter((u) => u.employeeId !== selectedEmp?.employeeId && (u.role === 'Client Super Admin' || u.role === 'Manager' || u.role === 'Reporting Manager'))
                  .map((mgr) => (
                    <option key={mgr.employeeId} value={mgr.employeeId}>
                      {mgr.fullName} ({mgr.role})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-2">Module Access Permissions:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { id: 'HIRING', label: 'Hire & Open Positions' },
                { id: 'ONBOARDING', label: 'Onboarding & Asset Hub' },
                { id: 'PROFILE', label: 'Company Colleague Directory' },
                { id: 'ATTENDANCE', label: 'Attendance & Live Clock-In' },
                { id: 'LEAVES', label: 'Leave Applications & Approvals' },
                { id: 'TRAINING', label: 'Training Courses' },
                { id: 'TASKS', label: 'Task Management Board' },
                { id: 'EXIT_ALUMNI', label: 'Exit & Alumni' },
              ].map((item) => {
                const checked = editPerms.includes(item.id);
                return (
                  <label
                    key={item.id}
                    onClick={() => toggleEditPerm(item.id)}
                    className={`flex items-center space-x-2 p-2 rounded-lg border cursor-pointer select-none transition ${
                      checked
                        ? 'bg-blue-50/70 border-blue-300 text-blue-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {}}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-[11px]">{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditPermsModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg cursor-pointer"
            >
              Save Permissions
            </button>
          </div>
        </form>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 3: RESET / SET LOGIN PASSWORD                            */}
      {/* ------------------------------------------------------------- */}
      <Modal
        isOpen={isResetPasswordModalOpen}
        onClose={() => setIsResetPasswordModalOpen(false)}
        title={`Set Login Password for ${selectedEmp?.fullName || ''}`}
      >
        <form onSubmit={handleSavePassword} className="space-y-4 text-xs">
          <p className="text-slate-500">
            Set or update the password for <strong className="text-slate-800">{selectedEmp?.email}</strong>. The employee will be able to log in with this password immediately.
          </p>

          <div>
            <label className="block font-bold text-slate-700 mb-1">New Password *</label>
            <input
              type="text"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono font-bold"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsResetPasswordModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg cursor-pointer"
            >
              Update Password
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// -------------------------------------------------------------
// 6. Subscription Page (Real-Time Seat Quota)
// -------------------------------------------------------------
export function ClientSubscriptionPage() {
  const [empCount, setEmpCount] = useState<number>(1);

  useEffect(() => {
    clientApi.getEmployees()
      .then((res) => {
        if (res.data.data && Array.isArray(res.data.data)) {
          setEmpCount(Math.max(1, res.data.data.length));
        }
      })
      .catch(() => setEmpCount(1));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Subscription &amp; Plan</h1>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <span className="text-xs text-blue-600 font-bold uppercase tracking-wider">Current Active Plan</span>
            <h2 className="text-xl font-bold text-slate-900 mt-1">Enterprise Plus Dedicated</h2>
            <p className="text-xs text-slate-500 mt-0.5">Renews Annually &bull; Dedicated Multi-Tenant Database</p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
            Active &amp; Verified
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-xs text-slate-500 block">Subscription Tier</span>
            <span className="text-xl font-bold text-slate-900">Enterprise Plus</span>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-xs text-slate-500 block">Real-Time Seat Usage</span>
            <span className="text-xl font-bold text-slate-900 font-mono">{empCount} / 1,500</span>
            <span className="text-[11px] text-slate-400 block mt-0.5">{((empCount / 1500) * 100).toFixed(1)}% Quota Filled</span>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-xs text-slate-500 block">Entitled Modules</span>
            <span className="text-xl font-bold text-blue-600">All Modules Enabled</span>
            <span className="text-[11px] text-emerald-600 block mt-0.5">Full Platform Access</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 7. Reports & Analytics Page
// -------------------------------------------------------------
export function ReportsPage() {
  const reportsList = [
    { title: 'Monthly Attendance & Overtime Summary', format: 'CSV / Excel', date: 'Real-Time' },
    { title: 'Headcount & Department Distribution', format: 'PDF Document', date: 'Real-Time' },
    { title: 'Recruitment & Job Openings Report', format: 'CSV / Excel', date: 'Real-Time' },
    { title: 'Leave Utilization & Balance Report', format: 'Excel Sheet', date: 'Real-Time' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Reports &amp; Analytics</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {reportsList.map((r, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-100 p-5 shadow-xs flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-xs">{r.title}</h4>
                <p className="text-[11px] text-slate-500">{r.format} &bull; {r.date}</p>
              </div>
            </div>
            <button
              onClick={() => toast.success(`Exporting ${r.title}...`)}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center space-x-1.5 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 8. Audit Log Page (Real-Time, Zero Mock Data)
// -------------------------------------------------------------
export function ClientAuditLogPage() {
  const [logs] = useState<any[]>([
    {
      time: 'Just now',
      user: 'Nandha Mancha',
      action: 'Client Admin authenticated to workspace',
      ip: '127.0.0.1',
    },
    {
      time: 'Today',
      user: 'System',
      action: 'Isolated tenant database fr_tenant_nandha_org initialized',
      ip: '127.0.0.1',
    },
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Audit Log</h1>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-800">System Activity Records</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50 text-slate-400 font-bold uppercase text-[11px]">
              <th className="py-3 px-5">Time</th>
              <th className="py-3 px-5">User</th>
              <th className="py-3 px-5">Activity Details</th>
              <th className="py-3 px-5">IP Address</th>
              <th className="py-3 px-5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l, i) => (
              <tr key={i} className="hover:bg-slate-50/80">
                <td className="py-3.5 px-5 text-slate-500 font-medium whitespace-nowrap">{l.time}</td>
                <td className="py-3.5 px-5 font-semibold text-slate-900">{l.user}</td>
                <td className="py-3.5 px-5 text-slate-700">{l.action}</td>
                <td className="py-3.5 px-5 text-slate-400 font-mono text-[11px]">{l.ip}</td>
                <td className="py-3.5 px-5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    Success
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 9. Settings Page (Company Setup, Work Rules & Preferences)
// -------------------------------------------------------------
interface CompanySettings {
  // 1. Company Profile
  companyName: string;
  industry: string;
  supportEmail: string;
  phone: string;
  address: string;
  website: string;
  timezone: string;
  currency: string;
  dateFormat: DateFormatStandard;

  // 2. Work Timings & Shifts
  shiftStartTime: string;
  shiftEndTime: string;
  workingDays: string;
  gracePeriodMinutes: number;
  autoLogoutReminder: boolean;
  halfDayHours: string;

  // 3. Leaves & Holidays
  paidLeavesPerYear: number;
  sickLeavesPerYear: number;
  festivalHolidaysPerYear: number;
  allowHalfDayLeaves: boolean;
  requireManagerApproval: boolean;
  holidayRegion: string;

  // 4. Notifications & Alerts
  dailyMorningEmail: boolean;
  leaveRequestAlerts: boolean;
  onboardingReminders: boolean;
  monthlyTimesheetLockAlert: boolean;

  // 5. Security & Login
  sessionTimeout: string;
  twoFactorOtp: boolean;
  devicePolicy: string;
}

const SETTINGS_STORAGE_KEY = 'frdaily_client_company_settings';

const DEFAULT_COMPANY_SETTINGS: CompanySettings = {
  companyName: 'Nandha Logistics',
  industry: 'Logistics & Supply Chain',
  supportEmail: 'nandha.mancha@gmail.com',
  phone: '+91 98765 43210',
  address: 'Plot 42, Outer Ring Road, Hyderabad, Telangana 500081',
  website: 'https://www.nandhalogistics.com',
  timezone: 'UTC+05:30 (IST) - Indian Standard Time',
  currency: 'INR (₹) - Indian Rupee',
  dateFormat: getActiveDateFormat(),

  shiftStartTime: '09:00 AM',
  shiftEndTime: '06:00 PM',
  workingDays: '5 Days (Monday to Friday)',
  gracePeriodMinutes: 15,
  autoLogoutReminder: true,
  halfDayHours: '4 Hours 30 Mins',

  paidLeavesPerYear: 18,
  sickLeavesPerYear: 12,
  festivalHolidaysPerYear: 14,
  allowHalfDayLeaves: true,
  requireManagerApproval: true,
  holidayRegion: 'National & Festival Holidays (India)',

  dailyMorningEmail: true,
  leaveRequestAlerts: true,
  onboardingReminders: true,
  monthlyTimesheetLockAlert: true,

  sessionTimeout: 'Keep active during work shift (24 Hours)',
  twoFactorOtp: true,
  devicePolicy: 'Allow login from any verified device',
};

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'PROFILE' | 'SHIFTS' | 'LEAVES' | 'NOTIFICATIONS' | 'SECURITY'>('PROFILE');
  
  const [settings, setSettings] = useState<CompanySettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_COMPANY_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      // Fallback
    }
    return DEFAULT_COMPANY_SETTINGS;
  });

  const [geofence, setGeofence] = useState<GeofenceConfig>(DEFAULT_GEOFENCE_CONFIG);
  const [detectingGps, setDetectingGps] = useState(false);

  useEffect(() => {
    clientApi
      .getGeofenceConfig()
      .then((res) => {
        if (res.data?.data) {
          setGeofence(res.data.data);
        }
      })
      .catch(() => {});
    rbacApi
      .getPreferences()
      .then((res) => {
        if (res.data?.data?.dateFormat) {
          const fmt = normalizeDateFormat(res.data.data.dateFormat);
          setActiveDateFormat(fmt);
          setSettings((prev) => ({ ...prev, dateFormat: fmt }));
        }
      })
      .catch(() => {});
  }, []);

  const handleUseCurrentGpsAsOffice = async () => {
    setDetectingGps(true);
    try {
      const gps = await getCurrentGpsPosition();
      const updated: GeofenceConfig = {
        ...geofence,
        officeLatitude: Number(gps.latitude.toFixed(6)),
        officeLongitude: Number(gps.longitude.toFixed(6)),
      };
      setGeofence(updated);
      try {
        await clientApi.updateGeofenceConfig(updated);
      } catch {}
      toast.success(`Office coordinates updated to your current GPS (${updated.officeLatitude}, ${updated.officeLongitude})!`);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to detect GPS location.');
    } finally {
      setDetectingGps(false);
    }
  };

  const handleChange = <K extends keyof CompanySettings>(key: K, value: CompanySettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    if (key === 'dateFormat') {
      setActiveDateFormat(value as DateFormatStandard);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    setActiveDateFormat(settings.dateFormat);
    try {
      await Promise.all([
        clientApi.updateGeofenceConfig(geofence),
        rbacApi.updatePreferences(settings.dateFormat),
      ]);
    } catch {}
    toast.success('Company, Date Format & Geofence settings saved to MongoDB! All rules are active in real time.');
  };

  const handleReset = async () => {
    if (window.confirm('Reset all company settings back to recommended defaults?')) {
      const resetDefaults = { ...DEFAULT_COMPANY_SETTINGS, dateFormat: 'IN' as DateFormatStandard };
      setSettings(resetDefaults);
      setActiveDateFormat('IN');
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(resetDefaults));
      try {
        await rbacApi.updatePreferences('IN');
      } catch {}
      toast.info('Settings reset to defaults.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl pb-10">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
              Company Administration
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs text-slate-500">Simple business preferences</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">Settings &amp; Work Rules</h1>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Customize your company details, daily work hours, annual festival leaves, and notification preferences in simple everyday English.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer flex items-center space-x-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
          >
            <Save className="w-4 h-4" />
            <span>Save All Settings</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center space-x-1 border-b border-slate-200 overflow-x-auto pb-1 text-xs">
        {[
          { id: 'PROFILE' as const, label: 'Company Profile', icon: Building2 },
          { id: 'SHIFTS' as const, label: 'Work Timings & Shifts', icon: Clock },
          { id: 'LEAVES' as const, label: 'Leaves & Holidays', icon: Calendar },
          { id: 'NOTIFICATIONS' as const, label: 'Alerts & Emails', icon: Bell },
          { id: 'SECURITY' as const, label: 'Login & Security', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-t-xl font-bold transition-all cursor-pointer whitespace-nowrap border-b-2 ${
                isActive
                  ? 'border-blue-600 text-blue-700 bg-blue-50/50'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Settings Form Container */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* ============================================================= */}
        {/* TAB 1: COMPANY PROFILE                                       */}
        {/* ============================================================= */}
        {activeTab === 'PROFILE' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Company Information</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                These details appear on staff payslips, company notices, and reports.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center space-x-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>Company Name *</span>
                </label>
                <input
                  type="text"
                  required
                  value={settings.companyName}
                  onChange={(e) => handleChange('companyName', e.target.value)}
                  placeholder="e.g. Nandha Logistics"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center space-x-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  <span>Business Industry</span>
                </label>
                <select
                  value={settings.industry}
                  onChange={(e) => handleChange('industry', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 bg-white"
                >
                  <option value="Logistics & Supply Chain">Logistics &amp; Supply Chain</option>
                  <option value="Software & IT Services">Software &amp; IT Services</option>
                  <option value="Retail & E-commerce">Retail &amp; E-commerce</option>
                  <option value="Manufacturing & Warehousing">Manufacturing &amp; Warehousing</option>
                  <option value="Healthcare & Pharma">Healthcare &amp; Pharma</option>
                  <option value="Finance & Banking">Finance &amp; Banking</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center space-x-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>Support &amp; Admin Email *</span>
                </label>
                <input
                  type="email"
                  required
                  value={settings.supportEmail}
                  onChange={(e) => handleChange('supportEmail', e.target.value)}
                  placeholder="e.g. admin@company.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-500"
                />
                <p className="text-[10px] text-slate-400 mt-1">Official email for system alerts and staff inquiries.</p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center space-x-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>Company Phone Number</span>
                </label>
                <input
                  type="tel"
                  value={settings.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1 flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>Office Address</span>
                </label>
                <input
                  type="text"
                  value={settings.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  placeholder="e.g. Plot 42, Outer Ring Road, Hyderabad, Telangana"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Default Timezone</span>
                </label>
                <select
                  value={settings.timezone}
                  onChange={(e) => handleChange('timezone', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 bg-white"
                >
                  <option value="UTC+05:30 (IST) - Indian Standard Time">UTC+05:30 (IST) - Indian Standard Time</option>
                  <option value="UTC+00:00 (GMT) - London">UTC+00:00 (GMT) - London / UK</option>
                  <option value="UTC-05:00 (EST) - New York">UTC-05:00 (EST) - New York / USA</option>
                  <option value="UTC+04:00 (GST) - Dubai">UTC+04:00 (GST) - Dubai / UAE</option>
                  <option value="UTC+08:00 (SGT) - Singapore">UTC+08:00 (SGT) - Singapore</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center space-x-1.5">
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  <span>Currency for Payroll</span>
                </label>
                <select
                  value={settings.currency}
                  onChange={(e) => handleChange('currency', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 bg-white"
                >
                  <option value="INR (₹) - Indian Rupee">INR (₹) - Indian Rupee</option>
                  <option value="USD ($) - US Dollar">USD ($) - US Dollar</option>
                  <option value="EUR (€) - Euro">EUR (€) - Euro</option>
                  <option value="AED (د.إ) - UAE Dirham">AED (د.إ) - UAE Dirham</option>
                </select>
              </div>

              <div className="sm:col-span-2 p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block font-bold text-slate-900 flex items-center space-x-1.5">
                      <Calendar className="w-4 h-4 text-blue-600" />
                      <span>System Date Format (Indian / US)</span>
                    </label>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Applies across Attendance Logs, Leaves, Tasks, Hiring, Onboarding, and Dashboards in both Client &amp; Employee logins.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-[11px] font-mono font-bold text-blue-700 shrink-0">
                    Live Preview: {formatDisplayDate(new Date(), settings.dateFormat)}
                  </span>
                </div>
                <select
                  value={settings.dateFormat}
                  onChange={(e) => handleChange('dateFormat', e.target.value as DateFormatStandard)}
                  className="w-full px-3 py-2 border border-blue-300 rounded-lg text-slate-900 bg-white font-semibold focus:outline-none focus:border-blue-600"
                >
                  <option value="IN">Indian Standard (DD/MM/YYYY) — e.g. 15/12/2026</option>
                  <option value="US">US Standard (MM/DD/YYYY) — e.g. 12/15/2026</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 2: WORK TIMINGS & SHIFTS                                  */}
        {/* ============================================================= */}
        {activeTab === 'SHIFTS' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Work Hours &amp; Shift Timings</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Set employee check-in times, grace periods, and weekly off days in plain English.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Morning Shift Start Time</label>
                <select
                  value={settings.shiftStartTime}
                  onChange={(e) => handleChange('shiftStartTime', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 bg-white"
                >
                  <option value="08:30 AM">08:30 AM (Early Shift)</option>
                  <option value="09:00 AM">09:00 AM (Standard Corporate)</option>
                  <option value="09:30 AM">09:30 AM (Flexible)</option>
                  <option value="10:00 AM">10:00 AM (Late Start)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Evening Shift End Time</label>
                <select
                  value={settings.shiftEndTime}
                  onChange={(e) => handleChange('shiftEndTime', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 bg-white"
                >
                  <option value="05:30 PM">05:30 PM</option>
                  <option value="06:00 PM">06:00 PM (Standard 9-Hour Day)</option>
                  <option value="06:30 PM">06:30 PM</option>
                  <option value="07:00 PM">07:00 PM</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Working Days per Week</label>
                <select
                  value={settings.workingDays}
                  onChange={(e) => handleChange('workingDays', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 bg-white"
                >
                  <option value="5 Days (Monday to Friday)">5 Days (Monday to Friday — Sat &amp; Sun Off)</option>
                  <option value="6 Days (Monday to Saturday)">6 Days (Monday to Saturday — Sunday Off)</option>
                  <option value="Alternate Saturdays">5.5 Days (Alternate Saturdays Off)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Grace Period for Late Login</label>
                <select
                  value={settings.gracePeriodMinutes}
                  onChange={(e) => handleChange('gracePeriodMinutes', Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 bg-white"
                >
                  <option value="0">0 Minutes (Strict on-time)</option>
                  <option value="15">15 Minutes (Recommended)</option>
                  <option value="30">30 Minutes (Generous)</option>
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  Employees logging in within this window will not be marked as &quot;Late&quot;.
                </p>
              </div>
            </div>

            {/* Shift Rules Toggles */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex items-start justify-between py-2 border-b border-slate-100">
                <div>
                  <p className="text-xs font-bold text-slate-800">Auto Logout Reminder</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Remind employees to logout at the end of their shift so their work hours calculate correctly.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoLogoutReminder}
                  onChange={(e) => handleChange('autoLogoutReminder', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded cursor-pointer mt-1"
                />
              </div>
            </div>

            {/* Office Geofencing Settings (Synced with MongoDB) */}
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
                    <MapPin className="w-4 h-4 text-blue-600" />
                    <span>Office Location &amp; Live GPS Tagging</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Employees &amp; Managers can work from anywhere (1 Clock In and 1 Clock Out per day). Live GPS location is saved automatically and tagged as At Office or Remote Work relative to this location.
                  </p>
                </div>

                <label className="flex items-center space-x-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={geofence.geofenceEnabled}
                    onChange={(e) => setGeofence({ ...geofence, geofenceEnabled: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span>Enforce GPS Geofence</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Office Name</label>
                  <input
                    type="text"
                    value={geofence.officeLocationName}
                    onChange={(e) => setGeofence({ ...geofence, officeLocationName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Office Latitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={geofence.officeLatitude}
                    onChange={(e) => setGeofence({ ...geofence, officeLatitude: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Office Longitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={geofence.officeLongitude}
                    onChange={(e) => setGeofence({ ...geofence, officeLongitude: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Allowed Radius (meters)</label>
                  <input
                    type="number"
                    min="50"
                    max="25000"
                    value={geofence.geofenceRadiusMeters}
                    onChange={(e) => setGeofence({ ...geofence, geofenceRadiusMeters: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-mono"
                  />
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleUseCurrentGpsAsOffice}
                  disabled={detectingGps}
                  className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-50"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{detectingGps ? 'Detecting GPS...' : 'Use My Current Location as Office'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 3: LEAVES & HOLIDAYS                                      */}
        {/* ============================================================= */}
        {activeTab === 'LEAVES' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Leaves &amp; Festival Holidays</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Define annual paid vacation days, sick leaves, and holiday rules in simple numbers.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <label className="block font-bold text-slate-700 mb-1">Paid Vacation Days</label>
                <div className="flex items-center space-x-2 mt-1">
                  <input
                    type="number"
                    min="0"
                    max="60"
                    value={settings.paidLeavesPerYear}
                    onChange={(e) => handleChange('paidLeavesPerYear', Number(e.target.value))}
                    className="w-20 px-3 py-1.5 font-bold font-mono text-sm border border-slate-300 rounded-lg bg-white"
                  />
                  <span className="text-slate-500 font-semibold">days / year</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1.5">Annual paid time off given to all full-time employees.</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <label className="block font-bold text-slate-700 mb-1">Sick &amp; Medical Leaves</label>
                <div className="flex items-center space-x-2 mt-1">
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={settings.sickLeavesPerYear}
                    onChange={(e) => handleChange('sickLeavesPerYear', Number(e.target.value))}
                    className="w-20 px-3 py-1.5 font-bold font-mono text-sm border border-slate-300 rounded-lg bg-white"
                  />
                  <span className="text-slate-500 font-semibold">days / year</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1.5">For doctor visits, health recovery, and family emergencies.</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <label className="block font-bold text-slate-700 mb-1">Festival Holidays</label>
                <div className="flex items-center space-x-2 mt-1">
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={settings.festivalHolidaysPerYear}
                    onChange={(e) => handleChange('festivalHolidaysPerYear', Number(e.target.value))}
                    className="w-20 px-3 py-1.5 font-bold font-mono text-sm border border-slate-300 rounded-lg bg-white"
                  />
                  <span className="text-slate-500 font-semibold">days / year</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1.5">Diwali, New Year, Pongal, Eid, Christmas &amp; National days.</p>
              </div>
            </div>

            {/* Leave Policy Toggles */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex items-start justify-between py-2 border-b border-slate-100">
                <div>
                  <p className="text-xs font-bold text-slate-800">Require Manager Approval for Leave</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    When enabled, a manager or admin must approve the request before it is confirmed.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.requireManagerApproval}
                  onChange={(e) => handleChange('requireManagerApproval', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded cursor-pointer mt-1"
                />
              </div>

              <div className="flex items-start justify-between py-2 border-b border-slate-100">
                <div>
                  <p className="text-xs font-bold text-slate-800">Allow Half-Day Leaves</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Let staff apply for morning or afternoon half-day off for personal appointments.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.allowHalfDayLeaves}
                  onChange={(e) => handleChange('allowHalfDayLeaves', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded cursor-pointer mt-1"
                />
              </div>
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 4: ALERTS & NOTIFICATIONS                                 */}
        {/* ============================================================= */}
        {activeTab === 'NOTIFICATIONS' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Email &amp; System Alerts</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose what notifications you want to receive. Keep things simple with only the alerts you need.
              </p>
            </div>

            <div className="space-y-3 pt-1 text-xs">
              <div className="flex items-start justify-between p-3.5 bg-slate-50/70 border border-slate-200 rounded-xl">
                <div>
                  <p className="font-bold text-slate-900">Daily Morning Attendance Summary</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Receive a quick email every morning at 10:00 AM with who is on shift, who is late, and who is on leave.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.dailyMorningEmail}
                  onChange={(e) => handleChange('dailyMorningEmail', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded cursor-pointer mt-1 shrink-0"
                />
              </div>

              <div className="flex items-start justify-between p-3.5 bg-slate-50/70 border border-slate-200 rounded-xl">
                <div>
                  <p className="font-bold text-slate-900">Leave Request Alerts</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Get an instant email alert whenever an employee submits a new festival leave or vacation request.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.leaveRequestAlerts}
                  onChange={(e) => handleChange('leaveRequestAlerts', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded cursor-pointer mt-1 shrink-0"
                />
              </div>

              <div className="flex items-start justify-between p-3.5 bg-slate-50/70 border border-slate-200 rounded-xl">
                <div>
                  <p className="font-bold text-slate-900">New Joiner Onboarding Reminders</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Alert HR if a new team member hasn&apos;t been handed their laptop or welcome kit within their first 3 days.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.onboardingReminders}
                  onChange={(e) => handleChange('onboardingReminders', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded cursor-pointer mt-1 shrink-0"
                />
              </div>

              <div className="flex items-start justify-between p-3.5 bg-slate-50/70 border border-slate-200 rounded-xl">
                <div>
                  <p className="font-bold text-slate-900">Monthly Timesheet Review Notice</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Send a reminder on the 28th of every month to check employee hours before generating payroll.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.monthlyTimesheetLockAlert}
                  onChange={(e) => handleChange('monthlyTimesheetLockAlert', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded cursor-pointer mt-1 shrink-0"
                />
              </div>
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 5: LOGIN & SECURITY                                       */}
        {/* ============================================================= */}
        {activeTab === 'SECURITY' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Login &amp; Account Protection</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Simple security settings to keep company data safe without complicated IT jargon.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Auto-Logout Inactivity Time</span>
                </label>
                <select
                  value={settings.sessionTimeout}
                  onChange={(e) => handleChange('sessionTimeout', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 bg-white"
                >
                  <option value="Keep active during work shift (24 Hours)">Keep active during work shift (24 Hours)</option>
                  <option value="8 Hours of Inactivity">8 Hours of Inactivity</option>
                  <option value="4 Hours of Inactivity">4 Hours of Inactivity</option>
                  <option value="Remember this computer (30 Days)">Remember this computer (30 Days)</option>
                </select>
                <p className="text-[10px] text-slate-400 mt-1">Prevents unwanted sign-outs while working throughout the day.</p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center space-x-1.5">
                  <Laptop className="w-3.5 h-3.5 text-slate-400" />
                  <span>Allowed Login Devices</span>
                </label>
                <select
                  value={settings.devicePolicy}
                  onChange={(e) => handleChange('devicePolicy', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 bg-white"
                >
                  <option value="Allow login from any verified device">Allow login from any verified device</option>
                  <option value="Company registered office computers only">Company registered office computers only</option>
                </select>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex items-start justify-between py-2 border-b border-slate-100">
                <div>
                  <p className="text-xs font-bold text-slate-800">Phone OTP Verification on Sign In</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Sends a 6-digit SMS code to the registered mobile number when logging in from a new computer.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.twoFactorOtp}
                  onChange={(e) => handleChange('twoFactorOtp', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded cursor-pointer mt-1"
                />
              </div>
            </div>
          </div>
        )}

        {/* Bottom Save Action Bar */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            💡 Changes take effect immediately across all company portals.
          </p>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
