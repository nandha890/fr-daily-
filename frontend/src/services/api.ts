import axios, { AxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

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

  const tenant = localStorage.getItem('frdaily_tenant');
  if (tenant) {
    config.headers['X-Tenant-ID'] = tenant;
  }

  return config;
});

// Response interceptor for token refresh or unauthorized redirect
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear token and let user sign in again if unauthenticated
      if (!window.location.pathname.includes('/auth/login')) {
        localStorage.removeItem('frdaily_token');
        localStorage.removeItem('frdaily_user');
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
  roles: string[];
  permissions: string[];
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
  estimatedMrr: number;
  systemHealthStatus: string;
  timestamp: string;
}

export interface DatabaseStorageStats {
  databaseName: string;
  tenantSlug: string;
  collectionCount: number;
  totalDocuments: number;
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
  me: () => apiClient.get<ApiResponse<UserProfile>>('/auth/me'),
};

// Platform API Functions
export const platformApi = {
  listClients: () => apiClient.get<ApiResponse<ClientOrganization[]>>('/platform/clients'),
  createClient: (clientData: any) =>
    apiClient.post<ApiResponse<ClientOrganization>>('/platform/clients', clientData),
  updateClientStatus: (id: string, status: string) =>
    apiClient.patch<ApiResponse<ClientOrganization>>(`/platform/clients/${id}/status`, { status }),
  assignPlan: (id: string, planCode: string) =>
    apiClient.post<ApiResponse<ClientOrganization>>(`/platform/clients/${id}/subscription`, { planCode }),
  toggleModule: (id: string, moduleType: string, enabled: boolean) =>
    apiClient.put<ApiResponse<ClientOrganization>>(`/platform/clients/${id}/modules`, { moduleType, enabled }),
  listPlans: () => apiClient.get<ApiResponse<SubscriptionPlan[]>>('/platform/subscriptions/plans'),
  getMonitoringStats: () =>
    apiClient.get<ApiResponse<PlatformMonitoringStats>>('/platform/monitoring/stats'),
  getAuditLogs: () => apiClient.get<ApiResponse<AuditLog[]>>('/platform/monitoring/audit-logs'),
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

  // Onboarding
  getOnboardingChecklists: () => apiClient.get<ApiResponse<OnboardingChecklist[]>>('/tenant/onboarding'),
  getOnboardingChecklist: (employeeId: string) =>
    apiClient.get<ApiResponse<OnboardingChecklist>>(`/tenant/onboarding/${employeeId}`),
  createOnboardingChecklist: (employeeId: string, employeeName?: string) =>
    apiClient.post<ApiResponse<OnboardingChecklist>>('/tenant/onboarding', { employeeId, employeeName }),
  updateOnboardingTask: (employeeId: string, taskKey: string, completed: boolean) =>
    apiClient.patch<ApiResponse<OnboardingChecklist>>(`/tenant/onboarding/${employeeId}/tasks`, { taskKey, completed }),

  // Phase 4: Attendance & Shifts
  clockIn: (data?: { ipAddress?: string; location?: string; notes?: string }) =>
    apiClient.post<ApiResponse<any>>('/tenant/attendance/clock-in', data || {}),
  clockOut: (data?: { notes?: string }) =>
    apiClient.post<ApiResponse<any>>('/tenant/attendance/clock-out', data || {}),
  getTodayAttendance: () =>
    apiClient.get<ApiResponse<any>>('/tenant/attendance/today'),
  getMyAttendanceHistory: () =>
    apiClient.get<ApiResponse<any[]>>('/tenant/attendance/my-history'),
  getDailyAttendanceLog: (date?: string) =>
    apiClient.get<ApiResponse<any[]>>('/tenant/attendance/daily-log', { params: date ? { date } : {} }),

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
