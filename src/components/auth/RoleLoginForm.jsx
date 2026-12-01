import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  AlertCircle,
  Compass,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import { getRoleConfig } from './roleConfig';

export function RoleLoginForm({ roleId, onBack, onLogin }) {
  const role = getRoleConfig(roleId);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotInfo, setShowForgotInfo] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!role) return null;

  const Icon = role.icon;

  const validate = () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) return 'Please enter your email address.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }
    if (!password) return 'Please enter your password.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setSubmitting(true);
    const res = await onLogin(email.trim(), password, role.id);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Authentication failed. Please check your credentials.');
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-[#F5F7FA]">
      {/* LEFT SECTION: Role-Specific Logistics Photograph & Branding */}
      <div className="relative min-h-[300px] lg:min-h-screen bg-[#182B49] flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url('${role.loginImage}')` }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0A1628]/95 via-[#182B49]/75 to-[#0F1E36]/85"
          aria-hidden="true"
        />

        {/* Top Brand */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white shadow-sm">
            <div className="w-7 h-7 rounded-full bg-[#12B8A6] flex items-center justify-center text-white">
              <Compass className="w-4 h-4" />
            </div>
            <span className="text-sm font-black tracking-[0.2em] uppercase">LOGITRACK</span>
          </div>

          <span className="text-xs font-extrabold tracking-wider uppercase px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white shadow-sm">
            {role.portalLabel}
          </span>
        </div>

        {/* Bottom Welcome Copy */}
        <div className="relative z-10 max-w-lg mt-12 lg:mt-0">
          <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-tight drop-shadow-md">
            {role.heroHeading}
          </h2>
          <p className="text-lg sm:text-xl font-semibold text-white/95 mt-4 leading-relaxed drop-shadow-xs">
            {role.heroDescription}
          </p>

          <div className="mt-8 pt-6 border-t border-white/25 flex flex-wrap gap-6 text-[15px] font-bold text-white">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#12B8A6]" />
              Role-Verified Access
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#12B8A6]" />
              Live Operational Sync
            </span>
          </div>
        </div>
      </div>

      {/* RIGHT SECTION: Clean Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:p-16 bg-[#F5F7FA]">
        <div className="w-full max-w-md bg-white border border-[#DCE4F0] rounded-3xl p-8 sm:p-10 shadow-xl">
          <div className="flex items-start gap-4 pb-6 border-b border-[#DCE4F0]">
            <div
              className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 ${role.iconBg}`}
            >
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-[#182B49] tracking-tight">
                {role.title}
              </h1>
              <p className="text-[15px] text-[#63738A] mt-1.5 leading-relaxed">
                {role.loginSubtitle}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            {error && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-[#FEE2E2] border border-[#FDA4AF] text-sm font-medium text-[#BE123C] flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-[15px] font-semibold text-[#182B49] mb-2"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="name@company.com"
                className="w-full min-h-[52px] px-4 text-[16px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] placeholder-[#63738A]/60 focus:outline-none focus:bg-white focus:border-[#2457E6] focus:ring-3 focus:ring-[#2457E6]/15 transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="login-password"
                  className="block text-[15px] font-semibold text-[#182B49]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotInfo((prev) => !prev)}
                  className="text-xs font-semibold text-[#2457E6] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  className="w-full min-h-[52px] pl-4 pr-12 text-[16px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] placeholder-[#63738A]/60 focus:outline-none focus:bg-white focus:border-[#2457E6] focus:ring-3 focus:ring-[#2457E6]/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg text-[#63738A] hover:text-[#182B49] hover:bg-[#E9F0FF] transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {showForgotInfo && (
              <div className="p-3.5 rounded-xl bg-[#E9F0FF] border border-[#2457E6]/25 text-xs text-[#182B49] flex items-start gap-2.5">
                <HelpCircle className="w-4 h-4 text-[#2457E6] shrink-0 mt-0.5" />
                <span>
                  Please contact your LOGITRACK Hub Administrator to reset or reissue your portal credentials.
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[52px] px-6 mt-2 rounded-xl bg-[#2457E6] text-white text-[16px] font-bold hover:bg-[#1D48C4] active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer flex items-center justify-center gap-2.5 shadow-lg shadow-[#2457E6]/25"
            >
              <Lock className="w-5 h-5" />
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-[#DCE4F0] text-center">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-[15px] font-semibold text-[#63738A] hover:text-[#2457E6] transition-colors cursor-pointer py-1.5 px-3 rounded-lg hover:bg-[#E9F0FF]"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Role Selection
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
