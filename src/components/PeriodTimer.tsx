import React, { useEffect, useRef, useState } from 'react';
import { Clock, Pause, Play, RotateCcw } from 'lucide-react';
import type { LabTabId } from '../types/lab';

interface PeriodTimerProps {
  defaultMinutes: number;
  activeTab: LabTabId;
  activeLabel: string;
  compact?: boolean;
}

const LESSON_TABS: LabTabId[] = ['th1', 'th2', 'th3', 'th4', 'th5'];

export const PeriodTimer: React.FC<PeriodTimerProps> = ({
  defaultMinutes,
  activeTab,
  activeLabel,
  compact = false,
}) => {
  const initialMins = defaultMinutes || 45;
  const [minutesPreset, setMinutesPreset] = useState(initialMins);
  const [secondsByTab, setSecondsByTab] = useState<Record<string, number>>({});
  const [running, setRunning] = useState(false);

  const isLessonTab = LESSON_TABS.includes(activeTab);
  const timerKey = isLessonTab ? activeTab : 'general';
  const prevTabRef = useRef<LabTabId>(activeTab);

  // Auto-activate countdown when student selects any lesson tab (TH1–TH5)
  useEffect(() => {
    if (LESSON_TABS.includes(activeTab)) {
      setSecondsByTab((prev) => {
        if (prev[activeTab] === undefined) {
          return { ...prev, [activeTab]: minutesPreset * 60 };
        }
        return prev;
      });
      if (prevTabRef.current !== activeTab || !running) {
        setRunning(true);
      }
    } else if (prevTabRef.current !== activeTab) {
      setRunning(false);
    }
    prevTabRef.current = activeTab;
  }, [activeTab, minutesPreset]);

  const secondsLeft =
    secondsByTab[timerKey] !== undefined ? secondsByTab[timerKey] : minutesPreset * 60;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsByTab((prev) => {
        const cur = prev[timerKey] !== undefined ? prev[timerKey] : minutesPreset * 60;
        if (cur <= 1) {
          setRunning(false);
          return { ...prev, [timerKey]: 0 };
        }
        return { ...prev, [timerKey]: cur - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, timerKey, minutesPreset]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isLow = secondsLeft > 0 && secondsLeft <= 300;
  const isDone = secondsLeft === 0;

  const resetCurrentTimer = (m: number) => {
    setMinutesPreset(m);
    setSecondsByTab((prev) => ({ ...prev, [timerKey]: m * 60 }));
    setRunning(isLessonTab);
  };

  return (
    <div
      className={`flex items-center gap-1.5 rounded-xl border transition-all duration-200 shrink-0 ${
        compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
      } ${
        isDone
          ? 'bg-rose-50 border-rose-300 text-rose-800'
          : isLow
          ? 'bg-amber-50 border-amber-300 text-amber-800'
          : running
          ? 'bg-blue-50 border-blue-200 text-blue-900'
          : 'bg-slate-50 border-slate-200 text-slate-700'
      }`}
      title={`Đồng hồ đếm ngược: ${activeLabel}`}
    >
      <Clock
        className={`w-3.5 h-3.5 shrink-0 ${
          running ? 'text-blue-600 animate-pulse' : 'text-slate-400'
        }`}
      />
      <span className={`font-mono font-extrabold tracking-tight ${compact ? 'text-xs' : 'text-xs sm:text-sm'}`}>
        {formatted}
      </span>

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => setRunning(!running)}
          className="p-1 rounded-md bg-white border border-blue-200/80 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
          title={running ? 'Tạm dừng' : 'Tiếp tục'}
        >
          {running ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
        </button>
        <button
          type="button"
          onClick={() => resetCurrentTimer(minutesPreset)}
          className="p-1 rounded-md bg-white border border-blue-200/80 hover:border-slate-400 cursor-pointer"
          title="Đặt lại đồng hồ"
        >
          <RotateCcw className="w-2.5 h-2.5" />
        </button>
        {!compact && (
          <select
            value={minutesPreset}
            onChange={(e) => resetCurrentTimer(Number(e.target.value))}
            className="hidden xl:block text-[10px] bg-white border border-blue-200/80 rounded-md px-1 py-0.5 text-slate-600 outline-none cursor-pointer"
            title="Thời lượng mỗi tiết"
          >
            <option value={45}>45p</option>
            <option value={50}>50p</option>
          </select>
        )}
      </div>
    </div>
  );
};
