import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Smartphone,
  Lock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Building2,
  KeyRound,
  Info
} from 'lucide-react';
import { authApi } from '../../services/api';
import { FindingRootsLogo } from '../../components/common/FindingRootsLogo';

interface RolePreset {
  id: string;
  category: 'FINDING_ROOTS' | 'CLIENT_ORG';
  roleName: string;
  email: string;
  phone: string;
  password: string;
  tenantId: string;
  badge: string;
  permissions: string;
}

const ROLE_PRESETS: RolePreset[] = [
  // --- 1. Finding Roots Internal Logins (Platform Owner) ---
  {
    id: 'fr-superadmin',
    category: 'FINDING_ROOTS',
    roleName: 'Super Admin',
    email: 'fr.superadmin@findingroots.com',
    phone: '+919000000001',
    password: 'Admin@12345',
    tenantId: 'PLATFORM',
    badge: 'Full Platform Owner',
    permissions: 'Full powers: use, view, edit, control, change, delete, delegate, maintain, store, backup',
  },
  {
    id: 'fr-tech',
    category: 'FINDING_ROOTS',
    roleName: 'Tech Login',
    email: 'fr.tech@findingroots.com',
    phone: '+919000000002',
    password: 'Tech@12345',
    tenantId: 'PLATFORM',
    badge: 'Platform Engineering',
    permissions: 'Use, view, edit, change, maintain, store, backup',
  },
  {
    id: 'fr-admin',
    category: 'FINDING_ROOTS',
    roleName: 'Admin',
    email: 'fr.admin@findingroots.com',
    phone: '+919000000003',
    password: 'Admin@12345',
    tenantId: 'PLATFORM',
    badge: 'Operations Admin',
    permissions: 'Use, view, edit, maintain',
  },
  {
    id: 'fr-hr',
    category: 'FINDING_ROOTS',
    roleName: 'HR',
    email: 'fr.hr@findingroots.com',
    phone: '+919000000004',
    password: 'Hr@12345',
    tenantId: 'PLATFORM',
    badge: 'Platform HR',
    permissions: 'Use, view, assign / delegate',
  },

  // --- 2. Client Organisation Logins (Tenant: acme) ---
  {
    id: 'client-superadmin',
    category: 'CLIENT_ORG',
    roleName: 'Super Admin',
    email: 'admin@acmecorp.com',
    phone: '+919876543210',
    password: 'Client@12345',
    tenantId: 'acme',
    badge: 'Client Tenant Owner',
    permissions: 'Full client powers (use, view, edit, delete, delegate, maintain, store, backup), with no backend access',
  },
  {
    id: 'client-tech',
    category: 'CLIENT_ORG',
    roleName: 'Tech Login',
    email: 'tech@acmecorp.com',
    phone: '+919876543212',
    password: 'Client@12345',
    tenantId: 'acme',
    badge: 'Tenant IT Lead',
    permissions: 'Use, view, edit, change, maintain, store, backup',
  },
  {
    id: 'client-admin',
    category: 'CLIENT_ORG',
    roleName: 'Admin',
    email: 'clientadmin@acmecorp.com',
    phone: '+919876543217',
    password: 'Client@12345',
    tenantId: 'acme',
    badge: 'Tenant Operations',
    permissions: 'Use, view, edit, maintain',
  },
  {
    id: 'client-hr',
    category: 'CLIENT_ORG',
    roleName: 'HR',
    email: 'hr@acmecorp.com',
    phone: '+919876543213',
    password: 'Client@12345',
    tenantId: 'acme',
    badge: 'People Operations',
    permissions: 'Use, view, assign / delegate',
  },
  {
    id: 'client-rm1',
    category: 'CLIENT_ORG',
    roleName: 'Reporting Manager 1',
    email: 'manager1@acmecorp.com',
    phone: '+919876543214',
    password: 'Client@12345',
    tenantId: 'acme',
    badge: 'Direct Team Lead',
    permissions: 'Use, view, assign / delegate',
  },
  {
    id: 'client-rm2',
    category: 'CLIENT_ORG',
    roleName: 'Reporting Manager 2',
    email: 'manager2@acmecorp.com',
    phone: '+919876543215',
    password: 'Client@12345',
    tenantId: 'acme',
    badge: 'Secondary / Dept Head',
    permissions: 'Use, view, assign / delegate',
  },
  {
    id: 'client-employee',
    category: 'CLIENT_ORG',
    roleName: 'Employee',
    email: 'employee@acmecorp.com',
    phone: '+919876543216',
    password: 'Employee@12345',
    tenantId: 'acme',
    badge: 'Self-Service Staff',
    permissions: 'Use, view own data only',
  },
];

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'password' | 'otp'>('password');

  // Currently selected preset (defaults to Finding Roots Super Admin)
  const [selectedPreset, setSelectedPreset] = useState<RolePreset>(ROLE_PRESETS[0]);

  // Form Fields
  const [identifier, setIdentifier] = useState(ROLE_PRESETS[0].email);
  const [password, setPassword] = useState(ROLE_PRESETS[0].password);
  const [tenantOverride, setTenantOverride] = useState(ROLE_PRESETS[0].tenantId);

  // OTP State
  const [phone, setPhone] = useState(ROLE_PRESETS[0].phone);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [mockReceivedOtp, setMockReceivedOtp] = useState<string | null>(null);

  // Status State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const selectPreset = (preset: RolePreset) => {
    setSelectedPreset(preset);
    setIdentifier(preset.email);
    setPassword(preset.password);
    setPhone(preset.phone);
    setTenantOverride(preset.tenantId === 'PLATFORM' ? '' : preset.tenantId);
    setError(null);
    setSuccessMsg(null);
    setOtpSent(false);
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.login(identifier, password, tenantOverride || undefined);
      const authData = res.data.data;
      handleLoginSuccess(authData);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setLoading(true);
    setError(null);
    try {
      await authApi.sendOtp(phone);
      setOtpSent(true);
      setSuccessMsg(`6-digit OTP dispatched to ${phone}.`);
      setMockReceivedOtp('123456');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to dispatch OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.verifyOtp(phone, otp || '123456');
      const authData = res.data.data;
      handleLoginSuccess(authData);
    } catch (err: any) {
      setError(err.response?.data?.message || 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSuccess = (authData: any) => {
    localStorage.setItem('frdaily_token', authData.accessToken);
    localStorage.setItem('frdaily_user', JSON.stringify(authData.user));
    localStorage.setItem('frdaily_tenant', authData.user.tenantId || 'PLATFORM');

    const roles: string[] = authData.user.roles || [];

    if (roles.some((r) => r.startsWith('FR_'))) {
      navigate('/portal/finding-roots/dashboard');
    } else if (roles.includes('CLIENT_EMPLOYEE') && roles.length === 1) {
      navigate('/portal/employee');
    } else {
      navigate('/portal/client');
    }
  };

  const frPresets = ROLE_PRESETS.filter((p) => p.category === 'FINDING_ROOTS');
  const clientPresets = ROLE_PRESETS.filter((p) => p.category === 'CLIENT_ORG');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-4xl text-center">
        <div className="inline-block mb-2">
          <FindingRootsLogo size="lg" subtitle="Authentication & RBAC Portal" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          FR DAILY Platform Authentication
        </h2>
        <p className="text-xs text-slate-500 mt-1 max-w-xl mx-auto">
          Role-Based Access Control matrix governing 11 distinct personas across Platform &amp; Client Tenant boundaries.
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Role Permission Matrix Selector */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-5">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Finding Roots Portals (4 Roles)
                </h3>
              </div>
              <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold">
                Platform DB
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
              {frPresets.map((preset) => {
                const isSelected = selectedPreset.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectPreset(preset)}
                    className={`p-3 rounded-xl border text-left transition-all relative ${
                      isSelected
                        ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/10 shadow-xs'
                        : 'bg-slate-50/60 border-slate-200/80 hover:bg-slate-100/70 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{preset.roleName}</span>
                      {isSelected && <span className="w-2 h-2 rounded-full bg-emerald-600" />}
                    </div>
                    <p className="text-[10px] text-emerald-800 font-medium mt-0.5">{preset.badge}</p>
                    <p className="text-[10px] text-slate-500 mt-1.5 leading-tight line-clamp-2">
                      {preset.permissions}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Client Organisation Logins (7 Roles)
                </h3>
              </div>
              <span className="text-[10px] font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-bold">
                Tenant: acme
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
              {clientPresets.map((preset) => {
                const isSelected = selectedPreset.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectPreset(preset)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-500/10 shadow-xs'
                        : 'bg-slate-50/60 border-slate-200/80 hover:bg-slate-100/70 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{preset.roleName}</span>
                      {isSelected && <span className="w-2 h-2 rounded-full bg-blue-600" />}
                    </div>
                    <p className="text-[10px] text-blue-800 font-medium mt-0.5">{preset.badge}</p>
                    <p className="text-[10px] text-slate-500 mt-1.5 leading-tight line-clamp-2">
                      {preset.permissions}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Preset Permission Callout */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start space-x-2.5">
            <Info className="w-4 h-4 text-slate-600 mt-0.5 shrink-0" />
            <div className="text-[11px] text-slate-600">
              <strong className="text-slate-900">{selectedPreset.roleName}</strong> ({selectedPreset.badge}):{' '}
              <span className="italic">{selectedPreset.permissions}</span>
            </div>
          </div>
        </div>

        {/* Right Side: Sign-in Box */}
        <div className="lg:col-span-5 bg-white py-8 px-6 shadow-xl rounded-2xl border border-slate-200">
          {/* Selected Role Indicator */}
          <div className="mb-5 p-3 rounded-xl bg-gradient-to-r from-emerald-50 to-blue-50 border border-emerald-100 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Signing In As</p>
              <p className="text-sm font-extrabold text-slate-900">{selectedPreset.roleName}</p>
            </div>
            <span
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                selectedPreset.category === 'FINDING_ROOTS'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-blue-600 text-white'
              }`}
            >
              {selectedPreset.category === 'FINDING_ROOTS' ? 'Platform' : 'Tenant acme'}
            </span>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-slate-200 mb-5">
            <button
              onClick={() => {
                setActiveTab('password');
                setError(null);
              }}
              className={`flex-1 pb-2.5 text-xs font-bold border-b-2 transition-colors flex items-center justify-center gap-2 ${
                activeTab === 'password'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <Lock className="h-3.5 w-3.5" /> Password Login
            </button>
            <button
              onClick={() => {
                setActiveTab('otp');
                setError(null);
              }}
              className={`flex-1 pb-2.5 text-xs font-bold border-b-2 transition-colors flex items-center justify-center gap-2 ${
                activeTab === 'otp'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" /> Phone OTP
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {activeTab === 'password' ? (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Identifier
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono"
                />
              </div>

              {selectedPreset.category === 'CLIENT_ORG' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tenant Organization Slug
                  </label>
                  <input
                    type="text"
                    required
                    value={tenantOverride}
                    onChange={(e) => setTenantOverride(e.target.value)}
                    placeholder="acme"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-slate-50"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full fr-btn-primary text-xs py-2.5 font-bold shadow-sm flex items-center justify-center gap-2 mt-2"
              >
                {loading ? 'Authenticating...' : `Sign in as ${selectedPreset.roleName}`}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91..."
                    className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading}
                    className="fr-btn-secondary text-xs px-3"
                  >
                    Send OTP
                  </button>
                </div>
              </div>

              {otpSent && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Enter 6-Digit OTP
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3 py-2 text-center text-lg font-mono tracking-widest border border-slate-300 rounded-lg"
                  />
                  {mockReceivedOtp && (
                    <p className="text-[11px] text-emerald-600 mt-1">
                      Dev Mock OTP received: <span className="font-bold font-mono">{mockReceivedOtp}</span>
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !otpSent}
                className="w-full fr-btn-primary text-xs py-2.5 font-bold shadow-sm flex items-center justify-center gap-2 mt-2"
              >
                {loading ? 'Verifying...' : 'Verify OTP & Launch Portal'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
              <KeyRound className="w-3.5 h-3.5" />
              Secured with BCrypt + JWT Dual Tokens + 11-Permission RBAC
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
