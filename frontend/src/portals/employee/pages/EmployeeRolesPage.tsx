import { useState, useEffect } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  Building2,
  Key
} from 'lucide-react';
import { rbacApi } from '../../../services/api';

export default function EmployeeRolesPage() {
  const [user, setUser] = useState<any>(() => {
    const userJson = localStorage.getItem('frdaily_user');
    return userJson ? JSON.parse(userJson) : null;
  });

  useEffect(() => {
    rbacApi
      .myPermissions()
      .then((res) => {
        if (res.data?.data) {
          setUser(res.data.data);
          localStorage.setItem('frdaily_user', JSON.stringify(res.data.data));
        }
      })
      .catch(() => {});
  }, []);

  const employeeName = user?.fullName || 'Nandha';
  const employeeEmail = user?.email || 'mancha.nandha@gmail.com';
  const employeeId = user?.employeeId || 'EMP-001';
  const activeRoles: string[] = Array.isArray(user?.roles) ? user.roles : ['CLIENT_EMPLOYEE'];
  const modulePerms: string[] = Array.isArray(user?.modulePermissions) && user.modulePermissions.length > 0
    ? user.modulePermissions
    : ['ATTENDANCE', 'LEAVES', 'TASKS', 'ONBOARDING', 'TRAINING', 'PROFILE'];

  const hasPerm = (code: string) => modulePerms.includes(code);

  const rolePermissions = [
    { module: 'Overview & Dashboard', access: 'Allowed', description: 'View workday summary, 1-click Clock In / Clock Out, and notice board' },
    { module: 'Hire (Internal Openings & Referrals)', access: 'Allowed', description: 'Browse open positions and submit candidate referrals for bonuses' },
    { module: 'Onboard (Checklists & Documents)', access: hasPerm('ONBOARDING') ? 'Allowed' : 'Protected', description: 'Submit bank account details, emergency contact, and verify welcome kit' },
    { module: 'Performance & Appraisal', access: 'Allowed', description: 'View quarterly review score, manager feedback, and self-appraisal goals' },
    { module: 'People Management (Directory)', access: 'Allowed', description: 'View company staff roster, reporting managers, and phone/email contacts' },
    { module: 'Attendance & Leave', access: hasPerm('ATTENDANCE') || hasPerm('LEAVES') ? 'Allowed' : 'Protected', description: 'Log daily shifts, track worked hours, apply for leaves and view approval status' },
    { module: 'Task Management', access: hasPerm('TASKS') ? 'Allowed' : 'Protected', description: 'View assigned tasks, transition status to In-Progress / Done, add personal to-dos' },
    { module: 'Train & Accelerate', access: hasPerm('TRAINING') ? 'Allowed' : 'Protected', description: 'Take training courses, review safety operating guides, and track skill progress' },
    { module: 'Exit & Alumni', access: 'Allowed', description: 'View handover checklists, no-dues status, and request experience certificate' },
    { module: 'Platform & Global RBAC Settings', access: 'Protected', description: 'Reserved exclusively for Client Admin (Nandha Mancha) to prevent unauthorized tampering' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-purple-600" />
            <span>Role-Based Access Control &bull; Security Policy</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Users &amp; Roles &bull; My Access Rights</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent view of your assigned role, security boundaries, and permitted operations in Nandha Logistics.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1.5 rounded-lg bg-purple-50 text-purple-700 font-bold text-xs border border-purple-200 flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4 text-purple-600" />
            <span>Role: {activeRoles.join(', ')}</span>
          </span>
        </div>
      </div>

      {/* 3 Summary Cards matching Client Admin */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Active Role</p>
            <p className="text-xl font-bold text-purple-700 mt-1">Client Employee</p>
            <p className="text-[11px] text-slate-400 mt-0.5">{employeeId} &bull; {employeeName}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <Key className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Reporting Manager</p>
            <p className="text-lg font-bold text-blue-600 mt-1">
              {user?.reportingManagerName || 'Suresh Kumar'}
            </p>
            <p className="text-[11px] text-blue-600 font-semibold mt-0.5">
              {user?.reportingManagerId || 'EMP-RM-01'} &rarr; Reports to Manager &rarr; Super Admin
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Allowed Actions</p>
            <p className="text-xl font-bold text-emerald-600 mt-1 font-mono">USE &bull; VIEW</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Self-Service Workforce Actions</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Permission Matrix Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Module Access &amp; Permissions Matrix</h2>
            <p className="text-xs text-slate-500">Permissions configured for your account: {employeeEmail}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">System Module</th>
                <th className="py-3 px-4">Access Status</th>
                <th className="py-3 px-4">Permitted Scope &amp; Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rolePermissions.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 transition">
                  <td className="py-3.5 px-4 font-bold text-slate-900">{row.module}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        row.access === 'Allowed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {row.access === 'Allowed' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                          <span>Full Self-Service</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3 mr-1 text-slate-500" />
                          <span>Admin Protected</span>
                        </>
                      )}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 max-w-lg leading-relaxed">{row.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
