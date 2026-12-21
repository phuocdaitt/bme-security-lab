import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Lock,
  LogOut,
  Monitor,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { TH1_SCENARIOS } from '../../data/curriculum';
import type { TH1Data, UserProfile } from '../../types/lab';

interface LabTH1Props {
  user: UserProfile;
  data: TH1Data;
  onChange: (next: TH1Data) => void;
  onNextTab: () => void;
}

const HIS_ROLES = {
  bme_intern: {
    label: 'Sinh viên thực tập Kỹ thuật Y sinh',
    allowed: [
      'Xem nhật ký tình trạng kỹ thuật máy Monitor / Siêu âm (chế độ chỉ đọc)',
      'Ghi nhận phiếu báo hỏng thiết bị mẫu trong phạm vi phòng thực tập',
    ],
    denied: [
      'Xem hồ sơ bệnh án chi tiết khoa Nội/Ngoại',
      'Xuất danh sách bệnh nhân & ảnh DICOM thô',
      'Thay đổi cấu hình mạng / firmware máy PACS & Monitor ICU',
    ],
  },
  bme_tech: {
    label: 'Kỹ sư bảo trì Thiết bị Y sinh (Demo)',
    allowed: [
      'Kiểm tra trạng thái hiệu chuẩn & cảnh báo kỹ thuật thiết bị IoMT',
      'Cập nhật nhật ký bảo trì định kỳ theo phân công',
    ],
    denied: [
      'Chỉnh sửa y lệnh hoặc đơn thuốc của bác sĩ',
      'Xem chẩn đoán bệnh nhân không liên quan đến kiểm thử thiết bị',
    ],
  },
  doctor: {
    label: 'Bác sĩ điều trị khoa Nội (Demo)',
    allowed: [
      'Xem và cập nhật hồ sơ bệnh án của bệnh nhân thuộc khoa Nội phụ trách',
      'Xem ảnh chẩn đoán PACS của bệnh nhân đang điều trị',
    ],
    denied: [
      'Xem hồ sơ bệnh nhân khoa khác không hội chẩn',
      'Thay đổi tài khoản hệ thống hoặc cấu hình thiết bị mạng y tế',
    ],
  },
};

export const LabTH1: React.FC<LabTH1Props> = ({ user, data, onChange, onNextTab }) => {
  const [hisLoggedIn, setHisLoggedIn] = useState(data.simulatedLoginDone && !data.logoutPracticed);
  const [hisLocked, setHisLocked] = useState(false);
  const [demoPasswordInput, setDemoPasswordInput] = useState('DemoHIS#2026');
  const [auditLogs, setAuditLogs] = useState<string[]>([
    '[Hệ thống HIS/EMR Demo] Sẵn sàng — Chưa có phiên đăng nhập.',
  ]);

  const activeRole = data.selectedHisRole || 'bme_intern';
  const roleInfo = HIS_ROLES[activeRole];

  const pushLog = (msg: string) => {
    const time = new Date().toLocaleTimeString('vi-VN');
    setAuditLogs((prev) => [`[${time}] ${msg}`, ...prev].slice(0, 8));
  };

  const handleHisLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setHisLoggedIn(true);
    setHisLocked(false);
    pushLog(`ĐĂNG NHẬP THÀNH CÔNG: ${user.email} với vai trò "${HIS_ROLES[activeRole].label}".`);
    onChange({
      ...data,
      simulatedLoginDone: true,
      selectedHisRole: activeRole,
    });
  };

  const handleTryRestricted = (actionName: string) => {
    pushLog(`⛔ ACCESS DENIED (RBAC): Vai trò "${roleInfo.label}" KHÔNG có quyền "${actionName}". Sự kiện đã ghi Audit Log.`);
    onChange({ ...data, testedRestrictedAction: true });
  };

  const handleTryAllowed = (actionName: string) => {
    pushLog(`✅ ALLOWED: Thực hiện hợp lệ "${actionName}" theo nguyên tắc quyền tối thiểu.`);
  };

  const handleLockScreen = () => {
    setHisLocked(true);
    pushLog('🔒 KHÓA MÀN HÌNH (Win + L mô phỏng): Đã che toàn bộ thông tin phiên làm việc trước khi rời bàn.');
    onChange({ ...data, screenLockPracticed: true });
  };

  const handleHisLogout = () => {
    setHisLoggedIn(false);
    setHisLocked(false);
    pushLog(`🚪 ĐĂNG XUẤT AN TOÀN: Phiên của ${user.email} đã được đóng hoàn toàn.`);
    onChange({ ...data, logoutPracticed: true });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold">
            TIẾT 1 • THỰC HÀNH 1 (45–50 PHÚT)
          </span>
          <span className="text-xs font-semibold text-slate-500">Chuẩn đầu ra: CĐR 1</span>
        </div>
        <h2 className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900">
          Sử dụng Phần mềm Y tế An toàn (HIS/EMR &amp; Thiết bị Y sinh)
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          <strong>Mục tiêu:</strong> Nhận diện rủi ro khi đăng nhập, sử dụng và rời khỏi phần mềm y tế; áp dụng nguyên tắc tài khoản cá nhân và quyền truy cập tối thiểu (Least Privilege / RBAC).
        </p>
        <div className="mt-3 p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs sm:text-sm text-sky-900">
          <strong>Tình huống (Mục 3.1):</strong> Sinh viên được cấp tài khoản demo trên giao diện HIS/EMR mô phỏng. Một bạn đề nghị cả nhóm dùng chung tài khoản để tiết kiệm thời gian; một máy tính khác vẫn mở hồ sơ mẫu khi người sử dụng rời khỏi bàn.
        </div>
      </div>

      {/* Interactive HIS/EMR Sandbox */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Monitor className="w-5 h-5 text-teal-400" />
            <div>
              <div className="font-bold text-sm">MÔ PHỎNG HỆ THỐNG HIS / EMR &amp; PACS BỆNH VIỆN (DEMO AN TOÀN)</div>
              <div className="text-[11px] text-slate-400">
                Thực hiện đủ 4 thao tác: (1) Đăng nhập cá nhân → (2) Thử quyền giới hạn → (3) Khóa màn hình Win+L → (4) Đăng xuất
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className={`px-2 py-0.5 rounded-full ${data.simulatedLoginDone ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'}`}>
              1. Đăng nhập {data.simulatedLoginDone ? '✓' : ''}
            </span>
            <span className={`px-2 py-0.5 rounded-full ${data.testedRestrictedAction ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'}`}>
              2. RBAC {data.testedRestrictedAction ? '✓' : ''}
            </span>
            <span className={`px-2 py-0.5 rounded-full ${data.screenLockPracticed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'}`}>
              3. Win+L {data.screenLockPracticed ? '✓' : ''}
            </span>
            <span className={`px-2 py-0.5 rounded-full ${data.logoutPracticed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'}`}>
              4. Đăng xuất {data.logoutPracticed ? '✓' : ''}
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {!hisLoggedIn ? (
            <form onSubmit={handleHisLogin} className="max-w-xl mx-auto bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-teal-800 font-bold text-sm">
                <UserCheck className="w-5 h-5" />
                Màn hình Đăng nhập HIS/EMR Demo (HTTPS + Định danh cá nhân)
              </div>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Tài khoản cá nhân (Không dùng chung)</label>
                  <input
                    type="text"
                    readOnly
                    value={user.email}
                    className="w-full px-3 py-2 rounded-lg bg-slate-100 border border-slate-300 font-mono text-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Mật khẩu Demo (Không ghi giấy/chat)</label>
                  <input
                    type="password"
                    value={demoPasswordInput}
                    onChange={(e) => setDemoPasswordInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Chọn vai trò mô phỏng để quan sát phân quyền tối thiểu (RBAC):
                </label>
                <div className="grid sm:grid-cols-3 gap-2">
                  {(Object.keys(HIS_ROLES) as (keyof typeof HIS_ROLES)[]).map((rKey) => (
                    <button
                      key={rKey}
                      type="button"
                      onClick={() => onChange({ ...data, selectedHisRole: rKey })}
                      className={`p-2.5 rounded-xl border text-left text-xs font-medium transition cursor-pointer ${
                        activeRole === rKey
                          ? 'bg-teal-50 border-teal-500 text-teal-900 ring-1 ring-teal-500'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {HIS_ROLES[rKey].label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm transition cursor-pointer"
              >
                Đăng nhập phiên HIS/EMR Demo
              </button>
            </form>
          ) : hisLocked ? (
            <div className="bg-slate-900 rounded-2xl p-8 text-center text-white space-y-4">
              <div className="w-14 h-14 rounded-full bg-teal-500/20 border border-teal-400/40 flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7 text-teal-300" />
              </div>
              <h3 className="text-lg font-bold">Màn hình đã được khóa an toàn (Windows + L)</h3>
              <p className="text-xs text-slate-300 max-w-md mx-auto">
                Thông tin phiên HIS/EMR của <span className="font-mono text-teal-300">{user.email}</span> đã được ẩn hoàn toàn khi bạn rời khỏi bàn làm việc.
              </p>
              <button
                type="button"
                onClick={() => {
                  setHisLocked(false);
                  pushLog('🔓 Mở khóa màn hình để tiếp tục phiên làm việc.');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold cursor-pointer"
              >
                <Unlock className="w-4 h-4" />
                Mở khóa phiên làm việc
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Top status bar inside HIS demo */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-teal-50 border border-teal-200">
                <div className="text-xs">
                  <div className="font-bold text-teal-900">
                    Đang đăng nhập: <span className="font-mono">{user.email}</span>
                  </div>
                  <div className="text-teal-700 mt-0.5">Vai trò hiện tại: <strong>{roleInfo.label}</strong></div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLockScreen}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Khóa màn hình (Win + L)
                  </button>
                  <button
                    type="button"
                    onClick={handleHisLogout}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Đăng xuất an toàn
                  </button>
                </div>
              </div>

              {/* RBAC interactive grid */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-900 text-xs uppercase">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Chức năng ĐƯỢC PHÉP (Theo nhiệm vụ)
                  </div>
                  {roleInfo.allowed.map((act, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleTryAllowed(act)}
                      className="w-full text-left p-2.5 rounded-lg bg-white border border-emerald-200 hover:border-emerald-400 text-xs text-slate-700 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span>{act}</span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded shrink-0">
                        Thử mở
                      </span>
                    </button>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-rose-900 text-xs uppercase">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                    Chức năng BỊ GIỚI HẠN (Bấm để kiểm chứng RBAC)
                  </div>
                  {roleInfo.denied.map((act, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleTryRestricted(act)}
                      className="w-full text-left p-2.5 rounded-lg bg-white border border-rose-200 hover:border-rose-400 text-xs text-slate-700 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span>{act}</span>
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded shrink-0">
                        Kiểm tra khóa
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Audit Log Console */}
          <div className="mt-4 bg-slate-950 text-slate-200 rounded-xl p-3.5 font-mono text-[11px] space-y-1">
            <div className="text-teal-400 font-bold flex items-center gap-1.5 mb-1">
              <Activity className="w-3.5 h-3.5" />
              HIS/IoMT Security Audit Log (Nhật ký truy vết theo tài khoản cá nhân)
            </div>
            {auditLogs.map((l, idx) => (
              <div key={idx} className="leading-relaxed opacity-90">
                {l}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4 Decision Scenarios */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <Shield className="w-5 h-5 text-teal-600" />
          Bài tập tình huống nhận diện rủi ro (Bao gồm thiết bị y sinh IoMT)
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {TH1_SCENARIOS.map((sc) => {
            const chosen = data.scenarioAnswers[sc.id];
            const isCorrect = chosen === sc.correct;
            return (
              <div key={sc.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{sc.title}</div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{sc.context}</p>
                </div>
                <div className="space-y-2">
                  {sc.options.map((opt) => {
                    const selected = chosen === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                          selected
                            ? opt.id === sc.correct
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                              : 'bg-rose-50 border-rose-400 text-rose-950'
                            : 'bg-white border-slate-200 hover:border-teal-300 text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`th1_${sc.id}`}
                          checked={selected}
                          onChange={() =>
                            onChange({
                              ...data,
                              scenarioAnswers: { ...data.scenarioAnswers, [sc.id]: opt.id },
                            })
                          }
                          className="mt-0.5 accent-teal-600"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
                {chosen && (
                  <div
                    className={`p-2.5 rounded-xl text-xs flex items-start gap-2 ${
                      isCorrect
                        ? 'bg-emerald-100/70 text-emerald-900'
                        : 'bg-rose-100/70 text-rose-900'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{sc.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 3.3 Questions + Section 3.4 Worksheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            Câu hỏi kiểm tra nhanh (Mục 3.3)
          </h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              1. Vì sao mỗi nhân viên cần tài khoản riêng và quyền truy cập phù hợp nhiệm vụ?
            </label>
            <textarea
              rows={2}
              value={data.quizAnswers.q1}
              onChange={(e) =>
                onChange({ ...data, quizAnswers: { ...data.quizAnswers, q1: e.target.value } })
              }
              placeholder="Gợi ý: định danh trách nhiệm, truy vết nhật ký (audit log), hạn chế rủi ro lộ dữ liệu..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              2. Khi phát hiện hồ sơ người bệnh không thuộc phạm vi công việc trên màn hình, cần làm gì?
            </label>
            <textarea
              rows={2}
              value={data.quizAnswers.q2}
              onChange={(e) =>
                onChange({ ...data, quizAnswers: { ...data.quizAnswers, q2: e.target.value } })
              }
              placeholder="Gợi ý: không đọc/không chụp, đăng xuất hoặc khóa máy, báo phụ trách..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              3. Nêu 3 hành động cần thực hiện trước khi rời khỏi máy tính tại khoa/phòng.
            </label>
            <textarea
              rows={2}
              value={data.quizAnswers.q3}
              onChange={(e) =>
                onChange({ ...data, quizAnswers: { ...data.quizAnswers, q3: e.target.value } })
              }
              placeholder="Gợi ý: 1) Lưu/đóng hồ sơ nhạy cảm, 2) Đăng xuất HIS/EMR, 3) Khóa màn hình Win+L..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>
        </div>

        {/* Phiếu kết quả TH1 (Section 3.4) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <FileText className="w-4 h-4 text-teal-600" />
            Phiếu Kết quả Thực hành 1 (Mục 3.4 — Bắt buộc hoàn thành)
          </h3>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tài khoản có cấp riêng từng người?
              </label>
              <input
                type="text"
                value={data.worksheet.personalAccount}
                onChange={(e) =>
                  onChange({
                    ...data,
                    worksheet: { ...data.worksheet, personalAccount: e.target.value },
                  })
                }
                placeholder="Có / Nhận xét..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quyền truy cập phù hợp vai trò?
              </label>
              <input
                type="text"
                value={data.worksheet.roleAppropriate}
                onChange={(e) =>
                  onChange({
                    ...data,
                    worksheet: { ...data.worksheet, roleAppropriate: e.target.value },
                  })
                }
                placeholder="Phù hợp / Nhận xét..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Đã khóa máy/đăng xuất khi rời?
              </label>
              <input
                type="text"
                value={data.worksheet.lockedOnLeave}
                onChange={(e) =>
                  onChange({
                    ...data,
                    worksheet: { ...data.worksheet, lockedOnLeave: e.target.value },
                  })
                }
                placeholder="Đã thực hành Win+L & Logout"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ba nguy cơ an toàn phát hiện được trong TH1:
            </label>
            <div className="grid sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={data.worksheet.risk1}
                onChange={(e) =>
                  onChange({ ...data, worksheet: { ...data.worksheet, risk1: e.target.value } })
                }
                placeholder="1. Dùng chung tài khoản..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
              <input
                type="text"
                value={data.worksheet.risk2}
                onChange={(e) =>
                  onChange({ ...data, worksheet: { ...data.worksheet, risk2: e.target.value } })
                }
                placeholder="2. Không khóa màn hình..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
              <input
                type="text"
                value={data.worksheet.risk3}
                onChange={(e) =>
                  onChange({ ...data, worksheet: { ...data.worksheet, risk3: e.target.value } })
                }
                placeholder="3. Lưu MK / MK mặc định IoMT..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Khuyến nghị của nhóm:
            </label>
            <textarea
              rows={2}
              value={data.worksheet.recommendation}
              onChange={(e) =>
                onChange({
                  ...data,
                  worksheet: { ...data.worksheet, recommendation: e.target.value },
                })
              }
              placeholder="Đề xuất quy tắc sử dụng phần mềm HIS/EMR và thiết bị y sinh an toàn..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onNextTab}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
            >
              Chuyển sang Tiết 2 (TH2)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
