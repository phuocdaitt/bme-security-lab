import React, { useEffect, useRef, useState } from 'react';
import { Clock, Pause, Play, RotateCcw } from 'lucide-react';
import type { LabTabId } from '../types/lab';

interface PeriodTimerProps {
  defaultMinutes: number;
  activeTab: LabTabId;
  activeLabel: string;
}

const LESSON_TABS: LabTabId[] = ['th1', 'th2', 'th3', 'th4', 'th5'];

export const PeriodTimer: React.FC<PeriodTimerProps> = ({
  defaultMinutes,
  activeTab,
  activeLabel,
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
      // Auto-start whenever entering a lesson section
      if (prevTabRef.current !== activeTab || !running) {
        setRunning(true);
      }
    } else if (prevTabRef.current !== activeTab) {
      // Pause gently when viewing Overview or PDF Report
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
      className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition ${
        isDone
          ? 'bg-rose-50 border-rose-300 text-rose-800'
          : isLow
          ? 'bg-amber-50 border-amber-300 text-amber-800'
          : running
          ? 'bg-teal-50/70 border-teal-200 text-teal-900'
          : 'bg-slate-50 border-slate-200 text-slate-700'
      }`}
      title={`Đồng hồ đếm ngược cho ${activeLabel}`}
    >
      <Clock className={`w-3.5 h-3.5 ${running ? 'text-teal-600 animate-pulse' : 'text-slate-400'}`} />
      <span className="hidden md:inline font-medium text-slate-500">{activeLabel}:</span>
      <span className="font-mono font-bold text-sm tracking-tight">{formatted}</span>

      <div className="flex items-center gap-1 ml-1">
        <button
          type="button"
          onClick={() => setRunning(!running)}
          className="p-1 rounded-lg bg-white border border-slate-200 hover:border-teal-400 hover:text-teal-700 cursor-pointer"
          title={running ? 'Tạm dừng' : 'Tiếp tục đếm ngược'}
        >
          {running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        </button>
        <button
          type="button"
          onClick={() => resetCurrentTimer(minutesPreset)}
          className="p-1 rounded-lg bg-white border border-slate-200 hover:border-slate-400 cursor-pointer"
          title="Đặt lại đồng hồ tiết này"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
        <select
          value={minutesPreset}
          onChange={(e) => resetCurrentTimer(Number(e.target.value))}
          className="hidden sm:block text-[11px] bg-white border border-slate-200 rounded-md px-1 py-0.5 text-slate-600 outline-none cursor-pointer"
          title="Chọn thời lượng mỗi tiết (45 hoặc 50 phút)"
        >
          <option value={45}>45p</option>
          <option value={50}>50p</option>
        </select>
      </div>
    </div>
  );
};
