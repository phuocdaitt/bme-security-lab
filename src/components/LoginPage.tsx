import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Mail,
  Shield,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { login, registerAccount } from '../services/labApi';
import type { LabSettings, UserProfile, UserRole } from '../types/lab';
import { evaluatePasswordStrength } from '../utils/crypto';

interface LoginPageProps {
  settings: LabSettings;
  onLoginSuccess: (token: string, user: UserProfile) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [roleTab, setRoleTab] = useState<UserRole>('student');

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
      const res = await login(email, password, fullName, studentId, roleTab);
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
        {/* Left Medical Blue Brand Panel — Ultra Clean: 1-line School Name + Logo + Bài 7 */}
        <div className="lg:col-span-6 bg-gradient-to-br from-[#0b4da2] via-[#1d4ed8] to-[#2563eb] rounded-3xl p-7 sm:p-9 text-white shadow-xl shadow-blue-900/15 flex flex-col justify-center relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-sky-300/15 blur-2xl" />

          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white p-1.5 shadow-xl ring-4 ring-white/25 mb-5">
              <img
                src="/ctump-logo.png"
                alt="Logo Trường Đại học Y Dược Cần Thơ"
                className="w-full h-full object-contain rounded-full"
              />
            </div>

            <div className="w-full pb-5 border-b border-white/20">
              <div className="text-[13px] sm:text-base lg:text-[15px] xl:text-lg font-extrabold tracking-wide uppercase text-white whitespace-nowrap">
                TRƯỜNG ĐẠI HỌC Y DƯỢC CẦN THƠ
              </div>
            </div>

            <h1 className="mt-6 text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug text-white">
              Bài 7: An toàn Phần mềm, Dữ liệu &amp; An ninh Mạng Y tế
            </h1>
          </div>
        </div>

        {/* Right White Login / Register Card */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-blue-100 shadow-xl shadow-blue-900/10 p-7 sm:p-8 flex flex-col justify-center">
          {authMode === 'login' ? (
            <>
              <div className="grid grid-cols-3 rounded-2xl bg-blue-50 p-1.5 mb-6 border border-blue-100 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('student');
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer ${
                    roleTab === 'student'
                      ? 'bg-white text-blue-700 shadow-sm ring-1 ring-blue-100'
                      : 'text-slate-600 hover:text-blue-700'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>Sinh viên</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('instructor');
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer ${
                    roleTab === 'instructor'
                      ? 'bg-white text-blue-800 shadow-sm ring-1 ring-blue-100'
                      : 'text-slate-600 hover:text-blue-800'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Giảng viên</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('admin');
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer ${
                    roleTab === 'admin'
                      ? 'bg-white text-slate-900 shadow-sm ring-1 ring-blue-100'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Shield className="w-4 h-4 shrink-0" />
                  <span>Admin</span>
                </button>
              </div>

              <h2 className="text-xl font-extrabold text-slate-900">
                {roleTab === 'student'
                  ? 'Đăng nhập Sinh viên'
                  : roleTab === 'instructor'
                  ? 'Đăng nhập Giảng viên'
                  : 'Đăng nhập Quản trị (Admin)'}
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
                    {roleTab === 'admin' ? 'Tên đăng nhập' : 'Địa chỉ Email'}
                  </label>
                  <div className="relative">
                    {roleTab === 'admin' ? (
                      <User className="w-4 h-4 text-blue-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    ) : (
                      <Mail className="w-4 h-4 text-blue-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    )}
                    <input
                      type={roleTab === 'admin' ? 'text' : 'email'}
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

                {/* Login & Register buttons on the EXACT SAME ROW */}
                {roleTab === 'student' ? (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={loading}
                      className="btn-3d-blue py-3 rounded-xl font-bold text-sm cursor-pointer disabled:opacity-60"
                    >
                      {loading ? 'Đang xử lý...' : 'Đăng nhập'}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="btn-3d-white py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      Đăng ký
                    </button>
                  </div>
                ) : (
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-3d-blue w-full py-3 rounded-xl font-bold text-sm cursor-pointer disabled:opacity-60"
                  >
                    {loading ? 'Đang xác thực...' : 'Đăng nhập'}
                  </button>
                )}
              </form>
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lớp</label>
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
