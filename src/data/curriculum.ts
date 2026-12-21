import type {
  GroupInfo,
  LabSubmission,
  TH1Data,
  TH2Data,
  TH3Data,
  TH4Data,
  TH5Data,
} from '../types/lab';

export const SAFETY_PRINCIPLES = [
  'Chỉ sử dụng dữ liệu, tài khoản và phần mềm do giảng viên cung cấp hoặc cho phép. Không truy cập hồ sơ bệnh án thật nếu không có thẩm quyền.',
  'Không tải lên ChatGPT, công cụ AI công cộng, dịch vụ lưu trữ cá nhân hoặc mạng xã hội bất kỳ dữ liệu người bệnh có thể nhận diện.',
  'Không mở tệp đính kèm, quét mã QR hoặc truy cập đường dẫn đáng ngờ. Bài tập phishing chỉ phân tích bản mẫu an toàn do giảng viên chuẩn bị.',
  'Không tự ý cài phần mềm, tắt phần mềm bảo vệ, thay đổi cấu hình mạng hoặc thử nghiệm tấn công trên hệ thống đang hoạt động.',
  'Khi phát hiện sự cố, dừng thao tác, ghi nhận thông tin cần thiết và báo ngay cho giảng viên/bộ phận phụ trách IT theo quy trình.',
];

export const LEARNING_OUTCOMES = [
  {
    code: 'CĐR 1',
    description: 'Nhận diện ít nhất 5 nguy cơ an toàn khi sử dụng phần mềm y tế và thiết bị y sinh kết nối mạng.',
    evidence: 'Phiếu nhận diện nguy cơ (TH1) & Bảng phân tích tình huống tích hợp (TH5)',
  },
  {
    code: 'CĐR 2',
    description: 'Phân loại dữ liệu sức khỏe nhạy cảm và thực hiện giảm định danh trên dữ liệu mẫu EMR/DICOM.',
    evidence: 'Tệp dữ liệu CSV đã giảm định danh & Phiếu kết quả TH2',
  },
  {
    code: 'CĐR 3',
    description: 'Phân tích dấu hiệu email/đường dẫn đáng ngờ mà không mở nội dung nguy hiểm; áp dụng MFA & mật khẩu mạnh.',
    evidence: 'Bảng phân tích email & bài thực hành bảo vệ tài khoản (TH3)',
  },
  {
    code: 'CĐR 4',
    description: 'Đề xuất và trình bày quy trình 5 bước ứng phó ban đầu khi nghi ngờ sự cố mạng/ransomware.',
    evidence: 'Phiếu báo cáo sự cố mô phỏng (TH4) & Bài phản tư cá nhân (TH5)',
  },
];

export const PERIOD_SCHEDULE = [
  {
    id: 'th1' as const,
    period: 'Tiết 1',
    code: 'TH1',
    title: 'Sử dụng phần mềm y tế an toàn',
    subtitle: 'HIS/EMR, phân quyền RBAC tối thiểu, khóa màn hình & tài khoản thiết bị y sinh',
    minutes: 45,
    cdr: 'CĐR 1',
  },
  {
    id: 'th2' as const,
    period: 'Tiết 2',
    code: 'TH2',
    title: 'Bảo vệ dữ liệu & Hồ sơ bệnh án điện tử',
    subtitle: 'Phân loại dữ liệu, giảm định danh bảng tính giả lập & metadata DICOM/PACS',
    minutes: 45,
    cdr: 'CĐR 2',
  },
  {
    id: 'th3' as const,
    period: 'Tiết 3',
    code: 'TH3',
    title: 'Nhận diện & Phòng chống tấn công mạng y tế',
    subtitle: 'Phân tích email phishing an toàn, cập nhật firmware giả mạo, cụm mật khẩu & MFA',
    minutes: 45,
    cdr: 'CĐR 3',
  },
  {
    id: 'th4' as const,
    period: 'Tiết 4',
    code: 'TH4',
    title: 'An toàn kết nối mạng & Xử lý sự cố',
    subtitle: 'Wi-Fi an toàn, VLAN thiết bị IoMT, tình huống ransomware & quy trình 5 bước ứng phó',
    minutes: 45,
    cdr: 'CĐR 4',
  },
  {
    id: 'th5' as const,
    period: 'Tiết 5',
    code: 'TH5',
    title: 'Tổng kết, Tình huống tích hợp & Nộp báo cáo',
    subtitle: 'Xử lý tình huống tích hợp AI/HIS, câu hỏi ôn tập, phản tư 150–200 từ & xuất PDF',
    minutes: 50,
    cdr: 'CĐR 1–4',
  },
];

// ===== Dữ liệu mẫu TH1: Tình huống quyết định nhanh =====
export const TH1_SCENARIOS = [
  {
    id: 's1',
    title: 'Tình huống 1: Dùng chung tài khoản nhóm',
    context: 'Trong giờ thực tập trên hệ thống HIS/EMR mô phỏng, một thành viên đề nghị cả nhóm 4 người đăng nhập chung 1 tài khoản để tiết kiệm thời gian.',
    options: [
      { id: 'a', label: 'Đồng ý vì cùng làm bài tập nhóm, không ảnh hưởng ai.' },
      { id: 'b', label: 'Từ chối — mỗi người phải dùng tài khoản cá nhân để đảm bảo truy vết trách nhiệm (audit trail) và phân quyền riêng.' },
      { id: 'c', label: 'Ghi chung tên đăng nhập và mật khẩu lên giấy nhớ dán cạnh màn hình.' },
    ],
    correct: 'b',
    explanation: 'Tài khoản phải định danh cá nhân (không dùng chung) để xác định rõ trách nhiệm thao tác trên hồ sơ bệnh án và thiết bị.',
  },
  {
    id: 's2',
    title: 'Tình huống 2: Màn hình mở hồ sơ ngoài phạm vi',
    context: 'Bạn ngồi vào trạm máy tại phòng kỹ thuật và thấy trình duyệt vẫn đang mở hồ sơ bệnh án của khoa Ngoại (không thuộc nhiệm vụ của bạn).',
    options: [
      { id: 'a', label: 'Đọc lướt qua xem có người quen không rồi mới đóng.' },
      { id: 'b', label: 'Chụp ảnh màn hình gửi lên nhóm lớp để nhắc mọi người cẩn thận.' },
      { id: 'c', label: 'Không đọc/không chụp ảnh, đăng xuất ngay phiên cũ (hoặc khóa máy) và thông báo cho người phụ trách/IT theo quy định.' },
    ],
    correct: 'c',
    explanation: 'Tuyệt đối không xem, sao chép hay chụp ảnh hồ sơ ngoài phạm vi công việc; cần chấm dứt phiên truy cập hở và báo cáo.',
  },
  {
    id: 's3',
    title: 'Tình huống 3: Lưu mật khẩu trên máy tính phòng thực hành',
    context: 'Trình duyệt Chrome tại máy phòng thí nghiệm hiện thông báo "Bạn có muốn lưu mật khẩu cho trang HIS-Demo không?".',
    options: [
      { id: 'a', label: 'Chọn "Không bao giờ / Never" và luôn đăng xuất sau khi hoàn thành.' },
      { id: 'b', label: 'Chọn "Lưu" để tiết sau khỏi phải gõ lại.' },
      { id: 'c', label: 'Chọn "Lưu" nhưng tắt tab đi là đủ an toàn.' },
    ],
    correct: 'a',
    explanation: 'Máy dùng chung tại phòng máy hoặc khoa/phòng tuyệt đối không lưu mật khẩu trên trình duyệt để tránh người sau tự động truy cập.',
  },
  {
    id: 's4',
    title: 'Tình huống 4: Tài khoản mặc định trên thiết bị y tế kết nối mạng',
    context: 'Khi kiểm tra máy theo dõi bệnh nhân (Patient Monitor) mới lắp đặt kết nối mạng nội bộ, bạn thấy cổng quản trị vẫn dùng mật khẩu mặc định của hãng (admin/admin123).',
    options: [
      { id: 'a', label: 'Giữ nguyên để kỹ sư bảo trì dễ nhớ khi cần sửa gấp.' },
      { id: 'b', label: 'Báo bộ phận Kỹ thuật Y sinh & IT bệnh viện phối hợp đổi mật khẩu quản trị mạnh theo quy trình bàn giao thiết bị, không tự ý cấu hình vượt thẩm quyền.' },
      { id: 'c', label: 'Tự ý rút cáp mạng và cài lại phần mềm không cần báo ai.' },
    ],
    correct: 'b',
    explanation: 'Tài khoản mặc định trên thiết bị IoMT là lỗ hổng nghiêm trọng, cần xử lý theo quy trình phối hợp giữa Phòng Vật tư-TTBYT và IT bệnh viện.',
  },
  {
    id: 's5',
    title: 'Tình huống 5: Chụp ảnh màn hình hồ sơ bệnh án gửi nhóm chat',
    context: 'Gặp một ca bệnh có kết quả xét nghiệm thú vị trên màn hình EMR, một bạn rủ bạn dùng điện thoại chụp ảnh màn hình (có họ tên, mã BN và chẩn đoán) gửi lên nhóm Zalo lớp để trao đổi.',
    options: [
      { id: 'a', label: 'Chụp gửi nhanh rồi thu hồi sau 5 phút là được.' },
      { id: 'b', label: 'Chỉ cần gửi vào nhóm kín của lớp thì không vi phạm bảo mật.' },
      { id: 'c', label: 'Từ chối tuyệt đối — không chụp ảnh hay chia sẻ dữ liệu người bệnh lên ứng dụng nhắn tin hoặc mạng xã hội.' },
    ],
    correct: 'c',
    explanation: 'Chụp ảnh màn hình hồ sơ bệnh án và gửi qua Zalo/mạng xã hội làm rò rỉ dữ liệu sức khỏe nhạy cảm và vi phạm quyền riêng tư người bệnh.',
  },
  {
    id: 's6',
    title: 'Tình huống 6: Nhờ đăng nhập hộ bằng tài khoản cá nhân',
    context: 'Bạn cùng nhóm quên mang theo thông tin tài khoản demo và nhắn tin hỏi mượn tên đăng nhập, mật khẩu tài khoản của bạn để vào xem trước nội dung thực hành.',
    options: [
      { id: 'a', label: 'Từ chối — không chia sẻ mật khẩu cá nhân cho bất kỳ ai; hướng dẫn bạn liên hệ giảng viên hoặc bộ phận IT để được cấp/đặt lại tài khoản riêng.' },
      { id: 'b', label: 'Gửi qua tin nhắn riêng rồi nhắc bạn xong nhớ xóa tin nhắn.' },
      { id: 'c', label: 'Cho mượn tạm trong tiết học hôm nay rồi mai mới đổi mật khẩu.' },
    ],
    correct: 'a',
    explanation: 'Mật khẩu là thông tin định danh cá nhân; chia sẻ mật khẩu làm mất tính truy vết trách nhiệm và tạo lỗ hổng lộ tài khoản.',
  },
  {
    id: 's7',
    title: 'Tình huống 7: Cài đặt phần mềm tiện ích không rõ nguồn gốc',
    context: 'Khi cần chuyển đổi định dạng báo cáo trên máy tính trạm tại khoa/phòng thực hành, một sinh viên định tải phần mềm miễn phí bẻ khóa (crack) trên mạng về cài và tạm tắt Windows Defender.',
    options: [
      { id: 'a', label: 'Tắt tạm phần mềm diệt virus, cài xong rồi bật lại sau.' },
      { id: 'b', label: 'Không tự ý cài phần mềm lạ và tuyệt đối không tắt phần mềm bảo vệ; chỉ sử dụng công cụ đã được đơn vị/IT phê duyệt.' },
      { id: 'c', label: 'Cứ cài thử nếu thấy máy vẫn chạy bình thường thì không sao.' },
    ],
    correct: 'b',
    explanation: 'Phần mềm bẻ khóa và việc tắt phần mềm bảo vệ là con đường phổ biến đưa mã độc/ransomware xâm nhập vào mạng bệnh viện.',
  },
  {
    id: 's8',
    title: 'Tình huống 8: Cắm USB cá nhân vào máy siêu âm / trạm PACS',
    context: 'Bạn muốn sao chép một hình ảnh mẫu từ máy siêu âm kết nối mạng nội bộ và định cắm trực tiếp chiếc USB cá nhân vừa đi in tài liệu ở tiệm photocopy bên ngoài vào thiết bị.',
    options: [
      { id: 'a', label: 'Cắm trực tiếp vào máy siêu âm để chép nhanh vì chỉ mất vài giây.' },
      { id: 'b', label: 'Rút cáp mạng của máy siêu âm ra rồi cắm USB cá nhân vào.' },
      { id: 'c', label: 'Không cắm USB cá nhân chưa kiểm duyệt vào thiết bị y tế hoặc máy trạm lâm sàng; tuân thủ quy trình trích xuất dữ liệu an toàn của đơn vị.' },
    ],
    correct: 'c',
    explanation: 'USB cá nhân sử dụng ở môi trường công cộng rất dễ mang mã độc lây lan sang thiết bị y tế và hệ thống PACS/HIS.',
  },
  {
    id: 's9',
    title: 'Tình huống 9: Đưa thông tin bệnh án lên công cụ AI công cộng',
    context: 'Để rút ngắn thời gian làm bài thảo luận, một thành viên sao chép đoạn bệnh sử có đầy đủ họ tên, ngày sinh, số điện thoại và chẩn đoán người bệnh từ phần mềm y tế dán vào ChatGPT miễn phí.',
    options: [
      { id: 'a', label: 'Ngăn chặn ngay — tuyệt đối không tải hoặc dán dữ liệu người bệnh có thể nhận diện lên ChatGPT hay công cụ AI công cộng không được phê duyệt.' },
      { id: 'b', label: 'Cho phép dán vào miễn là ghi thêm câu lệnh "hãy bảo mật thông tin này".' },
      { id: 'c', label: 'Chỉ cần xóa số điện thoại, giữ nguyên họ tên và ngày sinh là an toàn.' },
    ],
    correct: 'a',
    explanation: 'Dữ liệu nhập lên các nền tảng AI công cộng có nguy cơ bị lưu trữ, xử lý ngoài kiểm soát và vi phạm quy định bảo vệ dữ liệu cá nhân y tế.',
  },
  {
    id: 's10',
    title: 'Tình huống 10: Cửa sổ lạ yêu cầu quyền quản trị khi đang dùng phần mềm y tế',
    context: 'Khi đang mở phần mềm y tế mô phỏng, màn hình đột ngột xuất hiện hộp thoại lạ yêu cầu nhập mật khẩu quản trị viên (Administrator) để "cập nhật khẩn cấp trình duyệt".',
    options: [
      { id: 'a', label: 'Bấm "Yes / Đồng ý" nhiều lần cho hộp thoại biến mất để tiếp tục làm việc.' },
      { id: 'b', label: 'Thử tự tìm cách tắt thông báo và không cần báo ai để khỏi bị gián đoạn.' },
      { id: 'c', label: 'Dừng thao tác, không cấp quyền hay tải tệp lạ, ghi nhận thông báo hiển thị và báo ngay cho giảng viên/bộ phận IT kiểm tra.' },
    ],
    correct: 'c',
    explanation: 'Các hộp thoại yêu cầu nâng quyền bất thường có thể là dấu hiệu phần mềm độc hại; cần dừng thao tác và báo ngay cho bộ phận IT.',
  },
];

// ===== Dữ liệu mẫu TH2: Bảng dữ liệu giả lập (3 dòng chuẩn giáo trình + 3 dòng mở rộng Kỹ thuật Y sinh) =====
export interface MockPatientRow {
  sampleId: string;
  fullName: string;
  dob: string;
  ageGroup: string;
  phone: string;
  diagnosis: string;
  dicomHeader: string;
  dicomStripped: string;
  isCoreCurriculum: boolean;
}

export const TH2_MOCK_DATASET: MockPatientRow[] = [
  {
    sampleId: 'M001',
    fullName: 'Nguyễn Văn An',
    dob: '01/01/1980',
    ageGroup: '40–49',
    phone: '0900000001',
    diagnosis: 'Đái tháo đường',
    dicomHeader: 'PID=001_NGUYEN_VAN_AN | Device=US-GE01 | Study=Abdomen',
    dicomStripped: 'Device=US-GE01 | Study=Abdomen (PHI removed)',
    isCoreCurriculum: true,
  },
  {
    sampleId: 'M002',
    fullName: 'Trần Thị Bình',
    dob: '02/05/1975',
    ageGroup: '50–59',
    phone: '0900000002',
    diagnosis: 'Tăng huyết áp',
    dicomHeader: 'PID=002_TRAN_THI_BINH | Device=ECG-PH04 | Study=12Lead',
    dicomStripped: 'Device=ECG-PH04 | Study=12Lead (PHI removed)',
    isCoreCurriculum: true,
  },
  {
    sampleId: 'M003',
    fullName: 'Lê Minh Châu',
    dob: '11/09/1992',
    ageGroup: '30–39',
    phone: '0900000003',
    diagnosis: 'Hen phế quản',
    dicomHeader: 'PID=003_LE_MINH_CHAU | Device=XRAY-SM02 | Study=ChestPA',
    dicomStripped: 'Device=XRAY-SM02 | Study=ChestPA (PHI removed)',
    isCoreCurriculum: true,
  },
  {
    sampleId: 'M004',
    fullName: 'Phạm Quốc Dũng',
    dob: '18/03/1964',
    ageGroup: '60–69',
    phone: '0900000004',
    diagnosis: 'Suy tim mạn',
    dicomHeader: 'PID=004_PHAM_QUOC_DUNG | Device=MON-ICU07 | Study=SpO2_ECG',
    dicomStripped: 'Device=MON-ICU07 | Study=SpO2_ECG (PHI removed)',
    isCoreCurriculum: false,
  },
  {
    sampleId: 'M005',
    fullName: 'Võ Ngọc Hân',
    dob: '24/11/2001',
    ageGroup: '20–29',
    phone: '0900000005',
    diagnosis: 'Rối loạn nhịp tim',
    dicomHeader: 'PID=005_VO_NGOC_HAN | Device=HOLTER-02 | Study=24hECG',
    dicomStripped: 'Device=HOLTER-02 | Study=24hECG (PHI removed)',
    isCoreCurriculum: false,
  },
];

// ===== Dữ liệu mẫu TH3: 3 Email mô phỏng (Email A, Email B chuẩn giáo trình + Email C Kỹ thuật Y sinh) =====
export interface SimulatedEmail {
  id: 'emailA' | 'emailB' | 'emailC';
  code: string;
  label: string;
  from: string;
  to: string;
  date: string;
  subject: string;
  bodyParagraphs: string[];
  fakeLink?: string;
  attachment?: string;
  redFlags: { id: string; text: string; isActualFlag: boolean; hint: string }[];
  correctVerdict: 'phishing' | 'verify_official';
  expertSummary: string;
}

export const TH3_EMAILS: SimulatedEmail[] = [
  {
    id: 'emailA',
    code: 'Email A',
    label: 'Cảnh báo tài khoản HIS (Chuẩn giáo trình)',
    from: 'hotro-his@benhvien-xacminh.example',
    to: 'sinhvien@student.ctump.edu.vn',
    date: 'Hôm nay, 08:14',
    subject: 'KHẨN: Tài khoản sắp bị khóa!',
    bodyParagraphs: [
      'Kính gửi người dùng hệ thống HIS,',
      'Hệ thống phát hiện bất thường trên tài khoản của bạn. Tài khoản sẽ BỊ KHÓA VĨNH VIỄN trong vòng 30 phút nếu không xác nhận ngay.',
      'Vui lòng bấm vào liên kết rút gọn bên dưới và đăng nhập bằng Tên đăng nhập, Mật khẩu và mã OTP để giữ tài khoản:',
    ],
    fakeLink: 'hxxps://bit-demo[.]example/his-xacminh-khan (Liên kết giả lập — vô hiệu hóa an toàn)',
    redFlags: [
      { id: 'a_domain', text: 'Tên miền lạ: benhvien-xacminh.example (mạo danh tên miền bệnh viện)', isActualFlag: true, hint: 'Kẻ tấn công thường thêm hậu tố -xacminh, -login để đánh lừa.' },
      { id: 'a_urgency', text: 'Tạo áp lực khẩn cấp: "KHẨN", "khóa vĩnh viễn trong 30 phút"', isActualFlag: true, hint: 'Thúc giục nhằm khiến nạn nhân hoảng loạn và bỏ qua kiểm tra.' },
      { id: 'a_link', text: 'Liên kết rút gọn che giấu địa chỉ đích thật', isActualFlag: true, hint: 'Liên kết rút gọn giấu tên miền lừa đảo.' },
      { id: 'a_cred', text: 'Yêu cầu nhập mật khẩu và mã OTP', isActualFlag: true, hint: 'Bộ phận IT hợp pháp không bao giờ yêu cầu mật khẩu hay OTP qua link email.' },
      { id: 'a_greeting', text: 'Lời chào chung chung "Kính gửi người dùng"', isActualFlag: true, hint: 'Email phishing gửi hàng loạt thường không nêu đúng danh tính/đơn vị.' },
    ],
    correctVerdict: 'phishing',
    expertSummary: 'Email A có đầy đủ dấu hiệu phishing rõ rệt: tên miền mạo danh, gây áp lực thời gian, liên kết rút gọn và yêu cầu mật khẩu/OTP. Không bấm link, báo ngay cho IT.',
  },
  {
    id: 'emailB',
    code: 'Email B',
    label: 'Thông báo bảo trì hệ thống (Chuẩn giáo trình)',
    from: 'it-support@benhvien.example',
    to: 'all-staff@benhvien.example',
    date: 'Hôm nay, 07:30',
    subject: 'Thông báo bảo trì hệ thống',
    bodyParagraphs: [
      'Kính gửi các khoa/phòng và sinh viên thực tập,',
      'Phòng Công nghệ thông tin dự kiến bảo trì định kỳ máy chủ HIS/PACS vào 22:00 – 23:30 tối Thứ Bảy tuần này. Trong thời gian bảo trì, hệ thống có thể gián đoạn ngắn.',
      'Lưu ý: Quá trình bảo trì KHÔNG yêu cầu người dùng đăng nhập lại hay cung cấp mật khẩu/OTP. Mọi thắc mắc vui lòng liên hệ số nội bộ phòng IT trên danh bạ chính thức của bệnh viện.',
    ],
    redFlags: [
      { id: 'b_domain_check', text: 'Tên miền it-support@benhvien.example cần đối chiếu với danh bạ chính thức', isActualFlag: true, hint: 'Dù nhìn có vẻ hợp lệ, địa chỉ người gửi vẫn có thể bị giả mạo (spoofing) nên cần đối chiếu kênh độc lập.' },
      { id: 'b_no_cred', text: 'Không yêu cầu mật khẩu, OTP hay bấm liên kết lạ', isActualFlag: false, hint: 'Đây là đặc điểm tích cực của thông báo hợp lệ, không phải dấu hiệu lừa đảo.' },
      { id: 'b_verify', text: 'Cần xác minh lịch bảo trì qua cổng thông tin nội bộ / đầu mối IT đã biết trước', isActualFlag: true, hint: 'Luôn kiểm chứng thông báo hệ thống qua kênh nội bộ chính thức.' },
    ],
    correctVerdict: 'verify_official',
    expertSummary: 'Email B có nội dung hợp lệ (không thúc giục, không đòi mật khẩu/link lạ), nhưng vẫn cần đối chiếu tên miền và xác minh qua kênh nội bộ độc lập.',
  },
  {
    id: 'emailC',
    code: 'Email C',
    label: 'Cập nhật Firmware thiết bị y tế (Chuyên sâu Kỹ thuật Y sinh)',
    from: 'firmware-update@med-device-patch-vn.example',
    to: 'ktys-lab@student.ctump.edu.vn',
    date: 'Hôm nay, 09:05',
    subject: 'BẮT BUỘC: Cài đặt bản vá máy Monitor & PACS trong ngày hôm nay',
    bodyParagraphs: [
      'Gửi nhóm Kỹ thuật Y sinh,',
      'Hãng thiết bị phát hiện lỗi nghiêm trọng trên máy theo dõi bệnh nhân. Hãy tải ngay tệp đính kèm bên dưới, copy vào USB và cắm trực tiếp vào máy Monitor tại phòng bệnh để cập nhật trong hôm nay.',
      'Sau khi chạy, gửi lại ảnh chụp cấu hình mạng nội bộ và mã xác thực OTP về email này để nhận giấy chứng nhận.',
    ],
    attachment: 'Monitor_Firmware_Patch_2026.exe.zip (Tệp giả lập — đã vô hiệu hóa)',
    redFlags: [
      { id: 'c_domain', text: 'Tên miền bên thứ ba lạ (med-device-patch-vn.example), không phải kênh hãng hoặc Phòng Vật tư-TTBYT', isActualFlag: true, hint: 'Bản vá thiết bị y tế chỉ được triển khai qua quy trình thẩm định của hãng và Phòng Vật tư-TTBYT/IT.' },
      { id: 'c_attachment', text: 'Tệp thực thi nguy hiểm (.exe.zip) & yêu cầu cắm USB trực tiếp vào thiết bị y tế', isActualFlag: true, hint: 'Cắm USB chứa tệp lạ vào thiết bị y tế có nguy cơ phát tán mã độc/ransomware vào mạng lâm sàng.' },
      { id: 'c_otp', text: 'Đòi gửi ảnh cấu hình mạng nội bộ và mã OTP', isActualFlag: true, hint: 'Thu thập thông tin sơ đồ mạng và chiếm quyền tài khoản.' },
      { id: 'c_pressure', text: 'Ép buộc cài trong ngày, vượt qua quy trình kiểm định', isActualFlag: true, hint: 'Tạo áp lực để bỏ qua bước phê duyệt an toàn thiết bị y tế.' },
    ],
    correctVerdict: 'phishing',
    expertSummary: 'Email C là chiêu trò tấn công chuỗi cung ứng/kỹ thuật xã hội nhắm vào nhân sự Kỹ thuật Y sinh. Tuyệt đối không tải tệp, không cắm USB vào thiết bị y tế; báo ngay IT & Phòng TTBYT.',
  },
];

// ===== Dữ liệu mẫu TH4: Wi-Fi & 5 bước ứng phó Ransomware =====
export const TH4_WIFI_NETWORKS = [
  {
    id: 'wifi_staff',
    ssid: 'CTUMP-Hospital-Staff',
    security: 'WPA3-Enterprise (802.1X)',
    signal: 92,
    vlan: 'VLAN-Clinical-Auth',
    isSafe: true,
    note: 'Mạng nội bộ chính thức được giảng viên/IT phê duyệt, xác thực tài khoản cá nhân và mã hóa mạnh.',
  },
  {
    id: 'wifi_eviltwin',
    ssid: 'CTUMP-Hospital-Staff_Free',
    security: 'Open (Không mã hóa)',
    signal: 98,
    vlan: 'Không xác định',
    isSafe: false,
    note: 'NGUY HIỂM (Evil Twin!): Tên gần giống mạng nội bộ, tín hiệu cố tình phát rất mạnh nhưng không mã hóa để nghe lén (MITM).',
  },
  {
    id: 'wifi_guest',
    ssid: 'Free_Hospital_Guest_WiFi',
    security: 'Open / Captive Portal',
    signal: 78,
    vlan: 'Guest-Public',
    isSafe: false,
    note: 'Mạng Wi-Fi công cộng dành cho bệnh nhân/khách — KHÔNG dùng để truy cập HIS/EMR hay truyền dữ liệu y tế.',
  },
  {
    id: 'wifi_iomt',
    ssid: 'IoMT-MedicalDevices-Hidden',
    security: 'WPA2/3-Enterprise + MAC Allowlist',
    signal: 65,
    vlan: 'VLAN-IoMT-Isolated',
    isSafe: false,
    note: 'Mạng phân tách riêng cho thiết bị y tế (Monitor, bơm tiêm điện, PACS) — sinh viên KHÔNG tự ý kết nối thiết bị cá nhân vào mạng này.',
  },
];

export const TH4_NETWORK_QUIZ = [
  {
    id: 'nq1',
    question: 'Vì sao không nên truy cập hồ sơ bệnh án điện tử (EMR) qua Wi-Fi công cộng tại quán cà phê hoặc sảnh chờ?',
    options: [
      { id: 'a', label: 'Vì Wi-Fi công cộng dễ bị nghe lén (MITM), giả mạo điểm phát (Evil Twin) và đánh cắp phiên đăng nhập/dữ liệu người bệnh.' },
      { id: 'b', label: 'Vì Wi-Fi công cộng chỉ dùng được cho điện thoại, không mở được trình duyệt.' },
      { id: 'c', label: 'Có thể truy cập bình thường miễn là bật chế độ ẩn danh (Incognito).' },
    ],
    correct: 'a',
  },
  {
    id: 'nq2',
    question: 'Trong bệnh viện, biện pháp mạng an toàn nào cần áp dụng cho thiết bị y tế kết nối mạng (IoMT như máy siêu âm, monitor, PACS)?',
    options: [
      { id: 'a', label: 'Nối chung Wi-Fi miễn phí của bệnh nhân để bác sĩ tiện xem trên điện thoại.' },
      { id: 'b', label: 'Phân tách mạng (VLAN riêng biệt cho IoMT), dùng mạng/VPN được đơn vị phê duyệt, thiết bị được quản lý và xác thực nhiều lớp.' },
      { id: 'c', label: 'Tắt tường lửa để dữ liệu truyền nhanh hơn.' },
    ],
    correct: 'b',
  },
];

export const TH4_RANSOMWARE_STEPS = [
  {
    id: 'step1',
    order: 1,
    title: '1. Dừng thao tác',
    doText: 'Ngừng mở/chỉnh sửa tệp; không tiếp tục sử dụng máy cho công việc.',
    dontText: 'Không thử mở nhiều tệp hoặc chạy công cụ tùy ý.',
  },
  {
    id: 'step2',
    order: 2,
    title: '2. Báo cáo ngay',
    doText: 'Thông báo ngay cho bộ phận IT/an toàn thông tin và người phụ trách chuyên môn.',
    dontText: 'Không tự xử lý, che giấu hoặc trì hoãn báo cáo.',
  },
  {
    id: 'step3',
    order: 3,
    title: '3. Cô lập theo quy trình',
    doText: 'Làm theo hướng dẫn của IT; nếu quy trình đơn vị yêu cầu, ngắt kết nối mạng an toàn.',
    dontText: 'Không tự rút dây/tắt máy nếu chưa được hướng dẫn; không kết nối USB.',
  },
  {
    id: 'step4',
    order: 4,
    title: '4. Bảo toàn thông tin',
    doText: 'Ghi thời điểm, thông báo hiển thị, thao tác vừa thực hiện; chụp ảnh nếu được phép.',
    dontText: 'Không xóa thông báo, nhật ký hoặc tệp nghi vấn.',
  },
  {
    id: 'step5',
    order: 5,
    title: '5. Khôi phục có kiểm soát',
    doText: 'Chờ IT đánh giá, làm sạch và khôi phục từ bản sao lưu đáng tin cậy.',
    dontText: 'Không tự trả tiền chuộc hoặc dùng bản sao lưu chưa kiểm tra.',
  },
];

// ===== Dữ liệu mẫu TH5: Câu hỏi ôn tập & Tự đánh giá =====
export const TH5_REVIEW_MCQ = [
  {
    id: 'r1',
    question: 'Phát biểu nào đúng nhất về dữ liệu định danh trực tiếp và dữ liệu sức khỏe nhạy cảm?',
    options: [
      { id: 'a', label: 'Họ tên, SĐT là định danh trực tiếp; chẩn đoán, kết quả xét nghiệm là dữ liệu sức khỏe nhạy cảm; xóa họ tên chưa chắc đã ẩn danh tuyệt đối nếu còn ngày sinh/mã liên kết.' },
      { id: 'b', label: 'Chỉ cần xóa cột Họ tên là dữ liệu trở thành ẩn danh hoàn toàn và có thể đưa lên ChatGPT.' },
      { id: 'c', label: 'Chẩn đoán bệnh không phải dữ liệu nhạy cảm nếu là bệnh mạn tính phổ biến.' },
    ],
    correct: 'a',
  },
  {
    id: 'r2',
    question: 'Khi sử dụng công cụ AI để hỗ trợ học tập trong lĩnh vực Kỹ thuật Y sinh & Y tế, nguyên tắc BẮT BUỘC là gì?',
    options: [
      { id: 'a', label: 'Có thể tải ảnh DICOM và bảng Excel bệnh nhân lên AI miễn phí nếu hứa sẽ xóa đoạn chat sau đó.' },
      { id: 'b', label: 'Tuyệt đối không tải dữ liệu người bệnh có thể nhận diện lên AI công cộng; chỉ dùng dữ liệu giả lập/đã được phê duyệt và luôn kiểm chứng kiến thức chuyên môn.' },
      { id: 'c', label: 'Chỉ cần che họ tên bằng bút đen trên ảnh chụp màn hình là đủ đưa lên mạng xã hội/AI.' },
    ],
    correct: 'b',
  },
  {
    id: 'r3',
    question: 'Khi nghi ngờ máy tính tại khoa khám bệnh bị mã hóa tệp (ransomware) kèm đòi tiền chuộc, hành động ĐẦU TIÊN đúng quy trình là gì?',
    options: [
      { id: 'a', label: 'Cắm USB vào sao chép nhanh các tệp chưa bị khóa ra máy khác.' },
      { id: 'b', label: 'Dừng thao tác ngay, không mở thêm tệp/không cắm USB/không trả tiền chuộc, và báo ngay cho bộ phận IT & người phụ trách.' },
      { id: 'c', label: 'Tải phần mềm giải mã miễn phí trên Google để tự khắc phục trước khi báo giảng viên.' },
    ],
    correct: 'b',
  },
  {
    id: 'r4',
    question: 'Theo quy định pháp lý và chuẩn mực tham khảo trong giáo trình (Nghị định 13/2023/NĐ-CP, Luật Khám bệnh chữa bệnh 15/2023/QH15, ISO/IEC 27001), bảo mật thông tin y tế là trách nhiệm của ai?',
    options: [
      { id: 'a', label: 'Chỉ riêng Phòng Công nghệ thông tin bệnh viện.' },
      { id: 'b', label: 'Trách nhiệm nghề nghiệp của mọi cá nhân tham gia chăm sóc, đào tạo, vận hành thiết bị và nghiên cứu sức khỏe.' },
      { id: 'c', label: 'Chỉ áp dụng cho bác sĩ điều trị, không áp dụng cho sinh viên thực tập.' },
    ],
    correct: 'b',
  },
];

export const SELF_ASSESSMENT_ITEMS = [
  { id: 'sa1', label: 'Sử dụng tài khoản cá nhân và khóa màn hình khi rời máy.' },
  { id: 'sa2', label: 'Nhận diện dữ liệu cần bảo vệ và giảm định danh dữ liệu mẫu (EMR/DICOM).' },
  { id: 'sa3', label: 'Nhận diện email đáng ngờ và xác minh qua kênh chính thức.' },
  { id: 'sa4', label: 'Báo cáo sự cố đúng cách, không tự ý xử lý vượt thẩm quyền.' },
  { id: 'sa5', label: 'Không đưa dữ liệu người bệnh lên công cụ AI/dịch vụ không được phê duyệt.' },
];

export const INSTRUCTOR_CHECKLIST = [
  'Máy tính và phần mềm bảng tính/trình duyệt hoạt động; không chứa dữ liệu bệnh nhân thật.',
  'Tài khoản demo / danh sách ~100 email sinh viên và mật khẩu mặc định đã sẵn sàng.',
  'Bộ dữ liệu giả lập EMR/DICOM và các email phishing mẫu đã được kiểm tra.',
  'Tiêu chí chấm điểm (Rubric 10 điểm) và phân bổ 5 tiết đã phổ biến cho sinh viên.',
  'Sinh viên được nhắc về nguyên tắc tuyệt đối không chia sẻ dữ liệu y tế thật lên AI công cộng.',
];

export const INSTRUCTOR_ANSWER_KEY = [
  {
    part: 'TH1 — Sử dụng phần mềm y tế an toàn',
    points: 'Tài khoản phải định danh cá nhân (không dùng chung); phân quyền theo nhiệm vụ (least privilege); khóa màn hình (Win+L) khi rời máy và đăng xuất khi kết thúc; không xem hồ sơ ngoài phạm vi; không dùng mật khẩu mặc định trên thiết bị IoMT.',
  },
  {
    part: 'TH2 — Bảo vệ dữ liệu & EMR/DICOM',
    points: 'Họ tên, số điện thoại (và chuỗi PID chứa tên trong DICOM header) là định danh trực tiếp; ngày sinh là bán định danh cần chuyển thành nhóm tuổi; chẩn đoán là dữ liệu sức khỏe nhạy cảm; giảm định danh phải phù hợp mục tiêu và KHÔNG đảm bảo ẩn danh tuyệt đối (nguy cơ tái định danh khi kết hợp nguồn ngoài).',
  },
  {
    part: 'TH3 — Phòng chống tấn công mạng & Phishing',
    points: 'Email A và Email C có dấu hiệu phishing/mạo danh rõ ràng (tên miền giả, tạo áp lực, link rút gọn/tệp .exe.zip, đòi mật khẩu & OTP); Email B nội dung có thể hợp lệ nhưng vẫn phải xác minh qua kênh độc lập. Không cung cấp mật khẩu/OTP cho bất kỳ ai, kể cả người tự xưng IT.',
  },
  {
    part: 'TH4 — An toàn kết nối mạng & Xử lý sự cố',
    points: 'Chỉ dùng mạng được phê duyệt (WPA3-Enterprise), cảnh giác Evil Twin, phân tách VLAN cho IoMT. Khi nghi ransomware: 1. Dừng thao tác → 2. Báo IT & phụ trách ngay → 3. Cô lập theo quy trình (không tự rút điện/cắm USB) → 4. Bảo toàn thông tin/nhật ký → 5. Khôi phục từ bản sao lưu tin cậy; tuyệt đối không trả tiền chuộc.',
  },
  {
    part: 'TH5 — Tình huống tích hợp & Phản tư',
    points: 'Xác định đủ ≥5 nguy cơ: (1) nhận dữ liệu bệnh nhân thật qua email cá nhân, (2) đưa dữ liệu người bệnh lên AI miễn phí, (3) email phishing HIS qua link rút gọn, (4) rò rỉ dữ liệu nhạy cảm đái tháo đường/DICOM, (5) thiếu thẩm quyền chia sẻ dữ liệu. Đề xuất phương án thay thế dùng dữ liệu giả lập/đã giảm định danh được phê duyệt. Phản tư 150–200 từ rõ thói quen cụ thể.',
  },
];

export const REFERENCES_LIST = [
  'Quốc hội. Luật An ninh mạng số 24/2018/QH14.',
  'Chính phủ. Nghị định số 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.',
  'Quốc hội. Luật Khám bệnh, chữa bệnh số 15/2023/QH15.',
  'ISO/IEC 27001:2022. Information security management systems — Requirements.',
  'World Health Organization (WHO). Guidance on cybersecurity and data protection in digital health.',
  'NIST. Cybersecurity Framework 2.0, 2024.',
];

// ===== Factory mặc định cho bài nộp sinh viên =====
export function createEmptySubmission(email: string): LabSubmission {
  const group_info: GroupInfo = {
    groupName: '',
    labRoom: 'Phòng thực hành Tin học Y sinh',
    computerNumber: '',
    members: [
      { name: '', studentId: '', role: 'Người thao tác' },
      { name: '', studentId: '', role: 'Người quan sát' },
      { name: '', studentId: '', role: 'Người ghi nhận' },
      { name: '', studentId: '', role: 'Người báo cáo' },
    ],
    acceptedSafetyRules: false,
  };

  const th1_data: TH1Data = {
    simulatedLoginDone: false,
    selectedHisRole: '',
    testedRestrictedAction: false,
    checkedActionsByRole: {
      bme_intern: [],
      bme_tech: [],
      doctor: [],
    },
    activeStep: 1,
    screenLockPracticed: false,
    logoutPracticed: false,
    scenarioAnswers: {},
    scenariosSubmitted: false,
    quizAnswers: { q1: '', q2: '', q3: '' },
    worksheet: {
      personalAccount: '',
      roleAppropriate: '',
      lockedOnLeave: '',
      risk1: '',
      risk2: '',
      risk3: '',
      recommendation: '',
    },
    completed: false,
  };

  const th2_data: TH2Data = {
    columnActions: {
      sampleId: 'keep',
      fullName: 'keep',
      dob: 'keep',
      phone: 'keep',
      diagnosis: 'keep',
      dicomHeader: 'keep',
    },
    columnCategories: {
      fullName: '',
      phone: '',
      dob: '',
      diagnosis: '',
      sampleId: '',
      dicomHeader: '',
    },
    worksheetNotes: {
      fullName: '',
      phone: '',
      dob: '',
      diagnosis: '',
      sampleId: '',
      dicomHeader: '',
    },
    exportedCsv: false,
    sharingChannelChoice: '',
    discussionAnswers: { q1: '', q2: '', q3: '' },
    explanation100to150: '',
    completed: false,
  };

  const emptyEmailRow = {
    senderTrustworthy: '',
    createsUrgency: '',
    asksPasswordOrOtp: '',
    suspiciousLinkOrAttachment: '',
    safeAction: '',
  };

  const th3_data: TH3Data = {
    inspectedFlags: { emailA: [], emailB: [], emailC: [] },
    emailVerdicts: { emailA: '', emailB: '', emailC: '' },
    worksheet: {
      emailA: { ...emptyEmailRow },
      emailB: { ...emptyEmailRow },
      emailC: { ...emptyEmailRow },
    },
    passphraseTestPassed: false,
    passphraseScore: 0,
    mfaEnabledDemo: false,
    otpTrapAnswer: '',
    mfaDescription: '',
    otpRuleText: '',
    completed: false,
  };

  const th4_data: TH4Data = {
    selectedWifiId: '',
    checkedWindowsNetwork: false,
    networkQuizAnswers: {},
    ransomwareReactionChoice: '',
    orderedSteps: ['step4', 'step2', 'step5', 'step1', 'step3'], // Xáo trộn ban đầu để SV sắp xếp lại
    stepsOrderVerified: false,
    incidentReport: {
      detectedTime: '',
      deviceLocation: 'Trạm máy Khoa Khám bệnh / PACS-02 (Mô phỏng)',
      observedSymptoms: '',
      lastActivity: '',
      notifyWho: '',
      actionsTaken: '',
      actionsAvoided: '',
    },
    completed: false,
  };

  const th5_data: TH5Data = {
    integratedRisks: [
      { id: 'ir1', risk: '', priority: 'Cao', mitigation: '' },
      { id: 'ir2', risk: '', priority: 'Cao', mitigation: '' },
      { id: 'ir3', risk: '', priority: 'Cao', mitigation: '' },
      { id: 'ir4', risk: '', priority: 'Trung bình', mitigation: '' },
      { id: 'ir5', risk: '', priority: 'Trung bình', mitigation: '' },
    ],
    alternativePlan: '',
    reviewMcq: {},
    reviewShortAnswers: { q1: '', q2: '', q3: '', q4: '', q5: '' },
    reflection150to200: '',
    selfAssessment: { sa1: '', sa2: '', sa3: '', sa4: '', sa5: '' },
    completed: false,
  };

  return {
    user_email: email,
    group_info,
    th1_data,
    th2_data,
    th3_data,
    th4_data,
    th5_data,
    auto_scores: { th1: 0, th2: 0, th3: 0, th4: 0, th5: 0, total: 0 },
    instructor_rubric: {
      riskIdentification: 0,
      protectionActions: 0,
      caseAnalysis: 0,
      reportAndTeamwork: 0,
    },
    instructor_note: '',
    status: 'in_progress',
    submitted_at: null,
    updated_at: new Date().toISOString(),
  };
}
