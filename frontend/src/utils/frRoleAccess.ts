export type FrCanonicalRole =
  | 'FR_SUPER_ADMIN'
  | 'FR_MANAGER'
  | 'FR_HR'
  | 'FR_REPORTING_MANAGER'
  | 'FR_EMPLOYEE'
  | 'FR_ADMIN'
  | 'FR_TECH_LOGIN';

export interface StoredFrUser {
  id?: string;
  employeeId?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  department?: string;
  designation?: string;
  reportingManagerId?: string;
  reportingManagerName?: string;
  tenantId?: string;
  roles?: string[];
}

export function normalizeFrRole(roles?: string[] | string | null): FrCanonicalRole {
  const list = Array.isArray(roles) ? roles : roles ? [roles] : [];
  const cleaned = list.map((r) => String(r).trim().toUpperCase().replace(/^ROLE_/, ''));
  if (cleaned.includes('FR_SUPER_ADMIN')) return 'FR_SUPER_ADMIN';
  if (cleaned.includes('FR_ADMIN')) return 'FR_ADMIN';
  if (cleaned.includes('FR_MANAGER')) return 'FR_MANAGER';
  if (cleaned.includes('FR_HR')) return 'FR_HR';
  if (cleaned.includes('FR_REPORTING_MANAGER')) return 'FR_REPORTING_MANAGER';
  if (cleaned.includes('FR_TECH_LOGIN')) return 'FR_TECH_LOGIN';
  if (cleaned.includes('FR_EMPLOYEE')) return 'FR_EMPLOYEE';
  return 'FR_EMPLOYEE';
}

export function inferFrRoleFromEmployee(emp?: {
  systemRole?: string;
  role?: string;
  designation?: string;
  employeeId?: string;
}): FrCanonicalRole {
  if (!emp) return 'FR_EMPLOYEE';
  if (emp.systemRole) return normalizeFrRole(emp.systemRole);
  if (emp.employeeId === 'FR-ADM-01') return 'FR_SUPER_ADMIN';
  if (emp.employeeId === 'FR-MGR-01') return 'FR_MANAGER';
  if (emp.employeeId === 'FR-HR-01') return 'FR_HR';
  if (emp.employeeId === 'FR-RM-01') return 'FR_REPORTING_MANAGER';
  if (emp.employeeId === 'FR-ADM-02') return 'FR_ADMIN';
  if (emp.employeeId === 'FR-TECH-01') return 'FR_TECH_LOGIN';
  const combined = `${emp.role || ''} ${emp.designation || ''}`.toUpperCase();
  if (combined.includes('SUPER ADMIN')) return 'FR_SUPER_ADMIN';
  if (combined.includes('REPORTING MANAGER')) return 'FR_REPORTING_MANAGER';
  if (combined.includes('MANAGER') && !combined.includes('HR')) return 'FR_MANAGER';
  if (combined.includes('HR')) return 'FR_HR';
  if (combined.includes('OPERATIONS ADMIN')) return 'FR_ADMIN';
  if (combined.includes('TECHNICAL SUPPORT')) return 'FR_TECH_LOGIN';
  return 'FR_EMPLOYEE';
}

export function getFrRoleLabel(role: FrCanonicalRole): string {
  switch (role) {
    case 'FR_SUPER_ADMIN':
      return 'Super Admin';
    case 'FR_MANAGER':
      return 'Manager';
    case 'FR_HR':
      return 'HR Manager';
    case 'FR_REPORTING_MANAGER':
      return 'Reporting Manager';
    case 'FR_ADMIN':
      return 'Operations Admin';
    case 'FR_TECH_LOGIN':
      return 'Tech Support';
    default:
      return 'Employee';
  }
}

export function isFrGovernanceRole(role: FrCanonicalRole): boolean {
  return role === 'FR_SUPER_ADMIN' || role === 'FR_ADMIN' || role === 'FR_TECH_LOGIN';
}

export function getFrLandingPath(_role: FrCanonicalRole): string {
  return '/portal/finding-roots/dashboard';
}

const FR_MODULE_ALLOWLIST: Record<string, FrCanonicalRole[]> = {
  dashboard: [
    'FR_SUPER_ADMIN',
    'FR_MANAGER',
    'FR_HR',
    'FR_REPORTING_MANAGER',
    'FR_EMPLOYEE',
    'FR_ADMIN',
    'FR_TECH_LOGIN',
  ],
  clients: ['FR_SUPER_ADMIN', 'FR_ADMIN'],
  subscriptions: ['FR_SUPER_ADMIN', 'FR_ADMIN'],
  monitoring: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_TECH_LOGIN'],
  'audit-logs': ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_TECH_LOGIN'],
  maintenance: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_TECH_LOGIN'],
  support: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_TECH_LOGIN'],
  health: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_TECH_LOGIN'],
  config: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_TECH_LOGIN'],
  reports: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_TECH_LOGIN'],
  'users-rbac': ['FR_SUPER_ADMIN', 'FR_ADMIN'],
  'modules-control': ['FR_SUPER_ADMIN', 'FR_ADMIN'],
  'wfms-modules': ['FR_SUPER_ADMIN', 'FR_ADMIN'],

  hire: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  onboard: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  onboarding: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  employees: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  people: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  'employee-management': ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR'],
  attendance: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  leaves: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  'leave-management': ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  payroll: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  performance: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  training: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  train: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  policies: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  tasks: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  'task-management': ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  exit: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  alumni: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR', 'FR_REPORTING_MANAGER', 'FR_TECH_LOGIN', 'FR_EMPLOYEE'],
  'team-roles': ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR'],
  roles: ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_MANAGER', 'FR_HR'],
};

export function canAccessFrModule(role: FrCanonicalRole, pathnameOrSlug: string): boolean {
  const clean = pathnameOrSlug
    .replace(/^\/portal\/finding-roots\/?/, '')
    .split('/')[0]
    .split('?')[0]
    .toLowerCase();
  const slug = clean || 'dashboard';
  const allowed = FR_MODULE_ALLOWLIST[slug];
  if (!allowed) return true;
  return allowed.includes(role);
}

export function getStoredFrUser(): StoredFrUser {
  try {
    const raw = localStorage.getItem('frdaily_user');
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage parse failure
  }
  return {
    employeeId: 'FR-ADM-01',
    fullName: 'Nandha Super Admin',
    email: 'nandha.naiduuu@gmail.com',
    roles: ['FR_SUPER_ADMIN'],
  };
}

export function canMonitorFrEmployee(
  callerRole: FrCanonicalRole,
  callerEmpId: string | undefined,
  targetEmpId: string,
  targetRole: FrCanonicalRole
): boolean {
  if (callerEmpId && callerEmpId.toUpperCase() === targetEmpId.toUpperCase()) return true;
  if (callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN' || callerRole === 'FR_HR') return true;
  if (callerRole === 'FR_MANAGER') {
    return (
      targetRole === 'FR_REPORTING_MANAGER' ||
      targetRole === 'FR_ADMIN' ||
      targetRole === 'FR_TECH_LOGIN' ||
      targetRole === 'FR_EMPLOYEE'
    );
  }
  if (callerRole === 'FR_REPORTING_MANAGER') {
    return targetRole === 'FR_EMPLOYEE';
  }
  return false;
}

export function canReviewFrPerformanceTarget(
  callerRole: FrCanonicalRole,
  callerEmpId: string | undefined,
  targetEmpId: string,
  targetRole: FrCanonicalRole,
  targetReportingManagerId?: string
): boolean {
  if (callerEmpId && callerEmpId.toUpperCase() === targetEmpId.toUpperCase()) return false;
  if (targetRole === 'FR_SUPER_ADMIN') return false;
  if (targetReportingManagerId && callerEmpId && targetReportingManagerId.toUpperCase() === callerEmpId.toUpperCase()) {
    return true;
  }
  if (callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN') return true;
  if (callerRole === 'FR_MANAGER') {
    return (
      targetRole === 'FR_REPORTING_MANAGER' ||
      targetRole === 'FR_TECH_LOGIN' ||
      targetRole === 'FR_EMPLOYEE'
    );
  }
  if (callerRole === 'FR_REPORTING_MANAGER') {
    return targetRole === 'FR_EMPLOYEE';
  }
  return false;
}

export function canAssignFrTask(
  callerRole: FrCanonicalRole,
  callerEmpId: string | undefined,
  targetEmpId: string,
  targetRole: FrCanonicalRole
): boolean {
  if (callerEmpId && callerEmpId.toUpperCase() === targetEmpId.toUpperCase()) return true;
  if (callerRole === 'FR_SUPER_ADMIN' || callerRole === 'FR_ADMIN') return true;
  if (callerRole === 'FR_MANAGER') {
    return (
      targetRole === 'FR_REPORTING_MANAGER' ||
      targetRole === 'FR_ADMIN' ||
      targetRole === 'FR_TECH_LOGIN' ||
      targetRole === 'FR_EMPLOYEE'
    );
  }
  if (callerRole === 'FR_REPORTING_MANAGER') {
    return targetRole === 'FR_EMPLOYEE';
  }
  return false;
}

export function canApproveFrLeave(
  callerRole: FrCanonicalRole,
  callerEmpId: string | undefined,
  applicantEmpId: string,
  applicantRole: FrCanonicalRole
): boolean {
  if (callerEmpId && callerEmpId.toUpperCase() === applicantEmpId.toUpperCase()) return false;
  if (callerRole === 'FR_SUPER_ADMIN') {
    return (
      applicantRole === 'FR_MANAGER' ||
      applicantRole === 'FR_HR' ||
      applicantRole === 'FR_ADMIN'
    );
  }
  if (callerRole === 'FR_ADMIN') {
    return applicantRole === 'FR_MANAGER' || applicantRole === 'FR_HR';
  }
  if (callerRole === 'FR_MANAGER') {
    return (
      applicantRole === 'FR_REPORTING_MANAGER' ||
      applicantRole === 'FR_TECH_LOGIN'
    );
  }
  if (callerRole === 'FR_REPORTING_MANAGER') {
    return applicantRole === 'FR_EMPLOYEE';
  }
  return false;
}

export function getRequiredApproverLabel(applicantRole: FrCanonicalRole): string {
  switch (applicantRole) {
    case 'FR_EMPLOYEE':
      return 'Reporting Manager';
    case 'FR_REPORTING_MANAGER':
    case 'FR_TECH_LOGIN':
      return 'Manager';
    case 'FR_MANAGER':
    case 'FR_HR':
    case 'FR_ADMIN':
      return 'Super Admin';
    default:
      return 'Super Admin';
  }
}

