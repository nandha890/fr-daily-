import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  CheckCircle2,
  Clock,
  Building2,
  Lock,
  Search,
  KeyRound,
  Download,
  Check,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { platformApi, UserProfile } from '../../../services/api';
import { toast } from '../../../components/common/Toast';

interface UserRecord {
  id: string;
  name: string;
  email: string;
  avatarText: string;
  avatarBg: string;
  userType: 'Platform Admin' | 'Tech User' | 'Client Admin' | 'Employee';
  roleName: string;
  companyName: string;
  companyId: string;
  lastLogin: string;
  status: 'Active' | 'Pending' | 'Inactive';
  employeeId: string;
  timezone: string;
  authMethod: string;
  mfaMethod: string;
  accessScope: string;
  database: string;
  reportsCount: number;
  permissions: { [key: string]: 'Full Access' | 'View, Edit, Approve' | 'View Only' | 'Locked' };
  recentActivity: Array<{ action: string; device: string; time: string }>;
}

const mapUserProfileToRecord = (u: UserProfile): UserRecord => {
  const roles = u.roles || [];
  const primaryRole = roles.includes('CLIENT_SUPER_ADMIN')
    ? 'CLIENT_SUPER_ADMIN'
    : roles[0] || 'CLIENT_SUPER_ADMIN';

  const roleLabels: Record<string, string> = {
    CLIENT_SUPER_ADMIN: 'Client Super Admin',
  };

  const name = u.fullName || u.email.split('@')[0];
  const parts = name.trim().split(' ');
  const initials =
    parts.length > 1
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.substring(0, 2).toUpperCase();

  const companyDisplay =
    u.tenantId === 'PLATFORM'
      ? 'Finding Roots Global'
      : (u.tenantId || 'Company').toUpperCase();

  const uniqueSuffix = u.id ? u.id.slice(-6).toUpperCase() : Math.floor(1000 + Math.random() * 9000);

  return {
    id: `USR-${uniqueSuffix}`,
    name,
    email: u.email,
    avatarText: initials || 'CA',
    avatarBg: 'bg-blue-600',
    userType: 'Client Admin',
    roleName: roleLabels[primaryRole] || 'Client Super Admin',
    companyName: companyDisplay,
    companyId: u.tenantId,
    lastLogin: 'Active recently',
    status: u.enabled === false ? 'Inactive' : 'Active',
    employeeId: u.employeeId || `EMP-${uniqueSuffix}`,
    timezone: 'UTC+5:30 (IST)',
    authMethod: 'Email + Password',
    mfaMethod: 'Standard Auth',
    accessScope: `${companyDisplay} Full Access`,
    database: u.tenantId === 'PLATFORM' ? 'fr_platform (Master)' : `fr_tenant_${u.tenantId}`,
    reportsCount: 0,
    permissions: {
      'Welcome & Announcements': 'Full Access',
      'Hire & Sourcing': 'Full Access',
      'Onboard & Welcome Kit': 'Full Access',
      'People Management': 'Full Access',
      'Attendance & Leaves': 'Full Access',
      'Performance & OKRs': 'Full Access',
    },
    recentActivity: [
      { action: 'Session authenticated via token', device: 'Web Portal', time: 'Just now' },
    ],
  };
};



interface RoleMatrixRow {
  code: string;
  name: string;
  scope: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
  canExport: boolean;
  userCount: number;
}

const INITIAL_ROLE_MATRIX: RoleMatrixRow[] = [
  { code: 'LEVEL 1 • ROOT-01', name: 'Finding Roots Super Admin', scope: 'All Companies (Platform Owner)', canView: true, canCreate: true, canEdit: true, canDelete: true, canApprove: true, canExport: true, userCount: 0 },
  { code: 'LEVEL 2 • CLI-01', name: 'Client Super Admin', scope: 'Company Owner (Full Access)', canView: true, canCreate: true, canEdit: true, canDelete: true, canApprove: true, canExport: true, userCount: 0 },
  { code: 'LEVEL 3 • HR-01', name: 'HR Manager', scope: 'Company HR & Compliance', canView: true, canCreate: true, canEdit: true, canDelete: false, canApprove: true, canExport: true, userCount: 0 },
  { code: 'LEVEL 4 • MGR-01', name: 'Manager', scope: 'All Staff & Reporting Managers', canView: true, canCreate: true, canEdit: true, canDelete: false, canApprove: true, canExport: true, userCount: 0 },
  { code: 'LEVEL 5 • RM-01', name: 'Reporting Manager', scope: 'Direct Team & Staff', canView: true, canCreate: true, canEdit: true, canDelete: false, canApprove: true, canExport: false, userCount: 0 },
  { code: 'LEVEL 6 • EMP-01', name: 'Employee', scope: 'Own Data & Tasks Only', canView: true, canCreate: true, canEdit: false, canDelete: false, canApprove: false, canExport: false, userCount: 0 },
];

export const UsersRbacPage: React.FC = () => {
  const { data: usersResponse, isLoading } = useQuery({
    queryKey: ['platform-users'],
    queryFn: () => platformApi.getPlatformUsers(),
  });

  const [users, setUsers] = useState<UserRecord[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [rolesMatrix, setRolesMatrix] = useState<RoleMatrixRow[]>(() => {
    try {
      const saved = localStorage.getItem('frdaily_platform_role_matrix');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === INITIAL_ROLE_MATRIX.length) {
          return parsed;
        }
      }
    } catch {}
    return INITIAL_ROLE_MATRIX;
  });
  const [editingRole, setEditingRole] = useState<RoleMatrixRow | null>(null);

  useEffect(() => {
    if (usersResponse?.data?.data) {
      const allUsers = usersResponse.data.data as UserProfile[];
      // Directory shows only Client Super Admins (exclude client employees, managers, HR, etc.)
      const clientSuperAdmins = allUsers.filter((u) =>
        (u.roles || []).includes('CLIENT_SUPER_ADMIN')
      );
      const mapped = clientSuperAdmins.map(mapUserProfileToRecord);
      setUsers(mapped);
      if (mapped.length > 0 && !selectedUser) {
        setSelectedUser(mapped[0]);
      }

      setRolesMatrix((prev) =>
        prev.map((row) => {
          let count = 0;
          if (row.code.includes('ROOT-01')) {
            count = allUsers.filter((u) => (u.roles || []).some((r) => r.startsWith('FR_'))).length;
          } else if (row.code.includes('CLI-01')) {
            count = allUsers.filter((u) => (u.roles || []).includes('CLIENT_SUPER_ADMIN')).length;
          } else if (row.code.includes('HR-01')) {
            count = allUsers.filter((u) => (u.roles || []).includes('CLIENT_HR')).length;
          } else if (row.code.includes('MGR-01')) {
            count = allUsers.filter((u) => (u.roles || []).includes('CLIENT_RM2')).length;
          } else if (row.code.includes('RM-01')) {
            count = allUsers.filter((u) => (u.roles || []).includes('CLIENT_RM1')).length;
          } else if (row.code.includes('EMP-01')) {
            count = allUsers.filter((u) => (u.roles || []).includes('CLIENT_EMPLOYEE')).length;
          }
          return { ...row, userCount: count };
        })
      );
    }
  }, [usersResponse]);

  // Filters & Sorting State
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'inactive'>('all');
  const [clientFilter, setClientFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<'name' | 'id' | 'role' | 'company' | 'status'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const handleSort = (field: 'name' | 'id' | 'role' | 'company' | 'status') => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Modals state
  const [isInspectorModalOpen, setIsInspectorModalOpen] = useState(false);

  const filteredUsers = users
    .filter((u) => {
      // Tab filter
      if (activeTab === 'active' && u.status !== 'Active') return false;
      if (activeTab === 'inactive' && u.status !== 'Inactive') return false;

      // Company filter
      if (clientFilter !== 'ALL' && u.companyName !== clientFilter) return false;

      // Status filter
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;

      // Search
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const match =
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q) ||
          u.companyName.toLowerCase().includes(q) ||
          u.roleName.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortField === 'id') {
        cmp = a.id.localeCompare(b.id);
      } else if (sortField === 'role') {
        cmp = a.roleName.localeCompare(b.roleName);
      } else if (sortField === 'company') {
        cmp = a.companyName.localeCompare(b.companyName);
      } else if (sortField === 'status') {
        cmp = a.status.localeCompare(b.status);
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });

  const handleToggleUserStatus = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const next = u.status === 'Active' ? 'Inactive' : 'Active';
          const updated = { ...u, status: next as any };
          if (selectedUser?.id === userId) {
            setSelectedUser(updated);
          }
          return updated;
        }
        return u;
      })
    );
  };

  const handleExportUsers = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'ID,Name,Email,Type,Role,Company,Status,LastLogin\n' +
      users.map((u) => `${u.id},"${u.name}",${u.email},${u.userType},"${u.roleName}","${u.companyName}",${u.status},"${u.lastLogin}"`).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'frdaily_users_rbac_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleToggleRolePermission = (
    roleCode: string,
    field: 'canView' | 'canCreate' | 'canEdit' | 'canDelete' | 'canApprove' | 'canExport'
  ) => {
    setRolesMatrix((prev) => {
      const next = prev.map((r) => {
        if (r.code === roleCode) {
          return { ...r, [field]: !r[field] };
        }
        return r;
      });
      localStorage.setItem('frdaily_platform_role_matrix', JSON.stringify(next));
      return next;
    });
  };

  const handleOpenChangeRules = (role: RoleMatrixRow) => {
    setEditingRole({ ...role });
  };

  const handleSaveRoleRules = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole) return;
    setRolesMatrix((prev) => {
      const next = prev.map((r) => (r.code === editingRole.code ? editingRole : r));
      localStorage.setItem('frdaily_platform_role_matrix', JSON.stringify(next));
      return next;
    });
    toast.success(`Updated rules for ${editingRole.name}!`);
    setEditingRole(null);
  };

  const handleResetRolesMatrix = () => {
    localStorage.removeItem('frdaily_platform_role_matrix');
    setRolesMatrix(INITIAL_ROLE_MATRIX);
    toast.success('Role permissions reset to system default!');
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP BREADCRUMB & HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>Platform</span>
            <span>&gt;</span>
            <span>Super Admin Governance</span>
            <span>&gt;</span>
            <span className="text-blue-600">User &amp; Access (RBAC) Engine</span>
          </div>

          <div className="flex items-center space-x-3 mt-1">
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Client Super Admins (RBAC)
            </h2>
            <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full border border-blue-200">
              Client Owners Only
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live</span>
          </span>
        </div>
      </div>

      {/* 2. TOP METRIC CARDS (ROW OF 5 ALIGNED CARDS) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Client Super Admins */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] uppercase font-bold tracking-wider">Client Super Admins</span>
            <Users className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">{users.length}</span>
            <span className="text-[10px] text-emerald-600 font-bold ml-1">Live</span>
          </div>
        </div>

        {/* Active Super Admins */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Active</span>
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">
              {users.filter(u => u.status === 'Active').length}
            </span>
            <span className="text-[10px] text-emerald-600 font-bold ml-1">
              {users.length > 0 ? `${Math.round((users.filter(u => u.status === 'Active').length / users.length) * 100)}%` : '0%'}
            </span>
          </div>
        </div>

        {/* Pending */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Pending</span>
            <Clock className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">
              {users.filter(u => u.status === 'Pending').length}
            </span>
            <span className="text-[10px] text-amber-600 font-bold ml-1">Waiting</span>
          </div>
        </div>

        {/* Client Companies */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Companies</span>
            <Building2 className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">
              {new Set(users.map(u => u.companyName).filter(Boolean)).size}
            </span>
            <span className="text-[10px] text-slate-400 font-bold ml-1">Orgs</span>
          </div>
        </div>

        {/* Inactive */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Inactive</span>
            <Lock className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-rose-700">
              {users.filter(u => u.status === 'Inactive').length}
            </span>
            <span className="text-[10px] text-rose-600 font-bold ml-1">Locked</span>
          </div>
        </div>
      </div>

      {/* 3. ACTION BUTTON BAR */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search super admins by name, email, company..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportUsers}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-xs"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export List</span>
          </button>
        </div>
      </div>

      {/* 4. DIRECTORY TABS */}
      <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 w-full sm:w-fit max-w-full text-[11px] sm:text-xs font-bold">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            activeTab === 'all'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All Client Super Admins ({users.length})
        </button>

        <button
          onClick={() => setActiveTab('active')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            activeTab === 'active'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Active ({users.filter((u) => u.status === 'Active').length})
        </button>

        <button
          onClick={() => setActiveTab('inactive')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            activeTab === 'inactive'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Inactive ({users.filter((u) => u.status === 'Inactive').length})
        </button>
      </div>

      {/* 5. FILTER & SORT CONTROLS BAR */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Sort By Dropdown */}
          <select
            value={`${sortField}-${sortDirection}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split('-') as ['name' | 'id' | 'role' | 'company' | 'status', 'asc' | 'desc'];
              setSortField(field);
              setSortDirection(dir);
            }}
            className="w-full sm:w-auto max-w-full px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="name-asc">Sort: Name (A to Z)</option>
            <option value="name-desc">Sort: Name (Z to A)</option>
            <option value="id-asc">Sort: User ID (Ascending)</option>
            <option value="id-desc">Sort: User ID (Descending)</option>
            <option value="company-asc">Sort: Company (A to Z)</option>
            <option value="status-asc">Sort: Status (Active First)</option>
          </select>

          {/* Company Filter */}
          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="w-full sm:w-auto max-w-full px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">All Companies</option>
            {Array.from(new Set(users.map((u) => u.companyName))).filter(Boolean).map((cName) => (
              <option key={cName} value={cName}>{cName}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto max-w-full px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="flex items-center space-x-2 text-slate-400 text-[11px]">
          <button
            onClick={() => {
              setClientFilter('ALL');
              setStatusFilter('ALL');
              setSearchTerm('');
              setSortField('name');
              setSortDirection('asc');
            }}
            className="text-blue-600 font-semibold hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
          <span>&bull;</span>
          <span>Showing {filteredUsers.length} of {users.length} client super admins</span>
        </div>
      </div>

      {/* 6. FULL-WIDTH USERS & CLIENTS TABLE */}
      <div className="w-full bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider select-none">
                <th
                  onClick={() => handleSort('id')}
                  className="px-4 py-3 cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center space-x-1">
                    <span>User ID</span>
                    {sortField === 'id' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-blue-600" /> : <ArrowDown className="w-3 h-3 text-blue-600" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300" />
                    )}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('name')}
                  className="px-4 py-3 cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center space-x-1">
                    <span>User &amp; Profile</span>
                    {sortField === 'name' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-blue-600" /> : <ArrowDown className="w-3 h-3 text-blue-600" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300" />
                    )}
                  </div>
                </th>
                <th className="px-4 py-3">User Type</th>
                <th
                  onClick={() => handleSort('role')}
                  className="px-4 py-3 cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center space-x-1">
                    <span>Assigned Role</span>
                    {sortField === 'role' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-blue-600" /> : <ArrowDown className="w-3 h-3 text-blue-600" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300" />
                    )}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('company')}
                  className="px-4 py-3 cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center space-x-1">
                    <span>Company</span>
                    {sortField === 'company' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-blue-600" /> : <ArrowDown className="w-3 h-3 text-blue-600" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300" />
                    )}
                  </div>
                </th>
                <th className="px-4 py-3">Last Login</th>
                <th
                  onClick={() => handleSort('status')}
                  className="px-4 py-3 cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center space-x-1">
                    <span>Status</span>
                    {sortField === 'status' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-blue-600" /> : <ArrowDown className="w-3 h-3 text-blue-600" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300" />
                    )}
                  </div>
                </th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-400 text-xs">
                    Loading users from database...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-400">
                    <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="font-semibold text-slate-600">No users found</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Try adjusting your filters or search term</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isSelected = selectedUser?.id === user.id;

                  return (
                    <tr
                      key={user.id}
                      onClick={() => {
                        setSelectedUser(user);
                        setIsInspectorModalOpen(true);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/50'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono font-bold text-slate-700">
                        {user.id}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center space-x-2.5">
                          <div
                            className={`w-7 h-7 rounded-full ${user.avatarBg} text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-xs`}
                          >
                            {user.avatarText}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 leading-tight">{user.name}</p>
                            <p className="text-[11px] text-slate-400 font-mono mt-0.5">{user.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                            user.userType === 'Platform Admin'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : user.userType === 'Client Admin'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : user.userType === 'Tech User'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-purple-50 text-purple-700 border border-purple-200'
                          }`}
                        >
                          {user.userType}
                        </span>
                      </td>

                      <td className="px-4 py-3 font-semibold text-slate-800">
                        {user.roleName}
                      </td>

                      <td className="px-4 py-3 text-slate-700 font-medium">
                        {user.companyName}
                      </td>

                      <td className="px-4 py-3 text-slate-500 font-medium text-[11px]">
                        {user.lastLogin}
                      </td>

                      <td className="px-4 py-3">
                        {user.status === 'Active' && (
                          <span className="inline-flex items-center space-x-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>Active</span>
                          </span>
                        )}
                        {user.status === 'Pending' && (
                          <span className="inline-flex items-center space-x-1 text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            <span>Pending</span>
                          </span>
                        )}
                        {user.status === 'Inactive' && (
                          <span className="inline-flex items-center space-x-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            <span>Inactive</span>
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedUser(user);
                            setIsInspectorModalOpen(true);
                          }}
                          className="inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-xs border border-blue-200 transition-colors shadow-2xs"
                        >
                          View Card
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Summary Footer */}
        <div className="p-3 bg-slate-50/80 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {filteredUsers.length} of {users.length} Client Super Admins</span>
        </div>
      </div>

      {/* 7. ROLES & PERMISSIONS MATRIX TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-blue-600" />
              <span>Roles &amp; Permissions Matrix</span>
            </h3>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleResetRolesMatrix}
              className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs"
            >
              Reset to Default
            </button>
          </div>
        </div>

        {/* Permissions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-3 py-2.5">Role Name &amp; Code</th>
                <th className="px-3 py-2.5">Scope</th>
                <th className="px-3 py-2.5 text-center">View</th>
                <th className="px-3 py-2.5 text-center">Create</th>
                <th className="px-3 py-2.5 text-center">Edit</th>
                <th className="px-3 py-2.5 text-center">Delete</th>
                <th className="px-3 py-2.5 text-center">Approve</th>
                <th className="px-3 py-2.5 text-center">Export</th>
                <th className="px-3 py-2.5 text-right">Users</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rolesMatrix.map((role) => (
                <tr key={role.code} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-3 py-3">
                    <p className="font-bold text-slate-900">{role.name}</p>
                    <span className="text-[10px] text-slate-400 font-mono">{role.code}</span>
                  </td>

                  <td className="px-3 py-3 font-medium text-slate-700">
                    {role.scope}
                  </td>

                  <td className="px-3 py-3 text-center">
                    <button
                      onClick={() => handleToggleRolePermission(role.code, 'canView')}
                      title="Click to toggle"
                      className="p-1 rounded hover:bg-slate-100 transition-colors"
                    >
                      {role.canView ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                    </button>
                  </td>

                  <td className="px-3 py-3 text-center">
                    <button
                      onClick={() => handleToggleRolePermission(role.code, 'canCreate')}
                      title="Click to toggle"
                      className="p-1 rounded hover:bg-slate-100 transition-colors"
                    >
                      {role.canCreate ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                    </button>
                  </td>

                  <td className="px-3 py-3 text-center">
                    <button
                      onClick={() => handleToggleRolePermission(role.code, 'canEdit')}
                      title="Click to toggle"
                      className="p-1 rounded hover:bg-slate-100 transition-colors"
                    >
                      {role.canEdit ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                    </button>
                  </td>

                  <td className="px-3 py-3 text-center">
                    <button
                      onClick={() => handleToggleRolePermission(role.code, 'canDelete')}
                      title="Click to toggle"
                      className="p-1 rounded hover:bg-slate-100 transition-colors"
                    >
                      {role.canDelete ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                    </button>
                  </td>

                  <td className="px-3 py-3 text-center">
                    <button
                      onClick={() => handleToggleRolePermission(role.code, 'canApprove')}
                      title="Click to toggle"
                      className="p-1 rounded hover:bg-slate-100 transition-colors"
                    >
                      {role.canApprove ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                    </button>
                  </td>

                  <td className="px-3 py-3 text-center">
                    <button
                      onClick={() => handleToggleRolePermission(role.code, 'canExport')}
                      title="Click to toggle"
                      className="p-1 rounded hover:bg-slate-100 transition-colors"
                    >
                      {role.canExport ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                    </button>
                  </td>

                  <td className="px-3 py-3 text-right font-bold text-slate-800 font-mono">
                    {role.userCount.toLocaleString()}
                  </td>

                  <td className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleOpenChangeRules(role)}
                      className="px-3 py-1.5 bg-white hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
                    >
                      Change Rules
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CLIENT / USER CARD POPUP MODAL */}
      <Modal
        isOpen={isInspectorModalOpen}
        onClose={() => setIsInspectorModalOpen(false)}
        title={selectedUser ? `${selectedUser.name}` : 'User Card'}
        subtitle={selectedUser ? `${selectedUser.companyName} • ID: ${selectedUser.id}` : ''}
        maxWidth="lg"
      >
        {selectedUser && (
          <div className="space-y-4 text-xs">
            {/* 1. Header Profile Banner */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-start space-x-3.5">
              <div
                className={`w-12 h-12 rounded-xl ${selectedUser.avatarBg} text-white font-extrabold flex items-center justify-center text-base shrink-0 shadow-xs`}
              >
                {selectedUser.avatarText}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-slate-900 text-sm truncate">{selectedUser.name}</h3>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      selectedUser.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : selectedUser.status === 'Pending'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {selectedUser.status}
                  </span>
                </div>

                <p className="text-slate-500 font-mono text-[11px] truncate mt-0.5">{selectedUser.email}</p>

                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
                    {selectedUser.roleName}
                  </span>
                  <span className="text-[10px] font-medium text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {selectedUser.companyName}
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Key Account Details (Simple Grid) */}
            <div className="space-y-1.5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Account Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 bg-slate-50/70 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 text-[11px] block">Staff ID</span>
                  <p className="font-mono font-bold text-slate-800">{selectedUser.employeeId}</p>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Timezone</span>
                  <p className="font-bold text-slate-800">{selectedUser.timezone}</p>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Access Scope</span>
                  <p className="font-bold text-slate-800">{selectedUser.accessScope}</p>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Database</span>
                  <p className="font-mono font-bold text-slate-800">{selectedUser.database}</p>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Direct Staff Reports</span>
                  <p className="font-bold text-slate-800">{selectedUser.reportsCount} Team Leads</p>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Last Login</span>
                  <p className="font-bold text-slate-800">{selectedUser.lastLogin}</p>
                </div>
              </div>
            </div>

            {/* 3. Module Permissions (Clean and Easy to Read) */}
            <div className="space-y-1.5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Module Permissions
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.entries(selectedUser.permissions).map(([moduleName, permLevel]) => (
                  <div
                    key={moduleName}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/80 text-xs"
                  >
                    <span className="text-slate-700 font-medium truncate pr-2">{moduleName}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                        permLevel === 'Full Access'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : permLevel === 'View, Edit, Approve'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : permLevel === 'View Only'
                          ? 'bg-slate-100 text-slate-600 border border-slate-200'
                          : 'bg-rose-50 text-rose-600 border border-rose-200'
                      }`}
                    >
                      {permLevel}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. Security Actions */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Security Actions
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => toast.success(`Invitation email resent to ${selectedUser.email}!`)}
                  className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 text-center transition-colors"
                >
                  Resend Invite
                </button>
                <button
                  type="button"
                  onClick={() => toast.success(`Two-factor security reset for ${selectedUser.name}!`)}
                  className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 text-center transition-colors"
                >
                  Reset MFA
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    handleToggleUserStatus(selectedUser.id);
                  }}
                  className={`flex-1 px-3 py-2 rounded-lg font-bold text-xs shadow-xs text-white transition-colors ${
                    selectedUser.status === 'Inactive'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {selectedUser.status === 'Inactive' ? 'Reactivate User Access' : 'Mark User Inactive'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsInspectorModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* CHANGE ROLE RULES MODAL */}
      <Modal
        isOpen={Boolean(editingRole)}
        onClose={() => setEditingRole(null)}
        title={editingRole ? `Change Rules: ${editingRole.name}` : 'Change Role Rules'}
        subtitle={editingRole ? editingRole.code : ''}
      >
        {editingRole && (
          <form onSubmit={handleSaveRoleRules} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Role Access Scope</label>
              <input
                type="text"
                value={editingRole.scope}
                onChange={(e) => setEditingRole({ ...editingRole, scope: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-2">Allowed Actions</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    { field: 'canView', label: 'View Data' },
                    { field: 'canCreate', label: 'Create New' },
                    { field: 'canEdit', label: 'Edit Details' },
                    { field: 'canDelete', label: 'Delete Records' },
                    { field: 'canApprove', label: 'Approve Requests' },
                    { field: 'canExport', label: 'Export Data' },
                  ] as const
                ).map((item) => {
                  const enabled = editingRole[item.field];
                  return (
                    <button
                      key={item.field}
                      type="button"
                      onClick={() =>
                        setEditingRole({ ...editingRole, [item.field]: !enabled })
                      }
                      className={`p-2.5 rounded-lg border text-left font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                        enabled
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span>{enabled ? '✓' : '—'}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingRole(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-xs cursor-pointer"
              >
                Save Rules
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
