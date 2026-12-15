import { useEffect, useState } from 'react';
import {
  GraduationCap,
  CheckCircle2,
  Clock,
  BookOpen,
  Check
} from 'lucide-react';
import { toast } from '../../../components/common/Toast';
import { trainingApi, TrainingCourse } from '../../../services/api';
import { TrainingMaterialsSection } from '../../../components/common/TrainingMaterialsSection';
import { COURSES_STORAGE_KEY } from '../../../utils/trainingMaterials';

const DEFAULT_COURSES = [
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
    progress: 100,
    status: 'Completed',
    description: 'Proper carton packing, avoiding parcel damage, and quick delivery handovers.',
  },
  {
    id: 'CRS-004',
    title: 'Basic Phone & Computer App Guide',
    category: 'General',
    duration: '30 Mins',
    enrolled: 8,
    progress: 60,
    status: 'In Progress',
    description: 'Simple steps to open the work app, record attendance, and check daily tasks.',
  },
];

export default function EmployeeTrainPage() {
  const [courses, setCourses] = useState<TrainingCourse[]>(() => {
    try {
      const saved = localStorage.getItem(COURSES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(DEFAULT_COURSES));
      return DEFAULT_COURSES;
    } catch {
      return DEFAULT_COURSES;
    }
  });

  useEffect(() => {
    let active = true;
    trainingApi
      .listCourses()
      .then((res) => {
        if (!active) return;
        const remote = res.data?.data;
        if (Array.isArray(remote) && remote.length > 0) {
          setCourses(remote);
          try {
            localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(remote));
          } catch {}
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleToggleCourse = async (id: string) => {
    const target = courses.find((c) => c.id === id);
    if (!target) return;
    const isDone = target.progress === 100;
    const newProgress = isDone ? 40 : 100;
    const newStatus = isDone ? 'In Progress' : 'Completed';

    const updated = courses.map((c) =>
      c.id === id ? { ...c, progress: newProgress, status: newStatus } : c
    );
    setCourses(updated);
    try {
      localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {}

    try {
      await trainingApi.updateProgress(id, newProgress, newStatus);
    } catch {}
    toast.success(`Course "${target.title}" marked as ${newStatus}!`);
  };

  const completedCount = courses.filter((c) => c.progress === 100).length;
  const inProgressCount = courses.filter((c) => c.progress < 100).length;
  const totalEnrolled = courses.reduce((acc, c) => acc + (c.enrolled || 1), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span>Staff Learning &amp; Training</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Train &amp; Accelerate &bull; My Learning</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Official company training lessons synced with Client Admin. Complete courses to maintain certification.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200">
            {completedCount} of {courses.length} Completed
          </span>
        </div>
      </div>

      {/* 3 Summary Cards matching Client Admin 100% */}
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
            <GraduationCap className="w-5 h-5" />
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

      {/* Course List matching Client Admin Layout */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-800">Your Company Training Courses</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((c) => {
            const isDone = c.progress === 100;
            return (
              <div
                key={c.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 hover:border-slate-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[11px] font-bold">
                          {c.category}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>{c.duration}</span>
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-1">{c.title}</h3>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        isDone
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">{c.description}</p>
                  <div className="mt-3">
                    <TrainingMaterialsSection
                      courseUrl={c.courseUrl}
                      attachments={c.attachments}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500 text-[11px]">Completion Progress</span>
                    <span className="font-bold text-slate-700 font-mono">{c.progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isDone ? 'bg-emerald-600' : 'bg-blue-600'
                      }`}
                      style={{ width: `${c.progress}%` }}
                    ></div>
                  </div>

                  <div className="mt-3 flex justify-end">
                    <button
                      onClick={() => handleToggleCourse(c.id)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center space-x-1.5 ${
                        isDone
                          ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                      }`}
                    >
                      {isDone ? (
                        <>
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Reopen Lesson</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark as Finished</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
