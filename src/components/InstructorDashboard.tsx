import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  UserCheck,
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
import { downloadCsv, parseStudentCsv, type ParsedStudentRow } from '../utils/csv';
import { downloadSampleStudentExcel, parseStudentExcelOrCsvFile } from '../utils/excel';
import {
  calculateAutoScores,
  calculateRubricTotal,
  evaluateOverallResult,
  type OverallRank,
} from '../utils/scoring';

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
  const [tab, setTab] = useState<'analytics' | 'students' | 'accounts' | 'roster' | 'settings' | 'guide'>('analytics');
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [accounts, setAccounts] = useState<ManagedAccount[]>([]);
  const [settings, setSettings] = useState<LabSettings | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'submitted' | 'graded'>('all');
  const [attendanceFilter, setAttendanceFilter] = useState<'all' | 'present' | 'absent'>('all');
  const [toast, setToast] = useState('');

  // Account management filters & modals
  const [accSearch, setAccSearch] = useState('');
  const [accListTab, setAccListTab] = useState<'student' | 'staff'>('student');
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

  // Roster import state (Excel / CSV + Manual multi-row entry)
  const [rosterMode, setRosterMode] = useState<'excel' | 'manual'>('excel');
  const [excelPreviewRows, setExcelPreviewRows] = useState<ParsedStudentRow[]>([]);
  const [excelFileName, setExcelFileName] = useState('');
  const [excelError, setExcelError] = useState('');
  const [csvText, setCsvText] = useState('');
  const [manualRows, setManualRows] = useState<ParsedStudentRow[]>([
    { email: '', fullName: '', studentId: '', className: '' },
    { email: '', fullName: '', studentId: '', className: '' },
    { email: '', fullName: '', studentId: '', className: '' },
  ]);

  // Settings form
  const [allowedDomain, setAllowedDomain] = useState('student.ctump.edu.vn');
  const [instructorDomain, setInstructorDomain] = useState('ctump.edu.vn');
  const [allowAnyEmail, setAllowAnyEmail] = useState(false);
  const [defaultPassword, setDefaultPassword] = useState('123456');
  const [instructorDefaultPassword, setInstructorDefaultPassword] = useState('12345');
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
        setInstructorDomain(res.settings.instructorDomain || 'ctump.edu.vn');
        setAllowAnyEmail(res.settings.allowAnyEmail);
        setDefaultPassword(res.settings.defaultPassword || '123456');
        setInstructorDefaultPassword(res.settings.instructorDefaultPassword || '12345');
        setPeriodMinutes(res.settings.periodMinutes || 45);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDashboard();
  }, [token]);

  // Compute rich analytics across all students
  const studentRowsWithStats = students.map((st) => {
    const present = Boolean(st.lastLoginAt) || st.submission?.status === 'submitted' || st.submission?.status === 'graded';
    const auto = st.submission
      ? calculateAutoScores(st.submission)
      : { th1: 0, th2: 0, th3: 0, th4: 0, th5: 0, total: 0 };
    const overall = st.submission
      ? evaluateOverallResult(st.submission)
      : {
          perPeriod: { th1: 0, th2: 0, th3: 0, th4: 0, th5: 0 },
          averagePercent: 0,
          passed: false,
          rank: 'Chưa đạt' as OverallRank,
          headline: '',
          message: '',
        };
    const rubricTotal =
      st.submission?.status === 'graded' ? calculateRubricTotal(st.submission.instructor_rubric) : null;
    const finalScore10 = rubricTotal !== null ? rubricTotal : auto.total;

    return {
      student: st,
      present,
      auto,
      overall,
      rubricTotal,
      finalScore10,
    };
  });

  const totalCount = studentRowsWithStats.length;
  const presentCount = studentRowsWithStats.filter((r) => r.present).length;
  const absentCount = totalCount - presentCount;
  const attendancePct = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;
  const pwdChangedCount = students.filter((s) => !s.mustChangePassword).length;
  const submittedCount = students.filter(
    (s) => s.submission?.status === 'submitted' || s.submission?.status === 'graded'
  ).length;
  const gradedCount = students.filter((s) => s.submission?.status === 'graded').length;
  const passedCount = studentRowsWithStats.filter((r) => r.overall.passed).length;
  const passRatePct = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  const avgClassScore =
    totalCount > 0
      ? Math.round(
          (studentRowsWithStats.reduce((sum, r) => sum + r.finalScore10, 0) / totalCount) * 100
        ) / 100
      : 0;
  const maxScore = totalCount > 0 ? Math.max(...studentRowsWithStats.map((r) => r.finalScore10)) : 0;
  const minScore = totalCount > 0 ? Math.min(...studentRowsWithStats.map((r) => r.finalScore10)) : 0;

  const avgByPeriod = (['th1', 'th2', 'th3', 'th4', 'th5'] as const).map((k) => ({
    key: k.toUpperCase(),
    pct:
      totalCount > 0
        ? Math.round(
            studentRowsWithStats.reduce((sum, r) => sum + r.overall.perPeriod[k], 0) / totalCount
          )
        : 0,
  }));

  const rankDistribution: { rank: OverallRank; count: number; color: string }[] = [
    { rank: 'Xuất sắc', count: studentRowsWithStats.filter((r) => r.overall.rank === 'Xuất sắc').length, color: 'bg-blue-700' },
    { rank: 'Giỏi', count: studentRowsWithStats.filter((r) => r.overall.rank === 'Giỏi').length, color: 'bg-blue-500' },
    { rank: 'Khá', count: studentRowsWithStats.filter((r) => r.overall.rank === 'Khá').length, color: 'bg-sky-500' },
    { rank: 'Đạt', count: studentRowsWithStats.filter((r) => r.overall.rank === 'Đạt').length, color: 'bg-amber-500' },
    { rank: 'Chưa đạt', count: studentRowsWithStats.filter((r) => r.overall.rank === 'Chưa đạt').length, color: 'bg-rose-500' },
  ];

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

  const filteredAnalyticsRows = studentRowsWithStats.filter((r) => {
    if (attendanceFilter === 'present') return r.present;
    if (attendanceFilter === 'absent') return !r.present;
    return true;
  });

  const studentAccounts = accounts.filter((a) => a.role === 'student');
  const staffAccounts = accounts.filter((a) => a.role === 'instructor' || a.role === 'admin');

  const filteredAccounts = (accListTab === 'student' ? studentAccounts : staffAccounts).filter((a) => {
    const matchText =
      !accSearch.trim() ||
      a.email.toLowerCase().includes(accSearch.toLowerCase()) ||
      a.fullName.toLowerCase().includes(accSearch.toLowerCase()) ||
      a.studentId.toLowerCase().includes(accSearch.toLowerCase()) ||
      a.className.toLowerCase().includes(accSearch.toLowerCase());
    const matchState =
      accStateFilter === 'all' ||
      (accStateFilter === 'active' && a.isActive) ||
      (accStateFilter === 'locked' && !a.isActive);
    return matchText && matchState;
  });

  // ===== Export Attendance CSV =====
  const handleExportAttendanceCsv = () => {
    const headers = [
      'STT',
      'MSSV',
      'Ho_va_ten',
      'Email',
      'Lop',
      'Diem_danh',
      'Thoi_diem_diem_danh',
      'Nhom',
      'So_may',
      'Doi_MK_lan_dau',
    ];
    const rows: (string | number)[][] = studentRowsWithStats.map((r, idx) => [
      idx + 1,
      r.student.studentId,
      r.student.fullName,
      r.student.email,
      r.student.className || '',
      r.present ? 'Có mặt' : 'Vắng mặt',
      r.student.lastLoginAt ? new Date(r.student.lastLoginAt).toLocaleString('vi-VN') : '',
      r.student.submission?.group_info?.groupName || '',
      r.student.submission?.group_info?.computerNumber || '',
      r.student.mustChangePassword ? 'Chưa đổi' : 'Đã đổi',
    ]);
    rows.push([]);
    rows.push(['TỔNG KẾT ĐIỂM DANH', `Tổng SV: ${totalCount}`, `Có mặt: ${presentCount} (${attendancePct}%)`, `Vắng mặt: ${absentCount}`, '', '', '', '', '', '']);
    downloadCsv(`Diem_danh_Bai7_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    showToast('Đã xuất danh sách Điểm danh CSV (mở chuẩn trên Excel).');
  };

  // ===== Export Complete Class Grade Summary CSV =====
  const handleExportGradebook = () => {
    const headers = [
      'STT',
      'MSSV',
      'Ho_va_ten',
      'Email',
      'Lop',
      'Nhom',
      'Diem_danh',
      'TH1_%',
      'TH2_%',
      'TH3_%',
      'TH4_%',
      'TH5_%',
      'TB_5_tiet_%',
      'Xep_loai_5_tiet',
      'Diem_Tu_dong_10',
      'Rubric_Nguy_co_2',
      'Rubric_Thao_tac_3',
      'Rubric_Tinh_huong_3',
      'Rubric_Bao_cao_2',
      'Diem_Chinh_thuc_10',
      'Trang_thai',
      'Nhan_xet_GV',
    ];
    const rows: (string | number)[][] = studentRowsWithStats.map((item, idx) => {
      const s = item.student;
      const sub = s.submission;
      const r = sub?.instructor_rubric || {
        riskIdentification: 0,
        protectionActions: 0,
        caseAnalysis: 0,
        reportAndTeamwork: 0,
      };
      return [
        idx + 1,
        s.studentId,
        s.fullName,
        s.email,
        s.className,
        sub?.group_info?.groupName || '',
        item.present ? 'Có mặt' : 'Vắng mặt',
        item.overall.perPeriod.th1,
        item.overall.perPeriod.th2,
        item.overall.perPeriod.th3,
        item.overall.perPeriod.th4,
        item.overall.perPeriod.th5,
        item.overall.averagePercent,
        item.overall.rank,
        item.auto.total,
        r.riskIdentification,
        r.protectionActions,
        r.caseAnalysis,
        r.reportAndTeamwork,
        item.rubricTotal !== null ? item.rubricTotal : '',
        sub?.status === 'graded' ? 'Đã chấm' : sub?.status === 'submitted' ? 'Đã nộp' : 'Đang làm',
        sub?.instructor_note || '',
      ];
    });
    rows.push([]);
    rows.push([
      'TỔNG KẾT LỚP',
      `Tổng SV: ${totalCount}`,
      `Có mặt: ${presentCount}`,
      `Vắng: ${absentCount}`,
      `Đạt (≥50%): ${passedCount} (${passRatePct}%)`,
      `Điểm TB: ${avgClassScore}/10`,
      `Cao nhất: ${maxScore}`,
      `Thấp nhất: ${minScore}`,
      `Xuất sắc: ${rankDistribution[0].count}`,
      `Giỏi: ${rankDistribution[1].count}`,
      `Khá: ${rankDistribution[2].count}`,
      `Đạt: ${rankDistribution[3].count}`,
      `Chưa đạt: ${rankDistribution[4].count}`,
    ]);
    downloadCsv(`Tong_ket_diem_Bai7_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    showToast('Đã xuất Bảng tổng kết điểm toàn bộ danh sách sinh viên (CSV).');
  };

  // ===== Handlers =====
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
    if (!window.confirm(`Xác nhận XÓA vĩnh viễn tài khoản ${acc.fullName} (${acc.email})?`)) return;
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
      showToast('Không tìm thấy dòng email hợp lệ nào trong dữ liệu vừa dán.');
      return;
    }
    const res = await importStudentsRoster(token, parsed);
    if (res.ok) {
      showToast(`Đã nhập thành công ${res.imported} sinh viên vào danh sách lớp!`);
      setCsvText('');
      fetchDashboard();
    } else {
      showToast(res.error || 'Lỗi nhập danh sách.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelError('');
    setExcelFileName(file.name);
    const result = await parseStudentExcelOrCsvFile(file);
    if (result.error) {
      setExcelError(result.error);
      setExcelPreviewRows([]);
    } else {
      setExcelPreviewRows(result.rows);
      if (result.skippedCount > 0) {
        showToast(
          `Đã đọc ${result.rows.length} sinh viên hợp lệ (bỏ qua ${result.skippedCount} dòng thiếu email).`
        );
      } else {
        showToast(`Đã đọc ${result.rows.length} sinh viên từ file ${file.name}. Kiểm tra và bấm Xác nhận nhập.`);
      }
    }
    e.target.value = '';
  };

  const handleConfirmExcelImport = async () => {
    if (excelPreviewRows.length === 0) return;
    const res = await importStudentsRoster(token, excelPreviewRows);
    if (res.ok) {
      showToast(`Đã nhập thành công ${res.imported} sinh viên từ file Excel vào hệ thống!`);
      setExcelPreviewRows([]);
      setExcelFileName('');
      fetchDashboard();
    } else {
      showToast(res.error || 'Lỗi nhập danh sách từ Excel.');
    }
  };

  const updateManualRow = (idx: number, field: keyof ParsedStudentRow, value: string) => {
    setManualRows((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  };

  const addManualRows = (count = 1) => {
    setManualRows((prev) => [
      ...prev,
      ...Array.from({ length: count }, () => ({
        email: '',
        fullName: '',
        studentId: '',
        className: '',
      })),
    ]);
  };

  const removeManualRow = (idx: number) => {
    setManualRows((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const handleSaveManualRoster = async () => {
    const valid = manualRows
      .map((r) => ({
        email: r.email.trim().toLowerCase(),
        fullName: r.fullName.trim() || r.email.trim().split('@')[0] || '',
        studentId: r.studentId.trim() || (r.email.trim().split('@')[0] || '').toUpperCase(),
        className: r.className.trim(),
      }))
      .filter((r) => r.email && r.email.includes('@'));

    if (valid.length === 0) {
      showToast('Vui lòng nhập ít nhất 1 dòng có địa chỉ Email sinh viên hợp lệ.');
      return;
    }

    const res = await importStudentsRoster(token, valid);
    if (res.ok) {
      showToast(`Đã thêm thành công ${res.imported} sinh viên vào danh sách lớp!`);
      setManualRows([
        { email: '', fullName: '', studentId: '', className: '' },
        { email: '', fullName: '', studentId: '', className: '' },
        { email: '', fullName: '', studentId: '', className: '' },
      ]);
      fetchDashboard();
    } else {
      showToast(res.error || 'Lỗi lưu danh sách nhập thủ công.');
    }
  };

  const handleDownloadSampleExcel = async () => {
    await downloadSampleStudentExcel(allowedDomain);
    showToast('Đã tải file Excel mẫu (.xlsx) thành công.');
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

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await updateLabSettings(
      token,
      allowedDomain,
      allowAnyEmail,
      defaultPassword,
      periodMinutes,
      instructorDomain,
      instructorDefaultPassword
    );
    if (res.ok) {
      showToast('Đã lưu cấu hình lớp học thành công!');
      if (settings) {
        onSettingsUpdated({
          ...settings,
          allowedDomain,
          instructorDomain,
          allowAnyEmail,
          defaultPassword,
          instructorDefaultPassword,
          periodMinutes,
        });
      }
      fetchDashboard();
    }
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 bg-[#0b4da2] text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2 border border-blue-400/50">
          <CheckCircle2 className="w-4 h-4 text-sky-200" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top KPI Cards (hidden on print) */}
      <div className="no-print grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          ['Tổng sinh viên', totalCount, 'text-slate-900', 'bg-white border-blue-100'],
          ['Có mặt (Điểm danh)', `${presentCount}/${totalCount}`, 'text-blue-700', 'bg-blue-50/70 border-blue-200'],
          ['Vắng mặt', absentCount, 'text-rose-600', 'bg-white border-blue-100'],
          ['Đã nộp bài', submittedCount, 'text-emerald-700', 'bg-white border-blue-100'],
          ['Tỷ lệ Đạt (≥50%)', `${passRatePct}%`, 'text-blue-800', 'bg-white border-blue-100'],
          ['Điểm TB lớp', `${avgClassScore}/10`, 'text-blue-700', 'bg-blue-50/70 border-blue-200'],
        ].map(([label, val, cls, box], idx) => (
          <div key={idx} className={`rounded-2xl border p-3.5 shadow-xs ${box as string}`}>
            <div className="text-[11px] text-slate-500 font-semibold">{label as string}</div>
            <div className={`text-xl font-extrabold mt-1 font-mono ${cls as string}`}>{val as string | number}</div>
          </div>
        ))}
      </div>

      {/* Compact Single-Row Navigation Tabs + Quick Exports (hidden on print) */}
      <div className="no-print bg-white rounded-2xl border border-blue-100 px-2.5 py-2 flex items-center justify-between gap-2 overflow-x-auto shadow-xs">
        <div className="flex items-center gap-1 shrink-0">
          {[
            ['analytics', 'Thống kê', BarChart3],
            ['students', 'Chấm điểm', Users],
            ['accounts', `Tài khoản (${accounts.length})`, UserCog],
            ['roster', 'Nhập SV', FileSpreadsheet],
            ['settings', 'Cấu hình', Settings],
            ['guide', 'Đáp án GV', BookOpen],
          ].map(([id, label, IconComp]) => {
            const Icon = IconComp as React.FC<{ className?: string }>;
            return (
              <button
                key={id as string}
                type="button"
                onClick={() => setTab(id as typeof tab)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                  tab === id
                    ? 'btn-3d-blue'
                    : 'bg-blue-50/70 text-slate-700 hover:bg-blue-100/80 hover:text-blue-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {label as string}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 pl-2 border-l border-blue-100 shrink-0">
          <button
            type="button"
            onClick={fetchDashboard}
            className="btn-3d-white inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleExportAttendanceCsv}
            className="btn-3d-white inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            Điểm danh
          </button>
          <button
            type="button"
            onClick={handleExportGradebook}
            className="btn-3d-emerald inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            Tổng kết
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-3d-blue inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            In PDF
          </button>
        </div>
      </div>

      {/* TAB 1: ANALYTICS, ATTENDANCE & FULL CLASS SCORE SUMMARY */}
      {tab === 'analytics' && (
        <div className="no-print space-y-5">
          <div className="grid lg:grid-cols-12 gap-5">
            {/* Ranking Distribution */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-blue-100 p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                  <Award className="w-4 h-4 text-blue-600" />
                  Thống kê Xếp loại 5 tiết toàn lớp
                </h3>
                <span className="text-xs font-bold text-blue-700">
                  Đạt ≥50%: {passedCount}/{totalCount} SV ({passRatePct}%)
                </span>
              </div>
              <div className="space-y-2.5">
                {rankDistribution.map((item) => {
                  const pct = totalCount > 0 ? Math.round((item.count / totalCount) * 100) : 0;
                  return (
                    <div key={item.rank} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-700">{item.rank}</span>
                        <span className="font-mono text-slate-800">
                          {item.count} SV ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-blue-50 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${item.color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-blue-50 text-center text-xs">
                <div className="p-2 rounded-xl bg-blue-50/70">
                  <div className="text-[10px] text-slate-500 font-semibold">Điểm TB</div>
                  <div className="font-mono font-extrabold text-blue-800">{avgClassScore}</div>
                </div>
                <div className="p-2 rounded-xl bg-emerald-50">
                  <div className="text-[10px] text-slate-500 font-semibold">Cao nhất</div>
                  <div className="font-mono font-extrabold text-emerald-700">{maxScore}</div>
                </div>
                <div className="p-2 rounded-xl bg-rose-50">
                  <div className="text-[10px] text-slate-500 font-semibold">Thấp nhất</div>
                  <div className="font-mono font-extrabold text-rose-700">{minScore}</div>
                </div>
              </div>
            </div>

            {/* Period Completion Averages + Attendance Summary */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-blue-100 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-blue-600" />
                  Tỷ lệ hoàn thành trung bình từng tiết
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  Đã đổi MK: {pwdChangedCount}/{totalCount} • Đã chấm: {gradedCount}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2.5 pt-1">
                {avgByPeriod.map((p) => (
                  <div key={p.key} className="flex flex-col items-center">
                    <div className="w-full h-28 bg-blue-50 rounded-xl flex items-end p-1.5 border border-blue-100">
                      <div
                        className="w-full bg-gradient-to-t from-blue-700 to-sky-400 rounded-lg transition-all"
                        style={{ height: `${Math.max(8, p.pct)}%` }}
                      />
                    </div>
                    <div className="mt-1.5 text-xs font-extrabold font-mono text-blue-800">{p.pct}%</div>
                    <div className="text-[11px] font-bold text-slate-500">{p.key}</div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between text-xs">
                <div>
                  <div className="font-extrabold text-blue-950">Tỷ lệ Điểm danh chuyên cần</div>
                  <div className="text-blue-800 mt-0.5">
                    Có mặt: <strong>{presentCount}</strong> • Vắng mặt: <strong>{absentCount}</strong>
                  </div>
                </div>
                <div className="text-2xl font-extrabold font-mono text-blue-700">{attendancePct}%</div>
              </div>
            </div>
          </div>

          {/* Complete Attendance & Score Summary Table */}
          <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-xs space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                Bảng Điểm danh &amp; Tổng kết Điểm toàn bộ Danh sách Sinh viên ({filteredAnalyticsRows.length})
              </h3>
              <div className="flex items-center gap-2">
                <select
                  value={attendanceFilter}
                  onChange={(e) => setAttendanceFilter(e.target.value as typeof attendanceFilter)}
                  className="px-3 py-1.5 rounded-xl border border-blue-200 text-xs font-semibold outline-none bg-white"
                >
                  <option value="all">Tất cả ({totalCount})</option>
                  <option value="present">Có mặt ({presentCount})</option>
                  <option value="absent">Vắng mặt ({absentCount})</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-blue-100 rounded-xl overflow-hidden">
                <thead className="bg-blue-50 text-blue-950 font-bold">
                  <tr>
                    <th className="p-2.5 text-center w-10">STT</th>
                    <th className="p-2.5">Sinh viên</th>
                    <th className="p-2.5 text-center">Điểm danh</th>
                    <th className="p-2.5 text-center">TH1–TH5 (%)</th>
                    <th className="p-2.5 text-center">TB 5 tiết</th>
                    <th className="p-2.5 text-center">Xếp loại</th>
                    <th className="p-2.5 text-center">Điểm /10</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50">
                  {filteredAnalyticsRows.map((item, idx) => (
                    <tr key={item.student.email} className="hover:bg-blue-50/40">
                      <td className="p-2.5 text-center font-mono text-slate-500">{idx + 1}</td>
                      <td className="p-2.5">
                        <div className="font-bold text-slate-900">{item.student.fullName}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {item.student.studentId} • {item.student.email}
                        </div>
                      </td>
                      <td className="p-2.5 text-center">
                        {item.present ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            Có mặt
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                            Vắng mặt
                          </span>
                        )}
                      </td>
                      <td className="p-2.5 text-center font-mono text-[11px] text-slate-600">
                        {item.overall.perPeriod.th1} · {item.overall.perPeriod.th2} · {item.overall.perPeriod.th3} ·{' '}
                        {item.overall.perPeriod.th4} · {item.overall.perPeriod.th5}
                      </td>
                      <td className="p-2.5 text-center font-mono font-extrabold text-blue-800">
                        {item.overall.averagePercent}%
                      </td>
                      <td className="p-2.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.overall.passed
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {item.overall.rank}
                        </span>
                      </td>
                      <td className="p-2.5 text-center font-mono font-extrabold text-slate-900">
                        {item.finalScore10}
                        {item.rubricTotal !== null && (
                          <span className="ml-1 text-[10px] font-sans text-blue-600">(GV)</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PRINT-ONLY A4 CLASS ATTENDANCE & SCORE SUMMARY REPORT */}
      <div className="print-only bg-white p-6 space-y-5 text-slate-900">
        <div className="border-b-2 border-blue-900 pb-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/ctump-logo.png" alt="Logo CTUMP" className="w-14 h-14 object-contain rounded-full" />
            <div>
              <div className="text-xs font-bold uppercase text-blue-900">Trường Đại học Y Dược Cần Thơ</div>
              <h1 className="text-lg font-extrabold">BẢNG ĐIỂM DANH &amp; TỔNG KẾT ĐIỂM THỰC HÀNH BÀI 7</h1>
              <div className="text-xs text-slate-600">An toàn Phần mềm, Dữ liệu và An ninh Mạng Y tế</div>
            </div>
          </div>
          <div className="text-xs text-right">
            <div>Ngày xuất: {new Date().toLocaleDateString('vi-VN')}</div>
            <div>Tổng SV: <strong>{totalCount}</strong> | Có mặt: <strong>{presentCount}</strong> | Vắng: <strong>{absentCount}</strong></div>
            <div>Tỷ lệ Đạt: <strong>{passRatePct}%</strong> | Điểm TB: <strong>{avgClassScore}/10</strong></div>
          </div>
        </div>

        <table className="w-full border border-slate-400 text-[10.5px] text-left">
          <thead className="bg-blue-50 font-bold">
            <tr>
              <th className="p-1.5 border border-slate-300 text-center">STT</th>
              <th className="p-1.5 border border-slate-300">MSSV</th>
              <th className="p-1.5 border border-slate-300">Họ và tên</th>
              <th className="p-1.5 border border-slate-300">Email</th>
              <th className="p-1.5 border border-slate-300 text-center">Điểm danh</th>
              <th className="p-1.5 border border-slate-300 text-center">TB 5 tiết</th>
              <th className="p-1.5 border border-slate-300 text-center">Xếp loại</th>
              <th className="p-1.5 border border-slate-300 text-center">Điểm /10</th>
            </tr>
          </thead>
          <tbody>
            {studentRowsWithStats.map((item, idx) => (
              <tr key={item.student.email}>
                <td className="p-1.5 border border-slate-300 text-center">{idx + 1}</td>
                <td className="p-1.5 border border-slate-300 font-mono">{item.student.studentId}</td>
                <td className="p-1.5 border border-slate-300 font-semibold">{item.student.fullName}</td>
                <td className="p-1.5 border border-slate-300 font-mono text-[9.5px]">{item.student.email}</td>
                <td className="p-1.5 border border-slate-300 text-center">{item.present ? 'Có mặt' : 'Vắng'}</td>
                <td className="p-1.5 border border-slate-300 text-center font-mono">{item.overall.averagePercent}%</td>
                <td className="p-1.5 border border-slate-300 text-center">{item.overall.rank}</td>
                <td className="p-1.5 border border-slate-300 text-center font-mono font-bold">{item.finalScore10}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end pt-4 text-xs text-center">
          <div className="w-56">
            <div className="font-bold uppercase">Giảng viên phụ trách</div>
            <div className="italic text-slate-500">(Ký và ghi rõ họ tên)</div>
            <div className="h-14" />
          </div>
        </div>
      </div>

      {/* TAB 2: Students & Grading */}
      {tab === 'students' && (
        <div className="no-print bg-white rounded-2xl border border-blue-100 p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-blue-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm email, họ tên hoặc MSSV..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-blue-500"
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
            <table className="w-full text-left text-xs border border-blue-100 rounded-xl overflow-hidden">
              <thead className="bg-blue-50 text-blue-950 font-bold">
                <tr>
                  <th className="p-3">Sinh viên</th>
                  <th className="p-3">Mật khẩu</th>
                  <th className="p-3">Nhóm</th>
                  <th className="p-3 text-center">Tự động (TH1–5)</th>
                  <th className="p-3 text-center">Trạng thái</th>
                  <th className="p-3 text-center">Điểm Rubric</th>
                  <th className="p-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {filteredStudents.map((st) => {
                  const sub = st.submission;
                  const auto = sub ? calculateAutoScores(sub) : { th1: 0, th2: 0, th3: 0, th4: 0, th5: 0, total: 0 };
                  const rTotal = sub?.status === 'graded' ? calculateRubricTotal(sub.instructor_rubric) : null;
                  return (
                    <tr key={st.email} className="hover:bg-blue-50/40">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{st.fullName}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {st.studentId} • {st.email}
                        </div>
                      </td>
                      <td className="p-3">
                        {st.mustChangePassword ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            Mặc định
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            Đã đổi ✓
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-slate-600">{sub?.group_info?.groupName || '—'}</td>
                      <td className="p-3 text-center font-mono font-bold text-blue-700">
                        {auto.total}/10
                        <div className="text-[10px] font-normal text-slate-400">
                          {auto.th1} · {auto.th2} · {auto.th3} · {auto.th4} · {auto.th5}
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            sub?.status === 'graded'
                              ? 'bg-blue-100 text-blue-800'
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
                      <td className="p-3 text-center font-mono font-extrabold text-blue-800">
                        {rTotal !== null ? `${rTotal}/10` : '—'}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => openGradeModal(st)}
                          className="btn-3d-blue px-3 py-1.5 rounded-lg font-bold cursor-pointer"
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
                      Không có sinh viên phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Full Account Management — Strictly Separated Student List vs Instructor/Admin List */}
      {tab === 'accounts' && (
        <div className="no-print bg-white rounded-2xl border border-blue-100 p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <UserCog className="w-5 h-5 text-blue-600" />
              Quản lý Tài khoản (Tách riêng Danh sách Sinh viên &amp; Giảng viên)
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportAccountsCsv}
                className="btn-3d-white inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Xuất DS tài khoản
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewAccRole(accListTab === 'staff' ? 'instructor' : 'student');
                  setShowCreateModal(true);
                }}
                className="btn-3d-blue inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                {accListTab === 'staff' ? 'Thêm Giảng viên / Admin' : 'Thêm Sinh viên'}
              </button>
            </div>
          </div>

          {/* Dedicated Sub-Tabs: Student List vs Instructor & Admin List */}
          <div className="flex flex-wrap gap-2 p-1.5 bg-blue-50/70 rounded-2xl border border-blue-100 w-fit">
            <button
              type="button"
              onClick={() => setAccListTab('student')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                accListTab === 'student'
                  ? 'btn-3d-blue'
                  : 'text-slate-600 hover:text-blue-800'
              }`}
            >
              Danh sách Sinh viên ({studentAccounts.length})
            </button>
            <button
              type="button"
              onClick={() => setAccListTab('staff')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                accListTab === 'staff'
                  ? 'btn-3d-blue'
                  : 'text-slate-600 hover:text-blue-800'
              }`}
            >
              Danh sách Giảng viên &amp; Admin ({staffAccounts.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-blue-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={accSearch}
                onChange={(e) => setAccSearch(e.target.value)}
                placeholder={
                  accListTab === 'student'
                    ? 'Tìm email sinh viên, họ tên, MSSV hoặc lớp...'
                    : 'Tìm email giảng viên, tài khoản admin hoặc họ tên...'
                }
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={accStateFilter}
              onChange={(e) => setAccStateFilter(e.target.value as typeof accStateFilter)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
            >
              <option value="all">Mọi trạng thái</option>
              <option value="active">Hoạt động</option>
              <option value="locked">Đang khóa</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-blue-100 rounded-xl overflow-hidden">
              <thead className="bg-blue-50 text-blue-950 font-bold">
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
              <tbody className="divide-y divide-blue-50">
                {filteredAccounts.map((acc) => {
                  const isSelf = acc.email.toLowerCase() === currentUserEmail.toLowerCase();
                  return (
                    <tr key={acc.email} className={`hover:bg-blue-50/40 ${!acc.isActive ? 'bg-rose-50/40' : ''}`}>
                      <td className="p-3">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{acc.fullName}</span>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 text-[10px]">Bạn</span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">{acc.email}</div>
                      </td>
                      <td className="p-3 font-mono text-slate-700">{acc.studentId || '—'}</td>
                      <td className="p-3 text-slate-600">{acc.className || '—'}</td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            acc.role === 'admin'
                              ? 'bg-slate-900 text-white'
                              : acc.role === 'instructor'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {acc.role === 'admin'
                            ? 'Admin'
                            : acc.role === 'instructor'
                            ? 'Giảng viên'
                            : 'Sinh viên'}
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
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                            title="Sửa thông tin"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetPwdTarget(acc);
                              setCustomResetPwd('');
                            }}
                            className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer"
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
                                title={acc.isActive ? 'Khóa tài khoản' : 'Mở khóa'}
                              >
                                {acc.isActive ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAccount(acc)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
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
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Import Student Roster via Excel (.xlsx/.csv) OR Manual Multi-Row Entry */}
      {tab === 'roster' && (
        <div className="no-print bg-white rounded-2xl border border-blue-100 p-5 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                Nhập Danh sách Sinh viên (File Excel hoặc Nhập thủ công)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Mật khẩu mặc định cấp tự động: <strong className="font-mono text-blue-800">{defaultPassword}</strong> (mã hóa PBKDF2-SHA256, sinh viên có thể đổi ngay lần đăng nhập đầu tiên).
              </p>
            </div>

            {/* Mode Switcher: Excel vs Manual */}
            <div className="flex gap-1.5 p-1 bg-blue-50 rounded-xl border border-blue-100">
              <button
                type="button"
                onClick={() => setRosterMode('excel')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  rosterMode === 'excel' ? 'btn-3d-blue' : 'text-slate-600 hover:text-blue-800'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                Nhập từ Excel / CSV
              </button>
              <button
                type="button"
                onClick={() => setRosterMode('manual')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  rosterMode === 'manual' ? 'btn-3d-blue' : 'text-slate-600 hover:text-blue-800'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Nhập thủ công
              </button>
            </div>
          </div>

          {rosterMode === 'excel' ? (
            <div className="space-y-4">
              {/* Template Downloads + File Upload Dropzone */}
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-dashed border-blue-300 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-blue-950">
                    Bước 1: Chọn tệp Excel (<code className="bg-white px-1 rounded">.xlsx</code>) hoặc <code className="bg-white px-1 rounded">.csv</code> chứa cột Email, Họ và tên, MSSV, Lớp
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadSampleExcel}
                      className="btn-3d-emerald inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Tải file Excel mẫu (.xlsx)
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSampleCsv}
                      className="btn-3d-white inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Tải CSV mẫu
                    </button>
                  </div>
                </div>

                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.txt"
                  onChange={handleFileUpload}
                  className="block w-full text-xs text-slate-700 bg-white p-2.5 rounded-xl border border-blue-200 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white file:font-bold hover:file:bg-blue-700 cursor-pointer"
                />

                {excelError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                    {excelError}
                  </div>
                )}
              </div>

              {/* Preview Table after reading Excel */}
              {excelPreviewRows.length > 0 && (
                <div className="space-y-3 p-4 rounded-2xl border border-blue-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-extrabold text-blue-900">
                      Xem trước từ tệp <span className="font-mono">{excelFileName}</span>: {excelPreviewRows.length} sinh viên hợp lệ
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setExcelPreviewRows([]);
                          setExcelFileName('');
                        }}
                        className="btn-3d-white px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Hủy chọn tệp
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmExcelImport}
                        className="btn-3d-blue px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Xác nhận nhập {excelPreviewRows.length} sinh viên
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto max-h-72 overflow-y-auto rounded-xl border border-blue-100">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-blue-50 text-blue-950 font-bold sticky top-0">
                        <tr>
                          <th className="p-2 text-center w-10">STT</th>
                          <th className="p-2">Email</th>
                          <th className="p-2">Họ và tên</th>
                          <th className="p-2">MSSV</th>
                          <th className="p-2">Lớp</th>
                          <th className="p-2 text-right w-12">Xóa</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50">
                        {excelPreviewRows.map((row, idx) => (
                          <tr key={`${row.email}_${idx}`} className="hover:bg-blue-50/40">
                            <td className="p-2 text-center font-mono text-slate-400">{idx + 1}</td>
                            <td className="p-2 font-mono text-blue-900">{row.email}</td>
                            <td className="p-2 font-semibold text-slate-800">{row.fullName}</td>
                            <td className="p-2 font-mono text-slate-600">{row.studentId}</td>
                            <td className="p-2 text-slate-600">{row.className}</td>
                            <td className="p-2 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setExcelPreviewRows((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Bỏ dòng này"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Quick Paste Box (Copy straight from Excel rows & paste) */}
              <div className="pt-2 border-t border-blue-100 space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Hoặc sao chép (Copy) trực tiếp các dòng từ Excel rồi dán vào đây:
                </label>
                <textarea
                  rows={5}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={handleImportCsv}
                  disabled={!csvText.trim()}
                  className="btn-3d-blue px-5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Nhập từ nội dung đã dán
                </button>
              </div>
            </div>
          ) : (
            /* Manual Multi-Row Student Roster Entry */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600">
                  Nhập trực tiếp thông tin từng sinh viên vào bảng dưới đây (có thể thêm nhiều dòng một lúc).
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => addManualRows(1)}
                    className="btn-3d-white inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm 1 dòng
                  </button>
                  <button
                    type="button"
                    onClick={() => addManualRows(5)}
                    className="btn-3d-white inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm 5 dòng
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-blue-100">
                <table className="w-full text-left text-xs">
                  <thead className="bg-blue-50 text-blue-950 font-bold">
                    <tr>
                      <th className="p-2.5 text-center w-10">STT</th>
                      <th className="p-2.5">Địa chỉ Email *</th>
                      <th className="p-2.5">Họ và tên *</th>
                      <th className="p-2.5 w-36">MSSV</th>
                      <th className="p-2.5 w-32">Lớp</th>
                      <th className="p-2.5 text-center w-12">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-50">
                    {manualRows.map((row, idx) => (
                      <tr key={idx} className="bg-white">
                        <td className="p-2 text-center font-mono text-slate-400">{idx + 1}</td>
                        <td className="p-2">
                          <input
                            type="email"
                            value={row.email}
                            onChange={(e) => updateManualRow(idx, 'email', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono text-xs outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={row.fullName}
                            onChange={(e) => updateManualRow(idx, 'fullName', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={row.studentId}
                            onChange={(e) => updateManualRow(idx, 'studentId', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono text-xs outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={row.className}
                            onChange={(e) => updateManualRow(idx, 'className', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </td>
                        <td className="p-2 text-center">
                          {manualRows.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeManualRow(idx)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs text-slate-500">
                  Số dòng hợp lệ sẵn sàng lưu:{' '}
                  <strong className="text-blue-700 font-mono">
                    {manualRows.filter((r) => r.email.trim().includes('@')).length}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleSaveManualRoster}
                  className="btn-3d-blue px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Lưu danh sách sinh viên vào hệ thống
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: Class Settings */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="no-print bg-white rounded-2xl border border-blue-100 p-6 max-w-2xl space-y-4 shadow-xs"
        >
          <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-600" />
            Cấu hình Lớp học &amp; Mật khẩu mặc định
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tên miền email Sinh viên
              </label>
              <input
                type="text"
                value={allowedDomain}
                onChange={(e) => setAllowedDomain(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tên miền email Giảng viên
              </label>
              <input
                type="text"
                value={instructorDomain}
                onChange={(e) => setInstructorDomain(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={allowAnyEmail}
              onChange={(e) => setAllowAnyEmail(e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
            <span>Cho phép mọi email hợp lệ đăng ký / đăng nhập sinh viên</span>
          </label>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                MK mặc định Sinh viên
              </label>
              <input
                type="text"
                required
                value={defaultPassword}
                onChange={(e) => setDefaultPassword(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                MK mặc định Giảng viên
              </label>
              <input
                type="text"
                required
                value={instructorDefaultPassword}
                onChange={(e) => setInstructorDefaultPassword(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Thời lượng mỗi tiết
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
            className="btn-3d-blue px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
          >
            Lưu cấu hình
          </button>
        </form>
      )}

      {/* TAB 6: Answer Key & Checklist */}
      {tab === 'guide' && (
        <div className="no-print grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-blue-100 p-5 space-y-3 shadow-xs">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              Định hướng Đáp án Chấm điểm (Mục 8.1)
            </h3>
            {INSTRUCTOR_ANSWER_KEY.map((item, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-100 text-xs">
                <div className="font-bold text-blue-900">{item.part}</div>
                <p className="text-slate-700 mt-1 leading-relaxed">{item.points}</p>
              </div>
            ))}
          </div>
          <div className="lg:col-span-5 bg-white rounded-2xl border border-blue-100 p-5 space-y-3 h-fit shadow-xs">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-blue-600" />
              Checklist Trước buổi học (Mục 9.1)
            </h3>
            <div className="space-y-2">
              {INSTRUCTOR_CHECKLIST.map((item, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl bg-blue-50/40 border border-blue-100 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checkedPrep[idx])}
                    onChange={(e) => setCheckedPrep({ ...checkedPrep, [idx]: e.target.checked })}
                    className="mt-0.5 accent-blue-600"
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
        <div className="no-print fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-gradient-to-r from-[#0b4da2] to-[#2563eb] text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                Tạo tài khoản mới
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="p-1 rounded-lg hover:bg-white/15 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateAccount} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {newAccRole === 'admin' ? 'Tên tài khoản Admin *' : 'Địa chỉ Email *'}
                </label>
                <input
                  type={newAccRole === 'admin' ? 'text' : 'email'}
                  required
                  value={newAccEmail}
                  onChange={(e) => setNewAccEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={newAccName}
                    onChange={(e) => setNewAccName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">MSSV / Mã GV</label>
                  <input
                    type="text"
                    value={newAccId}
                    onChange={(e) => setNewAccId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lớp / Đơn vị</label>
                  <input
                    type="text"
                    value={newAccClass}
                    onChange={(e) => setNewAccClass(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Vai trò</label>
                  <select
                    value={newAccRole}
                    onChange={(e) => setNewAccRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                  >
                    <option value="student">Sinh viên</option>
                    <option value="instructor">Giảng viên</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Mật khẩu (trống = mặc định <span className="font-mono">{defaultPassword}</span>)
                </label>
                <input
                  type="text"
                  value={newAccPwd}
                  onChange={(e) => setNewAccPwd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <label className="flex items-center gap-2 text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={newAccMustChange}
                  onChange={(e) => setNewAccMustChange(e.target.checked)}
                  className="w-4 h-4 accent-blue-600"
                />
                <span>Cho phép đổi mật khẩu ngay lần đăng nhập đầu tiên</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-3d-white px-4 py-2 rounded-xl font-bold cursor-pointer">
                  Hủy
                </button>
                <button type="submit" className="btn-3d-blue px-4 py-2 rounded-xl font-bold cursor-pointer">
                  Tạo tài khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Account */}
      {editingAccount && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-gradient-to-r from-[#0b4da2] to-[#2563eb] text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Edit3 className="w-4 h-4" />
                Chỉnh sửa tài khoản
              </h3>
              <button type="button" onClick={() => setEditingAccount(null)} className="p-1 rounded-lg hover:bg-white/15 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditAccount} className="p-5 space-y-3 text-xs">
              <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-100 font-mono text-blue-900">
                {editingAccount.email}
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">MSSV / Mã GV</label>
                  <input
                    type="text"
                    value={editId}
                    onChange={(e) => setEditId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lớp / Đơn vị</label>
                  <input
                    type="text"
                    value={editClass}
                    onChange={(e) => setEditClass(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              {editingAccount.email.toLowerCase() !== currentUserEmail.toLowerCase() && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Vai trò</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                  >
                    <option value="student">Sinh viên</option>
                    <option value="instructor">Giảng viên</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingAccount(null)} className="btn-3d-white px-4 py-2 rounded-xl font-bold cursor-pointer">
                  Hủy
                </button>
                <button type="submit" className="btn-3d-blue px-4 py-2 rounded-xl font-bold cursor-pointer">
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Reset Password */}
      {resetPwdTarget && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-amber-600 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <KeyRound className="w-4 h-4" />
                Đặt lại mật khẩu
              </h3>
              <button type="button" onClick={() => setResetPwdTarget(null)} className="p-1 rounded-lg hover:bg-white/15 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmResetPwd} className="p-5 space-y-3 text-xs">
              <p className="text-slate-600">
                Tài khoản: <strong>{resetPwdTarget.fullName}</strong> (<span className="font-mono">{resetPwdTarget.email}</span>)
              </p>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Mật khẩu mới (trống = mặc định <span className="font-mono">{defaultPassword}</span>)
                </label>
                <input
                  type="text"
                  value={customResetPwd}
                  onChange={(e) => setCustomResetPwd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setResetPwdTarget(null)} className="btn-3d-white px-4 py-2 rounded-xl font-bold cursor-pointer">
                  Hủy
                </button>
                <button type="submit" className="btn-3d px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer">
                  Xác nhận
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Grading */}
      {gradingStudent && gradingStudent.submission && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-[#0b4da2] to-[#2563eb] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-300" />
                  Chấm điểm Rubric 10 điểm — {gradingStudent.fullName} ({gradingStudent.studentId})
                </h3>
                <p className="text-xs text-blue-100">{gradingStudent.email}</p>
              </div>
              <button type="button" onClick={() => setGradingStudent(null)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                  <div className="font-bold text-blue-950">TH1 — Ba nguy cơ &amp; Khuyến nghị</div>
                  <p className="mt-1 text-slate-600">
                    1) {gradingStudent.submission.th1_data.worksheet.risk1 || '—'} | 2){' '}
                    {gradingStudent.submission.th1_data.worksheet.risk2 || '—'} | 3){' '}
                    {gradingStudent.submission.th1_data.worksheet.risk3 || '—'}
                  </p>
                  <p className="mt-1 text-slate-500">KN: {gradingStudent.submission.th1_data.worksheet.recommendation || '—'}</p>
                </div>
                <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                  <div className="font-bold text-blue-950">TH2 — Giải thích giảm định danh</div>
                  <p className="mt-1 text-slate-600 line-clamp-4">
                    {gradingStudent.submission.th2_data.explanation100to150 || 'Chưa viết.'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                  <div className="font-bold text-blue-950">TH4 — Phiếu sự cố Ransomware</div>
                  <p className="mt-1 text-slate-600">Báo ai: {gradingStudent.submission.th4_data.incidentReport.notifyWho || '—'}</p>
                  <p className="mt-1 text-slate-500">Tránh: {gradingStudent.submission.th4_data.incidentReport.actionsAvoided || '—'}</p>
                </div>
                <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                  <div className="font-bold text-blue-950">TH5 — Bài phản tư cá nhân</div>
                  <p className="mt-1 text-slate-600 line-clamp-4">
                    {gradingStudent.submission.th5_data.reflection150to200 || 'Chưa viết.'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveGrade} className="space-y-4 border-t border-blue-100 pt-4">
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">1. Nhận diện nguy cơ (2,0đ)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="2"
                      value={rubricForm.riskIdentification}
                      onChange={(e) => setRubricForm({ ...rubricForm, riskIdentification: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">2. Thao tác bảo vệ (3,0đ)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="3"
                      value={rubricForm.protectionActions}
                      onChange={(e) => setRubricForm({ ...rubricForm, protectionActions: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">3. Phân tích tình huống (3,0đ)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="3"
                      value={rubricForm.caseAnalysis}
                      onChange={(e) => setRubricForm({ ...rubricForm, caseAnalysis: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">4. Báo cáo &amp; làm việc nhóm (2,0đ)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="2"
                      value={rubricForm.reportAndTeamwork}
                      onChange={(e) => setRubricForm({ ...rubricForm, reportAndTeamwork: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nhận xét của giảng viên</label>
                  <textarea
                    rows={2}
                    value={gradeNote}
                    onChange={(e) => setGradeNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="text-sm font-extrabold text-blue-800">
                    Tổng điểm: {calculateRubricTotal(rubricForm)} / 10 điểm
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setGradingStudent(null)} className="btn-3d-white px-4 py-2 rounded-xl font-bold cursor-pointer">
                      Đóng
                    </button>
                    <button type="submit" className="btn-3d-blue px-5 py-2 rounded-xl font-bold cursor-pointer">
                      Lưu điểm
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
