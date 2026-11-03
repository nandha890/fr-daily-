import React, { useState } from 'react';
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
  Radio,
  Sliders,
  AlertCircle
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';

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

const INITIAL_USERS: UserRecord[] = [
  {
    id: 'USR-0912',
    name: 'Marcus Vance',
    email: 'm.vance@findingroots.io',
    avatarText: 'MV',
    avatarBg: 'bg-emerald-600',
    userType: 'Platform Admin',
    roleName: 'Finding Roots Super Admin',
    companyName: 'System Global',
    companyId: 'PLATFORM',
    lastLogin: '2 mins ago',
    status: 'Active',
    employeeId: 'FR-001',
    timezone: 'UTC+5:30 (IST)',
    authMethod: 'Email + Password',
    mfaMethod: 'Authenticator App',
    accessScope: 'Platform-Wide Full Control',
    database: 'fr_platform (Master)',
    reportsCount: 18,
    permissions: {
      'Welcome & Announcements': 'Full Access',
      'Hire & Sourcing': 'Full Access',
      'Onboard & Welcome Kit': 'Full Access',
      'People Management': 'Full Access',
      'Attendance & Leaves': 'Full Access',
      'Performance & OKRs': 'Full Access',
    },
    recentActivity: [
      { action: 'Role updated for Dr. Evelyn Chen', device: 'Chrome on Windows 11 (HQ IP)', time: '14 mins ago' },
      { action: 'Database backup triggered', device: 'Chrome on Windows 11', time: '1 hour ago' },
    ],
  },
  {
    id: 'USR-0841',
    name: 'Dr. Evelyn Chen',
    email: 'e.chen@nexusomni.com',
    avatarText: 'EC',
    avatarBg: 'bg-blue-600',
    userType: 'Client Admin',
    roleName: 'Client Super Admin',
    companyName: 'Nexus Omni Logistics',
    companyId: 'CL-084',
    lastLogin: '14 mins ago',
    status: 'Active',
    employeeId: 'EMP-10492',
    timezone: 'UTC-5 (EST)',
    authMethod: 'Google SSO / SAML',
    mfaMethod: 'Hardware Security Key',
    accessScope: 'Single-Company Full Admin',
    database: 'Dedicated Mongo-01',
    reportsCount: 42,
    permissions: {
      'Welcome & Announcements': 'Full Access',
      'Hire & Sourcing': 'View, Edit, Approve',
      'Onboard & Welcome Kit': 'Full Access',
      'People Management': 'Full Access',
      'Attendance & Leaves': 'Full Access',
      'Performance & OKRs': 'View, Edit, Approve',
    },
    recentActivity: [
      { action: 'Signed into Client Workspace', device: 'Chrome on macOS (Frankfurt Server)', time: '2 mins ago' },
      { action: 'Approved 3 Staff Documents', device: 'FR Mobile App iOS', time: 'Yesterday 21:40' },
      { action: 'Role permissions refreshed', device: 'Platform Auto-Sync', time: 'Oct 14, 2026' },
    ],
  },
  {
    id: 'USR-0520',
    name: 'Alistair Wright',
    email: 'a.wright@findingroots.io',
    avatarText: 'AW',
    avatarBg: 'bg-indigo-600',
    userType: 'Tech User',
    roleName: 'SRE Technical Lead',
    companyName: 'Biologix Therapeutics',
    companyId: 'CL-083',
    lastLogin: 'Yesterday 18:22',
    status: 'Active',
    employeeId: 'FR-048',
    timezone: 'UTC+1 (BST)',
    authMethod: 'Password + SSH Cert',
    mfaMethod: 'Hardware Token',
    accessScope: 'Technical Support Only',
    database: 'Dedicated Mongo-04',
    reportsCount: 12,
    permissions: {
      'Welcome & Announcements': 'View Only',
      'Hire & Sourcing': 'Locked',
      'Onboard & Welcome Kit': 'View Only',
      'People Management': 'View Only',
      'Attendance & Leaves': 'View Only',
      'Performance & OKRs': 'Locked',
    },
    recentActivity: [
      { action: 'Storage Health Diagnostic run', device: 'Terminal on Linux', time: 'Yesterday 18:22' },
      { action: 'System telemetry check', device: 'Chrome on Windows', time: '2 days ago' },
    ],
  },
  {
    id: 'USR-0318',
    name: 'S. Jenkins',
    email: 's.jenkins@heliosfin.com',
    avatarText: 'SJ',
    avatarBg: 'bg-amber-600',
    userType: 'Client Admin',
    roleName: 'Client Admin / HR',
    companyName: 'Helios FinTech Corp',
    companyId: 'CL-074',
    lastLogin: 'Oct 19, 2026',
    status: 'Pending',
    employeeId: 'EMP-0210',
    timezone: 'UTC-8 (PST)',
    authMethod: 'Email Invitation Link',
    mfaMethod: 'SMS Phone OTP',
    accessScope: 'HR & People Operations',
    database: 'Shared Client-B (Muted)',
    reportsCount: 8,
    permissions: {
      'Welcome & Announcements': 'Full Access',
      'Hire & Sourcing': 'View, Edit, Approve',
      'Onboard & Welcome Kit': 'Full Access',
      'People Management': 'Full Access',
      'Attendance & Leaves': 'Full Access',
      'Performance & OKRs': 'View Only',
    },
    recentActivity: [
      { action: 'Account created by Super Admin', device: 'Platform Dashboard', time: 'Oct 19, 2026' },
      { action: 'Invitation email dispatched', device: 'System Mailer', time: 'Oct 19, 2026' },
    ],
  },
  {
    id: 'USR-0104',
    name: 'Elena Rostova',
    email: 'e.rostova@quantumretail.com',
    avatarText: 'ER',
    avatarBg: 'bg-rose-600',
    userType: 'Employee',
    roleName: 'Tech Support Staff',
    companyName: 'Quantum Retail Ltd',
    companyId: 'CL-079',
    lastLogin: 'Suspended',
    status: 'Suspended',
    employeeId: 'EMP-8940',
    timezone: 'UTC+3 (MSK)',
    authMethod: 'Password',
    mfaMethod: 'None (Locked)',
    accessScope: 'Self-Data Only',
    database: 'Provisioning Farm-B',
    reportsCount: 0,
    permissions: {
      'Welcome & Announcements': 'View Only',
      'Hire & Sourcing': 'Locked',
      'Onboard & Welcome Kit': 'Locked',
      'People Management': 'View Only',
      'Attendance & Leaves': 'View Only',
      'Performance & OKRs': 'View Only',
    },
    recentActivity: [
      { action: 'Account locked after 5 failed tries', device: 'Web Login from IP 192.168.4.12', time: '3 hours ago' },
    ],
  },
];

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
  const [users, setUsers] = useState<UserRecord[]>(INITIAL_USERS);
  const [selectedUser, setSelectedUser] = useState<UserRecord>(INITIAL_USERS[1]); // Dr. Evelyn Chen by default
  const [rolesMatrix, setRolesMatrix] = useState<RoleMatrixRow[]>(INITIAL_ROLE_MATRIX);

  // Filters
  const [activeTab, setActiveTab] = useState<'all' | 'platform' | 'tech' | 'clients' | 'matrix'>('all');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [clientFilter, setClientFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
  const [isCreateRoleModalOpen, setIsCreateRoleModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  // New User Form State
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserType, setNewUserType] = useState<'Platform Admin' | 'Tech User' | 'Client Admin' | 'Employee'>('Client Admin');
  const [newUserRole, setNewUserRole] = useState('Client Super Admin');
  const [newUserCompany, setNewUserCompany] = useState('Nexus Omni Logistics');

  const filteredUsers = users.filter((u) => {
    // Tab filter
    if (activeTab === 'platform' && u.userType !== 'Platform Admin') return false;
    if (activeTab === 'tech' && u.userType !== 'Tech User') return false;
    if (activeTab === 'clients' && u.userType !== 'Client Admin') return false;

    // Dropdown filters
    const matchType = typeFilter === 'ALL' || u.userType === typeFilter;
    const matchRole = roleFilter === 'ALL' || u.roleName.toLowerCase().includes(roleFilter.toLowerCase());
    const matchClient = clientFilter === 'ALL' || u.companyName.toLowerCase().includes(clientFilter.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || u.status === statusFilter;

    // Search
    const matchSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.companyName.toLowerCase().includes(searchTerm.toLowerCase());

    return matchType && matchRole && matchClient && matchStatus && matchSearch;
  });

  const handleToggleUserStatus = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const next = u.status === 'Active' ? 'Suspended' : 'Active';
          const updated = { ...u, status: next as any };
          if (selectedUser.id === userId) {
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
      database: 'fr_tenant_acme',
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
    alert(`User "${newUserName}" created successfully with role "${newUserRole}"!`);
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
    alert('Role permissions reset to system default!');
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
              User &amp; Access (RBAC) Management
            </h2>
            <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full border border-blue-200">
              Multi-Company Security
            </span>
          </div>

          <p className="text-xs text-slate-500 mt-1">
            Manage all system users, technical team, company admins, employee roles, and permissions across all companies.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Security Rules Working: Live</span>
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
            <span className="text-xl font-extrabold text-slate-900">4,210</span>
            <span className="text-[10px] text-emerald-600 font-bold ml-1">+142 this mo</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Platform &amp; Clients</p>
        </div>

        {/* Active Users */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Active Users</span>
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">3,980</span>
            <span className="text-[10px] text-emerald-600 font-bold ml-1">94.5% rate</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">84 client companies</p>
        </div>

        {/* Pending Invites */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Pending Invites</span>
            <Clock className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">48</span>
            <span className="text-[10px] text-amber-600 font-bold ml-1">Waiting</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Setup link sent</p>
        </div>

        {/* Platform Admins */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-blue-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Platform Admins</span>
            <Shield className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">12</span>
            <span className="text-[10px] text-slate-400 font-bold ml-1">Finding Roots</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Super Admin &amp; Staff</p>
        </div>

        {/* Tech Users */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-purple-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Tech Users</span>
            <Laptop className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">24</span>
            <span className="text-[10px] text-slate-400 font-bold ml-1">Engineers</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Diagnostic tools</p>
        </div>

        {/* Client Admins */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Client Admins</span>
            <Building2 className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-slate-900">168</span>
            <span className="text-[10px] text-slate-400 font-bold ml-1">84 Orgs</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Company Super Admins</p>
        </div>

        {/* Suspended */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-[10px] uppercase font-bold tracking-wider">Suspended</span>
            <Lock className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-extrabold text-rose-700">8</span>
            <span className="text-[10px] text-rose-600 font-bold ml-1">Locked</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Wrong password hold</p>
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
            onClick={() => {
              const email = prompt('Enter email address to send invitation link:');
              if (email) alert(`Invitation link dispatched to ${email}!`);
            }}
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
          Platform Admins (12)
        </button>

        <button
          onClick={() => setActiveTab('tech')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            activeTab === 'tech'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Tech Users (24)
        </button>

        <button
          onClick={() => setActiveTab('clients')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            activeTab === 'clients'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Client Administrators (168)
        </button>
      </div>

      {/* 5. FILTER CONTROLS BAR */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="ALL">TYPE: All Types</option>
            <option value="Platform Admin">Platform Admin</option>
            <option value="Tech User">Tech User</option>
            <option value="Client Admin">Client Admin</option>
            <option value="Employee">Employee</option>
          </select>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="ALL">ROLE: All Roles (8)</option>
            <option value="Super Admin">Super Admin</option>
            <option value="Technical">Tech User</option>
            <option value="Admin">Admin</option>
            <option value="HR">HR</option>
            <option value="Staff">Employee</option>
          </select>

          {/* Client Filter */}
          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="ALL">COMPANY: All Companies</option>
            <option value="Global">Finding Roots Global</option>
            <option value="Nexus">Nexus Omni Logistics</option>
            <option value="Biologix">Biologix Therapeutics</option>
            <option value="Quantum">Quantum Retail Ltd</option>
            <option value="Helios">Helios FinTech</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="ALL">STATUS: All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>

        <div className="flex items-center space-x-2 text-slate-400 text-[11px]">
          <button
            onClick={() => {
              setTypeFilter('ALL');
              setRoleFilter('ALL');
              setClientFilter('ALL');
              setStatusFilter('ALL');
              setSearchTerm('');
            }}
            className="text-blue-600 font-semibold hover:underline"
          >
            Reset Filters
          </button>
          <span>&bull;</span>
          <span>Showing {filteredUsers.length} of 4,210 users</span>
        </div>
      </div>

      {/* 6. TWO-COLUMN VIEW: LEFT TABLE & RIGHT USER INSPECTOR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: TABLE */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-3 py-3">User ID</th>
                  <th className="px-3 py-3">User &amp; Profile</th>
                  <th className="px-3 py-3">User Type</th>
                  <th className="px-3 py-3">Assigned Role</th>
                  <th className="px-3 py-3">Company</th>
                  <th className="px-3 py-3">Last Login</th>
                  <th className="px-3 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => {
                  const isSelected = selectedUser.id === user.id;

                  return (
                    <tr
                      key={user.id}
                      onClick={() => setSelectedUser(user)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/70 font-medium'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="px-3 py-3 font-mono font-bold text-slate-700">
                        {user.id}
                      </td>

                      <td className="px-3 py-3">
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

                      <td className="px-3 py-3">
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

                      <td className="px-3 py-3 font-semibold text-slate-800">
                        {user.roleName}
                      </td>

                      <td className="px-3 py-3 text-slate-700">
                        {user.companyName}
                      </td>

                      <td className="px-3 py-3 text-slate-500 font-medium text-[11px]">
                        {user.lastLogin}
                      </td>

                      <td className="px-3 py-3">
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-3 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>Showing 1-5 of 4,210 Users | Rows per page: 10</span>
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

        {/* RIGHT COLUMN: USER INSPECTOR CARD */}
        {selectedUser && (
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4">
            {/* Inspector Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-xs font-extrabold text-slate-900 font-mono tracking-tight">
                    {selectedUser.id} Inspector
                  </h3>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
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
                <p className="text-[10px] text-slate-400 mt-0.5">{selectedUser.companyName}</p>
              </div>
            </div>

            {/* User Profile Info Card */}
            <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80 flex items-start space-x-3">
              <div
                className={`w-10 h-10 rounded-xl ${selectedUser.avatarBg} text-white font-extrabold flex items-center justify-center text-sm shrink-0 shadow-xs`}
              >
                {selectedUser.avatarText}
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-slate-900 text-xs truncate">{selectedUser.name}</p>
                <p className="text-[11px] text-slate-500 font-mono truncate">{selectedUser.email}</p>
                <span className="inline-block mt-1 text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
                  {selectedUser.roleName}
                </span>

                <div className="mt-2 pt-2 border-t border-slate-200/60 grid grid-cols-2 gap-2 text-[10px]">
                  <div>
                    <span className="text-slate-400">Staff ID:</span>
                    <p className="font-mono font-bold text-slate-700">{selectedUser.employeeId}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Timezone:</span>
                    <p className="font-bold text-slate-700">{selectedUser.timezone}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION: ACCESS LEVEL & RULES */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Access Level &amp; Rules
              </span>
              <div className="p-2.5 bg-slate-50/60 rounded-lg border border-slate-200 text-[11px] space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Access Scope:</span>
                  <span className="font-bold text-slate-800">{selectedUser.accessScope}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Database:</span>
                  <span className="font-mono text-slate-700 font-bold">{selectedUser.database}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Direct Staff Reports:</span>
                  <span className="font-bold text-slate-800">{selectedUser.reportsCount} Team Leads</span>
                </div>
              </div>
            </div>

            {/* SECTION: MODULE ACCESS */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Module Permissions
              </span>
              <div className="space-y-1 text-[11px]">
                {Object.entries(selectedUser.permissions).map(([moduleName, permLevel]) => (
                  <div key={moduleName} className="flex items-center justify-between p-1.5 rounded bg-slate-50 border border-slate-200/60">
                    <span className="text-slate-700 font-medium">{moduleName}</span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        permLevel === 'Full Access'
                          ? 'bg-emerald-50 text-emerald-700'
                          : permLevel === 'View, Edit, Approve'
                          ? 'bg-blue-50 text-blue-700'
                          : permLevel === 'View Only'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-rose-50 text-rose-600'
                      }`}
                    >
                      {permLevel}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION: SECURITY ACTIONS */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Security Actions
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  onClick={() => alert(`Invitation email resent to ${selectedUser.email}!`)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 text-center"
                >
                  Resend Invite
                </button>
                <button
                  onClick={() => alert(`Two-factor security reset for ${selectedUser.name}!`)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 text-center"
                >
                  Reset MFA
                </button>
              </div>

              <button
                onClick={() => alert(`All active sessions terminated for ${selectedUser.name}!`)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-xs"
              >
                Log Out All Sessions (2)
              </button>

              <button
                onClick={() => handleToggleUserStatus(selectedUser.id)}
                className={`w-full px-2.5 py-1.5 rounded-lg font-bold text-xs shadow-xs text-white ${
                  selectedUser.status === 'Suspended'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {selectedUser.status === 'Suspended' ? 'Reactivate User Access' : 'Suspend User Access'}
              </button>
            </div>

            {/* SECTION: RECENT ACTIVITY */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Recent Activity
              </span>
              <div className="space-y-2 text-[10px] text-slate-500">
                {selectedUser.recentActivity.map((act, index) => (
                  <div key={index} className="p-1.5 rounded bg-slate-50 border border-slate-200/60">
                    <p className="font-semibold text-slate-800">{act.action}</p>
                    <p className="text-slate-400 mt-0.5">{act.device} &bull; {act.time}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 7. ROLES & PERMISSIONS MATRIX TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-blue-600" />
              <span>Roles &amp; Permissions Matrix</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Standard access levels and actions for every role in the system.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsCreateRoleModalOpen(true)}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs"
            >
              + Create Custom Role
            </button>
            <button
              onClick={handleResetRolesMatrix}
              className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs"
            >
              Reset to Default
            </button>
          </div>
        </div>

        {/* Notice Banner */}
        <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-xs text-blue-900 flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
          <p>
            <strong>Rule:</strong> Technical users cannot view client money or company data. Company Admins can only see their own company and cannot touch platform data.
          </p>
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
                      onClick={() => alert(`Editing permissions for ${role.name}`)}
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

      {/* 8. LIVE SECURITY LOG (BOTTOM PANEL) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
            <span>Live Security Log</span>
          </h4>
          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            Realtime
          </span>
        </div>

        <div className="mt-3 space-y-2.5 text-xs">
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="font-semibold text-slate-800">
                USR-0912 (Marcus Vance) gave Client Super Admin role to USR-0841 (Dr. Evelyn Chen)
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">14 mins ago &bull; Security Check Passed</span>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="font-semibold text-slate-800">
                Two-factor reset requested for USR-0318 (S. Jenkins, Helios FinTech)
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">1 hour ago</span>
          </div>

          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200/80 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span className="font-semibold text-rose-900">
                Account Lockout: USR-0104 locked after 5 failed login attempts from IP 192.168.4.12
              </span>
            </div>
            <span className="text-[11px] text-rose-700 font-mono">3 hours ago &bull; Account Locked</span>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="font-semibold text-slate-800">
                Database isolation verified for all 84 client companies
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">5 hours ago &bull; Safe</span>
          </div>
        </div>
      </div>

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
                alert('Custom role created and added to security matrix!');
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
                alert('Permissions updated for user!');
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
