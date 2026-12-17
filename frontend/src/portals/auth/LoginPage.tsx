import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AtSign,
  Lock,
  Eye,
  EyeOff,
  Smartphone,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  User,
  UserPlus
} from 'lucide-react';
import { authApi } from '../../services/api';
import { FindingRootsLogo } from '../../components/common/FindingRootsLogo';
import { toast } from '../../components/common/Toast';
import { clientEmployeeService } from '../../services/clientEmployeeService';
import { captureAndCacheLoginLocation } from '../../utils/geofence';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  // Auth Mode: 'LOGIN' | 'SIGNUP'
  const [authMode, setAuthMode] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');

  // Login Tabs: 'password' | 'otp'
  const [activeTab, setActiveTab] = useState<'password' | 'otp'>('password');
  const [showPassword, setShowPassword] = useState(false);

  // Login Form Fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Sign Up Form Fields
  const [signupFullName, setSignupFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupPhone, setSignupPhone] = useState('');

  // OTP State
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  // Status State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Please enter your email or ID and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Authenticate directly against Backend + MongoDB so we always issue a real JWT
      const res = await authApi.login(identifier.trim(), password);
      const authData = res.data.data;

      // Also ensure local client staff cache does not explicitly block/drift
      const accessCheck = clientEmployeeService.checkEmployeeLoginAccess(authData.user?.email || identifier.trim());
      if (!accessCheck.hasAccess && authData.user?.enabled === false) {
        setError(
          accessCheck.reason ||
            'Access Denied: Your login access has been disabled by your company administrator. Please contact your administrator.'
        );
        setLoading(false);
        return;
      }

      handleLoginSuccess(authData);
    } catch (err: any) {
      const status = err.response?.status;
      if (!err.response || status === 404 || status === 405 || status >= 500) {
        setError(
          `Backend server unavailable (${status ? `HTTP ${status}` : 'Network/Waking up'}). Wait 20-30s if the server is waking up, then try again.`
        );
      } else {
        setError(
          err.response?.data?.message ||
            'Invalid email/password, or your login access has been disabled by your company administrator.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmployeeSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupFullName.trim() || !signupEmail.trim() || !signupPassword) {
      setError('Please enter your full name, work email, and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Verify RBAC pre-authorization and activate directly in Backend + MongoDB
      const res = await authApi.register(
        signupFullName.trim(),
        signupEmail.trim().toLowerCase(),
        signupPassword,
        signupPhone.trim()
      );
      const authData = res.data.data;

      // 2. Sync local staff cache so UI mirrors backend mapping immediately
      try {
        clientEmployeeService.registerEmployeeAfterRbac({
          fullName: signupFullName.trim(),
          email: signupEmail.trim().toLowerCase(),
          password: signupPassword,
          phone: signupPhone.trim(),
        });
      } catch {}

      toast.success(
        `Welcome ${signupFullName.trim()}! Your account is verified and mapped directly to your company workspace.`
      );
      handleLoginSuccess(authData);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Registration failed. Ensure your company administrator has granted your email access in the RBAC module.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!phone.trim()) {
      setError('Please enter your phone number.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await authApi.sendOtp(phone.trim());
      setOtpSent(true);
      setSuccessMsg(`OTP sent to ${phone.trim()}. Enter 123456 to log in.`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send OTP. Please check your phone number.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.verifyOtp(phone.trim(), otp.trim() || '123456');
      const authData = res.data.data;
      handleLoginSuccess(authData);
    } catch (err: any) {
      setError(err.response?.data?.message || 'OTP verification failed. Please check the code.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSuccess = (authData: any) => {
    localStorage.setItem('frdaily_token', authData.accessToken);
    localStorage.setItem('frdaily_user', JSON.stringify(authData.user));
    localStorage.setItem('frdaily_tenant', authData.user.tenantId || 'PLATFORM');

    // Capture live device location silently on portal login so it's ready for attendance logs
    void captureAndCacheLoginLocation();

    const roles: string[] = authData.user.roles || [];

    // The backend validates the credentials and returns the user's role.
    // The application opens the respective portal automatically.
    if (roles.some((r) => r.startsWith('FR_') || r === 'ROLE_FR_SUPER_ADMIN')) {
      navigate('/portal/finding-roots/dashboard');
    } else if (roles.includes('CLIENT_EMPLOYEE') || roles.includes('ROLE_CLIENT_EMPLOYEE')) {
      navigate('/portal/employee/overview');
    } else {
      navigate('/portal/client');
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      {/* LEFT PANEL: Hero section with video loop */}
      <div className="lg:w-1/2 bg-gradient-to-br from-[#003B73] via-[#0055A5] to-[#0077CC] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#0088FF]/30 rounded-full blur-2xl pointer-events-none -ml-20 -mb-20"></div>

        {/* Brand Header */}
        <div className="relative z-10 flex items-center justify-between">
          <FindingRootsLogo size="lg" variant="white" subtitle="WORKFORCE MANAGEMENT" />
          <span className="hidden sm:inline-block text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full bg-white/10 text-white/90 border border-white/20 backdrop-blur-sm">
            Enterprise Cloud v2.4
          </span>
        </div>

        {/* Hero Video Loop */}
        <div className="relative z-10 my-8 flex flex-col items-center">
          <div className="w-full max-w-md h-56 sm:h-64 rounded-2xl overflow-hidden shadow-2xl border border-white/20 bg-slate-950/40 relative">
            <video
              src="/fr-daily-intro.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          </div>

          <div className="mt-4 text-center max-w-md">
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Real-Time Workforce Management
            </h2>
            <p className="text-white/80 text-xs sm:text-sm mt-1 leading-relaxed font-normal">
              Finding Roots Workforce Management System connects employees, managers, and administrators in real time.
            </p>
          </div>
        </div>

        {/* Bottom subtle copyright */}
        <div className="relative z-10 text-xs text-white/60">
          &copy; {new Date().getFullYear()} Finding Roots. All rights reserved.
        </div>
      </div>

      {/* RIGHT PANEL: Authentication Form */}
      <div className="lg:w-1/2 min-h-screen bg-white flex flex-col justify-center items-center px-6 sm:px-12 lg:px-16 py-10">
        <div className="w-full max-w-md">
          {authMode === 'LOGIN' ? (
            <>
              {/* Eyebrow */}
              <p className="text-[11px] font-bold tracking-[0.2em] text-[#0088FF] uppercase mb-1.5">
                WORKSPACE ACCESS
              </p>

              {/* Heading */}
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-1">
                Login to your account
              </h2>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-slate-500 mb-6">
                Enter your authorized work email and password to access your portal.
              </p>

              {/* Error & Success Alerts */}
              {error && (
                <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}

              {successMsg && (
                <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Password Login Form */}
              {activeTab === 'password' ? (
                <form onSubmit={handlePasswordLogin} className="space-y-4" autoComplete="off">
                  {/* Email Address or ID */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Work Email or Employee ID
                    </label>
                    <div className="relative flex items-center rounded-xl bg-slate-50 border border-slate-200 focus-within:bg-white focus-within:border-[#0088FF] focus-within:ring-2 focus-within:ring-[#0088FF]/20 transition-all">
                      <AtSign className="w-4 h-4 text-slate-400 ml-3.5 mr-2 shrink-0" />
                      <input
                        type="text"
                        name="fr_user_id"
                        id="fr_user_id"
                        required
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="Enter your authorized work email"
                        className="w-full py-3 pr-3.5 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-700">Password</label>
                      <button
                        type="button"
                        onClick={() => {
                          toast.info('Please contact your company administrator (Nandha Mancha) to reset your password.');
                        }}
                        className="text-xs font-semibold text-[#0088FF] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative flex items-center rounded-xl bg-slate-50 border border-slate-200 focus-within:bg-white focus-within:border-[#0088FF] focus-within:ring-2 focus-within:ring-[#0088FF]/20 transition-all">
                      <Lock className="w-4 h-4 text-slate-400 ml-3.5 mr-2 shrink-0" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="fr_user_secret"
                        id="fr_user_secret"
                        required
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full py-3 pr-10 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 text-slate-400 hover:text-slate-600 focus:outline-none"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Login Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-6 py-3.5 px-4 bg-[#0088FF] hover:bg-[#0077EE] active:bg-[#0066DD] text-white font-bold text-sm rounded-xl shadow-md shadow-[#0088FF]/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? 'Verifying RBAC permissions...' : 'Sign In'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                /* Phone OTP Form */
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Registered Phone Number
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1 flex items-center rounded-xl bg-slate-50 border border-slate-200 focus-within:bg-white focus-within:border-[#0088FF] focus-within:ring-2 focus-within:ring-[#0088FF]/20 transition-all">
                        <Smartphone className="w-4 h-4 text-slate-400 ml-3.5 mr-2 shrink-0" />
                        <input
                          type="text"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98480 12345"
                          className="w-full py-3 pr-3.5 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={loading}
                        className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                      >
                        Send OTP
                      </button>
                    </div>
                  </div>

                  {otpSent && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Enter 6-Digit OTP
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="123456"
                        className="w-full py-3 text-center text-lg font-mono tracking-widest rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0088FF] focus:ring-2 focus:ring-[#0088FF]/20 outline-none"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || !otpSent}
                    className="w-full mt-6 py-3.5 px-4 bg-[#0088FF] hover:bg-[#0077EE] active:bg-[#0066DD] text-white font-bold text-sm rounded-xl shadow-md shadow-[#0088FF]/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? 'Verifying...' : 'Verify & Sign In'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {/* Toggle between Password and Phone OTP */}
              <div className="mt-6 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(activeTab === 'password' ? 'otp' : 'password');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="text-xs font-semibold text-[#0088FF] hover:underline cursor-pointer"
                >
                  {activeTab === 'password' ? 'Sign in with Phone Number & OTP' : 'Sign in with Email & Password'}
                </button>
              </div>

              {/* Instagram-style Bottom Sign Up Link */}
              <div className="mt-6 pt-5 border-t border-slate-100 text-center">
                <span className="text-xs text-slate-500">Don&apos;t have an account? </span>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('SIGNUP');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="text-xs font-bold text-[#0088FF] hover:underline cursor-pointer"
                >
                  Sign up
                </button>
              </div>
            </>
          ) : (
            /* EMPLOYEE SIGN UP (AUTO-MAPPING VIA RBAC) */
            <>
              {/* Eyebrow */}
              <p className="text-[11px] font-bold tracking-[0.2em] text-[#0088FF] uppercase mb-1.5">
                COMPANY WORKSPACE ACTIVATION
              </p>

              {/* Heading */}
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-1">
                Register as Employee
              </h2>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-slate-500 mb-6">
                Sign up with the work email authorized by your company administrator to automatically map into your company workspace.
              </p>

              {/* Error & Success Alerts */}
              {error && (
                <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}

              {successMsg && (
                <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{successMsg}</span>
                </div>
              )}

              <form onSubmit={handleEmployeeSignup} className="space-y-4" autoComplete="off">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Your Full Name *
                  </label>
                  <div className="relative flex items-center rounded-xl bg-slate-50 border border-slate-200 focus-within:bg-white focus-within:border-[#0088FF] focus-within:ring-2 focus-within:ring-[#0088FF]/20 transition-all">
                    <User className="w-4 h-4 text-slate-400 ml-3.5 mr-2 shrink-0" />
                    <input
                      type="text"
                      required
                      value={signupFullName}
                      onChange={(e) => setSignupFullName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full py-3 pr-3.5 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Work Email */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Company Authorized Work Email *
                  </label>
                  <div className="relative flex items-center rounded-xl bg-slate-50 border border-slate-200 focus-within:bg-white focus-within:border-[#0088FF] focus-within:ring-2 focus-within:ring-[#0088FF]/20 transition-all">
                    <AtSign className="w-4 h-4 text-slate-400 ml-3.5 mr-2 shrink-0" />
                    <input
                      type="email"
                      required
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="e.g. rahul.sharma@nandhalogistics.com"
                      className="w-full py-3 pr-3.5 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none font-mono"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Must match the email pre-authorized by your Client Admin in the RBAC module.
                  </p>
                </div>

                {/* Create Password */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Create Password *
                  </label>
                  <div className="relative flex items-center rounded-xl bg-slate-50 border border-slate-200 focus-within:bg-white focus-within:border-[#0088FF] focus-within:ring-2 focus-within:ring-[#0088FF]/20 transition-all">
                    <Lock className="w-4 h-4 text-slate-400 ml-3.5 mr-2 shrink-0" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Create your login password"
                      className="w-full py-3 pr-10 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 text-slate-400 hover:text-slate-600 focus:outline-none"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Optional Phone */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Phone Number (Optional)
                  </label>
                  <div className="relative flex items-center rounded-xl bg-slate-50 border border-slate-200 focus-within:bg-white focus-within:border-[#0088FF] focus-within:ring-2 focus-within:ring-[#0088FF]/20 transition-all">
                    <Smartphone className="w-4 h-4 text-slate-400 ml-3.5 mr-2 shrink-0" />
                    <input
                      type="text"
                      value={signupPhone}
                      onChange={(e) => setSignupPhone(e.target.value)}
                      placeholder="+91 98480 00000"
                      className="w-full py-3 pr-3.5 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none font-mono"
                    />
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-6 py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{loading ? 'Verifying RBAC Authorization...' : 'Activate & Join Company'}</span>
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-100 text-center">
                <span className="text-xs text-slate-500">Have an account? </span>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('LOGIN');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="text-xs font-bold text-[#0088FF] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
