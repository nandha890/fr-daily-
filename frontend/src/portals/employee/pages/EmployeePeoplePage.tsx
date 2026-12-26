import { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Building,
  Briefcase,
  Mail,
  Phone,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { clientEmployeeService, ClientStaffEmployee } from '../../../services/clientEmployeeService';
import { clientApi } from '../../../services/api';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

export default function EmployeePeoplePage() {
  const dateFmt = useDateFormat();
  const [employees, setEmployees] = useState<ClientStaffEmployee[]>([]);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [viewMode, setViewMode] = useState<'GRID' | 'TABLE'>('GRID');

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    let staffList: ClientStaffEmployee[] = [];
    try {
      const res = await clientApi.getEmployees();
      if (res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        staffList = res.data.data.map((b: any) => ({
          id: b.id || `emp-${b.employeeId}`,
          employeeId: b.employeeId,
          fullName: b.fullName || `${b.firstName || ''} ${b.lastName || ''}`.trim() || b.employeeId,
          email: b.email || 'staff@nandhalogistics.com',
          phone: b.phone || '+91 98480 00000',
          department: b.department || 'Logistics & Supply Chain',
          designation: b.designation || 'Operations Specialist',
          role: b.roles?.[0]?.replace('ROLE_', '').replace('CLIENT_', '').replace('_', ' ') || 'Client Employee',
          status: (b.status === 'ACTIVE' ? 'ACTIVE' : 'ACTIVE') as 'ACTIVE',
          joiningDate: b.dateOfJoining || b.joiningDate || '2026-01-10',
        }));
      }
    } catch { }

    if (staffList.length === 0) {
      staffList = clientEmployeeService.getEmployees();
    }
    setEmployees(staffList);
  };

  const departments = Array.from(new Set(employees.map((e) => e.department).filter(Boolean)));
  const designations = Array.from(new Set(employees.map((e) => e.designation).filter(Boolean)));
  const activeCount = employees.filter((e) => e.status === 'ACTIVE').length;

  const filtered = employees.filter((emp) => {
    const q = search.toLowerCase();
    const matchesSearch =
      emp.fullName.toLowerCase().includes(q) ||
      emp.employeeId.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q) ||
      emp.designation.toLowerCase().includes(q);

    const matchesDept = !departmentFilter || emp.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Users className="w-4 h-4 text-blue-600" />
            <span>People Management &bull; Company Staff Directory</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">People Management &bull; Organization Directory</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Connect with colleagues, view operational reporting lines, departments, and contact details across Nandha Logistics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={loadStaff}
            className="p-2 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            title="Refresh Directory"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <div className="flex bg-slate-200/70 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('GRID')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition ${viewMode === 'GRID' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'
                }`}
            >
              Cards
            </button>
            <button
              onClick={() => setViewMode('TABLE')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition ${viewMode === 'TABLE' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'
                }`}
            >
              Table
            </button>
          </div>
        </div>
      </div>

      {/* 4 Stat Cards matching Client Admin 100% */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Workforce</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 font-mono">{employees.length}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Registered staff</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Active Employees</p>
            <p className="text-2xl font-bold text-blue-600 mt-1 font-mono">{activeCount}</p>
            <p className="text-[11px] text-blue-600 font-semibold mt-0.5">Full-time &amp; On-Duty</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Departments</p>
            <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{departments.length || 1}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Functional units</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Building className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Designations</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1 font-mono">{designations.length || 1}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Unique job titles</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar matching Client Admin */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by employee name, ID, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Filter Dept:</span>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="w-full md:w-auto max-w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* View Mode: Cards or Table */}
      {viewMode === 'GRID' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((emp) => {
            const isManager =
              emp.role.includes('Admin') ||
              emp.designation.includes('Lead') ||
              emp.designation.includes('Director');
            return (
              <div
                key={emp.id}
                className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-bold text-sm flex items-center justify-center border border-blue-200">
                        {emp.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 leading-tight">
                          {emp.fullName}
                        </h3>
                        <p className="text-[11px] font-semibold text-blue-600 mt-0.5">
                          {emp.designation}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${isManager
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                    >
                      {isManager ? 'Reporting Lead' : 'Active'}
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center space-x-2">
                      <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{emp.department}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold">
                        {emp.employeeId}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Joined {formatDisplayDate(emp.joiningDate, dateFmt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 1-Click Call & Email */}
                <div className="pt-2 flex items-center space-x-2">
                  <a
                    href={`tel:${emp.phone.replace(/\s+/g, '')}`}
                    className="flex-1 py-2 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call</span>
                  </a>
                  <a
                    href={`mailto:${emp.email}`}
                    className="flex-1 py-2 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Employee ID</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Designation</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-900 flex items-center space-x-2">
                      <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center">
                        {emp.fullName.charAt(0).toUpperCase()}
                      </div>
                      <span>{emp.fullName}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-600">{emp.employeeId}</td>
                    <td className="py-3.5 px-4 text-slate-600">{emp.department}</td>
                    <td className="py-3.5 px-4 font-semibold text-blue-600">{emp.designation}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <div>{emp.phone}</div>
                      <div className="text-[10px] text-slate-400">{emp.email}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {emp.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
