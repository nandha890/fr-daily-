import React, { useState } from 'react';
import {
  Settings,
  Bell,
  Building2,
  Save
} from 'lucide-react';
import { toast } from '../../../components/common/Toast';

export default function EmployeeSettingsPage() {
  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson ? JSON.parse(userJson) : null;
  const userName = user?.fullName || 'Nandha';
  const userEmail = user?.email || 'mancha.nandha@gmail.com';
  const employeeId = user?.employeeId || 'EMP-001';

  const [phone, setPhone] = useState('+91 98480 12345');
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [shiftReminders, setShiftReminders] = useState(true);
  const [taskAlerts, setTaskAlerts] = useState(true);

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Your settings and alert preferences have been saved.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Settings className="w-4 h-4 text-blue-600" />
            <span>Preferences &bull; Profile</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Account &amp; Workspace Settings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your personal profile, alert notifications, shift alerts, and preferences.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal Details Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-blue-600" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Employment Profile
            </h2>
          </div>

          <form onSubmit={handleSavePreferences} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                disabled
                value={userName}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 font-bold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Employee Code</label>
                <input
                  type="text"
                  disabled
                  value={employeeId}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Assigned Tenant</label>
                <input
                  type="text"
                  disabled
                  value="Nandha Logistics"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Official Email</label>
              <input
                type="email"
                disabled
                value={userEmail}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Contact Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition shadow-xs cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Profile Changes</span>
              </button>
            </div>
          </form>
        </div>

        {/* Notification Preferences */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <Bell className="w-4 h-4 text-emerald-600" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Notification Preferences
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
              <div>
                <p className="font-bold text-slate-900">Shift Clock-In Reminders</p>
                <p className="text-[11px] text-slate-500">Alert 10 minutes before 09:00 AM shift starts</p>
              </div>
              <input
                type="checkbox"
                checked={shiftReminders}
                onChange={() => setShiftReminders(!shiftReminders)}
                className="w-4 h-4 text-blue-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
              <div>
                <p className="font-bold text-slate-900">Task Assignment Alerts</p>
                <p className="text-[11px] text-slate-500">Notify when manager assigns new job to you</p>
              </div>
              <input
                type="checkbox"
                checked={taskAlerts}
                onChange={() => setTaskAlerts(!taskAlerts)}
                className="w-4 h-4 text-blue-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
              <div>
                <p className="font-bold text-slate-900">Leave Approval Emails</p>
                <p className="text-[11px] text-slate-500">Receive email notification when leave is approved</p>
              </div>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={() => setEmailAlerts(!emailAlerts)}
                className="w-4 h-4 text-blue-600 rounded cursor-pointer"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 text-blue-900 text-xs leading-relaxed">
            <span className="font-bold block mb-0.5">Assigned Shift Hours:</span>
            <span>General Day Shift (09:00 AM - 06:00 PM IST) at Main Logistics HQ. Lunch break: 01:00 PM - 02:00 PM.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
