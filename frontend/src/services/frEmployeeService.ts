export interface FrEmployee {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  role: string;
  status: 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE';
  joiningDate: string;
}

export interface FrAttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  loginTime: string | null;
  logoutTime: string | null;
  durationMinutes: number | null;
  status: 'LOGGED_IN' | 'COMPLETED' | 'HALF_DAY' | 'ABSENT';
  location: string;
  notes?: string;
}

export interface FrLeaveRequest {
  id: string;
  leaveCode: string;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: 'CASUAL' | 'SICK' | 'PAID' | 'EMERGENCY';
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  appliedAt: string;
  reviewedAt?: string;
}

export interface FrTask {
  id: string;
  taskCode: string;
  title: string;
  description: string;
  assignedToEmployeeId: string;
  assignedToName: string;
  department: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  dueDate: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  createdAt: string;
  completedAt?: string;
}

const EMPLOYEES_STORAGE_KEY = 'frdaily_finding_roots_employees';
const ATTENDANCE_STORAGE_KEY = 'frdaily_finding_roots_attendance';
const LEAVES_STORAGE_KEY = 'frdaily_finding_roots_leaves';
const TASKS_STORAGE_KEY = 'frdaily_finding_roots_tasks';

export const RAM_EMPLOYEE: FrEmployee = {
  id: 'fr-emp-ram',
  employeeId: 'FR-002',
  fullName: 'ram',
  email: 'ram@gmail.com',
  phone: '+91 98765 43210',
  department: 'Engineering & Development',
  designation: 'Software Developer',
  role: 'Software Developer',
  status: 'ACTIVE',
  joiningDate: '2026-11-01',
};

export const RAM_NOV_ATTENDANCE: FrAttendanceRecord[] = [
  {
    id: 'fr-att-ram-20261112',
    employeeId: 'FR-002',
    employeeName: 'ram',
    department: 'Engineering & Development',
    date: '2026-11-12',
    loginTime: '09:00 AM',
    logoutTime: null,
    durationMinutes: null,
    status: 'LOGGED_IN',
    location: 'Finding Roots HQ',
    notes: 'Active internal shift - Engineering & Development',
  },
  {
    id: 'fr-att-ram-20261111',
    employeeId: 'FR-002',
    employeeName: 'ram',
    department: 'Engineering & Development',
    date: '2026-11-11',
    loginTime: '09:05 AM',
    logoutTime: '05:40 PM',
    durationMinutes: 515,
    status: 'COMPLETED',
    location: 'Finding Roots HQ',
    notes: 'Sprint development & feature testing',
  },
  {
    id: 'fr-att-ram-20261110',
    employeeId: 'FR-002',
    employeeName: 'ram',
    department: 'Engineering & Development',
    date: '2026-11-10',
    loginTime: '08:50 AM',
    logoutTime: '05:25 PM',
    durationMinutes: 515,
    status: 'COMPLETED',
    location: 'Finding Roots HQ',
    notes: 'System optimization & API bugfixes',
  },
  {
    id: 'fr-att-ram-20261109',
    employeeId: 'FR-002',
    employeeName: 'ram',
    department: 'Engineering & Development',
    date: '2026-11-09',
    loginTime: '09:10 AM',
    logoutTime: '05:35 PM',
    durationMinutes: 505,
    status: 'COMPLETED',
    location: 'Finding Roots HQ',
    notes: 'Internal team management module review',
  },
  {
    id: 'fr-att-ram-20261106',
    employeeId: 'FR-002',
    employeeName: 'ram',
    department: 'Engineering & Development',
    date: '2026-11-06',
    loginTime: '09:00 AM',
    logoutTime: '05:00 PM',
    durationMinutes: 480,
    status: 'COMPLETED',
    location: 'Finding Roots HQ',
    notes: 'Weekly sprint review & code delivery',
  },
  {
    id: 'fr-att-ram-20261105',
    employeeId: 'FR-002',
    employeeName: 'ram',
    department: 'Engineering & Development',
    date: '2026-11-05',
    loginTime: '09:05 AM',
    logoutTime: '05:30 PM',
    durationMinutes: 505,
    status: 'COMPLETED',
    location: 'Finding Roots HQ',
    notes: 'Database indexing and performance check',
  },
  {
    id: 'fr-att-ram-20261104',
    employeeId: 'FR-002',
    employeeName: 'ram',
    department: 'Engineering & Development',
    date: '2026-11-04',
    loginTime: '08:55 AM',
    logoutTime: '05:15 PM',
    durationMinutes: 500,
    status: 'COMPLETED',
    location: 'Finding Roots HQ',
    notes: 'Leave management & task boards setup',
  },
  {
    id: 'fr-att-ram-20261103',
    employeeId: 'FR-002',
    employeeName: 'ram',
    department: 'Engineering & Development',
    date: '2026-11-03',
    loginTime: '09:15 AM',
    logoutTime: '05:45 PM',
    durationMinutes: 510,
    status: 'COMPLETED',
    location: 'Finding Roots HQ',
    notes: 'Staff directory & attendance integration',
  },
  {
    id: 'fr-att-ram-20261102',
    employeeId: 'FR-002',
    employeeName: 'ram',
    department: 'Engineering & Development',
    date: '2026-11-02',
    loginTime: '09:00 AM',
    logoutTime: '05:30 PM',
    durationMinutes: 510,
    status: 'COMPLETED',
    location: 'Finding Roots HQ',
    notes: 'Onboarding & workstation setup',
  },
];

export const DEFAULT_RAM_TASKS: FrTask[] = [
  {
    id: 'fr-task-ram-5',
    taskCode: 'TSK-005',
    title: 'Tenant Onboarding API Fix & Verification',
    description: 'Resolved endpoint route and verified onboarding checklist initialization in real-time.',
    assignedToEmployeeId: 'FR-002',
    assignedToName: 'ram',
    department: 'Engineering & Development',
    priority: 'HIGH',
    dueDate: '2026-11-12',
    status: 'COMPLETED',
    createdAt: '2026-11-12',
    completedAt: '2026-11-12',
  },
  {
    id: 'fr-task-ram-4',
    taskCode: 'TSK-004',
    title: 'Daily Attendance Single-Shift Deduplication',
    description: 'Enforced 1 login and end-of-shift logout per calendar date across client & internal portals.',
    assignedToEmployeeId: 'FR-002',
    assignedToName: 'ram',
    department: 'Engineering & Development',
    priority: 'HIGH',
    dueDate: '2026-11-12',
    status: 'COMPLETED',
    createdAt: '2026-11-11',
    completedAt: '2026-11-11',
  },
  {
    id: 'fr-task-ram-3',
    taskCode: 'TSK-003',
    title: 'Internal Team Role Management & Cards',
    description: 'Streamline employee roles and clear card layouts across Finding Roots internal staff operations.',
    assignedToEmployeeId: 'FR-002',
    assignedToName: 'ram',
    department: 'Engineering & Development',
    priority: 'MEDIUM',
    dueDate: '2026-11-12',
    status: 'COMPLETED',
    createdAt: '2026-11-09',
    completedAt: '2026-11-10',
  },
  {
    id: 'fr-task-ram-2',
    taskCode: 'TSK-002',
    title: 'Client Admin Real-Time Optimization',
    description: 'Ensure client admin logins operate completely on real-time tenant DB with zero mock filler data.',
    assignedToEmployeeId: 'FR-002',
    assignedToName: 'ram',
    department: 'Engineering & Development',
    priority: 'HIGH',
    dueDate: '2026-11-18',
    status: 'IN_PROGRESS',
    createdAt: '2026-11-05',
  },
  {
    id: 'fr-task-ram-1',
    taskCode: 'TSK-001',
    title: 'Develop Real-Time Attendance & Sync',
    description: 'Build and verify November live login/logout sessions and dynamic shift tracking for internal team.',
    assignedToEmployeeId: 'FR-002',
    assignedToName: 'ram',
    department: 'Engineering & Development',
    priority: 'HIGH',
    dueDate: '2026-11-15',
    status: 'IN_PROGRESS',
    createdAt: '2026-11-02',
  },
];

export const DEFAULT_RAM_LEAVES: FrLeaveRequest[] = [
  {
    id: 'fr-leave-ram-1',
    leaveCode: 'LV-001',
    employeeId: 'FR-002',
    employeeName: 'ram',
    department: 'Engineering & Development',
    leaveType: 'CASUAL',
    startDate: '2026-11-19',
    endDate: '2026-11-20',
    daysCount: 2,
    reason: 'Family event and personal travel',
    status: 'APPROVED',
    appliedAt: '2026-11-10',
    reviewedAt: '2026-11-11',
  },
  {
    id: 'fr-leave-ram-2',
    leaveCode: 'LV-002',
    employeeId: 'FR-002',
    employeeName: 'ram',
    department: 'Engineering & Development',
    leaveType: 'SICK',
    startDate: '2026-11-27',
    endDate: '2026-11-27',
    daysCount: 1,
    reason: 'Medical checkup and doctor consultation',
    status: 'PENDING',
    appliedAt: '2026-11-12',
  },
];

export const frEmployeeService = {
  getEmployees: (): FrEmployee[] => {
    let employees: FrEmployee[] = [];
    try {
      const data = localStorage.getItem(EMPLOYEES_STORAGE_KEY);
      if (data) {
        employees = JSON.parse(data);
      }
    } catch (e) {
      console.error('Error loading Finding Roots employees:', e);
    }

    // Exclude Nandha Super Admin (who is client admin, not internal employee)
    employees = employees.filter(
      (e) =>
        e.id !== 'fr-emp-001' &&
        e.employeeId !== 'FR-001' &&
        !e.fullName.toLowerCase().includes('nandha') &&
        !e.email.toLowerCase().includes('nandha')
    );

    // Ensure Ram (FR-002) is present with his role in Finding Roots internal staff
    const ramIndex = employees.findIndex(
      (e) =>
        e.fullName.toLowerCase() === 'ram' ||
        e.employeeId === 'FR-002' ||
        e.email === 'ram@gmail.com'
    );
    if (ramIndex === -1) {
      employees = [RAM_EMPLOYEE, ...employees];
    } else {
      employees[ramIndex] = {
        ...employees[ramIndex],
        designation: employees[ramIndex].designation || 'Software Developer',
        role: employees[ramIndex].role && employees[ramIndex].role !== 'Internal Staff' && employees[ramIndex].role !== 'FR_TECH'
          ? employees[ramIndex].role
          : 'Software Developer',
      };
    }
    localStorage.setItem(EMPLOYEES_STORAGE_KEY, JSON.stringify(employees));
    return employees;
  },

  addEmployee: (emp: Omit<FrEmployee, 'id' | 'employeeId'>): FrEmployee => {
    const list = frEmployeeService.getEmployees();
    const nextNum = list.length + 1;
    const pad = nextNum.toString().padStart(3, '0');
    const newEmp: FrEmployee = {
      ...emp,
      id: `fr-emp-${Date.now()}`,
      employeeId: `FR-${pad}`,
    };
    const updated = [newEmp, ...list];
    localStorage.setItem(EMPLOYEES_STORAGE_KEY, JSON.stringify(updated));
    return newEmp;
  },

  updateEmployee: (id: string, updates: Partial<FrEmployee>): FrEmployee | null => {
    const list = frEmployeeService.getEmployees();
    const index = list.findIndex((e) => e.id === id);
    if (index === -1) return null;
    list[index] = { ...list[index], ...updates };
    localStorage.setItem(EMPLOYEES_STORAGE_KEY, JSON.stringify(list));
    return list[index];
  },

  deleteEmployee: (id: string): boolean => {
    const list = frEmployeeService.getEmployees();
    const filtered = list.filter((e) => e.id !== id);
    if (filtered.length === list.length) return false;
    localStorage.setItem(EMPLOYEES_STORAGE_KEY, JSON.stringify(filtered));
    return true;
  },

  // Attendance Records (Persistent, real-time tracking for internal staff)
  getAttendanceRecords: (filterDate?: string, filterMonth?: string): FrAttendanceRecord[] => {
    let records: FrAttendanceRecord[] = [];
    try {
      const data = localStorage.getItem(ATTENDANCE_STORAGE_KEY);
      if (data) {
        records = JSON.parse(data);
      }
    } catch (e) {
      console.error('Error loading Finding Roots attendance records:', e);
    }

    // Clean out any legacy mock staff or non-internal entries
    records = records.filter(
      (r) =>
        r.employeeId !== 'FR-001' &&
        !r.employeeName.toLowerCase().includes('nandha')
    );

    // Ensure Ram's November 2026 attendance is populated
    const hasRamNov = records.some(
      (r) =>
        (r.employeeId === 'FR-002' || r.employeeName.toLowerCase() === 'ram') &&
        r.date.startsWith('2026-11')
    );

    if (!hasRamNov) {
      records = [...RAM_NOV_ATTENDANCE, ...records];
      localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(records));
    }

    // Deduplicate by employeeId + date so strictly only 1 record per employee per date exists
    const uniqueMap = new Map<string, FrAttendanceRecord>();
    for (const r of records) {
      const key = `${r.employeeId}_${r.date}`;
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, r);
      } else {
        const existing = uniqueMap.get(key)!;
        uniqueMap.set(key, {
          ...existing,
          loginTime: existing.loginTime || r.loginTime,
          logoutTime: r.logoutTime || existing.logoutTime,
          durationMinutes: Math.max(existing.durationMinutes || 0, r.durationMinutes || 0) || null,
          status: r.status === 'COMPLETED' ? 'COMPLETED' : existing.status,
          notes: r.notes || existing.notes,
        });
      }
    }
    records = Array.from(uniqueMap.values());

    if (filterDate) {
      return records.filter((r) => r.date === filterDate);
    }
    if (filterMonth) {
      return records.filter((r) => r.date.startsWith(filterMonth));
    }
    return records;
  },

  recordAttendance: (
    rec: Omit<FrAttendanceRecord, 'id'> & { id?: string }
  ): FrAttendanceRecord => {
    const list = frEmployeeService.getAttendanceRecords();
    const recordId = rec.id || `fr-att-${Date.now()}`;
    const existingIndex = list.findIndex(
      (r) => r.id === recordId || (r.employeeId === rec.employeeId && r.date === rec.date)
    );
    let updated: FrAttendanceRecord[];
    let savedRecord: FrAttendanceRecord;

    if (existingIndex >= 0) {
      const existing = list[existingIndex];
      if (existing.logoutTime && existing.status === 'COMPLETED') {
        throw new Error('Already completed today shift. Only 1 clock-in and 1 clock-out is allowed per day.');
      }
      if (rec.status === 'LOGGED_IN' && existing.loginTime && !rec.logoutTime) {
        throw new Error('Already clocked in today. Only 1 clock-in is allowed per day.');
      }
      savedRecord = {
        ...existing,
        ...rec,
        id: existing.id,
        loginTime: existing.loginTime || rec.loginTime,
        logoutTime: rec.logoutTime || existing.logoutTime,
        status: rec.status,
      };
      list[existingIndex] = savedRecord;
      updated = [...list];
    } else {
      savedRecord = {
        ...rec,
        id: recordId,
      };
      updated = [savedRecord, ...list];
    }
    localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(updated));
    return savedRecord;
  },

  deleteAttendance: (id: string): boolean => {
    const list = frEmployeeService.getAttendanceRecords();
    const filtered = list.filter((r) => r.id !== id);
    if (filtered.length === list.length) return false;
    localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(filtered));
    return true;
  },

  // -------------------------------------------------------------
  // LEAVE MANAGEMENT
  // -------------------------------------------------------------
  getLeaves: (): FrLeaveRequest[] => {
    let leaves: FrLeaveRequest[] = [];
    try {
      const data = localStorage.getItem(LEAVES_STORAGE_KEY);
      if (data) {
        leaves = JSON.parse(data);
      }
    } catch (e) {
      console.error('Error loading Finding Roots leave requests:', e);
    }

    // Ensure Ram's 2 mock leaves exist
    const hasRamLeaves = leaves.some(
      (l) => l.employeeId === 'FR-002' || l.employeeName.toLowerCase() === 'ram'
    );
    if (!hasRamLeaves) {
      leaves = [...DEFAULT_RAM_LEAVES, ...leaves];
      localStorage.setItem(LEAVES_STORAGE_KEY, JSON.stringify(leaves));
    }
    return leaves;
  },

  addLeave: (
    leave: Omit<FrLeaveRequest, 'id' | 'leaveCode' | 'daysCount' | 'appliedAt'>
  ): FrLeaveRequest => {
    const list = frEmployeeService.getLeaves();
    const nextNum = list.length + 1;
    const pad = nextNum.toString().padStart(3, '0');

    // Calculate days between start and end (minimum 1 day)
    let days = 1;
    try {
      const start = new Date(leave.startDate).getTime();
      const end = new Date(leave.endDate).getTime();
      if (!isNaN(start) && !isNaN(end) && end >= start) {
        days = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
      }
    } catch (e) {
      days = 1;
    }

    const newLeave: FrLeaveRequest = {
      ...leave,
      id: `fr-leave-${Date.now()}`,
      leaveCode: `LV-${pad}`,
      daysCount: Math.max(1, days),
      appliedAt: new Date().toISOString().split('T')[0],
    };

    const updated = [newLeave, ...list];
    localStorage.setItem(LEAVES_STORAGE_KEY, JSON.stringify(updated));
    return newLeave;
  },

  updateLeaveStatus: (
    id: string,
    status: 'APPROVED' | 'REJECTED' | 'PENDING'
  ): FrLeaveRequest | null => {
    const list = frEmployeeService.getLeaves();
    const index = list.findIndex((l) => l.id === id);
    if (index === -1) return null;

    list[index] = {
      ...list[index],
      status,
      reviewedAt: new Date().toISOString().split('T')[0],
    };
    localStorage.setItem(LEAVES_STORAGE_KEY, JSON.stringify(list));
    return list[index];
  },

  deleteLeave: (id: string): boolean => {
    const list = frEmployeeService.getLeaves();
    const filtered = list.filter((l) => l.id !== id);
    if (filtered.length === list.length) return false;
    localStorage.setItem(LEAVES_STORAGE_KEY, JSON.stringify(filtered));
    return true;
  },

  // -------------------------------------------------------------
  // TASK MANAGEMENT
  // -------------------------------------------------------------
  getTasks: (): FrTask[] => {
    try {
      const data = localStorage.getItem(TASKS_STORAGE_KEY);
      if (data) {
        let parsed: FrTask[] = JSON.parse(data);
        // Ensure all canonical day-wise tasks are included
        for (const defTask of DEFAULT_RAM_TASKS) {
          if (!parsed.some((t) => t.taskCode === defTask.taskCode)) {
            parsed.push(defTask);
          }
        }
        localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(parsed));
        return parsed;
      }
    } catch (e) {
      console.error('Error loading Finding Roots tasks:', e);
    }
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(DEFAULT_RAM_TASKS));
    return DEFAULT_RAM_TASKS;
  },

  addTask: (
    task: Omit<FrTask, 'id' | 'taskCode' | 'createdAt' | 'completedAt'>
  ): FrTask => {
    const list = frEmployeeService.getTasks();
    const nextNum = list.length + 1;
    const pad = nextNum.toString().padStart(3, '0');

    const newTask: FrTask = {
      ...task,
      id: `fr-task-${Date.now()}`,
      taskCode: `TSK-${pad}`,
      createdAt: new Date().toISOString().split('T')[0],
    };

    const updated = [newTask, ...list];
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(updated));
    return newTask;
  },

  updateTaskStatus: (
    id: string,
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
  ): FrTask | null => {
    const list = frEmployeeService.getTasks();
    const index = list.findIndex((t) => t.id === id);
    if (index === -1) return null;

    list[index] = {
      ...list[index],
      status,
      completedAt: status === 'COMPLETED' ? new Date().toISOString().split('T')[0] : undefined,
    };
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(list));
    return list[index];
  },

  updateTask: (id: string, updates: Partial<FrTask>): FrTask | null => {
    const list = frEmployeeService.getTasks();
    const index = list.findIndex((t) => t.id === id);
    if (index === -1) return null;

    list[index] = { ...list[index], ...updates };
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(list));
    return list[index];
  },

  deleteTask: (id: string): boolean => {
    const list = frEmployeeService.getTasks();
    const filtered = list.filter((t) => t.id !== id);
    if (filtered.length === list.length) return false;
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(filtered));
    return true;
  },
};

