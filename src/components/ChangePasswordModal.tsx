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
  onSkipFirstLogin?: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  token,
  user,
  forced,
  onSuccess,
  onClose,
  onSkipFirstLogin,
}) => {
  const [oldPassword, setOldPassword] = useState(forced ? '123456' : '');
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
      setError('Mật khẩu mới cần ≥8 ký tự, gồm chữ hoa, chữ thường, số, ký tự đặc biệt và không dùng mật khẩu phổ biến.');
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
      ? 'bg-blue-600'
      : strength.score >= 50
      ? 'bg-amber-500'
      : 'bg-rose-500';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-blue-100 max-w-md w-full overflow-hidden">
        <div className="bg-gradient-to-r from-[#0b4da2] to-[#2563eb] px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {forced ? <ShieldAlert className="w-5 h-5 text-sky-200" /> : <KeyRound className="w-5 h-5" />}
            <div>
              <h3 className="font-bold text-sm sm:text-base">
                {forced ? 'Đổi mật khẩu lần đăng nhập đầu tiên' : 'Đổi mật khẩu tài khoản'}
              </h3>
              <p className="text-[11px] text-blue-100">{user.email}</p>
            </div>
          </div>
          {!forced && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {forced && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs">
              Bạn đang dùng mật khẩu mặc định. Hãy đổi sang mật khẩu mạnh (mã hóa PBKDF2-SHA256) để bảo vệ tài khoản.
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
                <label className="block text-xs font-bold text-slate-700 mb-1">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">MSSV</label>
                <input
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mật khẩu hiện tại
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700">Mật khẩu mới</label>
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="text-xs text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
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
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />

            {newPassword && (
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Độ mạnh:</span>
                  <span className="font-bold text-slate-800">
                    {strength.label} ({strength.entropyBits} bits)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${strengthColor}`}
                    style={{ width: `${strength.score}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px]">
                  {[
                    [strength.checks.minLength, '≥ 8 ký tự'],
                    [strength.checks.hasUpper, 'Chữ IN HOA'],
                    [strength.checks.hasLower, 'Chữ thường'],
                    [strength.checks.hasNumber, 'Chữ số'],
                    [strength.checks.hasSpecial, 'Ký tự đặc biệt'],
                    [strength.checks.notCommon, 'Khác MK mặc định'],
                  ].map(([ok, text], idx) => (
                    <div
                      key={idx}
                      className={`flex items-center gap-1 ${ok ? 'text-emerald-700 font-medium' : 'text-slate-400'}`}
                    >
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      <span>{text as string}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Xác nhận mật khẩu mới</label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            {forced && onSkipFirstLogin && (
              <button
                type="button"
                onClick={onSkipFirstLogin}
                className="btn-3d-white px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Đổi sau
              </button>
            )}
            {!forced && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="btn-3d-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Hủy
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !strength.validForLoginChange || newPassword !== confirmPassword}
              className="btn-3d-blue px-5 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Đang lưu...' : 'Lưu mật khẩu mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
