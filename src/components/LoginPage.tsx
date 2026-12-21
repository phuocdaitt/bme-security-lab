import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  GraduationCap,
  HardDrive,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { IS_CLOUD_MODE, login, registerAccount } from '../services/labApi';
import type { LabSettings, UserProfile } from '../types/lab';
import { evaluatePasswordStrength } from '../utils/crypto';

interface LoginPageProps {
  settings: LabSettings;
  onLoginSuccess: (token: string, user: UserProfile) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [roleTab, setRoleTab] = useState<'student' | 'instructor'>('student');

  // Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');

  // Register extra fields
  const [regClassName, setRegClassName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const regStrength = evaluatePasswordStrength(password);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login(email, password, fullName, studentId);
      if (!res.ok || !res.token || !res.user) {
        setError(res.error || 'Đăng nhập thất bại.');
      } else {
        onLoginSuccess(res.token, res.user);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!regStrength.validForLoginChange) {
      setError('Mật khẩu cần tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Xác nhận mật khẩu không khớp.');
      return;
    }

    setLoading(true);
    try {
      const res = await registerAccount(email, password, fullName, studentId, regClassName);
      if (!res.ok || !res.token || !res.user) {
        setError(res.error || 'Đăng ký tài khoản thất bại.');
      } else {
        onLoginSuccess(res.token, res.user);
      }
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode: 'login' | 'register') => {
    setAuthMode(nextMode);
    setError('');
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 flex flex-col justify-center py-8 px-4">
      <div className="max-w-5xl w-full mx-auto grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Left branding panel */}
        <div className="lg:col-span-6 bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-7 sm:p-8 text-white flex flex-col justify-between">
          <div>
            {/* Top-most University Logo & Name */}
            <div className="flex items-center gap-4 pb-5 border-b border-white/15">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white p-1 shadow-lg shrink-0 flex items-center justify-center">
                <img
                  src="/ctump-logo.png"
                  alt="Logo Trường Đại học Y Dược Cần Thơ"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
              <div>
                <div className="text-base sm:text-lg font-extrabold tracking-wide uppercase text-white leading-snug">
                  TRƯỜNG ĐẠI HỌC Y DƯỢC CẦN THƠ
                </div>
                <div className="text-xs text-teal-200/90 font-medium tracking-wider uppercase mt-0.5">
                  Can Tho University of Medicine and Pharmacy
                </div>
              </div>
            </div>

            <div className="mt-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200 text-xs font-semibold mb-4">
                <ShieldCheck className="w-4 h-4" />
                <span>HỆ THỐNG THỰC HÀNH AN TOÀN THÔNG TIN Y TẾ</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-white">
                Bài 7: An toàn Phần mềm, Dữ liệu &amp; An ninh Mạng Y tế
              </h1>
            </div>

            <div className="mt-6">
              <div className="flex items-start gap-3 bg-white/5 rounded-2xl p-4 border border-white/10">
                <Lock className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-slate-200">
                  <div className="font-semibold text-white">Quy tắc xác thực an toàn ngay từ bước đăng nhập</div>
                  <div className="text-slate-300 mt-1 leading-relaxed">
                    Mỗi sinh viên sử dụng tài khoản email cá nhân. Nếu đăng nhập bằng mật khẩu mặc định được cấp, hệ thống sẽ yêu cầu thiết lập mật khẩu mạnh riêng ở lần đăng nhập đầu tiên.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              {IS_CLOUD_MODE ? (
                <>
                  <Cloud className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-300 font-medium">Chế độ Cloud (Supabase)</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-4 h-4 text-sky-300" />
                  <span className="text-sky-200 font-medium">Chế độ Phòng máy Cục bộ</span>
                </>
              )}
            </div>
            <span className="text-slate-400">Cần Thơ • 2026</span>
          </div>
        </div>

        {/* Right login / register card */}
        <div className="lg:col-span-6 bg-white rounded-3xl shadow-2xl p-7 sm:p-8 flex flex-col justify-center">
          {authMode === 'login' ? (
            <>
              <div className="flex rounded-xl bg-slate-100 p-1 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('student');
                    setError('');
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-lg transition cursor-pointer ${
                    roleTab === 'student'
                      ? 'bg-white text-teal-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  Sinh viên thực hành
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('instructor');
                    setError('');
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-lg transition cursor-pointer ${
                    roleTab === 'instructor'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  Giảng viên
                </button>
              </div>

              <h2 className="text-xl font-bold text-slate-900">
                {roleTab === 'student' ? 'Đăng nhập hệ thống' : 'Đăng nhập Giảng viên'}
              </h2>

              {error && (
                <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Địa chỉ Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {roleTab === 'student' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Họ và tên
                      </label>
                      <div className="relative">
                        <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 outline-none text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        MSSV
                      </label>
                      <input
                        type="text"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 outline-none text-sm"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3 rounded-xl font-semibold text-white text-sm shadow-md transition cursor-pointer disabled:opacity-60 ${
                    roleTab === 'student'
                      ? 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/20'
                      : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'
                  }`}
                >
                  {loading ? 'Đang xác thực...' : 'Đăng nhập vào hệ thống'}
                </button>
              </form>

              {roleTab === 'student' && (
                <div className="mt-5 pt-5 border-t border-slate-200 flex flex-col items-center gap-2.5">
                  <span className="text-xs text-slate-500">Chưa có tài khoản sinh viên?</span>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="w-full py-2.5 rounded-xl border-2 border-teal-600 text-teal-700 hover:bg-teal-50 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    Đăng ký tài khoản
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-teal-600" />
                  Đăng ký tài khoản sinh viên
                </h2>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-teal-700 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Đăng nhập
                </button>
              </div>

              {error && (
                <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Địa chỉ Email *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Họ và tên *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      MSSV *
                    </label>
                    <input
                      type="text"
                      required
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lớp
                  </label>
                  <input
                    type="text"
                    value={regClassName}
                    onChange={(e) => setRegClassName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 outline-none text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mật khẩu *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 outline-none text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Xác nhận mật khẩu *
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 outline-none text-sm"
                    />
                  </div>
                </div>

                {password && (
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">Độ mạnh mật khẩu:</span>
                      <span className="font-bold text-slate-800">{regStrength.label}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-[11px]">
                      {[
                        [regStrength.checks.minLength, 'Tối thiểu 8 ký tự'],
                        [regStrength.checks.hasUpper, 'Chữ IN HOA'],
                        [regStrength.checks.hasLower, 'Chữ thường'],
                        [regStrength.checks.hasNumber, 'Chữ số'],
                        [regStrength.checks.hasSpecial, 'Ký tự đặc biệt'],
                      ].map(([ok, lbl], idx) => (
                        <div key={idx} className={`flex items-center gap-1 ${ok ? 'text-emerald-700' : 'text-slate-400'}`}>
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>{lbl as string}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-md shadow-teal-600/20 transition cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Đang tạo tài khoản...' : 'Hoàn tất đăng ký'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
