import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  GraduationCap,
  UserMinus,
  ShieldCheck,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Award,
  CheckSquare,
  Link2,
  Upload,
  FileText,
  Pencil,
  Trash2,
  X,
  Lock,
  Unlock,
  KeyRound,
  Users
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { TrainingMaterialsSection } from '../../../components/common/TrainingMaterialsSection';
import { TrainingAttachment } from '../../../services/api';
import {
  fileToFallbackDataUrl,
  formatAttachmentSize,
  getAttachmentBadge,
  isAllowedTrainingDocument,
  normalizeTrainingUrl
} from '../../../utils/trainingMaterials';
import {
  frEmployeeService,
  FrEmployee,
  FrPerformanceReview,
  FrTrainingCourse,
  FrExitRecord,
  FrTeamAccessEntry
} from '../../../services/frEmployeeService';
import { useDateFormat, formatDisplayDate } from '../../../utils/dateFormat';
import {
  canMonitorFrEmployee,
  getStoredFrUser,
  inferFrRoleFromEmployee,
  normalizeFrRole,
  FrCanonicalRole
} from '../../../utils/frRoleAccess';

const FR_INTERNAL_ROLES = [
  'Finding Roots Manager',
  'Finding Roots HR Manager',
  'Finding Roots Reporting Manager',
  'Finding Roots Employee',
  'Operations Administrator',
  'Technical Support Engineer',
  'Software Developer',
  'Tech Lead / DevOps',
  'QA / Test Engineer',
  'Full Stack Engineer',
];

const FR_PERMISSION_LABELS: { key: string; label: string }[] = [
  { key: 'ATTENDANCE', label: 'Attendance & Shifts' },
  { key: 'LEAVES', label: 'Leave Requests' },
  { key: 'PAYROLL', label: 'Payroll & Payslips' },
  { key: 'TRAINING', label: 'Train & Accelerate' },
  { key: 'POLICIES', label: 'HR Policies' },
  { key: 'TASKS', label: 'Task Management' },
];

// ============================================================================
// 1. FINDING ROOTS PERFORMANCE & APPRAISAL PAGE
// ============================================================================
export const FrPerformancePage: React.FC = () => {
  const dateFmt = useDateFormat();
  const frUser = getStoredFrUser();
  const callerRole = normalizeFrRole(frUser.roles);
  const callerEmpId = frUser.employeeId || 'FR-ADM-01';
  const canEvaluate = callerRole !== 'FR_EMPLOYEE' && callerRole !== 'FR_TECH_LOGIN';

  const [employees, setEmployees] = useState<FrEmployee[]>([]);
  const [reviews, setReviews] = useState<FrPerformanceReview[]>([]);
  const [selectedReview, setSelectedReview] = useState<FrPerformanceReview | null>(null);

  const [editScore, setEditScore] = useState('4.5');
  const [editStatus, setEditStatus] = useState<'Pending Review' | 'Completed'>('Completed');
  const [editPromotion, setEditPromotion] = useState('Keep Same Role');
  const [editFeedback, setEditFeedback] = useState('');

  // Start Appraisal Modal
  const [isAddCycleOpen, setIsAddCycleOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [cycleName, setCycleName] = useState('Q4 2026 Appraisal');
  const [initialScore, setInitialScore] = useState('4.5');

  const loadData = () => {
    const allEmps = frEmployeeService.getEmployees();
    const roleMap = new Map<string, FrCanonicalRole>();
    allEmps.forEach((e) => roleMap.set(e.employeeId.toUpperCase(), inferFrRoleFromEmployee(e)));

    const visibleEmps = allEmps.filter((e) =>
      canMonitorFrEmployee(callerRole, callerEmpId, e.employeeId, inferFrRoleFromEmployee(e))
    );
    setEmployees(visibleEmps);
    if (visibleEmps.length > 0 && !selectedEmpId) {
      setSelectedEmpId(visibleEmps[0].employeeId);
    }

    const allReviews = frEmployeeService.getPerformanceReviews();
    const visibleReviews = allReviews.filter((r) => {
      if (r.employeeId.toUpperCase() === callerEmpId.toUpperCase()) return true;
      const targetRole = roleMap.get(r.employeeId.toUpperCase()) || 'FR_EMPLOYEE';
      return canMonitorFrEmployee(callerRole, callerEmpId, r.employeeId, targetRole);
    });
    setReviews(visibleReviews);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Live Real-Time Scorecard computed strictly from Tasks + Attendance + Leaves
  const liveScorecard = useMemo(() => {
    const tasks = frEmployeeService.getTasks();
    const attendance = frEmployeeService.getAttendanceRecords();
    const leaves = frEmployeeService.getLeaves();

    return employees.map((emp) => {
      const myTasks = tasks.filter(
        (t) =>
          t.assignedToEmployeeId === emp.employeeId ||
          t.assignedToName.toLowerCase() === emp.fullName.toLowerCase()
      );
      const doneTasks = myTasks.filter((t) => t.status === 'COMPLETED').length;
      const inProgressTasks = myTasks.filter((t) => t.status === 'IN_PROGRESS').length;
      const completionPct = myTasks.length > 0 ? Math.round((doneTasks / myTasks.length) * 100) : 0;

      const myLogs = attendance.filter(
        (a) => a.employeeId === emp.employeeId || a.employeeName.toLowerCase() === emp.fullName.toLowerCase()
      );
      const totalMinutes = myLogs.reduce((acc, a) => acc + (a.durationMinutes || 0), 0);
      const approvedLeaves = leaves
        .filter((l) => l.employeeId === emp.employeeId && l.status === 'APPROVED')
        .reduce((acc, l) => acc + (l.daysCount || 0), 0);

      return {
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        role: emp.designation || emp.role,
        department: emp.department,
        totalTasks: myTasks.length,
        doneTasks,
        inProgressTasks,
        completionPct,
        shiftsLogged: myLogs.length,
        hoursLogged: (totalMinutes / 60).toFixed(1),
        approvedLeaves,
      };
    });
  }, [employees]);

  const handleCreateReview = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((x) => x.employeeId === selectedEmpId);
    if (!emp) {
      toast.error('Please select an internal staff member.');
      return;
    }
    const created: FrPerformanceReview = {
      id: `FR-REV-${Date.now()}`,
      employeeId: emp.employeeId,
      employeeName: emp.fullName,
      department: emp.department,
      role: emp.designation || emp.role,
      cycle: cycleName.trim() || 'Q4 2026 Appraisal',
      score: `${(parseFloat(initialScore) || 4.5).toFixed(1)} / 5.0`,
      status: 'Pending Review',
      updatedAt: new Date().toISOString().split('T')[0],
    };
    const next = [created, ...reviews];
    frEmployeeService.savePerformanceReviews(next);
    setReviews(next);
    setIsAddCycleOpen(false);
    toast.success(`Appraisal started for ${emp.fullName}.`);
  };

  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReview) return;
    const next = reviews.map((r) =>
      r.id === selectedReview.id
        ? {
            ...r,
            score: `${(parseFloat(editScore) || 4.5).toFixed(1)} / 5.0`,
            status: editStatus,
            promotionStatus: editPromotion,
            feedback: editFeedback.trim(),
            updatedAt: new Date().toISOString().split('T')[0],
          }
        : r
    );
    frEmployeeService.savePerformanceReviews(next);
    setReviews(next);
    setSelectedReview(null);
    toast.success(`Appraisal updated for ${selectedReview.employeeName}.`);
  };

  const pendingCount = reviews.filter((r) => r.status === 'Pending Review').length;
  const completedCount = reviews.filter((r) => r.status === 'Completed').length;
  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + (parseFloat(r.score.split('/')[0]) || 0), 0) / reviews.length
        ).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            <span>Finding Roots Staff Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Performance &amp; Appraisal
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live work scorecard calculated directly from Finding Roots tasks, attendance hours, and appraisal reviews.
          </p>
        </div>

        {canEvaluate && (
          <button
            onClick={() => setIsAddCycleOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer self-start sm:self-center"
          >
            <Plus className="w-4 h-4" />
            <span>Start Appraisal Cycle</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Pending Reviews</p>
          <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{pendingCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Waiting manager evaluation</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Completed Appraisals</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{completedCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Finalized internal reviews</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Average Rating</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{avgRating} / 5.0</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Across {reviews.length} review records</p>
        </div>
      </div>

      {/* Live Work Scorecard */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Live Performance &amp; Work Scorecard</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Exact numbers pulled in real time from Employee Tasks, Attendance Shifts, and Leaves.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Role &amp; Team</th>
                <th className="px-4 py-3">Tasks Done</th>
                <th className="px-4 py-3">Completion</th>
                <th className="px-4 py-3">Shifts &amp; Hours</th>
                <th className="px-4 py-3">Approved Leaves</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {liveScorecard.map((row) => (
                <tr key={row.employeeId} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{row.fullName}</p>
                    <p className="text-[11px] text-slate-500 font-mono">{row.employeeId}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800">{row.role}</p>
                    <p className="text-[11px] text-slate-500">{row.department}</p>
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-slate-800">
                    {row.doneTasks} / {row.totalTasks}
                    <span className="text-[10px] text-slate-400 font-sans ml-1">
                      ({row.inProgressTasks} active)
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${row.completionPct}%` }} />
                      </div>
                      <span className="font-mono font-bold text-slate-700">{row.completionPct}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-700">
                    {row.shiftsLogged} shifts ({row.hoursLogged}h)
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-700">{row.approvedLeaves} days</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Appraisal Reviews Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Appraisal Review Cycles</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Cycle</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reviews.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No appraisal reviews added yet. Click &quot;Start Appraisal Cycle&quot; above to review an internal staff member.
                  </td>
                </tr>
              ) : (
                reviews.map((rev) => (
                  <tr key={rev.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{rev.employeeName}</p>
                      <p className="text-[11px] text-slate-500">{rev.employeeId} &bull; {rev.role}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">{rev.cycle}</td>
                    <td className="px-4 py-3 font-mono font-bold text-blue-700">{rev.score}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rev.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {rev.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDisplayDate(rev.updatedAt, dateFmt)}</td>
                    <td className="px-4 py-3 text-right">
                      {canEvaluate ? (
                        <button
                          onClick={() => {
                            setSelectedReview(rev);
                            setEditScore(rev.score.split('/')[0].trim() || '4.5');
                            setEditStatus(rev.status);
                            setEditPromotion(rev.promotionStatus || 'Keep Same Role');
                            setEditFeedback(rev.feedback || '');
                          }}
                          className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg cursor-pointer"
                        >
                          Evaluate
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">View Only</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Appraisal Modal */}
      <Modal isOpen={isAddCycleOpen} onClose={() => setIsAddCycleOpen(false)} title="Start Appraisal Cycle">
        <form onSubmit={handleCreateReview} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Finding Roots Staff Member</label>
            <select value={selectedEmpId} onChange={(e) => setSelectedEmpId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
              {employees.map((e) => (
                <option key={e.employeeId} value={e.employeeId}>{e.fullName} ({e.employeeId})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Review Period</label>
            <input type="text" value={cycleName} onChange={(e) => setCycleName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" required />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Initial Rating (1.0 - 5.0)</label>
            <input type="number" step="0.1" min="1" max="5" value={initialScore} onChange={(e) => setInitialScore(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setIsAddCycleOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">Create Review</button>
          </div>
        </form>
      </Modal>

      {/* Evaluate Modal */}
      <Modal isOpen={Boolean(selectedReview)} onClose={() => setSelectedReview(null)} title={`Evaluate: ${selectedReview?.employeeName || ''}`}>
        <form onSubmit={handleSaveEvaluation} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Score (out of 5.0)</label>
              <input type="number" step="0.1" min="1" max="5" value={editScore} onChange={(e) => setEditScore(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Review Status</label>
              <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as any)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                <option value="Pending Review">Pending Review</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Promotion Decision</label>
            <select value={editPromotion} onChange={(e) => setEditPromotion(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <option value="Keep Same Role">Keep Same Role</option>
              <option value="Salary Increment">Salary Increment</option>
              <option value="Promote to Senior Role">Promote to Senior Role</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Feedback Notes</label>
            <textarea rows={3} value={editFeedback} onChange={(e) => setEditFeedback(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="Share clear appraisal feedback..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSelectedReview(null)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">Save Appraisal</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// 2. FINDING ROOTS TRAIN & ACCELERATE PAGE (With URL Box & Word/PDF Uploads)
// ============================================================================
export const FrTrainAcceleratePage: React.FC = () => {
  const frUser = getStoredFrUser();
  const callerRole = normalizeFrRole(frUser.roles);
  const canManageTraining = callerRole !== 'FR_EMPLOYEE' && callerRole !== 'FR_TECH_LOGIN';

  const [courses, setCourses] = useState<FrTrainingCourse[]>([]);
  const [employees, setEmployees] = useState<FrEmployee[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Engineering');
  const [duration, setDuration] = useState('2 Hours');
  const [description, setDescription] = useState('');
  const [courseUrl, setCourseUrl] = useState('');
  const [attachments, setAttachments] = useState<TrainingAttachment[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<string[]>([]);

  const loadData = () => {
    const empList = frEmployeeService.getEmployees();
    setEmployees(empList);
    setCourses(frEmployeeService.getTrainingCourses());
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Engineering');
    setDuration('2 Hours');
    setDescription('');
    setCourseUrl('');
    setAttachments([]);
    setEnrolledIds(employees.map((e) => e.employeeId));
    setModalOpen(true);
  };

  const openEditModal = (c: FrTrainingCourse) => {
    setEditingId(c.id);
    setTitle(c.title);
    setCategory(c.category);
    setDuration(c.duration);
    setDescription(c.description);
    setCourseUrl(c.courseUrl || '');
    setAttachments(Array.isArray(c.attachments) ? c.attachments : []);
    setEnrolledIds(c.enrolledEmployeeIds || []);
    setModalOpen(true);
  };

  const handleAttachmentSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const nextAtts: TrainingAttachment[] = [];
    for (const file of files) {
      if (!isAllowedTrainingDocument(file)) {
        toast.error(`"${file.name}" skipped. Only PDF (.pdf) or Word (.doc, .docx) files are allowed.`);
        continue;
      }
      if (file.size > 1.5 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds 1.5 MB browser storage limit.`);
        continue;
      }
      const dataUrl = await fileToFallbackDataUrl(file);
      nextAtts.push({
        id: `FR-ATT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        fileSize: file.size,
        downloadUrl: dataUrl,
        uploadedAt: new Date().toISOString(),
      });
    }

    if (nextAtts.length > 0) {
      setAttachments((prev) => [...prev, ...nextAtts]);
      toast.success(`${nextAtts.length} document${nextAtts.length > 1 ? 's' : ''} attached.`);
    }
  };

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const safeUrl = courseUrl.trim() ? normalizeTrainingUrl(courseUrl.trim()) : null;
    if (courseUrl.trim() && !safeUrl) {
      toast.error('Please enter a valid training URL (http:// or https://).');
      return;
    }

    let nextList: FrTrainingCourse[];
    if (editingId) {
      nextList = courses.map((c) =>
        c.id === editingId
          ? {
              ...c,
              title: title.trim(),
              category,
              duration: duration.trim() || '1 Hour',
              description: description.trim(),
              courseUrl: safeUrl,
              attachments,
              enrolledEmployeeIds: enrolledIds,
            }
          : c
      );
      toast.success(`Updated training module "${title.trim()}".`);
    } else {
      const created: FrTrainingCourse = {
        id: `fr-trn-${Date.now()}`,
        title: title.trim(),
        category,
        duration: duration.trim() || '1 Hour',
        description: description.trim() || 'Internal Finding Roots team training.',
        courseUrl: safeUrl,
        attachments,
        enrolledEmployeeIds: enrolledIds,
        progress: 0,
        status: 'Active',
        createdAt: new Date().toISOString().split('T')[0],
      };
      nextList = [created, ...courses];
      toast.success(`Training module "${created.title}" created.`);
    }

    frEmployeeService.saveTrainingCourses(nextList);
    setCourses(nextList);
    setModalOpen(false);
  };

  const handleDeleteCourse = (id: string) => {
    const next = courses.filter((c) => c.id !== id);
    frEmployeeService.saveTrainingCourses(next);
    setCourses(next);
    toast.success('Training module removed.');
  };

  const toggleEnrollMember = (empId: string) => {
    setEnrolledIds((prev) =>
      prev.includes(empId) ? prev.filter((x) => x !== empId) : [...prev, empId]
    );
  };

  const handleToggleComplete = (id: string) => {
    const next = courses.map((c) =>
      c.id === id
        ? {
            ...c,
            progress: c.status === 'Completed' ? 50 : 100,
            status: c.status === 'Completed' ? ('Active' as const) : ('Completed' as const),
          }
        : c
    );
    frEmployeeService.saveTrainingCourses(next);
    setCourses(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span>Finding Roots Staff Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Train &amp; Accelerate
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Share training URLs, attach Word or PDF study documents, and assign courses to Finding Roots staff.
          </p>
        </div>

        {canManageTraining && (
          <button
            onClick={openAddModal}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer self-start sm:self-center"
          >
            <Plus className="w-4 h-4" />
            <span>Add Training Module</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Training Modules</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{courses.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Available for internal team</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Active Modules</p>
          <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">
            {courses.filter((c) => c.status === 'Active').length}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Ongoing staff learning</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Internal Team Size</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{employees.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Active Finding Roots staff</p>
        </div>
      </div>

      {courses.length === 0 ? (
        <div className="bg-white p-10 rounded-xl border border-slate-200 text-center text-xs text-slate-400">
          No training modules added yet. Click &quot;Add Training Module&quot; above to add a training URL or attach a Word/PDF file.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((course) => (
            <div key={course.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-3">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                      {course.category} &bull; {course.duration}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-2">{course.title}</h3>
                  </div>
                  {canManageTraining && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(course)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50"
                        title="Edit module"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteCourse(course.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        title="Delete module"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{course.description}</p>
                <TrainingMaterialsSection courseUrl={course.courseUrl} attachments={course.attachments} />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-[11px]">
                <span className="text-slate-500">
                  Assigned: <strong>{course.enrolledEmployeeIds?.length || 0}</strong> of {employees.length} staff
                </span>
                <button
                  onClick={() => handleToggleComplete(course.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                    course.status === 'Completed'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-blue-50 text-blue-700 border border-blue-200'
                  }`}
                >
                  {course.status === 'Completed' ? 'Completed ✓' : 'Mark Completed'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Course Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Training Module' : 'Add Finding Roots Training Module'}
      >
        <form onSubmit={handleSaveCourse} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Training Title *</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="e.g. Platform Security & Support Guide" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                <option value="Engineering">Engineering</option>
                <option value="Operations">Operations</option>
                <option value="Client Support">Client Support</option>
                <option value="HR & Compliance">HR &amp; Compliance</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Duration</label>
              <input type="text" value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Description</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="Explain what staff will learn..." />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Training Link / URL</span>
            </label>
            <input
              type="text"
              value={courseUrl}
              onChange={(e) => setCourseUrl(e.target.value)}
              placeholder="https://docs.findingroots.com/training-guide"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Attach Word (.doc, .docx) or PDF (.pdf) Files</label>
            <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 cursor-pointer text-slate-600 font-semibold">
              <Upload className="w-4 h-4 text-blue-600" />
              <span>Choose PDF or Word files</span>
              <input type="file" multiple accept=".pdf,.doc,.docx" onChange={handleAttachmentSelect} className="hidden" />
            </label>
            {attachments.length > 0 && (
              <div className="mt-2 space-y-1.5">
                {attachments.map((att) => {
                  const badge = getAttachmentBadge(att.fileName);
                  return (
                    <div key={att.id} className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
                      <span className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${badge.badgeClass}`}>{badge.label}</span>
                        <span className="truncate font-medium text-slate-800">{att.fileName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">({formatAttachmentSize(att.fileSize)})</span>
                      </span>
                      <button type="button" onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))} className="text-slate-400 hover:text-rose-600">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Assign to Staff</label>
            <div className="flex flex-wrap gap-2">
              {employees.map((e) => {
                const selected = enrolledIds.includes(e.employeeId);
                return (
                  <button
                    key={e.employeeId}
                    type="button"
                    onClick={() => toggleEnrollMember(e.employeeId)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      selected ? 'bg-blue-50 border-blue-300 text-blue-700' : 'bg-white border-slate-200 text-slate-500'
                    }`}
                  >
                    {e.fullName} ({e.employeeId})
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">Save Module</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// 3. FINDING ROOTS EXIT & ALUMNI PAGE
// ============================================================================
export const FrExitAlumniPage: React.FC = () => {
  const dateFmt = useDateFormat();
  const frUser = getStoredFrUser();
  const callerRole = normalizeFrRole(frUser.roles);
  const callerEmpId = (frUser.employeeId || 'FR-ADM-01').trim();
  const isSelfOnlyExit = callerRole === 'FR_EMPLOYEE' || callerRole === 'FR_TECH_LOGIN';

  const [exits, setExits] = useState<FrExitRecord[]>([]);
  const [employees, setEmployees] = useState<FrEmployee[]>([]);
  const [recordOpen, setRecordOpen] = useState(false);
  const [selfExitOpen, setSelfExitOpen] = useState(false);
  const [selectedExit, setSelectedExit] = useState<FrExitRecord | null>(null);

  const [empId, setEmpId] = useState('');
  const [lastDay, setLastDay] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('Personal reasons');
  const [selfLastDay, setSelfLastDay] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [selfReason, setSelfReason] = useState('Personal reasons');

  const loadData = () => {
    const empList = frEmployeeService.getEmployees();
    setEmployees(empList);
    if (isSelfOnlyExit) {
      setEmpId(callerEmpId);
    } else if (empList.length > 0 && !empId) {
      setEmpId(empList[0].employeeId);
    }
    setExits(frEmployeeService.getExitRecords());
  };

  useEffect(() => {
    loadData();
  }, []);

  const isOwnRecord = (ex?: FrExitRecord | null) => {
    if (!ex) return false;
    if (ex.employeeId && ex.employeeId.trim().toLowerCase() === callerEmpId.toLowerCase()) return true;
    const nameLower = (frUser.fullName || '').trim().toLowerCase();
    return Boolean(nameLower && ex.name && ex.name.trim().toLowerCase() === nameLower);
  };

  const myExitRecord = useMemo(() => exits.find((ex) => isOwnRecord(ex)) || null, [exits, callerEmpId, frUser.fullName]);

  const visibleExits = useMemo(() => {
    if (!isSelfOnlyExit) return exits;
    return exits.filter((ex) => isOwnRecord(ex));
  }, [exits, isSelfOnlyExit, callerEmpId, frUser.fullName]);

  const handleRecordExit = (e: React.FormEvent, forceSelf = false) => {
    e.preventDefault();
    const targetEmpId = isSelfOnlyExit || forceSelf ? callerEmpId : empId;
    const emp = employees.find(
      (x) => x.employeeId.trim().toLowerCase() === targetEmpId.trim().toLowerCase()
    );
    if (!emp && !isSelfOnlyExit && !forceSelf) {
      toast.error('Please select an internal staff member.');
      return;
    }
    if ((isSelfOnlyExit || forceSelf) && myExitRecord && myExitRecord.status === 'Serving Notice') {
      toast.info('Your exit clearance request is already active.');
      setRecordOpen(false);
      setSelfExitOpen(false);
      return;
    }
    const useSelfFields = isSelfOnlyExit || forceSelf;
    const created: FrExitRecord = {
      id: `FR-EXT-${Date.now().toString().slice(-4)}`,
      employeeId: emp?.employeeId || callerEmpId,
      name: emp?.fullName || frUser.fullName || 'Finding Roots Employee',
      role: emp?.designation || emp?.role || frUser.designation || 'Finding Roots Employee',
      department: emp?.department || frUser.department || 'Engineering & Development',
      resignationDate: new Date().toISOString().split('T')[0],
      lastWorkingDay: forceSelf ? selfLastDay : lastDay,
      reason: (forceSelf ? selfReason : reason).trim() || 'Resigned',
      assetReturned: false,
      duesCleared: false,
      handoverDone: false,
      relievingLetterIssued: false,
      status: 'Serving Notice',
    };
    const next = [created, ...exits];
    frEmployeeService.saveExitRecords(next);
    setExits(next);
    setRecordOpen(false);
    setSelfExitOpen(false);
    toast.success(
      useSelfFields
        ? 'Your exit clearance request has been submitted for HR & Manager review.'
        : `Resignation recorded for ${created.name}.`
    );
  };

  const handleToggleChecklist = (
    exitRec: FrExitRecord,
    field: 'assetReturned' | 'duesCleared' | 'handoverDone' | 'relievingLetterIssued'
  ) => {
    if (isSelfOnlyExit || (isOwnRecord(exitRec) && callerRole !== 'FR_SUPER_ADMIN')) {
      toast.error('HR or Super Admin must sign off your personal clearance steps.');
      return;
    }
    const next = exits.map((item) => {
      if (item.id !== exitRec.id) return item;
      const updated = { ...item, [field]: !item[field] };
      const allDone =
        updated.assetReturned &&
        updated.duesCleared &&
        updated.handoverDone &&
        updated.relievingLetterIssued;
      updated.status = allDone ? 'Completed' : 'Serving Notice';

      // Sync exact employee status back to Employee Directory
      const targetEmp = employees.find((e) => e.employeeId === item.employeeId);
      if (targetEmp) {
        frEmployeeService.updateEmployee(targetEmp.id, {
          status: allDone ? 'INACTIVE' : 'ACTIVE',
        });
      }
      return updated;
    });

    frEmployeeService.saveExitRecords(next);
    setExits(next);
    if (selectedExit?.id === exitRec.id) {
      setSelectedExit(next.find((x) => x.id === exitRec.id) || null);
    }
    loadData();
    toast.success('Exit clearance step updated and synced.');
  };

  const noticeCount = visibleExits.filter((a) => a.status === 'Serving Notice').length;
  const completedCount = visibleExits.filter((a) => a.status === 'Completed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <UserMinus className="w-4 h-4 text-rose-600" />
            <span>{isSelfOnlyExit ? 'My Offboarding & Handover' : 'Finding Roots Staff Management'}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">Exit &amp; Alumni</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isSelfOnlyExit
              ? 'View your exit status, request offboarding clearance, and track asset & handover steps.'
              : 'Track resignations, laptop/asset return, and final exit clearance for Finding Roots staff.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {!isSelfOnlyExit && (
            <button
              onClick={() => setSelfExitOpen(true)}
              disabled={myExitRecord?.status === 'Serving Notice'}
              className="inline-flex items-center space-x-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{myExitRecord?.status === 'Serving Notice' ? 'My Exit Active' : 'Request My Exit'}</span>
            </button>
          )}
          <button
            onClick={() => setRecordOpen(true)}
            disabled={isSelfOnlyExit && myExitRecord?.status === 'Serving Notice'}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {isSelfOnlyExit
                ? myExitRecord?.status === 'Serving Notice'
                  ? 'Exit Request Active'
                  : 'Request Exit Clearance'
                : 'Record Resignation'}
            </span>
          </button>
        </div>
      </div>

      {!isSelfOnlyExit && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              My Exit &amp; Alumni Status ({frUser.fullName || callerEmpId} &bull; {callerEmpId})
            </p>
            {myExitRecord ? (
              <p className="text-xs font-semibold text-slate-800 mt-1">
                Status: <span className="text-amber-700 font-bold">{myExitRecord.status}</span> &bull; Last Working Day:{' '}
                <span className="font-mono">{formatDisplayDate(myExitRecord.lastWorkingDay, dateFmt)}</span> &bull;{' '}
                {[myExitRecord.assetReturned, myExitRecord.duesCleared, myExitRecord.handoverDone, myExitRecord.relievingLetterIssued].filter(Boolean).length}/4 steps cleared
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
              onClick={() => setSelectedExit(myExitRecord)}
              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg border border-blue-200 self-start sm:self-auto cursor-pointer"
            >
              View My Checklist
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {isSelfOnlyExit ? 'Notice Requests' : 'Serving Notice'}
            </p>
            <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{noticeCount}</p>
            <p className="text-[11px] text-amber-600 font-semibold mt-0.5">
              {isSelfOnlyExit ? 'Pending clearance' : 'Working notice days'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Exits Completed</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{completedCount}</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">All items cleared</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {isSelfOnlyExit ? 'My Employment Status' : 'Alumni Records'}
            </p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">
              {isSelfOnlyExit
                ? visibleExits[0]?.status || 'Active'
                : visibleExits.length}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isSelfOnlyExit ? `${frUser.fullName || callerEmpId}` : 'Finding Roots exit records'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Role &amp; Team</th>
                <th className="px-4 py-3">Last Day</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Clearance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleExits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    {isSelfOnlyExit
                      ? 'You have no active exit requests. Your employment status with Finding Roots is Active.'
                      : 'No internal resignations or alumni exits recorded. All current Finding Roots staff are active.'}
                  </td>
                </tr>
              ) : (
                visibleExits.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{ex.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{ex.employeeId} &bull; {ex.id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{ex.role}</p>
                      <p className="text-[11px] text-slate-500">{ex.department}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDisplayDate(ex.lastWorkingDay, dateFmt)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          ex.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {ex.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedExit(ex)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg cursor-pointer"
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        <span>Checklist</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Resignation / Request Exit Modal */}
      <Modal
        isOpen={recordOpen}
        onClose={() => setRecordOpen(false)}
        title={isSelfOnlyExit ? 'Request Exit Clearance' : 'Record Staff Resignation'}
      >
        <form onSubmit={handleRecordExit} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {isSelfOnlyExit ? 'Employee' : 'Select Staff Member'}
            </label>
            {isSelfOnlyExit ? (
              <input
                type="text"
                disabled
                value={`${frUser.fullName || 'Finding Roots Employee'} (${callerEmpId})`}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-600 font-semibold"
              />
            ) : (
              <select value={empId} onChange={(e) => setEmpId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                {employees.map((e) => (
                  <option key={e.employeeId} value={e.employeeId}>{e.fullName} ({e.employeeId})</option>
                ))}
              </select>
            )}
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Last Working Day</label>
            <input type="date" value={lastDay} onChange={(e) => setLastDay(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Reason</label>
            <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRecordOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-rose-600 text-white font-bold rounded-lg">
              {isSelfOnlyExit ? 'Submit Request' : 'Save Resignation'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Self-Exit Modal (Managers / HR / RM / Admin) */}
      <Modal
        isOpen={selfExitOpen}
        onClose={() => setSelfExitOpen(false)}
        title="Request My Exit Clearance"
      >
        <form onSubmit={(e) => handleRecordExit(e, true)} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Signed-In Staff Member</label>
            <input
              type="text"
              disabled
              value={`${frUser.fullName || callerEmpId} (${callerEmpId})`}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-600 font-semibold"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Intended Last Working Day</label>
            <input
              type="date"
              value={selfLastDay}
              onChange={(e) => setSelfLastDay(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Reason</label>
            <input
              type="text"
              value={selfReason}
              onChange={(e) => setSelfReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSelfExitOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-rose-600 text-white font-bold rounded-lg">Submit My Exit Request</button>
          </div>
        </form>
      </Modal>

      {/* Exit Clearance Checklist Modal */}
      <Modal isOpen={Boolean(selectedExit)} onClose={() => setSelectedExit(null)} title={`Exit Checklist: ${selectedExit?.name || ''}`}>
        {selectedExit && (() => {
          const isChecklistReadOnly = isSelfOnlyExit || (isOwnRecord(selectedExit) && callerRole !== 'FR_SUPER_ADMIN');
          return (
            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                {isChecklistReadOnly
                  ? 'Track your 4 offboarding steps below. HR and leadership will mark each step complete.'
                  : 'Complete all 4 steps below to finalize exit clearance (automatically marks staff Inactive in Employee Directory).'}
              </p>
              {[
                { key: 'assetReturned' as const, label: 'Work Laptop, ID Card & Access Returned' },
                { key: 'duesCleared' as const, label: 'Final Salary & Dues Cleared' },
                { key: 'handoverDone' as const, label: 'Project & Task Handover Completed' },
                { key: 'relievingLetterIssued' as const, label: 'Experience & Relieving Letter Issued' },
              ].map((step) => {
                const checked = selectedExit[step.key];
                return (
                  <button
                    key={step.key}
                    type="button"
                    disabled={isChecklistReadOnly}
                    onClick={() => handleToggleChecklist(selectedExit, step.key)}
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between ${
                      isChecklistReadOnly ? 'cursor-default' : 'cursor-pointer'
                    } ${
                      checked ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <span>{step.label}</span>
                    <span className="font-mono">{checked ? '✓ Done' : 'Pending'}</span>
                  </button>
                );
              })}
              <div className="flex justify-end pt-2">
                <button onClick={() => setSelectedExit(null)} className="px-4 py-1.5 border border-slate-200 rounded-lg font-semibold">Close</button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};

// ============================================================================
// 4. FINDING ROOTS INTERNAL TEAM USERS & ROLES PAGE
// ============================================================================
export const FrTeamRolesPage: React.FC = () => {
  const [employees, setEmployees] = useState<FrEmployee[]>([]);
  const [accessMap, setAccessMap] = useState<Record<string, FrTeamAccessEntry>>({});
  const [search, setSearch] = useState('');
  const [editingEmp, setEditingEmp] = useState<FrEmployee | null>(null);
  const [editRole, setEditRole] = useState('');
  const [editPerms, setEditPerms] = useState<string[]>([]);

  const loadData = () => {
    const empList = frEmployeeService.getEmployees();
    setEmployees(empList);
    setAccessMap(frEmployeeService.getTeamAccessMap());
  };

  useEffect(() => {
    loadData();
  }, []);

  const getEntry = (empId: string): FrTeamAccessEntry => {
    return (
      accessMap[empId] || {
        loginAccess: true,
        permissions: ['ATTENDANCE', 'LEAVES', 'TASKS', 'TRAINING'],
        updatedAt: new Date().toISOString().split('T')[0],
      }
    );
  };

  const handleToggleAccess = (emp: FrEmployee) => {
    const cur = getEntry(emp.employeeId);
    const nextEntry: FrTeamAccessEntry = {
      ...cur,
      loginAccess: !cur.loginAccess,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    const nextMap = { ...accessMap, [emp.employeeId]: nextEntry };
    frEmployeeService.saveTeamAccessMap(nextMap);
    setAccessMap(nextMap);
    toast.success(
      nextEntry.loginAccess
        ? `Internal access turned ON for ${emp.fullName}.`
        : `Internal access turned OFF for ${emp.fullName}.`
    );
  };

  const handleOpenEditRole = (emp: FrEmployee) => {
    const cur = getEntry(emp.employeeId);
    setEditingEmp(emp);
    setEditRole(emp.role || emp.designation || FR_INTERNAL_ROLES[0]);
    setEditPerms(cur.permissions);
  };

  const handleSaveRolePerms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmp) return;

    frEmployeeService.updateEmployee(editingEmp.id, {
      role: editRole,
      designation: editRole,
    });

    const cur = getEntry(editingEmp.employeeId);
    const nextMap = {
      ...accessMap,
      [editingEmp.employeeId]: {
        ...cur,
        permissions: editPerms,
        updatedAt: new Date().toISOString().split('T')[0],
      },
    };
    frEmployeeService.saveTeamAccessMap(nextMap);
    loadData();
    setEditingEmp(null);
    toast.success(`Role & permissions saved for ${editingEmp.fullName}.`);
  };

  const filtered = employees.filter((emp) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      emp.fullName.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q) ||
      emp.employeeId.toLowerCase().includes(q) ||
      emp.role.toLowerCase().includes(q)
    );
  });

  const activeAccessCount = employees.filter((e) => getEntry(e.employeeId).loginAccess).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <span>Finding Roots Staff Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Users &amp; Roles (Internal Team)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage job roles, login access, and module permissions strictly for Finding Roots internal team members.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search internal staff..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Internal Team Staff</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{employees.length}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Synced with Employee Directory</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Active Portal Access</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{activeAccessCount}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Staff allowed to sign in</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Unlock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Finding Roots Owner</p>
            <p className="text-sm font-bold text-slate-900 mt-1">Nandha Super Admin</p>
            <p className="text-[11px] text-slate-400 font-mono">nandha.naiduuu@gmail.com</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Internal Role</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Allowed Modules</th>
                <th className="px-4 py-3">Login Access</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((emp) => {
                const entry = getEntry(emp.employeeId);
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{emp.fullName}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{emp.employeeId} &bull; {emp.email}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-blue-700">{emp.role || emp.designation}</td>
                    <td className="px-4 py-3 text-slate-600">{emp.department}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {entry.permissions.map((p) => (
                          <span key={p} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-semibold">
                            {p}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleToggleAccess(emp)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                          entry.loginAccess
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {entry.loginAccess ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        <span>{entry.loginAccess ? 'Active' : 'Disabled'}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleOpenEditRole(emp)}
                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg cursor-pointer"
                      >
                        Edit Role &amp; Access
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Role & Permissions Modal */}
      <Modal
        isOpen={Boolean(editingEmp)}
        onClose={() => setEditingEmp(null)}
        title={`Edit Role: ${editingEmp?.fullName || ''}`}
      >
        <form onSubmit={handleSaveRolePerms} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Internal Role</label>
            <select value={editRole} onChange={(e) => setEditRole(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
              {FR_INTERNAL_ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">Allowed Internal Modules</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FR_PERMISSION_LABELS.map((p) => {
                const checked = editPerms.includes(p.key);
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() =>
                      setEditPerms((prev) =>
                        prev.includes(p.key) ? prev.filter((x) => x !== p.key) : [...prev, p.key]
                      )
                    }
                    className={`p-2 rounded-lg border text-left font-semibold cursor-pointer ${
                      checked ? 'bg-blue-50 border-blue-300 text-blue-700' : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {checked ? '✓ ' : '○ '}
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingEmp(null)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">
              Save Role &amp; Permissions
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

