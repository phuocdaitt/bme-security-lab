import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { INSTRUCTOR_ANSWER_KEY, INSTRUCTOR_CHECKLIST } from '../data/curriculum';
import {
  createAccountByInstructor,
  deleteAccountByInstructor,
  getInstructorDashboard,
  gradeStudentSubmission,
  importStudentsRoster,
  resetStudentPassword,
  updateAccountByInstructor,
  updateLabSettings,
} from '../services/labApi';
import type {
  InstructorRubric,
  LabSettings,
  ManagedAccount,
  StudentRecord,
  UserRole,
} from '../types/lab';
import { downloadCsv, parseStudentCsv } from '../utils/csv';
import { calculateAutoScores, calculateRubricTotal } from '../utils/scoring';

interface InstructorDashboardProps {
  token: string;
  currentUserEmail: string;
  onSettingsUpdated: (settings: LabSettings) => void;
}

export const InstructorDashboard: React.FC<InstructorDashboardProps> = ({
  token,
  currentUserEmail,
  onSettingsUpdated,
}) => {
  const [tab, setTab] = useState<'students' | 'accounts' | 'roster' | 'settings' | 'guide'>('students');
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [accounts, setAccounts] = useState<ManagedAccount[]>([]);
  const [settings, setSettings] = useState<LabSettings | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'submitted' | 'graded'>('all');
  const [toast, setToast] = useState('');

  // Account management filters & modals
  const [accSearch, setAccSearch] = useState('');
  const [accRoleFilter, setAccRoleFilter] = useState<'all' | 'student' | 'instructor'>('all');
  const [accStateFilter, setAccStateFilter] = useState<'all' | 'active' | 'locked'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<ManagedAccount | null>(null);
  const [resetPwdTarget, setResetPwdTarget] = useState<ManagedAccount | null>(null);
  const [customResetPwd, setCustomResetPwd] = useState('');

  // Create account form
  const [newAccEmail, setNewAccEmail] = useState('');
  const [newAccName, setNewAccName] = useState('');
  const [newAccId, setNewAccId] = useState('');
  const [newAccClass, setNewAccClass] = useState('');
  const [newAccRole, setNewAccRole] = useState<UserRole>('student');
  const [newAccPwd, setNewAccPwd] = useState('');
  const [newAccMustChange, setNewAccMustChange] = useState(true);

  // Edit account form
  const [editName, setEditName] = useState('');
  const [editId, setEditId] = useState('');
  const [editClass, setEditClass] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('student');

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
      setAccounts(res.accounts || []);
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

  const filteredAccounts = accounts.filter((a) => {
    const matchText =
      !accSearch.trim() ||
      a.email.toLowerCase().includes(accSearch.toLowerCase()) ||
      a.fullName.toLowerCase().includes(accSearch.toLowerCase()) ||
      a.studentId.toLowerCase().includes(accSearch.toLowerCase()) ||
      a.className.toLowerCase().includes(accSearch.toLowerCase());
    const matchRole = accRoleFilter === 'all' || a.role === accRoleFilter;
    const matchState =
      accStateFilter === 'all' ||
      (accStateFilter === 'active' && a.isActive) ||
      (accStateFilter === 'locked' && !a.isActive);
    return matchText && matchRole && matchState;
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

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createAccountByInstructor(token, {
      email: newAccEmail,
      fullName: newAccName,
      studentId: newAccId,
      className: newAccClass,
      role: newAccRole,
      password: newAccPwd,
      mustChangePassword: newAccMustChange,
    });
    if (res.ok) {
      showToast(`Đã tạo tài khoản ${newAccEmail} thành công!`);
      setShowCreateModal(false);
      setNewAccEmail('');
      setNewAccName('');
      setNewAccId('');
      setNewAccClass('');
      setNewAccRole('student');
      setNewAccPwd('');
      setNewAccMustChange(true);
      fetchDashboard();
    } else {
      showToast(res.error || 'Không thể tạo tài khoản.');
    }
  };

  const openEditModal = (acc: ManagedAccount) => {
    setEditingAccount(acc);
    setEditName(acc.fullName);
    setEditId(acc.studentId);
    setEditClass(acc.className);
    setEditRole(acc.role);
  };

  const handleSaveEditAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    const res = await updateAccountByInstructor(token, editingAccount.email, {
      fullName: editName,
      studentId: editId,
      className: editClass,
      role: editRole,
    });
    if (res.ok) {
      showToast(`Đã cập nhật thông tin tài khoản ${editingAccount.email}.`);
      setEditingAccount(null);
      fetchDashboard();
    } else {
      showToast(res.error || 'Lỗi cập nhật tài khoản.');
    }
  };

  const handleToggleLock = async (acc: ManagedAccount) => {
    const nextActive = !acc.isActive;
    const res = await updateAccountByInstructor(token, acc.email, { isActive: nextActive });
    if (res.ok) {
      showToast(nextActive ? `Đã mở khóa tài khoản ${acc.email}.` : `Đã khóa tài khoản ${acc.email}.`);
      fetchDashboard();
    } else {
      showToast(res.error || 'Không thể thay đổi trạng thái tài khoản.');
    }
  };

  const handleDeleteAccount = async (acc: ManagedAccount) => {
    if (!window.confirm(`Xác nhận XÓA vĩnh viễn tài khoản ${acc.fullName} (${acc.email}) cùng toàn bộ dữ liệu bài làm?`)) {
      return;
    }
    const res = await deleteAccountByInstructor(token, acc.email);
    if (res.ok) {
      showToast(`Đã xóa tài khoản ${acc.email}.`);
      fetchDashboard();
    } else {
      showToast(res.error || 'Không thể xóa tài khoản.');
    }
  };

  const handleConfirmResetPwd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPwdTarget) return;
    const res = await resetStudentPassword(token, resetPwdTarget.email, customResetPwd);
    if (res.ok) {
      showToast(
        customResetPwd.trim()
          ? `Đã đặt lại mật khẩu mới cho ${resetPwdTarget.email}.`
          : `Đã đặt lại mật khẩu mặc định (${defaultPassword}) cho ${resetPwdTarget.email}.`
      );
      setResetPwdTarget(null);
      setCustomResetPwd('');
      fetchDashboard();
    } else {
      showToast(res.error || 'Lỗi đặt lại mật khẩu.');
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
      return [`sv${num}@${allowedDomain}`, `Sinh viên mẫu ${num}`, `2253010${num}`, 'K48'];
    });
    downloadCsv('Mau_Danh_sach_Sinh_vien.csv', ['email', 'full_name', 'student_id', 'class_name'], sampleRows);
  };

  const handleExportAccountsCsv = () => {
    const headers = ['Email', 'Ho_ten', 'MSSV_MaGV', 'Lop_DonVi', 'Vai_tro', 'Trang_thai', 'Doi_MK_lan_dau', 'Dang_nhap_gan_nhat'];
    const rows = accounts.map((a) => [
      a.email,
      a.fullName,
      a.studentId,
      a.className,
      a.role === 'instructor' ? 'Giảng viên' : 'Sinh viên',
      a.isActive ? 'Hoạt động' : 'Đang khóa',
      a.mustChangePassword ? 'Chưa đổi' : 'Đã đổi',
      a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleString('vi-VN') : 'Chưa đăng nhập',
    ]);
    downloadCsv(`Danh_sach_Tai_khoan_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    showToast('Đã xuất danh sách tài khoản CSV.');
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
    downloadCsv(`Bang_diem_Bai7_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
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
            ['students', 'Bài làm & Chấm điểm', Users],
            ['accounts', `Quản lý Tài khoản (${accounts.length})`, UserCog],
            ['roster', 'Nhập danh sách CSV', Upload],
            ['settings', 'Cấu hình Lớp', Settings],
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
                        <button
                          type="button"
                          onClick={() => openGradeModal(st)}
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold cursor-pointer"
                        >
                          Xem &amp; Chấm
                        </button>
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

      {/* TAB 2: Full Account Management for Instructor */}
      {tab === 'accounts' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <UserCog className="w-5 h-5 text-indigo-600" />
                Quản lý Tài khoản Hệ thống (Sinh viên &amp; Giảng viên)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tạo mới, chỉnh sửa thông tin, phân quyền vai trò, khóa/mở khóa, đặt lại mật khẩu hoặc xóa tài khoản.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportAccountsCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Xuất DS tài khoản
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Tạo tài khoản mới
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={accSearch}
                onChange={(e) => setAccSearch(e.target.value)}
                placeholder="Tìm theo email, họ tên, MSSV hoặc lớp..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <select
              value={accRoleFilter}
              onChange={(e) => setAccRoleFilter(e.target.value as typeof accRoleFilter)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
            >
              <option value="all">Mọi vai trò</option>
              <option value="student">Sinh viên</option>
              <option value="instructor">Giảng viên</option>
            </select>
            <select
              value={accStateFilter}
              onChange={(e) => setAccStateFilter(e.target.value as typeof accStateFilter)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
            >
              <option value="all">Mọi trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="locked">Đang khóa</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-100 text-slate-700 font-bold">
                <tr>
                  <th className="p-3">Tài khoản</th>
                  <th className="p-3">MSSV / Mã</th>
                  <th className="p-3">Lớp / Đơn vị</th>
                  <th className="p-3 text-center">Vai trò</th>
                  <th className="p-3 text-center">Trạng thái</th>
                  <th className="p-3 text-center">Đăng nhập cuối</th>
                  <th className="p-3 text-right">Quản lý</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredAccounts.map((acc) => {
                  const isSelf = acc.email.toLowerCase() === currentUserEmail.toLowerCase();
                  return (
                    <tr key={acc.email} className={`hover:bg-slate-50 ${!acc.isActive ? 'bg-rose-50/40' : ''}`}>
                      <td className="p-3">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{acc.fullName}</span>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[10px]">
                              Bạn
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">{acc.email}</div>
                      </td>
                      <td className="p-3 font-mono text-slate-700">{acc.studentId || '—'}</td>
                      <td className="p-3 text-slate-600">{acc.className || '—'}</td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            acc.role === 'instructor'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-teal-100 text-teal-800'
                          }`}
                        >
                          {acc.role === 'instructor' ? 'Giảng viên' : 'Sinh viên'}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        {acc.isActive ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            Hoạt động
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                            Đang khóa
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center text-[11px] text-slate-500">
                        {acc.lastLoginAt ? new Date(acc.lastLoginAt).toLocaleString('vi-VN') : 'Chưa đăng nhập'}
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 cursor-pointer"
                            title="Sửa thông tin & vai trò"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetPwdTarget(acc);
                              setCustomResetPwd('');
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800 cursor-pointer"
                            title="Đặt lại mật khẩu"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          {!isSelf && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleLock(acc)}
                                className={`p-1.5 rounded-lg cursor-pointer ${
                                  acc.isActive
                                    ? 'bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700'
                                    : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-700'
                                }`}
                                title={acc.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                              >
                                {acc.isActive ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAccount(acc)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 cursor-pointer"
                                title="Xóa tài khoản"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredAccounts.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      Không tìm thấy tài khoản nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Bulk Roster Import */}
      {tab === 'roster' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Upload className="w-4 h-4 text-indigo-600" />
              Nhập danh sách Sinh viên hàng loạt từ CSV / Excel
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
            Hỗ trợ các cột: <code className="bg-slate-100 px-1 rounded">email, full_name, student_id, class_name</code>. Toàn bộ sinh viên mới sẽ được cấp mật khẩu mặc định hiện tại (<strong className="font-mono">{defaultPassword}</strong>) và yêu cầu đổi ở lần đăng nhập đầu tiên.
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
      )}

      {/* TAB 4: Class Settings */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-4"
        >
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600" />
            Cấu hình Đăng nhập &amp; Thời lượng tiết
          </h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tên miền email sinh viên cho phép đăng ký / tự đăng nhập
            </label>
            <input
              type="text"
              value={allowedDomain}
              onChange={(e) => setAllowedDomain(e.target.value)}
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
            <span>Cho phép mọi email hợp lệ đăng ký / đăng nhập</span>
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

      {/* TAB 5: Answer Key & Pre-lab Checklist */}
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

      {/* MODAL: Create Account */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-teal-700 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                Tạo tài khoản mới
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateAccount} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Địa chỉ Email *</label>
                <input
                  type="email"
                  required
                  value={newAccEmail}
                  onChange={(e) => setNewAccEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={newAccName}
                    onChange={(e) => setNewAccName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">MSSV / Mã GV</label>
                  <input
                    type="text"
                    value={newAccId}
                    onChange={(e) => setNewAccId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Lớp / Đơn vị</label>
                  <input
                    type="text"
                    value={newAccClass}
                    onChange={(e) => setNewAccClass(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vai trò</label>
                  <select
                    value={newAccRole}
                    onChange={(e) => setNewAccRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                  >
                    <option value="student">Sinh viên</option>
                    <option value="instructor">Giảng viên</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mật khẩu (để trống sẽ dùng mật khẩu mặc định: <span className="font-mono">{defaultPassword}</span>)
                </label>
                <input
                  type="text"
                  value={newAccPwd}
                  onChange={(e) => setNewAccPwd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <label className="flex items-center gap-2 text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={newAccMustChange}
                  onChange={(e) => setNewAccMustChange(e.target.checked)}
                  className="w-4 h-4 accent-teal-600"
                />
                <span>Yêu cầu đổi mật khẩu ở lần đăng nhập đầu tiên</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  Tạo tài khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Account */}
      {editingAccount && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-indigo-700 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Edit3 className="w-4 h-4" />
                Chỉnh sửa tài khoản
              </h3>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditAccount} className="p-5 space-y-3 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-slate-600">
                {editingAccount.email}
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">MSSV / Mã GV</label>
                  <input
                    type="text"
                    value={editId}
                    onChange={(e) => setEditId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Lớp / Đơn vị</label>
                  <input
                    type="text"
                    value={editClass}
                    onChange={(e) => setEditClass(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
              {editingAccount.email.toLowerCase() !== currentUserEmail.toLowerCase() && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vai trò</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                  >
                    <option value="student">Sinh viên</option>
                    <option value="instructor">Giảng viên</option>
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Reset Password */}
      {resetPwdTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-amber-600 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <KeyRound className="w-4 h-4" />
                Đặt lại mật khẩu tài khoản
              </h3>
              <button
                type="button"
                onClick={() => setResetPwdTarget(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmResetPwd} className="p-5 space-y-3 text-xs">
              <p className="text-slate-600">
                Đặt lại mật khẩu cho <strong>{resetPwdTarget.fullName}</strong> (
                <span className="font-mono">{resetPwdTarget.email}</span>). Người dùng sẽ được yêu cầu đổi mật khẩu sau khi đăng nhập lại.
              </p>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mật khẩu mới (để trống để đặt về mật khẩu mặc định <span className="font-mono">{defaultPassword}</span>)
                </label>
                <input
                  type="text"
                  value={customResetPwd}
                  onChange={(e) => setCustomResetPwd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetPwdTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                >
                  Xác nhận đặt lại
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Grading */}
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
