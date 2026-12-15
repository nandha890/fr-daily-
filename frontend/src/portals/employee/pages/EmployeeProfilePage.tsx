import {
  Mail,
  Phone,
  Calendar,
  Clock,
  ShieldCheck,
  MapPin,
  Briefcase
} from 'lucide-react';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

export default function EmployeeProfilePage() {
  const dateFmt = useDateFormat();
  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson ? JSON.parse(userJson) : null;

  const employeeName = user?.fullName || 'Nandha';
  const employeeEmail = user?.email || 'mancha.nandha@gmail.com';
  const employeeId = user?.employeeId || 'EMP-001';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          My Employment Profile
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Your official employee identity and shift details at Nandha Logistics.
        </p>
      </div>

      {/* Main Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-extrabold text-2xl flex items-center justify-center shadow-md shadow-blue-500/20">
              {employeeName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold mb-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                <span>Active Full-Time Employee</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 leading-tight">
                {employeeName}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                Operations Specialist &bull; {employeeId}
              </p>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-right sm:text-left">
            <div className="text-[10px] uppercase font-bold text-slate-400">Employer</div>
            <div className="text-xs font-bold text-slate-800">Nandha Logistics (nandha-org)</div>
            <div className="text-[10px] text-slate-500">Logistics &amp; Supply Chain Division</div>
          </div>
        </div>

        {/* Detailed Information Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-6">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Email Address</span>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-800">
              <Mail className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{employeeEmail}</span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Phone Number</span>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-800">
              <Phone className="w-4 h-4 text-blue-600 shrink-0" />
              <span>+91 98480 12345</span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Department</span>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-800">
              <Briefcase className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Logistics &amp; Supply Chain</span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Shift Timing</span>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-800">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <span>General Shift (09:00 AM - 06:00 PM)</span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Reporting Manager</span>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Nandha Mancha (Operations Lead)</span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Date of Joining</span>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-800">
              <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{formatDisplayDate(user?.joiningDate || '2026-01-10', dateFmt)}</span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Work Location</span>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-800">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Main Logistics HQ (Hyderabad Central)</span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Emergency Contact</span>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-800">
              <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>+91 98480 99999 (Family)</span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Access Permissions</span>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0" />
              <span>Client Employee Self-Service</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
