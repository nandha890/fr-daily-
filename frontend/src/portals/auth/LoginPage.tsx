import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Smartphone, Lock, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { authApi } from '../../services/api';
import { FindingRootsLogo } from '../../components/common/FindingRootsLogo';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'otp' | 'password'>('password');

  // Password State
  const [identifier, setIdentifier] = useState('fr.superadmin@findingroots.com');
  const [password, setPassword] = useState('Admin@12345');
  const [tenantOverride, setTenantOverride] = useState('');

  // OTP State
  const [phone, setPhone] = useState('+919876543210');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [mockReceivedOtp, setMockReceivedOtp] = useState<string | null>(null);

  // Status State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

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
      setSuccessMsg('6-digit OTP dispatched to phone.');
      setMockReceivedOtp('123456'); // Standard mock code or retrieve via API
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
      navigate('/portal/finding-roots/clients');
    } else if (roles.includes('CLIENT_EMPLOYEE') && roles.length === 1) {
      navigate('/portal/employee');
    } else {
      navigate('/portal/client');
    }
  };

  const fillQuickCredential = (email: string, pass: string, tenant: string) => {
    setIdentifier(email);
    setPassword(pass);
    setTenantOverride(tenant);
    setActiveTab('password');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-block mb-3">
          <FindingRootsLogo size="lg" subtitle="Unified SaaS" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">Sign in to your account</h2>
        <p className="text-xs text-slate-500 mt-1">
          Select authentication method according to your role
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl rounded-2xl border border-slate-200 sm:px-10">
          {/* Tabs */}
          <div className="flex border-b border-slate-200 mb-6">
            <button
              onClick={() => {
                setActiveTab('password');
                setError(null);
              }}
              className={`flex-1 pb-3 text-xs font-bold border-b-2 transition-colors flex items-center justify-center gap-2 ${
                activeTab === 'password'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <Lock className="h-4 w-4" /> Password Login
            </button>
            <button
              onClick={() => {
                setActiveTab('otp');
                setError(null);
              }}
              className={`flex-1 pb-3 text-xs font-bold border-b-2 transition-colors flex items-center justify-center gap-2 ${
                activeTab === 'otp'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <Smartphone className="h-4 w-4" /> Phone OTP
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {activeTab === 'password' ? (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email or Phone
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tenant Organization (Optional for Platform)
                </label>
                <input
                  type="text"
                  value={tenantOverride}
                  onChange={(e) => setTenantOverride(e.target.value)}
                  placeholder="e.g. acme or leave blank for platform"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full fr-btn-primary text-xs py-2.5 font-bold shadow-sm flex items-center justify-center gap-2"
              >
                {loading ? 'Authenticating...' : 'Sign In'} <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+919876543210"
                    className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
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
                className="w-full fr-btn-primary text-xs py-2.5 font-bold shadow-sm flex items-center justify-center gap-2"
              >
                {loading ? 'Verifying...' : 'Verify OTP & Enter'} <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {/* Quick Demo Logins Helper */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2 text-center">
              One-Click Demo Accounts
            </p>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <button
                type="button"
                onClick={() =>
                  fillQuickCredential('fr.superadmin@findingroots.com', 'Admin@12345', 'PLATFORM')
                }
                className="p-2 rounded bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-left border border-slate-200 transition-colors"
              >
                <span className="font-bold block">FR Super Admin</span>
                <span className="text-[10px] text-slate-400">Platform Portal</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  fillQuickCredential('fr.tech@findingroots.com', 'Tech@12345', 'PLATFORM')
                }
                className="p-2 rounded bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-left border border-slate-200 transition-colors"
              >
                <span className="font-bold block">FR Tech Login</span>
                <span className="text-[10px] text-slate-400">Platform Tools</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  fillQuickCredential('admin@acmecorp.com', 'Client@12345', 'acme')
                }
                className="p-2 rounded bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-left border border-slate-200 transition-colors"
              >
                <span className="font-bold block">Acme Admin</span>
                <span className="text-[10px] text-slate-400">Client Portal</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  fillQuickCredential('employee@acmecorp.com', 'Employee@12345', 'acme')
                }
                className="p-2 rounded bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-left border border-slate-200 transition-colors"
              >
                <span className="font-bold block">Alex Rivera</span>
                <span className="text-[10px] text-slate-400">Employee Portal</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
