-- ============================================================================
-- BME SECURITY LAB - BÀI 7: AN TOÀN PHẦN MỀM, DỮ LIỆU & AN NINH MẠNG Y TẾ
-- Schema Supabase (PostgreSQL + pgcrypto bcrypt) cho phòng máy ~100 sinh viên
-- Chạy toàn bộ file này trong Supabase SQL Editor để kích hoạt chế độ Cloud
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Cấu hình lớp học (domain email, mật khẩu mặc định, thời lượng tiết)
CREATE TABLE IF NOT EXISTS public.lab_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  course_title TEXT NOT NULL DEFAULT 'Bài 7: An toàn phần mềm, dữ liệu và an ninh mạng y tế',
  institution TEXT NOT NULL DEFAULT 'Trường Đại học Y Dược Cần Thơ - Kỹ thuật Y sinh',
  allowed_domain TEXT NOT NULL DEFAULT 'student.ctump.edu.vn',
  allow_any_email BOOLEAN NOT NULL DEFAULT FALSE,
  default_password TEXT NOT NULL DEFAULT 'CTUMP@2026',
  period_minutes INTEGER NOT NULL DEFAULT 45,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.lab_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2. Bảng người dùng (Giảng viên + ~100 Sinh viên)
CREATE TABLE IF NOT EXISTS public.lab_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  student_id TEXT NOT NULL DEFAULT '',
  class_name TEXT NOT NULL DEFAULT 'Kỹ thuật Y sinh',
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'instructor')),
  password_hash TEXT NOT NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Khởi tạo tài khoản Giảng viên mặc định (Email: giangvien@ctump.edu.vn | MK: Admin@CTUMP2026)
-- Khuyến nghị: Giảng viên đổi mật khẩu ngay sau lần đăng nhập đầu tiên!
INSERT INTO public.lab_users (email, full_name, student_id, class_name, role, password_hash, must_change_password)
VALUES (
  'giangvien@ctump.edu.vn',
  'Giảng viên Phụ trách',
  'GV001',
  'Bộ môn Kỹ thuật Y sinh',
  'instructor',
  crypt('Admin@CTUMP2026', gen_salt('bf', 10)),
  FALSE
)
ON CONFLICT (email) DO NOTHING;

-- 3. Bảng bài làm & tiến độ 5 tiết thực hành của từng sinh viên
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

-- 4. Bật Row Level Security (chỉ truy cập qua các RPC có xác thực mật khẩu / session token)
ALTER TABLE public.lab_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_submissions ENABLE ROW LEVEL SECURITY;

-- Phiên đăng nhập an toàn (session token)
CREATE TABLE IF NOT EXISTS public.lab_sessions (
  token UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_email TEXT NOT NULL REFERENCES public.lab_users(email) ON DELETE CASCADE,
  role TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '12 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.lab_sessions ENABLE ROW LEVEL SECURITY;

-- Policy đọc công khai cho cấu hình lớp (chỉ thông tin hiển thị, KHÔNG trả mật khẩu)
DROP POLICY IF EXISTS "No direct read lab_users" ON public.lab_users;
DROP POLICY IF EXISTS "No direct read lab_sessions" ON public.lab_sessions;
DROP POLICY IF EXISTS "No direct read lab_submissions" ON public.lab_submissions;
DROP POLICY IF EXISTS "No direct read lab_settings" ON public.lab_settings;

-- ============================================================================
-- RPC 1: Lấy cấu hình công khai (hiển thị tên môn học, domain email gợi ý)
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
-- RPC 2: Đăng nhập sinh viên / giảng viên (hỗ trợ tự tạo tài khoản lần đầu nếu đúng domain trường)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.lab_login(
  p_email TEXT,
  p_password TEXT,
  p_full_name TEXT DEFAULT '',
  p_student_id TEXT DEFAULT ''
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
  IF v_email = '' OR position('@' IN v_email) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Địa chỉ email không hợp lệ.');
  END IF;

  SELECT * INTO v_settings FROM public.lab_settings WHERE id = 1;
  SELECT * INTO v_user FROM public.lab_users WHERE email = v_email;

  -- Nếu chưa có trong danh sách: cho phép tự đăng ký lần đầu nếu đúng domain trường + nhập đúng mật khẩu mặc định
  IF NOT FOUND THEN
    v_domain := split_part(v_email, '@', 2);
    IF NOT v_settings.allow_any_email AND v_domain <> lower(v_settings.allowed_domain) THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', format('Email chưa có trong danh sách lớp hoặc không thuộc tên miền @%s.', v_settings.allowed_domain)
      );
    END IF;

    IF p_password <> v_settings.default_password THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Mật khẩu mặc định không đúng. Vui lòng kiểm tra thông báo của giảng viên.');
    END IF;

    INSERT INTO public.lab_users (email, full_name, student_id, role, password_hash, must_change_password, last_login_at)
    VALUES (
      v_email,
      COALESCE(NULLIF(trim(p_full_name), ''), split_part(v_email, '@', 1)),
      COALESCE(NULLIF(trim(p_student_id), ''), upper(split_part(v_email, '@', 1))),
      'student',
      crypt(v_settings.default_password, gen_salt('bf', 10)),
      TRUE,
      NOW()
    )
    RETURNING * INTO v_user;
  ELSE
    IF v_user.password_hash <> crypt(p_password, v_user.password_hash) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Email hoặc mật khẩu không chính xác.');
    END IF;

    UPDATE public.lab_users SET last_login_at = NOW() WHERE id = v_user.id;
  END IF;

  -- Tạo bản ghi bài nộp rỗng nếu chưa có (với sinh viên)
  IF v_user.role = 'student' THEN
    INSERT INTO public.lab_submissions (user_email) VALUES (v_user.email) ON CONFLICT (user_email) DO NOTHING;
  END IF;

  -- Tạo session token 12 giờ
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
      'mustChangePassword', v_user.must_change_password
    )
  );
END;
$$;

-- ============================================================================
-- RPC 3: Đổi mật khẩu (bắt buộc lần đầu hoặc tự nguyện)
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
      'mustChangePassword', v_user.must_change_password
    )
  );
END;
$$;

-- ============================================================================
-- RPC 4: Lấy & Lưu bài thực hành của sinh viên hiện tại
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
-- RPC 5: Các chức năng dành riêng cho Giảng viên (Instructor)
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
BEGIN
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW() AND role = 'instructor';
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
      'lastLoginAt', u.last_login_at,
      'submission', to_jsonb(s)
    ) AS row_data, u.email
    FROM public.lab_users u
    LEFT JOIN public.lab_submissions s ON s.user_email = u.email
    WHERE u.role = 'student'
  ) t;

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
    'students', v_students
  );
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
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW() AND role = 'instructor';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Bạn không có quyền giảng viên.');
  END IF;

  SELECT * INTO v_settings FROM public.lab_settings WHERE id = 1;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_students) LOOP
    v_email := lower(trim(COALESCE(v_item->>'email', '')));
    IF v_email <> '' AND position('@' IN v_email) > 0 THEN
      INSERT INTO public.lab_users (email, full_name, student_id, class_name, role, password_hash, must_change_password)
      VALUES (
        v_email,
        COALESCE(NULLIF(trim(v_item->>'fullName'), ''), split_part(v_email, '@', 1)),
        COALESCE(NULLIF(trim(v_item->>'studentId'), ''), upper(split_part(v_email, '@', 1))),
        COALESCE(NULLIF(trim(v_item->>'className'), ''), 'Kỹ thuật Y sinh'),
        'student',
        crypt(v_settings.default_password, gen_salt('bf', 10)),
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
  p_student_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session public.lab_sessions%ROWTYPE;
  v_settings public.lab_settings%ROWTYPE;
BEGIN
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW() AND role = 'instructor';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Bạn không có quyền giảng viên.');
  END IF;

  SELECT * INTO v_settings FROM public.lab_settings WHERE id = 1;

  UPDATE public.lab_users
  SET password_hash = crypt(v_settings.default_password, gen_salt('bf', 10)),
      must_change_password = TRUE
  WHERE email = lower(trim(p_student_email)) AND role = 'student';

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
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW() AND role = 'instructor';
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
  SELECT * INTO v_session FROM public.lab_sessions WHERE token = p_token AND expires_at > NOW() AND role = 'instructor';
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

-- Cấp quyền gọi RPC cho anon key của ứng dụng web
GRANT EXECUTE ON FUNCTION public.lab_get_public_settings() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_login(TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_change_password(UUID, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_get_my_submission(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_save_my_submission(UUID, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_instructor_get_dashboard(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_instructor_import_students(UUID, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_instructor_reset_password(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_instructor_grade_student(UUID, TEXT, JSONB, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lab_instructor_update_settings(UUID, TEXT, BOOLEAN, TEXT, INTEGER) TO anon, authenticated;
