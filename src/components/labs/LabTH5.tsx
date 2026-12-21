import React from 'react';
import {
  AlertCircle,
  Award,
  BookCheck,
  CheckCircle2,
  HeartHandshake,
  Layers,
  PenTool,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { SELF_ASSESSMENT_ITEMS, TH5_REVIEW_MCQ } from '../../data/curriculum';
import type { IntegratedRiskItem, TH5Data } from '../../types/lab';
import { countVietnameseWords } from '../../utils/crypto';

interface LabTH5Props {
  data: TH5Data;
  status: 'in_progress' | 'submitted' | 'graded';
  onChange: (next: TH5Data) => void;
  onSubmitAll: () => void;
  onOpenReport: () => void;
}

export const LabTH5: React.FC<LabTH5Props> = ({
  data,
  status,
  onChange,
  onSubmitAll,
  onOpenReport,
}) => {
  const updateRisk = (idx: number, field: keyof IntegratedRiskItem, value: string) => {
    const next = [...data.integratedRisks];
    next[idx] = { ...next[idx], [field]: value };
    onChange({ ...data, integratedRisks: next });
  };

  const addRiskRow = () => {
    if (data.integratedRisks.length >= 8) return;
    onChange({
      ...data,
      integratedRisks: [
        ...data.integratedRisks,
        { id: `ir_${Date.now()}`, risk: '', priority: 'Trung bình', mitigation: '' },
      ],
    });
  };

  const removeRiskRow = (idx: number) => {
    if (data.integratedRisks.length <= 5) return;
    onChange({
      ...data,
      integratedRisks: data.integratedRisks.filter((_, i) => i !== idx),
    });
  };

  const refWords = countVietnameseWords(data.reflection150to200);
  const refWordsGood = refWords >= 150 && refWords <= 220;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold">
            TIẾT 5 • THỰC HÀNH 5 — TỔNG KẾT &amp; VẬN DỤNG (50 PHÚT)
          </span>
          <span className="text-xs font-semibold text-slate-500">Tổng hợp CĐR 1 – CĐR 4</span>
        </div>
        <h2 className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900">
          Tình huống Tích hợp AI/HIS, Ôn tập &amp; Bài Phản tư Cá nhân
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          Hoàn thành bài tập vận dụng tổng hợp (Mục 7), bài phản tư 150–200 từ (Mục 8.3), tự đánh giá năng lực (Mục 9.2) và nộp báo cáo hoàn chỉnh cuối buổi.
        </p>
      </div>

      {/* 7.1 Integrated Case Study */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            1. Tình huống Tích hợp (Mục 7.1)
          </h3>
          <button
            type="button"
            onClick={addRiskRow}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm nguy cơ
          </button>
        </div>

        <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs sm:text-sm text-indigo-950 leading-relaxed">
          <strong>Bối cảnh:</strong> Một nhóm sinh viên chuẩn bị báo cáo học tập về bệnh <em>đái tháo đường</em>. Nhóm nhận được bảng dữ liệu bệnh nhân (kèm ảnh xét nghiệm/DICOM chưa xóa thẻ thông tin) qua một <strong>tài khoản email cá nhân</strong>; một thành viên đề nghị <strong>tải dữ liệu lên công cụ AI miễn phí</strong> để phân tích nhanh. Cùng lúc, một email khác yêu cầu <strong>đăng nhập lại vào hệ thống HIS qua liên kết rút gọn</strong>.
          <div className="mt-1.5 text-indigo-800 font-medium">
            → Yêu cầu: Xác định tối thiểu 5 nguy cơ, sắp xếp mức ưu tiên (Cao / Trung bình / Thấp), đề xuất cách xử lý an toàn và phương án thay thế không dùng dữ liệu người bệnh thật.
          </div>
        </div>

        <div className="space-y-2.5">
          {data.integratedRisks.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 items-start"
            >
              <div className="lg:col-span-4">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Nguy cơ #{idx + 1}
                </label>
                <input
                  type="text"
                  value={item.risk}
                  onChange={(e) => updateRisk(idx, 'risk', e.target.value)}
                  placeholder="Ví dụ: Tải dữ liệu bệnh nhân lên AI công cộng..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Mức ưu tiên</label>
                <select
                  value={item.priority}
                  onChange={(e) => updateRisk(idx, 'priority', e.target.value)}
                  className={`w-full px-2.5 py-2 rounded-lg border text-xs font-semibold outline-none ${
                    item.priority === 'Cao'
                      ? 'bg-rose-50 border-rose-300 text-rose-800'
                      : item.priority === 'Trung bình'
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-sky-50 border-sky-300 text-sky-800'
                  }`}
                >
                  <option value="Cao">Cao (Khẩn cấp)</option>
                  <option value="Trung bình">Trung bình</option>
                  <option value="Thấp">Thấp</option>
                </select>
              </div>
              <div className="lg:col-span-5">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Cách xử lý an toàn đề xuất
                </label>
                <input
                  type="text"
                  value={item.mitigation}
                  onChange={(e) => updateRisk(idx, 'mitigation', e.target.value)}
                  placeholder="Dừng tải lên AI, xóa bản sao trái phép theo quy trình, báo giảng viên/IT..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="lg:col-span-1 flex justify-end pt-5">
                {data.integratedRisks.length > 5 && (
                  <button
                    type="button"
                    onClick={() => removeRiskRow(idx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1.5">
            Phương án thay thế để vẫn hoàn thành báo cáo đái tháo đường mà KHÔNG dùng dữ liệu người bệnh thật:
          </label>
          <textarea
            rows={3}
            value={data.alternativePlan}
            onChange={(e) => onChange({ ...data, alternativePlan: e.target.value })}
            placeholder="Ví dụ: Sử dụng bộ dữ liệu giả lập do giảng viên cung cấp hoặc dữ liệu mở đã ẩn danh hợp lệ (như bộ dữ liệu công khai phục vụ giáo dục), xin phê duyệt hội đồng/người có thẩm quyền nếu cần dữ liệu nghiên cứu, chỉ dùng AI để hỗ trợ định dạng/khung lý thuyết không nhập dữ liệu người bệnh..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs leading-relaxed outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* 7.2 Review Quiz + Short Questions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <BookCheck className="w-4 h-4 text-teal-600" />
            2. Trắc nghiệm ôn tập tổng hợp (Chấm điểm tự động)
          </h3>
          <div className="space-y-3.5">
            {TH5_REVIEW_MCQ.map((q, idx) => {
              const ans = data.reviewMcq[q.id];
              return (
                <div key={q.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-900">
                    Câu {idx + 1}: {q.question}
                  </div>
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
                          name={`th5_${q.id}`}
                          checked={ans === opt.id}
                          onChange={() =>
                            onChange({
                              ...data,
                              reviewMcq: { ...data.reviewMcq, [q.id]: opt.id },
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

        {/* Short Answers + Reflection 150-200 words */}
        <div className="lg:col-span-6 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-slate-900 text-sm">
              3. Câu hỏi ôn tập trọng tâm (Mục 7.2 — Trả lời ngắn)
            </h3>
            {[
              ['q1', '1. Phân biệt dữ liệu định danh trực tiếp và dữ liệu sức khỏe nhạy cảm?'],
              ['q2', '2. Vì sao không được dùng chung tài khoản HIS/EMR?'],
              ['q3', '3. Nêu ít nhất 4 dấu hiệu thường gặp của email phishing?'],
              ['q4', '4. Khi nghi máy bị ransomware, báo cho ai và tránh hành động nào?'],
              ['q5', '5. Nêu 3 nguyên tắc khi dùng công cụ AI hỗ trợ học tập trong y tế?'],
            ].map(([k, label]) => (
              <div key={k}>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">{label}</label>
                <input
                  type="text"
                  value={data.reviewShortAnswers[k as keyof TH5Data['reviewShortAnswers']]}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      reviewShortAnswers: { ...data.reviewShortAnswers, [k]: e.target.value },
                    })
                  }
                  placeholder="Nhập câu trả lời ngắn gọn..."
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <PenTool className="w-4 h-4 text-indigo-600" />
                4. Bài phản tư cá nhân 150–200 từ (Mục 8.3)
              </h3>
              <span
                className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full ${
                  refWordsGood
                    ? 'bg-emerald-100 text-emerald-800'
                    : refWords > 0
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {refWords} / 150–200 từ
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Chủ đề: <em>Trình bày một thói quen bảo mật cụ thể mà bạn sẽ áp dụng khi học tập và thực hành Kỹ thuật Y sinh tại cơ sở y tế (nêu rõ lý do, tình huống áp dụng và lợi ích cho an toàn người bệnh).</em>
            </p>
            <textarea
              rows={7}
              value={data.reflection150to200}
              onChange={(e) => onChange({ ...data, reflection150to200: e.target.value })}
              placeholder="Qua buổi thực hành Bài 7 về an toàn phần mềm, dữ liệu và an ninh mạng y tế, thói quen bảo mật quan trọng nhất mà em cam kết duy trì khi thực tập tại bệnh viện và phòng kỹ thuật thiết bị y sinh là..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs leading-relaxed outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {refWords > 0 && refWords < 150 && (
              <div className="text-[11px] text-amber-700 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Cần bổ sung thêm khoảng {150 - refWords} từ để đạt chuẩn 150–200 từ.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 9.2 Self Assessment + Closing Message + Submit */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <Award className="w-5 h-5 text-teal-600" />
          5. Danh mục Tự đánh giá dành cho Sinh viên (Mục 9.2)
        </h3>
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {SELF_ASSESSMENT_ITEMS.map((item) => {
            const val = data.selfAssessment[item.id] || '';
            return (
              <div
                key={item.id}
                className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <span className="font-medium text-slate-800">Tôi có thể: {item.label}</span>
                <div className="flex items-center gap-2 shrink-0">
                  {(['Đạt', 'Cần luyện tập'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          selfAssessment: { ...data.selfAssessment, [item.id]: opt },
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg border font-semibold transition cursor-pointer ${
                        val === opt
                          ? opt === 'Đạt'
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-amber-500 border-amber-500 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Takeaway Banner (Mục 7.3) */}
        <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 flex items-start gap-3">
          <HeartHandshake className="w-6 h-6 text-teal-700 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-teal-950 leading-relaxed">
            <strong>Thông điệp cần ghi nhớ (Mục 7.3):</strong> Bảo mật thông tin y tế là trách nhiệm nghề nghiệp của mọi người tham gia chăm sóc, đào tạo và nghiên cứu sức khỏe. <strong>Khi chưa chắc chắn dữ liệu có được phép chia sẻ hay không, hãy dừng việc chia sẻ và hỏi người có thẩm quyền.</strong>
          </div>
        </div>

        {/* Final Submit & Report Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="text-xs text-slate-500">
            Trạng thái hiện tại:{' '}
            <span
              className={`font-bold px-2.5 py-1 rounded-full ${
                status === 'graded'
                  ? 'bg-indigo-100 text-indigo-800'
                  : status === 'submitted'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {status === 'graded'
                ? 'Đã được Giảng viên chấm điểm'
                : status === 'submitted'
                ? 'Đã nộp bài thành công ✓'
                : 'Đang thực hành (tự động lưu)'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenReport}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer"
            >
              Xem &amp; Xuất Báo cáo PDF
            </button>
            <button
              type="button"
              onClick={onSubmitAll}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold shadow-md shadow-teal-600/20 cursor-pointer"
            >
              {status === 'submitted' || status === 'graded' ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Cập nhật lại bài nộp
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Nộp bài Thực hành Hoàn chỉnh
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
