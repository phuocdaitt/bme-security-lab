import React, { useEffect, useState } from 'react';
import { Clock, Pause, Play, RotateCcw } from 'lucide-react';

interface PeriodTimerProps {
  defaultMinutes: number;
  activeLabel: string;
}

export const PeriodTimer: React.FC<PeriodTimerProps> = ({ defaultMinutes, activeLabel }) => {
  const [minutesPreset, setMinutesPreset] = useState(defaultMinutes || 45);
  const [secondsLeft, setSecondsLeft] = useState((defaultMinutes || 45) * 60);
  const [running, setRunning] = useState(false);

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

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isLow = secondsLeft > 0 && secondsLeft <= 300;
  const isDone = secondsLeft === 0;

  const switchPreset = (m: number) => {
    setMinutesPreset(m);
    setSecondsLeft(m * 60);
    setRunning(false);
  };

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition ${
        isDone
          ? 'bg-rose-50 border-rose-300 text-rose-800'
          : isLow
          ? 'bg-amber-50 border-amber-300 text-amber-800'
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
          title={running ? 'Tạm dừng' : 'Bắt đầu đếm ngược'}
        >
          {running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        </button>
        <button
          type="button"
          onClick={() => switchPreset(minutesPreset)}
          className="p-1 rounded-lg bg-white border border-slate-200 hover:border-slate-400 cursor-pointer"
          title="Đặt lại đồng hồ"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
        <select
          value={minutesPreset}
          onChange={(e) => switchPreset(Number(e.target.value))}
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
