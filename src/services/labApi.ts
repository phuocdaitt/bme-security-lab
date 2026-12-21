import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createEmptySubmission } from '../data/curriculum';
import type {
  InstructorRubric,
  LabSettings,
  LabSubmission,
  StudentRecord,
  UserProfile,
} from '../types/lab';
import { generateSalt, hashPassword, verifyPassword } from '../utils/crypto';
import type { ParsedStudentRow } from '../utils/csv';
import { calculateAutoScores } from '../utils/scoring';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const ENV_DEFAULT_PASSWORD = (import.meta.env.VITE_DEFAULT_STUDENT_PASSWORD as string) || 'CTUMP@2026';
const ENV_ALLOWED_DOMAIN = (import.meta.env.VITE_ALLOWED_EMAIL_DOMAIN as string) || 'student.ctump.edu.vn';

export const IS_CLOUD_MODE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const supabase: SupabaseClient | null = IS_CLOUD_MODE
  ? createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!)
  : null;

// ===== Local / Lab Mode Storage Keys =====
const LS_USERS = 'bme_lab_users_v1';
const LS_SETTINGS = 'bme_lab_settings_v1';
const LS_SUBMISSIONS = 'bme_lab_submissions_v1';
const LS_SESSION = 'bme_lab_session_v1';

interface LocalStoredUser extends UserProfile {
  passwordHash: string;
}

interface StoredSession {
  token: string;
  user: UserProfile;
}

const DEFAULT_SETTINGS: LabSettings = {
  courseTitle: 'Bài 7: An toàn phần mềm, dữ liệu và an ninh mạng y tế',
  institution: 'Trường Đại học Y Dược Cần Thơ — Kỹ thuật Y sinh',
  allowedDomain: ENV_ALLOWED_DOMAIN,
  allowAnyEmail: false,
  defaultPassword: ENV_DEFAULT_PASSWORD,
  periodMinutes: 45,
};

async function ensureLocalSeed(): Promise<void> {
  if (!localStorage.getItem(LS_SETTINGS)) {
    localStorage.setItem(LS_SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
  }
  if (!localStorage.getItem(LS_USERS)) {
    const adminHash = await hashPassword('Admin@CTUMP2026', generateSalt());
    const studentDefHash = await hashPassword(ENV_DEFAULT_PASSWORD, generateSalt());
    const seedUsers: LocalStoredUser[] = [
      {
        email: 'giangvien@ctump.edu.vn',
        fullName: 'Giảng viên Phụ trách',
        studentId: 'GV001',
        className: 'Bộ môn Kỹ thuật Y sinh',
        role: 'instructor',
        mustChangePassword: false,
        passwordHash: adminHash,
        lastLoginAt: null,
      },
      {
        email: 'sv001@student.ctump.edu.vn',
        fullName: 'Nguyễn Minh Khoa',
        studentId: '2253010001',
        className: 'KTYS K48',
        role: 'student',
        mustChangePassword: true,
        passwordHash: studentDefHash,
        lastLoginAt: null,
      },
      {
        email: 'sv002@student.ctump.edu.vn',
        fullName: 'Trần Ngọc Thảo',
        studentId: '2253010002',
        className: 'KTYS K48',
        role: 'student',
        mustChangePassword: true,
        passwordHash: studentDefHash,
        lastLoginAt: null,
      },
      {
        email: 'sv003@student.ctump.edu.vn',
        fullName: 'Lê Hoàng Nam',
        studentId: '2253010003',
        className: 'KTYS K48',
        role: 'student',
        mustChangePassword: true,
        passwordHash: studentDefHash,
        lastLoginAt: null,
      },
    ];
    localStorage.setItem(LS_USERS, JSON.stringify(seedUsers));
  }
  if (!localStorage.getItem(LS_SUBMISSIONS)) {
    localStorage.setItem(LS_SUBMISSIONS, JSON.stringify({}));
  }
}

function getLocalSettings(): LabSettings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function getLocalUsers(): LocalStoredUser[] {
  try {
    return JSON.parse(localStorage.getItem(LS_USERS) || '[]');
  } catch {
    return [];
  }
}

function saveLocalUsers(users: LocalStoredUser[]): void {
  localStorage.setItem(LS_USERS, JSON.stringify(users));
}

function getLocalSubmissions(): Record<string, LabSubmission> {
  try {
    return JSON.parse(localStorage.getItem(LS_SUBMISSIONS) || '{}');
  } catch {
    return {};
  }
}

function saveLocalSubmissions(map: Record<string, LabSubmission>): void {
  localStorage.setItem(LS_SUBMISSIONS, JSON.stringify(map));
}

export function getSavedSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(LS_SESSION) || localStorage.getItem(LS_SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: StoredSession | null): void {
  if (!session) {
    sessionStorage.removeItem(LS_SESSION);
    localStorage.removeItem(LS_SESSION);
    return;
  }
  sessionStorage.setItem(LS_SESSION, JSON.stringify(session));
  localStorage.setItem(LS_SESSION, JSON.stringify(session));
}

function mergeSubmissionWithDefaults(email: string, raw: Partial<LabSubmission> | null | undefined): LabSubmission {
  const base = createEmptySubmission(email);
  if (!raw) return base;
  return {
    ...base,
    ...raw,
    user_email: email,
    group_info: { ...base.group_info, ...(raw.group_info || {}) },
    th1_data: {
      ...base.th1_data,
      ...(raw.th1_data || {}),
      quizAnswers: { ...base.th1_data.quizAnswers, ...(raw.th1_data?.quizAnswers || {}) },
      worksheet: { ...base.th1_data.worksheet, ...(raw.th1_data?.worksheet || {}) },
    },
    th2_data: {
      ...base.th2_data,
      ...(raw.th2_data || {}),
      columnActions: { ...base.th2_data.columnActions, ...(raw.th2_data?.columnActions || {}) },
      columnCategories: { ...base.th2_data.columnCategories, ...(raw.th2_data?.columnCategories || {}) },
      worksheetNotes: { ...base.th2_data.worksheetNotes, ...(raw.th2_data?.worksheetNotes || {}) },
      discussionAnswers: { ...base.th2_data.discussionAnswers, ...(raw.th2_data?.discussionAnswers || {}) },
    },
    th3_data: {
      ...base.th3_data,
      ...(raw.th3_data || {}),
      inspectedFlags: { ...base.th3_data.inspectedFlags, ...(raw.th3_data?.inspectedFlags || {}) },
      emailVerdicts: { ...base.th3_data.emailVerdicts, ...(raw.th3_data?.emailVerdicts || {}) },
      worksheet: {
        emailA: { ...base.th3_data.worksheet.emailA, ...(raw.th3_data?.worksheet?.emailA || {}) },
        emailB: { ...base.th3_data.worksheet.emailB, ...(raw.th3_data?.worksheet?.emailB || {}) },
        emailC: { ...base.th3_data.worksheet.emailC, ...(raw.th3_data?.worksheet?.emailC || {}) },
      },
    },
    th4_data: {
      ...base.th4_data,
      ...(raw.th4_data || {}),
      incidentReport: { ...base.th4_data.incidentReport, ...(raw.th4_data?.incidentReport || {}) },
    },
    th5_data: {
      ...base.th5_data,
      ...(raw.th5_data || {}),
      integratedRisks:
        Array.isArray(raw.th5_data?.integratedRisks) && raw.th5_data!.integratedRisks.length >= 5
          ? raw.th5_data!.integratedRisks
          : base.th5_data.integratedRisks,
      reviewShortAnswers: { ...base.th5_data.reviewShortAnswers, ...(raw.th5_data?.reviewShortAnswers || {}) },
      selfAssessment: { ...base.th5_data.selfAssessment, ...(raw.th5_data?.selfAssessment || {}) },
    },
    auto_scores: { ...base.auto_scores, ...(raw.auto_scores || {}) },
    instructor_rubric: { ...base.instructor_rubric, ...(raw.instructor_rubric || {}) },
  };
}

// ============================================================================
// PUBLIC API
// ============================================================================

export async function getPublicSettings(): Promise<LabSettings> {
  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_get_public_settings');
    if (!error && data) {
      return { ...DEFAULT_SETTINGS, ...data };
    }
  }
  await ensureLocalSeed();
  const s = getLocalSettings();
  return {
    courseTitle: s.courseTitle,
    institution: s.institution,
    allowedDomain: s.allowedDomain,
    allowAnyEmail: s.allowAnyEmail,
    periodMinutes: s.periodMinutes,
  };
}

export async function login(
  emailInput: string,
  password: string,
  fullName = '',
  studentId = ''
): Promise<{ ok: boolean; error?: string; token?: string; user?: UserProfile }> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Vui lòng nhập địa chỉ email hợp lệ.' };
  }

  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_login', {
      p_email: email,
      p_password: password,
      p_full_name: fullName,
      p_student_id: studentId,
    });
    if (error) {
      return { ok: false, error: `Lỗi kết nối Supabase: ${error.message}` };
    }
    if (!data?.ok) {
      return { ok: false, error: data?.error || 'Đăng nhập thất bại.' };
    }
    saveSession({ token: data.token, user: data.user });
    return { ok: true, token: data.token, user: data.user };
  }

  // Local / Lab mode
  await ensureLocalSeed();
  const settings = getLocalSettings();
  const users = getLocalUsers();
  let user = users.find((u) => u.email === email);

  if (!user) {
    const domain = email.split('@')[1] || '';
    if (!settings.allowAnyEmail && domain !== settings.allowedDomain.toLowerCase()) {
      return {
        ok: false,
        error: `Email chưa có trong danh sách lớp hoặc không thuộc tên miền @${settings.allowedDomain}.`,
      };
    }
    if (password !== (settings.defaultPassword || ENV_DEFAULT_PASSWORD)) {
      return {
        ok: false,
        error: 'Mật khẩu mặc định chưa đúng. Vui lòng dùng mật khẩu do giảng viên cấp.',
      };
    }
    const newUser: LocalStoredUser = {
      email,
      fullName: fullName.trim() || email.split('@')[0],
      studentId: studentId.trim() || email.split('@')[0].toUpperCase(),
      className: 'Kỹ thuật Y sinh',
      role: 'student',
      mustChangePassword: true,
      passwordHash: await hashPassword(password, generateSalt()),
      lastLoginAt: new Date().toISOString(),
    };
    users.push(newUser);
    saveLocalUsers(users);
    user = newUser;
  } else {
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return { ok: false, error: 'Email hoặc mật khẩu không chính xác.' };
    }
    user.lastLoginAt = new Date().toISOString();
    saveLocalUsers(users);
  }

  const profile: UserProfile = {
    email: user.email,
    fullName: user.fullName,
    studentId: user.studentId,
    className: user.className,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    lastLoginAt: user.lastLoginAt,
  };
  const token = `local_${user.email}_${Date.now()}`;
  saveSession({ token, user: profile });
  return { ok: true, token, user: profile };
}

export async function changePassword(
  token: string,
  oldPassword: string,
  newPassword: string,
  fullName?: string,
  studentId?: string
): Promise<{ ok: boolean; error?: string; user?: UserProfile }> {
  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_change_password', {
      p_token: token,
      p_old_password: oldPassword,
      p_new_password: newPassword,
      p_full_name: fullName || null,
      p_student_id: studentId || null,
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error || 'Không thể đổi mật khẩu.' };
    saveSession({ token, user: data.user });
    return { ok: true, user: data.user };
  }

  const session = getSavedSession();
  if (!session) return { ok: false, error: 'Phiên đăng nhập đã hết hạn.' };
  const users = getLocalUsers();
  const user = users.find((u) => u.email === session.user.email);
  if (!user) return { ok: false, error: 'Không tìm thấy tài khoản.' };

  const valid = await verifyPassword(oldPassword, user.passwordHash);
  if (!valid) return { ok: false, error: 'Mật khẩu hiện tại không đúng.' };
  if (newPassword === oldPassword) return { ok: false, error: 'Mật khẩu mới phải khác mật khẩu hiện tại.' };

  user.passwordHash = await hashPassword(newPassword, generateSalt());
  user.mustChangePassword = false;
  if (fullName?.trim()) user.fullName = fullName.trim();
  if (studentId?.trim()) user.studentId = studentId.trim();
  saveLocalUsers(users);

  const updatedProfile: UserProfile = {
    email: user.email,
    fullName: user.fullName,
    studentId: user.studentId,
    className: user.className,
    role: user.role,
    mustChangePassword: false,
    lastLoginAt: user.lastLoginAt,
  };
  saveSession({ token, user: updatedProfile });
  return { ok: true, user: updatedProfile };
}

export async function getMySubmission(token: string, email: string): Promise<LabSubmission> {
  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_get_my_submission', { p_token: token });
    if (!error && data?.ok && data.submission) {
      return mergeSubmissionWithDefaults(email, data.submission);
    }
  }
  await ensureLocalSeed();
  const subs = getLocalSubmissions();
  return mergeSubmissionWithDefaults(email, subs[email]);
}

export async function saveMySubmission(
  token: string,
  submission: LabSubmission
): Promise<{ ok: boolean; error?: string }> {
  const auto_scores = calculateAutoScores(submission);
  const enriched: LabSubmission = {
    ...submission,
    auto_scores,
    updated_at: new Date().toISOString(),
  };

  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_save_my_submission', {
      p_token: token,
      p_payload: {
        group_info: enriched.group_info,
        th1_data: enriched.th1_data,
        th2_data: enriched.th2_data,
        th3_data: enriched.th3_data,
        th4_data: enriched.th4_data,
        th5_data: enriched.th5_data,
        auto_scores: enriched.auto_scores,
        status: enriched.status,
      },
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error || 'Không thể lưu bài lên máy chủ.' };
    return { ok: true };
  }

  const subs = getLocalSubmissions();
  subs[enriched.user_email] = enriched;
  saveLocalSubmissions(subs);
  return { ok: true };
}

// ===== Instructor APIs =====
export async function getInstructorDashboard(
  token: string
): Promise<{ ok: boolean; error?: string; settings?: LabSettings; students?: StudentRecord[] }> {
  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_instructor_get_dashboard', { p_token: token });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error || 'Không có quyền truy cập.' };
    const students: StudentRecord[] = (data.students || []).map((s: StudentRecord) => ({
      ...s,
      submission: s.submission ? mergeSubmissionWithDefaults(s.email, s.submission) : createEmptySubmission(s.email),
    }));
    return { ok: true, settings: data.settings, students };
  }

  await ensureLocalSeed();
  const settings = getLocalSettings();
  const users = getLocalUsers().filter((u) => u.role === 'student');
  const subs = getLocalSubmissions();
  const students: StudentRecord[] = users
    .sort((a, b) => a.email.localeCompare(b.email))
    .map((u) => ({
      email: u.email,
      fullName: u.fullName,
      studentId: u.studentId,
      className: u.className,
      mustChangePassword: u.mustChangePassword,
      lastLoginAt: u.lastLoginAt,
      submission: mergeSubmissionWithDefaults(u.email, subs[u.email]),
    }));

  return { ok: true, settings, students };
}

export async function importStudentsRoster(
  token: string,
  rows: ParsedStudentRow[]
): Promise<{ ok: boolean; imported?: number; error?: string }> {
  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_instructor_import_students', {
      p_token: token,
      p_students: rows,
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error || 'Lỗi nhập danh sách.' };
    return { ok: true, imported: data.imported };
  }

  await ensureLocalSeed();
  const settings = getLocalSettings();
  const users = getLocalUsers();
  const defPass = settings.defaultPassword || ENV_DEFAULT_PASSWORD;
  let imported = 0;

  for (const row of rows) {
    const email = row.email.trim().toLowerCase();
    if (!email || !email.includes('@')) continue;
    const existing = users.find((u) => u.email === email);
    if (existing) {
      existing.fullName = row.fullName;
      existing.studentId = row.studentId;
      existing.className = row.className;
    } else {
      users.push({
        email,
        fullName: row.fullName,
        studentId: row.studentId,
        className: row.className,
        role: 'student',
        mustChangePassword: true,
        passwordHash: await hashPassword(defPass, generateSalt()),
        lastLoginAt: null,
      });
    }
    imported++;
  }
  saveLocalUsers(users);
  return { ok: true, imported };
}

export async function resetStudentPassword(
  token: string,
  studentEmail: string
): Promise<{ ok: boolean; error?: string }> {
  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_instructor_reset_password', {
      p_token: token,
      p_student_email: studentEmail,
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error };
    return { ok: true };
  }

  const settings = getLocalSettings();
  const users = getLocalUsers();
  const target = users.find((u) => u.email === studentEmail.toLowerCase());
  if (!target) return { ok: false, error: 'Không tìm thấy sinh viên.' };
  target.passwordHash = await hashPassword(settings.defaultPassword || ENV_DEFAULT_PASSWORD, generateSalt());
  target.mustChangePassword = true;
  saveLocalUsers(users);
  return { ok: true };
}

export async function gradeStudentSubmission(
  token: string,
  studentEmail: string,
  rubric: InstructorRubric,
  note: string
): Promise<{ ok: boolean; error?: string }> {
  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_instructor_grade_student', {
      p_token: token,
      p_student_email: studentEmail,
      p_rubric: rubric,
      p_note: note,
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error };
    return { ok: true };
  }

  const subs = getLocalSubmissions();
  const existing = mergeSubmissionWithDefaults(studentEmail, subs[studentEmail]);
  existing.instructor_rubric = rubric;
  existing.instructor_note = note;
  existing.status = 'graded';
  existing.updated_at = new Date().toISOString();
  subs[studentEmail] = existing;
  saveLocalSubmissions(subs);
  return { ok: true };
}

export async function updateLabSettings(
  token: string,
  allowedDomain: string,
  allowAnyEmail: boolean,
  defaultPassword: string,
  periodMinutes: number
): Promise<{ ok: boolean; error?: string }> {
  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_instructor_update_settings', {
      p_token: token,
      p_allowed_domain: allowedDomain,
      p_allow_any_email: allowAnyEmail,
      p_default_password: defaultPassword,
      p_period_minutes: periodMinutes,
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error };
    return { ok: true };
  }

  const cur = getLocalSettings();
  localStorage.setItem(
    LS_SETTINGS,
    JSON.stringify({
      ...cur,
      allowedDomain: allowedDomain.trim().toLowerCase(),
      allowAnyEmail,
      defaultPassword,
      periodMinutes: Math.max(30, Math.min(60, periodMinutes)),
    })
  );
  return { ok: true };
}
