import React, { useEffect, useState } from 'react';
import {
  Wallet,
  Plus,
  RefreshCw,
  CheckCircle2,
  FileText,
  MessageSquareWarning,
  ShieldCheck,
  Search,
  Printer
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import {
  clientApi,
  hrApi,
  PayrollRecordItem,
  EmployeeRelationCaseItem,
  HrPolicyDocumentItem
} from '../../../services/api';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

const formatInr = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0);

// ============================================================================
// 1. PAYROLL MANAGEMENT PAGE (Salaries, Payslips & Deductions)
// ============================================================================
export function PayrollPage() {
  const dateFmt = useDateFormat();
  const [records, setRecords] = useState<PayrollRecordItem[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedSlip, setSelectedSlip] = useState<PayrollRecordItem | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [empId, setEmpId] = useState('');
  const [payPeriod, setPayPeriod] = useState(
    new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })
  );
  const [basicSalary, setBasicSalary] = useState('35000');
  const [allowances, setAllowances] = useState('15000');
  const [deductions, setDeductions] = useState('4500');
  const [notes, setNotes] = useState('Monthly salary with PF and TDS deductions');

  const loadData = async () => {
    setLoading(true);
    try {
      const [payRes, empRes] = await Promise.all([
        hrApi.listPayroll(),
        clientApi.getEmployees().catch(() => ({ data: { data: [] } })),
      ]);
      setRecords(Array.isArray(payRes.data?.data) ? payRes.data.data : []);
      const empList = Array.isArray(empRes.data?.data) ? empRes.data.data : [];
      setEmployees(empList);
      if (empList.length > 0 && !empId) {
        setEmpId(empList[0].employeeId);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not load payroll records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerateMonthly = async () => {
    try {
      const res = await hrApi.generatePayroll(payPeriod);
      setRecords(Array.isArray(res.data?.data) ? res.data.data : []);
      toast.success(`Generated monthly salaries and payslips for ${payPeriod}.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to generate payroll.');
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmp = employees.find((x) => x.employeeId === empId);
    try {
      await hrApi.createPayroll({
        employeeId: empId || 'EMP-001',
        employeeName: targetEmp?.fullName || empId,
        department: targetEmp?.department || 'Operations',
        designation: targetEmp?.designation || 'Employee',
        payPeriod,
        basicSalary: Number(basicSalary) || 0,
        allowances: Number(allowances) || 0,
        deductions: Number(deductions) || 0,
        paymentStatus: 'PROCESSED',
        notes,
      });
      toast.success('Salary record saved.');
      setAddOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save salary record.');
    }
  };

  const handleMarkPaid = async (rec: PayrollRecordItem) => {
    try {
      await hrApi.updatePayrollStatus(rec.id, 'PAID', 'Salary paid to employee bank account.');
      toast.success(`Marked ${rec.employeeName} (${rec.payslipNumber}) as Paid.`);
      await loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not update status.');
    }
  };

  const filtered = records.filter((r) => {
    const matchesStatus = statusFilter === 'ALL' || r.paymentStatus === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (r.employeeName || '').toLowerCase().includes(q) ||
      (r.employeeId || '').toLowerCase().includes(q) ||
      (r.payslipNumber || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const totalNet = records.reduce((s, r) => s + (r.netSalary || 0), 0);
  const totalDeductions = records.reduce((s, r) => s + (r.deductions || 0), 0);
  const paidCount = records.filter((r) => r.paymentStatus === 'PAID').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Wallet className="w-4 h-4 text-emerald-600" />
            <span>Salaries, Payslips &amp; Deductions</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">Payroll Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Calculate monthly staff pay, review PF &amp; tax deductions, mark payments done, and view clear payslips.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleGenerateMonthly}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Generate Monthly Payroll</span>
          </button>
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Salary Entry</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Total Net Salary Payout</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{formatInr(totalNet)}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{records.length} salary slips</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Total Deductions (PF / Tax)</p>
          <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{formatInr(totalDeductions)}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Standard statutory withholdings</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Paid Payslips</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">
            {paidCount} <span className="text-xs text-slate-400 font-normal">/ {records.length}</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Credited to employee accounts</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by employee name, ID, or payslip..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div className="flex items-center gap-2">
          {['ALL', 'PROCESSED', 'PAID'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                statusFilter === st ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? 'All' : st === 'PAID' ? 'Paid' : 'Ready to Pay'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Employee &amp; Slip #</th>
                <th className="px-4 py-3">Month</th>
                <th className="px-4 py-3">Basic + Allowances</th>
                <th className="px-4 py-3">Deductions</th>
                <th className="px-4 py-3">Net Pay</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Loading payroll records...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No salary slips found. Click Generate Monthly Payroll above.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{rec.employeeName}</p>
                      <p className="text-[11px] text-slate-500">
                        {rec.employeeId} &bull; {rec.payslipNumber}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">{rec.payPeriod}</td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {formatInr(rec.basicSalary)} + {formatInr(rec.allowances)}
                    </td>
                    <td className="px-4 py-3 font-mono text-rose-600">-{formatInr(rec.deductions)}</td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">{formatInr(rec.netSalary)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rec.paymentStatus === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {rec.paymentStatus === 'PAID' ? 'Paid' : 'Ready to Pay'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => setSelectedSlip(rec)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg cursor-pointer"
                      >
                        View Payslip
                      </button>
                      {rec.paymentStatus !== 'PAID' && (
                        <button
                          onClick={() => handleMarkPaid(rec)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Salary Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add Employee Salary Entry">
        <form onSubmit={handleCreateCustom} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Employee</label>
            <select
              value={empId}
              onChange={(e) => setEmpId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {employees.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.fullName} ({emp.employeeId})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Pay Month</label>
            <input
              type="text"
              value={payPeriod}
              onChange={(e) => setPayPeriod(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Basic Pay (INR)</label>
              <input
                type="number"
                value={basicSalary}
                onChange={(e) => setBasicSalary(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Allowances (INR)</label>
              <input
                type="number"
                value={allowances}
                onChange={(e) => setAllowances(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Deductions (INR)</label>
              <input
                type="number"
                value={deductions}
                onChange={(e) => setDeductions(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                required
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold">
              Save Payslip
            </button>
          </div>
        </form>
      </Modal>

      {/* View Payslip Modal */}
      <Modal
        isOpen={Boolean(selectedSlip)}
        onClose={() => setSelectedSlip(null)}
        title={`Digital Payslip • ${selectedSlip?.payslipNumber || ''}`}
      >
        {selectedSlip && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between">
              <div>
                <p className="font-bold text-slate-900 text-sm">{selectedSlip.employeeName}</p>
                <p className="text-slate-500">
                  {selectedSlip.employeeId} &bull; {selectedSlip.department}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-slate-700">{selectedSlip.payPeriod}</p>
                <p className="text-slate-500">
                  {selectedSlip.paidAt ? `Paid ${formatDisplayDate(selectedSlip.paidAt, dateFmt)}` : 'Ready for Payout'}
                </p>
              </div>
            </div>
            <div className="space-y-2 border border-slate-200 rounded-xl p-4">
              <div className="flex justify-between">
                <span className="text-slate-600">Basic Salary</span>
                <span className="font-mono font-semibold">{formatInr(selectedSlip.basicSalary)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">HRA &amp; Allowances</span>
                <span className="font-mono font-semibold">{formatInr(selectedSlip.allowances)}</span>
              </div>
              <div className="flex justify-between text-rose-600">
                <span>PF &amp; Tax Deductions</span>
                <span className="font-mono font-semibold">-{formatInr(selectedSlip.deductions)}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-black text-slate-900">
                <span>Net Take-Home Pay</span>
                <span className="font-mono text-emerald-700">{formatInr(selectedSlip.netSalary)}</span>
              </div>
            </div>
            <div className="flex justify-between items-center pt-1">
              <span className="text-slate-500">{selectedSlip.notes}</span>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-lg font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Slip</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ============================================================================
// 2. EMPLOYEE RELATIONS PAGE (Issues, Complaints & Conflicts)
// ============================================================================
export function EmployeeRelationsPage() {
  const dateFmt = useDateFormat();
  const [cases, setCases] = useState<EmployeeRelationCaseItem[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [activeCase, setActiveCase] = useState<EmployeeRelationCaseItem | null>(null);

  const [empId, setEmpId] = useState('');
  const [category, setCategory] = useState('WORKPLACE_ISSUE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');

  const [updateStatus, setUpdateStatus] = useState('IN_REVIEW');
  const [resolutionNotes, setResolutionNotes] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [relRes, empRes] = await Promise.all([
        hrApi.listRelations(),
        clientApi.getEmployees().catch(() => ({ data: { data: [] } })),
      ]);
      setCases(Array.isArray(relRes.data?.data) ? relRes.data.data : []);
      const empList = Array.isArray(empRes.data?.data) ? empRes.data.data : [];
      setEmployees(empList);
      if (empList.length > 0 && !empId) {
        setEmpId(empList[0].employeeId);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not load employee relations cases.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = employees.find((x) => x.employeeId === empId);
    try {
      await hrApi.createRelation({
        employeeId: empId || 'EMP-001',
        employeeName: target?.fullName || empId,
        department: target?.department || 'Operations',
        category,
        title,
        description,
        priority,
      });
      toast.success('Employee concern logged for HR action.');
      setTitle('');
      setDescription('');
      setCreateOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to log case.');
    }
  };

  const handleSaveResolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase) return;
    try {
      await hrApi.updateRelation(activeCase.id, {
        status: updateStatus,
        resolutionNotes,
      });
      toast.success(`Case ${activeCase.caseCode} updated.`);
      setActiveCase(null);
      await loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not update case.');
    }
  };

  const filtered = cases.filter((c) => filter === 'ALL' || c.status === filter);
  const openCount = cases.filter((c) => c.status === 'OPEN').length;
  const reviewCount = cases.filter((c) => c.status === 'IN_REVIEW').length;
  const resolvedCount = cases.filter((c) => c.status === 'RESOLVED' || c.status === 'CLOSED').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <MessageSquareWarning className="w-4 h-4 text-blue-600" />
            <span>Workplace Issues, Complaints &amp; Conflicts</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">Employee Relations</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track employee complaints, solve team conflicts fairly, and keep clear notes on every resolution.
          </p>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>Log Employee Issue</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Open Issues</p>
          <p className="text-2xl font-bold text-rose-600 mt-1 font-mono">{openCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Waiting for HR review</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">In Review</p>
          <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{reviewCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">HR discussion underway</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Resolved Cases</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{resolvedCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Solved &amp; documented</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'OPEN', 'IN_REVIEW', 'RESOLVED'].map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              filter === st ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {st === 'ALL' ? 'All Cases' : st === 'IN_REVIEW' ? 'In Review' : st.charAt(0) + st.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-full bg-white p-8 rounded-xl border border-slate-200 text-center text-xs text-slate-400">
            Loading employee relations cases...
          </div>
        ) : filtered.length === 0 ? (
          <div className="col-span-full bg-white p-8 rounded-xl border border-slate-200 text-center text-xs text-slate-400">
            No employee cases match this filter.
          </div>
        ) : (
          filtered.map((c) => (
            <div key={c.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {c.caseCode} &bull; {c.category.replace(/_/g, ' ')}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 mt-1.5">{c.title}</h3>
                  <p className="text-[11px] text-slate-500">
                    {c.employeeName} ({c.employeeId}) &bull; {c.department}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    c.status === 'RESOLVED' || c.status === 'CLOSED'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : c.status === 'IN_REVIEW'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {c.status.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{c.description}</p>
              {c.resolutionNotes && (
                <div className="p-2.5 bg-emerald-50/70 border border-emerald-200/70 rounded-lg text-[11px] text-emerald-900">
                  <strong>HR Resolution:</strong> {c.resolutionNotes}
                </div>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Logged: {c.createdAt ? formatDisplayDate(c.createdAt, dateFmt) : 'Recently'}</span>
                <button
                  onClick={() => {
                    setActiveCase(c);
                    setUpdateStatus(c.status === 'OPEN' ? 'IN_REVIEW' : c.status);
                    setResolutionNotes(c.resolutionNotes || '');
                  }}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg cursor-pointer"
                >
                  Update / Resolve
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Case Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Log Employee Issue or Conflict">
        <form onSubmit={handleCreateCase} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Employee</label>
            <select
              value={empId}
              onChange={(e) => setEmpId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {employees.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.fullName} ({emp.employeeId})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="WORKPLACE_ISSUE">Workplace Issue</option>
                <option value="COMPLAINT">Formal Complaint</option>
                <option value="CONFLICT">Team Conflict</option>
                <option value="POLICY_BREACH">Policy Concern</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Subject / Short Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Shift timing conflict or workspace safety concern"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Details</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what happened in simple words..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold">
              Submit Case
            </button>
          </div>
        </form>
      </Modal>

      {/* Resolve Case Modal */}
      <Modal
        isOpen={Boolean(activeCase)}
        onClose={() => setActiveCase(null)}
        title={`Resolve Case • ${activeCase?.caseCode || ''}`}
      >
        <form onSubmit={handleSaveResolution} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Case Status</label>
            <select
              value={updateStatus}
              onChange={(e) => setUpdateStatus(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="OPEN">Open</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">HR Resolution Notes</label>
            <textarea
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Write how the issue or conflict was resolved..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveCase(null)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold">
              Save Resolution
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// 3. HR POLICIES & LABOUR LAW COMPLIANCE PAGE
// ============================================================================
export function HrPoliciesPage() {
  const dateFmt = useDateFormat();
  const [policies, setPolicies] = useState<HrPolicyDocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [viewPolicy, setViewPolicy] = useState<HrPolicyDocumentItem | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('LABOUR_LAW');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [complianceStatus, setComplianceStatus] = useState('COMPLIANT');

  const loadPolicies = async () => {
    setLoading(true);
    try {
      const res = await hrApi.listPolicies();
      setPolicies(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not load HR policies.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPolicies();
  }, []);

  const handlePublishPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await hrApi.createPolicy({
        title,
        category,
        summary,
        details,
        effectiveDate,
        complianceStatus,
      });
      toast.success('New HR policy published.');
      setTitle('');
      setSummary('');
      setDetails('');
      setAddOpen(false);
      await loadPolicies();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to publish policy.');
    }
  };

  const handleToggleCompliance = async (policy: HrPolicyDocumentItem) => {
    const next = policy.complianceStatus === 'COMPLIANT' ? 'REVIEW_DUE' : 'COMPLIANT';
    try {
      await hrApi.updatePolicy(policy.id, { complianceStatus: next });
      toast.success(`Updated "${policy.title}" status.`);
      await loadPolicies();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not update policy.');
    }
  };

  const compliantCount = policies.filter((p) => p.complianceStatus === 'COMPLIANT').length;
  const reviewCount = policies.filter((p) => p.complianceStatus !== 'COMPLIANT').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Company Rules &amp; Labour Law Compliance</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">HR Policies &amp; Compliance</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Maintain clear company rules, working hour guidelines, and labour law compliance checks.
          </p>
        </div>

        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>Add Company Policy</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Total Active Policies</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{policies.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Shared company guidelines</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Labour Law Compliant</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{compliantCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Verified &amp; up to date</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Needs HR Review</p>
          <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{reviewCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Scheduled compliance updates</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-full bg-white p-8 rounded-xl border border-slate-200 text-center text-xs text-slate-400">
            Loading policies...
          </div>
        ) : (
          policies.map((p) => (
            <div key={p.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                    {p.policyCode} &bull; {p.category.replace(/_/g, ' ')}
                  </span>
                  <span
                    className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      p.complianceStatus === 'COMPLIANT'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{p.complianceStatus === 'COMPLIANT' ? 'Compliant' : 'Review Due'}</span>
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 mt-2">{p.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{p.summary}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Effective: {formatDisplayDate(p.effectiveDate, dateFmt)}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setViewPolicy(p)}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg cursor-pointer"
                  >
                    <FileText className="w-3 h-3" />
                    <span>Read</span>
                  </button>
                  <button
                    onClick={() => handleToggleCompliance(p)}
                    className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded-lg cursor-pointer"
                  >
                    Toggle Status
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Policy Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Publish Company HR Policy">
        <form onSubmit={handlePublishPolicy} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Policy Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Overtime & Weekly Off Labour Rules"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="LABOUR_LAW">Labour Law</option>
                <option value="LEAVE_ATTENDANCE">Leave &amp; Attendance</option>
                <option value="CODE_OF_CONDUCT">Code of Conduct</option>
                <option value="SAFETY_COMPLIANCE">Safety &amp; Compliance</option>
                <option value="PAYROLL_BENEFITS">Payroll &amp; Benefits</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Effective Date</label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                required
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Short Summary</label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Simple 1-sentence summary for employees"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Full Policy Rules</label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Write clear step-by-step company policy guidelines..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Compliance Status</label>
            <select
              value={complianceStatus}
              onChange={(e) => setComplianceStatus(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="COMPLIANT">Compliant</option>
              <option value="REVIEW_DUE">Review Due</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold">
              Publish Policy
            </button>
          </div>
        </form>
      </Modal>

      {/* Read Policy Modal */}
      <Modal isOpen={Boolean(viewPolicy)} onClose={() => setViewPolicy(null)} title={viewPolicy?.title || 'Policy Details'}>
        {viewPolicy && (
          <div className="space-y-3 text-xs">
            <p className="text-slate-500">
              {viewPolicy.policyCode} &bull; Effective {formatDisplayDate(viewPolicy.effectiveDate, dateFmt)} &bull; Updated by{' '}
              {viewPolicy.updatedBy || 'HR Team'}
            </p>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium">
              {viewPolicy.summary}
            </div>
            <p className="text-slate-700 leading-relaxed whitespace-pre-line">{viewPolicy.details || viewPolicy.summary}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}

