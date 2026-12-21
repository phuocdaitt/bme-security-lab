# Ứng dụng Thực hành Bài 7: An toàn Phần mềm, Dữ liệu & An ninh Mạng Y tế (Kỹ thuật Y sinh)

Ứng dụng web thực hành tương tác được thiết kế dựa trên **Giáo trình Hướng dẫn Thực hành Bài 7** (Trường ĐH Y Dược Cần Thơ — Khối ngành sức khỏe / Kỹ thuật Y sinh), tối ưu cho **01 buổi thực hành gồm 05 tiết (45–50 phút/tiết)** trong phòng thí nghiệm tin học khoảng **100 sinh viên**.

---

## 1. Cấu trúc 5 bài thực hành riêng biệt (5 tiết)

| Tiết | Mô-đun | Nội dung & Tương tác chính | Chuẩn đầu ra |
| :--- | :--- | :--- | :---: |
| **Tiết 1** | **TH1: Sử dụng phần mềm y tế an toàn** | Mô phỏng HIS/EMR & PACS/IoMT: đăng nhập tài khoản cá nhân, kiểm tra phân quyền tối thiểu (RBAC + Audit Log), thực hành khóa màn hình `Win + L`, đăng xuất an toàn, 4 tình huống quyết định (có tình huống mật khẩu mặc định máy Monitor), Phiếu TH1. | CĐR 1 |
| **Tiết 2** | **TH2: Bảo vệ dữ liệu & EMR/DICOM** | Bảng tính giảm định danh trực quan (dữ liệu 100% giả lập M001–M005 + metadata DICOM), thước đo rủi ro tái định danh realtime, xuất tệp **CSV chuẩn Excel**, chọn kênh chia sẻ an toàn, giải thích 100–150 từ (đếm từ tự động), Phiếu TH2. | CĐR 2 |
| **Tiết 3** | **TH3: Phòng chống tấn công mạng y tế** | Hộp thư mô phỏng an toàn (Email A phishing HIS, Email B thông báo bảo trì cần xác minh, Email C giả mạo cập nhật firmware máy Monitor), đánh dấu Red-Flags, Phiếu phân tích email, phòng lab kiểm tra cụm mật khẩu mạnh, mô phỏng MFA/TOTP 30s & bẫy gọi xin OTP. | CĐR 3 |
| **Tiết 4** | **TH4: An toàn kết nối mạng & Xử lý sự cố** | Mô phỏng Windows Network & Internet, chọn Wi-Fi bệnh viện an toàn vs Evil Twin/Wi-Fi công cộng/VLAN IoMT, màn hình cảnh báo Ransomware mô phỏng 100% an toàn, sắp xếp quy trình 5 bước ứng phó, Phiếu báo cáo sự cố TH4. | CĐR 4 |
| **Tiết 5** | **TH5: Tổng kết, Tình huống tích hợp & Nộp báo cáo** | Tình huống tích hợp (dữ liệu đái tháo đường + email cá nhân + AI miễn phí + phishing HIS), trắc nghiệm & câu hỏi ôn tập, bài phản tư cá nhân 150–200 từ (đếm từ tự động), tự đánh giá năng lực, nộp bài & **xuất Báo cáo PDF chuẩn A4**. | CĐR 1–4 |

---

## 2. Tài khoản đăng nhập mặc định & Cơ chế bảo mật

- **Tài khoản Giảng viên mặc định:**
  - Email: `giangvien@ctump.edu.vn`
  - Mật khẩu: `Admin@CTUMP2026` (Khuyến nghị đổi ngay sau khi đăng nhập)
- **Tài khoản Sinh viên (~100 sinh viên):**
  - Nhập danh sách từ file CSV (`email, full_name, student_id, class_name`) trong **Bảng điều khiển Giảng viên → Nhập 100 SV (CSV)**, hoặc cho phép sinh viên tự đăng nhập lần đầu bằng email trường (`@student.ctump.edu.vn`).
  - Mật khẩu mặc định: `CTUMP@2026` (giảng viên có thể đổi tùy ý trong tab *Cấu hình Lớp*).
  - **Bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên** (kiểm tra độ mạnh mật khẩu & entropy, không trùng mật khẩu cũ). Có thể đổi lại bất kỳ lúc nào qua nút biểu tượng chìa khóa trên thanh công cụ.
  - Tài khoản demo sẵn sàng thử ngay: `sv001@student.ctump.edu.vn` / `CTUMP@2026`.

---

## 3. Chạy thử trên máy tính (Local Development)

```bash
npm install
npm run dev
```

Mở trình duyệt tại địa chỉ hiển thị (thường là `http://localhost:5173`).

Để đóng gói bản chạy production hoàn chỉnh (thư mục `dist/`):

```bash
npm run build
```

---

## 4. Triển khai (Deploy) lên Vercel và Netlify.app

Dự án đã tích hợp sẵn file cấu hình `vercel.json`, `netlify.toml` và `public/_redirects` (kèm HTTP security headers).

### Cách A: Deploy nhanh lên **Netlify.app** (2 cách)
1. **Kéo thả tức thì (không cần Git):** Truy cập https://app.netlify.com/drop và kéo toàn bộ thư mục `dist/` vào. Web chạy ngay lập tức!
2. **Qua GitHub:** Import repository vào Netlify → Build command: `npm run build`, Publish directory: `dist`.

### Cách B: Deploy lên **Vercel**
1. Import repository vào https://vercel.com/new (hoặc chạy `npx vercel --prod` trong thư mục dự án).
2. Vercel tự động nhận diện Vite (`vercel.json`): Build command `npm run build`, Output directory `dist`.

---

## 5. Bật Chế độ Cloud (Supabase miễn phí) để đồng bộ 100 sinh viên tập trung

Mặc định (không cần cấu hình), ứng dụng chạy **Chế độ Phòng máy Cục bộ (Local Lab Mode)** — sinh viên đăng nhập, làm bài, lưu trên trình duyệt và xuất Báo cáo PDF + CSV để nộp lên LMS/thư mục lớp.

Để **lưu tài khoản, mật khẩu đã đổi và bài làm của cả 100 sinh viên tập trung lên Cloud** (xem tiến độ trực tiếp và chấm Rubric từ máy giảng viên):

1. Tạo 1 dự án miễn phí tại https://supabase.com.
2. Mở **SQL Editor** trong Supabase, dán toàn bộ nội dung file `supabase/schema.sql` và bấm **Run** (tự động tạo bảng + hàm xác thực băm mật khẩu `pgcrypto` bcrypt an toàn phía server, không bị giới hạn tốc độ gửi email xác nhận cho 100 sinh viên).
3. Vào **Project Settings → API**, lấy `Project URL` và `anon public key`.
4. Thêm 2 biến môi trường sau trên **Vercel** (Settings → Environment Variables) hoặc **Netlify** (Site configuration → Environment variables):
   - `VITE_SUPABASE_URL` = URL dự án Supabase
   - `VITE_SUPABASE_ANON_KEY` = Anon key của Supabase
5. Bấm **Redeploy** — hệ thống sẽ tự động chuyển sang biểu tượng **Cloud (Supabase)** màu xanh!
