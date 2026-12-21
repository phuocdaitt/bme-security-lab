import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  KeyRound,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { INSTRUCTOR_ANSWER_KEY, INSTRUCTOR_CHECKLIST } from '../data/curriculum';
import {
  getInstructorDashboard,
  gradeStudentSubmission,
  importStudentsRoster,
  resetStudentPassword,
  updateLabSettings,
} from '../services/labApi';
import type { InstructorRubric, LabSettings, StudentRecord } from '../types/lab';
import { downloadCsv, parseStudentCsv } from '../utils/csv';
import { calculateAutoScores, calculateRubricTotal } from '../utils/scoring';

interface InstructorDashboardProps {
  token: string;
  onSettingsUpdated: (settings: LabSettings) => void;
}

export const InstructorDashboard: React.FC<InstructorDashboardProps> = ({
  token,
  onSettingsUpdated,
}) => {
  const [tab, setTab] = useState<'students' | 'roster' | 'settings' | 'guide'>('students');
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [settings, setSettings] = useState<LabSettings | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'submitted' | 'graded'>('all');
  const [toast, setToast] = useState('');

  // Grading modal state
  const [gradingStudent, setGradingStudent] = useState<StudentRecord | null>(null);
  const [rubricForm, setRubricForm] = useState<InstructorRubric>({
    riskIdentification: 0,
    protectionActions: 0,
    caseAnalysis: 0,
    reportAndTeamwork: 0,
  });
  const [gradeNote, setGradeNote] = useState('');

  // Roster import state
  const [csvText, setCsvText] = useState('');
  const [singleEmail, setSingleEmail] = useState('');
  const [singleName, setSingleName] = useState('');
  const [singleId, setSingleId] = useState('');
  const [singleClass, setSingleClass] = useState('KTYS K48');

  // Settings form
  const [allowedDomain, setAllowedDomain] = useState('student.ctump.edu.vn');
  const [allowAnyEmail, setAllowAnyEmail] = useState(false);
  const [defaultPassword, setDefaultPassword] = useState('CTUMP@2026');
  const [periodMinutes, setPeriodMinutes] = useState(45);

  // Instructor pre-lab checklist
  const [checkedPrep, setCheckedPrep] = useState<Record<number, boolean>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 4000);
  };

  const fetchDashboard = async () => {
    setLoading(true);
    const res = await getInstructorDashboard(token);
    if (res.ok) {
      setStudents(res.students || []);
      if (res.settings) {
        setSettings(res.settings);
        setAllowedDomain(res.settings.allowedDomain);
        setAllowAnyEmail(res.settings.allowAnyEmail);
        setDefaultPassword(res.settings.defaultPassword || 'CTUMP@2026');
        setPeriodMinutes(res.settings.periodMinutes || 45);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDashboard();
  }, [token]);

  const filteredStudents = students.filter((s) => {
    const matchText =
      !search.trim() ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.studentId.toLowerCase().includes(search.toLowerCase());
    const st = s.submission?.status || 'in_progress';
    const matchStatus = statusFilter === 'all' || st === statusFilter;
    return matchText && matchStatus;
  });

  // Stats
  const totalCount = students.length;
  const loggedInCount = students.filter((s) => Boolean(s.lastLoginAt)).length;
  const pwdChangedCount = students.filter((s) => !s.mustChangePassword).length;
  const submittedCount = students.filter(
    (s) => s.submission?.status === 'submitted' || s.submission?.status === 'graded'
  ).length;
  const gradedCount = students.filter((s) => s.submission?.status === 'graded').length;

  const openGradeModal = (st: StudentRecord) => {
    setGradingStudent(st);
    const existing = st.submission?.instructor_rubric;
    const auto = st.submission ? calculateAutoScores(st.submission) : null;
    if (st.submission?.status === 'graded' && existing) {
      setRubricForm(existing);
    } else if (auto) {
      // Pre-suggest rubric based on auto score
      const ratio = auto.total / 10;
      setRubricForm({
        riskIdentification: Math.round(ratio * 2 * 4) / 4,
        protectionActions: Math.round(ratio * 3 * 4) / 4,
        caseAnalysis: Math.round(ratio * 3 * 4) / 4,
        reportAndTeamwork: Math.round(ratio * 2 * 4) / 4,
      });
    } else {
      setRubricForm({ riskIdentification: 0, protectionActions: 0, caseAnalysis: 0, reportAndTeamwork: 0 });
    }
    setGradeNote(st.submission?.instructor_note || '');
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingStudent) return;
    const res = await gradeStudentSubmission(token, gradingStudent.email, rubricForm, gradeNote);
    if (res.ok) {
      showToast(`Đã lưu điểm Rubric (${calculateRubricTotal(rubricForm)}/10) cho ${gradingStudent.fullName}.`);
      setGradingStudent(null);
      fetchDashboard();
    }
  };

  const handleResetPwd = async (email: string) => {
    if (!window.confirm(`Đặt lại mật khẩu mặc định (${defaultPassword}) cho sinh viên ${email}?`)) return;
    const res = await resetStudentPassword(token, email);
    if (res.ok) {
      showToast(`Đã đặt lại mật khẩu mặc định cho ${email}.`);
      fetchDashboard();
    }
  };

  const handleImportCsv = async () => {
    const parsed = parseStudentCsv(csvText);
    if (parsed.length === 0) {
      showToast('Không tìm thấy dòng email hợp lệ nào trong dữ liệu CSV.');
      return;
    }
    const res = await importStudentsRoster(token, parsed);
    if (res.ok) {
      showToast(`Đã nhập/cập nhật thành công ${res.imported} sinh viên vào danh sách lớp!`);
      setCsvText('');
      fetchDashboard();
    } else {
      showToast(res.error || 'Lỗi nhập danh sách.');
    }
  };

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleEmail.includes('@')) return;
    const res = await importStudentsRoster(token, [
      {
        email: singleEmail.trim().toLowerCase(),
        fullName: singleName.trim() || singleEmail.split('@')[0],
        studentId: singleId.trim() || singleEmail.split('@')[0].toUpperCase(),
        className: singleClass.trim() || 'Kỹ thuật Y sinh',
      },
    ]);
    if (res.ok) {
      showToast(`Đã thêm sinh viên ${singleEmail} với mật khẩu mặc định.`);
      setSingleEmail('');
      setSingleName('');
      setSingleId('');
      fetchDashboard();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(file, 'UTF-8');
  };

  const handleDownloadSampleCsv = () => {
    const sampleRows = Array.from({ length: 10 }, (_, idx) => {
      const num = String(idx + 1).padStart(3, '0');
      return [`sv${num}@${allowedDomain}`, `Sinh viên mẫu ${num}`, `2253010${num}`, 'KTYS K48'];
    });
    downloadCsv('Mau_Danh_sach_100_Sinh_vien.csv', ['email', 'full_name', 'student_id', 'class_name'], sampleRows);
  };

  const handleExportGradebook = () => {
    const headers = [
      'MSSV',
      'Ho_ten',
      'Email',
      'Lop',
      'Nhom',
      'Da_doi_MK',
      'Trang_thai',
      'Auto_TH1',
      'Auto_TH2',
      'Auto_TH3',
      'Auto_TH4',
      'Auto_TH5',
      'Tong_Tu_dong_10',
      'Rubric_Nguy_co_2',
      'Rubric_Thao_tac_3',
      'Rubric_Tinh_huong_3',
      'Rubric_Bao_cao_2',
      'Diem_Chinh_thuc_10',
      'Nhan_xet_GV',
    ];
    const rows = students.map((s) => {
      const sub = s.submission;
      const auto = sub ? calculateAutoScores(sub) : { th1: 0, th2: 0, th3: 0, th4: 0, th5: 0, total: 0 };
      const r = sub?.instructor_rubric || {
        riskIdentification: 0,
        protectionActions: 0,
        caseAnalysis: 0,
        reportAndTeamwork: 0,
      };
      return [
        s.studentId,
        s.fullName,
        s.email,
        s.className,
        sub?.group_info?.groupName || '',
        s.mustChangePassword ? 'Chưa đổi' : 'Đã đổi',
        sub?.status || 'in_progress',
        auto.th1,
        auto.th2,
        auto.th3,
        auto.th4,
        auto.th5,
        auto.total,
        r.riskIdentification,
        r.protectionActions,
        r.caseAnalysis,
        r.reportAndTeamwork,
        sub?.status === 'graded' ? calculateRubricTotal(r) : '',
        sub?.instructor_note || '',
      ];
    });
    downloadCsv(`Bang_diem_Bai7_KTYS_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    showToast('Đã xuất bảng điểm tổng hợp CSV (mở trực tiếp bằng Microsoft Excel).');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await updateLabSettings(token, allowedDomain, allowAnyEmail, defaultPassword, periodMinutes);
    if (res.ok) {
      showToast('Đã lưu cấu hình lớp học thành công!');
      if (settings) {
        onSettingsUpdated({
          ...settings,
          allowedDomain,
          allowAnyEmail,
          defaultPassword,
          periodMinutes,
        });
      }
      fetchDashboard();
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-medium flex items-center gap-2 border border-teal-500/40">
          <CheckCircle2 className="w-4 h-4 text-teal-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {[
          ['Tổng sinh viên', totalCount, 'text-slate-900'],
          ['Đã đăng nhập', loggedInCount, 'text-teal-700'],
          ['Đã đổi MK lần đầu', pwdChangedCount, 'text-emerald-700'],
          ['Đã nộp bài', submittedCount, 'text-indigo-700'],
          ['Đã chấm Rubric', gradedCount, 'text-purple-700'],
        ].map(([label, val, cls], idx) => (
          <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 font-medium">{label as string}</div>
            <div className={`text-2xl font-extrabold mt-1 ${cls as string}`}>{val as number}</div>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {[
            ['students', 'Danh sách & Chấm điểm', Users],
            ['roster', 'Nhập 100 SV (CSV)', Upload],
            ['settings', 'Cấu hình Lớp & MK mặc định', Settings],
            ['guide', 'Đáp án & Checklist GV', BookOpen],
          ].map(([id, label, IconComp]) => {
            const Icon = IconComp as React.FC<{ className?: string }>;
            return (
              <button
                key={id as string}
                type="button"
                onClick={() => setTab(id as typeof tab)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  tab === id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label as string}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchDashboard}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
          <button
            type="button"
            onClick={handleExportGradebook}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Xuất bảng điểm CSV
          </button>
        </div>
      </div>

      {/* TAB 1: Students & Grading */}
      {tab === 'students' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo email, họ tên hoặc MSSV..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
            >
              <option value="all">Tất cả trạng thái ({totalCount})</option>
              <option value="in_progress">Đang làm</option>
              <option value="submitted">Đã nộp</option>
              <option value="graded">Đã chấm</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-100 text-slate-700 font-bold">
                <tr>
                  <th className="p-3">Sinh viên</th>
                  <th className="p-3">Bảo mật MK</th>
                  <th className="p-3">Nhóm</th>
                  <th className="p-3 text-center">Tự động (TH1–5)</th>
                  <th className="p-3 text-center">Trạng thái</th>
                  <th className="p-3 text-center">Điểm Rubric</th>
                  <th className="p-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredStudents.map((st) => {
                  const sub = st.submission;
                  const auto = sub ? calculateAutoScores(sub) : { th1: 0, th2: 0, th3: 0, th4: 0, th5: 0, total: 0 };
                  const rTotal = sub?.status === 'graded' ? calculateRubricTotal(sub.instructor_rubric) : null;
                  return (
                    <tr key={st.email} className="hover:bg-slate-50">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{st.fullName}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {st.studentId} • {st.email}
                        </div>
                      </td>
                      <td className="p-3">
                        {st.mustChangePassword ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            MK mặc định
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            Đã đổi MK ✓
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-slate-600">{sub?.group_info?.groupName || '—'}</td>
                      <td className="p-3 text-center font-mono font-bold text-teal-700">
                        {auto.total}/10
                        <div className="text-[10px] font-normal text-slate-400">
                          {auto.th1} · {auto.th2} · {auto.th3} · {auto.th4} · {auto.th5}
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            sub?.status === 'graded'
                              ? 'bg-indigo-100 text-indigo-800'
                              : sub?.status === 'submitted'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {sub?.status === 'graded'
                            ? 'Đã chấm'
                            : sub?.status === 'submitted'
                            ? 'Đã nộp'
                            : 'Đang làm'}
                        </span>
                      </td>
                      <td className="p-3 text-center font-mono font-extrabold text-indigo-700">
                        {rTotal !== null ? `${rTotal}/10` : '—'}
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openGradeModal(st)}
                            className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold cursor-pointer"
                          >
                            Xem &amp; Chấm
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResetPwd(st.email)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800 cursor-pointer"
                            title="Đặt lại mật khẩu mặc định"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      Chưa có sinh viên nào phù hợp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Bulk Roster Import */}
      {tab === 'roster' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Upload className="w-4 h-4 text-indigo-600" />
                Nhập danh sách ~100 Sinh viên từ CSV / Excel
              </h3>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Tải file CSV mẫu
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Hỗ trợ các cột: <code className="bg-slate-100 px-1 rounded">email, full_name, student_id, class_name</code>. Toàn bộ sinh viên mới sẽ được cấp mật khẩu mặc định hiện tại (<strong className="font-mono">{defaultPassword}</strong>) và bắt buộc đổi ở lần đăng nhập đầu tiên.
            </p>
            <input
              type="file"
              accept=".csv,.txt"
              onChange={handleFileUpload}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold hover:file:bg-indigo-100 cursor-pointer"
            />
            <textarea
              rows={8}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={`email,full_name,student_id,class_name\nsv010@${allowedDomain},Nguyễn Văn A,2253010010,KTYS K48\nsv011@${allowedDomain},Trần Thị B,2253010011,KTYS K48`}
              className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={handleImportCsv}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
            >
              Nhập danh sách sinh viên vào hệ thống
            </button>
          </div>

          <form
            onSubmit={handleAddSingle}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5 h-fit"
          >
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-teal-600" />
              Thêm nhanh 1 sinh viên lẻ
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email sinh viên</label>
              <input
                type="email"
                required
                value={singleEmail}
                onChange={(e) => setSingleEmail(e.target.value)}
                placeholder={`mssv@${allowedDomain}`}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên</label>
              <input
                type="text"
                required
                value={singleName}
                onChange={(e) => setSingleName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">MSSV</label>
                <input
                  type="text"
                  value={singleId}
                  onChange={(e) => setSingleId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lớp</label>
                <input
                  type="text"
                  value={singleClass}
                  onChange={(e) => setSingleClass(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
            >
              Thêm sinh viên
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: Class Settings */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-4"
        >
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600" />
            Cấu hình Đăng nhập Phòng máy &amp; Thời lượng tiết
          </h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tên miền email sinh viên cho phép tự đăng nhập lần đầu
            </label>
            <input
              type="text"
              value={allowedDomain}
              onChange={(e) => setAllowedDomain(e.target.value)}
              placeholder="student.ctump.edu.vn"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={allowAnyEmail}
              onChange={(e) => setAllowAnyEmail(e.target.checked)}
              className="w-4 h-4 accent-indigo-600"
            />
            <span>Cho phép mọi email hợp lệ (kể cả Gmail/email khác) đăng nhập lần đầu bằng mật khẩu mặc định</span>
          </label>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mật khẩu mặc định cấp cho sinh viên
              </label>
              <input
                type="text"
                required
                value={defaultPassword}
                onChange={(e) => setDefaultPassword(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Thời lượng mặc định mỗi tiết (phút)
              </label>
              <select
                value={periodMinutes}
                onChange={(e) => setPeriodMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              >
                <option value={45}>45 phút / tiết</option>
                <option value={50}>50 phút / tiết</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
          >
            Lưu cấu hình lớp học
          </button>
        </form>
      )}

      {/* TAB 4: Answer Key & Pre-lab Checklist */}
      {tab === 'guide' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              Gợi ý Đáp án / Định hướng Chấm điểm (Mục 8.1)
            </h3>
            {INSTRUCTOR_ANSWER_KEY.map((item, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="font-bold text-indigo-900">{item.part}</div>
                <p className="text-slate-700 mt-1 leading-relaxed">{item.points}</p>
              </div>
            ))}
          </div>
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-teal-600" />
              Danh mục Kiểm tra Trước buổi học (Mục 9.1)
            </h3>
            <div className="space-y-2">
              {INSTRUCTOR_CHECKLIST.map((item, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checkedPrep[idx])}
                    onChange={(e) => setCheckedPrep({ ...checkedPrep, [idx]: e.target.checked })}
                    className="mt-0.5 accent-teal-600"
                  />
                  <span className={checkedPrep[idx] ? 'line-through text-slate-400' : 'text-slate-700'}>
                    {item}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Grading Modal */}
      {gradingStudent && gradingStudent.submission && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-indigo-700 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-300" />
                  Chấm điểm Rubric 10 điểm — {gradingStudent.fullName} ({gradingStudent.studentId})
                </h3>
                <p className="text-xs text-indigo-100">{gradingStudent.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setGradingStudent(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              {/* Quick review of student's written work */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-bold text-slate-800">TH1 — Ba nguy cơ &amp; Khuyến nghị</div>
                  <p className="mt-1 text-slate-600">
                    1) {gradingStudent.submission.th1_data.worksheet.risk1 || '—'} | 2){' '}
                    {gradingStudent.submission.th1_data.worksheet.risk2 || '—'} | 3){' '}
                    {gradingStudent.submission.th1_data.worksheet.risk3 || '—'}
                  </p>
                  <p className="mt-1 text-slate-500">
                    KN: {gradingStudent.submission.th1_data.worksheet.recommendation || '—'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-bold text-slate-800">TH2 — Giải thích giảm định danh</div>
                  <p className="mt-1 text-slate-600 line-clamp-4">
                    {gradingStudent.submission.th2_data.explanation100to150 || 'Chưa viết.'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-bold text-slate-800">TH4 — Phiếu sự cố Ransomware</div>
                  <p className="mt-1 text-slate-600">
                    Báo ai: {gradingStudent.submission.th4_data.incidentReport.notifyWho || '—'}
                  </p>
                  <p className="mt-1 text-slate-500">
                    Tránh: {gradingStudent.submission.th4_data.incidentReport.actionsAvoided || '—'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-bold text-slate-800">TH5 — Bài phản tư cá nhân (150–200 từ)</div>
                  <p className="mt-1 text-slate-600 line-clamp-4">
                    {gradingStudent.submission.th5_data.reflection150to200 || 'Chưa viết.'}
                  </p>
                </div>
              </div>

              {/* Rubric Form */}
              <form onSubmit={handleSaveGrade} className="space-y-4 border-t border-slate-200 pt-4">
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      1. Nhận diện nguy cơ (Tối đa 2,0đ)
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="2"
                      value={rubricForm.riskIdentification}
                      onChange={(e) =>
                        setRubricForm({ ...rubricForm, riskIdentification: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      2. Thao tác bảo vệ (Tối đa 3,0đ)
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="3"
                      value={rubricForm.protectionActions}
                      onChange={(e) =>
                        setRubricForm({ ...rubricForm, protectionActions: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      3. Phân tích tình huống (Tối đa 3,0đ)
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="3"
                      value={rubricForm.caseAnalysis}
                      onChange={(e) =>
                        setRubricForm({ ...rubricForm, caseAnalysis: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      4. Báo cáo và làm việc nhóm (Tối đa 2,0đ)
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="2"
                      value={rubricForm.reportAndTeamwork}
                      onChange={(e) =>
                        setRubricForm({ ...rubricForm, reportAndTeamwork: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nhận xét của giảng viên</label>
                  <textarea
                    rows={2}
                    value={gradeNote}
                    onChange={(e) => setGradeNote(e.target.value)}
                    placeholder="Ghi nhận điểm mạnh và nội dung cần rèn luyện thêm..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="text-sm font-extrabold text-indigo-800">
                    Tổng điểm Rubric: {calculateRubricTotal(rubricForm)} / 10 điểm
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setGradingStudent(null)}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                    >
                      Đóng
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                    >
                      Lưu điểm chính thức
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
