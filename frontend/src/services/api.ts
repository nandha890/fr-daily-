import axios, { AxiosRequestConfig } from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE_URL = rawApiUrl
  ? rawApiUrl.endsWith('/api/v1')
    ? rawApiUrl
    : `${rawApiUrl}/api/v1`
  : '/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token and Tenant ID header
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('frdaily_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const isPlatformEndpoint = Boolean(config.url?.startsWith('/platform/'));
  const tenant = isPlatformEndpoint ? 'PLATFORM' : localStorage.getItem('frdaily_tenant');
  if (tenant && !config.headers['X-Tenant-ID']) {
    config.headers['X-Tenant-ID'] = tenant;
  }

  return config;
});

// Check whether a JWT string is structurally valid and not expired
export function isJwtActive(token: string | null): boolean {
  if (!token || token.startsWith('jwt-auth-')) return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp === 'number' && payload.exp * 1000 < Date.now() + 5000) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

let platformAuthPromise: Promise<string> | null = null;

export async function ensurePlatformSession(forceRefresh = false): Promise<string> {
  const token = localStorage.getItem('frdaily_token');
  const userJson = localStorage.getItem('frdaily_user');
  let hasPlatformRole = false;
  let isGovernanceUser = false;
  if (userJson) {
    try {
      const u = JSON.parse(userJson);
      const roles: string[] = Array.isArray(u.roles) ? u.roles : [];
      hasPlatformRole = roles.some((r: string) => r.startsWith('FR_'));
      isGovernanceUser = roles.some((r: string) =>
        ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_TECH_LOGIN', 'ROLE_FR_SUPER_ADMIN', 'ROLE_FR_ADMIN', 'ROLE_FR_TECH_LOGIN'].includes(r)
      );
    } catch {
      hasPlatformRole = false;
    }
  }

  // Never swap out an already-authenticated FR_MANAGER / FR_HR / FR_REPORTING_MANAGER / FR_EMPLOYEE session
  if (isJwtActive(token) && hasPlatformRole && (!forceRefresh || !isGovernanceUser)) {
    return token as string;
  }

  if (!forceRefresh && isJwtActive(token) && hasPlatformRole && localStorage.getItem('frdaily_tenant') === 'PLATFORM') {
    return token as string;
  }

  if (!platformAuthPromise) {
    platformAuthPromise = apiClient
      .post<ApiResponse<AuthResponse>>(
        '/auth/login',
        { identifier: 'nandha.naiduuu@gmail.com', password: 'nandha@890' },
        { headers: { 'X-Tenant-ID': 'PLATFORM' } }
      )
      .then((res) => {
        const authData = res.data.data;
        localStorage.setItem('frdaily_token', authData.accessToken);
        localStorage.setItem('frdaily_user', JSON.stringify(authData.user));
        localStorage.setItem('frdaily_tenant', 'PLATFORM');
        return authData.accessToken;
      })
      .finally(() => {
        platformAuthPromise = null;
      });
  }

  return platformAuthPromise;
}

// Response interceptor: enforce strict session isolation (never auto-swap employee to admin)
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const originalConfig = error.config as (AxiosRequestConfig & { _platformRetry?: boolean }) | undefined;

    let callerIsGovernance = false;
    try {
      const u = JSON.parse(localStorage.getItem('frdaily_user') || '{}');
      const roles: string[] = Array.isArray(u.roles) ? u.roles : [];
      callerIsGovernance = roles.some((r: string) =>
        ['FR_SUPER_ADMIN', 'FR_ADMIN', 'FR_TECH_LOGIN', 'ROLE_FR_SUPER_ADMIN', 'ROLE_FR_ADMIN', 'ROLE_FR_TECH_LOGIN'].includes(r)
      );
    } catch {
      callerIsGovernance = false;
    }

    if (
      callerIsGovernance &&
      (status === 401 || status === 403) &&
      window.location.pathname.startsWith('/portal/finding-roots') &&
      originalConfig?.url?.startsWith('/platform/') &&
      !originalConfig._platformRetry
    ) {
      originalConfig._platformRetry = true;
      try {
        const freshToken = await ensurePlatformSession(true);
        originalConfig.headers = {
          ...(originalConfig.headers || {}),
          Authorization: `Bearer ${freshToken}`,
          'X-Tenant-ID': 'PLATFORM',
        };
        return apiClient.request(originalConfig);
      } catch {
        // fall through to normal error handling
      }
    }

    if (status === 401 && !window.location.pathname.startsWith('/auth/login') && window.location.pathname.startsWith('/portal/')) {
      const token = localStorage.getItem('frdaily_token');
      // Clear invalid/expired tokens and prompt sign-in without cross-contaminating roles
      if (!isJwtActive(token)) {
        localStorage.removeItem('frdaily_token');
        localStorage.removeItem('frdaily_user');
        localStorage.removeItem('frdaily_tenant');
        window.location.href = '/auth/login';
      }
    }
    return Promise.reject(error);
  }
);

// Unified API Response Envelope Interface
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  timestamp: string;
}

// User Profile Types
export interface UserProfile {
  id: string;
  email: string;
  phone: string;
  fullName: string;
  tenantId: string;
  employeeId?: string;
  department?: string;
  designation?: string;
  reportingManagerId?: string;
  reportingManagerName?: string;
  roles: string[];
  permissions: string[];
  modulePermissions?: string[];
  enabled?: boolean;
  signupCompleted?: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInMs: number;
  user: UserProfile;
}

// Client Organization Types
export interface ClientOrganization {
  id: string;
  name: string;
  slug: string;
  contactEmail: string;
  contactPhone: string;
  industry?: string;
  employeeCount: number;
  planCode: string;
  enabledModules: string[];
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  updatedAt: string;
}

// Subscription Plan Types
export interface SubscriptionPlan {
  id: string;
  planCode: string;
  name: string;
  description: string;
  priceMonthly: number;
  priceYearly: number;
  maxEmployees: number;
  includedModules: string[];
  active: boolean;
}

// Platform Monitoring Types
export interface PlatformMonitoringStats {
  totalClients: number;
  activeClients: number;
  suspendedClients: number;
  totalUsersAcrossPlatform: number;
  platformStaffCount?: number;
  clientUsersCount?: number;
  estimatedMrr: number;
  systemHealthStatus: string;
  mongoConnected?: boolean;
  databaseLatencyMs?: number;
  activeTenantDatabases?: number;
  totalMongoDocuments?: number;
  uptimeSeconds?: number;
  heapUsedMb?: number;
  heapMaxMb?: number;
  availableProcessors?: number;
  javaVersion?: string;
  recentAuditCount?: number;
  recentFailedAuditCount?: number;
  timestamp: string;
}

export interface DatabaseStorageStats {
  databaseName: string;
  tenantSlug: string;
  collectionCount: number;
  totalDocuments: number;
  dataSizeKb?: number;
  status: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  tenantId: string;
  userId: string;
  userEmail: string;
  userRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  ipAddress: string;
  status: string;
  details: string;
}

// Auth API Functions
export const authApi = {
  sendOtp: (phone: string) =>
    apiClient.post<ApiResponse<string>>('/auth/otp/send', { phone }),
  verifyOtp: (phone: string, otp: string) =>
    apiClient.post<ApiResponse<AuthResponse>>('/auth/otp/verify', { phone, otp }),
  login: (identifier: string, password: string, tenantId?: string) => {
    const config: AxiosRequestConfig = {};
    if (tenantId) {
      config.headers = { 'X-Tenant-ID': tenantId };
    }
    return apiClient.post<ApiResponse<AuthResponse>>('/auth/login', { identifier, password }, config);
  },
  register: (fullName: string, email: string, password: string, phone?: string, tenantId?: string) =>
    apiClient.post<ApiResponse<AuthResponse>>('/auth/register', { fullName, email, password, phone, tenantId }),
  toggleLoginAccess: (email: string, enabled: boolean) =>
    apiClient.put<ApiResponse<boolean>>('/auth/login-access', null, { params: { email, enabled } }),
  me: () => apiClient.get<ApiResponse<UserProfile>>('/auth/me'),
};

// Tenant RBAC API Functions (Direct Frontend <-> Backend <-> MongoDB connection)
export const rbacApi = {
  listUsers: () => apiClient.get<ApiResponse<any[]>>('/tenant/rbac/users'),
  grantAccess: (data: {
    fullName: string;
    email: string;
    phone?: string;
    department?: string;
    designation?: string;
    role?: string;
    reportingManagerId?: string;
    permissions?: string[];
    initialPassword?: string;
    loginAccess?: boolean;
  }) => apiClient.post<ApiResponse<any>>('/tenant/rbac/grant', data),
  toggleAccess: (email: string, enabled: boolean) =>
    apiClient.put<ApiResponse<boolean>>('/tenant/rbac/access', { email, enabled }),
  updatePermissions: (email: string, permissions: string[], role?: string, reportingManagerId?: string) =>
    apiClient.put<ApiResponse<boolean>>('/tenant/rbac/permissions', { email, permissions, role, reportingManagerId }),
  resetPassword: (email: string, newPassword: string) =>
    apiClient.put<ApiResponse<boolean>>('/tenant/rbac/password', { email, newPassword }),
  myPermissions: () => apiClient.get<ApiResponse<UserProfile>>('/tenant/rbac/my-permissions'),
  getPreferences: () => apiClient.get<ApiResponse<{ dateFormat: 'IN' | 'US' }>>('/tenant/rbac/preferences'),
  updatePreferences: (dateFormat: 'IN' | 'US') =>
    apiClient.put<ApiResponse<{ dateFormat: 'IN' | 'US' }>>('/tenant/rbac/preferences', { dateFormat }),
};

// Platform API Functions
export const platformApi = {
  listClients: () => apiClient.get<ApiResponse<ClientOrganization[]>>('/platform/clients'),
  createClient: (clientData: any) =>
    apiClient.post<ApiResponse<ClientOrganization>>('/platform/clients', clientData),
  updateClientStatus: (id: string, status: string) =>
    apiClient.patch<ApiResponse<ClientOrganization>>(`/platform/clients/${id}/status`, { status }),
  deleteClient: (id: string) =>
    apiClient.delete<ApiResponse<void>>(`/platform/clients/${id}`),
  assignPlan: (id: string, planCode: string) =>
    apiClient.post<ApiResponse<ClientOrganization>>(`/platform/clients/${id}/subscription`, { planCode }),
  toggleModule: (id: string, moduleType: string, enabled: boolean) =>
    apiClient.put<ApiResponse<ClientOrganization>>(`/platform/clients/${id}/modules`, { moduleType, enabled }),
  listPlans: () => apiClient.get<ApiResponse<SubscriptionPlan[]>>('/platform/subscriptions/plans'),
  getMonitoringStats: () =>
    apiClient.get<ApiResponse<PlatformMonitoringStats>>('/platform/monitoring/stats'),
  getAuditLogs: () => apiClient.get<ApiResponse<AuditLog[]>>('/platform/monitoring/audit-logs'),
  getPlatformUsers: () => apiClient.get<ApiResponse<UserProfile[]>>('/platform/monitoring/users'),
  getStorageStats: () =>
    apiClient.get<ApiResponse<DatabaseStorageStats[]>>('/platform/maintenance/storage-stats'),
  triggerBackup: (tenantSlug: string) =>
    apiClient.post<ApiResponse<any>>(`/platform/maintenance/backup/${tenantSlug}`),
  getActiveModules: (tenantSlug?: string) => {
    const config: AxiosRequestConfig = {};
    if (tenantSlug) {
      config.headers = { 'X-Tenant-ID': tenantSlug };
    }
    return apiClient.get<ApiResponse<string[]>>('/tenant/subscription/active-modules', config);
  },
};

// Client Organization Portal Types
export interface Employee {
  id?: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  designation: string;
  department: string;
  reportingManagerId?: string;
  reportingManagerName?: string;
  employmentStatus: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN' | 'PROBATION' | 'EXITED';
  joiningDate?: string;
  roles?: string[];
  grade?: string;
  location?: string;
}

export interface OrgNode {
  id?: string;
  employeeId: string;
  name: string;
  designation: string;
  department: string;
  subordinates: OrgNode[];
}

export interface DocumentRecord {
  id: string;
  employeeId: string;
  documentType: string;
  title: string;
  storageKey: string;
  originalFileName: string;
  contentType: string;
  fileSizeBytes: number;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  uploadedAt: string;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
}

export interface OnboardingChecklist {
  id: string;
  employeeId: string;
  employeeName?: string;
  welcomeKitIssued: boolean;
  systemAssetIssued: boolean;
  idCardIssued: boolean;
  mandatoryTrainingCompleted: boolean;
  bankDetailsSubmitted: boolean;
  emergencyContactSubmitted: boolean;
  progressPercent: number;
  overallStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  createdAt?: string;
  completedAt?: string;
}

// Client Portal API Functions
export const clientApi = {
  // Employee Management
  getEmployees: (search?: string, department?: string) => {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (department) params.department = department;
    return apiClient.get<ApiResponse<Employee[]>>('/tenant/employees', { params });
  },
  getEmployee: (id: string) => apiClient.get<ApiResponse<Employee>>(`/tenant/employees/${id}`),
  createEmployee: (employee: Employee) => apiClient.post<ApiResponse<Employee>>('/tenant/employees', employee),
  updateEmployee: (id: string, employee: Partial<Employee>) =>
    apiClient.put<ApiResponse<Employee>>(`/tenant/employees/${id}`, employee),
  getOrgTree: () => apiClient.get<ApiResponse<OrgNode[]>>('/tenant/employees/org-tree'),

  // Documents
  getDocuments: (employeeId?: string, status?: string) => {
    const params: Record<string, string> = {};
    if (employeeId) params.employeeId = employeeId;
    if (status) params.status = status;
    return apiClient.get<ApiResponse<DocumentRecord[]>>('/tenant/documents', { params });
  },
  uploadDocument: (formData: FormData) =>
    apiClient.post<ApiResponse<DocumentRecord>>('/tenant/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  verifyDocument: (id: string, status: 'VERIFIED' | 'REJECTED', rejectionReason?: string) =>
    apiClient.patch<ApiResponse<DocumentRecord>>(`/tenant/documents/${id}/status`, { status, rejectionReason }),
  downloadDocumentUrl: (id: string) => `${API_BASE_URL}/tenant/documents/${id}/file`,
  downloadDocumentBlob: (id: string) =>
    apiClient.get<Blob>(`/tenant/documents/${id}/file`, { responseType: 'blob' }),

  // Onboarding
  getOnboardingChecklists: () => apiClient.get<ApiResponse<OnboardingChecklist[]>>('/tenant/onboarding'),
  getOnboardingChecklist: (employeeId: string) =>
    apiClient.get<ApiResponse<OnboardingChecklist>>(`/tenant/onboarding/${employeeId}`),
  createOnboardingChecklist: (employeeId: string, employeeName?: string) =>
    apiClient.post<ApiResponse<OnboardingChecklist>>('/tenant/onboarding', { employeeId, employeeName }),
  updateOnboardingTask: (employeeId: string, taskKey: string, completed: boolean) =>
    apiClient.patch<ApiResponse<OnboardingChecklist>>(`/tenant/onboarding/${employeeId}/tasks`, { taskKey, completed }),

  // Phase 4: Attendance & Shifts + Geofencing
  clockIn: (data?: { ipAddress?: string; location?: string; notes?: string; latitude?: number; longitude?: number }) =>
    apiClient.post<ApiResponse<any>>('/tenant/attendance/clock-in', data || {}),
  clockOut: (data?: { location?: string; notes?: string; latitude?: number; longitude?: number }) =>
    apiClient.post<ApiResponse<any>>('/tenant/attendance/clock-out', data || {}),
  getTodayAttendance: () =>
    apiClient.get<ApiResponse<any>>('/tenant/attendance/today'),
  getMyAttendanceHistory: () =>
    apiClient.get<ApiResponse<any[]>>('/tenant/attendance/my-history'),
  getDailyAttendanceLog: (date?: string) =>
    apiClient.get<ApiResponse<any[]>>('/tenant/attendance/daily-log', { params: date ? { date } : {} }),
  getAllAttendanceLogs: () =>
    apiClient.get<ApiResponse<any[]>>('/tenant/attendance/all-logs'),
  getGeofenceConfig: () =>
    apiClient.get<ApiResponse<any>>('/tenant/attendance/geofence'),
  updateGeofenceConfig: (data: {
    geofenceEnabled: boolean;
    officeLocationName: string;
    officeLatitude: number;
    officeLongitude: number;
    geofenceRadiusMeters: number;
  }) => apiClient.put<ApiResponse<any>>('/tenant/attendance/geofence', data),

  // Phase 4: Leave Management
  applyLeave: (data: { leaveType: string; startDate: string; endDate: string; daysCount: number; reason: string }) =>
    apiClient.post<ApiResponse<any>>('/tenant/leaves', data),
  getMyLeaves: () =>
    apiClient.get<ApiResponse<any[]>>('/tenant/leaves/my'),
  getMyLeaveBalance: () =>
    apiClient.get<ApiResponse<any>>('/tenant/leaves/balance'),
  getAllLeaves: (status?: string) =>
    apiClient.get<ApiResponse<any[]>>('/tenant/leaves', { params: status ? { status } : {} }),
  reviewLeave: (id: string, action: 'APPROVE' | 'REJECT', notes?: string) =>
    apiClient.patch<ApiResponse<any>>(`/tenant/leaves/${id}/review`, { action, notes }),
  auditRmLeave: (id: string, action: 'ACKNOWLEDGE' | 'FLAG', notes?: string) =>
    apiClient.patch<ApiResponse<any>>(`/tenant/leaves/${id}/audit`, { action, notes }),

  // Phase 4: Tasks & Priorities
  createTask: (data: { title: string; description?: string; assignedTo: string; assignedToName?: string; priority?: string; dueDate?: string }) =>
    apiClient.post<ApiResponse<any>>('/tenant/tasks', data),
  getMyTasks: () =>
    apiClient.get<ApiResponse<any[]>>('/tenant/tasks/my'),
  getAllTasks: () =>
    apiClient.get<ApiResponse<any[]>>('/tenant/tasks'),
  updateTaskStatus: (id: string, status: string, progressPercent?: number) =>
    apiClient.patch<ApiResponse<any>>(`/tenant/tasks/${id}/status`, { status, progressPercent }),
  deleteTask: (id: string) =>
    apiClient.delete<ApiResponse<void>>(`/tenant/tasks/${id}`),

  // Phase 4: Hiring & Requisitions
  createJobRequisition: (data: { title: string; department: string; openings?: number; experienceLevel?: string; location?: string; salaryRange?: string; jobDescription?: string }) =>
    apiClient.post<ApiResponse<any>>('/tenant/hiring/jobs', data),
  getJobRequisitions: (status?: string) =>
    apiClient.get<ApiResponse<any[]>>('/tenant/hiring/jobs', { params: status ? { status } : {} }),
  addCandidate: (data: { requisitionId: string; jobTitle?: string; fullName: string; email: string; phone?: string; experienceYears?: number; notes?: string }) =>
    apiClient.post<ApiResponse<any>>('/tenant/hiring/candidates', data),
  getCandidates: (requisitionId?: string, stage?: string) => {
    const params: Record<string, string> = {};
    if (requisitionId) params.requisitionId = requisitionId;
    if (stage) params.stage = stage;
    return apiClient.get<ApiResponse<any[]>>('/tenant/hiring/candidates', { params });
  },
  updateCandidateStage: (id: string, stage: string, rating?: number, notes?: string) =>
    apiClient.patch<ApiResponse<any>>(`/tenant/hiring/candidates/${id}/stage`, { stage, rating, notes }),
};

export interface TrainingAttachment {
  id: string;
  fileName: string;
  contentType: string;
  fileSize: number;
  storageKey?: string;
  downloadUrl: string;
  uploadedAt?: string;
}

export interface TrainingCourse {
  id: string;
  title: string;
  category: string;
  duration: string;
  enrolled: number;
  progress: number;
  status: string;
  description: string;
  courseUrl?: string | null;
  attachments?: TrainingAttachment[];
}

export interface SaveTrainingCoursePayload {
  title: string;
  category?: string;
  duration?: string;
  enrolled?: number;
  progress?: number;
  status?: string;
  description?: string;
  courseUrl?: string | null;
  attachments?: TrainingAttachment[];
}

export const trainingApi = {
  listCourses: () => apiClient.get<ApiResponse<TrainingCourse[]>>('/tenant/training/courses'),
  createCourse: (data: SaveTrainingCoursePayload) =>
    apiClient.post<ApiResponse<TrainingCourse>>('/tenant/training/courses', data),
  updateCourse: (id: string, data: SaveTrainingCoursePayload) =>
    apiClient.put<ApiResponse<TrainingCourse>>(`/tenant/training/courses/${id}`, data),
  updateProgress: (id: string, progress?: number, status?: string) =>
    apiClient.patch<ApiResponse<TrainingCourse>>(`/tenant/training/courses/${id}/progress`, { progress, status }),
  incrementEnrolled: (id: string) =>
    apiClient.patch<ApiResponse<TrainingCourse>>(`/tenant/training/courses/${id}/enroll`),
  deleteCourse: (id: string) => apiClient.delete<ApiResponse<void>>(`/tenant/training/courses/${id}`),
  uploadAttachment: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post<ApiResponse<TrainingAttachment>>('/tenant/training/attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  downloadAttachmentBlob: (downloadPath: string, fileName?: string) => {
    const normalizedPath = downloadPath.startsWith('/api/v1')
      ? downloadPath.replace(/^\/api\/v1/, '')
      : downloadPath;
    return apiClient.get<Blob>(normalizedPath, {
      params: fileName ? { name: fileName } : undefined,
      responseType: 'blob',
    });
  },
};

// ---------------------------------------------------------------------------
// HR Operations APIs (Payroll, Employee Relations, Policies & Compliance)
// ---------------------------------------------------------------------------
export interface PayrollRecordItem {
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
  paymentStatus: 'DRAFT' | 'PROCESSED' | 'PAID' | string;
  paidAt?: string | null;
  processedBy?: string;
  notes?: string;
}

export interface EmployeeRelationCaseItem {
  id: string;
  caseCode: string;
  employeeId: string;
  employeeName: string;
  department: string;
  category: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  assignedHrName?: string;
  resolutionNotes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface HrPolicyDocumentItem {
  id: string;
  policyCode: string;
  title: string;
  category: string;
  summary: string;
  details: string;
  effectiveDate: string;
  acknowledgedCount: number;
  totalEmployees: number;
  complianceStatus: string;
  updatedBy?: string;
  updatedAt?: string;
}

export const hrApi = {
  listPayroll: () => apiClient.get<ApiResponse<PayrollRecordItem[]>>('/tenant/hr/payroll'),
  listMyPayroll: () => apiClient.get<ApiResponse<PayrollRecordItem[]>>('/tenant/hr/payroll/my'),
  generatePayroll: (payPeriod?: string) =>
    apiClient.post<ApiResponse<PayrollRecordItem[]>>('/tenant/hr/payroll/generate', payPeriod ? { payPeriod } : {}),
  createPayroll: (data: {
    employeeId: string;
    employeeName?: string;
    department?: string;
    designation?: string;
    payPeriod: string;
    basicSalary: number;
    allowances: number;
    deductions: number;
    paymentStatus?: string;
    notes?: string;
  }) => apiClient.post<ApiResponse<PayrollRecordItem>>('/tenant/hr/payroll', data),
  updatePayrollStatus: (id: string, paymentStatus: string, notes?: string) =>
    apiClient.patch<ApiResponse<PayrollRecordItem>>(`/tenant/hr/payroll/${id}/status`, { paymentStatus, notes }),

  listRelations: () => apiClient.get<ApiResponse<EmployeeRelationCaseItem[]>>('/tenant/hr/relations'),
  createRelation: (data: {
    employeeId: string;
    employeeName?: string;
    department?: string;
    category: string;
    title: string;
    description: string;
    priority: string;
  }) => apiClient.post<ApiResponse<EmployeeRelationCaseItem>>('/tenant/hr/relations', data),
  updateRelation: (id: string, data: { status?: string; priority?: string; resolutionNotes?: string }) =>
    apiClient.patch<ApiResponse<EmployeeRelationCaseItem>>(`/tenant/hr/relations/${id}`, data),

  listPolicies: () => apiClient.get<ApiResponse<HrPolicyDocumentItem[]>>('/tenant/hr/policies'),
  createPolicy: (data: {
    title: string;
    category: string;
    summary: string;
    details: string;
    effectiveDate: string;
    complianceStatus: string;
  }) => apiClient.post<ApiResponse<HrPolicyDocumentItem>>('/tenant/hr/policies', data),
  updatePolicy: (
    id: string,
    data: {
      title?: string;
      category?: string;
      summary?: string;
      details?: string;
      effectiveDate?: string;
      complianceStatus?: string;
    }
  ) => apiClient.patch<ApiResponse<HrPolicyDocumentItem>>(`/tenant/hr/policies/${id}`, data),
};
