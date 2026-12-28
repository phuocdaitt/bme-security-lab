import {
  TH1_SCENARIOS,
  TH3_EMAILS,
  TH4_NETWORK_QUIZ,
  TH4_RANSOMWARE_STEPS,
  TH5_REVIEW_MCQ,
} from '../data/curriculum';
import type { AutoScores, LabSubmission } from '../types/lab';
import { countVietnameseWords } from './crypto';

export type ModuleKey = 'th1' | 'th2' | 'th3' | 'th4' | 'th5';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculateAutoScores(sub: LabSubmission): AutoScores {
  // ===== TH1 (max 2.0) =====
  let th1 = 0;
  if (sub.th1_data.simulatedLoginDone) th1 += 0.25;
  if (sub.th1_data.testedRestrictedAction) th1 += 0.25;
  if (sub.th1_data.screenLockPracticed && sub.th1_data.logoutPracticed) th1 += 0.3;

  if (sub.th1_data.scenariosSubmitted) {
    const th1CorrectScenarios = TH1_SCENARIOS.filter(
      (s) => sub.th1_data.scenarioAnswers[s.id] === s.correct
    ).length;
    th1 += (th1CorrectScenarios / TH1_SCENARIOS.length) * 0.7;
  }

  const w1 = sub.th1_data.worksheet;
  const w1Filled = [
    w1.personalAccount,
    w1.roleAppropriate,
    w1.lockedOnLeave,
    w1.risk1,
    w1.risk2,
    w1.risk3,
    w1.recommendation,
  ].filter((v) => v.trim().length >= 3).length;
  th1 += (w1Filled / 7) * 0.5;
  th1 = Math.min(2, round2(th1));

  // ===== TH2 (max 2.0) =====
  let th2 = 0;
  const ca = sub.th2_data.columnActions;
  if (ca.fullName === 'remove') th2 += 0.25;
  if (ca.phone === 'remove') th2 += 0.25;
  if (ca.dob === 'age_group' || ca.dob === 'remove') th2 += 0.2;
  if (ca.dicomHeader === 'strip_dicom_phi' || ca.dicomHeader === 'remove') th2 += 0.2;
  if (ca.sampleId === 'keep' && ca.diagnosis === 'keep') th2 += 0.15;

  const cc = sub.th2_data.columnCategories;
  let catCorrect = 0;
  if (cc.fullName === 'direct_id') catCorrect++;
  if (cc.phone === 'direct_id') catCorrect++;
  if (cc.dob === 'quasi_id') catCorrect++;
  if (cc.diagnosis === 'sensitive_health') catCorrect++;
  if (cc.sampleId === 'research_code') catCorrect++;
  if (cc.dicomHeader === 'direct_id' || cc.dicomHeader === 'quasi_id') catCorrect++;
  th2 += (catCorrect / 6) * 0.35;

  if (sub.th2_data.exportedCsv) th2 += 0.15;
  if (sub.th2_data.sharingChannelChoice === 'approved_encrypted') th2 += 0.15;

  const expWords = countVietnameseWords(sub.th2_data.explanation100to150);
  if (expWords >= 90) th2 += 0.3;
  else if (expWords >= 40) th2 += 0.15;
  th2 = Math.min(2, round2(th2));

  // ===== TH3 (max 2.0) =====
  let th3 = 0;
  const verdictsCorrect = TH3_EMAILS.filter(
    (em) => sub.th3_data.emailVerdicts[em.id] === em.correctVerdict
  ).length;
  th3 += (verdictsCorrect / TH3_EMAILS.length) * 0.6;

  let totalFlags = 0;
  let foundFlags = 0;
  TH3_EMAILS.forEach((em) => {
    const actual = em.redFlags.filter((f) => f.isActualFlag);
    totalFlags += actual.length;
    const picked = sub.th3_data.inspectedFlags[em.id] || [];
    foundFlags += actual.filter((f) => picked.includes(f.id)).length;
  });
  th3 += totalFlags > 0 ? (foundFlags / totalFlags) * 0.4 : 0;

  if (sub.th3_data.passphraseTestPassed) th3 += 0.3;
  if (sub.th3_data.mfaEnabledDemo) th3 += 0.25;
  if (sub.th3_data.otpTrapAnswer === 'refuse_and_report') th3 += 0.25;

  const w3Rows = [sub.th3_data.worksheet.emailA, sub.th3_data.worksheet.emailB];
  const w3Filled = w3Rows.every(
    (r) => r.senderTrustworthy.trim() && r.safeAction.trim()
  );
  if (w3Filled) th3 += 0.2;
  th3 = Math.min(2, round2(th3));

  // ===== TH4 (max 2.0) =====
  let th4 = 0;
  if (sub.th4_data.selectedWifiId === 'wifi_staff') th4 += 0.3;
  if (sub.th4_data.checkedWindowsNetwork) th4 += 0.15;

  const nqCorrect = TH4_NETWORK_QUIZ.filter(
    (q) => sub.th4_data.networkQuizAnswers[q.id] === q.correct
  ).length;
  th4 += (nqCorrect / TH4_NETWORK_QUIZ.length) * 0.35;

  if (sub.th4_data.ransomwareReactionChoice === 'stop_report_preserve') th4 += 0.35;

  const correctStepIds = TH4_RANSOMWARE_STEPS.map((s) => s.id);
  const stepsExact =
    sub.th4_data.orderedSteps.length === correctStepIds.length &&
    sub.th4_data.orderedSteps.every((id, idx) => id === correctStepIds[idx]);
  if (stepsExact) th4 += 0.4;

  const ir = sub.th4_data.incidentReport;
  const irFilled = [
    ir.detectedTime,
    ir.deviceLocation,
    ir.observedSymptoms,
    ir.lastActivity,
    ir.notifyWho,
    ir.actionsTaken,
    ir.actionsAvoided,
  ].filter((v) => v.trim().length >= 3).length;
  th4 += (irFilled / 7) * 0.45;
  th4 = Math.min(2, round2(th4));

  // ===== TH5 (max 2.0) =====
  let th5 = 0;
  const filledRisks = sub.th5_data.integratedRisks.filter(
    (r) => r.risk.trim().length >= 5 && r.mitigation.trim().length >= 5
  ).length;
  th5 += Math.min(1, filledRisks / 5) * 0.6;

  if (sub.th5_data.alternativePlan.trim().length >= 25) th5 += 0.25;

  const rMcqCorrect = TH5_REVIEW_MCQ.filter(
    (q) => sub.th5_data.reviewMcq[q.id] === q.correct
  ).length;
  th5 += (rMcqCorrect / TH5_REVIEW_MCQ.length) * 0.55;

  const refWords = countVietnameseWords(sub.th5_data.reflection150to200);
  if (refWords >= 140) th5 += 0.4;
  else if (refWords >= 60) th5 += 0.2;

  const saDone = Object.values(sub.th5_data.selfAssessment).filter(Boolean).length;
  th5 += (saDone / 5) * 0.2;
  th5 = Math.min(2, round2(th5));

  return {
    th1,
    th2,
    th3,
    th4,
    th5,
    total: round2(th1 + th2 + th3 + th4 + th5),
  };
}

export function getModuleCompletion(sub: LabSubmission): Record<ModuleKey, number> {
  const s = calculateAutoScores(sub);
  return {
    th1: Math.min(100, Math.round((s.th1 / 2) * 100)),
    th2: Math.min(100, Math.round((s.th2 / 2) * 100)),
    th3: Math.min(100, Math.round((s.th3 / 2) * 100)),
    th4: Math.min(100, Math.round((s.th4 / 2) * 100)),
    th5: Math.min(100, Math.round((s.th5 / 2) * 100)),
  };
}

export interface ModuleDiagnosis {
  moduleId: ModuleKey;
  title: string;
  percent: number;
  passed: boolean;
  missingItems: string[];
  incorrectItems: string[];
}

export function diagnoseModule(sub: LabSubmission, moduleId: ModuleKey): ModuleDiagnosis {
  const comp = getModuleCompletion(sub);
  const percent = comp[moduleId];
  const missingItems: string[] = [];
  const incorrectItems: string[] = [];

  if (moduleId === 'th1') {
    const d = sub.th1_data;
    if (!d.simulatedLoginDone) missingItems.push('Chưa đăng nhập phiên mô phỏng HIS/EMR');
    if (!d.testedRestrictedAction) missingItems.push('Chưa kiểm tra chức năng phân quyền (RBAC)');
    if (!d.screenLockPracticed) missingItems.push('Chưa thực hành Khóa màn hình (Win + L)');
    if (!d.logoutPracticed) missingItems.push('Chưa thực hành Đăng xuất phiên HIS');
    if (!d.scenariosSubmitted) {
      missingItems.push('Chưa nhấn Submit bài tập 10 tình huống nhận diện rủi ro');
    } else {
      const wrongCount = TH1_SCENARIOS.filter((s) => d.scenarioAnswers[s.id] !== s.correct).length;
      if (wrongCount > 0) {
        incorrectItems.push(`Bài tập 10 tình huống: còn ${wrongCount} câu chưa chính xác`);
      }
    }
    const w = d.worksheet;
    if (!w.personalAccount.trim() || !w.roleAppropriate.trim() || !w.lockedOnLeave.trim()) {
      missingItems.push('Phiếu TH1 (Mục 3.4): còn ô nhận xét kiểm tra chưa điền');
    }
    if (!w.risk1.trim() || !w.risk2.trim() || !w.risk3.trim()) {
      missingItems.push('Phiếu TH1 (Mục 3.4): chưa điền đủ 3 nguy cơ phát hiện');
    }
    if (!w.recommendation.trim()) {
      missingItems.push('Phiếu TH1 (Mục 3.4): chưa nhập khuyến nghị của nhóm');
    }
    return { moduleId, title: 'Tiết 1 (TH1) — Sử dụng Phần mềm Y tế An toàn', percent, passed: percent >= 50, missingItems, incorrectItems };
  }

  if (moduleId === 'th2') {
    const d = sub.th2_data;
    const ca = d.columnActions;
    if (ca.fullName !== 'remove') incorrectItems.push('Xử lý cột "Họ tên giả lập" chưa đảm bảo giảm định danh');
    if (ca.phone !== 'remove') incorrectItems.push('Xử lý cột "Số điện thoại" chưa đảm bảo giảm định danh');
    if (ca.dob === 'keep') incorrectItems.push('Xử lý cột "Ngày sinh" chưa tổng quát hóa/giảm định danh');
    if (ca.dicomHeader === 'keep') incorrectItems.push('Xử lý cột "Header DICOM" vẫn còn chứa thông tin định danh');
    if (!d.exportedCsv) missingItems.push('Chưa bấm "Xuất tệp CSV đã xử lý"');

    if (!d.sharingChannelChoice) {
      missingItems.push('Chưa chọn kênh lưu trữ & chia sẻ dữ liệu học tập an toàn');
    } else if (d.sharingChannelChoice !== 'approved_encrypted') {
      incorrectItems.push('Lựa chọn kênh chia sẻ dữ liệu chưa an toàn');
    }

    const cc = d.columnCategories;
    const catChecks: [string, string, string[]][] = [
      ['Họ tên', cc.fullName, ['direct_id']],
      ['Số điện thoại', cc.phone, ['direct_id']],
      ['Ngày sinh', cc.dob, ['quasi_id']],
      ['Chẩn đoán', cc.diagnosis, ['sensitive_health']],
      ['Mã mẫu', cc.sampleId, ['research_code']],
      ['DICOM Header', cc.dicomHeader, ['direct_id', 'quasi_id']],
    ];
    catChecks.forEach(([label, val, okList]) => {
      if (!val) missingItems.push(`Phiếu TH2: chưa phân loại trường "${label}"`);
      else if (!okList.includes(val)) incorrectItems.push(`Phiếu TH2: phân loại trường "${label}" chưa chính xác`);
    });

    const words = countVietnameseWords(d.explanation100to150);
    if (words < 90) missingItems.push(`Đoạn giải thích 100–150 từ (hiện mới có ${words} từ)`);

    return { moduleId, title: 'Tiết 2 (TH2) — Bảo vệ Dữ liệu & Hồ sơ Bệnh án Điện tử', percent, passed: percent >= 50, missingItems, incorrectItems };
  }

  if (moduleId === 'th3') {
    const d = sub.th3_data;
    TH3_EMAILS.forEach((em) => {
      const picked = d.inspectedFlags[em.id] || [];
      if (picked.length === 0) missingItems.push(`${em.code}: chưa đánh dấu các dấu hiệu cần cảnh giác`);
      const v = d.emailVerdicts[em.id];
      if (!v) missingItems.push(`${em.code}: chưa chọn kết luận hành động`);
      else if (v !== em.correctVerdict) incorrectItems.push(`${em.code}: kết luận phân loại chưa chính xác`);
    });
    if (!d.passphraseTestPassed) missingItems.push('Chưa hoàn thành kiểm tra cụm mật khẩu mạnh (≥12 ký tự, điểm ≥80)');
    if (!d.mfaEnabledDemo) missingItems.push('Chưa bật mô phỏng Xác thực đa yếu tố (MFA Demo)');
    if (!d.otpTrapAnswer) missingItems.push('Chưa trả lời tình huống bẫy gọi điện xin mã OTP');
    else if (d.otpTrapAnswer !== 'refuse_and_report') incorrectItems.push('Tình huống bẫy OTP: phương án xử lý chưa an toàn');

    if (!d.worksheet.emailA.senderTrustworthy.trim() || !d.worksheet.emailB.safeAction.trim()) {
      missingItems.push('Phiếu phân tích Email (Mục 5.4): còn tiêu chí chưa điền');
    }

    return { moduleId, title: 'Tiết 3 (TH3) — Nhận diện & Phòng chống Tấn công Mạng', percent, passed: percent >= 50, missingItems, incorrectItems };
  }

  if (moduleId === 'th4') {
    const d = sub.th4_data;
    if (!d.checkedWindowsNetwork) missingItems.push('Chưa mở kiểm tra mô phỏng Windows Settings → Network & Internet');
    if (!d.selectedWifiId) missingItems.push('Chưa chọn mạng Wi-Fi thực hành');
    else if (d.selectedWifiId !== 'wifi_staff') incorrectItems.push('Lựa chọn mạng Wi-Fi an toàn chưa chính xác');

    TH4_NETWORK_QUIZ.forEach((q, idx) => {
      const ans = d.networkQuizAnswers[q.id];
      if (!ans) missingItems.push(`Phần A — Câu hỏi an toàn mạng #${idx + 1}: chưa trả lời`);
      else if (ans !== q.correct) incorrectItems.push(`Phần A — Câu hỏi an toàn mạng #${idx + 1}: chưa chính xác`);
    });

    if (!d.ransomwareReactionChoice) missingItems.push('Phần B — Tình huống Ransomware: chưa chọn phản ứng ban đầu');
    else if (d.ransomwareReactionChoice !== 'stop_report_preserve') {
      incorrectItems.push('Phần B — Tình huống Ransomware: phản ứng ban đầu chưa phù hợp');
    }

    const correctStepIds = TH4_RANSOMWARE_STEPS.map((s) => s.id);
    const stepsExact =
      d.orderedSteps.length === correctStepIds.length &&
      d.orderedSteps.every((id, idx) => id === correctStepIds[idx]);
    if (!stepsExact) {
      incorrectItems.push('Sắp xếp Quy trình 5 bước ứng phó Ransomware (Mục 6.3): chưa đúng thứ tự');
    }

    const ir = d.incidentReport;
    const missingFields = [
      ['Thời điểm phát hiện', ir.detectedTime],
      ['Biểu hiện quan sát', ir.observedSymptoms],
      ['Hoạt động gần nhất', ir.lastActivity],
      ['Bộ phận thông báo', ir.notifyWho],
      ['Hành động đã thực hiện', ir.actionsTaken],
      ['Hành động cần tránh', ir.actionsAvoided],
    ].filter(([, val]) => val.trim().length < 3);
    if (missingFields.length > 0) {
      missingItems.push(`Phiếu báo cáo sự cố (Mục 6.4): còn ${missingFields.length} mục chưa điền`);
    }

    return { moduleId, title: 'Tiết 4 (TH4) — An toàn Kết nối Mạng & Xử lý Sự cố', percent, passed: percent >= 50, missingItems, incorrectItems };
  }

  // TH5
  const d = sub.th5_data;
  const filledRisks = d.integratedRisks.filter(
    (r) => r.risk.trim().length >= 5 && r.mitigation.trim().length >= 5
  ).length;
  if (filledRisks < 5) missingItems.push(`Tình huống tích hợp: mới điền ${filledRisks}/5 nguy cơ & cách xử lý`);
  if (d.alternativePlan.trim().length < 25) missingItems.push('Chưa nhập đầy đủ phương án thay thế không dùng dữ liệu bệnh nhân thật');

  TH5_REVIEW_MCQ.forEach((q, idx) => {
    const ans = d.reviewMcq[q.id];
    if (!ans) missingItems.push(`Trắc nghiệm ôn tập Câu ${idx + 1}: chưa trả lời`);
    else if (ans !== q.correct) incorrectItems.push(`Trắc nghiệm ôn tập Câu ${idx + 1}: chưa chính xác`);
  });

  const refWords = countVietnameseWords(d.reflection150to200);
  if (refWords < 140) missingItems.push(`Bài phản tư cá nhân 150–200 từ (hiện mới có ${refWords} từ)`);

  const saDone = Object.values(d.selfAssessment).filter(Boolean).length;
  if (saDone < 5) missingItems.push(`Danh mục tự đánh giá: mới chọn ${saDone}/5 năng lực`);

  return { moduleId, title: 'Tiết 5 (TH5) — Tổng kết, Tình huống Tích hợp & Phản tư', percent, passed: percent >= 50, missingItems, incorrectItems };
}

export type OverallRank = 'Chưa đạt' | 'Đạt' | 'Khá' | 'Giỏi' | 'Xuất sắc';

export interface OverallEvaluation {
  perPeriod: Record<ModuleKey, number>;
  averagePercent: number;
  failedPeriods: ModuleKey[];
  passed: boolean;
  rank: OverallRank;
  headline: string;
  message: string;
}

export function evaluateOverallResult(sub: LabSubmission): OverallEvaluation {
  const perPeriod = getModuleCompletion(sub);
  const keys: ModuleKey[] = ['th1', 'th2', 'th3', 'th4', 'th5'];
  const failedPeriods = keys.filter((k) => perPeriod[k] < 50);
  const averagePercent = Math.round(
    (perPeriod.th1 + perPeriod.th2 + perPeriod.th3 + perPeriod.th4 + perPeriod.th5) / 5
  );

  // Requirement: ALL 5 periods TH1-TH5 must be >= 50% AND average >= 50%
  if (averagePercent < 50 || failedPeriods.length > 0) {
    const listStr = failedPeriods.map((k) => `${k.toUpperCase()} (${perPeriod[k]}%)`).join(', ');
    return {
      perPeriod,
      averagePercent,
      failedPeriods,
      passed: false,
      rank: 'Chưa đạt',
      headline:
        failedPeriods.length > 0 && averagePercent >= 50
          ? 'Chưa đạt — Có tiết thực hành dưới 50%!'
          : 'Chưa đạt yêu cầu — Cần rèn luyện thêm!',
      message:
        failedPeriods.length > 0
          ? `Yêu cầu tất cả các bài thực hành TH1–TH5 đều phải đạt từ 50% trở lên. Các tiết chưa đạt gồm: ${listStr}. Hãy quay lại thực hiện lại các tiết này đến khi đạt yêu cầu rồi nộp bài lại.`
          : 'Tỷ lệ hoàn thành trung bình 5 tiết của bạn đang dưới 50%. Hãy quay lại rèn luyện và hoàn thiện đầy đủ các bài thực hành.',
    };
  }

  if (averagePercent === 50) {
    return {
      perPeriod,
      averagePercent,
      failedPeriods: [],
      passed: true,
      rank: 'Đạt',
      headline: 'Chúc mừng bạn đã Đạt yêu cầu bài thực hành!',
      message:
        'Tất cả 5 tiết đều đạt từ 50% trở lên với trung bình 50%. Bạn có thể tiếp tục hoàn thiện thêm để đạt xếp loại Khá, Giỏi hoặc Xuất sắc.',
    };
  }

  if (averagePercent <= 65) {
    return {
      perPeriod,
      averagePercent,
      failedPeriods: [],
      passed: true,
      rank: 'Khá',
      headline: 'Chúc mừng bạn đã hoàn thành bài thực hành — Xếp loại Khá!',
      message:
        'Tất cả 5 tiết đều đạt chuẩn và tỷ lệ trung bình đạt mức Khá (51% – 65%). Hãy tiếp tục phát huy các thói quen bảo mật y tế.',
    };
  }

  if (averagePercent <= 85) {
    return {
      perPeriod,
      averagePercent,
      failedPeriods: [],
      passed: true,
      rank: 'Giỏi',
      headline: 'Chúc mừng bạn đã hoàn thành xuất sắc — Xếp loại Giỏi!',
      message:
        'Tất cả 5 tiết đều đạt chuẩn với tỷ lệ trung bình mức Giỏi (66% – 85%). Bạn đã vận dụng tốt kỹ năng an toàn phần mềm, giảm định danh và xử lý sự cố.',
    };
  }

  return {
    perPeriod,
    averagePercent,
    failedPeriods: [],
    passed: true,
    rank: 'Xuất sắc',
    headline: 'Chúc mừng! Bạn đạt xếp loại Xuất sắc!',
    message:
      'Tất cả 5 tiết đều hoàn thành xuất sắc với tỷ lệ trung bình 86% – 100%, đáp ứng toàn diện chuẩn đầu ra CĐR 1 – CĐR 4 của Bài 7!',
  };
}

export function calculateRubricTotal(rubric?: {
  riskIdentification: number;
  protectionActions: number;
  caseAnalysis: number;
  reportAndTeamwork: number;
}): number {
  if (!rubric) return 0;
  return round2(
    (Number(rubric.riskIdentification) || 0) +
      (Number(rubric.protectionActions) || 0) +
      (Number(rubric.caseAnalysis) || 0) +
      (Number(rubric.reportAndTeamwork) || 0)
  );
}
