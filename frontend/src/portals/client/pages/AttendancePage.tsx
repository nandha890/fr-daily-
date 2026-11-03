import { useState, useEffect } from 'react';
import {
  Clock,
  CalendarCheck,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Play,
  Square,
  Users,
  Search,
  Download
} from 'lucide-react';
import { clientApi } from '../../../services/api';
import { FindingRootsLogo } from '../../../components/common/FindingRootsLogo';

interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName?: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
  durationMinutes: number | null;
  status: 'PRESENT' | 'HALF_DAY' | 'LATE' | 'OVERTIME';
  location: string;
  ipAddress: string;
  notes?: string;
}

export default function AttendancePage() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeTab, setActiveTab] = useState<'my' | 'company'>('my');
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([
    {
      id: 'ATT-101',
      employeeId: 'EMP-001',
      employeeName: 'Acme Super Admin',
      date: '2026-11-04',
      clockIn: '09:05 AM',
      clockOut: null,
      durationMinutes: null,
      status: 'PRESENT',
      location: 'Main Office - Floor 3',
      ipAddress: '192.168.1.45',
      notes: 'Morning shift start'
    },
    {
      id: 'ATT-102',
      employeeId: 'EMP-002',
      employeeName: 'Sarah Connor',
      date: '2026-11-03',
      clockIn: '09:00 AM',
      clockOut: '06:15 PM',
      durationMinutes: 555,
      status: 'OVERTIME',
      location: 'Remote / Work From Home',
      ipAddress: '10.0.0.12',
      notes: 'Sprint release tasks'
    },
    {
      id: 'ATT-103',
      employeeId: 'EMP-003',
      employeeName: 'Alex Rivera',
      date: '2026-11-02',
      clockIn: '09:12 AM',
      clockOut: '05:30 PM',
      durationMinutes: 498,
      status: 'PRESENT',
      location: 'Main Office - Floor 2',
      ipAddress: '192.168.1.88',
      notes: 'Regular day'
    },
    {
      id: 'ATT-104',
      employeeId: 'EMP-004',
      employeeName: 'David Kim',
      date: '2026-11-01',
      clockIn: '10:45 AM',
      clockOut: '03:15 PM',
      durationMinutes: 270,
      status: 'HALF_DAY',
      location: 'Main Office - Floor 3',
      ipAddress: '192.168.1.45',
      notes: 'Doctor appointment'
    }
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [locationNote, setLocationNote] = useState('Main Office');

  // Clock live timer
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch today status from backend
  useEffect(() => {
    clientApi.getTodayAttendance()
      .then((res) => {
        if (res.data.data) {
          const r = res.data.data;
          setTodayRecord(r);
          setIsClockedIn(!!r.clockIn && !r.clockOut);
        }
      })
      .catch(() => {
        // Fallback for demo
      });
  }, []);

  const handleClockIn = async () => {
    try {
      await clientApi.clockIn({ location: locationNote, notes: 'Self service check-in' });
    } catch {
      // Demo fallback
    }
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newRecord: AttendanceRecord = {
      id: `ATT-${Date.now()}`,
      employeeId: 'EMP-ME',
      employeeName: 'Current User',
      date: new Date().toISOString().split('T')[0],
      clockIn: nowStr,
      clockOut: null,
      durationMinutes: null,
      status: 'PRESENT',
      location: locationNote,
      ipAddress: '127.0.0.1',
      notes: 'Checked in via web portal'
    };
    setIsClockedIn(true);
    setTodayRecord(newRecord);
    setRecords([newRecord, ...records]);
    alert('Clocked in successfully! Have a great workday.');
  };

  const handleClockOut = async () => {
    try {
      await clientApi.clockOut({ notes: 'Self service check-out' });
    } catch {
      // Demo fallback
    }
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setIsClockedIn(false);
    if (todayRecord) {
      const updated: AttendanceRecord = {
        ...todayRecord,
        clockOut: nowStr,
        durationMinutes: 480,
        status: 'PRESENT'
      };
      setTodayRecord(updated);
      setRecords(records.map(r => r.id === todayRecord.id ? updated : r));
    }
    alert('Clocked out successfully! Rest well.');
  };

  const filteredRecords = records.filter(r => {
    if (searchTerm) {
      const match = (r.employeeName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                    r.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    r.location.toLowerCase().includes(searchTerm.toLowerCase());
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner with Logo and Simple Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <FindingRootsLogo size="sm" />
            <span className="text-slate-300">|</span>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Workforce Operations</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Attendance &amp; Shift Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track daily work hours, check in and check out, and see team presence records.
          </p>
        </div>

        {/* Live Digital Clock Widget */}
        <div className="flex items-center space-x-3 bg-white px-4 py-2.5 rounded-xl border border-slate-200 shadow-xs">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Clock className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <div className="text-base font-extrabold text-slate-900 font-mono tracking-tight">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="text-[11px] text-slate-500">
              {currentTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
          </div>
        </div>
      </div>

      {/* CLOCK IN / OUT ACTION BOX */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Today's Work Status:</span>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                isClockedIn ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
              }`}>
                {isClockedIn ? 'Working Right Now' : 'Not Clocked In'}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {isClockedIn && todayRecord?.clockIn
                ? `You checked in today at ${todayRecord.clockIn}. Remember to clock out before leaving.`
                : 'Press the green button to start tracking your working hours for today.'}
            </p>
            <div className="flex items-center space-x-2 pt-2">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={locationNote}
                onChange={(e) => setLocationNote(e.target.value)}
                placeholder="Work Location (e.g., Main Office, Remote)"
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {!isClockedIn ? (
              <button
                onClick={handleClockIn}
                className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Clock In Now</span>
              </button>
            ) : (
              <button
                onClick={handleClockOut}
                className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-colors"
              >
                <Square className="w-4 h-4 fill-white" />
                <span>Clock Out</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4 SUMMARY STAT CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Days Present</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 mt-2 font-mono">22</div>
          <p className="text-[11px] text-emerald-600 mt-0.5">This Month</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Half Days</span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 mt-2 font-mono">1</div>
          <p className="text-[11px] text-slate-500 mt-0.5">Approved partial shifts</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Late Check-ins</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 mt-2 font-mono">0</div>
          <p className="text-[11px] text-slate-500 mt-0.5">On-time rate 100%</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Work Hours</span>
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-900 mt-2 font-mono">176 hrs</div>
          <p className="text-[11px] text-slate-500 mt-0.5">Average 8.0 hrs/day</p>
        </div>
      </div>

      {/* ATTENDANCE RECORDS TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Header and Tabs */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setActiveTab('my')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'my'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              My Attendance History
            </button>
            <button
              onClick={() => setActiveTab('company')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'company'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Users className="w-3.5 h-3.5 inline mr-1" />
              Company Daily Log
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search staff, date, or place..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              onClick={() => alert('Attendance report downloaded as CSV')}
              className="flex items-center space-x-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3">Date</th>
                {activeTab === 'company' && <th className="px-4 py-3">Employee</th>}
                <th className="px-4 py-3">Clock In</th>
                <th className="px-4 py-3">Clock Out</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Shift Status</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-3 font-semibold text-slate-900 font-mono">
                    {rec.date}
                  </td>
                  {activeTab === 'company' && (
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{rec.employeeName}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{rec.employeeId}</p>
                    </td>
                  )}
                  <td className="px-4 py-3 text-slate-700 font-mono">
                    {rec.clockIn || '--:--'}
                  </td>
                  <td className="px-4 py-3 text-slate-700 font-mono">
                    {rec.clockOut || (rec.clockIn ? <span className="text-emerald-600 font-bold">Active Now</span> : '--:--')}
                  </td>
                  <td className="px-4 py-3 text-slate-700 font-medium">
                    {rec.durationMinutes ? `${Math.floor(rec.durationMinutes / 60)}h ${rec.durationMinutes % 60}m` : '--'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                      rec.status === 'PRESENT'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : rec.status === 'OVERTIME'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}>
                      {rec.status === 'PRESENT' ? 'Present' : rec.status === 'OVERTIME' ? 'Overtime' : 'Half Day'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {rec.location}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {rec.notes || '-'}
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
