import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, ShieldAlert, X } from 'lucide-react';
import { changePassword } from '../services/labApi';
import type { UserProfile } from '../types/lab';
import { evaluatePasswordStrength } from '../utils/crypto';

interface ChangePasswordModalProps {
  token: string;
  user: UserProfile;
  forced: boolean;
  onSuccess: (updatedUser: UserProfile) => void;
  onClose?: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  token,
  user,
  forced,
  onSuccess,
  onClose,
}) => {
  const [oldPassword, setOldPassword] = useState(forced ? 'CTUMP@2026' : '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState(user.fullName || '');
  const [studentId, setStudentId] = useState(user.studentId || '');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const strength = evaluatePasswordStrength(newPassword, oldPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!strength.validForLoginChange) {
      setError('Mật khẩu mới chưa đáp ứng đủ tiêu chuẩn an toàn (≥8 ký tự, chữ hoa, chữ thường, số, ký tự đặc biệt và không dùng mật khẩu phổ biến/cũ).');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Xác nhận mật khẩu mới không khớp.');
      return;
    }

    setLoading(true);
    try {
      const res = await changePassword(token, oldPassword, newPassword, fullName, studentId);
      if (!res.ok || !res.user) {
        setError(res.error || 'Đổi mật khẩu thất bại.');
      } else {
        onSuccess(res.user);
      }
    } finally {
      setLoading(false);
    }
  };

  const strengthColor =
    strength.score >= 85
      ? 'bg-emerald-500'
      : strength.score >= 70
      ? 'bg-teal-500'
      : strength.score >= 50
      ? 'bg-amber-500'
      : 'bg-rose-500';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
        <div className="bg-gradient-to-r from-teal-700 to-cyan-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {forced ? <ShieldAlert className="w-5 h-5 text-amber-300" /> : <KeyRound className="w-5 h-5" />}
            <div>
              <h3 className="font-bold text-base">
                {forced ? 'Đổi mật khẩu bắt buộc (Đăng nhập lần đầu)' : 'Đổi mật khẩu tài khoản'}
              </h3>
              <p className="text-xs text-teal-100">{user.email}</p>
            </div>
          </div>
          {!forced && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {forced && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
              <strong>Nguyên tắc an toàn (TH1 &amp; TH3):</strong> Tài khoản vừa đăng nhập bằng mật khẩu mặc định. Hãy cập nhật họ tên/MSSV chính xác và thiết lập một mật khẩu mạnh riêng trước khi bắt đầu buổi thực hành.
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {user.role === 'student' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên sinh viên</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mã số sinh viên (MSSV)</label>
                <input
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mật khẩu hiện tại {forced && '(Mặc định)'}
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Mật khẩu mới</label>
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="text-xs text-teal-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                {showPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showPwd ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Ví dụ: YSinh#CanTho2026!"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
            />

            {/* Password strength bar */}
            {newPassword && (
              <div className="mt-2.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Độ mạnh mật khẩu:</span>
                  <span className="font-semibold text-slate-800">
                    {strength.label} ({strength.entropyBits} bits)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${strengthColor}`}
                    style={{ width: `${strength.score}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px]">
                  {[
                    [strength.checks.minLength, 'Tối thiểu 8 ký tự'],
                    [strength.checks.hasUpper, 'Có chữ IN HOA (A–Z)'],
                    [strength.checks.hasLower, 'Có chữ thường (a–z)'],
                    [strength.checks.hasNumber, 'Có chữ số (0–9)'],
                    [strength.checks.hasSpecial, 'Có ký tự đặc biệt (!@#...)'],
                    [strength.checks.notCommon, 'Khác mật khẩu cũ / phổ biến'],
                  ].map(([ok, text], idx) => (
                    <div
                      key={idx}
                      className={`flex items-center gap-1 ${ok ? 'text-emerald-700' : 'text-slate-400'}`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{text as string}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Xác nhận mật khẩu mới</label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            {!forced && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !strength.validForLoginChange || newPassword !== confirmPassword}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Đang cập nhật...' : 'Lưu mật khẩu mới & Tiếp tục'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
