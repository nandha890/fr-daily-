import { useState } from 'react';
import {
  Search,
  Phone,
  Mail,
  Building2
} from 'lucide-react';
import { DEFAULT_CLIENT_STAFF, ClientStaffEmployee } from '../../../services/clientEmployeeService';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

export default function EmployeeTeamPage() {
  const dateFmt = useDateFormat();
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');

  const teamMembers: ClientStaffEmployee[] = DEFAULT_CLIENT_STAFF;

  const departments = ['ALL', 'Operations', 'Warehouse', 'Fleet', 'Management'];

  const filtered = teamMembers.filter((member) => {
    const matchesSearch =
      member.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.designation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDept =
      departmentFilter === 'ALL' ||
      member.department.toLowerCase().includes(departmentFilter.toLowerCase());

    return matchesSearch && matchesDept;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Nandha Logistics &bull; Team Contacts
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Easily find your colleagues, phone numbers, and reporting managers across our company.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search colleague by name or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center space-x-1.5 self-start sm:self-auto overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {departments.map((dept) => (
            <button
              key={dept}
              onClick={() => setDepartmentFilter(dept)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                departmentFilter === dept
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {dept === 'ALL' ? 'All Staff' : dept}
            </button>
          ))}
        </div>
      </div>

      {/* Team Member Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((member) => {
          const isManager = member.role.includes('Admin') || member.designation.includes('Lead') || member.designation.includes('Director');
          return (
            <div
              key={member.id}
              className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all space-y-3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-bold text-sm flex items-center justify-center border border-blue-200">
                      {member.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 leading-tight">
                        {member.fullName}
                      </h3>
                      <p className="text-[11px] font-semibold text-blue-600 mt-0.5">
                        {member.designation}
                      </p>
                    </div>
                  </div>

                  {isManager && (
                    <span className="text-[9px] font-black uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-full">
                      Reporting Lead
                    </span>
                  )}
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{member.department}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold">
                      {member.employeeId}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Joined {formatDisplayDate(member.joiningDate, dateFmt)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons: 1-Click Call & Email */}
              <div className="pt-2 flex items-center space-x-2">
                <a
                  href={`tel:${member.phone.replace(/\s+/g, '')}`}
                  className="flex-1 py-2 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
                <a
                  href={`mailto:${member.email}`}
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
    </div>
  );
}
