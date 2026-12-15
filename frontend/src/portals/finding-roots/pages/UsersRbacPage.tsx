import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  CheckCircle2,
  Clock,
  Shield,
  Laptop,
  Building2,
  Lock,
  Search,
  Plus,
  KeyRound,
  Mail,
  Download,
  Check,
  X,
  Sliders,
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
  status: 'Active' | 'Pending' | 'Suspended';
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
  const primaryRole = roles[0] || 'CLIENT_EMPLOYEE';
  const isPlatform = roles.some((r) => r.startsWith('FR_'));
  const isTech = roles.some((r) => r.includes('TECH'));
  const isClientAdmin = roles.some(
    (r) => r === 'CLIENT_SUPER_ADMIN' || r === 'CLIENT_ADMIN' || r === 'CLIENT_HR'
  );

  let userType: UserRecord['userType'] = 'Employee';
  if (isTech) userType = 'Tech User';
  else if (isPlatform) userType = 'Platform Admin';
  else if (isClientAdmin) userType = 'Client Admin';

  const roleLabels: Record<string, string> = {
    FR_SUPER_ADMIN: 'Finding Roots Super Admin',
    FR_TECH_LOGIN: 'Tech Login',
    FR_ADMIN: 'Platform Admin',
    FR_HR: 'Platform HR',
    CLIENT_SUPER_ADMIN: 'Client Super Admin',
    CLIENT_TECH_LOGIN: 'Client Tech Login',
    CLIENT_ADMIN: 'Client Admin',
    CLIENT_HR: 'Client HR',
    CLIENT_RM1: 'Reporting Manager 1',
    CLIENT_RM2: 'Reporting Manager 2',
    CLIENT_EMPLOYEE: 'Employee',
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

  return {
    id: `USR-${u.id ? u.id.substring(0, 6).toUpperCase() : Math.floor(1000 + Math.random() * 9000)}`,
    name,
    email: u.email,
    avatarText: initials || 'US',
    avatarBg: isPlatform ? 'bg-emerald-600' : isTech ? 'bg-purple-600' : 'bg-blue-600',
    userType,
    roleName: roleLabels[primaryRole] || primaryRole,
    companyName: companyDisplay,
    companyId: u.tenantId,
    lastLogin: 'Active recently',
    status: 'Active',
    employeeId: u.employeeId || `EMP-${u.id ? u.id.substring(0, 4).toUpperCase() : '001'}`,
    timezone: 'UTC+5:30 (IST)',
    authMethod: 'Email + Password',
    mfaMethod: 'Standard Auth',
    accessScope: isPlatform ? 'Global Platform Full' : `${companyDisplay} Scope`,
    database: u.tenantId === 'PLATFORM' ? 'fr_platform (Master)' : `fr_tenant_${u.tenantId}`,
    reportsCount: 0,
    permissions: {
      'Welcome & Announcements': 'Full Access',
      'Hire & Sourcing': isPlatform || isClientAdmin ? 'Full Access' : 'View Only',
      'Onboard & Welcome Kit': isPlatform || isClientAdmin ? 'Full Access' : 'View Only',
      'People Management': isPlatform || isClientAdmin ? 'Full Access' : 'View Only',
      'Attendance & Leaves': 'Full Access',
      'Performance & OKRs': isPlatform || isClientAdmin ? 'Full Access' : 'View Only',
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
  { code: 'ROOT-01', name: 'Finding Roots Super Admin', scope: 'All Companies (Full)', canView: true, canCreate: true, canEdit: true, canDelete: true, canApprove: true, canExport: true, userCount: 4 },
  { code: 'PLT-02', name: 'Platform Administrator', scope: 'System Scope', canView: true, canCreate: true, canEdit: true, canDelete: false, canApprove: true, canExport: true, userCount: 8 },
  { code: 'TECH-03', name: 'Tech User', scope: 'Read Only Diagnostic', canView: true, canCreate: false, canEdit: true, canDelete: false, canApprove: false, canExport: false, userCount: 24 },
  { code: 'CLI-01', name: 'Client Super Admin', scope: 'Single Company Full', canView: true, canCreate: true, canEdit: true, canDelete: true, canApprove: true, canExport: true, userCount: 84 },
  { code: 'CLI-02', name: 'Client Admin / HR', scope: 'Single Company Staff', canView: true, canCreate: true, canEdit: true, canDelete: false, canApprove: true, canExport: true, userCount: 84 },
  { code: 'MGR-01', name: 'Project Manager', scope: 'Team Scope', canView: true, canCreate: true, canEdit: true, canDelete: false, canApprove: true, canExport: false, userCount: 312 },
  { code: 'MGR-02', name: 'Reporting Manager', scope: 'Direct Reports', canView: true, canCreate: false, canEdit: true, canDelete: false, canApprove: true, canExport: false, userCount: 410 },
  { code: 'EMP-01', name: 'Employee', scope: 'Own Data Only', canView: true, canCreate: false, canEdit: false, canDelete: false, canApprove: false, canExport: false, userCount: 3284 },
];

export const UsersRbacPage: React.FC = () => {
  const { data: usersResponse, isLoading } = useQuery({
    queryKey: ['platform-users'],
    queryFn: () => platformApi.getPlatformUsers(),
  });

  const [users, setUsers] = useState<UserRecord[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [rolesMatrix, setRolesMatrix] = useState<RoleMatrixRow[]>(INITIAL_ROLE_MATRIX);

  useEffect(() => {
    if (usersResponse?.data?.data) {
      const mapped = usersResponse.data.data.map(mapUserProfileToRecord);
      setUsers(mapped);
      if (mapped.length > 0 && !selectedUser) {
        setSelectedUser(mapped[0]);
      }

      setRolesMatrix((prev) =>
        prev.map((row) => {
          let count = 0;
          if (row.code === 'ROOT-01') {
            count = mapped.filter((u) => u.roleName.includes('Super Admin') && u.userType === 'Platform Admin').length;
          } else if (row.code === 'PLT-02') {
            count = mapped.filter((u) => u.userType === 'Platform Admin' && !u.roleName.includes('Super Admin')).length;
          } else if (row.code === 'TECH-03') {
            count = mapped.filter((u) => u.userType === 'Tech User').length;
          } else if (row.code === 'CLI-01') {
            count = mapped.filter((u) => u.roleName === 'Client Super Admin').length;
          } else if (row.code === 'CLI-02') {
            count = mapped.filter((u) => u.roleName.includes('HR') || u.roleName === 'Client Admin').length;
          } else if (row.code === 'MGR-01') {
            count = mapped.filter((u) => u.roleName.includes('Reporting Manager 1')).length;
          } else if (row.code === 'MGR-02') {
            count = mapped.filter((u) => u.roleName.includes('Reporting Manager 2')).length;
          } else if (row.code === 'EMP-01') {
            count = mapped.filter((u) => u.roleName === 'Employee').length;
          }
          return { ...row, userCount: count };
        })
      );
    }
  }, [usersResponse]);

  // Filters & Sorting State
  const [activeTab, setActiveTab] = useState<'all' | 'platform' | 'tech' | 'clients' | 'matrix'>('all');
  const [roleFilter, setRoleFilter] = useState('ALL');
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
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
  const [isCreateRoleModalOpen, setIsCreateRoleModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isInspectorModalOpen, setIsInspectorModalOpen] = useState(false);

  // New User Form State
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserType, setNewUserType] = useState<'Platform Admin' | 'Tech User' | 'Client Admin' | 'Employee'>('Client Admin');
  const [newUserRole, setNewUserRole] = useState('Client Super Admin');
  const [newUserCompany, setNewUserCompany] = useState('');

  const filteredUsers = users
    .filter((u) => {
      // Tab filter
      if (activeTab === 'platform' && u.userType !== 'Platform Admin') return false;
      if (activeTab === 'tech' && u.userType !== 'Tech User' && !u.roleName.toLowerCase().includes('tech')) return false;
      if (activeTab === 'clients' && u.userType !== 'Client Admin' && !u.roleName.toLowerCase().includes('client')) return false;

      // Role / User Type filter
      if (roleFilter !== 'ALL') {
        const rf = roleFilter.toLowerCase();
        if (rf === 'platform admin') {
          if (u.userType !== 'Platform Admin') return false;
        } else if (rf === 'tech' || rf === 'tech user' || rf === 'tech login') {
          if (u.userType !== 'Tech User' && !u.roleName.toLowerCase().includes('tech')) return false;
        } else if (rf === 'super admin') {
          if (!u.roleName.toLowerCase().includes('super admin')) return false;
        } else if (rf === 'hr') {
          if (!u.roleName.toLowerCase().includes('hr')) return false;
        } else if (rf === 'client admin') {
          if (u.userType !== 'Client Admin' && !u.roleName.toLowerCase().includes('client admin')) return false;
        } else if (rf === 'employee') {
          if (u.userType !== 'Employee' && u.roleName.toLowerCase() !== 'employee') return false;
        } else {
          if (!u.roleName.toLowerCase().includes(rf) && !u.userType.toLowerCase().includes(rf)) return false;
        }
      }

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
          const next = u.status === 'Active' ? 'Suspended' : 'Active';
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

  const handleCreateUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail) return;

    const newId = `USR-0${users.length + 950}`;
    const initials = newUserName.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase() || 'US';

    const created: UserRecord = {
      id: newId,
      name: newUserName,
      email: newUserEmail,
      avatarText: initials,
      avatarBg: 'bg-emerald-600',
      userType: newUserType,
      roleName: newUserRole,
      companyName: newUserCompany,
      companyId: 'CL-084',
      lastLogin: 'Just Now',
      status: 'Active',
      employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
      timezone: 'UTC+5:30 (IST)',
      authMethod: 'Email + Password',
      mfaMethod: 'SMS Phone OTP',
      accessScope: 'Assigned Role Scope',
      database: newUserCompany ? `fr_tenant_${newUserCompany.toLowerCase().replace(/\s+/g, '')}` : 'fr_platform',
      reportsCount: 5,
      permissions: {
        'Welcome & Announcements': 'Full Access',
        'Hire & Sourcing': 'View Only',
        'Onboard & Welcome Kit': 'Full Access',
        'People Management': 'Full Access',
        'Attendance & Leaves': 'Full Access',
        'Performance & OKRs': 'View Only',
      },
      recentActivity: [
        { action: 'Account created by Super Admin', device: 'Platform Dashboard', time: 'Just now' },
      ],
    };

    setUsers([created, ...users]);
    setSelectedUser(created);
    setIsCreateUserModalOpen(false);
    setNewUserName('');
    setNewUserEmail('');
    toast.success(`User "${newUserName}" created successfully with role "${newUserRole}"!`);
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
    setRolesMatrix((prev) =>
      prev.map((r) => {
        if (r.code === roleCode) {
          return { ...r, [field]: !r[field] };
        }
        return r;
      })
    );
  };

  const handleResetRolesMatrix = () => {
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
              User &amp; Access (RBAC)
            </h2>
            <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full border border-blue-200">
              Multi-Company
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

      {/* 2. TOP METRIC CARDS (ROW OF 7 CARDS) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* Total Users */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] uppercase font-bold tracking-wider">Total Users</span>
            <Users className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">{users.length}</span>
            <span className="text-[10px] text-emerald-600 font-bold ml-1">Live</span>
          </div>
        </div>

        {/* Active Users */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Active Users</span>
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

        {/* Pending Invites */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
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

        {/* Platform Admins */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-blue-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Platform Admins</span>
            <Shield className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">
              {users.filter(u => u.userType === 'Platform Admin').length}
            </span>
            <span className="text-[10px] text-slate-400 font-bold ml-1">Admin</span>
          </div>
        </div>

        {/* Tech Users */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-purple-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Tech Users</span>
            <Laptop className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">
              {users.filter(u => u.userType === 'Tech User').length}
            </span>
            <span className="text-[10px] text-slate-400 font-bold ml-1">Tech</span>
          </div>
        </div>

        {/* Client Admins */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Client Admins</span>
            <Building2 className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">
              {users.filter(u => u.userType === 'Client Admin').length}
            </span>
            <span className="text-[10px] text-slate-400 font-bold ml-1">Orgs</span>
          </div>
        </div>

        {/* Suspended */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Suspended</span>
            <Lock className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-rose-700">
              {users.filter(u => u.status === 'Suspended').length}
            </span>
            <span className="text-[10px] text-rose-600 font-bold ml-1">Locked</span>
          </div>
        </div>
      </div>

      {/* 3. ACTION BUTTON BAR */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search users by name, email, ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsCreateUserModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create User</span>
          </button>

          <button
            onClick={() => setIsCreateRoleModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-xs"
          >
            <KeyRound className="w-3.5 h-3.5 text-slate-500" />
            <span>Create Role</span>
          </button>

          <button
            onClick={() => setIsAssignModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-xs"
          >
            <Sliders className="w-3.5 h-3.5 text-slate-500" />
            <span>Assign Permissions</span>
          </button>

          <button
            onClick={() => setIsCreateUserModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-xs"
          >
            <Mail className="w-3.5 h-3.5 text-slate-500" />
            <span>Invite User</span>
          </button>

          <button
            onClick={handleExportUsers}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-xs"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export Users</span>
          </button>
        </div>
      </div>

      {/* 4. DIRECTORY TABS */}
      <div className="flex items-center space-x-1 bg-white p-1 rounded-xl border border-slate-200 w-fit text-xs font-bold">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            activeTab === 'all'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          User Directory ({users.length})
        </button>

        <button
          onClick={() => setActiveTab('platform')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            activeTab === 'platform'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Platform Admins ({users.filter((u) => u.userType === 'Platform Admin').length})
        </button>

        <button
          onClick={() => setActiveTab('tech')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            activeTab === 'tech'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Tech Users ({users.filter((u) => u.userType === 'Tech User').length})
        </button>

        <button
          onClick={() => setActiveTab('clients')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            activeTab === 'clients'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Client Administrators ({users.filter((u) => u.userType === 'Client Admin').length})
        </button>
      </div>

      {/* 5. FILTER & SORT CONTROLS BAR */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Role & Category Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">All Roles &amp; Types</option>
            <option value="Super Admin">Super Admin</option>
            <option value="Platform Admin">Platform Admin</option>
            <option value="Tech User">Tech User</option>
            <option value="HR">Platform HR</option>
            <option value="Client Admin">Client Admin</option>
            <option value="Employee">Employee</option>
          </select>

          {/* Sort By Dropdown */}
          <select
            value={`${sortField}-${sortDirection}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split('-') as ['name' | 'id' | 'role' | 'company' | 'status', 'asc' | 'desc'];
              setSortField(field);
              setSortDirection(dir);
            }}
            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="name-asc">Sort: Name (A to Z)</option>
            <option value="name-desc">Sort: Name (Z to A)</option>
            <option value="id-asc">Sort: User ID (Ascending)</option>
            <option value="id-desc">Sort: User ID (Descending)</option>
            <option value="role-asc">Sort: Role (A to Z)</option>
            <option value="company-asc">Sort: Company (A to Z)</option>
            <option value="status-asc">Sort: Status (Active First)</option>
          </select>

          {/* Company Filter */}
          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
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
            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>

        <div className="flex items-center space-x-2 text-slate-400 text-[11px]">
          <button
            onClick={() => {
              setRoleFilter('ALL');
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
          <span>Showing {filteredUsers.length} of {users.length} users</span>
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
                        {user.status === 'Suspended' && (
                          <span className="inline-flex items-center space-x-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            <span>Suspended</span>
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

        {/* Pagination */}
        <div className="p-3 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Showing {filteredUsers.length} of {users.length} Users</span>
          <div className="flex items-center space-x-1">
            <button className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              &lt;
            </button>
            <button className="px-2 py-0.5 rounded border border-blue-500 bg-blue-50 text-blue-700 font-bold">
              1
            </button>
            <button className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              2
            </button>
            <button className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              3
            </button>
            <span className="px-1 text-slate-400">&hellip;</span>
            <button className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              84
            </button>
            <button className="px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
              &gt;
            </button>
          </div>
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
              onClick={() => setIsCreateRoleModalOpen(true)}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs"
            >
              + Create Role
            </button>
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
                      onClick={() => toast.info(`Editing permissions for ${role.name}`)}
                      className="px-2 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded text-[11px] font-semibold"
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
              <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-slate-50/70 rounded-xl border border-slate-200 text-xs">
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
              <div className="grid grid-cols-2 gap-2">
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
                    selectedUser.status === 'Suspended'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {selectedUser.status === 'Suspended' ? 'Reactivate User Access' : 'Suspend User Access'}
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

      {/* MODAL 1: CREATE USER */}
      <Modal
        isOpen={isCreateUserModalOpen}
        onClose={() => setIsCreateUserModalOpen(false)}
        title="Create New System User"
      >
        <form onSubmit={handleCreateUserSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. John Doe"
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
            <input
              type="email"
              required
              placeholder="john@company.com"
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">User Category *</label>
              <select
                value={newUserType}
                onChange={(e) => setNewUserType(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Client Admin">Client Admin</option>
                <option value="Platform Admin">Platform Admin</option>
                <option value="Tech User">Tech User</option>
                <option value="Employee">Employee</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Assigned Role *</label>
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Client Super Admin">Client Super Admin</option>
                <option value="Client Admin / HR">Client Admin / HR</option>
                <option value="Finding Roots Super Admin">Finding Roots Super Admin</option>
                <option value="SRE Technical Lead">SRE Technical Lead</option>
                <option value="Employee">Employee (Staff)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Associated Company</label>
            <input
              type="text"
              value={newUserCompany}
              onChange={(e) => setNewUserCompany(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsCreateUserModalOpen(false)}
              className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
            >
              Create Account
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: CREATE ROLE */}
      <Modal
        isOpen={isCreateRoleModalOpen}
        onClose={() => setIsCreateRoleModalOpen(false)}
        title="Create Custom System Role"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Role Name *</label>
            <input
              type="text"
              defaultValue="Finance Auditor"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Role Scope</label>
            <select className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <option value="single">Single Company Only</option>
              <option value="global">Platform Wide</option>
            </select>
          </div>
          <div className="space-y-2 pt-1">
            <span className="block font-semibold text-slate-700">Actions Allowed:</span>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex items-center space-x-1.5"><input type="checkbox" defaultChecked /><span>View</span></label>
              <label className="flex items-center space-x-1.5"><input type="checkbox" /><span>Create</span></label>
              <label className="flex items-center space-x-1.5"><input type="checkbox" /><span>Edit</span></label>
              <label className="flex items-center space-x-1.5"><input type="checkbox" /><span>Delete</span></label>
              <label className="flex items-center space-x-1.5"><input type="checkbox" defaultChecked /><span>Approve</span></label>
              <label className="flex items-center space-x-1.5"><input type="checkbox" defaultChecked /><span>Export</span></label>
            </div>
          </div>
          <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
            <button
              onClick={() => setIsCreateRoleModalOpen(false)}
              className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                toast.success('Custom role created and added to security matrix!');
                setIsCreateRoleModalOpen(false);
              }}
              className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg shadow-sm"
            >
              Save Role
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL 3: ASSIGN PERMISSIONS */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title="Assign Permissions to User"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-600">
            Select a user and choose their new role or permissions.
          </p>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select User</label>
            <select className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">New Role</label>
            <select className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <option value="Client Super Admin">Client Super Admin</option>
              <option value="Client Admin / HR">Client Admin / HR</option>
              <option value="Reporting Manager">Reporting Manager</option>
              <option value="Employee">Employee</option>
            </select>
          </div>
          <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
            <button
              onClick={() => setIsAssignModalOpen(false)}
              className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                toast.success('Permissions updated for user!');
                setIsAssignModalOpen(false);
              }}
              className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg shadow-sm"
            >
              Apply Permissions
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
