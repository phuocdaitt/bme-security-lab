import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  X,
} from 'lucide-react';
import type { ModuleDiagnosis } from '../utils/scoring';

interface ModuleCheckModalProps {
  diagnosis: ModuleDiagnosis;
  nextPeriodLabel: string;
  onStay: () => void;
  onProceed: () => void;
}

export const ModuleCheckModal: React.FC<ModuleCheckModalProps> = ({
  diagnosis,
  nextPeriodLabel,
  onStay,
  onProceed,
}) => {
  const { title, percent, passed, missingItems, incorrectItems } = diagnosis;
  const hasFeedback = missingItems.length > 0 || incorrectItems.length > 0;

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="bg-white rounded-2xl shadow-2xl border border-blue-100 max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Compact Header */}
        <div
          className={`px-4 py-3.5 text-white flex items-center justify-between shrink-0 ${
            passed
              ? 'bg-gradient-to-r from-[#0b4da2] to-[#2563eb]'
              : 'bg-gradient-to-r from-rose-600 to-red-700'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {passed ? (
              <CheckCircle2 className="w-5 h-5 text-sky-200 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-200 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-white/80">
                Kiểm tra kết quả trước khi chuyển tiết
              </div>
              <h3 className="text-sm font-extrabold leading-tight truncate">{title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onStay}
            className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 space-y-3 overflow-y-auto text-xs">
          {/* Percentage Box */}
          <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">
                Tỷ lệ phần trăm đạt được
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className={`text-2xl font-extrabold font-mono ${
                    passed ? 'text-blue-700' : 'text-rose-600'
                  }`}
                >
                  {percent}%
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                    passed
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-rose-100 text-rose-800 border-rose-300'
                  }`}
                >
                  {passed ? 'Đạt yêu cầu (≥ 50%)' : 'Chưa đạt (< 50%)'}
                </span>
              </div>
            </div>
            <div className="w-20 h-2 bg-white rounded-full overflow-hidden border border-blue-200 shrink-0">
              <div
                className={`h-full ${passed ? 'bg-blue-600' : 'bg-rose-500'}`}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          {!passed && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 font-medium leading-relaxed">
              Yêu cầu phần thực hành phải đạt <strong>từ 50% trở lên</strong> mới được chuyển sang {nextPeriodLabel}. Vui lòng bổ sung các mục chưa trả lời và làm lại các câu chưa chính xác dưới đây.
            </div>
          )}

          {incorrectItems.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                Các phần trả lời chưa chính xác — yêu cầu trả lời lại ({incorrectItems.length}):
              </div>
              <ul className="list-disc pl-4 space-y-1 text-amber-950">
                {incorrectItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {missingItems.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-bold text-slate-800">
                Các phần chưa trả lời / chưa thực hiện ({missingItems.length}):
              </div>
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {missingItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {!hasFeedback && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
              Tuyệt vời! Bạn đã hoàn thành đầy đủ và chính xác toàn bộ nội dung của tiết này.
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 bg-blue-50/60 border-t border-blue-100 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onStay}
            className={`${
              passed ? 'btn-3d-white' : 'btn-3d-rose'
            } inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {passed ? 'Ở lại sửa thêm' : 'Quay lại làm lại'}
          </button>

          {passed && (
            <button
              type="button"
              onClick={onProceed}
              className="btn-3d-blue inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              Sang {nextPeriodLabel}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
