import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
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
} from 'lucide-react';
import { IS_CLOUD_MODE, login } from '../services/labApi';
import type { LabSettings, UserProfile } from '../types/lab';

interface LoginPageProps {
  settings: LabSettings;
  onLoginSuccess: (token: string, user: UserProfile) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ settings, onLoginSuccess }) => {
  const [roleTab, setRoleTab] = useState<'student' | 'instructor'>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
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

  const quickFillDemo = (type: 'student' | 'instructor') => {
    setError('');
    if (type === 'student') {
      setRoleTab('student');
      setEmail('sv001@student.ctump.edu.vn');
      setPassword('CTUMP@2026');
      setFullName('Nguyễn Minh Khoa');
      setStudentId('2253010001');
    } else {
      setRoleTab('instructor');
      setEmail('giangvien@ctump.edu.vn');
      setPassword('Admin@CTUMP2026');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 flex flex-col justify-center py-8 px-4">
      <div className="max-w-5xl w-full mx-auto grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Left info panel */}
        <div className="lg:col-span-6 bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-7 text-white flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200 text-xs font-semibold mb-5">
              <ShieldCheck className="w-4 h-4" />
              <span>HỆ THỐNG THỰC HÀNH AN TOÀN THÔNG TIN Y TẾ</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-white">
              Bài 7: An toàn Phần mềm, Dữ liệu &amp; An ninh Mạng Y tế
            </h1>
            <p className="mt-3 text-teal-100/80 text-sm leading-relaxed">
              {settings.institution} • Thời lượng <strong className="text-white">05 tiết</strong> (45–50 phút/tiết) • Phòng thí nghiệm Tin học Kỹ thuật Y sinh (~100 sinh viên).
            </p>

            <div className="mt-6 space-y-3">
              <div className="flex items-start gap-3 bg-white/5 rounded-2xl p-3.5 border border-white/10">
                <BookOpen className="w-5 h-5 text-teal-300 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-slate-200">
                  <div className="font-semibold text-white">5 bài thực hành độc lập theo 5 tiết</div>
                  <div className="text-slate-300 mt-0.5">
                    TH1: HIS/EMR &amp; IoMT • TH2: Giảm định danh EMR/DICOM • TH3: Phishing &amp; MFA • TH4: Wi-Fi/VLAN &amp; Ransomware • TH5: Tình huống tích hợp AI &amp; Nộp báo cáo.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/5 rounded-2xl p-3.5 border border-white/10">
                <Lock className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-slate-200">
                  <div className="font-semibold text-white">Quy tắc xác thực an toàn ngay từ bước đăng nhập</div>
                  <div className="text-slate-300 mt-0.5">
                    Mỗi sinh viên sử dụng địa chỉ email cá nhân và mật khẩu mặc định do giảng viên cung cấp. Ở lần đăng nhập đầu tiên, hệ thống yêu cầu thiết lập mật khẩu mạnh riêng.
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
                  <span className="text-emerald-300 font-medium">Chế độ Cloud (Supabase) — Đồng bộ tập trung 100 SV</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-4 h-4 text-sky-300" />
                  <span className="text-sky-200 font-medium">Chế độ Phòng máy Cục bộ (Demo sẵn sàng chạy ngay)</span>
                </>
              )}
            </div>
            <span className="text-slate-400">Cần Thơ • 2026</span>
          </div>
        </div>

        {/* Right login card */}
        <div className="lg:col-span-6 bg-white rounded-3xl shadow-2xl p-7 sm:p-8 flex flex-col justify-center">
          <div className="flex rounded-xl bg-slate-100 p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setRoleTab('student');
                setError('');
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-lg transition ${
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
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-lg transition ${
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
            {roleTab === 'student' ? 'Đăng nhập Phòng thực hành' : 'Đăng nhập Quản trị Giảng viên'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {roleTab === 'student'
              ? settings.allowAnyEmail
                ? 'Nhập email sinh viên và mật khẩu mặc định (hoặc mật khẩu bạn đã đổi).'
                : `Sử dụng email trường (@${settings.allowedDomain}) hoặc email có trong danh sách lớp.`
              : 'Quản lý danh sách ~100 sinh viên, theo dõi tiến độ 5 tiết và chấm điểm theo Rubric.'}
          </p>

          {error && (
            <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Địa chỉ Email {roleTab === 'student' ? 'sinh viên' : 'giảng viên'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    roleTab === 'student'
                      ? `mssv@${settings.allowedDomain}`
                      : 'giangvien@ctump.edu.vn'
                  }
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
                  placeholder="Nhập mật khẩu mặc định hoặc mật khẩu đã đổi"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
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
                    Họ và tên (tùy chọn lần đầu)
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-teal-500 outline-none text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    MSSV (tùy chọn lần đầu)
                  </label>
                  <input
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="2253010..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-teal-500 outline-none text-xs"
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

          {/* Helpful Lab Demo Credentials Box */}
          <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Thông tin đăng nhập nhanh (Phòng máy / Trải nghiệm)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => quickFillDemo('student')}
                className="text-left p-2.5 rounded-xl bg-white border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition cursor-pointer"
              >
                <div className="font-semibold text-teal-700">Sinh viên mẫu</div>
                <div className="font-mono text-[11px] text-slate-600 truncate">sv001@student.ctump.edu.vn</div>
                <div className="text-slate-500">MK mặc định: <span className="font-mono font-semibold">CTUMP@2026</span></div>
              </button>
              <button
                type="button"
                onClick={() => quickFillDemo('instructor')}
                className="text-left p-2.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 transition cursor-pointer"
              >
                <div className="font-semibold text-indigo-700">Giảng viên mẫu</div>
                <div className="font-mono text-[11px] text-slate-600 truncate">giangvien@ctump.edu.vn</div>
                <div className="text-slate-500">MK: <span className="font-mono font-semibold">Admin@CTUMP2026</span></div>
              </button>
            </div>
            <p className="mt-2.5 text-[11px] text-slate-500">
              Lưu ý an toàn: Không dùng mật khẩu thật của email cá nhân/ngân hàng tại phòng máy công cộng.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
