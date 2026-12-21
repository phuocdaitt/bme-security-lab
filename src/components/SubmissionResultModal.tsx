import React from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  FileCheck2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { OverallEvaluation } from '../utils/scoring';

interface SubmissionResultModalProps {
  evaluation: OverallEvaluation;
  studentName: string;
  onClose: () => void;
  onGoToReport: () => void;
}

const PERIOD_LABELS: { key: keyof OverallEvaluation['perPeriod']; label: string }[] = [
  { key: 'th1', label: 'Tiết 1 (TH1)' },
  { key: 'th2', label: 'Tiết 2 (TH2)' },
  { key: 'th3', label: 'Tiết 3 (TH3)' },
  { key: 'th4', label: 'Tiết 4 (TH4)' },
  { key: 'th5', label: 'Tiết 5 (TH5)' },
];

export const SubmissionResultModal: React.FC<SubmissionResultModalProps> = ({
  evaluation,
  studentName,
  onClose,
  onGoToReport,
}) => {
  const { passed, rank, averagePercent, headline, message, perPeriod } = evaluation;

  const headerBg =
    rank === 'Xuất sắc'
      ? 'from-emerald-600 via-teal-600 to-cyan-700'
      : rank === 'Giỏi'
      ? 'from-teal-600 to-cyan-700'
      : rank === 'Khá'
      ? 'from-sky-600 to-indigo-700'
      : rank === 'Đạt'
      ? 'from-amber-500 to-teal-600'
      : 'from-rose-600 to-red-700';

  const rankBadgeCls =
    rank === 'Xuất sắc'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : rank === 'Giỏi'
      ? 'bg-teal-100 text-teal-800 border-teal-300'
      : rank === 'Khá'
      ? 'bg-sky-100 text-sky-800 border-sky-300'
      : rank === 'Đạt'
      ? 'bg-amber-100 text-amber-800 border-amber-300'
      : 'bg-rose-100 text-rose-800 border-rose-300';

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full overflow-hidden">
        {/* Header Banner */}
        <div className={`bg-gradient-to-r ${headerBg} px-6 py-6 text-white relative`}>
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition cursor-pointer"
            title="Đóng"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0">
              {passed ? (
                rank === 'Xuất sắc' ? (
                  <Sparkles className="w-8 h-8 text-amber-200" />
                ) : (
                  <Award className="w-8 h-8 text-white" />
                )
              ) : (
                <AlertTriangle className="w-8 h-8 text-amber-200" />
              )}
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-white/85">
                {passed ? 'Nộp bài thành công' : 'Kết quả đánh giá bài nộp'} • {studentName}
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold leading-snug mt-0.5">{headline}</h3>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Overall average % & Rank */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Tỷ lệ % trung bình cả 5 tiết
              </div>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span
                  className={`text-3xl font-extrabold font-mono ${
                    passed ? 'text-teal-700' : 'text-rose-600'
                  }`}
                >
                  {averagePercent}%
                </span>
                <span className={`px-3 py-0.5 rounded-full text-xs font-extrabold border ${rankBadgeCls}`}>
                  Xếp loại: {rank}
                </span>
              </div>
            </div>
            <div className="shrink-0">
              {passed ? (
                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              ) : (
                <AlertTriangle className="w-10 h-10 text-rose-500" />
              )}
            </div>
          </div>

          {/* Feedback message */}
          <p
            className={`text-xs sm:text-sm leading-relaxed p-3.5 rounded-xl border ${
              passed
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                : 'bg-rose-50/80 border-rose-200 text-rose-950'
            }`}
          >
            {message}
          </p>

          {/* Breakdown of all 5 periods */}
          <div>
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
              Chi tiết tỷ lệ hoàn thành từng tiết (TH1 – TH5)
            </div>
            <div className="grid grid-cols-5 gap-2">
              {PERIOD_LABELS.map(({ key, label }) => {
                const pct = perPeriod[key];
                const low = pct < 50;
                return (
                  <div
                    key={key}
                    className={`p-2.5 rounded-xl border text-center ${
                      low
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : pct >= 86
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="text-[10px] font-semibold opacity-80">{label}</div>
                    <div className="text-base font-extrabold font-mono mt-0.5">{pct}%</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scale legend */}
          <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap justify-between gap-1.5">
            <span>&lt;50%: <strong>Chưa đạt</strong></span>
            <span>50%: <strong>Đạt</strong></span>
            <span>51–65%: <strong>Khá</strong></span>
            <span>66–85%: <strong>Giỏi</strong></span>
            <span>86–100%: <strong>Xuất sắc</strong></span>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              {!passed && <RotateCcw className="w-4 h-4" />}
              {passed ? 'Đóng' : 'Quay lại rèn luyện thêm'}
            </button>
            <button
              type="button"
              onClick={onGoToReport}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
            >
              <FileCheck2 className="w-4 h-4" />
              Xem &amp; Xuất Báo cáo PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
