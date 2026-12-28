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
  autoSubmitted?: boolean;
  onClose: () => void;
  onGoToReport: () => void;
}

const PERIOD_LABELS: { key: keyof OverallEvaluation['perPeriod']; label: string }[] = [
  { key: 'th1', label: 'TH1' },
  { key: 'th2', label: 'TH2' },
  { key: 'th3', label: 'TH3' },
  { key: 'th4', label: 'TH4' },
  { key: 'th5', label: 'TH5' },
];

export const SubmissionResultModal: React.FC<SubmissionResultModalProps> = ({
  evaluation,
  studentName,
  autoSubmitted = false,
  onClose,
  onGoToReport,
}) => {
  const { passed, rank, averagePercent, headline, message, perPeriod } = evaluation;

  const headerBg =
    rank === 'Xuất sắc'
      ? 'from-blue-700 via-blue-600 to-sky-600'
      : rank === 'Giỏi'
      ? 'from-blue-600 to-sky-600'
      : rank === 'Khá'
      ? 'from-sky-600 to-blue-600'
      : rank === 'Đạt'
      ? 'from-amber-500 to-blue-600'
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
    <div className="no-print fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Compact Header Banner */}
        <div className={`bg-gradient-to-r ${headerBg} px-4 py-3.5 text-white relative shrink-0`}>
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 p-1 rounded-lg bg-white/15 hover:bg-white/25 transition cursor-pointer"
            title="Đóng"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 pr-7">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0">
              {passed ? (
                rank === 'Xuất sắc' ? (
                  <Sparkles className="w-5 h-5 text-amber-200" />
                ) : (
                  <Award className="w-5 h-5 text-white" />
                )
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-200" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-white/85 truncate">
                {autoSubmitted
                  ? 'Hết giờ • Tự động nộp bài'
                  : passed
                  ? 'Nộp bài thành công'
                  : 'Chưa đủ điều kiện nộp bài'} • {studentName}
              </div>
              <h3 className="text-sm sm:text-base font-extrabold leading-tight mt-0.5">{headline}</h3>
            </div>
          </div>
        </div>

        {/* Scrollable Compact Body */}
        <div className="p-4 space-y-3 overflow-y-auto">
          {/* Overall average % & Rank */}
          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">
                Tỷ lệ % trung bình 5 tiết
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className={`text-2xl font-extrabold font-mono ${
                    passed ? 'text-teal-700' : 'text-rose-600'
                  }`}
                >
                  {averagePercent}%
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${rankBadgeCls}`}>
                  Xếp loại: {rank}
                </span>
              </div>
            </div>
            <div className="shrink-0">
              {passed ? (
                <CheckCircle2 className="w-7 h-7 text-emerald-500" />
              ) : (
                <AlertTriangle className="w-7 h-7 text-rose-500" />
              )}
            </div>
          </div>

          {/* Feedback message */}
          <p
            className={`text-xs leading-relaxed px-3 py-2.5 rounded-xl border ${
              passed
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                : 'bg-rose-50/80 border-rose-200 text-rose-950'
            }`}
          >
            {message}
          </p>

          {/* Breakdown of all 5 periods */}
          <div>
            <div className="text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">
              Chi tiết tỷ lệ từng tiết (TH1 – TH5)
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {PERIOD_LABELS.map(({ key, label }) => {
                const pct = perPeriod[key];
                const low = pct < 50;
                return (
                  <div
                    key={key}
                    className={`py-2 px-1 rounded-xl border text-center ${
                      low
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : pct >= 86
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="text-[10px] font-semibold opacity-80">{label}</div>
                    <div className="text-sm font-extrabold font-mono mt-0.5">{pct}%</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compact Scale legend */}
          <div className="text-[10px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 flex flex-wrap justify-between gap-x-2 gap-y-0.5">
            <span>&lt;50%: <strong>Chưa đạt</strong></span>
            <span>50%: <strong>Đạt</strong></span>
            <span>51–65%: <strong>Khá</strong></span>
            <span>66–85%: <strong>Giỏi</strong></span>
            <span>86–100%: <strong>Xuất sắc</strong></span>
          </div>
        </div>

        {/* Always-visible Footer Buttons */}
        <div className="px-4 py-3 bg-blue-50/60 border-t border-blue-100 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="btn-3d-white inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            {!passed && <RotateCcw className="w-3.5 h-3.5" />}
            {passed ? 'Đóng' : 'Quay lại rèn luyện'}
          </button>
          <button
            type="button"
            onClick={onGoToReport}
            className="btn-3d-blue inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            Xem &amp; Xuất PDF
          </button>
        </div>
      </div>
    </div>
  );
};
