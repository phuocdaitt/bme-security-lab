import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  LEARNING_OUTCOMES,
  PERIOD_SCHEDULE,
  REFERENCES_LIST,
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
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-cyan-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg">
        <div className="flex items-center gap-3.5 pb-4 mb-4 border-b border-white/15">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white p-0.5 shadow-md shrink-0">
            <img
              src="/ctump-logo.png"
              alt="Logo Trường Đại học Y Dược Cần Thơ"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div>
            <div className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-white">
              Trường Đại học Y Dược Cần Thơ
            </div>
            <div className="text-xs text-teal-200 font-medium">
              BÀI THỰC HÀNH SỐ 7
            </div>
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Bài 7: An toàn Phần mềm, Dữ liệu và An ninh Mạng Y tế
        </h1>
        <p className="mt-2.5 text-sm text-teal-50/90 max-w-3xl leading-relaxed">
          Bài thực hành giúp sinh viên hình thành thói quen sử dụng phần mềm HIS/EMR, thiết bị y tế kết nối mạng, dữ liệu sức khỏe và công cụ AI một cách an toàn, có trách nhiệm và đúng quy trình ứng phó sự cố.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('th1')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-teal-800 font-bold text-sm hover:bg-teal-50 transition shadow-sm cursor-pointer"
          >
            Bắt đầu Tiết 1 (TH1)
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20 transition cursor-pointer"
          >
            Xem phiếu tổng hợp &amp; xuất PDF
          </button>
        </div>
      </div>

      {/* Mandatory Safety Rules Card */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h2 className="font-bold text-amber-950 text-base">
              Nguyên tắc An toàn Bắt buộc trong Phòng thực hành (Mục 2.1)
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-sm text-amber-900">
              {SAFETY_PRINCIPLES.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-bold text-amber-700">{idx + 1}.</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
            <label className="mt-4 inline-flex items-center gap-2.5 bg-white px-4 py-2.5 rounded-xl border border-amber-300 cursor-pointer select-none shadow-xs">
              <input
                type="checkbox"
                checked={group_info.acceptedSafetyRules}
                onChange={(e) =>
                  onUpdateGroup({ ...group_info, acceptedSafetyRules: e.target.checked })
                }
                className="w-4 h-4 accent-teal-600 rounded"
              />
              <span className="text-sm font-semibold text-slate-800">
                Tôi và nhóm cam kết tuân thủ nghiêm ngặt 5 nguyên tắc an toàn trên trong suốt 5 tiết thực hành.
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* 5-Period Roadmap Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-teal-600" />
            Lộ trình 5 tiết thực hành (Mỗi phần 1 bài riêng biệt)
          </h2>
          <span className="text-xs font-medium text-slate-500">Tổng thời lượng: ~230 phút (5 tiết)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {PERIOD_SCHEDULE.map((item) => {
            const pct = completion[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-teal-400 hover:shadow-md transition flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200">
                      {item.period} • {item.code}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">{item.minutes}p</span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm group-hover:text-teal-700 transition">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{item.subtitle}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-500 font-medium">{item.cdr}</span>
                    <span className={`font-bold ${pct >= 80 ? 'text-emerald-600' : 'text-teal-700'}`}>
                      {pct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pct >= 80 ? 'bg-emerald-500' : 'bg-teal-500'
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

      {/* Group Setup (3-5 students per Section 8.2) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-50 text-teal-700">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-base">
                Thông tin Nhóm thực hành (Khuyến nghị 3–5 sinh viên — Mục 8.2)
              </h2>
              <p className="text-xs text-slate-500">
                Phân vai rõ ràng để phối hợp hiệu quả và ghi nhận vào phiếu báo cáo nộp cuối buổi.
              </p>
            </div>
          </div>
          {group_info.members.length < 5 && (
            <button
              type="button"
              onClick={addMember}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm thành viên
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Tên / Số nhóm</label>
            <input
              type="text"
              value={group_info.groupName}
              onChange={(e) => onUpdateGroup({ ...group_info, groupName: e.target.value })}
              placeholder="Ví dụ: Nhóm 04 - KTYS K48"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Phòng thực hành</label>
            <input
              type="text"
              value={group_info.labRoom}
              onChange={(e) => onUpdateGroup({ ...group_info, labRoom: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Số máy tính sử dụng</label>
            <input
              type="text"
              value={group_info.computerNumber}
              onChange={(e) => onUpdateGroup({ ...group_info, computerNumber: e.target.value })}
              placeholder="Ví dụ: Máy số 12"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>
        </div>

        <div className="space-y-2">
          {group_info.members.map((m, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200/80"
            >
              <div className="sm:col-span-4">
                <input
                  type="text"
                  value={m.name}
                  onChange={(e) => updateMember(idx, 'name', e.target.value)}
                  placeholder={`Họ tên thành viên ${idx + 1}`}
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <input
                  type="text"
                  value={m.studentId}
                  onChange={(e) => updateMember(idx, 'studentId', e.target.value)}
                  placeholder="MSSV"
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
              <div className="sm:col-span-4">
                <select
                  value={m.role}
                  onChange={(e) => updateMember(idx, 'role', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      Vai trò: {r}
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
                    title="Xóa dòng"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Learning Outcomes & References */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 mb-3">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            Chuẩn đầu ra thực hành (CĐR 1 – CĐR 4)
          </h3>
          <div className="space-y-2.5">
            {LEARNING_OUTCOMES.map((lo) => (
              <div key={lo.code} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                    {lo.code}
                  </span>
                  <span className="font-semibold text-slate-800">{lo.description}</span>
                </div>
                <div className="text-slate-500 mt-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  Minh chứng: {lo.evidence}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 mb-3">
            <BookOpen className="w-4 h-4 text-teal-600" />
            Văn bản &amp; Tiêu chuẩn tham khảo (Mục 9)
          </h3>
          <ol className="space-y-2 text-xs text-slate-600 list-decimal pl-4">
            {REFERENCES_LIST.map((ref, idx) => (
              <li key={idx} className="leading-relaxed">
                {ref}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
};
