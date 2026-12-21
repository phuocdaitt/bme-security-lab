import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { TH2_MOCK_DATASET } from '../../data/curriculum';
import type { ColumnAction, ColumnCategory, TH2Data } from '../../types/lab';
import { countVietnameseWords } from '../../utils/crypto';
import { downloadCsv } from '../../utils/csv';

interface LabTH2Props {
  studentId: string;
  data: TH2Data;
  onChange: (next: TH2Data) => void;
  onNextTab: () => void;
}

const CATEGORY_OPTIONS: { value: ColumnCategory; label: string }[] = [
  { value: '', label: '-- Chọn phân loại --' },
  { value: 'direct_id', label: 'Định danh trực tiếp (Direct ID)' },
  { value: 'quasi_id', label: 'Bán định danh / Liên kết (Quasi-ID)' },
  { value: 'sensitive_health', label: 'Dữ liệu sức khỏe nhạy cảm' },
  { value: 'research_code', label: 'Mã mẫu nghiên cứu (Pseudonym)' },
];

export const LabTH2: React.FC<LabTH2Props> = ({ studentId, data, onChange, onNextTab }) => {
  const { columnActions, columnCategories, worksheetNotes } = data;

  // Calculate live Re-identification Risk Score (0 = minimal risk, 100 = severe exposure)
  let riskScore = 10; // Base residual risk (remember: de-identification is NEVER 100% absolute anonymization!)
  if (columnActions.fullName === 'keep') riskScore += 30;
  if (columnActions.phone === 'keep') riskScore += 25;
  if (columnActions.dob === 'keep') riskScore += 15;
  if (columnActions.dicomHeader === 'keep') riskScore += 20;
  riskScore = Math.min(100, riskScore);

  const riskLevel =
    riskScore <= 15
      ? { label: 'Thấp (Phù hợp học tập — Vẫn còn rủi ro dư)', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', bar: 'bg-emerald-500' }
      : riskScore <= 45
      ? { label: 'Trung bình (Còn trường góp phần nhận diện)', color: 'text-amber-700 bg-amber-50 border-amber-200', bar: 'bg-amber-500' }
      : { label: 'Rất cao (Lộ định danh trực tiếp người bệnh!)', color: 'text-rose-700 bg-rose-50 border-rose-200', bar: 'bg-rose-500' };

  const setAction = (col: keyof TH2Data['columnActions'], act: ColumnAction) => {
    onChange({
      ...data,
      columnActions: { ...columnActions, [col]: act },
    });
  };

  const setCategory = (col: keyof TH2Data['columnCategories'], cat: ColumnCategory) => {
    onChange({
      ...data,
      columnCategories: { ...columnCategories, [col]: cat },
    });
  };

  const handleExportCsv = () => {
    const headers: string[] = [];
    if (columnActions.sampleId === 'keep') headers.push('Ma_mau');
    if (columnActions.fullName === 'keep') headers.push('Ho_ten');
    if (columnActions.dob === 'keep') headers.push('Ngay_sinh');
    else if (columnActions.dob === 'age_group') headers.push('Nhom_tuoi');
    if (columnActions.phone === 'keep') headers.push('So_dien_thoai');
    if (columnActions.diagnosis === 'keep') headers.push('Chan_doan');
    if (columnActions.dicomHeader === 'keep') headers.push('DICOM_Metadata');
    else if (columnActions.dicomHeader === 'strip_dicom_phi') headers.push('DICOM_Thiet_bi_An_toan');

    const rows = TH2_MOCK_DATASET.map((row) => {
      const cells: string[] = [];
      if (columnActions.sampleId === 'keep') cells.push(row.sampleId);
      if (columnActions.fullName === 'keep') cells.push(row.fullName);
      if (columnActions.dob === 'keep') cells.push(row.dob);
      else if (columnActions.dob === 'age_group') cells.push(row.ageGroup);
      if (columnActions.phone === 'keep') cells.push(row.phone);
      if (columnActions.diagnosis === 'keep') cells.push(row.diagnosis);
      if (columnActions.dicomHeader === 'keep') cells.push(row.dicomHeader);
      else if (columnActions.dicomHeader === 'strip_dicom_phi') cells.push(row.dicomStripped);
      return cells;
    });

    downloadCsv(`TH2_Du_lieu_giam_dinh_danh_${studentId || 'SV'}.csv`, headers, rows);
    onChange({ ...data, exportedCsv: true });
  };

  const wordCount = countVietnameseWords(data.explanation100to150);
  const wordCountGood = wordCount >= 100 && wordCount <= 165;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold">
            TIẾT 2 • THỰC HÀNH 2 (45–50 PHÚT)
          </span>
          <span className="text-xs font-semibold text-slate-500">Chuẩn đầu ra: CĐR 2</span>
        </div>
        <h2 className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900">
          Bảo vệ Dữ liệu &amp; Hồ sơ Bệnh án Điện tử (EMR / DICOM De-identification)
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          <strong>Mục tiêu:</strong> Nhận diện dữ liệu sức khỏe nhạy cảm; hiểu giới hạn của ẩn danh; thực hành giảm định danh trực tiếp trên dữ liệu giả lập (gồm bảng EMR và metadata DICOM thiết bị y sinh) và chọn kênh chia sẻ đúng quy định.
        </p>
        <div className="mt-3 p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs sm:text-sm text-sky-900">
          <strong>Tình huống (Mục 4.1):</strong> Một sinh viên nhận được bảng tính chứa mã bệnh nhân, họ tên, ngày sinh, số điện thoại, chẩn đoán và thẻ metadata ảnh DICOM từ thiết bị. Sinh viên muốn gửi tệp qua email cá nhân để làm bài tại nhà. Nhóm cần giảm định danh tối thiểu phục vụ học tập và xuất tệp đã xử lý.
        </div>
      </div>

      {/* Interactive De-identification Workbench */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-50 text-teal-700">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Bảng tính Giảm định danh Trực quan (Dữ liệu 100% giả lập)
              </h3>
              <p className="text-xs text-slate-500">
                Chọn thao tác xử lý cho từng cột phía dưới để giảm rủi ro nhận diện xuống mức tối thiểu trước khi xuất tệp CSV.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Xuất tệp CSV đã xử lý (Nộp CĐR 2)
          </button>
        </div>

        {/* Risk Meter */}
        <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${riskLevel.color}`}>
          <div className="flex items-start gap-2.5">
            {riskScore <= 15 ? (
              <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <div className="font-bold">Chỉ số nguy cơ tái định danh hiện tại: {riskScore}/100 — {riskLevel.label}</div>
              <div className="opacity-90 mt-0.5">
                Lưu ý chuyên môn: Giảm định danh giúp giảm mạnh nguy cơ lộ danh tính nhưng không bao giờ đạt 0% tuyệt đối nếu bị kết hợp với nguồn dữ liệu bên ngoài.
              </div>
            </div>
          </div>
          <div className="w-full sm:w-44 h-2.5 bg-white/80 rounded-full overflow-hidden shrink-0 border border-black/5">
            <div className={`h-full transition-all duration-300 ${riskLevel.bar}`} style={{ width: `${riskScore}%` }} />
          </div>
        </div>

        {/* Column Action Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-slate-800 mb-1.5">1. Mã mẫu (M001–M005)</div>
            <select
              value={columnActions.sampleId}
              onChange={(e) => setAction('sampleId', e.target.value as ColumnAction)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
            >
              <option value="keep">Giữ mã mẫu ngẫu nhiên (không giữ bảng khóa)</option>
              <option value="remove">Xóa cột</option>
            </select>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-slate-800 mb-1.5">2. Họ tên giả lập</div>
            <select
              value={columnActions.fullName}
              onChange={(e) => setAction('fullName', e.target.value as ColumnAction)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
            >
              <option value="keep">Giữ nguyên (Rủi ro cao!)</option>
              <option value="remove">Loại bỏ hoàn toàn khỏi bản bài tập</option>
            </select>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-slate-800 mb-1.5">3. Ngày sinh</div>
            <select
              value={columnActions.dob}
              onChange={(e) => setAction('dob', e.target.value as ColumnAction)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
            >
              <option value="keep">Giữ nguyên ngày/tháng/năm sinh</option>
              <option value="age_group">Chuyển thành Nhóm tuổi (30–39, 40–49...)</option>
              <option value="remove">Xóa hoàn toàn</option>
            </select>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-slate-800 mb-1.5">4. Số điện thoại giả</div>
            <select
              value={columnActions.phone}
              onChange={(e) => setAction('phone', e.target.value as ColumnAction)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
            >
              <option value="keep">Giữ nguyên (Rủi ro cao!)</option>
              <option value="remove">Loại bỏ hoàn toàn khỏi bản bài tập</option>
            </select>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-slate-800 mb-1.5">5. Chẩn đoán giả lập</div>
            <select
              value={columnActions.diagnosis}
              onChange={(e) => setAction('diagnosis', e.target.value as ColumnAction)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
            >
              <option value="keep">Giữ lại phục vụ mục tiêu học tập (đã giảm định danh)</option>
              <option value="remove">Xóa cột</option>
            </select>
          </div>

          <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200">
            <div className="text-xs font-bold text-indigo-900 mb-1.5">
              6. Header DICOM thiết bị (Mở rộng KTYS)
            </div>
            <select
              value={columnActions.dicomHeader}
              onChange={(e) => setAction('dicomHeader', e.target.value as ColumnAction)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-indigo-300 text-xs"
            >
              <option value="keep">Giữ nguyên (Chứa PID &amp; Tên trong header!)</option>
              <option value="strip_dicom_phi">Tách bỏ PHI (chỉ giữ mã máy &amp; loại khảo sát)</option>
              <option value="remove">Xóa toàn bộ cột DICOM</option>
            </select>
          </div>
        </div>

        {/* Live Data Preview Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 font-bold">
              <tr>
                {columnActions.sampleId === 'keep' && <th className="px-3.5 py-2.5">Mã mẫu</th>}
                {columnActions.fullName === 'keep' && (
                  <th className="px-3.5 py-2.5 bg-rose-50 text-rose-800">Họ tên (Định danh!)</th>
                )}
                {columnActions.dob !== 'remove' && (
                  <th className={`px-3.5 py-2.5 ${columnActions.dob === 'keep' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'}`}>
                    {columnActions.dob === 'age_group' ? 'Nhóm tuổi (Đã tổng quát hóa)' : 'Ngày sinh'}
                  </th>
                )}
                {columnActions.phone === 'keep' && (
                  <th className="px-3.5 py-2.5 bg-rose-50 text-rose-800">Số điện thoại (Định danh!)</th>
                )}
                {columnActions.diagnosis === 'keep' && <th className="px-3.5 py-2.5">Chẩn đoán</th>}
                {columnActions.dicomHeader !== 'remove' && (
                  <th className={`px-3.5 py-2.5 ${columnActions.dicomHeader === 'keep' ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-800'}`}>
                    {columnActions.dicomHeader === 'strip_dicom_phi' ? 'DICOM Metadata (Đã lọc PHI)' : 'DICOM Header thô'}
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {TH2_MOCK_DATASET.map((row) => (
                <tr key={row.sampleId} className="hover:bg-slate-50">
                  {columnActions.sampleId === 'keep' && (
                    <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-800">
                      {row.sampleId}
                      {row.isCoreCurriculum && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 font-sans">
                          Mẫu GT
                        </span>
                      )}
                    </td>
                  )}
                  {columnActions.fullName === 'keep' && (
                    <td className="px-3.5 py-2.5 text-rose-700 font-medium">{row.fullName}</td>
                  )}
                  {columnActions.dob !== 'remove' && (
                    <td className="px-3.5 py-2.5 font-mono">
                      {columnActions.dob === 'age_group' ? row.ageGroup : row.dob}
                    </td>
                  )}
                  {columnActions.phone === 'keep' && (
                    <td className="px-3.5 py-2.5 font-mono text-rose-700">{row.phone}</td>
                  )}
                  {columnActions.diagnosis === 'keep' && (
                    <td className="px-3.5 py-2.5 text-slate-800">{row.diagnosis}</td>
                  )}
                  {columnActions.dicomHeader !== 'remove' && (
                    <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-600">
                      {columnActions.dicomHeader === 'strip_dicom_phi' ? row.dicomStripped : row.dicomHeader}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data.exportedCsv && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Đã xuất tệp dữ liệu CSV giảm định danh thành công! Bạn có thể mở kiểm tra bằng Excel và lưu vào thư mục bài nộp theo hướng dẫn giảng viên.
          </div>
        )}
      </div>

      {/* Safe Sharing Channel Quiz */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <Lock className="w-4 h-4 text-teal-600" />
          Lựa chọn kênh lưu trữ &amp; chia sẻ dữ liệu học tập an toàn
        </h3>
        <div className="grid sm:grid-cols-3 gap-3">
          {[
            {
              id: 'personal_email',
              title: 'Gửi qua Gmail cá nhân / Zalo nhóm',
              desc: 'Gửi bảng dữ liệu gốc qua email cá nhân để mang về nhà làm tiếp.',
              ok: false,
            },
            {
              id: 'public_ai',
              title: 'Tải lên ChatGPT / AI công cộng',
              desc: 'Nhờ AI thống kê nhanh tỷ lệ bệnh và xuất biểu đồ.',
              ok: false,
            },
            {
              id: 'approved_encrypted',
              title: 'Thư mục nội bộ được phê duyệt',
              desc: 'Chỉ lưu bản ĐÃ GIẢM ĐỊNH DANH vào thư mục/LMS chính thức do giảng viên chỉ định.',
              ok: true,
            },
          ].map((opt) => {
            const picked = data.sharingChannelChoice === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...data, sharingChannelChoice: opt.id })}
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                  picked
                    ? opt.ok
                      ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                      : 'bg-rose-50 border-rose-400 ring-1 ring-rose-400'
                    : 'bg-slate-50 border-slate-200 hover:border-teal-300'
                }`}
              >
                <div className="font-bold text-xs text-slate-900">{opt.title}</div>
                <div className="text-[11px] text-slate-600 mt-1">{opt.desc}</div>
              </button>
            );
          })}
        </div>
        {data.sharingChannelChoice && (
          <div
            className={`text-xs p-3 rounded-xl ${
              data.sharingChannelChoice === 'approved_encrypted'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-rose-50 text-rose-900 border border-rose-200'
            }`}
          >
            {data.sharingChannelChoice === 'approved_encrypted'
              ? 'Chính xác! Dữ liệu chỉ được lưu/nộp trên kênh nội bộ được phê duyệt sau khi đã giảm định danh phù hợp mục tiêu.'
              : 'Không an toàn! Không gửi dữ liệu người bệnh qua email cá nhân, mạng xã hội hoặc tải lên công cụ AI công cộng.'}
          </div>
        )}
      </div>

      {/* Phiếu kết quả TH2 (Section 4.5) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <Database className="w-5 h-5 text-teal-600" />
          Phiếu Kết quả Thực hành 2 — Phân loại trường dữ liệu (Mục 4.5)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border border-slate-200 rounded-xl overflow-hidden">
            <thead className="bg-slate-100 text-slate-700 font-bold">
              <tr>
                <th className="p-3 w-44">Trường dữ liệu</th>
                <th className="p-3 w-64">Phân loại (Định danh / Nhạy cảm / Khác)</th>
                <th className="p-3">Cách xử lý đề xuất của nhóm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(
                [
                  ['fullName', 'Họ tên'],
                  ['phone', 'Số điện thoại'],
                  ['dob', 'Ngày sinh'],
                  ['diagnosis', 'Chẩn đoán'],
                  ['sampleId', 'Mã mẫu'],
                  ['dicomHeader', 'DICOM Header (KTYS)'],
                ] as [keyof TH2Data['columnCategories'], string][]
              ).map(([key, label]) => (
                <tr key={key}>
                  <td className="p-3 font-semibold text-slate-800">{label}</td>
                  <td className="p-3">
                    <select
                      value={columnCategories[key]}
                      onChange={(e) => setCategory(key, e.target.value as ColumnCategory)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      {CATEGORY_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">
                    <input
                      type="text"
                      value={worksheetNotes[key]}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          worksheetNotes: { ...worksheetNotes, [key]: e.target.value },
                        })
                      }
                      placeholder="Nhập biện pháp xử lý (loại bỏ / nhóm tuổi / tách PHI / giữ mã mẫu)..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Discussion + 100-150 word explanation */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
              Câu hỏi thảo luận (Mục 4.4)
            </h4>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                1. Vì sao xóa họ tên chưa chắc đã làm dữ liệu trở thành dữ liệu ẩn danh?
              </label>
              <textarea
                rows={2}
                value={data.discussionAnswers.q1}
                onChange={(e) =>
                  onChange({
                    ...data,
                    discussionAnswers: { ...data.discussionAnswers, q1: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                2. Trong thực tế, ai có thẩm quyền cho phép truy cập/chia sẻ dữ liệu bệnh án?
              </label>
              <textarea
                rows={2}
                value={data.discussionAnswers.q2}
                onChange={(e) =>
                  onChange({
                    ...data,
                    discussionAnswers: { ...data.discussionAnswers, q2: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                3. Khi cần chia sẻ dữ liệu phục vụ nghiên cứu/đào tạo, cần kiểm tra điều kiện nào?
              </label>
              <textarea
                rows={2}
                value={data.discussionAnswers.q3}
                onChange={(e) =>
                  onChange({
                    ...data,
                    discussionAnswers: { ...data.discussionAnswers, q3: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                  Đoạn giải thích 100–150 từ (Sản phẩm nộp TH2)
                </label>
                <span
                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                    wordCountGood
                      ? 'bg-emerald-100 text-emerald-800'
                      : wordCount > 0
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {wordCount} / 100–150 từ
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-2">
                Trình bày các trường đã loại bỏ/biến đổi, mục đích học tập và giới hạn của biện pháp giảm định danh.
              </p>
              <textarea
                rows={8}
                value={data.explanation100to150}
                onChange={(e) => onChange({ ...data, explanation100to150: e.target.value })}
                placeholder="Nhóm chúng em đã thực hiện loại bỏ các trường định danh trực tiếp gồm Họ tên, Số điện thoại và tách bỏ mã định danh người bệnh trong thẻ DICOM header..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs leading-relaxed outline-none focus:ring-2 focus:ring-teal-500"
              />
              {wordCount > 0 && wordCount < 100 && (
                <div className="mt-1.5 text-[11px] text-amber-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Cần viết thêm khoảng {100 - wordCount} từ để đạt chuẩn 100–150 từ.
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onNextTab}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
              >
                Chuyển sang Tiết 3 (TH3)
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
