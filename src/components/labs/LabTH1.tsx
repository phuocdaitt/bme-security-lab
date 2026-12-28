import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Lock,
  LogOut,
  Monitor,
  RotateCcw,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  UserCheck,
} from 'lucide-react';
import { TH1_SCENARIOS } from '../../data/curriculum';
import type { HisRoleKey, TH1Data, UserProfile } from '../../types/lab';

interface LabTH1Props {
  user: UserProfile;
  data: TH1Data;
  onChange: (next: TH1Data) => void;
  onNextTab: () => void;
}

const ROLE_KEYS: HisRoleKey[] = ['bme_intern', 'bme_tech', 'doctor'];

const HIS_ROLES: Record<
  HisRoleKey,
  {
    shortLabel: string;
    label: string;
    allowed: string[];
    denied: string[];
  }
> = {
  bme_intern: {
    shortLabel: 'Sinh viên thực tập',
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
    shortLabel: 'Kỹ sư bảo trì',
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
    shortLabel: 'Bác sĩ điều trị',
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
    '[Hệ thống HIS/EMR Demo] Sẵn sàng — Vui lòng đăng nhập và kiểm tra đầy đủ chức năng của cả 3 vai trò.',
  ]);

  const activeRole: HisRoleKey = data.selectedHisRole || 'bme_intern';
  const roleInfo = HIS_ROLES[activeRole];

  const checkedMap: Record<HisRoleKey, string[]> = {
    bme_intern: data.checkedActionsByRole?.bme_intern || [],
    bme_tech: data.checkedActionsByRole?.bme_tech || [],
    doctor: data.checkedActionsByRole?.doctor || [],
  };

  const getRoleProgress = (rKey: HisRoleKey) => {
    const info = HIS_ROLES[rKey];
    const total = info.allowed.length + info.denied.length;
    const done = checkedMap[rKey].length;
    return { done, total, complete: done >= total };
  };

  const roleProgressMap = {
    bme_intern: getRoleProgress('bme_intern'),
    bme_tech: getRoleProgress('bme_tech'),
    doctor: getRoleProgress('doctor'),
  };

  const completedRolesCount = ROLE_KEYS.filter((k) => roleProgressMap[k].complete).length;
  const allThreeRolesComplete = completedRolesCount === ROLE_KEYS.length;

  // Scenario stats
  const totalScenarios = TH1_SCENARIOS.length;
  const answeredCount = TH1_SCENARIOS.filter((s) => Boolean(data.scenarioAnswers[s.id])).length;
  const allAnswered = answeredCount === totalScenarios;
  const isScenariosSubmitted = Boolean(data.scenariosSubmitted);
  const correctCount = TH1_SCENARIOS.filter(
    (s) => data.scenarioAnswers[s.id] === s.correct
  ).length;
  const scenariosPassed = isScenariosSubmitted && correctCount >= 5;

  // Determine effective current step (enforce sequential unlocking)
  const rawStep = data.activeStep || 1;
  const currentStep: 1 | 2 | 3 =
    rawStep === 3 && allThreeRolesComplete && scenariosPassed
      ? 3
      : rawStep >= 2 && allThreeRolesComplete
      ? 2
      : 1;

  const goToStep = (step: 1 | 2 | 3) => {
    onChange({ ...data, activeStep: step });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  const recordRoleAction = (actionKey: string, isDenied: boolean) => {
    const existing = checkedMap[activeRole];
    const nextRoleList = existing.includes(actionKey) ? existing : [...existing, actionKey];
    onChange({
      ...data,
      simulatedLoginDone: true,
      testedRestrictedAction: data.testedRestrictedAction || isDenied,
      checkedActionsByRole: {
        ...checkedMap,
        [activeRole]: nextRoleList,
      },
    });
  };

  const handleTryAllowed = (idx: number, actionName: string) => {
    pushLog(`✅ ALLOWED [${roleInfo.shortLabel}]: Thực hiện hợp lệ "${actionName}".`);
    recordRoleAction(`allowed:${idx}`, false);
  };

  const handleTryRestricted = (idx: number, actionName: string) => {
    pushLog(`⛔ ACCESS DENIED (RBAC) [${roleInfo.shortLabel}]: KHÔNG có quyền "${actionName}". Đã ghi Audit Log.`);
    recordRoleAction(`denied:${idx}`, true);
  };

  const handleLockScreen = () => {
    setHisLocked(true);
    pushLog('🔒 KHÓA MÀN HÌNH (Win + L mô phỏng): Đã che toàn bộ thông tin phiên làm việc.');
    onChange({ ...data, screenLockPracticed: true });
  };

  const handleHisLogout = () => {
    setHisLoggedIn(false);
    setHisLocked(false);
    pushLog(`🚪 ĐĂNG XUẤT AN TOÀN: Phiên vai trò "${roleInfo.shortLabel}" đã được đóng hoàn toàn.`);
    // Pre-select the next incomplete role to make switching effortless
    const nextIncomplete = ROLE_KEYS.find((k) => !roleProgressMap[k].complete && k !== activeRole);
    onChange({
      ...data,
      logoutPracticed: true,
      selectedHisRole: nextIncomplete || activeRole,
    });
  };

  const handleRetryScenarios = () => {
    onChange({
      ...data,
      scenarioAnswers: {},
      scenariosSubmitted: false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {/* Header + 3-Step Sequential Indicator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
            TIẾT 1 • THỰC HÀNH 1 (45–50 PHÚT)
          </span>
          <span className="text-xs font-semibold text-slate-500">Chuẩn đầu ra: CĐR 1</span>
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Sử dụng Phần mềm Y tế An toàn (HIS/EMR &amp; Thiết bị Y sinh)
          </h2>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            <strong>Mục tiêu:</strong> Nhận diện rủi ro khi đăng nhập, sử dụng và rời khỏi phần mềm y tế; áp dụng nguyên tắc tài khoản cá nhân và quyền truy cập tối thiểu (RBAC).
          </p>
        </div>

        {/* Sequential Step Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => goToStep(1)}
            className={`text-left p-3 rounded-xl border text-xs transition cursor-pointer ${
              currentStep === 1
                ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                : allThreeRolesComplete
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:border-emerald-400'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span>Phần 1: Mô phỏng HIS/EMR</span>
              {allThreeRolesComplete && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            </div>
            <div className={`text-[11px] mt-0.5 ${currentStep === 1 ? 'text-blue-100' : 'opacity-75'}`}>
              Kiểm tra 3 vai trò ({completedRolesCount}/3 hoàn tất)
            </div>
          </button>

          <button
            type="button"
            disabled={!allThreeRolesComplete}
            onClick={() => allThreeRolesComplete && goToStep(2)}
            className={`text-left p-3 rounded-xl border text-xs transition ${
              currentStep === 2
                ? 'bg-blue-600 border-blue-600 text-white shadow-xs cursor-pointer'
                : scenariosPassed
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:border-emerald-400 cursor-pointer'
                : allThreeRolesComplete
                ? 'bg-white border-blue-300 text-blue-900 hover:bg-blue-50 cursor-pointer'
                : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span>Phần 2: Tình huống rủi ro (10 câu)</span>
              {!allThreeRolesComplete ? (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              ) : scenariosPassed ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : null}
            </div>
            <div className={`text-[11px] mt-0.5 ${currentStep === 2 ? 'text-blue-100' : 'opacity-75'}`}>
              {!allThreeRolesComplete
                ? 'Hoàn tất Phần 1 để mở khóa'
                : isScenariosSubmitted
                ? `Kết quả: ${correctCount}/${totalScenarios} câu đúng`
                : `Đã chọn ${answeredCount}/${totalScenarios} câu`}
            </div>
          </button>

          <button
            type="button"
            disabled={!scenariosPassed}
            onClick={() => scenariosPassed && goToStep(3)}
            className={`text-left p-3 rounded-xl border text-xs transition ${
              currentStep === 3
                ? 'bg-blue-600 border-blue-600 text-white shadow-xs cursor-pointer'
                : scenariosPassed
                ? 'bg-white border-blue-300 text-blue-900 hover:bg-blue-50 cursor-pointer'
                : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span>Phần 3: Câu hỏi 3.3 &amp; Phiếu TH1</span>
              {!scenariosPassed && <Lock className="w-3.5 h-3.5 shrink-0" />}
            </div>
            <div className={`text-[11px] mt-0.5 ${currentStep === 3 ? 'text-blue-100' : 'opacity-75'}`}>
              {scenariosPassed ? 'Đã mở khóa' : 'Đạt ≥ 5/10 câu ở Phần 2 để mở'}
            </div>
          </button>
        </div>
      </div>

      {/* =====================================================================
          STEP 1: ONLY HIS / EMR SIMULATION APPEARS FIRST
      ===================================================================== */}
      {currentStep === 1 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="bg-[#0b4da2] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Monitor className="w-5 h-5 text-blue-400 shrink-0" />
              <div>
                <div className="font-bold text-sm">
                  MÔ PHỎNG HỆ THỐNG HIS / EMR &amp; PACS BỆNH VIỆN (DEMO AN TOÀN)
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Hãy đăng nhập và kiểm tra đầy đủ tất cả chức năng (Được phép &amp; Bị giới hạn) ở cả 3 vai trò để mở khóa phần Bài tập tình huống.
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {ROLE_KEYS.map((rKey) => {
                const p = roleProgressMap[rKey];
                return (
                  <span
                    key={rKey}
                    className={`px-2.5 py-1 rounded-full font-semibold ${
                      p.complete
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                        : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {HIS_ROLES[rKey].shortLabel}: {p.done}/{p.total} {p.complete ? '✓' : ''}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {!hisLoggedIn ? (
              <form
                onSubmit={handleHisLogin}
                className="max-w-2xl mx-auto bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center gap-2 text-blue-800 font-bold text-sm">
                  <UserCheck className="w-5 h-5" />
                  Màn hình Đăng nhập HIS/EMR Demo (HTTPS + Định danh cá nhân)
                </div>
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Tài khoản cá nhân (Không dùng chung)
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={user.email}
                      className="w-full px-3 py-2 rounded-lg bg-slate-100 border border-slate-300 font-mono text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Mật khẩu Demo (Không ghi giấy/chat)
                    </label>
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
                    Chọn vai trò mô phỏng để đăng nhập &amp; kiểm tra phân quyền (cần hoàn tất cả 3 vai trò):
                  </label>
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    {ROLE_KEYS.map((rKey) => {
                      const p = roleProgressMap[rKey];
                      return (
                        <button
                          key={rKey}
                          type="button"
                          onClick={() => onChange({ ...data, selectedHisRole: rKey })}
                          className={`p-3 rounded-xl border text-left text-xs transition cursor-pointer ${
                            activeRole === rKey
                              ? 'bg-blue-50 border-blue-500 text-blue-950 ring-1 ring-blue-500'
                              : p.complete
                              ? 'bg-emerald-50/60 border-emerald-300 text-emerald-900'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="font-bold flex items-center justify-between gap-1">
                            <span>{HIS_ROLES[rKey].shortLabel}</span>
                            {p.complete && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                          </div>
                          <div className="text-[11px] opacity-75 mt-1">
                            Đã kiểm tra: {p.done}/{p.total} chức năng
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl btn-3d-blue font-semibold text-sm transition cursor-pointer"
                >
                  Đăng nhập phiên HIS/EMR với vai trò "{roleInfo.shortLabel}"
                </button>
              </form>
            ) : hisLocked ? (
              <div className="bg-slate-900 rounded-2xl p-8 text-center text-white space-y-4">
                <div className="w-14 h-14 rounded-full bg-blue-500/20 border border-blue-400/40 flex items-center justify-center mx-auto">
                  <Lock className="w-7 h-7 text-blue-300" />
                </div>
                <h3 className="text-lg font-bold">Màn hình đã được khóa an toàn (Windows + L)</h3>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  Thông tin phiên HIS/EMR của <span className="font-mono text-blue-300">{user.email}</span> đã được ẩn hoàn toàn khi rời khỏi bàn làm việc.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setHisLocked(false);
                    pushLog('🔓 Mở khóa màn hình để tiếp tục phiên làm việc.');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
                >
                  <Unlock className="w-4 h-4" />
                  Mở khóa phiên làm việc
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Active role bar inside HIS demo */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                  <div className="text-xs">
                    <div className="font-bold text-blue-900">
                      Đang đăng nhập: <span className="font-mono">{user.email}</span>
                    </div>
                    <div className="text-blue-700 mt-0.5">
                      Vai trò hiện tại: <strong>{roleInfo.label}</strong> (Đã kiểm tra{' '}
                      <strong>
                        {roleProgressMap[activeRole].done}/{roleProgressMap[activeRole].total}
                      </strong>{' '}
                      chức năng)
                    </div>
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
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl btn-3d-rose text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Đăng xuất / Đổi vai trò
                    </button>
                  </div>
                </div>

                {/* Role completion nudge */}
                {roleProgressMap[activeRole].complete && !allThreeRolesComplete && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      ✓ Bạn đã kiểm tra xong tất cả chức năng của vai trò <strong>{roleInfo.shortLabel}</strong>! Hãy bấm <strong>"Đăng xuất / Đổi vai trò"</strong> để kiểm tra các vai trò còn lại.
                    </span>
                    <button
                      type="button"
                      onClick={handleHisLogout}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shrink-0"
                    >
                      Chuyển vai trò tiếp theo →
                    </button>
                  </div>
                )}

                {/* RBAC interactive buttons */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                    <div className="flex items-center gap-2 font-bold text-emerald-900 text-xs uppercase">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Chức năng ĐƯỢC PHÉP (Bấm kiểm tra từng mục)
                    </div>
                    {roleInfo.allowed.map((act, i) => {
                      const done = checkedMap[activeRole].includes(`allowed:${i}`);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleTryAllowed(i, act)}
                          className={`w-full text-left p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                            done
                              ? 'bg-emerald-100/70 border-emerald-400 text-emerald-950 font-medium'
                              : 'bg-white border-emerald-200 hover:border-emerald-400 text-slate-700'
                          }`}
                        >
                          <span>{act}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                              done
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {done ? 'Đã kiểm tra ✓' : 'Thử mở'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 space-y-2.5">
                    <div className="flex items-center gap-2 font-bold text-rose-900 text-xs uppercase">
                      <ShieldAlert className="w-4 h-4 text-rose-600" />
                      Chức năng BỊ GIỚI HẠN (Bấm kiểm tra khóa RBAC)
                    </div>
                    {roleInfo.denied.map((act, i) => {
                      const done = checkedMap[activeRole].includes(`denied:${i}`);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleTryRestricted(i, act)}
                          className={`w-full text-left p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                            done
                              ? 'bg-rose-100/80 border-rose-400 text-rose-950 font-medium'
                              : 'bg-white border-rose-200 hover:border-rose-400 text-slate-700'
                          }`}
                        >
                          <span>{act}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                              done
                                ? 'bg-rose-600 text-white'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {done ? 'Đã kiểm tra ✓' : 'Kiểm tra khóa'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Audit Log Console */}
            <div className="bg-slate-950 text-slate-200 rounded-xl p-3.5 font-mono text-[11px] space-y-1">
              <div className="text-blue-400 font-bold flex items-center gap-1.5 mb-1">
                <Activity className="w-3.5 h-3.5" />
                HIS/IoMT Security Audit Log (Nhật ký truy vết theo tài khoản cá nhân)
              </div>
              {auditLogs.map((l, idx) => (
                <div key={idx} className="leading-relaxed opacity-90">
                  {l}
                </div>
              ))}
            </div>

            {/* Unlock Button ONLY appears when ALL 3 roles have been completely checked */}
            {allThreeRolesComplete ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-emerald-950">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-extrabold text-sm">
                      Hoàn tất kiểm tra phân quyền trên cả 3 vai trò!
                    </div>
                    <div className="mt-0.5">
                      Bạn đã trải nghiệm đầy đủ quyền được phép và giới hạn của Sinh viên thực tập, Kỹ sư bảo trì và Bác sĩ điều trị.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl btn-3d-blue text-sm font-bold shadow-md shadow-blue-600/20 transition cursor-pointer shrink-0"
                >
                  Chuyển sang Bài tập tình huống nhận diện rủi ro
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600 text-center">
                Hoàn tất kiểm tra đầy đủ tất cả chức năng trong cả 3 vai trò (<strong>Sinh viên thực tập</strong>, <strong>Kỹ sư bảo trì</strong>, <strong>Bác sĩ điều trị</strong>) để mở nút chuyển sang phần <strong>Bài tập tình huống nhận diện rủi ro</strong>.
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          STEP 2: 10 RISK SCENARIOS (Editable until Submit, NO per-question answers revealed, Retry if < 5)
      ===================================================================== */}
      {currentStep === 2 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-600" />
                Bài tập tình huống nhận diện rủi ro ({totalScenarios} tình huống)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sinh viên có thể chọn và thay đổi phương án trả lời trước khi nộp. Khi chọn đủ {totalScenarios} tình huống, nhấn nút <strong>Submit</strong> để hoàn tất và xem tổng số câu trả lời đúng.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Mô phỏng HIS
              </button>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  isScenariosSubmitted
                    ? correctCount >= 5
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                    : allAnswered
                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {isScenariosSubmitted
                  ? `Kết quả: ${correctCount}/${totalScenarios} câu đúng`
                  : `Đã chọn: ${answeredCount}/${totalScenarios} câu`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {TH1_SCENARIOS.map((sc) => {
              const chosen = data.scenarioAnswers[sc.id];
              return (
                <div
                  key={sc.id}
                  className={`p-4 rounded-2xl border space-y-3 transition ${
                    chosen ? 'bg-slate-50 border-blue-200' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{sc.title}</div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{sc.context}</p>
                  </div>

                  {/* NOTE: Intentionally NEVER reveals per-question right/wrong answers even after Submit */}
                  <div className="space-y-2">
                    {sc.options.map((opt) => {
                      const selected = chosen === opt.id;
                      const styleCls = selected
                        ? 'bg-blue-50 border-blue-500 text-blue-950 font-medium ring-1 ring-blue-500'
                        : isScenariosSubmitted
                        ? 'bg-white/60 border-slate-200 text-slate-500'
                        : 'bg-white border-slate-200 hover:border-blue-400 text-slate-700';

                      return (
                        <label
                          key={opt.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs transition ${styleCls} ${
                            isScenariosSubmitted ? 'cursor-not-allowed' : 'cursor-pointer'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`th1_${sc.id}`}
                            checked={selected}
                            disabled={isScenariosSubmitted}
                            onChange={() => {
                              if (isScenariosSubmitted) return;
                              onChange({
                                ...data,
                                scenarioAnswers: { ...data.scenarioAnswers, [sc.id]: opt.id },
                              });
                            }}
                            className="mt-0.5 accent-blue-600 disabled:cursor-not-allowed"
                          />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Submit Bar or Result Summary (NO per-question answers, Retry button if < 5) */}
          {isScenariosSubmitted ? (
            <div
              className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                correctCount >= 5
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-rose-50 border-rose-300 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-3">
                {correctCount >= 5 ? (
                  <ShieldCheck className="w-7 h-7 shrink-0 mt-0.5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-7 h-7 shrink-0 mt-0.5 text-rose-600" />
                )}
                <div>
                  <div className="text-base font-extrabold">
                    Số câu trả lời đúng: {correctCount} / {totalScenarios} câu ({Math.round((correctCount / totalScenarios) * 100)}%)
                  </div>
                  <p className="text-xs opacity-90 mt-1">
                    {correctCount >= 5
                      ? 'Chúc mừng! Bạn đã đạt yêu cầu phần bài tập tình huống nhận diện rủi ro. Hãy tiếp tục sang Câu hỏi kiểm tra (Mục 3.3) và Phiếu kết quả thực hành 1 (Mục 3.4).'
                      : 'Số câu trả lời đúng dưới 5 câu (chưa đạt yêu cầu). Hãy xem kỹ lại từng tình huống và nhấn nút "Thực hiện lại" để cải thiện kết quả.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="text-center px-4 py-2 rounded-xl bg-white/85 border border-black/10">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">Số câu đúng</div>
                  <div
                    className={`text-xl font-extrabold font-mono ${
                      correctCount >= 5 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {correctCount}/{totalScenarios}
                  </div>
                </div>

                {correctCount < 5 ? (
                  <button
                    type="button"
                    onClick={handleRetryScenarios}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-3d-rose text-sm font-bold shadow-sm transition cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Thực hiện lại
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {correctCount < totalScenarios && (
                      <button
                        type="button"
                        onClick={handleRetryScenarios}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl btn-3d-white text-xs font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Làm lại để cải thiện
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => goToStep(3)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-3d-blue text-sm font-bold shadow-sm transition cursor-pointer"
                    >
                      Tiếp tục Mục 3.3 &amp; 3.4
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                {allAnswered ? (
                  <span className="text-blue-800 font-semibold">
                    Bạn đã chọn đủ {totalScenarios}/{totalScenarios} tình huống. Hãy kiểm tra lại các lựa chọn rồi nhấn nút <strong>Submit</strong> để hoàn tất.
                  </span>
                ) : (
                  <span>
                    Còn <strong>{totalScenarios - answeredCount} tình huống</strong> chưa chọn. Hoàn thành đủ {totalScenarios} câu để kích hoạt nút Submit.
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={!allAnswered}
                onClick={() => {
                  if (!allAnswered) return;
                  onChange({ ...data, scenariosSubmitted: true });
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl btn-3d-blue disabled:opacity-50 text-sm font-bold shadow-sm transition cursor-pointer disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-4 h-4" />
                Submit bài tình huống
              </button>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          STEP 3: SECTION 3.3 QUICK QUESTIONS & SECTION 3.4 WORKSHEET
      ===================================================================== */}
      {currentStep === 3 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay lại kết quả 10 tình huống
            </button>
            <span className="text-xs font-semibold text-emerald-700">
              Đã hoàn thành Mô phỏng HIS (3/3 vai trò) &amp; Tình huống ({correctCount}/{totalScenarios} câu đúng)
            </span>
          </div>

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
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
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
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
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
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            {/* Phiếu kết quả TH1 (Section 3.4) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Ba nguy cơ an toàn phát hiện được trong TH1:
                </label>
                <div className="grid sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Nguy cơ 1</label>
                    <input
                      type="text"
                      value={data.worksheet.risk1}
                      onChange={(e) =>
                        onChange({ ...data, worksheet: { ...data.worksheet, risk1: e.target.value } })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Nguy cơ 2</label>
                    <input
                      type="text"
                      value={data.worksheet.risk2}
                      onChange={(e) =>
                        onChange({ ...data, worksheet: { ...data.worksheet, risk2: e.target.value } })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Nguy cơ 3</label>
                    <input
                      type="text"
                      value={data.worksheet.risk3}
                      onChange={(e) =>
                        onChange({ ...data, worksheet: { ...data.worksheet, risk3: e.target.value } })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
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
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onNextTab}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-3d-blue text-sm font-semibold shadow-sm cursor-pointer"
                >
                  Chuyển sang Tiết 2 (TH2)
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
