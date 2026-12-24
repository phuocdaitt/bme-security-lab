import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { login, registerAccount } from '../services/labApi';
import type { LabSettings, UserProfile } from '../types/lab';
import { evaluatePasswordStrength } from '../utils/crypto';

interface LoginPageProps {
  settings: LabSettings;
  onLoginSuccess: (token: string, user: UserProfile) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [roleTab, setRoleTab] = useState<'student' | 'instructor'>('student');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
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
    <div className="min-h-screen bg-gradient-to-br from-[#eff6ff] via-white to-[#dbeafe] flex items-center justify-center py-8 px-4">
      <div className="max-w-5xl w-full mx-auto grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Medical Blue Brand Panel (Minimal text, crisp visuals) */}
        <div className="lg:col-span-6 bg-gradient-to-br from-[#0b4da2] via-[#1d4ed8] to-[#2563eb] rounded-3xl p-7 sm:p-9 text-white shadow-xl shadow-blue-900/15 flex flex-col justify-between relative overflow-hidden">
          {/* Subtle decorative medical light rings */}
          <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-sky-300/15 blur-2xl" />

          <div className="relative z-10">
            {/* Top-most University Logo & Name */}
            <div className="flex items-center gap-4 pb-6 border-b border-white/20">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white p-1 shadow-lg shrink-0 flex items-center justify-center ring-4 ring-white/20">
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
                <div className="text-[11px] text-blue-100 font-medium tracking-wider uppercase mt-0.5">
                  Can Tho University of Medicine and Pharmacy
                </div>
              </div>
            </div>

            <div className="mt-8">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-blue-50 text-xs font-semibold mb-4">
                <ShieldCheck className="w-4 h-4 text-sky-200" />
                <span>HỆ THỐNG THỰC HÀNH AN TOÀN THÔNG TIN Y TẾ</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug text-white">
                Bài 7: An toàn Phần mềm, Dữ liệu &amp; An ninh Mạng Y tế
              </h1>
            </div>
          </div>

          <div className="relative z-10 mt-8">
            <div className="flex items-center gap-3 bg-white/12 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-sky-200" />
              </div>
              <div className="text-xs sm:text-sm text-blue-50 leading-snug">
                <div className="font-bold text-white">Bảo mật tài khoản thực hành</div>
                <div className="text-blue-100/90 mt-0.5">
                  Mật khẩu được mã hóa hàm băm an toàn. Đổi mật khẩu ngay sau lần đăng nhập đầu tiên.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right White Login / Register Card */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-blue-100 shadow-xl shadow-blue-900/10 p-7 sm:p-8 flex flex-col justify-center">
          {authMode === 'login' ? (
            <>
              <div className="flex rounded-2xl bg-blue-50 p-1.5 mb-6 border border-blue-100">
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('student');
                    setError('');
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-xl transition cursor-pointer ${
                    roleTab === 'student'
                      ? 'bg-white text-blue-700 shadow-sm ring-1 ring-blue-100'
                      : 'text-slate-600 hover:text-blue-700'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  Sinh viên
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('instructor');
                    setError('');
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-xl transition cursor-pointer ${
                    roleTab === 'instructor'
                      ? 'bg-white text-blue-800 shadow-sm ring-1 ring-blue-100'
                      : 'text-slate-600 hover:text-blue-800'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  Giảng viên
                </button>
              </div>

              <h2 className="text-xl font-extrabold text-slate-900">
                {roleTab === 'student' ? 'Đăng nhập hệ thống' : 'Đăng nhập Giảng viên'}
              </h2>

              {error && (
                <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Địa chỉ Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-blue-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-blue-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 cursor-pointer"
                      title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {roleTab === 'student' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Họ và tên
                      </label>
                      <div className="relative">
                        <User className="w-3.5 h-3.5 text-blue-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        MSSV
                      </label>
                      <input
                        type="text"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-3d-blue w-full py-3 rounded-xl font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Đang xác thực...' : 'Đăng nhập'}
                </button>
              </form>

              {roleTab === 'student' && (
                <div className="mt-5 pt-5 border-t border-blue-100">
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="btn-3d-white w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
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
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-blue-600" />
                  Đăng ký tài khoản
                </h2>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="btn-3d-white inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Đăng nhập
                </button>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Địa chỉ Email *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-blue-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Họ và tên *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      MSSV *
                    </label>
                    <input
                      type="text"
                      required
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Lớp
                  </label>
                  <input
                    type="text"
                    value={regClassName}
                    onChange={(e) => setRegClassName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Mật khẩu *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Xác nhận mật khẩu *
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                    />
                  </div>
                </div>

                {password && (
                  <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-100 space-y-1.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">Độ mạnh mật khẩu:</span>
                      <span className="font-bold text-blue-800">{regStrength.label}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-[11px]">
                      {[
                        [regStrength.checks.minLength, 'Tối thiểu 8 ký tự'],
                        [regStrength.checks.hasUpper, 'Chữ IN HOA'],
                        [regStrength.checks.hasLower, 'Chữ thường'],
                        [regStrength.checks.hasNumber, 'Chữ số'],
                        [regStrength.checks.hasSpecial, 'Ký tự đặc biệt'],
                      ].map(([ok, lbl], idx) => (
                        <div
                          key={idx}
                          className={`flex items-center gap-1 ${
                            ok ? 'text-emerald-700 font-medium' : 'text-slate-400'
                          }`}
                        >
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
                  className="btn-3d-blue w-full py-3 rounded-xl font-bold text-sm cursor-pointer disabled:opacity-60"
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
