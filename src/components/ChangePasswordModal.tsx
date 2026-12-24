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
  const [oldPassword, setOldPassword] = useState(
    forced ? (user.role === 'instructor' ? '12345' : '123456') : ''
  );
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
      setError('Mật khẩu cần ≥8 ký tự gồm chữ hoa, thường, số, ký tự đặc biệt và khác MK mặc định.');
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
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="bg-white rounded-2xl shadow-2xl border border-blue-100 max-w-sm w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Compact Header */}
        <div className="bg-gradient-to-r from-[#0b4da2] to-[#2563eb] px-4 py-3 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {forced ? (
              <ShieldAlert className="w-4 h-4 text-sky-200 shrink-0" />
            ) : (
              <KeyRound className="w-4 h-4 shrink-0" />
            )}
            <div className="min-w-0">
              <h3 className="font-bold text-sm leading-tight truncate">
                {forced ? 'Đổi mật khẩu lần đầu' : 'Đổi mật khẩu'}
              </h3>
              <p className="text-[10px] text-blue-100 truncate">{user.email}</p>
            </div>
          </div>
          {!forced && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-white/15 transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable Compact Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-4 space-y-2.5 overflow-y-auto text-xs">
            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {user.role === 'student' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Họ và tên</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">MSSV</label>
                  <input
                    type="text"
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                Mật khẩu hiện tại
              </label>
              <input
                type={showPwd ? 'text' : 'password'}
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-0.5">
                <label className="text-[11px] font-bold text-slate-700">Mật khẩu mới</label>
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="text-[11px] text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {showPwd ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  {showPwd ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
              <input
                type={showPwd ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />

              {newPassword && (
                <div className="mt-1.5 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">Độ mạnh:</span>
                    <span className="font-bold text-slate-800">{strength.label}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${strengthColor}`}
                      style={{ width: `${strength.score}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1 text-[10px]">
                    {[
                      [strength.checks.minLength, '≥8 ký tự'],
                      [strength.checks.hasUpper, 'Chữ HOA'],
                      [strength.checks.hasLower, 'Chữ thường'],
                      [strength.checks.hasNumber, 'Chữ số'],
                      [strength.checks.hasSpecial, 'Ký tự ĐB'],
                      [strength.checks.notCommon, 'Khác cũ'],
                    ].map(([ok, text], idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-0.5 ${ok ? 'text-emerald-700 font-medium' : 'text-slate-400'}`}
                      >
                        <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                        <span>{text as string}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                Xác nhận mật khẩu mới
              </label>
              <input
                type={showPwd ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          {/* Fixed Compact Footer */}
          <div className="px-4 py-2.5 bg-blue-50/60 border-t border-blue-100 flex items-center justify-end gap-2 shrink-0">
            {forced && onSkipFirstLogin && (
              <button
                type="button"
                onClick={onSkipFirstLogin}
                className="btn-3d-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
              >
                Đổi sau
              </button>
            )}
            {!forced && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="btn-3d-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
              >
                Hủy
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !strength.validForLoginChange || newPassword !== confirmPassword}
              className="btn-3d-blue px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Đang lưu...' : 'Lưu mật khẩu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
