import React from 'react';
import {
  CheckCircle2,
  Download,
  FileJson,
  Printer,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { SELF_ASSESSMENT_ITEMS } from '../data/curriculum';
import type { LabSubmission, UserProfile } from '../types/lab';
import { calculateAutoScores, calculateRubricTotal, evaluateOverallResult } from '../utils/scoring';
import { downloadJson } from '../utils/csv';

interface ReportExportPageProps {
  user: UserProfile;
  submission: LabSubmission;
  onSubmitAll: () => void;
}

export const ReportExportPage: React.FC<ReportExportPageProps> = ({
  user,
  submission,
  onSubmitAll,
}) => {
  const auto = calculateAutoScores(submission);
  const overall = evaluateOverallResult(submission);
  const rubricTotal = calculateRubricTotal(submission.instructor_rubric);

  const handleDownloadJson = () => {
    downloadJson(
      `Bai7_BaoCao_${user.studentId || 'SV'}_${new Date().toISOString().slice(0, 10)}.json`,
      {
        student: user,
        submission: { ...submission, auto_scores: auto },
      }
    );
  };

  return (
    <div className="space-y-5">
      {/* Action toolbar (hidden when printing) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            Báo cáo Tổng hợp 5 Tiết Thực hành (Chuẩn nộp PDF / In ấn)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kiểm tra lại toàn bộ 5 phiếu thực hành trước khi bấm Nộp bài hoặc Lưu thành tệp PDF nộp LMS/thư mục lớp.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="btn-3d-white inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            <FileJson className="w-4 h-4" />
            Tải JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-3d inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            In / Lưu PDF
          </button>
          <button
            type="button"
            onClick={onSubmitAll}
            className="btn-3d-blue inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            {submission.status === 'submitted' || submission.status === 'graded' ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Cập nhật bài nộp
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Nộp bài ngay
              </>
            )}
          </button>
        </div>
      </div>

      {/* Printable A4 Report Sheet */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-xs space-y-6 text-slate-900">
        {/* Formal Header */}
        <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <img
              src="/ctump-logo.png"
              alt="Logo Trường Đại học Y Dược Cần Thơ"
              className="w-14 h-14 object-contain rounded-full shrink-0"
            />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Trường Đại học Y Dược Cần Thơ
              </div>
              <h1 className="text-xl font-extrabold text-slate-900 mt-0.5">
                PHIẾU BÁO CÁO THỰC HÀNH BÀI 7
              </h1>
              <div className="text-sm font-semibold text-blue-800">
                An toàn Phần mềm, Dữ liệu và An ninh Mạng Y tế
              </div>
            </div>
          </div>
          <div className="text-xs space-y-1 sm:text-right">
            <div>
              <strong>Sinh viên:</strong> {user.fullName} ({user.studentId})
            </div>
            <div className="font-mono text-[11px]">{user.email}</div>
            <div>
              <strong>Nhóm:</strong> {submission.group_info.groupName || 'Chưa ghi'} •{' '}
              {submission.group_info.computerNumber || 'Máy thực hành'}
            </div>
            <div>
              <strong>Trạng thái:</strong>{' '}
              {submission.status === 'graded'
                ? `Đã chấm (${rubricTotal}/10)`
                : submission.status === 'submitted'
                ? 'Đã nộp'
                : 'Đang thực hiện'}
            </div>
          </div>
        </div>

        {/* Score Summary Box */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-center text-xs print-avoid-break">
          {[
            ['TH1 (Phần mềm)', `${overall.perPeriod.th1}%`],
            ['TH2 (Dữ liệu)', `${overall.perPeriod.th2}%`],
            ['TH3 (Phishing)', `${overall.perPeriod.th3}%`],
            ['TH4 (Mạng/SC)', `${overall.perPeriod.th4}%`],
            ['TH5 (Tích hợp)', `${overall.perPeriod.th5}%`],
            ['TB 5 tiết', `${overall.averagePercent}% (${overall.rank})`],
          ].map(([lbl, val], idx) => (
            <div
              key={idx}
              className={`p-2.5 rounded-xl border ${
                idx === 5
                  ? overall.passed
                    ? 'bg-blue-50 border-blue-300 font-bold text-blue-900'
                    : 'bg-rose-50 border-rose-300 font-bold text-rose-900'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="text-[11px] text-slate-500">{lbl}</div>
              <div className="text-sm font-extrabold mt-0.5">{val}</div>
            </div>
          ))}
        </div>

        {/* Overall Ranking Banner */}
        <div
          className={`p-3.5 rounded-xl border text-xs print-avoid-break ${
            overall.passed
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-rose-50 border-rose-200 text-rose-950'
          }`}
        >
          <strong>
            {overall.headline} (Trung bình 5 tiết: {overall.averagePercent}% • Xếp loại: {overall.rank} • Điểm tự động: {auto.total}/10)
          </strong>
          <div className="mt-1 opacity-90">{overall.message}</div>
        </div>

        {/* Instructor Grade if Graded */}
        {submission.status === 'graded' && (
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 text-xs space-y-1.5 print-avoid-break">
            <div className="font-bold text-indigo-900 text-sm">
              KẾT QUẢ CHẤM ĐIỂM CỦA GIẢNG VIÊN (RUBRIC THANG 10): {rubricTotal} / 10 điểm
            </div>
            <div className="grid sm:grid-cols-4 gap-2">
              <div>Nhận diện nguy cơ: <strong>{submission.instructor_rubric.riskIdentification}/2.0</strong></div>
              <div>Thao tác bảo vệ: <strong>{submission.instructor_rubric.protectionActions}/3.0</strong></div>
              <div>Phân tích tình huống: <strong>{submission.instructor_rubric.caseAnalysis}/3.0</strong></div>
              <div>Báo cáo &amp; nhóm: <strong>{submission.instructor_rubric.reportAndTeamwork}/2.0</strong></div>
            </div>
            {submission.instructor_note && (
              <div className="pt-1 text-indigo-950">
                <strong>Nhận xét của giảng viên:</strong> {submission.instructor_note}
              </div>
            )}
          </div>
        )}

        {/* Group members */}
        <div className="print-avoid-break">
          <h3 className="font-bold text-sm uppercase text-slate-800 border-b border-slate-200 pb-1 mb-2">
            Thông tin Nhóm &amp; Phân công vai trò
          </h3>
          <div className="grid sm:grid-cols-2 gap-1.5 text-xs">
            {submission.group_info.members
              .filter((m) => m.name.trim() || m.studentId.trim())
              .map((m, i) => (
                <div key={i} className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                  <strong>{m.name || '—'}</strong> ({m.studentId || '—'}) — <em>{m.role}</em>
                </div>
              ))}
          </div>
        </div>

        {/* TH1 Summary */}
        <div className="space-y-2 text-xs print-avoid-break">
          <h3 className="font-bold text-sm uppercase text-blue-800 border-b border-blue-200 pb-1">
            Tiết 1 — Phiếu Kết quả TH1: Sử dụng Phần mềm Y tế An toàn
          </h3>
          <div className="grid sm:grid-cols-3 gap-2">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Tài khoản cá nhân:</div>
              <div className="font-medium mt-0.5">{submission.th1_data.worksheet.personalAccount || '—'}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Phân quyền vai trò:</div>
              <div className="font-medium mt-0.5">{submission.th1_data.worksheet.roleAppropriate || '—'}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Khóa máy / Đăng xuất:</div>
              <div className="font-medium mt-0.5">{submission.th1_data.worksheet.lockedOnLeave || '—'}</div>
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <strong>Ba nguy cơ phát hiện:</strong> 1) {submission.th1_data.worksheet.risk1 || '—'}; 2){' '}
            {submission.th1_data.worksheet.risk2 || '—'}; 3) {submission.th1_data.worksheet.risk3 || '—'}
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <strong>Khuyến nghị của nhóm:</strong> {submission.th1_data.worksheet.recommendation || '—'}
          </div>
        </div>

        {/* TH2 Summary */}
        <div className="space-y-2 text-xs print-avoid-break">
          <h3 className="font-bold text-sm uppercase text-blue-800 border-b border-blue-200 pb-1">
            Tiết 2 — Phiếu Kết quả TH2: Giảm định danh Dữ liệu EMR &amp; DICOM
          </h3>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <strong>Trạng thái xuất tệp CSV giảm định danh:</strong>{' '}
            {submission.th2_data.exportedCsv ? 'Đã xuất tệp CSV ✓' : 'Chưa xuất tệp CSV'} |{' '}
            <strong>Họ tên:</strong> {submission.th2_data.columnActions.fullName} |{' '}
            <strong>SĐT:</strong> {submission.th2_data.columnActions.phone} |{' '}
            <strong>Ngày sinh:</strong> {submission.th2_data.columnActions.dob} |{' '}
            <strong>DICOM:</strong> {submission.th2_data.columnActions.dicomHeader}
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-line leading-relaxed">
            <strong>Đoạn giải thích 100–150 từ:</strong>
            <div className="mt-1">{submission.th2_data.explanation100to150 || 'Chưa nhập.'}</div>
          </div>
        </div>

        {/* TH3 Summary */}
        <div className="space-y-2 text-xs print-avoid-break">
          <h3 className="font-bold text-sm uppercase text-blue-800 border-b border-blue-200 pb-1">
            Tiết 3 — Phiếu Phân tích Email &amp; Bảo vệ Tài khoản (TH3)
          </h3>
          <table className="w-full border border-slate-300 text-left text-[11px]">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-2 border border-slate-300">Tiêu chí</th>
                <th className="p-2 border border-slate-300">Email A</th>
                <th className="p-2 border border-slate-300">Email B</th>
                <th className="p-2 border border-slate-300">Email C (KTYS)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-2 border border-slate-300 font-semibold">Người gửi đáng tin?</td>
                <td className="p-2 border border-slate-300">{submission.th3_data.worksheet.emailA.senderTrustworthy || '—'}</td>
                <td className="p-2 border border-slate-300">{submission.th3_data.worksheet.emailB.senderTrustworthy || '—'}</td>
                <td className="p-2 border border-slate-300">{submission.th3_data.worksheet.emailC.senderTrustworthy || '—'}</td>
              </tr>
              <tr>
                <td className="p-2 border border-slate-300 font-semibold">Tạo áp lực / Yêu cầu MK-OTP</td>
                <td className="p-2 border border-slate-300">
                  {submission.th3_data.worksheet.emailA.createsUrgency || '—'} / {submission.th3_data.worksheet.emailA.asksPasswordOrOtp || '—'}
                </td>
                <td className="p-2 border border-slate-300">
                  {submission.th3_data.worksheet.emailB.createsUrgency || '—'} / {submission.th3_data.worksheet.emailB.asksPasswordOrOtp || '—'}
                </td>
                <td className="p-2 border border-slate-300">
                  {submission.th3_data.worksheet.emailC.createsUrgency || '—'} / {submission.th3_data.worksheet.emailC.asksPasswordOrOtp || '—'}
                </td>
              </tr>
              <tr>
                <td className="p-2 border border-slate-300 font-semibold">Hành động an toàn</td>
                <td className="p-2 border border-slate-300">{submission.th3_data.worksheet.emailA.safeAction || '—'}</td>
                <td className="p-2 border border-slate-300">{submission.th3_data.worksheet.emailB.safeAction || '—'}</td>
                <td className="p-2 border border-slate-300">{submission.th3_data.worksheet.emailC.safeAction || '—'}</td>
              </tr>
            </tbody>
          </table>
          <div className="text-[11px] text-slate-600">
            Cụm mật khẩu mạnh: {submission.th3_data.passphraseTestPassed ? 'Đạt ✓' : 'Chưa đạt'} • Bật MFA Demo:{' '}
            {submission.th3_data.mfaEnabledDemo ? 'Đã bật ✓' : 'Chưa'} • Nguyên tắc OTP: {submission.th3_data.otpRuleText || '—'}
          </div>
        </div>

        {/* TH4 Summary */}
        <div className="space-y-2 text-xs print-avoid-break">
          <h3 className="font-bold text-sm uppercase text-blue-800 border-b border-blue-200 pb-1">
            Tiết 4 — Phiếu Báo cáo Sự cố Mô phỏng (TH4)
          </h3>
          <div className="grid sm:grid-cols-2 gap-2">
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
              <strong>Thời điểm &amp; Thiết bị:</strong> {submission.th4_data.incidentReport.detectedTime || '—'} —{' '}
              {submission.th4_data.incidentReport.deviceLocation || '—'}
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
              <strong>Bộ phận thông báo:</strong> {submission.th4_data.incidentReport.notifyWho || '—'}
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
              <strong>Biểu hiện quan sát:</strong> {submission.th4_data.incidentReport.observedSymptoms || '—'}
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
              <strong>Hành động đã làm / cần tránh:</strong> {submission.th4_data.incidentReport.actionsTaken || '—'} |{' '}
              Tránh: {submission.th4_data.incidentReport.actionsAvoided || '—'}
            </div>
          </div>
        </div>

        {/* TH5 Summary */}
        <div className="space-y-2.5 text-xs print-avoid-break">
          <h3 className="font-bold text-sm uppercase text-blue-800 border-b border-blue-200 pb-1">
            Tiết 5 — Tình huống Tích hợp, Phản tư Cá nhân &amp; Tự đánh giá (TH5)
          </h3>
          <div className="space-y-1">
            <strong>Các nguy cơ tích hợp đã xác định:</strong>
            {submission.th5_data.integratedRisks
              .filter((r) => r.risk.trim())
              .map((r, i) => (
                <div key={r.id} className="pl-2">
                  {i + 1}. [{r.priority}] {r.risk} → <em>Xử lý:</em> {r.mitigation || '—'}
                </div>
              ))}
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <strong>Phương án thay thế không dùng dữ liệu bệnh nhân thật:</strong>{' '}
            {submission.th5_data.alternativePlan || '—'}
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-line leading-relaxed">
            <strong>Bài phản tư cá nhân (150–200 từ):</strong>
            <div className="mt-1">{submission.th5_data.reflection150to200 || 'Chưa viết.'}</div>
          </div>
          <div className="grid sm:grid-cols-2 gap-1.5 pt-1">
            {SELF_ASSESSMENT_ITEMS.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-200">
                <span>{item.label}</span>
                <strong className="ml-2 shrink-0 text-blue-800">
                  {submission.th5_data.selfAssessment[item.id] || 'Chưa đánh giá'}
                </strong>
              </div>
            ))}
          </div>
        </div>

        {/* Signatures (Auto-fills logged-in student signature upon submission) */}
        <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs print-avoid-break">
          <div>
            <div className="font-bold">SINH VIÊN / ĐẠI DIỆN NHÓM</div>
            <div className="text-slate-500 italic">(Ký và ghi rõ họ tên)</div>
            <div className="min-h-[64px] flex flex-col items-center justify-center py-2">
              {submission.status === 'submitted' || submission.status === 'graded' ? (
                <div className="px-4 py-1.5 rounded-xl bg-blue-50/70 border border-blue-200">
                  <div className="text-base italic font-extrabold text-blue-800 tracking-wide">
                    {user.fullName}
                  </div>
                  <div className="text-[10px] text-blue-700 font-mono mt-0.5">
                    Đã xác nhận nộp bài • {user.studentId}
                    {submission.submitted_at
                      ? ` • ${new Date(submission.submitted_at).toLocaleString('vi-VN')}`
                      : ''}
                  </div>
                </div>
              ) : (
                <span className="text-[11px] text-slate-400 italic">
                  (Tự động điền tên sinh viên khi bấm Nộp bài)
                </span>
              )}
            </div>
            <div className="font-bold text-slate-900">
              {submission.status === 'submitted' || submission.status === 'graded'
                ? user.fullName
                : '................................................'}
            </div>
          </div>
          <div>
            <div className="font-bold">GIẢNG VIÊN HƯỚNG DẪN</div>
            <div className="text-slate-500 italic">(Nhận xét và ký xác nhận)</div>
            <div className="min-h-[64px]" />
            <div className="font-semibold">................................................</div>
          </div>
        </div>
      </div>

      {/* Hint bar */}
      <div className="no-print flex items-center justify-center gap-2 text-xs text-slate-500">
        <Download className="w-3.5 h-3.5" />
        Mẹo: Bấm "In / Lưu Báo cáo PDF" và chọn máy in "Save as PDF / Lưu dưới dạng PDF" để xuất file PDF chuẩn khổ A4.
      </div>
    </div>
  );
};
