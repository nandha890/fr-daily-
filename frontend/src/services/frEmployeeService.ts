export interface FrEmployee {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  role: string;
  systemRole?: string;
  reportingManagerId?: string;
  reportingManagerName?: string;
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
  applicantRole?: string;
  leaveType: 'CASUAL' | 'SICK' | 'PAID' | 'EMERGENCY';
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  appliedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface FrTask {
  id: string;
  taskCode: string;
  title: string;
  description: string;
  assignedToEmployeeId: string;
  assignedToName: string;
  assignedBy?: string;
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
  phone: '+91 98480 40002',
  department: 'Engineering & Development',
  designation: 'Software Developer',
  role: 'Finding Roots Employee',
  systemRole: 'FR_EMPLOYEE',
  reportingManagerId: 'FR-RM-01',
  reportingManagerName: 'Kiran Patel',
  status: 'ACTIVE',
  joiningDate: '2026-11-01',
};

export const DEFAULT_FR_CORE_TEAM: FrEmployee[] = [
  {
    id: 'fr-emp-mgr-01',
    employeeId: 'FR-MGR-01',
    fullName: 'Aarav Sharma',
    email: 'fr.manager@findingroots.com',
    phone: '+91 98480 41111',
    department: 'Engineering & Operations',
    designation: 'Finding Roots Manager',
    role: 'Finding Roots Manager',
    systemRole: 'FR_MANAGER',
    reportingManagerId: 'FR-ADM-01',
    reportingManagerName: 'Nandha Super Admin',
    status: 'ACTIVE',
    joiningDate: '2026-12-01',
  },
  {
    id: 'fr-emp-hr-01',
    employeeId: 'FR-HR-01',
    fullName: 'Meera Reddy',
    email: 'fr.hr@findingroots.com',
    phone: '+91 98480 43333',
    department: 'People Operations & HR',
    designation: 'Finding Roots HR Manager',
    role: 'Finding Roots HR Manager',
    systemRole: 'FR_HR',
    reportingManagerId: 'FR-ADM-01',
    reportingManagerName: 'Nandha Super Admin',
    status: 'ACTIVE',
    joiningDate: '2026-12-05',
  },
  {
    id: 'fr-emp-rm-01',
    employeeId: 'FR-RM-01',
    fullName: 'Kiran Patel',
    email: 'fr.rm@findingroots.com',
    phone: '+91 98480 42222',
    department: 'Engineering & Development',
    designation: 'Finding Roots Reporting Manager',
    role: 'Finding Roots Reporting Manager',
    systemRole: 'FR_REPORTING_MANAGER',
    reportingManagerId: 'FR-MGR-01',
    reportingManagerName: 'Aarav Sharma',
    status: 'ACTIVE',
    joiningDate: '2026-12-10',
  },
  RAM_EMPLOYEE,
  {
    id: 'fr-emp-adm-02',
    employeeId: 'FR-ADM-02',
    fullName: 'Divya Nair',
    email: 'fr.admin@findingroots.com',
    phone: '+91 98480 44444',
    department: 'Platform Operations & Executive',
    designation: 'Operations Administrator',
    role: 'Operations Administrator',
    systemRole: 'FR_ADMIN',
    reportingManagerId: 'FR-ADM-01',
    reportingManagerName: 'Nandha Super Admin',
    status: 'ACTIVE',
    joiningDate: '2026-12-01',
  },
  {
    id: 'fr-emp-tech-01',
    employeeId: 'FR-TECH-01',
    fullName: 'Karthik Verma',
    email: 'fr.tech@findingroots.com',
    phone: '+91 98480 45555',
    department: 'Technical Support & Infrastructure',
    designation: 'Technical Support Engineer',
    role: 'Technical Support Engineer',
    systemRole: 'FR_TECH_LOGIN',
    reportingManagerId: 'FR-MGR-01',
    reportingManagerName: 'Aarav Sharma',
    status: 'ACTIVE',
    joiningDate: '2026-12-01',
  },
];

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

    // Exclude top Platform Owner (FR-ADM-01 / nandha) from operational staff list
    employees = employees.filter(
      (e) =>
        e.id !== 'fr-emp-001' &&
        e.employeeId !== 'FR-001' &&
        e.employeeId !== 'FR-ADM-01' &&
        !e.fullName.toLowerCase().includes('nandha') &&
        !e.email.toLowerCase().includes('nandha')
    );

    // Ensure all seeded Finding Roots internal team roles (Manager, HR, Reporting Manager, Employee, Admin, Tech) exist
    DEFAULT_FR_CORE_TEAM.forEach((seedEmp) => {
      const idx = employees.findIndex(
        (e) =>
          e.employeeId === seedEmp.employeeId ||
          e.email.toLowerCase() === seedEmp.email.toLowerCase()
      );
      if (idx === -1) {
        employees.push(seedEmp);
      } else {
        employees[idx] = {
          ...employees[idx],
          systemRole: seedEmp.systemRole || employees[idx].systemRole,
          reportingManagerId: seedEmp.reportingManagerId || employees[idx].reportingManagerId,
          reportingManagerName: seedEmp.reportingManagerName || employees[idx].reportingManagerName,
        };
      }
    });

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
    status: 'APPROVED' | 'REJECTED' | 'PENDING',
    reviewedBy?: string
  ): FrLeaveRequest | null => {
    const list = frEmployeeService.getLeaves();
    const index = list.findIndex((l) => l.id === id);
    if (index === -1) return null;

    list[index] = {
      ...list[index],
      status,
      reviewedAt: new Date().toISOString().split('T')[0],
      reviewedBy: reviewedBy || list[index].reviewedBy,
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

    const currentUserName = (() => {
      try {
        const u = JSON.parse(localStorage.getItem('frdaily_user') || '{}');
        return u?.fullName || 'Nandha Super Admin';
      } catch {
        return 'Nandha Super Admin';
      }
    })();

    const newTask: FrTask = {
      ...task,
      assignedBy: task.assignedBy || currentUserName,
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

  // -------------------------------------------------------------
  // EXTENDED INTERNAL TEAM MODULES (REAL-TIME SYNCED WITH STAFF)
  // -------------------------------------------------------------
  getPositions: (): FrPosition[] => {
    try {
      const raw = localStorage.getItem(FR_POSITIONS_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {
      return [];
    }
    const defaults: FrPosition[] = [
      {
        id: 'FR-POS-1',
        title: 'Full Stack Software Engineer',
        department: 'Engineering & Development',
        openings: 2,
        status: 'Open',
        createdAt: '2026-12-01',
      },
      {
        id: 'FR-POS-2',
        title: 'Technical Support & Cloud Engineer',
        department: 'Technical Support & Infrastructure',
        openings: 2,
        status: 'Open',
        createdAt: '2026-12-05',
      },
      {
        id: 'FR-POS-3',
        title: 'Client Onboarding & Success Specialist',
        department: 'Sales & Client Success',
        openings: 1,
        status: 'Open',
        createdAt: '2026-12-10',
      },
    ];
    localStorage.setItem(FR_POSITIONS_KEY, JSON.stringify(defaults));
    return defaults;
  },
  savePositions: (list: FrPosition[]) => {
    localStorage.setItem(FR_POSITIONS_KEY, JSON.stringify(list));
  },

  getReferrals: (): FrReferralRecord[] => {
    try {
      const raw = localStorage.getItem(FR_REFERRALS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },
  saveReferrals: (list: FrReferralRecord[]) => {
    localStorage.setItem(FR_REFERRALS_KEY, JSON.stringify(list));
  },

  getPerformanceFlags: (): FrPerformanceFlag[] => {
    try {
      const raw = localStorage.getItem(FR_PERF_FLAGS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },
  flagEmployeePerformance: (flag: FrPerformanceFlag): FrPerformanceFlag[] => {
    const existing = frEmployeeService
      .getPerformanceFlags()
      .filter((f) => f.employeeId.trim().toUpperCase() !== flag.employeeId.trim().toUpperCase());
    const next = [flag, ...existing];
    localStorage.setItem(FR_PERF_FLAGS_KEY, JSON.stringify(next));
    return next;
  },
  clearPerformanceFlag: (employeeId: string): FrPerformanceFlag[] => {
    const next = frEmployeeService
      .getPerformanceFlags()
      .filter((f) => f.employeeId.trim().toUpperCase() !== employeeId.trim().toUpperCase());
    localStorage.setItem(FR_PERF_FLAGS_KEY, JSON.stringify(next));
    return next;
  },

  getHiredRecords: (): FrHiredRecord[] => {
    try {
      const raw = localStorage.getItem(FR_HIRED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    // Seed hired summary strictly from existing real internal employees
    const initial: FrHiredRecord[] = frEmployeeService.getEmployees().map((e) => ({
      id: `HIRE-${e.employeeId}`,
      employeeId: e.employeeId,
      name: e.fullName,
      position: e.designation || e.role,
      department: e.department,
      joiningDate: e.joiningDate,
      manager: 'Nandha Super Admin',
      phone: e.phone,
      email: e.email,
      annualSalary: '₹7,20,000',
    }));
    localStorage.setItem(FR_HIRED_KEY, JSON.stringify(initial));
    return initial;
  },
  saveHiredRecords: (list: FrHiredRecord[]) => {
    localStorage.setItem(FR_HIRED_KEY, JSON.stringify(list));
  },

  getOnboardingList: (): FrOnboardingItem[] => {
    const employees = frEmployeeService.getEmployees();
    let stored: FrOnboardingItem[] = [];
    try {
      const raw = localStorage.getItem(FR_ONBOARDING_KEY);
      if (raw) stored = JSON.parse(raw);
    } catch {
      stored = [];
    }

    const byEmpId = new Map<string, FrOnboardingItem>();
    for (const item of stored) {
      byEmpId.set(item.employeeId, item);
    }

    // Keep onboarding records strictly aligned 1-to-1 with real Finding Roots staff
    const synced: FrOnboardingItem[] = employees.map((emp) => {
      const existing = byEmpId.get(emp.employeeId);
      if (existing) {
        return {
          ...existing,
          employeeName: emp.fullName,
          department: emp.department,
          role: emp.designation || emp.role,
          joiningDate: emp.joiningDate,
        };
      }
      const isExistingVeteran = emp.employeeId === 'FR-002';
      const base: FrOnboardingItem = {
        id: `fr-onb-${emp.employeeId}`,
        employeeId: emp.employeeId,
        employeeName: emp.fullName,
        department: emp.department,
        role: emp.designation || emp.role,
        joiningDate: emp.joiningDate,
        kitType: 'Full Office & Tech Pack',
        welcomeKitIssued: isExistingVeteran,
        systemAssetIssued: isExistingVeteran,
        idCardIssued: isExistingVeteran,
        mandatoryTrainingCompleted: isExistingVeteran,
        bankDetailsSubmitted: isExistingVeteran,
        emergencyContactSubmitted: false,
        progressPercent: isExistingVeteran ? 83 : 0,
        overallStatus: isExistingVeteran ? 'IN_PROGRESS' : 'NOT_STARTED',
        updatedAt: new Date().toISOString().split('T')[0],
      };
      return base;
    });

    localStorage.setItem(FR_ONBOARDING_KEY, JSON.stringify(synced));
    return synced;
  },
  saveOnboardingList: (list: FrOnboardingItem[]) => {
    localStorage.setItem(FR_ONBOARDING_KEY, JSON.stringify(list));
  },

  getPayrollRecords: (): FrPayrollRecord[] => {
    try {
      const raw = localStorage.getItem(FR_PAYROLL_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },
  savePayrollRecords: (list: FrPayrollRecord[]) => {
    localStorage.setItem(FR_PAYROLL_KEY, JSON.stringify(list));
  },
  generateMonthlyPayroll: (payPeriod: string): FrPayrollRecord[] => {
    const employees = frEmployeeService.getEmployees().filter((e) => e.status !== 'INACTIVE');
    const attendance = frEmployeeService.getAttendanceRecords();
    const leaves = frEmployeeService.getLeaves();
    const existing = frEmployeeService.getPayrollRecords();

    const nextList = [...existing];
    employees.forEach((emp, idx) => {
      const alreadyExists = nextList.some(
        (r) => r.employeeId === emp.employeeId && r.payPeriod.toLowerCase() === payPeriod.toLowerCase()
      );
      if (!alreadyExists) {
        const workedDays = attendance.filter(
          (a) => a.employeeId === emp.employeeId && (a.status === 'COMPLETED' || a.status === 'LOGGED_IN')
        ).length;
        const approvedLeaveDays = leaves
          .filter((l) => l.employeeId === emp.employeeId && l.status === 'APPROVED')
          .reduce((sum, l) => sum + (l.daysCount || 0), 0);

        const basicSalary = 40000;
        const allowances = 15000;
        const deductions = 4500;
        const netSalary = basicSalary + allowances - deductions;

        nextList.unshift({
          id: `fr-pay-${Date.now()}-${idx}`,
          employeeId: emp.employeeId,
          employeeName: emp.fullName,
          department: emp.department,
          designation: emp.designation || emp.role,
          payPeriod,
          payslipNumber: `FR-PAY-${emp.employeeId.replace('FR-', '')}-${String(nextList.length + 1).padStart(3, '0')}`,
          basicSalary,
          allowances,
          deductions,
          netSalary,
          workedDays,
          approvedLeaveDays,
          paymentStatus: 'PROCESSED',
          notes: `Synced with ${workedDays} shift(s) and ${approvedLeaveDays} approved leave day(s).`,
        });
      }
    });

    frEmployeeService.savePayrollRecords(nextList);
    return nextList;
  },

  getRelationsCases: (): FrRelationCase[] => {
    try {
      const raw = localStorage.getItem(FR_RELATIONS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },
  saveRelationsCases: (list: FrRelationCase[]) => {
    localStorage.setItem(FR_RELATIONS_KEY, JSON.stringify(list));
  },

  getPolicies: (): FrHrPolicy[] => {
    try {
      const raw = localStorage.getItem(FR_POLICIES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    const defaults: FrHrPolicy[] = [
      {
        id: 'fr-pol-1',
        policyCode: 'FR-POL-01',
        title: 'Work Hours, Attendance & Location Policy',
        category: 'WORKPLACE_POLICY',
        summary: 'Standard 9:00 AM to 6:00 PM daily shift, one login and one logout per day with live work location recorded.',
        details: 'All Finding Roots internal team members record one shift login and one shift logout per calendar day. Live work location is saved automatically with attendance records.',
        effectiveDate: '2026-11-01',
        complianceStatus: 'COMPLIANT',
        acknowledgedEmployeeIds: ['FR-002'],
        updatedAt: '2026-11-01',
      },
      {
        id: 'fr-pol-2',
        policyCode: 'FR-POL-02',
        title: 'Leave, Paid Time Off & Emergency Leave Rules',
        category: 'LEAVE_POLICY',
        summary: 'Clear request and approval guidelines for Casual, Sick, Paid Time Off, and Emergency leaves.',
        details: 'Employees must submit leave requests in advance where possible. Approved leaves sync automatically with monthly payroll records.',
        effectiveDate: '2026-11-01',
        complianceStatus: 'COMPLIANT',
        acknowledgedEmployeeIds: ['FR-002'],
        updatedAt: '2026-11-01',
      },
    ];
    localStorage.setItem(FR_POLICIES_KEY, JSON.stringify(defaults));
    return defaults;
  },
  savePolicies: (list: FrHrPolicy[]) => {
    localStorage.setItem(FR_POLICIES_KEY, JSON.stringify(list));
  },

  getPerformanceReviews: (): FrPerformanceReview[] => {
    try {
      const raw = localStorage.getItem(FR_PERFORMANCE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },
  savePerformanceReviews: (list: FrPerformanceReview[]) => {
    localStorage.setItem(FR_PERFORMANCE_KEY, JSON.stringify(list));
  },

  getTrainingCourses: (): FrTrainingCourse[] => {
    try {
      const raw = localStorage.getItem(FR_TRAINING_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },
  saveTrainingCourses: (list: FrTrainingCourse[]) => {
    localStorage.setItem(FR_TRAINING_KEY, JSON.stringify(list));
  },

  getExitRecords: (): FrExitRecord[] => {
    try {
      const raw = localStorage.getItem(FR_EXIT_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },
  saveExitRecords: (list: FrExitRecord[]) => {
    localStorage.setItem(FR_EXIT_KEY, JSON.stringify(list));
  },

  getTeamAccessMap: (): Record<string, FrTeamAccessEntry> => {
    try {
      const raw = localStorage.getItem(FR_TEAM_ACCESS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },
  saveTeamAccessMap: (map: Record<string, FrTeamAccessEntry>) => {
    localStorage.setItem(FR_TEAM_ACCESS_KEY, JSON.stringify(map));
  },
};

export interface FrPosition {
  id: string;
  title: string;
  department: string;
  openings: number;
  status: 'Open' | 'Filled';
  createdAt: string;
}

export interface FrHiredRecord {
  id: string;
  employeeId: string;
  name: string;
  position: string;
  department: string;
  joiningDate: string;
  manager: string;
  phone: string;
  email: string;
  annualSalary: string;
}

export interface FrOnboardingItem {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  role: string;
  joiningDate: string;
  kitType: string;
  welcomeKitIssued: boolean;
  systemAssetIssued: boolean;
  idCardIssued: boolean;
  mandatoryTrainingCompleted: boolean;
  bankDetailsSubmitted: boolean;
  emergencyContactSubmitted: boolean;
  progressPercent: number;
  overallStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  updatedAt: string;
}

export interface FrPayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  payPeriod: string;
  payslipNumber: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  workedDays: number;
  approvedLeaveDays: number;
  paymentStatus: 'PROCESSED' | 'PAID';
  paidAt?: string;
  notes?: string;
}

export interface FrRelationCase {
  id: string;
  caseCode: string;
  employeeId: string;
  employeeName: string;
  department: string;
  category: string;
  title: string;
  description: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
  resolutionNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FrHrPolicy {
  id: string;
  policyCode: string;
  title: string;
  category: string;
  summary: string;
  details: string;
  effectiveDate: string;
  complianceStatus: 'COMPLIANT' | 'REVIEW_DUE';
  acknowledgedEmployeeIds: string[];
  updatedAt: string;
}

export interface FrPerformanceReview {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  role: string;
  cycle: string;
  score: string;
  status: 'Pending Review' | 'Completed';
  promotionStatus?: string;
  feedback?: string;
  updatedAt: string;
}

export interface FrTrainingCourse {
  id: string;
  title: string;
  category: string;
  duration: string;
  description: string;
  courseUrl?: string | null;
  attachments?: any[];
  enrolledEmployeeIds: string[];
  progress: number;
  status: 'Active' | 'Completed';
  createdAt: string;
}

export interface FrExitRecord {
  id: string;
  employeeId: string;
  name: string;
  role: string;
  department: string;
  resignationDate: string;
  lastWorkingDay: string;
  reason: string;
  assetReturned: boolean;
  duesCleared: boolean;
  handoverDone: boolean;
  relievingLetterIssued: boolean;
  status: 'Serving Notice' | 'Completed';
}

export interface FrTeamAccessEntry {
  loginAccess: boolean;
  permissions: string[];
  updatedAt: string;
}

export interface FrReferralRecord {
  id: string;
  positionId?: string;
  positionTitle: string;
  department: string;
  candidateName: string;
  candidatePhone: string;
  candidateEmail: string;
  notes: string;
  referredByEmployeeId: string;
  referredByName: string;
  status: 'Submitted' | 'In Review' | 'Hired';
  createdAt: string;
}

export interface FrPerformanceFlag {
  employeeId: string;
  employeeName: string;
  reason: string;
  flaggedBy: string;
  flaggedByRole: string;
  flaggedAt: string;
}

const FR_POSITIONS_KEY = 'frdaily_fr_positions';
const FR_HIRED_KEY = 'frdaily_fr_hired';
const FR_ONBOARDING_KEY = 'frdaily_fr_onboarding';
const FR_PAYROLL_KEY = 'frdaily_fr_payroll';
const FR_RELATIONS_KEY = 'frdaily_fr_relations';
const FR_POLICIES_KEY = 'frdaily_fr_policies';
const FR_PERFORMANCE_KEY = 'frdaily_fr_performance';
const FR_TRAINING_KEY = 'frdaily_fr_training';
const FR_EXIT_KEY = 'frdaily_fr_exit';
const FR_TEAM_ACCESS_KEY = 'frdaily_fr_team_access';
const FR_REFERRALS_KEY = 'frdaily_fr_referrals';
const FR_PERF_FLAGS_KEY = 'frdaily_fr_performance_flags';

