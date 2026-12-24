-- ============================================================================
-- BÀI 7: AN TOÀN PHẦN MỀM, DỮ LIỆU & AN NINH MẠNG Y TẾ
-- Schema Supabase (PostgreSQL + pgcrypto bcrypt)
-- Hỗ trợ: Đăng nhập, Đăng ký tài khoản, Đổi mật khẩu, Quản lý tài khoản GV
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Cấu hình lớp học
CREATE TABLE IF NOT EXISTS public.lab_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  course_title TEXT NOT NULL DEFAULT 'Bài 7: An toàn phần mềm, dữ liệu và an ninh mạng y tế',
  institution TEXT NOT NULL DEFAULT 'Trường Đại học Y Dược Cần Thơ',
  allowed_domain TEXT NOT NULL DEFAULT 'student.ctump.edu.vn',
  instructor_domain TEXT NOT NULL DEFAULT 'ctump.edu.vn',
  allow_any_email BOOLEAN NOT NULL DEFAULT FALSE,
  default_password TEXT NOT NULL DEFAULT '123456',
  instructor_default_password TEXT NOT NULL DEFAULT '12345',
  period_minutes INTEGER NOT NULL DEFAULT 45,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.lab_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2. Bảng người dùng (Giảng viên + Sinh viên)
CREATE TABLE IF NOT EXISTS public.lab_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  student_id TEXT NOT NULL DEFAULT '',
  class_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'instructor', 'admin')),
  password_hash TEXT NOT NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.lab_users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

-- Tài khoản mặc định: Admin (admin/Admin), Giảng viên (giangvien@ctump.edu.vn/12345), Sinh viên (sinhvien@student.ctump.edu.vn/123456)
INSERT INTO public.lab_users (email, full_name, student_id, class_name, role, password_hash, must_change_password, is_active)
VALUES
  ('admin', 'Quản trị viên Hệ thống', 'ADMIN', 'Quản trị', 'admin', crypt('Admin', gen_salt('bf', 10)), FALSE, TRUE),
  ('giangvien@ctump.edu.vn', 'Giảng viên Phụ trách', 'GV001', 'Giảng viên', 'instructor', crypt('12345', gen_salt('bf', 10)), TRUE, TRUE),
  ('sinhvien@student.ctump.edu.vn', 'Sinh viên Thực tập', 'SV001', 'K48', 'student', crypt('123456', gen_salt('bf', 10)), TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

-- 3. Bảng bài làm & tiến độ thực hành
CREATE TABLE IF NOT EXISTS public.lab_submissions (
  user_email TEXT PRIMARY KEY REFERENCES public.lab_users(email) ON DELETE CASCADE,
  group_info JSONB NOT NULL DEFAULT '{}'::jsonb,
  th1_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  th2_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  th3_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  th4_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  th5_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  auto_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  instructor_rubric JSONB NOT NULL DEFAULT '{}'::jsonb,
  instructor_note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'graded')),
  submitted_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Bảng phiên đăng nhập
CREATE TABLE IF NOT EXISTS public.lab_sessions (
  token UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_email TEXT NOT NULL REFERENCES public.lab_users(email) ON DELETE CASCADE,
  role TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '12 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.lab_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_sessions ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RPC 1: Lấy cấu hình công khai
-- ============================================================================
CREATE OR REPLACE FUNCTION public.lab_get_public_settings()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  s public.lab_settings%ROWTYPE;
BEGIN
  SELECT * INTO s FROM public.lab_settings WHERE id = 1;
  RETURN jsonb_build_object(
    'courseTitle', s.course_title,
    'institution', s.institution,
    'allowedDomain', s.allowed_domain,
    'allowAnyEmail', s.allow_any_email,
    'periodMinutes', s.period_minutes
  );
END;
$$;

-- ============================================================================
-- RPC 2: Đăng ký tài khoản sinh viên mới
-- ============================================================================
CREATE OR REPLACE FUNCTION public.lab_register(
  p_email TEXT,
  p_password TEXT,
  p_full_name TEXT,
  p_student_id TEXT,
  p_class_name TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_email TEXT := lower(trim(p_email));
  v_settings public.lab_settings%ROWTYPE;
  v_user public.lab_users%ROWTYPE;
  v_token UUID;
  v_domain TEXT;
BEGIN
  IF v_email = '' OR position('@' IN v_email) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Địa chỉ email không hợp lệ.');
  END IF;

  IF length(p_password) < 8 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Mật khẩu phải có tối thiểu 8 ký tự.');
  END IF;

  IF trim(COALESCE(p_full_name, '')) = '' OR trim(COALESCE(p_student_id, '')) = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Vui lòng nhập đầy đủ Họ và tên và MSSV.');
  END IF;

  SELECT * INTO v_settings FROM public.lab_settings WHERE id = 1;
  v_domain := split_part(v_email, '@', 2);

  IF NOT v_settings.allow_any_email AND v_domain <> lower(v_settings.allowed_domain) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', format('Vui lòng sử dụng email thuộc tên miền @%s để đăng ký.', v_settings.allowed_domain)
    );
  END IF;

  IF EXISTS (SELECT 1 FROM public.lab_users WHERE email = v_email) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Địa chỉ email này đã được đăng ký. Vui lòng chuyển sang Đăng nhập.');
  END IF;

  INSERT INTO public.lab_users (
    email, full_name, student_id, class_name, role, password_hash, must_change_password, is_active, last_login_at
  )
  VALUES (
    v_email,
    trim(p_full_name),
    trim(p_student_id),
    trim(COALESCE(p_class_name, '')),
    'student',
    crypt(p_password, gen_salt('bf', 10)),
    FALSE,
    TRUE,
    NOW()
  )
  RETURNING * INTO v_user;

  INSERT INTO public.lab_submissions (user_email) VALUES (v_user.email) ON CONFLICT (user_email) DO NOTHING;
  INSERT INTO public.lab_sessions (user_email, role) VALUES (v_user.email, v_user.role) RETURNING token INTO v_token;

  RETURN jsonb_build_object(
    'ok', true,
    'token', v_token,
    'user', jsonb_build_object(
      'email', v_user.email,
      'fullName', v_user.full_name,
      'studentId', v_user.student_id,
      'className', v_user.class_name,
      'role', v_user.role,
      'mustChangePassword', v_user.must_change_password,
      'isActive', v_user.is_active
    )
  );
END;
$$;

-- ============================================================================
-- RPC 3: Đăng nhập sinh viên / giảng viên
-- ============================================================================
CREATE OR REPLACE FUNCTION public.lab_login(
  p_email TEXT,
  p_password TEXT,
  p_full_name TEXT DEFAULT '',
  p_student_id TEXT DEFAULT '',
  p_expected_role TEXT DEFAULT 'student'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_email TEXT := lower(trim(p_email));
  v_user public.lab_users%ROWTYPE;
  v_settings public.lab_settings%ROWTYPE;
  v_token UUID;
  v_domain TEXT;
BEGIN
  IF v_email = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Vui lòng nhập tài khoản.');
  END IF;

  SELECT * INTO v_settings FROM public.lab_settings WHERE id = 1;
  SELECT * INTO v_user FROM public.lab_users WHERE email = v_email;

  IF NOT FOUND THEN
    IF p_expected_role = 'admin' THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Tài khoản quản trị hoặc mật khẩu không chính xác.');
    END IF;

    v_domain := split_part(v_email, '@', 2);

    IF p_expected_role IN ('instructor', 'admin') THEN
      IF v_domain <> lower(v_settings.instructor_domain) THEN
        RETURN jsonb_build_object(
          'ok', false,
          'error', format('Email giảng viên chưa có trong danh sách hoặc không thuộc tên miền @%s.', v_settings.instructor_domain)
        );
      END IF;
      IF p_password <> v_settings.instructor_default_password THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Mật khẩu mặc định giảng viên không đúng.');
      END IF;
      INSERT INTO public.lab_users (email, full_name, student_id, class_name, role, password_hash, must_change_password, is_active, last_login_at)
      VALUES (
        v_email,
        COALESCE(NULLIF(trim(p_full_name), ''), split_part(v_email, '@', 1)),
        'GV_' || upper(split_part(v_email, '@', 1)),
        'Giảng viên',
        'instructor',
        crypt(v_settings.instructor_default_password, gen_salt('bf', 10)),
        TRUE,
        TRUE,
        NOW()
      )
      RETURNING * INTO v_user;
    ELSE
      IF NOT v_settings.allow_any_email AND v_domain <> lower(v_settings.allowed_domain) THEN
        RETURN jsonb_build_object(
          'ok', false,
          'error', format('Email sinh viên chưa có trong danh sách lớp hoặc không thuộc tên miền @%s.', v_settings.allowed_domain)
        );
      END IF;

      IF p_password <> v_settings.default_password THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Mật khẩu không đúng hoặc tài khoản chưa đăng ký.');
      END IF;

      INSERT INTO public.lab_users (email, full_name, student_id, role, password_hash, must_change_password, is_active, last_login_at)
      VALUES (
        v_email,
        COALESCE(NULLIF(trim(p_full_name), ''), split_part(v_email, '@', 1)),
        COALESCE(NULLIF(trim(p_student_id), ''), upper(split_part(v_email, '@', 1))),
        'student',
        crypt(v_settings.default_password, gen_salt('bf', 10)),
        TRUE,
        TRUE,
        NOW()
      )
      RETURNING * INTO v_user;
    END IF;
  ELSE
    IF p_expected_role = 'student' AND v_user.role <> 'student' THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Đây là tài khoản Giảng viên/Admin. Vui lòng chọn đúng tab để đăng nhập.');
    END IF;
    IF p_expected_role IN ('instructor', 'admin') AND v_user.role NOT IN ('instructor', 'admin') THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Tài khoản này thuộc danh sách Sinh viên, không thuộc danh sách Giảng viên.');
    END IF;
    IF p_expected_role = 'admin' AND v_user.role <> 'admin' THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Tài khoản này không có quyền Admin.');
    END IF;

    IF NOT v_user.is_active THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Tài khoản của bạn đang bị khóa. Vui lòng liên hệ giảng viên/quản trị.');
    END IF;

    IF v_user.password_hash <> crypt(p_password, v_user.password_hash) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Tài khoản hoặc mật khẩu không chính xác.');
    END IF;

    UPDATE public.lab_users SET last_login_at = NOW() WHERE id = v_user.id;
  END IF;

  IF v_user.role = 'student' THEN
    INSERT INTO public.lab_submissions (user_email) VALUES (v_user.email) ON CONFLICT (user_email) DO NOTHING;
  END IF;

  INSERT INTO public.lab_sessions (user_email, role) VALUES (v_user.email, v_user.role) RETURNING token INTO v_token;

  RETURN jsonb_build_object(
    'ok', true,
    'token', v_token,
    'user', jsonb_build_object(
      'email', v_user.email,
      'fullName', v_user.full_name,
      'studentId', v_user.student_id,
      'className', v_user.class_name,
      'role', v_user.role,
      'mustChangePassword', v_user.must_change_password,
      'isActive', v_user.is_active
    )
  );
END;
$$;

-- ============================================================================
-- RPC 4: Đổi mật khẩu
-- ============================================================================
CREATE OR REPLACE FUNCTION public.lab_change_password(
  p_token UUID,
  p_old_password TEXT,
  p_new_password TEXT,
  p_full_name TEXT DEFAULT NULL,
  p_student_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session public.lab_sessions%ROWTYPE;
  v_user public.lab_users%ROWTYPE;
BEGIN
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  END IF;

  SELECT * INTO v_user FROM public.lab_users WHERE email = v_session.user_email;
  IF v_user.password_hash <> crypt(p_old_password, v_user.password_hash) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Mật khẩu hiện tại không đúng.');
  END IF;

  IF length(p_new_password) < 8 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Mật khẩu mới phải có tối thiểu 8 ký tự.');
  END IF;

  IF p_new_password = p_old_password THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Mật khẩu mới không được trùng mật khẩu cũ.');
  END IF;

  UPDATE public.lab_users
  SET
    password_hash = crypt(p_new_password, gen_salt('bf', 10)),
    must_change_password = FALSE,
    full_name = COALESCE(NULLIF(trim(p_full_name), ''), full_name),
    student_id = COALESCE(NULLIF(trim(p_student_id), ''), student_id)
  WHERE email = v_user.email
  RETURNING * INTO v_user;

  RETURN jsonb_build_object(
    'ok', true,
    'user', jsonb_build_object(
      'email', v_user.email,
      'fullName', v_user.full_name,
      'studentId', v_user.student_id,
      'className', v_user.class_name,
      'role', v_user.role,
      'mustChangePassword', v_user.must_change_password,
      'isActive', v_user.is_active
    )
  );
END;
$$;

-- ============================================================================
-- RPC 5: Lấy & Lưu bài thực hành
-- ============================================================================
CREATE OR REPLACE FUNCTION public.lab_get_my_submission(p_token UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session public.lab_sessions%ROWTYPE;
  v_sub public.lab_submissions%ROWTYPE;
BEGIN
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Phiên đăng nhập không hợp lệ.');
  END IF;

  INSERT INTO public.lab_submissions (user_email) VALUES (v_session.user_email) ON CONFLICT (user_email) DO NOTHING;
  SELECT * INTO v_sub FROM public.lab_submissions WHERE user_email = v_session.user_email;

  RETURN jsonb_build_object('ok', true, 'submission', to_jsonb(v_sub));
END;
$$;

CREATE OR REPLACE FUNCTION public.lab_save_my_submission(
  p_token UUID,
  p_payload JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session public.lab_sessions%ROWTYPE;
  v_status TEXT;
BEGIN
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Phiên đăng nhập không hợp lệ.');
  END IF;

  v_status := COALESCE(p_payload->>'status', 'in_progress');
  IF v_status NOT IN ('in_progress', 'submitted') THEN
    v_status := 'in_progress';
  END IF;

  INSERT INTO public.lab_submissions (
    user_email, group_info, th1_data, th2_data, th3_data, th4_data, th5_data, auto_scores, status, submitted_at, updated_at
  )
  VALUES (
    v_session.user_email,
    COALESCE(p_payload->'group_info', '{}'::jsonb),
    COALESCE(p_payload->'th1_data', '{}'::jsonb),
    COALESCE(p_payload->'th2_data', '{}'::jsonb),
    COALESCE(p_payload->'th3_data', '{}'::jsonb),
    COALESCE(p_payload->'th4_data', '{}'::jsonb),
    COALESCE(p_payload->'th5_data', '{}'::jsonb),
    COALESCE(p_payload->'auto_scores', '{}'::jsonb),
    v_status,
    CASE WHEN v_status = 'submitted' THEN NOW() ELSE NULL END,
    NOW()
  )
  ON CONFLICT (user_email) DO UPDATE SET
    group_info = EXCLUDED.group_info,
    th1_data = EXCLUDED.th1_data,
    th2_data = EXCLUDED.th2_data,
    th3_data = EXCLUDED.th3_data,
    th4_data = EXCLUDED.th4_data,
    th5_data = EXCLUDED.th5_data,
    auto_scores = EXCLUDED.auto_scores,
    status = CASE WHEN public.lab_submissions.status = 'graded' THEN 'graded' ELSE EXCLUDED.status END,
    submitted_at = COALESCE(public.lab_submissions.submitted_at, EXCLUDED.submitted_at),
    updated_at = NOW();

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- ============================================================================
-- RPC 6: Giảng viên — Dashboard, Quản lý tài khoản, Chấm điểm
-- ============================================================================
CREATE OR REPLACE FUNCTION public.lab_instructor_get_dashboard(p_token UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session public.lab_sessions%ROWTYPE;
  v_settings public.lab_settings%ROWTYPE;
  v_students JSONB;
  v_accounts JSONB;
BEGIN
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW() AND role IN ('instructor', 'admin');
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Bạn không có quyền giảng viên.');
  END IF;

  SELECT * INTO v_settings FROM public.lab_settings WHERE id = 1;

  SELECT COALESCE(jsonb_agg(row_data ORDER BY email), '[]'::jsonb)
  INTO v_students
  FROM (
    SELECT jsonb_build_object(
      'email', u.email,
      'fullName', u.full_name,
      'studentId', u.student_id,
      'className', u.class_name,
      'mustChangePassword', u.must_change_password,
      'isActive', u.is_active,
      'lastLoginAt', u.last_login_at,
      'submission', to_jsonb(s)
    ) AS row_data, u.email
    FROM public.lab_users u
    LEFT JOIN public.lab_submissions s ON s.user_email = u.email
    WHERE u.role = 'student'
  ) t;

  SELECT COALESCE(jsonb_agg(acc_data ORDER BY role, email), '[]'::jsonb)
  INTO v_accounts
  FROM (
    SELECT jsonb_build_object(
      'email', u.email,
      'fullName', u.full_name,
      'studentId', u.student_id,
      'className', u.class_name,
      'role', u.role,
      'mustChangePassword', u.must_change_password,
      'isActive', u.is_active,
      'lastLoginAt', u.last_login_at,
      'createdAt', u.created_at
    ) AS acc_data, u.role, u.email
    FROM public.lab_users u
  ) a;

  RETURN jsonb_build_object(
    'ok', true,
    'settings', jsonb_build_object(
      'courseTitle', v_settings.course_title,
      'institution', v_settings.institution,
      'allowedDomain', v_settings.allowed_domain,
      'allowAnyEmail', v_settings.allow_any_email,
      'defaultPassword', v_settings.default_password,
      'periodMinutes', v_settings.period_minutes
    ),
    'students', v_students,
    'accounts', v_accounts
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.lab_instructor_manage_account(
  p_token UUID,
  p_action TEXT,
  p_payload JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session public.lab_sessions%ROWTYPE;
  v_settings public.lab_settings%ROWTYPE;
  v_email TEXT := lower(trim(COALESCE(p_payload->>'email', '')));
  v_role TEXT := COALESCE(NULLIF(p_payload->>'role', ''), 'student');
  v_pwd TEXT;
BEGIN
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW() AND role IN ('instructor', 'admin');
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Bạn không có quyền giảng viên.');
  END IF;

  IF v_email = '' OR position('@' IN v_email) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Địa chỉ email không hợp lệ.');
  END IF;

  SELECT * INTO v_settings FROM public.lab_settings WHERE id = 1;

  IF p_action = 'create' THEN
    IF EXISTS (SELECT 1 FROM public.lab_users WHERE email = v_email) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Email này đã tồn tại trong hệ thống.');
    END IF;
    v_pwd := COALESCE(NULLIF(p_payload->>'password', ''), v_settings.default_password);
    INSERT INTO public.lab_users (email, full_name, student_id, class_name, role, password_hash, must_change_password, is_active)
    VALUES (
      v_email,
      COALESCE(NULLIF(trim(p_payload->>'fullName'), ''), split_part(v_email, '@', 1)),
      COALESCE(NULLIF(trim(p_payload->>'studentId'), ''), upper(split_part(v_email, '@', 1))),
      trim(COALESCE(p_payload->>'className', '')),
      CASE WHEN v_role IN ('student', 'instructor') THEN v_role ELSE 'student' END,
      crypt(v_pwd, gen_salt('bf', 10)),
      COALESCE((p_payload->>'mustChangePassword')::boolean, TRUE),
      TRUE
    );
    IF v_role = 'student' THEN
      INSERT INTO public.lab_submissions (user_email) VALUES (v_email) ON CONFLICT (user_email) DO NOTHING;
    END IF;
    RETURN jsonb_build_object('ok', true);

  ELSIF p_action = 'update' THEN
    IF v_email = v_session.user_email AND (p_payload->>'isActive')::boolean = FALSE THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Không thể tự khóa tài khoản đang đăng nhập.');
    END IF;
    UPDATE public.lab_users
    SET
      full_name = COALESCE(NULLIF(trim(p_payload->>'fullName'), ''), full_name),
      student_id = COALESCE(NULLIF(trim(p_payload->>'studentId'), ''), student_id),
      class_name = COALESCE(p_payload->>'className', class_name),
      role = CASE
        WHEN v_email = v_session.user_email THEN role
        WHEN (p_payload->>'role') IN ('student', 'instructor') THEN p_payload->>'role'
        ELSE role
      END,
      is_active = COALESCE((p_payload->>'isActive')::boolean, is_active)
    WHERE email = v_email;
    RETURN jsonb_build_object('ok', true);

  ELSIF p_action = 'delete' THEN
    IF v_email = v_session.user_email THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Không thể tự xóa tài khoản giảng viên đang đăng nhập.');
    END IF;
    DELETE FROM public.lab_users WHERE email = v_email;
    RETURN jsonb_build_object('ok', true);

  ELSE
    RETURN jsonb_build_object('ok', false, 'error', 'Hành động không hợp lệ.');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.lab_instructor_import_students(
  p_token UUID,
  p_students JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session public.lab_sessions%ROWTYPE;
  v_settings public.lab_settings%ROWTYPE;
  v_item JSONB;
  v_email TEXT;
  v_count INTEGER := 0;
BEGIN
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW() AND role IN ('instructor', 'admin');
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Bạn không có quyền giảng viên.');
  END IF;

  SELECT * INTO v_settings FROM public.lab_settings WHERE id = 1;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_students) LOOP
    v_email := lower(trim(COALESCE(v_item->>'email', '')));
    IF v_email <> '' AND position('@' IN v_email) > 0 THEN
      INSERT INTO public.lab_users (email, full_name, student_id, class_name, role, password_hash, must_change_password, is_active)
      VALUES (
        v_email,
        COALESCE(NULLIF(trim(v_item->>'fullName'), ''), split_part(v_email, '@', 1)),
        COALESCE(NULLIF(trim(v_item->>'studentId'), ''), upper(split_part(v_email, '@', 1))),
        trim(COALESCE(v_item->>'className', '')),
        'student',
        crypt(v_settings.default_password, gen_salt('bf', 10)),
        TRUE,
        TRUE
      )
      ON CONFLICT (email) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        student_id = EXCLUDED.student_id,
        class_name = EXCLUDED.class_name;

      INSERT INTO public.lab_submissions (user_email) VALUES (v_email) ON CONFLICT (user_email) DO NOTHING;
      v_count := v_count + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'imported', v_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.lab_instructor_reset_password(
  p_token UUID,
  p_student_email TEXT,
  p_custom_password TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session public.lab_sessions%ROWTYPE;
  v_settings public.lab_settings%ROWTYPE;
  v_pwd TEXT;
BEGIN
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW() AND role IN ('instructor', 'admin');
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Bạn không có quyền giảng viên.');
  END IF;

  SELECT * INTO v_settings FROM public.lab_settings WHERE id = 1;
  v_pwd := COALESCE(NULLIF(trim(p_custom_password), ''), v_settings.default_password);

  UPDATE public.lab_users
  SET password_hash = crypt(v_pwd, gen_salt('bf', 10)),
      must_change_password = TRUE
  WHERE email = lower(trim(p_student_email));

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.lab_instructor_grade_student(
  p_token UUID,
  p_student_email TEXT,
  p_rubric JSONB,
  p_note TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session public.lab_sessions%ROWTYPE;
BEGIN
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW() AND role IN ('instructor', 'admin');
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Bạn không có quyền giảng viên.');
  END IF;

  UPDATE public.lab_submissions
  SET
    instructor_rubric = p_rubric,
    instructor_note = COALESCE(p_note, ''),
    status = 'graded',
    updated_at = NOW()
  WHERE user_email = lower(trim(p_student_email));

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.lab_instructor_update_settings(
  p_token UUID,
  p_allowed_domain TEXT,
  p_allow_any_email BOOLEAN,
  p_default_password TEXT,
  p_period_minutes INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session public.lab_sessions%ROWTYPE;
BEGIN
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW() AND role IN ('instructor', 'admin');
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Bạn không có quyền giảng viên.');
  END IF;

  UPDATE public.lab_settings
  SET
    allowed_domain = lower(trim(p_allowed_domain)),
    allow_any_email = p_allow_any_email,
    default_password = p_default_password,
    period_minutes = GREATEST(30, LEAST(60, p_period_minutes)),
    updated_at = NOW()
  WHERE id = 1;

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.lab_get_public_settings() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_register(TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_login(TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_change_password(UUID, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_get_my_submission(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_save_my_submission(UUID, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_instructor_get_dashboard(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_instructor_manage_account(UUID, TEXT, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_instructor_import_students(UUID, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_instructor_reset_password(UUID, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_instructor_grade_student(UUID, TEXT, JSONB, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_instructor_update_settings(UUID, TEXT, BOOLEAN, TEXT, INTEGER) TO anon, authenticated;
