import {
  TH1_SCENARIOS,
  TH3_EMAILS,
  TH4_NETWORK_QUIZ,
  TH4_RANSOMWARE_STEPS,
  TH5_REVIEW_MCQ,
} from '../data/curriculum';
import type { AutoScores, LabSubmission } from '../types/lab';
import { countVietnameseWords } from './crypto';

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

  // Red flags spotted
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

export function getModuleCompletion(sub: LabSubmission): Record<'th1' | 'th2' | 'th3' | 'th4' | 'th5', number> {
  const s = calculateAutoScores(sub);
  return {
    th1: Math.min(100, Math.round((s.th1 / 2) * 100)),
    th2: Math.min(100, Math.round((s.th2 / 2) * 100)),
    th3: Math.min(100, Math.round((s.th3 / 2) * 100)),
    th4: Math.min(100, Math.round((s.th4 / 2) * 100)),
    th5: Math.min(100, Math.round((s.th5 / 2) * 100)),
  };
}

export type OverallRank = 'Chưa đạt' | 'Đạt' | 'Khá' | 'Giỏi' | 'Xuất sắc';

export interface OverallEvaluation {
  perPeriod: Record<'th1' | 'th2' | 'th3' | 'th4' | 'th5', number>;
  averagePercent: number;
  passed: boolean;
  rank: OverallRank;
  headline: string;
  message: string;
}

export function evaluateOverallResult(sub: LabSubmission): OverallEvaluation {
  const perPeriod = getModuleCompletion(sub);
  const averagePercent = Math.round(
    (perPeriod.th1 + perPeriod.th2 + perPeriod.th3 + perPeriod.th4 + perPeriod.th5) / 5
  );

  if (averagePercent < 50) {
    return {
      perPeriod,
      averagePercent,
      passed: false,
      rank: 'Chưa đạt',
      headline: 'Chưa đạt yêu cầu — Cần rèn luyện thêm!',
      message:
        'Tỷ lệ hoàn thành trung bình 5 tiết của bạn đang dưới 50%. Hãy xem lại các tiết có tỷ lệ thấp bên dưới, bổ sung đầy đủ thao tác mô phỏng, phiếu kết quả và bài phản tư, sau đó nhấn "Cập nhật bài nộp" để nâng cao kết quả.',
    };
  }

  if (averagePercent === 50) {
    return {
      perPeriod,
      averagePercent,
      passed: true,
      rank: 'Đạt',
      headline: 'Chúc mừng bạn đã Đạt yêu cầu bài thực hành!',
      message:
        'Bạn đạt đúng mức 50% trung bình cả 5 tiết. Bạn có thể tiếp tục hoàn thiện thêm các phiếu phân tích để đạt xếp loại cao hơn (Khá, Giỏi hoặc Xuất sắc).',
    };
  }

  if (averagePercent <= 65) {
    return {
      perPeriod,
      averagePercent,
      passed: true,
      rank: 'Khá',
      headline: 'Chúc mừng bạn đã hoàn thành bài thực hành — Xếp loại Khá!',
      message:
        'Kết quả trung bình 5 tiết của bạn đạt mức Khá (51% – 65%). Hãy tiếp tục phát huy và củng cố thêm các thói quen bảo mật y tế.',
    };
  }

  if (averagePercent <= 85) {
    return {
      perPeriod,
      averagePercent,
      passed: true,
      rank: 'Giỏi',
      headline: 'Chúc mừng bạn đã hoàn thành xuất sắc — Xếp loại Giỏi!',
      message:
        'Kết quả trung bình 5 tiết của bạn đạt mức Giỏi (66% – 85%). Bạn đã vận dụng tốt các kỹ năng an toàn phần mềm, giảm định danh dữ liệu, phòng chống phishing và xử lý sự cố.',
    };
  }

  return {
    perPeriod,
    averagePercent,
    passed: true,
    rank: 'Xuất sắc',
    headline: 'Chúc mừng! Bạn đạt xếp loại Xuất sắc!',
    message:
      'Kết quả trung bình 5 tiết của bạn đạt mức Xuất sắc (86% – 100%). Bạn đã nắm vững toàn diện chuẩn đầu ra CĐR 1 – CĐR 4 của Bài 7!',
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
