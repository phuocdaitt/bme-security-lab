import React, { useState } from 'react';
import {
  AlertOctagon,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ClipboardList,
  Globe,
  GripVertical,
  Network,
  Wifi,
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
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const reorderSteps = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= data.orderedSteps.length) return;
    const next = [...data.orderedSteps];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    const correctIds = TH4_RANSOMWARE_STEPS.map((s) => s.id);
    const verified = next.every((id, i) => id === correctIds[i]);
    onChange({ ...data, orderedSteps: next, stepsOrderVerified: verified });
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    reorderSteps(idx, idx + dir);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
            TIẾT 4 • THỰC HÀNH 4
          </span>
          <span className="text-xs font-semibold text-slate-500">Chuẩn đầu ra: CĐR 4</span>
        </div>
        <h2 className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900">
          An toàn Kết nối Mạng &amp; Xử lý Sự cố
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Nhận diện rủi ro kết nối mạng Wi-Fi/VLAN thiết bị y tế và thực hành quy trình 5 bước ứng phó sự cố ransomware.
        </p>
      </div>

      {/* Part A: Network & Wi-Fi Safety Simulator (NO hints, NO right/wrong color cues) */}
      <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Wifi className="w-5 h-5 text-blue-600" />
            Phần A — An toàn kết nối mạng (Mục 6.1)
          </h3>
          <button
            type="button"
            onClick={() => {
              setShowWinNetPanel(true);
              onChange({ ...data, checkedWindowsNetwork: true });
            }}
            className="btn-3d-blue inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            <Network className="w-3.5 h-3.5" />
            Windows Settings → Network &amp; Internet
          </button>
        </div>

        {showWinNetPanel && (
          <div className="p-4 rounded-2xl bg-[#0b4da2] text-white text-xs space-y-2 border border-blue-700">
            <div className="flex items-center justify-between border-b border-white/20 pb-2">
              <div className="flex items-center gap-2 font-bold text-sky-100">
                <Globe className="w-4 h-4" />
                Windows Settings → Network &amp; Internet (Chế độ chỉ quan sát)
              </div>
              <span className="px-2 py-0.5 rounded bg-white/15 text-sky-100 text-[10px] font-semibold">
                Đã kiểm tra ✓
              </span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3 pt-1 font-mono text-[11px]">
              <div className="p-2.5 rounded-lg bg-white/10">
                <div className="text-blue-200">Adapter</div>
                <div className="text-white font-semibold mt-0.5">Ethernet / Wi-Fi Lab</div>
              </div>
              <div className="p-2.5 rounded-lg bg-white/10">
                <div className="text-blue-200">Network Profile</div>
                <div className="text-white font-semibold mt-0.5">Domain / Private (Managed)</div>
              </div>
              <div className="p-2.5 rounded-lg bg-white/10">
                <div className="text-blue-200">Firewall &amp; Protection</div>
                <div className="text-white font-semibold mt-0.5">Active</div>
              </div>
            </div>
          </div>
        )}

        {/* Wi-Fi Model Selection — Neutral selection only, zero hints or right/wrong colors */}
        <div>
          <p className="text-xs font-bold text-slate-700 mb-2.5">
            Chọn mạng Wi-Fi an toàn được phê duyệt để thực hành tại bệnh viện:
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
                      ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-500/40'
                      : 'bg-slate-50 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Wifi className={`w-4 h-4 ${picked ? 'text-blue-600' : 'text-slate-500'}`} />
                      <span className="font-mono font-bold text-xs text-slate-900">{net.ssid}</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">{net.signal}%</span>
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
        </div>

        {/* Network safety quizzes — Neutral selection only, zero right/wrong colors */}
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
                      className={`flex items-start gap-2 p-2.5 rounded-lg border text-xs cursor-pointer transition ${
                        ans === opt.id
                          ? 'bg-blue-50 border-blue-500 text-blue-950 font-medium ring-1 ring-blue-500/40'
                          : 'bg-white border-slate-200 hover:border-blue-300 text-slate-700'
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
                        className="mt-0.5 accent-blue-600"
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

      {/* Part B: Ransomware Simulation + 5-Step Ordering (NO hints or right/wrong colors) */}
      <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 space-y-5 shadow-xs">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <AlertOctagon className="w-5 h-5 text-rose-600" />
          Phần B — Tình huống mô phỏng nghi ngờ Ransomware (Mục 6.2 &amp; 6.3)
        </h3>

        {/* Mock Ransomware Alert Screen */}
        <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-[#0f2952] to-slate-950 text-white p-5 border border-blue-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold">
              MÀN HÌNH MÔ PHỎNG GIÁO DỤC
            </span>
            <span className="font-mono text-xs text-blue-200">Trạm: PACS-KHAMBENH-02</span>
          </div>

          <div className="font-mono text-xs sm:text-sm bg-black/35 p-4 rounded-xl border border-rose-400/40 space-y-1.5">
            <div className="text-rose-300 font-bold text-sm">
              ⚠ CẢNH BÁO MÔ PHỎNG: CÁC TỆP TÀI LIỆU ĐÃ BỊ MÃ HÓA (.locked)
            </div>
            <p className="text-slate-200">
              Không thể mở tệp <span className="underline">BaoCao_KhamBenh.docx</span> và{' '}
              <span className="underline">DICOM_Cache.dat</span>. Thông báo yêu cầu chuyển tiền điện tử trong 24 giờ để nhận khóa giải mã.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-blue-100">
              Chọn phản ứng ban đầu phù hợp nhất:
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              {[
                {
                  id: 'usb_copy',
                  label: 'Cắm USB cá nhân vào chép nhanh các tệp chưa bị khóa ra máy khác.',
                },
                {
                  id: 'pay_or_tool',
                  label: 'Tải phần mềm giải mã miễn phí trên mạng hoặc báo kế toán chuyển tiền chuộc.',
                },
                {
                  id: 'delete_and_reboot',
                  label: 'Tự ý xóa các tệp lạ, xóa nhật ký rồi rút phích điện tắt máy ngay lập tức.',
                },
                {
                  id: 'stop_report_preserve',
                  label: 'Dừng thao tác ngay, không mở thêm tệp/không cắm USB, ghi nhận thông tin và báo ngay cho bộ phận IT & người phụ trách.',
                },
              ].map((opt) => {
                const picked = data.ransomwareReactionChoice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...data, ransomwareReactionChoice: opt.id })}
                    className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                      picked
                        ? 'bg-blue-600 border-sky-300 text-white font-semibold ring-2 ring-sky-300/50'
                        : 'bg-white/10 border-white/20 hover:bg-white/20 text-white/95'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 5-Step Ordering Interactive Exercise — Supports Mouse Drag & Drop + Arrow buttons */}
        <div className="space-y-3">
          <div>
            <h4 className="font-bold text-slate-900 text-sm">
              Sắp xếp Quy trình 5 bước Ứng phó ban đầu theo đúng thứ tự (Mục 6.3)
            </h4>
            <p className="text-xs text-slate-500">
              Giữ chuột <strong>kéo thả trực tiếp</strong> các thẻ (hoặc dùng nút mũi tên Lên / Xuống) để sắp xếp từ #1 đến #5.
            </p>
          </div>

          <div className="space-y-2">
            {data.orderedSteps.map((stepId, idx) => {
              const step = TH4_RANSOMWARE_STEPS.find((s) => s.id === stepId)!;
              const isDragging = dragIndex === idx;
              const isDropTarget = dragOverIndex === idx && dragIndex !== null && dragIndex !== idx;
              return (
                <div
                  key={step.id}
                  draggable
                  onDragStart={(e) => {
                    setDragIndex(idx);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(idx));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverIndex !== idx) setDragOverIndex(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === idx) setDragOverIndex(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const fromIdx =
                      dragIndex !== null ? dragIndex : Number(e.dataTransfer.getData('text/plain'));
                    if (!Number.isNaN(fromIdx)) {
                      reorderSteps(fromIdx, idx);
                    }
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition select-none cursor-grab active:cursor-grabbing ${
                    isDragging
                      ? 'opacity-45 border-blue-400 bg-blue-50/70 scale-[0.99]'
                      : isDropTarget
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-400/50 scale-[1.01]'
                      : 'border-blue-100 bg-slate-50/80 hover:border-blue-300 hover:bg-blue-50/30'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="pt-1 text-slate-400 hover:text-blue-600 shrink-0" title="Kéo để di chuyển">
                      <GripVertical className="w-4 h-4" />
                    </div>
                    <span className="w-7 h-7 rounded-lg bg-[#0b4da2] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="text-xs">
                      <div className="font-bold text-slate-900">{step.title.replace(/^\d+\.\s*/, '')}</div>
                      <div className="text-slate-700 mt-0.5">
                        <span className="font-semibold text-blue-700">Nên làm:</span> {step.doText}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        <span className="font-semibold text-slate-700">Không nên:</span> {step.dontText}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveStep(idx, -1)}
                      className="btn-3d-white p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                      title="Đưa lên"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === data.orderedSteps.length - 1}
                      onClick={() => moveStep(idx, 1)}
                      className="btn-3d-white p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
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

      {/* Section 6.4: Phiếu báo cáo sự cố mô phỏng (No answer hints in placeholders) */}
      <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 space-y-4 shadow-xs">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-blue-600" />
          Phiếu Báo cáo Sự cố Mô phỏng (Mục 6.4)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">1. Thời điểm phát hiện</label>
            <input
              type="text"
              value={data.incidentReport.detectedTime}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, detectedTime: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">2. Thiết bị / Khu vực (mô phỏng)</label>
            <input
              type="text"
              value={data.incidentReport.deviceLocation}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, deviceLocation: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">3. Biểu hiện quan sát được</label>
            <textarea
              rows={2}
              value={data.incidentReport.observedSymptoms}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, observedSymptoms: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">4. Hoạt động gần nhất trước sự cố</label>
            <textarea
              rows={2}
              value={data.incidentReport.lastActivity}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, lastActivity: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">5. Người / Bộ phận cần thông báo</label>
            <input
              type="text"
              value={data.incidentReport.notifyWho}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, notifyWho: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">6. Hành động đã thực hiện</label>
            <input
              type="text"
              value={data.incidentReport.actionsTaken}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, actionsTaken: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-bold text-slate-700 mb-1">7. Hành động cần tránh tuyệt đối</label>
            <input
              type="text"
              value={data.incidentReport.actionsAvoided}
              onChange={(e) =>
                onChange({
                  ...data,
                  incidentReport: { ...data.incidentReport, actionsAvoided: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onNextTab}
            className="btn-3d-blue inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
          >
            Chuyển sang Tiết 5 (TH5)
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
