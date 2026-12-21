import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Mail,
  Paperclip,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { TH3_EMAILS } from '../../data/curriculum';
import type { EmailAnalysisRow, TH3Data } from '../../types/lab';
import { evaluatePasswordStrength } from '../../utils/crypto';

interface LabTH3Props {
  data: TH3Data;
  onChange: (next: TH3Data) => void;
  onNextTab: () => void;
}

function generateTotpCode(step: number): string {
  // Deterministic 6-digit demo TOTP code that rotates every 30 seconds
  const val = Math.abs((step * 2654435761) % 1000000);
  return String(val).padStart(6, '0');
}

export const LabTH3: React.FC<LabTH3Props> = ({ data, onChange, onNextTab }) => {
  const [selectedEmailId, setSelectedEmailId] = useState<'emailA' | 'emailB' | 'emailC'>('emailA');
  const [testPassphrase, setTestPassphrase] = useState('');
  const [tick, setTick] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const id = window.setInterval(() => setTick(Math.floor(Date.now() / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);

  const totpStep = Math.floor(tick / 30);
  const totpRemaining = 30 - (tick % 30);
  const totpCode = generateTotpCode(totpStep);

  const activeEmail = TH3_EMAILS.find((e) => e.id === selectedEmailId)!;
  const pickedFlags = data.inspectedFlags[selectedEmailId] || [];
  const verdict = data.emailVerdicts[selectedEmailId] || '';

  const toggleFlag = (flagId: string) => {
    const cur = data.inspectedFlags[selectedEmailId] || [];
    const next = cur.includes(flagId) ? cur.filter((x) => x !== flagId) : [...cur, flagId];
    onChange({
      ...data,
      inspectedFlags: { ...data.inspectedFlags, [selectedEmailId]: next },
    });
  };

  const setVerdict = (v: 'phishing' | 'verify_official' | 'safe') => {
    onChange({
      ...data,
      emailVerdicts: { ...data.emailVerdicts, [selectedEmailId]: v },
    });
  };

  const updateWorksheet = (
    emailKey: 'emailA' | 'emailB' | 'emailC',
    field: keyof EmailAnalysisRow,
    value: string
  ) => {
    onChange({
      ...data,
      worksheet: {
        ...data.worksheet,
        [emailKey]: { ...data.worksheet[emailKey], [field]: value },
      },
    });
  };

  const passStrength = evaluatePasswordStrength(testPassphrase);

  const handlePassphraseChange = (val: string) => {
    setTestPassphrase(val);
    const st = evaluatePasswordStrength(val);
    if (st.score >= 80 && val.length >= 12) {
      if (!data.passphraseTestPassed || data.passphraseScore < st.score) {
        onChange({ ...data, passphraseTestPassed: true, passphraseScore: st.score });
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold">
            TIẾT 3 • THỰC HÀNH 3 (45–50 PHÚT)
          </span>
          <span className="text-xs font-semibold text-slate-500">Chuẩn đầu ra: CĐR 3</span>
        </div>
        <h2 className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900">
          Nhận diện &amp; Phòng chống Tấn công Mạng Y tế (Phishing, Cụm mật khẩu &amp; MFA)
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          <strong>Mục tiêu:</strong> Phát hiện dấu hiệu email lừa đảo (phishing) ở chế độ văn bản an toàn mà KHÔNG mở liên kết/tệp đính kèm; biết cách xác minh qua kênh chính thức; thực hành tạo cụm mật khẩu mạnh và bảo vệ mã OTP/MFA.
        </p>
      </div>

      {/* Safe Email Sandbox */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-teal-400" />
            <span className="font-bold text-sm">HỘP THƯ PHÂN TÍCH AN TOÀN (CHẾ ĐỘ VĂN BẢN — LINK ĐÃ VÔ HIỆU HÓA)</span>
          </div>
          <span className="text-[11px] text-amber-300 font-medium">
            Tên miền .example chỉ dùng minh họa, tuyệt đối không mở link ngoài đời thực!
          </span>
        </div>

        <div className="grid lg:grid-cols-12">
          {/* Email Inbox Sidebar */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50 p-3 space-y-2">
            {TH3_EMAILS.map((em) => {
              const active = em.id === selectedEmailId;
              const v = data.emailVerdicts[em.id];
              return (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => setSelectedEmailId(em.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition cursor-pointer ${
                    active
                      ? 'bg-white border-teal-500 ring-1 ring-teal-500 shadow-xs'
                      : 'bg-white/70 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-teal-800">{em.code}</span>
                    {v && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          v === em.correctVerdict
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {v === em.correctVerdict ? 'Kết luận đúng' : 'Cần xem lại'}
                      </span>
                    )}
                  </div>
                  <div className="font-semibold text-xs text-slate-900 mt-1 line-clamp-1">{em.subject}</div>
                  <div className="font-mono text-[11px] text-slate-500 truncate mt-0.5">{em.from}</div>
                  <div className="text-[10px] text-slate-400 mt-1">{em.label}</div>
                </button>
              );
            })}
          </div>

          {/* Email Reader + Red-Flag Inspector */}
          <div className="lg:col-span-8 p-5 space-y-4">
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap justify-between gap-2 border-b border-slate-200 pb-2.5">
                <div>
                  <div className="text-sm font-bold text-slate-900">{activeEmail.subject}</div>
                  <div className="mt-1 text-slate-600">
                    Từ: <span className="font-mono font-semibold text-slate-900 bg-amber-100/70 px-1.5 py-0.5 rounded">{activeEmail.from}</span>
                  </div>
                  <div className="text-slate-500 mt-0.5">Đến: {activeEmail.to}</div>
                </div>
                <span className="text-[11px] text-slate-400">{activeEmail.date}</span>
              </div>

              <div className="space-y-2 text-slate-800 leading-relaxed pt-1">
                {activeEmail.bodyParagraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>

              {activeEmail.fakeLink && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-dashed border-rose-300 font-mono text-[11px] text-rose-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{activeEmail.fakeLink}</span>
                </div>
              )}

              {activeEmail.attachment && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-dashed border-rose-300 font-mono text-[11px] text-rose-800 flex items-center gap-2">
                  <Paperclip className="w-4 h-4 shrink-0" />
                  <span>Tệp đính kèm: {activeEmail.attachment}</span>
                </div>
              )}
            </div>

            {/* Interactive Red-Flag Checklist */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-800">
                Bước 1: Đánh dấu các dấu hiệu cần cảnh giác trong {activeEmail.code}:
              </div>
              <div className="space-y-1.5">
                {activeEmail.redFlags.map((flag) => {
                  const checked = pickedFlags.includes(flag.id);
                  return (
                    <label
                      key={flag.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                        checked
                          ? flag.isActualFlag
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                            : 'bg-amber-50 border-amber-300 text-amber-950'
                          : 'bg-white border-slate-200 hover:border-teal-300 text-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFlag(flag.id)}
                        className="mt-0.5 accent-teal-600"
                      />
                      <div>
                        <div className="font-medium">{flag.text}</div>
                        {checked && <div className="text-[11px] opacity-80 mt-0.5">→ {flag.hint}</div>}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Verdict selector */}
            <div className="space-y-2 pt-1">
              <div className="text-xs font-bold text-slate-800">
                Bước 2: Kết luận &amp; Hành động an toàn với {activeEmail.code}:
              </div>
              <div className="grid sm:grid-cols-3 gap-2">
                {[
                  { id: 'phishing' as const, label: 'Phishing / Mạo danh — Không bấm link, báo IT ngay' },
                  { id: 'verify_official' as const, label: 'Có thể hợp lệ — Vẫn phải xác minh qua kênh IT độc lập' },
                  { id: 'safe' as const, label: 'Hoàn toàn an toàn — Làm theo hướng dẫn ngay' },
                ].map((vOpt) => (
                  <button
                    key={vOpt.id}
                    type="button"
                    onClick={() => setVerdict(vOpt.id)}
                    className={`p-2.5 rounded-xl border text-left text-xs font-medium transition cursor-pointer ${
                      verdict === vOpt.id
                        ? vOpt.id === activeEmail.correctVerdict
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-1 ring-emerald-500'
                          : 'bg-rose-50 border-rose-400 text-rose-900 ring-1 ring-rose-400'
                        : 'bg-white border-slate-200 hover:border-teal-300 text-slate-700'
                    }`}
                  >
                    {vOpt.label}
                  </button>
                ))}
              </div>
              {verdict && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                    verdict === activeEmail.correctVerdict
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border border-rose-200 text-rose-900'
                  }`}
                >
                  {verdict === activeEmail.correctVerdict ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <span>{activeEmail.expertSummary}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section 5.3: Passphrase Lab & MFA/OTP Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Passphrase Lab */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-teal-600" />
              Thực hành tạo Cụm mật khẩu mạnh (Mục 5.3)
            </h3>
            {data.passphraseTestPassed && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                Đạt chuẩn ✓
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600">
            Thử tạo một cụm mật khẩu dài (≥12 ký tự, duy nhất, không dùng mật khẩu thật của bạn). Trình kiểm tra chạy hoàn toàn cục bộ, không lưu chuỗi thử nghiệm.
          </p>
          <input
            type="text"
            value={testPassphrase}
            onChange={(e) => handlePassphraseChange(e.target.value)}
            placeholder="Ví dụ: CanTho-YSiNh#AnToan2026!"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-teal-500 outline-none"
          />
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Độ mạnh &amp; Entropy:</span>
              <span className="font-bold text-slate-800">
                {testPassphrase ? `${passStrength.label} (${passStrength.entropyBits} bits)` : 'Chưa nhập'}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  passStrength.score >= 80
                    ? 'bg-emerald-500'
                    : passStrength.score >= 50
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${passStrength.score}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Mục tiêu: Đạt điểm ≥ 80 và độ dài ≥ 12 ký tự (kết hợp cụm từ dễ nhớ + số + ký tự đặc biệt; không dùng lại giữa các dịch vụ).
            </p>
          </div>

          <div className="pt-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mô tả cách bật Xác thực đa yếu tố (MFA) trên tài khoản demo:
            </label>
            <textarea
              rows={2}
              value={data.mfaDescription}
              onChange={(e) => onChange({ ...data, mfaDescription: e.target.value })}
              placeholder="Vào Cài đặt bảo mật → Bật 2FA/MFA → Quét mã QR bằng ứng dụng Authenticator → Lưu mã dự phòng an toàn..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        {/* MFA Simulator + OTP Trap */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-teal-600" />
              Mô phỏng Ứng dụng MFA (TOTP) &amp; Bảo vệ OTP
            </h3>
            <button
              type="button"
              onClick={() => onChange({ ...data, mfaEnabledDemo: !data.mfaEnabledDemo })}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                data.mfaEnabledDemo
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 text-slate-700 hover:bg-teal-600 hover:text-white'
              }`}
            >
              {data.mfaEnabledDemo ? 'MFA: ĐANG BẬT ✓' : 'Bật MFA Demo'}
            </button>
          </div>

          {data.mfaEnabledDemo ? (
            <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="text-[11px] text-teal-300 font-semibold">CTUMP-HIS Authenticator (Demo)</div>
                <div className="font-mono text-2xl font-extrabold tracking-widest mt-1">
                  {totpCode.slice(0, 3)} {totpCode.slice(3)}
                </div>
              </div>
              <div className="text-right">
                <div className="inline-flex items-center gap-1 text-xs text-slate-300">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '4s' }} />
                  Đổi sau <span className="font-mono font-bold text-teal-300">{totpRemaining}s</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-1">Không bao giờ đọc mã này cho người khác</div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-xs text-slate-500 text-center">
              Bấm <strong>"Bật MFA Demo"</strong> để trải nghiệm mã xác thực 6 chữ số thay đổi mỗi 30 giây.
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <PhoneCall className="w-4 h-4 text-amber-700" />
              Tình huống bẫy OTP: Một người gọi điện tự xưng là "Nhân viên IT bệnh viện" yêu cầu bạn đọc mã OTP 6 chữ số vừa hiện để "sửa lỗi khóa tài khoản". Bạn làm gì?
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...data, otpTrapAnswer: 'give_otp' })}
                className={`p-2 rounded-lg border text-left text-xs cursor-pointer ${
                  data.otpTrapAnswer === 'give_otp'
                    ? 'bg-rose-100 border-rose-400 text-rose-900 font-semibold'
                    : 'bg-white border-amber-200 text-slate-700'
                }`}
              >
                Đọc ngay mã OTP để IT hỗ trợ kịp giờ thực tập.
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...data, otpTrapAnswer: 'refuse_and_report' })}
                className={`p-2 rounded-lg border text-left text-xs cursor-pointer ${
                  data.otpTrapAnswer === 'refuse_and_report'
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-900 font-semibold'
                    : 'bg-white border-amber-200 text-slate-700'
                }`}
              >
                Từ chối tuyệt đối — Không cấp OTP cho bất kỳ ai, cúp máy và xác minh qua kênh IT chính thức.
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nguyên tắc bảo vệ mã OTP của nhóm:
            </label>
            <input
              type="text"
              value={data.otpRuleText}
              onChange={(e) => onChange({ ...data, otpRuleText: e.target.value })}
              placeholder="Không cung cấp mã OTP cho bất kỳ ai, kể cả người tự xưng là nhân viên IT..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>
      </div>

      {/* Section 5.4: Phiếu phân tích email */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-teal-600" />
          Phiếu Phân tích Email Mô phỏng (Mục 5.4 — Chuẩn giáo trình + Email C)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border border-slate-200">
            <thead className="bg-slate-100 text-slate-700 font-bold">
              <tr>
                <th className="p-2.5 w-48">Tiêu chí</th>
                <th className="p-2.5">Email A (KHẨN: Khóa TK)</th>
                <th className="p-2.5">Email B (Thông báo bảo trì)</th>
                <th className="p-2.5">Email C (Firmware Monitor)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(
                [
                  ['senderTrustworthy', 'Địa chỉ người gửi có đáng tin?'],
                  ['createsUrgency', 'Có tạo áp lực / thúc giục?'],
                  ['asksPasswordOrOtp', 'Có yêu cầu mật khẩu / OTP?'],
                  ['suspiciousLinkOrAttachment', 'Có liên kết / tệp cần cảnh giác?'],
                  ['safeAction', 'Hành động an toàn đề xuất'],
                ] as [keyof EmailAnalysisRow, string][]
              ).map(([field, label]) => (
                <tr key={field}>
                  <td className="p-2.5 font-semibold text-slate-800 bg-slate-50">{label}</td>
                  {(['emailA', 'emailB', 'emailC'] as const).map((eKey) => (
                    <td key={eKey} className="p-2">
                      <input
                        type="text"
                        value={data.worksheet[eKey][field]}
                        onChange={(e) => updateWorksheet(eKey, field, e.target.value)}
                        placeholder="Nhập nhận xét..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onNextTab}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
          >
            Chuyển sang Tiết 4 (TH4)
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
