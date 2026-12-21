import React, { useState } from 'react';
import {
  AlertOctagon,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ClipboardList,
  Globe,
  Lock,
  Network,
  ShieldAlert,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  TH4_NETWORK_QUIZ,
  TH4_RANSOMWARE_STEPS,
  TH4_WIFI_NETWORKS,
} from '../../data/curriculum';
import type { TH4Data } from '../../types/lab';

interface LabTH4Props {
  data: TH4Data;
  onChange: (next: TH4Data) => void;
  onNextTab: () => void;
}

export const LabTH4: React.FC<LabTH4Props> = ({ data, onChange, onNextTab }) => {
  const [showWinNetPanel, setShowWinNetPanel] = useState(data.checkedWindowsNetwork);

  const selectedWifi = TH4_WIFI_NETWORKS.find((w) => w.id === data.selectedWifiId);

  const moveStep = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= data.orderedSteps.length) return;
    const next = [...data.orderedSteps];
    [next[idx], next[target]] = [next[target], next[idx]];
    const correctIds = TH4_RANSOMWARE_STEPS.map((s) => s.id);
    const verified = next.every((id, i) => id === correctIds[i]);
    onChange({ ...data, orderedSteps: next, stepsOrderVerified: verified });
  };

  const correctStepIds = TH4_RANSOMWARE_STEPS.map((s) => s.id);
  const isOrderCorrect =
    data.orderedSteps.length === correctStepIds.length &&
    data.orderedSteps.every((id, idx) => id === correctStepIds[idx]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold">
            TIẾT 4 • THỰC HÀNH 4 (45–50 PHÚT)
          </span>
          <span className="text-xs font-semibold text-slate-500">Chuẩn đầu ra: CĐR 4</span>
        </div>
        <h2 className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900">
          An toàn Kết nối Mạng &amp; Xử lý Sự cố (Wi-Fi/VLAN IoMT &amp; Ransomware)
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          <strong>Mục tiêu:</strong> Nhận diện rủi ro khi kết nối mạng (Wi-Fi công cộng, điểm phát giả mạo Evil Twin, phân tách VLAN cho thiết bị y tế); thực hiện kiểm tra cơ bản không can thiệp trái phép; đề xuất quy trình 5 bước ứng phó ban đầu khi nghi ngờ ransomware.
        </p>
      </div>

      {/* Part A: Network & Wi-Fi Safety Simulator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Wifi className="w-5 h-5 text-teal-600" />
            Phần A — An toàn kết nối mạng &amp; Phân tách mạng Thiết bị Y tế (Mục 6.1)
          </h3>
          <button
            type="button"
            onClick={() => {
              setShowWinNetPanel(true);
              onChange({ ...data, checkedWindowsNetwork: true });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Network className="w-3.5 h-3.5 text-teal-400" />
            Mở mô phỏng Windows Settings → Network &amp; Internet
          </button>
        </div>

        {showWinNetPanel && (
          <div className="p-4 rounded-2xl bg-slate-900 text-slate-100 text-xs space-y-2 border border-slate-700">
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <div className="flex items-center gap-2 font-bold text-teal-300">
                <Globe className="w-4 h-4" />
                Windows Settings → Network &amp; Internet (Chế độ chỉ quan sát — Không tự ý đổi cấu hình)
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">
                Đã kiểm tra trạng thái ✓
              </span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3 pt-1 font-mono text-[11px]">
              <div className="p-2.5 rounded-lg bg-white/5">
                <div className="text-slate-400">Adapter</div>
                <div className="text-white font-semibold mt-0.5">Ethernet / Wi-Fi Lab</div>
              </div>
              <div className="p-2.5 rounded-lg bg-white/5">
                <div className="text-slate-400">Network Profile</div>
                <div className="text-emerald-300 font-semibold mt-0.5">Domain / Private (Managed)</div>
              </div>
              <div className="p-2.5 rounded-lg bg-white/5">
                <div className="text-slate-400">Firewall &amp; Protection</div>
                <div className="text-emerald-300 font-semibold mt-0.5">Active (Không được tắt)</div>
              </div>
            </div>
          </div>
        )}

        <div>
          <p className="text-xs font-semibold text-slate-700 mb-2.5">
            Chọn mạng Wi-Fi AN TOÀN được phê duyệt để thực hành tại bệnh viện (quan sát kỹ tên SSID, chuẩn bảo mật và VLAN):
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {TH4_WIFI_NETWORKS.map((net) => {
              const picked = data.selectedWifiId === net.id;
              return (
                <button
                  key={net.id}
                  type="button"
                  onClick={() => onChange({ ...data, selectedWifiId: net.id })}
                  className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                    picked
                      ? net.isSafe
                        ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                        : 'bg-rose-50 border-rose-400 ring-1 ring-rose-400'
                      : 'bg-slate-50 border-slate-200 hover:border-teal-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {net.security.includes('Open') ? (
                        <WifiOff className="w-4 h-4 text-rose-500" />
                      ) : (
                        <Lock className="w-4 h-4 text-teal-600" />
                      )}
                      <span className="font-mono font-bold text-xs text-slate-900">{net.ssid}</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">Tín hiệu {net.signal}%</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                      {net.security}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-500">
                      {net.vlan}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          {selectedWifi && (
            <div
              className={`mt-3 p-3.5 rounded-xl text-xs flex items-start gap-2 border ${
                selectedWifi.isSafe
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {selectedWifi.isSafe ? (
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>
                <strong>{selectedWifi.ssid}:</strong> {selectedWifi.note}
              </span>
            </div>
          )}
        </div>

        {/* Network safety quizzes */}
        <div className="grid md:grid-cols-2 gap-4 pt-2">
          {TH4_NETWORK_QUIZ.map((q) => {
            const ans = data.networkQuizAnswers[q.id];
            return (
              <div key={q.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="text-xs font-bold text-slate-900">{q.question}</div>
                <div className="space-y-1.5">
                  {q.options.map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex items-start gap-2 p-2 rounded-lg border text-xs cursor-pointer ${
                        ans === opt.id
                          ? opt.id === q.correct
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                            : 'bg-rose-50 border-rose-400 text-rose-950'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`th4_${q.id}`}
                        checked={ans === opt.id}
                        onChange={() =>
                          onChange({
                            ...data,
                            networkQuizAnswers: { ...data.networkQuizAnswers, [q.id]: opt.id },
                          })
                        }
                        className="mt-0.5 accent-teal-600"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Part B: Ransomware Simulation + 5-Step Ordering */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <AlertOctagon className="w-5 h-5 text-rose-600" />
          Phần B — Tình huống mô phỏng nghi ngờ Ransomware tại Khoa Khám bệnh / PACS (Mục 6.2 &amp; 6.3)
        </h3>

        {/* Mock Ransomware Alert Screen */}
        <div className="rounded-2xl bg-gradient-to-br from-rose-950 via-red-900 to-slate-950 text-white p-5 border-2 border-rose-500/50 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold">
              MÀN HÌNH MÔ PHỎNG GIÁO DỤC — AN TOÀN 100%
            </span>
            <span className="font-mono text-xs text-rose-200">Trạm: PACS-KHAMBENH-02</span>
          </div>

          <div className="font-mono text-xs sm:text-sm bg-black/40 p-4 rounded-xl border border-rose-400/30 space-y-1.5">
            <div className="text-rose-300 font-bold text-sm">
              ⚠ CẢNH BÁO MÔ PHỎNG: CÁC TỆP TÀI LIỆU ĐÃ BỊ MÃ HÓA (.locked)
            </div>
            <p className="text-rose-100/90">
              Không thể mở tệp <span className="underline">BaoCao_KhamBenh.docx</span> và <span className="underline">DICOM_Cache.dat</span>. Thông báo yêu cầu chuyển tiền điện tử trong 24 giờ để nhận khóa giải mã.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-rose-100">
              Bạn đang ngồi tại trạm máy này. Hãy chọn phản ứng ban đầu ĐÚNG NHẤT:
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              {[
                {
                  id: 'usb_copy',
                  label: 'Cắm USB cá nhân vào chép nhanh các tệp chưa bị khóa ra máy khác.',
                  ok: false,
                },
                {
                  id: 'pay_or_tool',
                  label: 'Tải phần mềm giải mã miễn phí trên mạng hoặc báo kế toán chuyển tiền chuộc.',
                  ok: false,
                },
                {
                  id: 'delete_and_reboot',
                  label: 'Tự ý xóa các tệp lạ, xóa nhật ký rồi rút phích điện tắt máy ngay lập tức.',
                  ok: false,
                },
                {
                  id: 'stop_report_preserve',
                  label: 'Dừng thao tác ngay, KHÔNG mở thêm tệp/KHÔNG cắm USB, ghi nhận thông tin và báo ngay cho bộ phận IT & người phụ trách.',
                  ok: true,
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...data, ransomwareReactionChoice: opt.id })}
                  className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                    data.ransomwareReactionChoice === opt.id
                      ? opt.ok
                        ? 'bg-emerald-600 border-emerald-300 text-white font-semibold'
                        : 'bg-rose-700 border-amber-300 text-white font-semibold'
                      : 'bg-white/10 border-white/20 hover:bg-white/20 text-white/95'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {data.ransomwareReactionChoice && (
              <div
                className={`p-3 rounded-xl text-xs ${
                  data.ransomwareReactionChoice === 'stop_report_preserve'
                    ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-100'
                    : 'bg-amber-500/20 border border-amber-400/40 text-amber-100'
                }`}
              >
                {data.ransomwareReactionChoice === 'stop_report_preserve'
                  ? 'Chính xác! Dừng thao tác, báo IT ngay, cô lập theo hướng dẫn và bảo toàn dấu vết là nguyên tắc vàng để ngăn mã độc lây lan sang máy chủ HIS/PACS và thiết bị y tế.'
                  : 'Nguy hiểm! Cắm USB làm lây lan mã độc; tự xóa nhật ký/tắt máy làm mất chứng cứ điều tra; tuyệt đối không trả tiền chuộc hay chạy công cụ không kiểm chứng.'}
              </div>
            )}
          </div>
        </div>

        {/* 5-Step Ordering Interactive Exercise */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">
                Thực hành sắp xếp Quy trình 5 bước Ứng phó ban đầu theo đúng thứ tự (Mục 6.3)
              </h4>
              <p className="text-xs text-slate-500">
                Dùng nút mũi tên Lên / Xuống để sắp xếp 5 bước từ 1 đến 5.
              </p>
            </div>
            {isOrderCorrect ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                Thứ tự chính xác 5/5!
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                Chưa đúng thứ tự — Hãy sắp xếp lại
              </span>
            )}
          </div>

          <div className="space-y-2">
            {data.orderedSteps.map((stepId, idx) => {
              const step = TH4_RANSOMWARE_STEPS.find((s) => s.id === stepId)!;
              const rightPos = step.order === idx + 1;
              return (
                <div
                  key={step.id}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition ${
                    rightPos
                      ? 'bg-emerald-50/70 border-emerald-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-900 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="text-xs">
                      <div className="font-bold text-slate-900">{step.title.replace(/^\d+\.\s*/, '')}</div>
                      <div className="text-slate-700 mt-0.5">
                        <span className="font-semibold text-emerald-700">Nên làm:</span> {step.doText}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        <span className="font-semibold text-rose-700">Không nên:</span> {step.dontText}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveStep(idx, -1)}
                      className="p-1.5 rounded-lg bg-white border border-slate-300 hover:border-teal-500 disabled:opacity-30 cursor-pointer"
                      title="Đưa lên"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === data.orderedSteps.length - 1}
                      onClick={() => moveStep(idx, 1)}
                      className="p-1.5 rounded-lg bg-white border border-slate-300 hover:border-teal-500 disabled:opacity-30 cursor-pointer"
                      title="Đưa xuống"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 6.4: Phiếu báo cáo sự cố mô phỏng */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-teal-600" />
          Phiếu Báo cáo Sự cố Mô phỏng (Mục 6.4 — Bắt buộc hoàn thành)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">1. Thời điểm phát hiện</label>
            <input
              type="text"
              value={data.incidentReport.detectedTime}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, detectedTime: e.target.value },
                })
              }
              placeholder="Ví dụ: 10:15 ngày 21/12/2026"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">2. Thiết bị / Khu vực (mô phỏng)</label>
            <input
              type="text"
              value={data.incidentReport.deviceLocation}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, deviceLocation: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">3. Biểu hiện quan sát được</label>
            <textarea
              rows={2}
              value={data.incidentReport.observedSymptoms}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, observedSymptoms: e.target.value },
                })
              }
              placeholder="Tệp bị đổi đuôi .locked, không mở được tài liệu, hiện bảng đòi tiền chuộc..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">4. Hoạt động gần nhất trước sự cố</label>
            <textarea
              rows={2}
              value={data.incidentReport.lastActivity}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, lastActivity: e.target.value },
                })
              }
              placeholder="Ghi nhận ứng dụng/tệp/trang web vừa thao tác trước khi cảnh báo xuất hiện..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">5. Người / Bộ phận cần thông báo</label>
            <input
              type="text"
              value={data.incidentReport.notifyWho}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, notifyWho: e.target.value },
                })
              }
              placeholder="Phòng IT / An toàn thông tin, Phòng Vật tư-TTBYT, Giảng viên / Trưởng khoa..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">6. Hành động đã thực hiện</label>
            <input
              type="text"
              value={data.incidentReport.actionsTaken}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, actionsTaken: e.target.value },
                })
              }
              placeholder="Dừng thao tác, ghi nhận thời gian/màn hình, báo ngay IT và chờ hướng dẫn cô lập..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">7. Hành động cần tránh tuyệt đối</label>
            <input
              type="text"
              value={data.incidentReport.actionsAvoided}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, actionsAvoided: e.target.value },
                })
              }
              placeholder="Không cắm USB, không tự xóa nhật ký/tệp, không tắt nguồn đột ngột khi chưa có lệnh IT, không trả tiền chuộc..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onNextTab}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
          >
            Chuyển sang Tiết 5 (TH5 — Tổng kết &amp; Vận dụng)
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
