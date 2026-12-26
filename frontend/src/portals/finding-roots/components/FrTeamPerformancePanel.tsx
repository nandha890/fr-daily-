import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  ArrowUpRight,
  Flag,
  CheckCircle2,
  RotateCcw,
  CalendarCheck,
  ListTodo,
  Award,
  MousePointerClick
} from 'lucide-react';
import { frEmployeeService, FrPerformanceFlag } from '../../../services/frEmployeeService';
import {
  canReviewFrPerformanceTarget,
  getFrRoleLabel,
  getStoredFrUser,
  inferFrRoleFromEmployee,
  normalizeFrRole
} from '../../../utils/frRoleAccess';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

interface FrTeamPerformancePanelProps {
  refreshToken?: number;
  onFlagChange?: () => void;
}

const FLAG_PRESETS = [
  'Low Attendance / Missed Shifts',
  'Pending / Delayed Assigned Tasks',
  'Low Task Completion Rate',
  'Needs Manager 1-on-1 Review',
];

export const FrTeamPerformancePanel: React.FC<FrTeamPerformancePanelProps> = ({
  refreshToken = 0,
  onFlagChange,
}) => {
  const dateFmt = useDateFormat();
  const user = getStoredFrUser();
  const callerRole = normalizeFrRole(user.roles);
  const callerEmpId = (user.employeeId || 'FR-ADM-01').trim();
  const callerName = (user.fullName || 'Leader').trim();
  const callerRoleLabel = getFrRoleLabel(callerRole);

  const [flags, setFlags] = useState<FrPerformanceFlag[]>(() =>
    frEmployeeService.getPerformanceFlags()
  );
  const [filterMode, setFilterMode] = useState<'ALL' | 'FLAGGED'>('ALL');
  const [page, setPage] = useState(1);
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);

  const [flagTarget, setFlagTarget] = useState<{ employeeId: string; fullName: string } | null>(
    null
  );
  const [flagReason, setFlagReason] = useState(FLAG_PRESETS[0]);

  const scopeLabel = useMemo(() => {
    if (callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN') {
      return 'All Finding Roots Staff';
    }
    if (callerRole === 'FR_MANAGER') return 'Manager Team Scope';
    if (callerRole === 'FR_REPORTING_MANAGER') return 'Reporting Team Scope';
    return 'Team Scope';
  }, [callerRole]);

  const perfData = useMemo(() => {
    const allStaff = frEmployeeService.getEmployees();
    const scopedStaff = allStaff.filter((emp) =>
      canReviewFrPerformanceTarget(
        callerRole,
        callerEmpId,
        emp.employeeId,
        inferFrRoleFromEmployee(emp),
        emp.reportingManagerId
      )
    );

    const attendance = frEmployeeService.getAttendanceRecords();
    const tasks = frEmployeeService.getTasks();
    const teamMaxDates = Math.max(
      1,
      new Set(
        attendance
          .filter((a) => a.status === 'LOGGED_IN' || a.status === 'COMPLETED')
          .map((a) => a.date)
      ).size
    );

    const flagMap = new Map<string, FrPerformanceFlag>();
    flags.forEach((f) => flagMap.set(f.employeeId.trim().toUpperCase(), f));

    const rows = scopedStaff.map((emp) => {
      const empTasks = tasks.filter(
        (t) =>
          t.assignedToEmployeeId.trim().toUpperCase() === emp.employeeId.trim().toUpperCase() ||
          t.assignedToName.trim().toLowerCase() === emp.fullName.trim().toLowerCase()
      );
      const todo = empTasks.filter((t) => t.status === 'PENDING').length;
      const working = empTasks.filter((t) => t.status === 'IN_PROGRESS').length;
      const done = empTasks.filter((t) => t.status === 'COMPLETED').length;
      const total = empTasks.length;
      const taskPct = total > 0 ? Math.round((done / total) * 100) : 0;

      const attDays = new Set(
        attendance
          .filter(
            (a) =>
              (a.status === 'LOGGED_IN' || a.status === 'COMPLETED') &&
              (a.employeeId.trim().toLowerCase() === emp.employeeId.trim().toLowerCase() ||
                a.employeeName.trim().toLowerCase() === emp.fullName.trim().toLowerCase())
          )
          .map((a) => a.date)
      ).size;

      const attPct = attDays > 0 ? Math.min(100, Math.round((attDays / teamMaxDates) * 100)) : 0;
      const attPoints = Math.round(attPct * 0.4);
      const taskPoints = Math.round(taskPct * 0.6);
      const overallScore =
        total > 0 && attDays > 0
          ? Math.round(taskPct * 0.6 + attPct * 0.4)
          : total > 0
          ? taskPoints
          : attDays > 0
          ? attPoints
          : 0;

      const flag = flagMap.get(emp.employeeId.trim().toUpperCase()) || null;

      return {
        id: emp.id,
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        designation: emp.designation || emp.role,
        department: emp.department,
        attDays,
        teamMaxDates,
        attPct,
        attPoints,
        todo,
        working,
        done,
        total,
        taskPct,
        taskPoints,
        overallScore,
        flag,
      };
    });

    rows.sort(
      (a, b) =>
        Number(Boolean(b.flag)) - Number(Boolean(a.flag)) ||
        b.overallScore - a.overallScore ||
        b.attDays - a.attDays
    );

    const avgScore =
      rows.length > 0
        ? Math.round(rows.reduce((sum, r) => sum + r.overallScore, 0) / rows.length)
        : 0;
    const flaggedCount = rows.filter((r) => Boolean(r.flag)).length;

    return { rows, avgScore, flaggedCount, teamMaxDates };
  }, [callerRole, callerEmpId, flags, refreshToken]);

  const displayedRows = useMemo(() => {
    if (filterMode === 'FLAGGED') return perfData.rows.filter((r) => Boolean(r.flag));
    return perfData.rows;
  }, [perfData.rows, filterMode]);

  const PAGE_SIZE = 5;
  const totalPages = Math.max(1, Math.ceil(displayedRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = displayedRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectedRow = useMemo(() => {
    if (!selectedEmpId) return null;
    return (
      perfData.rows.find(
        (r) => r.employeeId.trim().toUpperCase() === selectedEmpId.trim().toUpperCase()
      ) || null
    );
  }, [selectedEmpId, perfData.rows]);

  const isFlipped = Boolean(selectedRow);

  const handleSaveFlag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flagTarget) return;
    const next = frEmployeeService.flagEmployeePerformance({
      employeeId: flagTarget.employeeId,
      employeeName: flagTarget.fullName,
      reason: flagReason.trim() || FLAG_PRESETS[0],
      flaggedBy: callerName,
      flaggedByRole: callerRoleLabel,
      flaggedAt: new Date().toISOString().split('T')[0],
    });
    setFlags(next);
    setFlagTarget(null);
    onFlagChange?.();
    toast.error(`${flagTarget.fullName} has been flagged for performance review.`);
  };

  const handleClearFlag = (employeeId: string, fullName: string) => {
    const next = frEmployeeService.clearPerformanceFlag(employeeId);
    setFlags(next);
    onFlagChange?.();
    toast.success(`Performance flag cleared for ${fullName}.`);
  };

  return (
    <div className="fr-flip-perspective">
      <div className={`fr-flip-grid ${isFlipped ? 'is-flipped' : ''}`}>
        {/* FRONT FACE: CLEAN PERFORMANCE GRAPH */}
        <div
          className={`fr-flip-face bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden ${
            isFlipped ? 'pointer-events-none' : ''
          }`}
        >
          {/* Header */}
          <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Internal Employee Performance</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Based on Attendance (40%) &amp; Tasks Done (60%) &bull; {scopeLabel}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode('ALL');
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    filterMode === 'ALL' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  All ({perfData.rows.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode('FLAGGED');
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    filterMode === 'FLAGGED' ? 'bg-rose-600 text-white shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  Flagged ({perfData.flaggedCount})
                </button>
              </div>

              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                Avg Score: {perfData.avgScore}%
              </span>

              <Link
                to="/portal/finding-roots/performance"
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 text-xs font-bold text-blue-600 border border-slate-200/70 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Full Report</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="p-5 sm:p-6 bg-gradient-to-b from-white to-slate-50/40 space-y-4">
            {/* Legend + Click Prompt */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
                  <span>Attendance %</span>
                </span>
                <span className="inline-flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                  <span>Tasks Done %</span>
                </span>
                <span className="inline-flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600" />
                  <span>Overall Score</span>
                </span>
              </div>
              <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/70">
                <MousePointerClick className="w-3 h-3" />
                <span>Click any person to flip &amp; view exact matrix</span>
              </span>
            </div>

            {pagedRows.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                {filterMode === 'FLAGGED'
                  ? 'No flagged employees in your reporting team.'
                  : 'No employees under your reporting scope yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <div className="min-w-[480px] space-y-2">
                  <div className="flex items-stretch">
                    {/* Left Y-Axis: Exact height aligned with bar track */}
                    <div className="flex flex-col justify-between pr-2.5 text-[10px] font-mono font-bold text-slate-400 select-none text-right w-10 shrink-0 h-48 pt-8">
                      <span>100%</span>
                      <span>50%</span>
                      <span>0%</span>
                    </div>

                    {/* Interactive Bar Columns */}
                    <div className="flex-1 flex flex-col">
                      <div
                        className="relative h-48 pt-8 grid gap-2 items-end px-2 border-b border-slate-200"
                        style={{ gridTemplateColumns: `repeat(${pagedRows.length}, minmax(0, 1fr))` }}
                      >
                        <div className="absolute inset-x-0 top-8 border-t border-dashed border-slate-200/90 pointer-events-none" />
                        <div
                          className="absolute inset-x-0 border-t border-dashed border-slate-200/90 pointer-events-none"
                          style={{ top: 'calc(2rem + (100% - 2rem) / 2)' }}
                        />

                        {pagedRows.map((row) => (
                          <button
                            key={row.id}
                            type="button"
                            onClick={() => setSelectedEmpId(row.employeeId)}
                            className="relative z-10 flex flex-col items-center justify-end h-full rounded-xl px-1 transition-all duration-200 hover:-translate-y-1 hover:bg-blue-50/40 cursor-pointer group focus:outline-none"
                            title={`Click to view ${row.fullName}'s exact performance matrix & flag option`}
                          >
                            {/* Top Score / Flag Pill */}
                            <div className="absolute top-0 flex items-center gap-1">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-2xs transition-transform group-hover:scale-105 ${
                                  row.flag
                                    ? 'bg-rose-600 text-white'
                                    : row.overallScore >= 70
                                    ? 'bg-emerald-600 text-white'
                                    : row.overallScore > 0
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {row.flag ? 'Flag' : `${row.overallScore}%`}
                              </span>
                            </div>

                            {/* Exact 0..100% Bars */}
                            <div className="flex items-end justify-center gap-1.5 w-full h-full">
                              <div className="w-3.5 sm:w-4 h-full rounded-t bg-slate-100/90 flex items-end overflow-hidden">
                                {row.attPct > 0 && (
                                  <div
                                    className="w-full bg-blue-500 rounded-t transition-all duration-500 group-hover:brightness-110"
                                    style={{ height: `${row.attPct}%` }}
                                  />
                                )}
                              </div>
                              <div className="w-3.5 sm:w-4 h-full rounded-t bg-slate-100/90 flex items-end overflow-hidden">
                                {row.taskPct > 0 && (
                                  <div
                                    className="w-full bg-emerald-500 rounded-t transition-all duration-500 group-hover:brightness-110"
                                    style={{ height: `${row.taskPct}%` }}
                                  />
                                )}
                              </div>
                              <div className="w-3.5 sm:w-4 h-full rounded-t bg-slate-100/90 flex items-end overflow-hidden">
                                {row.overallScore > 0 && (
                                  <div
                                    className={`w-full rounded-t transition-all duration-500 group-hover:brightness-110 ${
                                      row.flag ? 'bg-rose-500' : 'bg-indigo-600'
                                    }`}
                                    style={{ height: `${row.overallScore}%` }}
                                  />
                                )}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* X-Axis Clickable Person Labels */}
                      <div
                        className="grid gap-2 pt-2.5 px-2"
                        style={{ gridTemplateColumns: `repeat(${pagedRows.length}, minmax(0, 1fr))` }}
                      >
                        {pagedRows.map((row) => (
                          <button
                            key={row.id}
                            type="button"
                            onClick={() => setSelectedEmpId(row.employeeId)}
                            className="text-center min-w-0 rounded-lg py-1 px-0.5 hover:bg-blue-50/70 transition-colors cursor-pointer"
                          >
                            <p className="text-[11px] font-bold text-slate-900 group-hover:text-blue-700 truncate flex items-center justify-center gap-1">
                              {row.flag && <Flag className="w-3 h-3 text-rose-600 shrink-0" />}
                              <span className="truncate">{row.fullName.split(' ')[0]}</span>
                            </p>
                            <p className="text-[9px] text-slate-500 font-mono truncate">
                              Att {row.attPct}% &bull; Task {row.taskPct}%
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Pagination Footer after every 5 employees */}
            {totalPages > 1 && (
              <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, displayedRows.length)} of {displayedRows.length} staff
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
                  >
                    Prev
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => setPage(pg)}
                      className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                        safePage === pg
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {pg}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* BACK FACE: FORMAL FLOATING EXACT MATRIX CARD */}
        <div
          className={`fr-flip-face fr-flip-back bg-white rounded-2xl border border-slate-200/90 shadow-md overflow-hidden ${
            !isFlipped ? 'pointer-events-none' : ''
          }`}
        >
          {selectedRow && (
            <div key={selectedRow.employeeId} className="fr-float-in flex flex-col justify-between h-full">
              {/* Top Back Header & Quick Switcher */}
              <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedEmpId(null)}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Flip Back to Graph</span>
                </button>

                {/* Quick Switch Between Visible Team Members */}
                <div className="flex flex-wrap items-center gap-1">
                  {pagedRows.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedEmpId(p.employeeId)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                        p.employeeId === selectedRow.employeeId
                          ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      {p.fullName.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Floating Detail Body */}
              <div className="p-5 sm:p-6 space-y-5">
                {/* Identity + Flag Action Header */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-slate-50 to-blue-50/40 border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-slate-900 text-white font-extrabold flex items-center justify-center text-sm shrink-0 shadow-xs">
                      {selectedRow.fullName.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-extrabold text-slate-900">
                          {selectedRow.fullName}
                        </h3>
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono font-bold text-slate-600">
                          {selectedRow.employeeId}
                        </span>
                        {selectedRow.flag && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold">
                            <Flag className="w-3 h-3" />
                            <span>Flagged</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {selectedRow.designation} &bull; {selectedRow.department}
                      </p>
                    </div>
                  </div>

                  {selectedRow.flag ? (
                    <button
                      type="button"
                      onClick={() => handleClearFlag(selectedRow.employeeId, selectedRow.fullName)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Clear Flag</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setFlagTarget({
                          employeeId: selectedRow.employeeId,
                          fullName: selectedRow.fullName,
                        });
                        setFlagReason(FLAG_PRESETS[0]);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>Flag Employee</span>
                    </button>
                  )}
                </div>

                {/* Flag Notice if Flagged */}
                {selectedRow.flag && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold">Flag Reason:</span> {selectedRow.flag.reason}
                    </div>
                    <span className="text-[11px] text-rose-700 font-medium">
                      By {selectedRow.flag.flaggedBy} ({selectedRow.flag.flaggedByRole}) &bull;{' '}
                      {formatDisplayDate(selectedRow.flag.flaggedAt, dateFmt)}
                    </span>
                  </div>
                )}

                {/* Exact 3-Card Floating Matrix Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Card 1: Attendance Matrix */}
                  <div className="p-4 rounded-xl bg-white border border-blue-200/80 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                        Attendance Matrix
                      </span>
                      <CalendarCheck className="w-4 h-4 text-blue-600" />
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-slate-900 font-mono">
                        {selectedRow.attPct}%
                      </span>
                      <span className="text-[11px] font-semibold text-blue-700">
                        +{selectedRow.attPoints} / 40 pts
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-blue-100 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-500"
                        style={{ width: `${selectedRow.attPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Present <strong>{selectedRow.attDays}</strong> of{' '}
                      <strong>{selectedRow.teamMaxDates}</strong> active team day(s)
                    </p>
                  </div>

                  {/* Card 2: Task Matrix */}
                  <div className="p-4 rounded-xl bg-white border border-emerald-200/80 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        Task Matrix
                      </span>
                      <ListTodo className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-slate-900 font-mono">
                        {selectedRow.taskPct}%
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-700">
                        +{selectedRow.taskPoints} / 60 pts
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-emerald-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                        style={{ width: `${selectedRow.taskPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      <strong>{selectedRow.done}/{selectedRow.total}</strong> done &bull;{' '}
                      {selectedRow.working} working &bull; {selectedRow.todo} to do
                    </p>
                  </div>

                  {/* Card 3: Overall Score */}
                  <div className="p-4 rounded-xl bg-white border border-indigo-200/80 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                        Overall Score
                      </span>
                      <Award className="w-4 h-4 text-indigo-600" />
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-slate-900 font-mono">
                        {selectedRow.overallScore}%
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          selectedRow.flag
                            ? 'bg-rose-100 text-rose-700'
                            : selectedRow.overallScore >= 70
                            ? 'bg-emerald-100 text-emerald-700'
                            : selectedRow.overallScore >= 40
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {selectedRow.flag
                          ? 'Flagged'
                          : selectedRow.overallScore >= 70
                          ? 'Strong'
                          : selectedRow.overallScore >= 40
                          ? 'Moderate'
                          : 'Needs Focus'}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-indigo-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          selectedRow.flag ? 'bg-rose-600' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${selectedRow.overallScore}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Combined 40% Attendance + 60% Task completion
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Flag Employee Performance Modal */}
      <Modal
        isOpen={Boolean(flagTarget)}
        onClose={() => setFlagTarget(null)}
        title={`Flag Employee: ${flagTarget?.fullName || ''}`}
      >
        <form onSubmit={handleSaveFlag} className="space-y-4 text-xs">
          <p className="text-slate-600">
            Select or enter a clear reason to flag{' '}
            <strong>{flagTarget?.fullName}</strong> ({flagTarget?.employeeId}) for attendance or task follow-up.
          </p>

          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Quick Reason</label>
            <div className="flex flex-wrap gap-1.5">
              {FLAG_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFlagReason(preset)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    flagReason === preset
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Reason Note *</label>
            <input
              type="text"
              required
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setFlagTarget(null)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold"
            >
              Confirm Flag
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
