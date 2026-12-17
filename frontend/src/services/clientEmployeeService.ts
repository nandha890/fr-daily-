export interface ClientStaffEmployee {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  role: string;
  reportingManagerId?: string;
  reportingManagerName?: string;
  status: 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE';
  joiningDate: string;
  loginAccess?: boolean; // true = login granted; false = login revoked
  permissions?: string[]; // ['ATTENDANCE', 'LEAVES', 'TASKS', 'ONBOARDING', 'TRAINING', 'PROFILE']
  registeredAt?: string;
  signupCompleted?: boolean;
}

export interface ClientAttendanceRecord {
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
  clockOutLocation?: string;
  clockInLatitude?: number;
  clockInLongitude?: number;
  clockOutLatitude?: number;
  clockOutLongitude?: number;
  notes?: string;
  clockInTimestamp?: number;
  clockOutTimestamp?: number;
  distanceFromOfficeMeters?: number;
  geofenceVerified?: boolean;
  geofenceStatus?: string;
}

export interface ClientLeaveRequest {
  id: string;
  leaveCode: string;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: 'CASUAL' | 'SICK' | 'PAID' | 'EMERGENCY' | 'FESTIVAL';
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  applicantRole?: string;
  reviewedByRm1?: string;
  reviewedByRm2?: string;
  rmAccountabilityNote?: string;
  rmAccountabilityStatus?: string;
  managerAuditNote?: string;
  managerAuditedBy?: string;
  appliedAt: string;
  reviewedAt?: string;
}

const CLIENT_EMPLOYEES_KEY = 'frdaily_client_staff_employees';
const CLIENT_ATTENDANCE_KEY = 'frdaily_client_attendance_records';
const CLIENT_LEAVES_KEY = 'frdaily_client_leaves';

export const DEFAULT_CLIENT_STAFF: ClientStaffEmployee[] = [
  {
    id: 'emp-adm-01',
    employeeId: 'EMP-ADM-01',
    fullName: 'Nandha Mancha',
    email: 'nandha.mancha@gmail.com',
    phone: '+91 98765 43211',
    department: 'Executive Management',
    designation: 'Managing Director & Client Admin',
    role: 'Client Super Admin',
    status: 'ACTIVE',
    joiningDate: '2025-11-01',
    loginAccess: true,
    permissions: ['ALL_ADMIN_MODULES', 'RBAC_MANAGEMENT', 'PEOPLE_MANAGEMENT', 'ATTENDANCE', 'LEAVES', 'TASKS'],
    signupCompleted: true,
    registeredAt: '2025-11-01',
  },
  {
    id: 'emp-mgr-01',
    employeeId: 'EMP-MGR-01',
    fullName: 'Vikram Rao',
    email: 'manager@nandhalogistics.com',
    phone: '+91 98480 11111',
    department: 'Operations Management',
    designation: 'Manager',
    role: 'Manager',
    reportingManagerId: 'EMP-ADM-01',
    reportingManagerName: 'Nandha Mancha',
    status: 'ACTIVE',
    joiningDate: '2025-12-01',
    loginAccess: true,
    permissions: ['ATTENDANCE', 'LEAVES', 'TASKS', 'ONBOARDING', 'TRAINING', 'PROFILE', 'PEOPLE_MANAGEMENT', 'RBAC_MANAGEMENT'],
    signupCompleted: true,
    registeredAt: '2025-12-01',
  },
  {
    id: 'emp-rm-01',
    employeeId: 'EMP-RM-01',
    fullName: 'Suresh Kumar',
    email: 'reporting.manager@nandhalogistics.com',
    phone: '+91 98480 22222',
    department: 'Logistics & Supply Chain',
    designation: 'Reporting Manager',
    role: 'Reporting Manager',
    reportingManagerId: 'EMP-MGR-01',
    reportingManagerName: 'Vikram Rao',
    status: 'ACTIVE',
    joiningDate: '2025-12-15',
    loginAccess: true,
    permissions: ['ATTENDANCE', 'LEAVES', 'TASKS', 'ONBOARDING', 'TRAINING', 'PROFILE'],
    signupCompleted: true,
    registeredAt: '2025-12-15',
  },
  {
    id: 'emp-001',
    employeeId: 'EMP-001',
    fullName: 'Nandha',
    email: 'mancha.nandha@gmail.com',
    phone: '+91 98480 12345',
    department: 'Logistics & Supply Chain',
    designation: 'Operations Specialist',
    role: 'Client Employee',
    reportingManagerId: 'EMP-RM-01',
    reportingManagerName: 'Suresh Kumar',
    status: 'ACTIVE',
    joiningDate: '2026-01-10',
    loginAccess: true,
    permissions: ['ATTENDANCE', 'LEAVES', 'TASKS', 'ONBOARDING', 'TRAINING', 'PROFILE'],
    signupCompleted: true,
    registeredAt: '2026-01-10',
  },
];

export const DEFAULT_CLIENT_ATTENDANCE: ClientAttendanceRecord[] = [
  // --- Today: 2026-11-12 ---
  {
    id: 'att-c-001',
    employeeId: 'EMP-001',
    employeeName: 'Nandha',
    department: 'Logistics & Supply Chain',
    date: '2026-11-12',
    loginTime: '09:00 AM',
    logoutTime: null,
    durationMinutes: null,
    status: 'LOGGED_IN',
    location: 'Main Logistics HQ',
    notes: 'Active operations shift - Supply chain monitoring',
  },
  {
    id: 'att-c-002',
    employeeId: 'EMP-002',
    employeeName: 'Rahul Sharma',
    department: 'Warehouse Operations',
    date: '2026-11-12',
    loginTime: '08:30 AM',
    logoutTime: '05:30 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Central Warehouse Hub',
    notes: 'Warehouse dispatch inspection completed',
  },
  {
    id: 'att-c-003',
    employeeId: 'EMP-003',
    employeeName: 'Priya Verma',
    department: 'Logistics Operations',
    date: '2026-11-12',
    loginTime: '09:15 AM',
    logoutTime: '06:15 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Operations Office',
    notes: 'Delivery routes optimization completed',
  },
  {
    id: 'att-c-004',
    employeeId: 'EMP-004',
    employeeName: 'Amit Patel',
    department: 'Fleet Operations',
    date: '2026-11-12',
    loginTime: '08:00 AM',
    logoutTime: '05:00 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Fleet Depot & Yard',
    notes: 'Fleet vehicle maintenance logs recorded',
  },

  // --- Yesterday: 2026-11-11 ---
  {
    id: 'att-c-005',
    employeeId: 'EMP-001',
    employeeName: 'Nandha',
    department: 'Logistics & Supply Chain',
    date: '2026-11-11',
    loginTime: '09:00 AM',
    logoutTime: '06:00 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Main Logistics HQ',
    notes: 'Q4 planning session & KPI reviews',
  },
  {
    id: 'att-c-006',
    employeeId: 'EMP-002',
    employeeName: 'Rahul Sharma',
    department: 'Warehouse Operations',
    date: '2026-11-11',
    loginTime: '08:45 AM',
    logoutTime: '05:45 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Central Warehouse Hub',
    notes: 'Inventory verification completed',
  },
  {
    id: 'att-c-007',
    employeeId: 'EMP-003',
    employeeName: 'Priya Verma',
    department: 'Logistics Operations',
    date: '2026-11-11',
    loginTime: '09:00 AM',
    logoutTime: '06:00 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Operations Office',
    notes: 'Freight tracking dashboard updates',
  },
  {
    id: 'att-c-008',
    employeeId: 'EMP-004',
    employeeName: 'Amit Patel',
    department: 'Fleet Operations',
    date: '2026-11-11',
    loginTime: '08:15 AM',
    logoutTime: '05:15 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Fleet Depot & Yard',
    notes: 'Interstate transport dispatch completed',
  },

  // --- Earlier Shifts: 2026-11-10 ---
  {
    id: 'att-c-009',
    employeeId: 'EMP-001',
    employeeName: 'Nandha',
    department: 'Logistics & Supply Chain',
    date: '2026-11-10',
    loginTime: '09:05 AM',
    logoutTime: '06:05 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Main Logistics HQ',
    notes: 'Vendor partner coordination',
  },
  {
    id: 'att-c-010',
    employeeId: 'EMP-002',
    employeeName: 'Rahul Sharma',
    department: 'Warehouse Operations',
    date: '2026-11-10',
    loginTime: '08:30 AM',
    logoutTime: '05:30 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Central Warehouse Hub',
    notes: 'Pallet loading and batch audit',
  },
  {
    id: 'att-c-011',
    employeeId: 'EMP-003',
    employeeName: 'Priya Verma',
    department: 'Logistics Operations',
    date: '2026-11-10',
    loginTime: '09:00 AM',
    logoutTime: '06:00 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Operations Office',
    notes: 'Customer delivery SLA review',
  },
  {
    id: 'att-c-012',
    employeeId: 'EMP-004',
    employeeName: 'Amit Patel',
    department: 'Fleet Operations',
    date: '2026-11-10',
    loginTime: '08:00 AM',
    logoutTime: '05:00 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Fleet Depot & Yard',
    notes: 'Driver schedule alignment',
  },

  // --- Earlier Shifts: 2026-11-09 ---
  {
    id: 'att-c-013',
    employeeId: 'EMP-001',
    employeeName: 'Nandha',
    department: 'Logistics & Supply Chain',
    date: '2026-11-09',
    loginTime: '09:00 AM',
    logoutTime: '06:00 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Main Logistics HQ',
    notes: 'Weekly operations kickoff',
  },
  {
    id: 'att-c-014',
    employeeId: 'EMP-002',
    employeeName: 'Rahul Sharma',
    department: 'Warehouse Operations',
    date: '2026-11-09',
    loginTime: '08:30 AM',
    logoutTime: '05:30 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Central Warehouse Hub',
    notes: 'Stock receiving audit',
  },

  // --- Earlier Shifts: 2026-11-08 ---
  {
    id: 'att-c-015',
    employeeId: 'EMP-001',
    employeeName: 'Nandha',
    department: 'Logistics & Supply Chain',
    date: '2026-11-08',
    loginTime: '09:10 AM',
    logoutTime: '06:10 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Main Logistics HQ',
    notes: 'Warehouse temperature log check',
  },
  {
    id: 'att-c-016',
    employeeId: 'EMP-003',
    employeeName: 'Priya Verma',
    department: 'Logistics Operations',
    date: '2026-11-08',
    loginTime: '09:00 AM',
    logoutTime: '06:00 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Operations Office',
    notes: 'Supply chain automation testing',
  },

  // --- Earlier Shifts: 2026-11-07 ---
  {
    id: 'att-c-017',
    employeeId: 'EMP-001',
    employeeName: 'Nandha',
    department: 'Logistics & Supply Chain',
    date: '2026-11-07',
    loginTime: '09:00 AM',
    logoutTime: '05:30 PM',
    durationMinutes: 510,
    status: 'COMPLETED',
    location: 'Main Logistics HQ',
    notes: 'Saturday half-day review',
  },
  {
    id: 'att-c-018',
    employeeId: 'EMP-004',
    employeeName: 'Amit Patel',
    department: 'Fleet Operations',
    date: '2026-11-07',
    loginTime: '08:30 AM',
    logoutTime: '01:30 PM',
    durationMinutes: 300,
    status: 'HALF_DAY',
    location: 'Fleet Depot & Yard',
    notes: 'Weekend fleet checkup completed',
  },

  // --- Earlier Shifts: 2026-11-05 ---
  {
    id: 'att-c-019',
    employeeId: 'EMP-001',
    employeeName: 'Nandha',
    department: 'Logistics & Supply Chain',
    date: '2026-11-05',
    loginTime: '08:55 AM',
    logoutTime: '06:00 PM',
    durationMinutes: 545,
    status: 'COMPLETED',
    location: 'Main Logistics HQ',
    notes: 'Vendor SLA compliance session',
  },
  {
    id: 'att-c-020',
    employeeId: 'EMP-002',
    employeeName: 'Rahul Sharma',
    department: 'Warehouse Operations',
    date: '2026-11-05',
    loginTime: '08:30 AM',
    logoutTime: '05:30 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Central Warehouse Hub',
    notes: 'Outbound container loading',
  },

  // --- Earlier Shifts: 2026-11-04 ---
  {
    id: 'att-c-021',
    employeeId: 'EMP-001',
    employeeName: 'Nandha',
    department: 'Logistics & Supply Chain',
    date: '2026-11-04',
    loginTime: '09:00 AM',
    logoutTime: '06:00 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Main Logistics HQ',
    notes: 'Quarterly supply metrics audit',
  },

  // --- Earlier Shifts: 2026-11-02 ---
  {
    id: 'att-c-022',
    employeeId: 'EMP-001',
    employeeName: 'Nandha',
    department: 'Logistics & Supply Chain',
    date: '2026-11-02',
    loginTime: '09:00 AM',
    logoutTime: '06:00 PM',
    durationMinutes: 540,
    status: 'COMPLETED',
    location: 'Main Logistics HQ',
    notes: 'November monthly operations kickoff',
  },
];

export const DEFAULT_CLIENT_LEAVES: ClientLeaveRequest[] = [
  {
    id: 'lv-c-001',
    leaveCode: 'LV-101',
    employeeId: 'EMP-002',
    employeeName: 'Rahul Sharma',
    department: 'Warehouse Operations',
    leaveType: 'FESTIVAL',
    startDate: '2026-11-13',
    endDate: '2026-11-15',
    daysCount: 3,
    reason: 'Diwali Festival Celebrations & Family Visit',
    status: 'APPROVED',
    appliedAt: '2026-11-08',
    reviewedAt: '2026-11-09',
  },
  {
    id: 'lv-c-002',
    leaveCode: 'LV-102',
    employeeId: 'EMP-003',
    employeeName: 'Priya Verma',
    department: 'Logistics Operations',
    leaveType: 'CASUAL',
    startDate: '2026-11-18',
    endDate: '2026-11-19',
    daysCount: 2,
    reason: 'Attending cousin family wedding in home town',
    status: 'PENDING',
    appliedAt: '2026-11-11',
  },
  {
    id: 'lv-c-003',
    leaveCode: 'LV-103',
    employeeId: 'EMP-004',
    employeeName: 'Amit Patel',
    department: 'Fleet Operations',
    leaveType: 'SICK',
    startDate: '2026-11-06',
    endDate: '2026-11-06',
    daysCount: 1,
    reason: 'Doctor checkup & prescribed rest for viral fever',
    status: 'APPROVED',
    appliedAt: '2026-11-05',
    reviewedAt: '2026-11-05',
  },
  {
    id: 'lv-c-004',
    leaveCode: 'LV-104',
    employeeId: 'EMP-001',
    employeeName: 'Nandha',
    department: 'Logistics & Supply Chain',
    leaveType: 'PAID',
    startDate: '2026-11-24',
    endDate: '2026-11-26',
    daysCount: 3,
    reason: 'Annual Logistics Leadership & Supply Chain Summit',
    status: 'APPROVED',
    appliedAt: '2026-11-02',
    reviewedAt: '2026-11-03',
  },
  {
    id: 'lv-c-005',
    leaveCode: 'LV-105',
    employeeId: 'EMP-002',
    employeeName: 'Rahul Sharma',
    department: 'Warehouse Operations',
    leaveType: 'EMERGENCY',
    startDate: '2026-11-30',
    endDate: '2026-11-30',
    daysCount: 1,
    reason: 'Urgent home maintenance and utility connection',
    status: 'PENDING',
    appliedAt: '2026-11-12',
  },
];

class ClientEmployeeService {
  public getEmployees(): ClientStaffEmployee[] {
    try {
      const stored = localStorage.getItem(CLIENT_EMPLOYEES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Ensure all have loginAccess and permissions defined
          const normalized = parsed.map((emp: ClientStaffEmployee) => ({
            ...emp,
            loginAccess: emp.loginAccess !== undefined ? emp.loginAccess : true,
            permissions: emp.permissions || ['ATTENDANCE', 'LEAVES', 'TASKS', 'ONBOARDING', 'TRAINING', 'PROFILE'],
          }));
          return normalized;
        }
      }
    } catch {}
    localStorage.setItem(CLIENT_EMPLOYEES_KEY, JSON.stringify(DEFAULT_CLIENT_STAFF));
    return DEFAULT_CLIENT_STAFF;
  }

  public saveEmployees(list: ClientStaffEmployee[]): void {
    localStorage.setItem(CLIENT_EMPLOYEES_KEY, JSON.stringify(list));
  }

  public grantEmployeeLoginAccess(data: {
    fullName: string;
    email: string;
    phone?: string;
    department?: string;
    designation?: string;
    role?: string;
    permissions?: string[];
    initialPassword?: string;
    loginAccess?: boolean;
  }): ClientStaffEmployee {
    const list = this.getEmployees();
    const cleanEmail = data.email.trim().toLowerCase();
    const existingIndex = list.findIndex(
      (e) => e.email.toLowerCase() === cleanEmail
    );

    const defaultPerms = [
      'ATTENDANCE',
      'LEAVES',
      'TASKS',
      'ONBOARDING',
      'TRAINING',
      'PROFILE',
    ];

    let employee: ClientStaffEmployee;

    if (existingIndex >= 0) {
      // Update existing employee's RBAC and login access
      employee = {
        ...list[existingIndex],
        fullName: data.fullName.trim() || list[existingIndex].fullName,
        phone: data.phone || list[existingIndex].phone,
        department: data.department || list[existingIndex].department,
        designation: data.designation || list[existingIndex].designation,
        role: data.role || list[existingIndex].role || 'Client Employee',
        loginAccess: data.loginAccess !== undefined ? data.loginAccess : true,
        permissions: data.permissions && data.permissions.length > 0 ? data.permissions : list[existingIndex].permissions || defaultPerms,
        status: 'ACTIVE',
      };
      list[existingIndex] = employee;
    } else {
      // Create new employee authorized by Client Admin
      const empNum = list.length + 1;
      const employeeId = `EMP-${empNum.toString().padStart(3, '0')}`;
      employee = {
        id: `emp-rbac-${Date.now()}`,
        employeeId,
        fullName: data.fullName.trim(),
        email: cleanEmail,
        phone: data.phone || '+91 98480 00000',
        department: data.department || 'Operations & Logistics',
        designation: data.designation || 'Operations Associate',
        role: data.role || 'Client Employee',
        status: 'ACTIVE',
        joiningDate: new Date().toISOString().split('T')[0],
        loginAccess: data.loginAccess !== undefined ? data.loginAccess : true,
        permissions: data.permissions && data.permissions.length > 0 ? data.permissions : defaultPerms,
        signupCompleted: false,
        registeredAt: new Date().toISOString(),
      };
      list.push(employee);
    }

    this.saveEmployees(list);

    // Save initial password in password register if provided
    if (data.initialPassword) {
      try {
        const passStore = JSON.parse(localStorage.getItem('frdaily_custom_passwords') || '{}');
        passStore[cleanEmail] = data.initialPassword;
        localStorage.setItem('frdaily_custom_passwords', JSON.stringify(passStore));
      } catch {}
    }

    return employee;
  }

  public toggleLoginAccess(employeeIdOrEmail: string, enabled: boolean): ClientStaffEmployee | null {
    const list = this.getEmployees();
    const cleanTarget = employeeIdOrEmail.trim().toLowerCase();
    const idx = list.findIndex(
      (e) =>
        e.employeeId.toLowerCase() === cleanTarget ||
        e.email.toLowerCase() === cleanTarget
    );

    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        loginAccess: enabled,
      };
      this.saveEmployees(list);
      return list[idx];
    }
    return null;
  }

  public updateEmployeePermissions(
    employeeId: string,
    permissions: string[],
    role?: string
  ): ClientStaffEmployee | null {
    const list = this.getEmployees();
    const idx = list.findIndex((e) => e.employeeId === employeeId);
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        permissions,
        role: role || list[idx].role,
      };
      this.saveEmployees(list);
      return list[idx];
    }
    return null;
  }

  public checkEmployeeLoginAccess(emailOrId: string): {
    hasAccess: boolean;
    employee?: ClientStaffEmployee;
    reason?: string;
  } {
    const list = this.getEmployees();
    const clean = emailOrId.trim().toLowerCase();
    const employee = list.find(
      (e) =>
        e.email.toLowerCase() === clean ||
        e.employeeId.toLowerCase() === clean
    );

    if (!employee) {
      return {
        hasAccess: true, // Default to true if not managed by client employee list (e.g. system admins)
      };
    }

    if (employee.loginAccess === false) {
      return {
        hasAccess: false,
        employee,
        reason: 'Your login access has been disabled by your company administrator (Nandha Mancha). Please contact your administrator to restore access.',
      };
    }

    return {
      hasAccess: true,
      employee,
    };
  }

  public registerEmployeeAfterRbac(data: {
    fullName: string;
    email: string;
    password?: string;
    phone?: string;
  }): { success: boolean; employee?: ClientStaffEmployee; message: string } {
    const list = this.getEmployees();
    const cleanEmail = data.email.trim().toLowerCase();
    const idx = list.findIndex(
      (e) => e.email.toLowerCase() === cleanEmail
    );

    if (idx < 0) {
      return {
        success: false,
        message: `No company RBAC authorization found for "${data.email}". Your company administrator must first grant your login access in their RBAC module before you can sign up.`,
      };
    }

    const targetEmp = list[idx];
    if (targetEmp.loginAccess === false) {
      return {
        success: false,
        employee: targetEmp,
        message: 'Your company administrator has revoked login access for this account. Please contact your Client Admin.',
      };
    }

    // Direct mapping to this client admin's organization
    const updated: ClientStaffEmployee = {
      ...targetEmp,
      fullName: data.fullName.trim() || targetEmp.fullName,
      phone: data.phone || targetEmp.phone,
      status: 'ACTIVE',
      signupCompleted: true,
      registeredAt: new Date().toISOString(),
    };
    list[idx] = updated;
    this.saveEmployees(list);

    if (data.password) {
      try {
        const passStore = JSON.parse(localStorage.getItem('frdaily_custom_passwords') || '{}');
        passStore[cleanEmail] = data.password;
        localStorage.setItem('frdaily_custom_passwords', JSON.stringify(passStore));
      } catch {}
    }

    return {
      success: true,
      employee: updated,
      message: `Sign up successful! ${updated.fullName} has been automatically mapped into Nandha Logistics workforce directory.`,
    };
  }

  public deleteEmployee(employeeId: string): void {
    const list = this.getEmployees();
    const filtered = list.filter((e) => e.employeeId !== employeeId);
    this.saveEmployees(filtered);
  }

  public getAttendanceRecords(): ClientAttendanceRecord[] {
    try {
      const stored = localStorage.getItem(CLIENT_ATTENDANCE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    localStorage.setItem(CLIENT_ATTENDANCE_KEY, JSON.stringify(DEFAULT_CLIENT_ATTENDANCE));
    return DEFAULT_CLIENT_ATTENDANCE;
  }

  public recordAttendance(record: Omit<ClientAttendanceRecord, 'id'> & { id?: string }): ClientAttendanceRecord {
    const list = this.getAttendanceRecords();
    const existingIndex = list.findIndex(
      (r) => r.employeeId === record.employeeId && r.date === record.date
    );

    let newRecord: ClientAttendanceRecord;
    let updated: ClientAttendanceRecord[];
    if (existingIndex >= 0) {
      const existing = list[existingIndex];
      // Enforce strict 1 clock-in and 1 clock-out per calendar day
      if (existing.logoutTime && (existing.status === 'COMPLETED' || existing.status === 'HALF_DAY')) {
        throw new Error('You have already completed your shift today. Only 1 clock-in and 1 clock-out is allowed per day.');
      }
      if (record.status === 'LOGGED_IN' && existing.loginTime && !record.logoutTime) {
        throw new Error('You have already clocked in today. Only 1 clock-in is allowed per day.');
      }

      const startTs = existing.clockInTimestamp || record.clockInTimestamp;
      const endTs = record.clockOutTimestamp || (record.logoutTime ? Date.now() : undefined);
      let calculatedMins = record.durationMinutes;
      if ((calculatedMins === null || calculatedMins === undefined) && startTs && endTs) {
        calculatedMins = Math.max(1, Math.round((endTs - startTs) / 60000));
      }

      newRecord = {
        ...existing,
        ...record,
        id: record.id || existing.id,
        location: existing.location || record.location,
        loginTime: existing.loginTime || record.loginTime,
        clockInTimestamp: startTs,
        clockOutTimestamp: endTs,
        durationMinutes: calculatedMins ?? existing.durationMinutes,
      };
      updated = [...list];
      updated[existingIndex] = newRecord;
    } else {
      newRecord = {
        ...record,
        id: record.id || `att-c-${Date.now()}`,
        clockInTimestamp: record.clockInTimestamp || (record.status === 'LOGGED_IN' ? Date.now() : undefined),
      };
      updated = [newRecord, ...list];
    }

    localStorage.setItem(CLIENT_ATTENDANCE_KEY, JSON.stringify(updated));
    return newRecord;
  }

  public deleteAttendance(id: string): void {
    const list = this.getAttendanceRecords();
    const filtered = list.filter((r) => r.id !== id);
    localStorage.setItem(CLIENT_ATTENDANCE_KEY, JSON.stringify(filtered));
  }

  public clearAttendanceForEmployeeDate(employeeId: string, date: string): void {
    try {
      const stored = localStorage.getItem(CLIENT_ATTENDANCE_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) return;
      const filtered = parsed.filter(
        (r: ClientAttendanceRecord) => !(r.employeeId === employeeId && r.date === date)
      );
      localStorage.setItem(CLIENT_ATTENDANCE_KEY, JSON.stringify(filtered));
    } catch {}
  }

  public getLeaves(): ClientLeaveRequest[] {
    try {
      const stored = localStorage.getItem(CLIENT_LEAVES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    localStorage.setItem(CLIENT_LEAVES_KEY, JSON.stringify(DEFAULT_CLIENT_LEAVES));
    return DEFAULT_CLIENT_LEAVES;
  }

  public addLeave(leave: Omit<ClientLeaveRequest, 'id' | 'leaveCode' | 'appliedAt' | 'daysCount'>): ClientLeaveRequest {
    const list = this.getLeaves();
    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const daysCount = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1);

    const newLeave: ClientLeaveRequest = {
      ...leave,
      id: `lv-c-${Date.now()}`,
      leaveCode: `LV-${Math.floor(100 + Math.random() * 900)}`,
      daysCount,
      appliedAt: new Date().toISOString().split('T')[0],
    };

    const updated = [newLeave, ...list];
    localStorage.setItem(CLIENT_LEAVES_KEY, JSON.stringify(updated));
    return newLeave;
  }

  public updateLeaveStatus(id: string, status: 'APPROVED' | 'REJECTED' | 'PENDING'): void {
    const list = this.getLeaves();
    const updated = list.map((l) =>
      l.id === id
        ? {
            ...l,
            status,
            reviewedAt: new Date().toISOString().split('T')[0],
          }
        : l
    );
    localStorage.setItem(CLIENT_LEAVES_KEY, JSON.stringify(updated));
  }

  public deleteLeave(id: string): void {
    const list = this.getLeaves();
    const filtered = list.filter((l) => l.id !== id);
    localStorage.setItem(CLIENT_LEAVES_KEY, JSON.stringify(filtered));
  }
}

export const clientEmployeeService = new ClientEmployeeService();

