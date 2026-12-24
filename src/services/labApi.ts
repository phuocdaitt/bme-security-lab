import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createEmptySubmission } from '../data/curriculum';
import type {
  InstructorRubric,
  LabSettings,
  LabSubmission,
  ManagedAccount,
  StudentRecord,
  UserProfile,
  UserRole,
} from '../types/lab';
import { generateSalt, hashPassword, verifyPassword } from '../utils/crypto';
import type { ParsedStudentRow } from '../utils/csv';
import { calculateAutoScores } from '../utils/scoring';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const ENV_DEFAULT_STUDENT_PASSWORD = (import.meta.env.VITE_DEFAULT_STUDENT_PASSWORD as string) || '123456';
const ENV_DEFAULT_INSTRUCTOR_PASSWORD = (import.meta.env.VITE_DEFAULT_INSTRUCTOR_PASSWORD as string) || '12345';
const ENV_ALLOWED_DOMAIN = (import.meta.env.VITE_ALLOWED_EMAIL_DOMAIN as string) || 'student.ctump.edu.vn';
const ENV_INSTRUCTOR_DOMAIN = (import.meta.env.VITE_INSTRUCTOR_EMAIL_DOMAIN as string) || 'ctump.edu.vn';

export const IS_CLOUD_MODE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const supabase: SupabaseClient | null = IS_CLOUD_MODE
  ? createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!)
  : null;

// ===== Local / Lab Mode Storage Keys =====
const LS_USERS = 'bme_lab_users_v3';
const LS_SETTINGS = 'bme_lab_settings_v3';
const LS_SUBMISSIONS = 'bme_lab_submissions_v1';
const LS_SESSION = 'bme_lab_session_v1';

interface LocalStoredUser extends UserProfile {
  passwordHash: string;
  isActive: boolean;
  createdAt: string;
}

interface StoredSession {
  token: string;
  user: UserProfile;
}

const DEFAULT_SETTINGS: LabSettings = {
  courseTitle: 'Bài 7: An toàn phần mềm, dữ liệu và an ninh mạng y tế',
  institution: 'Trường Đại học Y Dược Cần Thơ',
  allowedDomain: ENV_ALLOWED_DOMAIN,
  instructorDomain: ENV_INSTRUCTOR_DOMAIN,
  allowAnyEmail: false,
  defaultPassword: ENV_DEFAULT_STUDENT_PASSWORD,
  instructorDefaultPassword: ENV_DEFAULT_INSTRUCTOR_PASSWORD,
  periodMinutes: 45,
};

async function ensureLocalSeed(): Promise<void> {
  if (!localStorage.getItem(LS_SETTINGS)) {
    localStorage.setItem(LS_SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
  }
  if (!localStorage.getItem(LS_USERS)) {
    const adminHash = await hashPassword('Admin', generateSalt());
    const instructorHash = await hashPassword(ENV_DEFAULT_INSTRUCTOR_PASSWORD, generateSalt());
    const studentHash = await hashPassword(ENV_DEFAULT_STUDENT_PASSWORD, generateSalt());
    const now = new Date().toISOString();
    const seedUsers: LocalStoredUser[] = [
      {
        email: 'admin',
        fullName: 'Quản trị viên Hệ thống',
        studentId: 'ADMIN',
        className: 'Quản trị',
        role: 'admin',
        mustChangePassword: false,
        isActive: true,
        passwordHash: adminHash,
        lastLoginAt: null,
        createdAt: now,
      },
      {
        email: 'giangvien@ctump.edu.vn',
        fullName: 'Giảng viên Phụ trách',
        studentId: 'GV001',
        className: 'Giảng viên',
        role: 'instructor',
        mustChangePassword: true,
        isActive: true,
        passwordHash: instructorHash,
        lastLoginAt: null,
        createdAt: now,
      },
      {
        email: 'sinhvien@student.ctump.edu.vn',
        fullName: 'Sinh viên Thực tập',
        studentId: 'SV001',
        className: 'K48',
        role: 'student',
        mustChangePassword: true,
        isActive: true,
        passwordHash: studentHash,
        lastLoginAt: null,
        createdAt: now,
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
    const parsed: LocalStoredUser[] = JSON.parse(localStorage.getItem(LS_USERS) || '[]');
    return parsed.map((u) => ({
      ...u,
      isActive: u.isActive !== false,
      createdAt: u.createdAt || new Date().toISOString(),
    }));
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
      checkedActionsByRole: {
        bme_intern: raw.th1_data?.checkedActionsByRole?.bme_intern || [],
        bme_tech: raw.th1_data?.checkedActionsByRole?.bme_tech || [],
        doctor: raw.th1_data?.checkedActionsByRole?.doctor || [],
      },
      activeStep: raw.th1_data?.activeStep || 1,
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
    instructorDomain: s.instructorDomain || ENV_INSTRUCTOR_DOMAIN,
    allowAnyEmail: s.allowAnyEmail,
    periodMinutes: s.periodMinutes,
  };
}

export async function registerAccount(
  emailInput: string,
  password: string,
  fullName: string,
  studentId: string,
  className = ''
): Promise<{ ok: boolean; error?: string; token?: string; user?: UserProfile }> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Vui lòng nhập địa chỉ email hợp lệ.' };
  }
  if (!fullName.trim() || !studentId.trim()) {
    return { ok: false, error: 'Vui lòng nhập đầy đủ Họ và tên và MSSV.' };
  }
  if (password.length < 8) {
    return { ok: false, error: 'Mật khẩu phải có tối thiểu 8 ký tự.' };
  }

  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_register', {
      p_email: email,
      p_password: password,
      p_full_name: fullName.trim(),
      p_student_id: studentId.trim(),
      p_class_name: className.trim(),
    });
    if (error) return { ok: false, error: `Lỗi kết nối Supabase: ${error.message}` };
    if (!data?.ok) return { ok: false, error: data?.error || 'Đăng ký tài khoản thất bại.' };
    saveSession({ token: data.token, user: data.user });
    return { ok: true, token: data.token, user: data.user };
  }

  await ensureLocalSeed();
  const settings = getLocalSettings();
  const users = getLocalUsers();
  const domain = email.split('@')[1] || '';

  if (!settings.allowAnyEmail && domain !== settings.allowedDomain.toLowerCase()) {
    return {
      ok: false,
      error: `Vui lòng sử dụng email sinh viên thuộc tên miền @${settings.allowedDomain}.`,
    };
  }
  if (users.some((u) => u.email === email)) {
    return {
      ok: false,
      error: 'Địa chỉ email này đã tồn tại trong hệ thống. Vui lòng chuyển sang Đăng nhập.',
    };
  }

  const now = new Date().toISOString();
  const newUser: LocalStoredUser = {
    email,
    fullName: fullName.trim(),
    studentId: studentId.trim(),
    className: className.trim(),
    role: 'student',
    mustChangePassword: false,
    isActive: true,
    passwordHash: await hashPassword(password, generateSalt()),
    lastLoginAt: now,
    createdAt: now,
  };
  users.push(newUser);
  saveLocalUsers(users);

  const profile: UserProfile = {
    email: newUser.email,
    fullName: newUser.fullName,
    studentId: newUser.studentId,
    className: newUser.className,
    role: newUser.role,
    mustChangePassword: false,
    isActive: true,
    lastLoginAt: now,
  };
  const token = `local_${newUser.email}_${Date.now()}`;
  saveSession({ token, user: profile });
  return { ok: true, token, user: profile };
}

export async function login(
  emailInput: string,
  password: string,
  fullName = '',
  studentId = '',
  expectedRole: UserRole = 'student'
): Promise<{ ok: boolean; error?: string; token?: string; user?: UserProfile }> {
  const email = emailInput.trim().toLowerCase();
  if (!email) {
    return { ok: false, error: 'Vui lòng nhập thông tin tài khoản.' };
  }
  if (expectedRole !== 'admin' && email !== 'admin' && !email.includes('@')) {
    return { ok: false, error: 'Vui lòng nhập địa chỉ email hợp lệ.' };
  }

  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_login', {
      p_email: email,
      p_password: password,
      p_full_name: fullName,
      p_student_id: studentId,
      p_expected_role: expectedRole,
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

  await ensureLocalSeed();
  const settings = getLocalSettings();
  const users = getLocalUsers();
  let user = users.find((u) => u.email === email);

  if (!user) {
    // Admin must exist in seeded/managed accounts
    if (expectedRole === 'admin') {
      return { ok: false, error: 'Tài khoản quản trị hoặc mật khẩu không chính xác.' };
    }

    const domain = email.split('@')[1] || '';

    // Separate instructor login domain check (NEVER checks @student.ctump.edu.vn!)
    if (expectedRole === 'instructor') {
      const instDomain = (settings.instructorDomain || ENV_INSTRUCTOR_DOMAIN).toLowerCase();
      if (domain !== instDomain) {
        return {
          ok: false,
          error: `Email giảng viên chưa có trong danh sách giảng viên hoặc không thuộc tên miền @${instDomain}.`,
        };
      }
      const instDefPwd = settings.instructorDefaultPassword || ENV_DEFAULT_INSTRUCTOR_PASSWORD;
      if (password !== instDefPwd) {
        return {
          ok: false,
          error: 'Email giảng viên chưa có trong danh sách hoặc mật khẩu mặc định không đúng.',
        };
      }
      const now = new Date().toISOString();
      const newInst: LocalStoredUser = {
        email,
        fullName: fullName.trim() || email.split('@')[0],
        studentId: `GV_${email.split('@')[0].toUpperCase()}`,
        className: 'Giảng viên',
        role: 'instructor',
        mustChangePassword: true,
        isActive: true,
        passwordHash: await hashPassword(password, generateSalt()),
        lastLoginAt: now,
        createdAt: now,
      };
      users.push(newInst);
      saveLocalUsers(users);
      user = newInst;
    } else {
      // Student login domain check
      if (!settings.allowAnyEmail && domain !== settings.allowedDomain.toLowerCase()) {
        return {
          ok: false,
          error: `Email sinh viên chưa có trong danh sách lớp hoặc không thuộc tên miền @${settings.allowedDomain}.`,
        };
      }
      if (password !== (settings.defaultPassword || ENV_DEFAULT_STUDENT_PASSWORD)) {
        return {
          ok: false,
          error: 'Mật khẩu không đúng hoặc tài khoản sinh viên chưa đăng ký.',
        };
      }
      const now = new Date().toISOString();
      const newStudent: LocalStoredUser = {
        email,
        fullName: fullName.trim() || email.split('@')[0],
        studentId: studentId.trim() || email.split('@')[0].toUpperCase(),
        className: '',
        role: 'student',
        mustChangePassword: true,
        isActive: true,
        passwordHash: await hashPassword(password, generateSalt()),
        lastLoginAt: now,
        createdAt: now,
      };
      users.push(newStudent);
      saveLocalUsers(users);
      user = newStudent;
    }
  } else {
    // Enforce matching role portal (prevent instructor logging in as student & vice versa)
    if (expectedRole === 'student' && user.role !== 'student') {
      return {
        ok: false,
        error: 'Đây là tài khoản Giảng viên/Admin. Vui lòng chọn đúng tab Giảng viên hoặc Admin để đăng nhập.',
      };
    }
    if (expectedRole === 'instructor' && user.role !== 'instructor' && user.role !== 'admin') {
      return {
        ok: false,
        error: 'Tài khoản này thuộc danh sách Sinh viên, không thuộc danh sách Giảng viên.',
      };
    }
    if (expectedRole === 'admin' && user.role !== 'admin') {
      return { ok: false, error: 'Tài khoản này không có quyền Quản trị (Admin).' };
    }

    if (!user.isActive) {
      return { ok: false, error: 'Tài khoản của bạn đang bị khóa. Vui lòng liên hệ giảng viên/quản trị.' };
    }
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return { ok: false, error: 'Tài khoản hoặc mật khẩu không chính xác.' };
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
    isActive: user.isActive,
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
    isActive: user.isActive,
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

// ===== Instructor & Admin APIs =====
export async function getInstructorDashboard(
  token: string
): Promise<{
  ok: boolean;
  error?: string;
  settings?: LabSettings;
  students?: StudentRecord[];
  accounts?: ManagedAccount[];
}> {
  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_instructor_get_dashboard', { p_token: token });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error || 'Không có quyền truy cập.' };
    const students: StudentRecord[] = (data.students || []).map((s: StudentRecord) => ({
      ...s,
      submission: s.submission ? mergeSubmissionWithDefaults(s.email, s.submission) : createEmptySubmission(s.email),
    }));
    const accounts: ManagedAccount[] = (data.accounts || []).map((a: ManagedAccount) => ({
      ...a,
      isActive: a.isActive !== false,
    }));
    return { ok: true, settings: data.settings, students, accounts };
  }

  await ensureLocalSeed();
  const settings = getLocalSettings();
  const allUsers = getLocalUsers();
  const subs = getLocalSubmissions();

  // Strictly ONLY role === 'student' in student roster / attendance / gradebook
  const students: StudentRecord[] = allUsers
    .filter((u) => u.role === 'student')
    .sort((a, b) => a.email.localeCompare(b.email))
    .map((u) => ({
      email: u.email,
      fullName: u.fullName,
      studentId: u.studentId,
      className: u.className,
      mustChangePassword: u.mustChangePassword,
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt,
      submission: mergeSubmissionWithDefaults(u.email, subs[u.email]),
    }));

  const accounts: ManagedAccount[] = allUsers
    .sort((a, b) => a.email.localeCompare(b.email))
    .map((u) => ({
      email: u.email,
      fullName: u.fullName,
      studentId: u.studentId,
      className: u.className,
      role: u.role,
      mustChangePassword: u.mustChangePassword,
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    }));

  return { ok: true, settings, students, accounts };
}

export async function createAccountByInstructor(
  token: string,
  payload: {
    email: string;
    fullName: string;
    studentId: string;
    className: string;
    role: UserRole;
    password?: string;
    mustChangePassword?: boolean;
  }
): Promise<{ ok: boolean; error?: string }> {
  const email = payload.email.trim().toLowerCase();
  if (!email) return { ok: false, error: 'Tài khoản / Email không hợp lệ.' };
  if (payload.role !== 'admin' && !email.includes('@')) {
    return { ok: false, error: 'Địa chỉ email không hợp lệ.' };
  }

  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_instructor_manage_account', {
      p_token: token,
      p_action: 'create',
      p_payload: { ...payload, email },
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error };
    return { ok: true };
  }

  await ensureLocalSeed();
  const settings = getLocalSettings();
  const users = getLocalUsers();
  if (users.some((u) => u.email === email)) {
    return { ok: false, error: 'Tài khoản/Email này đã tồn tại trong hệ thống.' };
  }
  const fallbackPwd =
    payload.role === 'instructor'
      ? settings.instructorDefaultPassword || ENV_DEFAULT_INSTRUCTOR_PASSWORD
      : payload.role === 'admin'
      ? 'Admin'
      : settings.defaultPassword || ENV_DEFAULT_STUDENT_PASSWORD;
  const pwd = payload.password?.trim() || fallbackPwd;

  users.push({
    email,
    fullName: payload.fullName.trim() || email.split('@')[0],
    studentId: payload.studentId.trim() || email.split('@')[0].toUpperCase(),
    className: payload.className.trim(),
    role: payload.role,
    mustChangePassword: payload.mustChangePassword ?? true,
    isActive: true,
    passwordHash: await hashPassword(pwd, generateSalt()),
    lastLoginAt: null,
    createdAt: new Date().toISOString(),
  });
  saveLocalUsers(users);
  return { ok: true };
}

export async function updateAccountByInstructor(
  token: string,
  emailInput: string,
  updates: {
    fullName?: string;
    studentId?: string;
    className?: string;
    role?: UserRole;
    isActive?: boolean;
  }
): Promise<{ ok: boolean; error?: string }> {
  const email = emailInput.trim().toLowerCase();

  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_instructor_manage_account', {
      p_token: token,
      p_action: 'update',
      p_payload: { email, ...updates },
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error };
    return { ok: true };
  }

  const session = getSavedSession();
  if (session?.user.email === email && updates.isActive === false) {
    return { ok: false, error: 'Không thể tự khóa tài khoản đang đăng nhập.' };
  }

  const users = getLocalUsers();
  const target = users.find((u) => u.email === email);
  if (!target) return { ok: false, error: 'Không tìm thấy tài khoản.' };

  if (updates.fullName !== undefined && updates.fullName.trim()) target.fullName = updates.fullName.trim();
  if (updates.studentId !== undefined && updates.studentId.trim()) target.studentId = updates.studentId.trim();
  if (updates.className !== undefined) target.className = updates.className.trim();
  if (updates.role !== undefined && session?.user.email !== email) target.role = updates.role;
  if (updates.isActive !== undefined) target.isActive = updates.isActive;

  saveLocalUsers(users);
  return { ok: true };
}

export async function deleteAccountByInstructor(
  token: string,
  emailInput: string
): Promise<{ ok: boolean; error?: string }> {
  const email = emailInput.trim().toLowerCase();

  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_instructor_manage_account', {
      p_token: token,
      p_action: 'delete',
      p_payload: { email },
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error };
    return { ok: true };
  }

  const session = getSavedSession();
  if (session?.user.email === email) {
    return { ok: false, error: 'Không thể tự xóa tài khoản đang đăng nhập.' };
  }

  const users = getLocalUsers().filter((u) => u.email !== email);
  saveLocalUsers(users);
  const subs = getLocalSubmissions();
  delete subs[email];
  saveLocalSubmissions(subs);
  return { ok: true };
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
  const defPass = settings.defaultPassword || ENV_DEFAULT_STUDENT_PASSWORD;
  const now = new Date().toISOString();
  let imported = 0;

  for (const row of rows) {
    const email = row.email.trim().toLowerCase();
    if (!email || !email.includes('@')) continue;
    const existing = users.find((u) => u.email === email);
    if (existing) {
      if (existing.role === 'student') {
        existing.fullName = row.fullName;
        existing.studentId = row.studentId;
        existing.className = row.className;
      }
    } else {
      users.push({
        email,
        fullName: row.fullName,
        studentId: row.studentId,
        className: row.className,
        role: 'student',
        mustChangePassword: true,
        isActive: true,
        passwordHash: await hashPassword(defPass, generateSalt()),
        lastLoginAt: null,
        createdAt: now,
      });
    }
    imported++;
  }
  saveLocalUsers(users);
  return { ok: true, imported };
}

export async function resetStudentPassword(
  token: string,
  studentEmail: string,
  customPassword?: string
): Promise<{ ok: boolean; error?: string }> {
  if (IS_CLOUD_MODE && supabase) {
    const { data, error } = await supabase.rpc('lab_instructor_reset_password', {
      p_token: token,
      p_student_email: studentEmail,
      p_custom_password: customPassword?.trim() || null,
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error };
    return { ok: true };
  }

  const settings = getLocalSettings();
  const users = getLocalUsers();
  const target = users.find((u) => u.email === studentEmail.toLowerCase());
  if (!target) return { ok: false, error: 'Không tìm thấy tài khoản.' };
  const fallback =
    target.role === 'instructor'
      ? settings.instructorDefaultPassword || ENV_DEFAULT_INSTRUCTOR_PASSWORD
      : target.role === 'admin'
      ? 'Admin'
      : settings.defaultPassword || ENV_DEFAULT_STUDENT_PASSWORD;
  const pwd = customPassword?.trim() || fallback;
  target.passwordHash = await hashPassword(pwd, generateSalt());
  target.mustChangePassword = target.role !== 'admin';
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
  periodMinutes: number,
  instructorDomain = ENV_INSTRUCTOR_DOMAIN,
  instructorDefaultPassword = ENV_DEFAULT_INSTRUCTOR_PASSWORD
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
      instructorDomain: instructorDomain.trim().toLowerCase(),
      allowAnyEmail,
      defaultPassword,
      instructorDefaultPassword,
      periodMinutes: Math.max(30, Math.min(60, periodMinutes)),
    })
  );
  return { ok: true };
}
