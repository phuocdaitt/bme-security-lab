import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  FileCheck2,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  LEARNING_OUTCOMES,
  PERIOD_SCHEDULE,
  SAFETY_PRINCIPLES,
} from '../data/curriculum';
import type { GroupInfo, GroupMember, LabSubmission, LabTabId } from '../types/lab';
import { getModuleCompletion } from '../utils/scoring';

interface OverviewPageProps {
  submission: LabSubmission;
  onUpdateGroup: (group: GroupInfo) => void;
  onNavigate: (tab: LabTabId) => void;
}

const ROLE_OPTIONS: GroupMember['role'][] = [
  'Người thao tác',
  'Người quan sát',
  'Người ghi nhận',
  'Người báo cáo',
  'Thành viên',
];

export const OverviewPage: React.FC<OverviewPageProps> = ({
  submission,
  onUpdateGroup,
  onNavigate,
}) => {
  const { group_info } = submission;
  const completion = getModuleCompletion(submission);

  const updateMember = (idx: number, field: keyof GroupMember, value: string) => {
    const next = [...group_info.members];
    next[idx] = { ...next[idx], [field]: value };
    onUpdateGroup({ ...group_info, members: next });
  };

  const addMember = () => {
    if (group_info.members.length >= 5) return;
    onUpdateGroup({
      ...group_info,
      members: [...group_info.members, { name: '', studentId: '', role: 'Thành viên' }],
    });
  };

  const removeMember = (idx: number) => {
    if (group_info.members.length <= 1) return;
    onUpdateGroup({
      ...group_info,
      members: group_info.members.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-6">
      {/* Compact Medical Blue Hero Banner */}
      <div className="bg-gradient-to-r from-[#0b4da2] via-[#1d4ed8] to-[#2563eb] rounded-3xl p-6 sm:p-7 text-white shadow-lg shadow-blue-900/15">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-white p-0.5 shadow-md shrink-0 ring-2 ring-white/30">
              <img
                src="/ctump-logo.png"
                alt="Logo Trường Đại học Y Dược Cần Thơ"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-blue-100">
                Trường Đại học Y Dược Cần Thơ
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-0.5">
                Bài 7: An toàn Phần mềm, Dữ liệu &amp; An ninh Mạng Y tế
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('th1')}
              className="btn-3d-white inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
            >
              Bắt đầu Tiết 1
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="btn-3d inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm border border-white/25 cursor-pointer"
            >
              <FileCheck2 className="w-4 h-4" />
              Báo cáo PDF
            </button>
          </div>
        </div>
      </div>

      {/* 5-Period Cards (Clean, low-text scannable layout) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" />
            Chọn tiết thực hành
          </h2>
          <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100">
            5 tiết thực hành
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
          {PERIOD_SCHEDULE.map((item) => {
            const pct = completion[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="btn-3d text-left bg-white rounded-2xl border border-blue-100 p-4 hover:border-blue-400 flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                      {item.period} • {item.code}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">{item.minutes}p</span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm group-hover:text-blue-700 leading-snug">
                    {item.title}
                  </h3>
                </div>

                <div className="mt-4 pt-2.5 border-t border-blue-50">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-500 font-semibold">{item.cdr}</span>
                    <span className={`font-extrabold ${pct >= 80 ? 'text-emerald-600' : 'text-blue-700'}`}>
                      {pct}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-blue-50 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pct >= 80 ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Group Setup + Safety Principles side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Group Setup */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-blue-100 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
                <Users className="w-4 h-4" />
              </div>
              <h2 className="font-extrabold text-slate-900 text-sm sm:text-base">
                Thông tin Nhóm thực hành (3–5 SV)
              </h2>
            </div>
            {group_info.members.length < 5 && (
              <button
                type="button"
                onClick={addMember}
                className="btn-3d-white inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm TV
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Tên nhóm</label>
              <input
                type="text"
                value={group_info.groupName}
                onChange={(e) => onUpdateGroup({ ...group_info, groupName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Phòng thực hành</label>
              <input
                type="text"
                value={group_info.labRoom}
                onChange={(e) => onUpdateGroup({ ...group_info, labRoom: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Số máy</label>
              <input
                type="text"
                value={group_info.computerNumber}
                onChange={(e) => onUpdateGroup({ ...group_info, computerNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            {group_info.members.map((m, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-blue-50/50 p-2 rounded-xl border border-blue-100"
              >
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={m.name}
                    onChange={(e) => updateMember(idx, 'name', e.target.value)}
                    placeholder={`Thành viên ${idx + 1}`}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={m.studentId}
                    onChange={(e) => updateMember(idx, 'studentId', e.target.value)}
                    placeholder="MSSV"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <select
                    value={m.role}
                    onChange={(e) => updateMember(idx, 'role', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  {group_info.members.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMember(idx)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Compact Safety Principles & Outcomes */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-blue-200 p-5 shadow-xs space-y-3">
            <h2 className="font-extrabold text-blue-950 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Nguyên tắc An toàn Bắt buộc
            </h2>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {SAFETY_PRINCIPLES.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-bold text-blue-700">{idx + 1}.</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
            <label className="mt-2 flex items-center gap-2 bg-blue-50 px-3 py-2 rounded-xl border border-blue-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={group_info.acceptedSafetyRules}
                onChange={(e) =>
                  onUpdateGroup({ ...group_info, acceptedSafetyRules: e.target.checked })
                }
                className="w-4 h-4 accent-blue-600 rounded"
              />
              <span className="text-xs font-bold text-blue-950">
                Cam kết tuân thủ quy tắc an toàn thông tin.
              </span>
            </label>
          </div>

          <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-xs">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2 mb-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              Chuẩn đầu ra (CĐR 1 – 4)
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {LEARNING_OUTCOMES.map((lo) => (
                <div key={lo.code} className="p-2.5 rounded-xl bg-blue-50/50 border border-blue-100 text-[11px]">
                  <span className="font-extrabold text-blue-700">{lo.code}</span>
                  <div className="text-slate-700 mt-0.5 line-clamp-2">{lo.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
