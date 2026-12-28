import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Clock, Pause, Play, RotateCcw, X } from 'lucide-react';
import type { LabTabId } from '../types/lab';

interface PeriodTimerProps {
  defaultMinutes: number;
  activeTab: LabTabId;
  activeLabel: string;
  activatedByQuestion: boolean;
  onTimeUp: () => void;
  compact?: boolean;
}

const WARNING_MINUTES = [15, 10, 5, 1];

export const PeriodTimer: React.FC<PeriodTimerProps> = ({
  defaultMinutes,
  activeLabel,
  activatedByQuestion,
  onTimeUp,
  compact = false,
}) => {
  const initialMins = defaultMinutes || 45;
  const [minutesPreset, setMinutesPreset] = useState(initialMins);
  const [secondsLeft, setSecondsLeft] = useState(initialMins * 60);
  const [running, setRunning] = useState(false);

  // Red-flash state & auto-dismissing warning alert modal
  const [isFlashingRed, setIsFlashingRed] = useState(false);
  const [alertModal, setAlertModal] = useState<{ title: string; body: string } | null>(null);

  const triggeredWarningsRef = useRef<Set<number>>(new Set());
  const autoSubmittedRef = useRef(false);
  const hasAutoStartedRef = useRef(false);
  const onTimeUpRef = useRef(onTimeUp);
  onTimeUpRef.current = onTimeUp;

  // Activate countdown automatically the moment the student clicks/selects the first question
  useEffect(() => {
    if (activatedByQuestion && !hasAutoStartedRef.current && secondsLeft > 0) {
      hasAutoStartedRef.current = true;
      setRunning(true);
    }
  }, [activatedByQuestion, secondsLeft]);

  // Countdown tick
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  // Check 15m, 10m, 5m, 1m warning milestones + 0s auto-submit
  useEffect(() => {
    if (!hasAutoStartedRef.current) return;

    for (const minMark of WARNING_MINUTES) {
      const targetSec = minMark * 60;
      if (secondsLeft === targetSec && !triggeredWarningsRef.current.has(minMark)) {
        triggeredWarningsRef.current.add(minMark);
        setIsFlashingRed(true);
        setAlertModal({
          title: `Cảnh báo thời gian: Còn ${minMark} phút!`,
          body:
            minMark === 1
              ? 'Chỉ còn 1 phút cuối cùng! Hệ thống sẽ tự động nộp bài khi đồng hồ về 00:00.'
              : `Thời gian làm bài chỉ còn ${minMark} phút. Vui lòng chú ý phân bổ thời gian hoàn thành đủ các phần ≥ 50%.`,
        });

        // Auto-dismiss warning dialog after 6 seconds
        window.setTimeout(() => {
          setAlertModal((cur) => (cur?.title.includes(`Còn ${minMark} phút`) ? null : cur));
        }, 6000);

        // Keep red flash for 12s (or continuous when <= 5 min)
        if (minMark > 5) {
          window.setTimeout(() => {
            setIsFlashingRed(false);
          }, 12000);
        }
      }
    }

    // Keep flashing red continuously during final 5 minutes
    if (secondsLeft > 0 && secondsLeft <= 5 * 60) {
      setIsFlashingRed(true);
    }

    // Auto-submit when timer hits 00:00
    if (secondsLeft === 0 && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      setIsFlashingRed(true);
      setAlertModal({
        title: 'Đã hết thời gian làm bài!',
        body: 'Hệ thống đã tự động lưu và nộp toàn bộ bài làm của bạn.',
      });
      window.setTimeout(() => setAlertModal(null), 5000);
      onTimeUpRef.current();
    }
  }, [secondsLeft]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isDone = secondsLeft === 0;

  const resetTimer = (m: number) => {
    setMinutesPreset(m);
    setSecondsLeft(m * 60);
    triggeredWarningsRef.current.clear();
    autoSubmittedRef.current = false;
    setIsFlashingRed(false);
    setRunning(hasAutoStartedRef.current);
  };

  return (
    <>
      <div
        className={`flex items-center gap-1.5 rounded-xl border transition-all duration-200 shrink-0 ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        } ${
          isDone || isFlashingRed
            ? 'bg-rose-600 border-rose-700 text-white animate-pulse shadow-md shadow-rose-500/40'
            : running
            ? 'bg-blue-50 border-blue-200 text-blue-900'
            : 'bg-slate-50 border-slate-200 text-slate-600'
        }`}
        title={
          running
            ? `Đang đếm ngược (${activeLabel})`
            : 'Tự động kích hoạt khi bắt đầu click vào câu hỏi đầu tiên'
        }
      >
        <Clock
          className={`w-3.5 h-3.5 shrink-0 ${
            isFlashingRed || isDone
              ? 'text-white'
              : running
              ? 'text-blue-600 animate-pulse'
              : 'text-slate-400'
          }`}
        />
        <span className={`font-mono font-extrabold tracking-tight ${compact ? 'text-xs' : 'text-xs sm:text-sm'}`}>
          {formatted}
        </span>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => {
              hasAutoStartedRef.current = true;
              setRunning(!running);
            }}
            className={`p-1 rounded-md border cursor-pointer ${
              isFlashingRed || isDone
                ? 'bg-white/20 border-white/30 text-white hover:bg-white/30'
                : 'bg-white border-blue-200/80 text-slate-700 hover:border-blue-400 hover:text-blue-700'
            }`}
            title={running ? 'Tạm dừng' : 'Bắt đầu / Tiếp tục'}
          >
            {running ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
          </button>
          <button
            type="button"
            onClick={() => resetTimer(minutesPreset)}
            className={`p-1 rounded-md border cursor-pointer ${
              isFlashingRed || isDone
                ? 'bg-white/20 border-white/30 text-white hover:bg-white/30'
                : 'bg-white border-blue-200/80 text-slate-700 hover:border-slate-400'
            }`}
            title="Đặt lại đồng hồ"
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
          {!compact && (
            <select
              value={minutesPreset}
              onChange={(e) => resetTimer(Number(e.target.value))}
              className={`hidden xl:block text-[10px] rounded-md px-1 py-0.5 outline-none cursor-pointer border ${
                isFlashingRed || isDone
                  ? 'bg-rose-700 border-white/30 text-white'
                  : 'bg-white border-blue-200/80 text-slate-600'
              }`}
              title="Thời lượng (45 hoặc 50 phút)"
            >
              <option value={45}>45p</option>
              <option value={50}>50p</option>
            </select>
          )}
        </div>
      </div>

      {/* Auto-dismissing Time Warning Dialog (15p, 10p, 5p, 1p, 0p) */}
      {alertModal && (
        <div className="no-print fixed top-16 right-4 z-50 max-w-sm w-full animate-bounce">
          <div className="bg-white rounded-2xl shadow-2xl border-2 border-rose-500 overflow-hidden">
            <div className="bg-rose-600 text-white px-4 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-extrabold text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-200 shrink-0" />
                <span>{alertModal.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setAlertModal(null)}
                className="p-0.5 rounded hover:bg-white/20 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3.5 text-xs text-slate-700 leading-relaxed">
              {alertModal.body}
              <div className="mt-1.5 text-[10px] text-slate-400 italic">
                Thông báo sẽ tự động đóng sau vài giây...
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
