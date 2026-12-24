export type UserRole = 'student' | 'instructor' | 'admin';

export interface UserProfile {
  email: string;
  fullName: string;
  studentId: string;
  className: string;
  role: UserRole;
  mustChangePassword: boolean;
  isActive?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string | null;
}

export interface ManagedAccount extends UserProfile {
  isActive: boolean;
}

export interface LabSettings {
  courseTitle: string;
  institution: string;
  allowedDomain: string;
  instructorDomain?: string;
  allowAnyEmail: boolean;
  defaultPassword?: string;
  instructorDefaultPassword?: string;
  periodMinutes: number;
}

export interface GroupMember {
  name: string;
  studentId: string;
  role: 'Người thao tác' | 'Người quan sát' | 'Người ghi nhận' | 'Người báo cáo' | 'Thành viên';
}

export interface GroupInfo {
  groupName: string;
  labRoom: string;
  computerNumber: string;
  members: GroupMember[];
  acceptedSafetyRules: boolean;
}

// ===== TH1: Sử dụng phần mềm y tế an toàn =====
export type HisRoleKey = 'bme_intern' | 'doctor' | 'bme_tech';

export interface TH1Data {
  simulatedLoginDone: boolean;
  selectedHisRole: HisRoleKey | '';
  testedRestrictedAction: boolean;
  checkedActionsByRole?: Record<HisRoleKey, string[]>;
  activeStep?: 1 | 2 | 3;
  screenLockPracticed: boolean;
  logoutPracticed: boolean;
  scenarioAnswers: Record<string, string>; // scenarioId -> optionId
  scenariosSubmitted?: boolean;
  quizAnswers: {
    q1: string;
    q2: string;
    q3: string;
  };
  worksheet: {
    personalAccount: string;
    roleAppropriate: string;
    lockedOnLeave: string;
    risk1: string;
    risk2: string;
    risk3: string;
    recommendation: string;
  };
  completed: boolean;
}

// ===== TH2: Bảo vệ dữ liệu & Hồ sơ bệnh án điện tử =====
export type ColumnAction = 'keep' | 'remove' | 'age_group' | 'strip_dicom_phi';
export type ColumnCategory = '' | 'direct_id' | 'quasi_id' | 'sensitive_health' | 'research_code';

export interface TH2Data {
  columnActions: {
    sampleId: ColumnAction;
    fullName: ColumnAction;
    dob: ColumnAction;
    phone: ColumnAction;
    diagnosis: ColumnAction;
    dicomHeader: ColumnAction;
  };
  columnCategories: {
    fullName: ColumnCategory;
    phone: ColumnCategory;
    dob: ColumnCategory;
    diagnosis: ColumnCategory;
    sampleId: ColumnCategory;
    dicomHeader: ColumnCategory;
  };
  worksheetNotes: {
    fullName: string;
    phone: string;
    dob: string;
    diagnosis: string;
    sampleId: string;
    dicomHeader: string;
  };
  exportedCsv: boolean;
  sharingChannelChoice: string;
  discussionAnswers: {
    q1: string;
    q2: string;
    q3: string;
  };
  explanation100to150: string;
  completed: boolean;
}

// ===== TH3: Nhận diện & Phòng chống tấn công mạng y tế =====
export interface EmailAnalysisRow {
  senderTrustworthy: string;
  createsUrgency: string;
  asksPasswordOrOtp: string;
  suspiciousLinkOrAttachment: string;
  safeAction: string;
}

export interface TH3Data {
  inspectedFlags: Record<string, string[]>; // emailId -> array of flagged red-flag IDs
  emailVerdicts: Record<string, 'phishing' | 'verify_official' | 'safe' | ''>;
  worksheet: {
    emailA: EmailAnalysisRow;
    emailB: EmailAnalysisRow;
    emailC: EmailAnalysisRow;
  };
  passphraseTestPassed: boolean;
  passphraseScore: number;
  mfaEnabledDemo: boolean;
  otpTrapAnswer: string;
  mfaDescription: string;
  otpRuleText: string;
  completed: boolean;
}

// ===== TH4: An toàn kết nối mạng & Xử lý sự cố =====
export interface TH4Data {
  selectedWifiId: string;
  checkedWindowsNetwork: boolean;
  networkQuizAnswers: Record<string, string>;
  ransomwareReactionChoice: string;
  orderedSteps: string[]; // array of step IDs in user's chosen order
  stepsOrderVerified: boolean;
  incidentReport: {
    detectedTime: string;
    deviceLocation: string;
    observedSymptoms: string;
    lastActivity: string;
    notifyWho: string;
    actionsTaken: string;
    actionsAvoided: string;
  };
  completed: boolean;
}

// ===== TH5: Tổng kết, Tình huống tích hợp & Phản tư =====
export interface IntegratedRiskItem {
  id: string;
  risk: string;
  priority: 'Cao' | 'Trung bình' | 'Thấp';
  mitigation: string;
}

export interface TH5Data {
  integratedRisks: IntegratedRiskItem[];
  alternativePlan: string;
  reviewMcq: Record<string, string>;
  reviewShortAnswers: {
    q1: string;
    q2: string;
    q3: string;
    q4: string;
    q5: string;
  };
  reflection150to200: string;
  selfAssessment: Record<string, 'Đạt' | 'Cần luyện tập' | ''>;
  completed: boolean;
}

export interface AutoScores {
  th1: number; // max 2.0
  th2: number; // max 2.0
  th3: number; // max 2.0
  th4: number; // max 2.0
  th5: number; // max 2.0
  total: number; // max 10.0
}

export interface InstructorRubric {
  riskIdentification: number; // 0 - 2.0
  protectionActions: number;  // 0 - 3.0
  caseAnalysis: number;       // 0 - 3.0
  reportAndTeamwork: number;  // 0 - 2.0
}

export interface LabSubmission {
  user_email: string;
  group_info: GroupInfo;
  th1_data: TH1Data;
  th2_data: TH2Data;
  th3_data: TH3Data;
  th4_data: TH4Data;
  th5_data: TH5Data;
  auto_scores: AutoScores;
  instructor_rubric: InstructorRubric;
  instructor_note: string;
  status: 'in_progress' | 'submitted' | 'graded';
  submitted_at?: string | null;
  updated_at?: string | null;
}

export interface StudentRecord {
  email: string;
  fullName: string;
  studentId: string;
  className: string;
  mustChangePassword: boolean;
  isActive?: boolean;
  lastLoginAt?: string | null;
  submission: LabSubmission | null;
}

export type LabTabId = 'overview' | 'th1' | 'th2' | 'th3' | 'th4' | 'th5' | 'report';
