import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Sparkles,
  ArrowRight,
  Clock,
  ShieldCheck,
  Check,
  Building2,
  CalendarCheck,
  ListTodo,
  Star,
  ChevronRight
} from 'lucide-react';
import { FindingRootsLogo } from '../../components/common/FindingRootsLogo';

export const LandingPage: React.FC = () => {
  // Billing cycle state: 'monthly' | 'yearly'
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  // Video player controls
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [videoProgress, setVideoProgress] = useState(0);
  const [currentTimeFormatted, setCurrentTimeFormatted] = useState('00:00');
  const [totalTimeFormatted, setTotalTimeFormatted] = useState('00:00');

  // Format seconds to mm:ss
  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      const duration = videoRef.current.duration || 1;
      setVideoProgress((current / duration) * 100);
      setCurrentTimeFormatted(formatTime(current));
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setTotalTimeFormatted(formatTime(videoRef.current.duration));
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      }
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (videoRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const width = rect.width;
      const newTime = (clickX / width) * videoRef.current.duration;
      videoRef.current.currentTime = newTime;
    }
  };

  const scrollToPricing = () => {
    const el = document.getElementById('subscription-plans');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Pricing plans definition
  const plans = [
    {
      id: 'starter',
      name: 'Starter Plan',
      tagline: 'Best for small teams & growing businesses',
      monthlyPrice: 1999,
      yearlyPrice: 1599,
      popular: false,
      badge: 'Quick Launch',
      features: [
        'Up to 15 Team Members',
        'Daily 1-Click Live Clock-In',
        'Shift Tracking & Status Logs',
        'Basic Employee Leave Requests',
        'Daily Task Board & Statuses',
        'Company People Directory',
        'Email Support (Standard response)',
      ],
      ctaText: 'Choose Starter',
    },
    {
      id: 'growth',
      name: 'Growth / Pro Plan',
      tagline: 'Most popular for expanding companies',
      monthlyPrice: 4999,
      yearlyPrice: 3999,
      popular: true,
      badge: 'Most Popular 🔥',
      features: [
        'Up to 75 Team Members',
        'Autonomous AI Shift & Hours Optimization',
        'Interactive 3D Shift & Performance Review Cards',
        'Complete Leave Management & Holiday Calendars',
        'Automated Approval Workflows',
        'Real-time Daily Tasks with Instant Filters',
        'Full Data Export (Excel / PDF)',
        'Priority 24/7 Fast Support',
      ],
      ctaText: 'Get Started with Pro',
    },
    {
      id: 'enterprise',
      name: 'Enterprise Plan',
      tagline: 'For large organizations needing custom power',
      monthlyPrice: 9999,
      yearlyPrice: 7999,
      popular: false,
      badge: 'Full Power',
      features: [
        'Unlimited Team Members',
        'Dedicated Isolated Cloud Database',
        'Custom Role Permissions & Security Controls',
        'Advanced Company-wide Analytics & Audit Logs',
        'Multi-department & Branch Hierarchy',
        'Custom Integration & Data Migration',
        'Dedicated 1-on-1 Account Manager',
      ],
      ctaText: 'Choose Enterprise',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 antialiased selection:bg-blue-600 selection:text-white">
      {/* ===================================================================== */}
      {/* 1. TOP NAVIGATION MENU BAR                                            */}
      {/* ===================================================================== */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/90 border-b border-slate-200/90 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Product Badge */}
          <div className="flex items-center space-x-3">
            <FindingRootsLogo size="md" showTagline={false} />
            <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-black uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              <span>FR Daily</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-6 text-xs font-bold text-slate-600">
            <a
              href="#overview"
              className="hover:text-blue-600 transition-colors"
            >
              Overview
            </a>
            <a
              href="#ai-features"
              className="hover:text-blue-600 transition-colors flex items-center gap-1 text-slate-700"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>AI Features</span>
            </a>
            <button
              onClick={scrollToPricing}
              className="hover:text-blue-600 transition-colors font-bold cursor-pointer text-blue-600"
            >
              Subscription Plans
            </button>
            <a
              href="#why-frdaily"
              className="hover:text-blue-600 transition-colors"
            >
              Why FR Daily
            </a>
          </nav>

          {/* Top Right Action: Login / Signup Buttons */}
          <div className="flex items-center space-x-3">
            <Link
              to="/auth/login"
              className="px-3.5 py-2 text-xs font-bold text-slate-700 hover:text-blue-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-all cursor-pointer"
            >
              Sign In
            </Link>
            <Link
              to="/auth/login"
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs hover:shadow transition-all cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 2. MAIN 50/50 SPLIT HERO SECTION                                     */}
      {/* ===================================================================== */}
      <main className="flex-1" id="overview">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
          {/* Top Headline Banner */}
          <div className="text-center max-w-3xl mx-auto mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold mb-3 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Smart AI-Powered Daily Workforce Management</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Manage Your Daily Work{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-500">
                Simply &amp; Intelligently
              </span>
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
              FR Daily helps companies organize daily attendance, work shifts, leave requests, and tasks without complex software or confusing spreadsheets.
            </p>
          </div>

          {/* 50/50 Grid Container */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
            {/* --------------------------------------------------------------- */}
            {/* LEFT HALF (50%): HERO SECTION WITH VIDEO OF AI INTRO            */}
            {/* --------------------------------------------------------------- */}
            <div className="space-y-4 lg:sticky lg:top-24">
              {/* Clean Video Player - Exact Match without background template */}
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden shadow-2xl border border-slate-200/80 bg-black group">
                <video
                  ref={videoRef}
                  src="/fr-daily-intro.mp4"
                  className="w-full h-full object-cover"
                  autoPlay
                  loop
                  muted={isMuted}
                  playsInline
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onClick={togglePlay}
                />

                {/* Floating Unmute / Sound Pill */}
                <div className="absolute top-3 right-3 z-20">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMute();
                    }}
                    className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all shadow-md backdrop-blur-md cursor-pointer ${
                      isMuted
                        ? 'bg-black/60 hover:bg-black/80 text-white border border-white/20'
                        : 'bg-blue-600 hover:bg-blue-700 text-white border border-blue-500'
                    }`}
                  >
                    {isMuted ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5 text-amber-400" />
                        <span className="text-[11px]">Click for Sound</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-white" />
                        <span className="text-[11px]">Audio Playing</span>
                        <span className="flex space-x-0.5 items-end h-3">
                          <span className="w-0.5 h-1.5 bg-white rounded-full animate-bounce" />
                          <span className="w-0.5 h-3 bg-white rounded-full animate-bounce [animation-delay:0.15s]" />
                          <span className="w-0.5 h-2 bg-white rounded-full animate-bounce [animation-delay:0.3s]" />
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {/* On-Hover Video Controls Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4 pointer-events-none">
                  {/* Top Bar Time Display */}
                  <div className="flex items-center justify-between text-white pointer-events-auto">
                    <span className="bg-slate-900/80 border border-slate-700/80 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] font-mono font-medium">
                      {currentTimeFormatted} / {totalTimeFormatted}
                    </span>
                  </div>

                  {/* Bottom Controls Bar */}
                  <div className="space-y-2 pointer-events-auto">
                    {/* Scrub Bar */}
                    <div
                      onClick={handleSeek}
                      className="w-full h-1.5 bg-white/20 hover:h-2 rounded-full cursor-pointer overflow-hidden relative transition-all"
                    >
                      <div
                        style={{ width: `${videoProgress}%` }}
                        className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all"
                      />
                    </div>

                    <div className="flex items-center justify-between text-white text-xs">
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={togglePlay}
                          className="p-1.5 hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
                          title={isPlaying ? 'Pause' : 'Play'}
                        >
                          {isPlaying ? (
                            <Pause className="w-4 h-4 fill-white" />
                          ) : (
                            <Play className="w-4 h-4 fill-white" />
                          )}
                        </button>

                        <button
                          onClick={toggleMute}
                          className="p-1.5 hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
                          title={isMuted ? 'Unmute' : 'Mute'}
                        >
                          {isMuted ? (
                            <VolumeX className="w-4 h-4 text-white" />
                          ) : (
                            <Volume2 className="w-4 h-4 text-white" />
                          )}
                        </button>

                        <span className="text-[11px] text-slate-300 font-medium">
                          {isPlaying ? 'Playing AI Overview' : 'Paused'}
                        </span>
                      </div>

                      <button
                        onClick={toggleFullscreen}
                        className="p-1.5 hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
                        title="Fullscreen"
                      >
                        <Maximize2 className="w-4 h-4 text-white" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Center Play Overlay when Paused */}
                {!isPlaying && (
                  <div
                    onClick={togglePlay}
                    className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-xs cursor-pointer z-10"
                  >
                    <div className="w-16 h-16 rounded-full bg-blue-600/90 hover:bg-blue-600 text-white flex items-center justify-center shadow-2xl transition-transform transform hover:scale-110">
                      <Play className="w-7 h-7 fill-white translate-x-0.5" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* --------------------------------------------------------------- */}
            {/* RIGHT HALF (50%): INTRO INFO & SUBSCRIPTION PLANS               */}
            {/* --------------------------------------------------------------- */}
            <div className="space-y-10">
              {/* ============================================================= */}
              {/* PART A: INTRO INFO (ABOUT FR DAILY)                           */}
              {/* ============================================================= */}
              <div className="space-y-4" id="why-frdaily">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Simple Everyday Workplace Solution</span>
                  </div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    What is FR Daily?
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    FR Daily is an easy-to-use workforce management platform designed so that <strong>any person—even with zero technical knowledge—can track employee attendance, manage shifts, approve leaves, and coordinate daily tasks effortlessly.</strong>
                  </p>
                </div>

                {/* 4 Clean Key Feature Highlights */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5">
                      <Clock className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">1-Click Live Attendance</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Staff clock in and out with one tap. Shift hours and active statuses are tracked automatically.
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5">
                      <CalendarCheck className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">Leave Management</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Submit festival, sick, or casual leaves and get them approved or rejected in seconds.
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
                    <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2.5">
                      <ListTodo className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">Daily Task Management</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Assign responsibilities, set priorities, and see progress without back-and-forth messages.
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-colors">
                    <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center mb-2.5">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">Dedicated Company Privacy</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Your company's data is kept completely private and safely locked to your organization.
                    </p>
                  </div>
                </div>
              </div>

              {/* ============================================================= */}
              {/* PART B: SUBSCRIPTION PLANS SECTION                            */}
              {/* ============================================================= */}
              <div className="space-y-5 pt-4 border-t border-slate-200" id="subscription-plans">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 mb-1">
                      Subscription Plans
                    </span>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                      Simple, Transparent Pricing
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Pick the plan that fits your company size. Change or cancel anytime.
                    </p>
                  </div>

                  {/* Monthly / Yearly Toggle */}
                  <div className="bg-slate-200/80 p-1 rounded-xl flex items-center space-x-1 text-xs font-bold self-start sm:self-center shrink-0">
                    <button
                      onClick={() => setBillingCycle('monthly')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        billingCycle === 'monthly'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      onClick={() => setBillingCycle('yearly')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                        billingCycle === 'yearly'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span>Yearly</span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-emerald-100 text-emerald-800">
                        Save 20%
                      </span>
                    </button>
                  </div>
                </div>

                {/* 3 Pricing Cards */}
                <div className="space-y-4">
                  {plans.map((plan) => {
                    const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;

                    return (
                      <div
                        key={plan.id}
                        className={`rounded-2xl transition-all p-5 ${
                          plan.popular
                            ? 'bg-white border-2 border-blue-600 shadow-md relative'
                            : 'bg-white border border-slate-200 shadow-2xs hover:border-slate-300'
                        }`}
                      >
                        {/* Popular Badge */}
                        {plan.popular && (
                          <div className="absolute -top-3 right-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] font-extrabold uppercase tracking-wider px-3 py-0.5 rounded-full shadow-xs">
                            {plan.badge}
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                          <div>
                            <div className="flex items-center space-x-2">
                              <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                              {!plan.popular && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                  {plan.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">{plan.tagline}</p>
                          </div>

                          <div className="text-left sm:text-right">
                            <div className="flex items-baseline space-x-1">
                              <span className="text-2xl font-black text-slate-900 font-mono">
                                ₹{price.toLocaleString()}
                              </span>
                              <span className="text-xs text-slate-500 font-medium">/ month</span>
                            </div>
                            <span className="text-[10px] text-slate-400">
                              {billingCycle === 'yearly' ? 'Billed annually (₹' + (price * 12).toLocaleString() + '/yr)' : 'Billed monthly'}
                            </span>
                          </div>
                        </div>

                        {/* Feature bullets */}
                        <div className="py-3.5 space-y-2">
                          <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                            What is included:
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
                            {plan.features.map((feature, fIndex) => (
                              <div
                                key={fIndex}
                                className="flex items-center space-x-2 text-xs text-slate-600"
                              >
                                <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                <span>{feature}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Plan CTA Button */}
                        <div className="pt-2">
                          <Link
                            to="/auth/login"
                            className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                              plan.popular
                                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                            }`}
                          >
                            <span>{plan.ctaText}</span>
                            <ChevronRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Money Back / Trust Guarantee */}
                <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-center text-xs text-slate-600 flex items-center justify-center space-x-2">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span>
                    <strong>14-Day Free Evaluation</strong> &bull; No credit card required to start &bull; Full access
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ===================================================================== */}
      {/* 3. CLEAN FOOTER (NO PORTAL NAMES)                                     */}
      {/* ===================================================================== */}
      <footer className="bg-white border-t border-slate-200 py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <FindingRootsLogo size="sm" showTagline={false} />
              <span className="text-slate-300">|</span>
              <span className="text-xs font-semibold text-slate-600">
                FR Daily Workforce SaaS
              </span>
            </div>

            <div className="flex items-center space-x-6 text-xs text-slate-500 font-medium">
              <a href="#overview" className="hover:text-blue-600 transition-colors">
                Overview
              </a>
              <button
                onClick={scrollToPricing}
                className="hover:text-blue-600 transition-colors cursor-pointer"
              >
                Subscription Plans
              </button>
              <Link to="/auth/login" className="hover:text-blue-600 transition-colors">
                Sign In
              </Link>
            </div>

            <div className="text-[11px] text-slate-400">
              Finding Roots &copy; 2026 FR Daily. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
export default LandingPage;
