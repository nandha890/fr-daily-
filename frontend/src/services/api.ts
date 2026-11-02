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
