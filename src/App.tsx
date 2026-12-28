import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  Home,
  KeyRound,
  LogOut,
  Menu,
  Save,
  X,
} from 'lucide-react';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { InstructorDashboard } from './components/InstructorDashboard';
import { LoginPage } from './components/LoginPage';
import { OverviewPage } from './components/OverviewPage';
import { ModuleCheckModal } from './components/ModuleCheckModal';
import { PeriodTimer } from './components/PeriodTimer';
import { ReportExportPage } from './components/ReportExportPage';
import { SubmissionResultModal } from './components/SubmissionResultModal';
import { LabTH1 } from './components/labs/LabTH1';
import { LabTH2 } from './components/labs/LabTH2';
import { LabTH3 } from './components/labs/LabTH3';
import { LabTH4 } from './components/labs/LabTH4';
import { LabTH5 } from './components/labs/LabTH5';
import { PERIOD_SCHEDULE, createEmptySubmission } from './data/curriculum';
import {
  getMySubmission,
  getPublicSettings,
  getSavedSession,
  saveMySubmission,
  saveSession,
} from './services/labApi';
import type { LabSettings, LabSubmission, LabTabId, UserProfile } from './types/lab';
import {
  calculateAutoScores,
  diagnoseModule,
  evaluateOverallResult,
  getModuleCompletion,
  type ModuleDiagnosis,
  type ModuleKey,
  type OverallEvaluation,
} from './utils/scoring';

const INITIAL_SETTINGS: LabSettings = {
  courseTitle: 'Bài 7: An toàn phần mềm, dữ liệu và an ninh mạng y tế',
  institution: 'Trường Đại học Y Dược Cần Thơ',
  allowedDomain: 'student.ctump.edu.vn',
  allowAnyEmail: false,
  periodMinutes: 45,
};

export function App() {
  const [settings, setSettings] = useState<LabSettings>(INITIAL_SETTINGS);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [submission, setSubmission] = useState<LabSubmission | null>(null);
  const [activeTab, setActiveTab] = useState<LabTabId>('overview');
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [skippedFirstPwdPrompt, setSkippedFirstPwdPrompt] = useState(false);
  const [submitModalResult, setSubmitModalResult] = useState<{
    evaluation: OverallEvaluation;
    autoSubmitted: boolean;
  } | null>(null);
  const [moduleCheckModal, setModuleCheckModal] = useState<{
    diagnosis: ModuleDiagnosis;
    nextTab: LabTabId;
    nextLabel: string;
  } | null>(null);
  const [timerActivatedByQuestion, setTimerActivatedByQuestion] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [bannerMsg, setBannerMsg] = useState('');

  // Auto-shrink header on scroll + compact mobile menu toggle
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const saveTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    getPublicSettings().then(setSettings);
    const saved = getSavedSession();
    if (saved?.token && saved?.user) {
      setToken(saved.token);
      setUser(saved.user);
    }
  }, []);

  useEffect(() => {
    if (!token || !user || user.role !== 'student') {
      setSubmission(null);
      return;
    }
    getMySubmission(token, user.email).then((sub) => {
      if (sub.group_info.members[0] && !sub.group_info.members[0].name) {
        const nextMembers = [...sub.group_info.members];
        nextMembers[0] = {
          ...nextMembers[0],
          name: user.fullName,
          studentId: user.studentId,
        };
        sub = { ...sub, group_info: { ...sub.group_info, members: nextMembers } };
      }
      setSubmission(sub);
    });
  }, [token, user?.email, user?.role]);

  const scheduleAutosave = (nextSub: LabSubmission) => {
    setSubmission(nextSub);
    if (!token) return;
    setSaveState('saving');
    if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = window.setTimeout(async () => {
      const res = await saveMySubmission(token, nextSub);
      setSaveState(res.ok ? 'saved' : 'error');
    }, 650);
  };

  const handleSubmitAll = async (isAutoSubmit = false) => {
    if (!token || !submission) return;
    const evaluation = evaluateOverallResult(submission);

    // If manually submitting while any TH1–TH5 period is < 50%, warn & require retry (do not mark finalized yet)
    if (!isAutoSubmit && evaluation.failedPeriods.length > 0) {
      setSubmitModalResult({ evaluation, autoSubmitted: false });
      setBannerMsg(
        `Chưa đạt yêu cầu: các tiết ${evaluation.failedPeriods.map((k) => k.toUpperCase()).join(', ')} đang dưới 50%. Vui lòng làm lại đến khi tất cả ≥ 50%.`
      );
      window.setTimeout(() => setBannerMsg(''), 7000);
      return;
    }

    const submitted: LabSubmission = {
      ...submission,
      status: submission.status === 'graded' ? 'graded' : 'submitted',
      submitted_at: submission.submitted_at || new Date().toISOString(),
    };
    setSubmission(submitted);
    setSaveState('saving');
    const res = await saveMySubmission(token, submitted);
    setSaveState(res.ok ? 'saved' : 'error');
    if (res.ok) {
      setSubmitModalResult({ evaluation, autoSubmitted: isAutoSubmit });
      setBannerMsg(
        `${isAutoSubmit ? 'Hết giờ — Hệ thống đã tự động nộp bài' : 'Đã nộp bài'} • Trung bình 5 tiết: ${evaluation.averagePercent}% (${evaluation.rank})`
      );
      window.setTimeout(() => setBannerMsg(''), 7000);
    }
  };

  const requestNextPeriod = (currentModule: ModuleKey, nextTab: LabTabId, nextLabel: string) => {
    const sub = submission || (user ? createEmptySubmission(user.email) : null);
    if (!sub) return;
    const diagnosis = diagnoseModule(sub, currentModule);
    setModuleCheckModal({ diagnosis, nextTab, nextLabel });
  };

  const handleLogout = () => {
    saveSession(null);
    setToken(null);
    setUser(null);
    setSubmission(null);
    setSkippedFirstPwdPrompt(false);
    setTimerActivatedByQuestion(false);
    setModuleCheckModal(null);
    setMobileMenuOpen(false);
    setActiveTab('overview');
  };

  const MODULE_ORDER: ModuleKey[] = ['th1', 'th2', 'th3', 'th4', 'th5'];

  const handleTabClick = (targetTab: LabTabId) => {
    setMobileMenuOpen(false);
    if (user?.role !== 'student') {
      selectTab(targetTab);
      return;
    }

    const sub = submission || createEmptySubmission(user.email);
    const targetIdx = MODULE_ORDER.indexOf(targetTab as ModuleKey);
    const currentIdx = MODULE_ORDER.indexOf(activeTab as ModuleKey);

    // Moving forward from a lab period (TH1-TH4) to any later period (TH2-TH5)
    if (targetIdx > 0 && currentIdx >= 0 && targetIdx > currentIdx) {
      const targetInfo = PERIOD_SCHEDULE.find((p) => p.id === targetTab);
      const nextLabel = targetInfo ? `${targetInfo.period} (${targetInfo.code})` : targetTab.toUpperCase();
      requestNextPeriod(MODULE_ORDER[currentIdx], targetTab, nextLabel);
      return;
    }

    // Jumping directly from Overview/Report to TH2-TH5: verify previous period is >= 50%
    if (targetIdx > 0 && currentIdx === -1) {
      const prevModule = MODULE_ORDER[targetIdx - 1];
      const prevDiag = diagnoseModule(sub, prevModule);
      if (!prevDiag.passed) {
        const targetInfo = PERIOD_SCHEDULE.find((p) => p.id === targetTab);
        const nextLabel = targetInfo ? `${targetInfo.period} (${targetInfo.code})` : targetTab.toUpperCase();
        setModuleCheckModal({ diagnosis: prevDiag, nextTab: targetTab, nextLabel });
        return;
      }
    }

    selectTab(targetTab);
  };

  const selectTab = (tabId: LabTabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!user || !token) {
    return (
      <LoginPage
        settings={settings}
        onLoginSuccess={(tok, usr) => {
          setToken(tok);
          setUser(usr);
          setSkippedFirstPwdPrompt(false);
        }}
      />
    );
  }

  const promptFirstPwdChange = user.mustChangePassword && !skippedFirstPwdPrompt;
  const activePeriodLabel =
    PERIOD_SCHEDULE.find((p) => p.id === activeTab)?.code ||
    (activeTab === 'report' ? 'Báo cáo PDF' : 'Tổng quan');
  const completion = submission ? getModuleCompletion(submission) : null;
  const autoScores = submission ? calculateAutoScores(submission) : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#eff6ff] via-[#f8fbff] to-white flex flex-col">
      {(promptFirstPwdChange || showChangePwd) && (
        <ChangePasswordModal
          token={token}
          user={user}
          forced={promptFirstPwdChange && !showChangePwd}
          onSuccess={(updated) => {
            setUser(updated);
            setShowChangePwd(false);
            setSkippedFirstPwdPrompt(true);
            setBannerMsg('Đã cập nhật mật khẩu mới an toàn!');
            window.setTimeout(() => setBannerMsg(''), 4500);
          }}
          onClose={() => setShowChangePwd(false)}
          onSkipFirstLogin={() => setSkippedFirstPwdPrompt(true)}
        />
      )}

      {submitModalResult && (
        <SubmissionResultModal
          evaluation={submitModalResult.evaluation}
          studentName={user.fullName}
          autoSubmitted={submitModalResult.autoSubmitted}
          onClose={() => setSubmitModalResult(null)}
          onGoToReport={() => {
            setSubmitModalResult(null);
            selectTab('report');
          }}
        />
      )}

      {moduleCheckModal && (
        <ModuleCheckModal
          diagnosis={moduleCheckModal.diagnosis}
          nextPeriodLabel={moduleCheckModal.nextLabel}
          onStay={() => setModuleCheckModal(null)}
          onProceed={() => {
            const next = moduleCheckModal.nextTab;
            setModuleCheckModal(null);
            selectTab(next);
          }}
        />
      )}

      {/* UNIFIED SINGLE-ROW AUTO-SHRINKING STICKY HEADER */}
      <header
        className={`no-print sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-blue-100 transition-all duration-200 ${
          isScrolled ? 'shadow-md py-1' : 'shadow-xs py-2'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-3 sm:px-4 flex items-center justify-between gap-2">
          {/* Left: Compact School Logo (+ Title for Instructor or wider view) */}
          <div className="flex items-center gap-2 shrink-0">
            <img
              src="/ctump-logo.png"
              alt="Logo Trường Đại học Y Dược Cần Thơ"
              title="Trường Đại học Y Dược Cần Thơ — Bài 7: An toàn Phần mềm, Dữ liệu & An ninh Mạng Y tế"
              className={`object-contain rounded-full bg-white p-0.5 border border-blue-200 transition-all duration-200 shrink-0 ${
                isScrolled ? 'w-7 h-7' : 'w-8 h-8 sm:w-9 sm:h-9'
              }`}
            />
            {user.role === 'instructor' || user.role === 'admin' ? (
              <div className="hidden sm:block leading-tight">
                <div className="text-[10px] font-extrabold uppercase text-blue-700">
                  Trường ĐH Y Dược Cần Thơ
                </div>
                <div className="text-xs font-extrabold text-slate-900">
                  {user.role === 'admin' ? 'Quản trị Hệ thống (Admin)' : 'Quản trị Thực hành Bài 7'}
                </div>
              </div>
            ) : (
              <div className={`hidden 2xl:block leading-tight transition-all ${isScrolled ? 'opacity-85' : ''}`}>
                <div className="text-[10px] font-extrabold uppercase text-blue-700">ĐHYD Cần Thơ</div>
                <div className="text-xs font-extrabold text-slate-900">Bài 7</div>
              </div>
            )}
          </div>

          {/* Center: Student Menu Tabs on the EXACT SAME ROW (Auto-shrinks on scroll & responsive) */}
          {user.role === 'student' && (
            <>
              {/* Desktop / Tablet inline unified menu */}
              <nav className="hidden lg:flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0">
                <button
                  type="button"
                  onClick={() => selectTab('overview')}
                  className={`inline-flex items-center gap-1 rounded-xl font-bold shrink-0 cursor-pointer transition-all ${
                    isScrolled ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
                  } ${
                    activeTab === 'overview'
                      ? 'btn-3d-blue'
                      : 'bg-blue-50/70 border border-blue-100 text-slate-700 hover:bg-blue-100/70 hover:text-blue-800'
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Tổng quan</span>
                </button>

                {PERIOD_SCHEDULE.map((p) => {
                  const pct = completion ? completion[p.id] : 0;
                  const active = activeTab === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleTabClick(p.id)}
                      title={`${p.period}: ${p.title}`}
                      className={`inline-flex items-center gap-1 rounded-xl font-bold shrink-0 cursor-pointer transition-all ${
                        isScrolled ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
                      } ${
                        active
                          ? 'btn-3d-blue'
                          : 'bg-blue-50/60 border border-blue-100 text-slate-700 hover:bg-blue-100/70 hover:text-blue-800'
                      }`}
                    >
                      <span>{p.code}</span>
                      <span
                        className={`text-[10px] font-mono px-1 py-0.2 rounded ${
                          active
                            ? 'bg-white/20 text-white'
                            : pct >= 80
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-white text-blue-700'
                        }`}
                      >
                        {pct}%
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => selectTab('report')}
                  className={`inline-flex items-center gap-1 rounded-xl font-bold shrink-0 cursor-pointer transition-all ${
                    isScrolled ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
                  } ${activeTab === 'report' ? 'btn-3d-blue' : 'btn-3d-white'}`}
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>PDF ({autoScores?.total ?? 0}/10)</span>
                </button>
              </nav>

              {/* Compact collapsible menu button for narrower screens (< lg) */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden btn-3d-white inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
                <span>{activePeriodLabel}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>
            </>
          )}

          {/* Right: Timer + Save indicator + User + Change Password + Logout on the SAME ROW */}
          <div className="flex items-center gap-1.5 shrink-0">
            {user.role === 'student' && (
              <>
                <PeriodTimer
                  defaultMinutes={settings.periodMinutes || 45}
                  activeTab={activeTab}
                  activeLabel={activePeriodLabel}
                  activatedByQuestion={timerActivatedByQuestion}
                  onTimeUp={() => handleSubmitAll(true)}
                  compact={isScrolled}
                />
                <span
                  className="hidden xl:inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg bg-blue-50/70 border border-blue-100 text-blue-700 font-semibold"
                  title="Trạng thái lưu tự động"
                >
                  <Save className="w-3 h-3" />
                  {saveState === 'saving' ? '...' : saveState === 'error' ? '!' : '✓'}
                </span>
              </>
            )}

            <div className="hidden xl:block text-right pl-1.5 border-l border-blue-100 max-w-[140px]">
              <div className="text-[11px] font-bold text-slate-900 truncate">{user.fullName}</div>
              <div className="text-[9.5px] font-mono text-slate-500 truncate">
                {user.role === 'admin'
                  ? 'ADMIN'
                  : user.role === 'instructor'
                  ? 'GIẢNG VIÊN'
                  : user.studentId}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowChangePwd(true)}
              className={`btn-3d-white rounded-xl cursor-pointer ${isScrolled ? 'p-1.5' : 'p-1.5 sm:p-2'}`}
              title="Đổi mật khẩu"
            >
              <KeyRound className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className={`btn-3d-rose inline-flex items-center gap-1 rounded-xl font-bold cursor-pointer ${
                isScrolled ? 'px-2.5 py-1.5 text-[11px]' : 'px-2.5 sm:px-3 py-1.5 text-xs'
              }`}
              title="Đăng xuất an toàn"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>

        {/* Collapsible dropdown menu for narrow screens (< lg) */}
        {user.role === 'student' && mobileMenuOpen && (
          <div className="lg:hidden border-t border-blue-100 bg-blue-50/95 px-3 py-2.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => selectTab('overview')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                activeTab === 'overview' ? 'btn-3d-blue' : 'bg-white border border-blue-100 text-slate-700'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              Tổng quan
            </button>
            {PERIOD_SCHEDULE.map((p) => {
              const pct = completion ? completion[p.id] : 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleTabClick(p.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    activeTab === p.id ? 'btn-3d-blue' : 'bg-white border border-blue-100 text-slate-700'
                  }`}
                >
                  <span>{p.period}: {p.code}</span>
                  <span className="text-[10px] font-mono opacity-80">{pct}%</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => selectTab('report')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                activeTab === 'report' ? 'btn-3d-blue' : 'btn-3d-white'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              Báo cáo PDF ({autoScores?.total ?? 0}/10)
            </button>
          </div>
        )}
      </header>

      {bannerMsg && (
        <div className="no-print max-w-7xl w-full mx-auto px-4 pt-3">
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs sm:text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
            <span>{bannerMsg}</span>
          </div>
        </div>
      )}

      {/* Main Content — First click/interaction inside any lab question activates the countdown timer */}
      <main
        className="flex-1 max-w-7xl w-full mx-auto px-4 py-5"
        onClickCapture={(e) => {
          if (
            !timerActivatedByQuestion &&
            user.role === 'student' &&
            (['th1', 'th2', 'th3', 'th4', 'th5'] as LabTabId[]).includes(activeTab)
          ) {
            const target = e.target as HTMLElement | null;
            if (target?.closest('input, select, textarea, button, label')) {
              setTimerActivatedByQuestion(true);
            }
          }
        }}
      >
        {user.role === 'instructor' || user.role === 'admin' ? (
          <InstructorDashboard
            token={token}
            currentUserEmail={user.email}
            onSettingsUpdated={setSettings}
          />
        ) : (
          (() => {
            const sub = submission || createEmptySubmission(user.email);
            if (activeTab === 'overview') {
              return (
                <OverviewPage
                  submission={sub}
                  onUpdateGroup={(group_info) => scheduleAutosave({ ...sub, group_info })}
                  onNavigate={handleTabClick}
                />
              );
            }
            if (activeTab === 'th1') {
              return (
                <LabTH1
                  user={user}
                  data={sub.th1_data}
                  onChange={(th1_data) => {
                    if (!timerActivatedByQuestion) setTimerActivatedByQuestion(true);
                    scheduleAutosave({ ...sub, th1_data });
                  }}
                  onNextTab={() => requestNextPeriod('th1', 'th2', 'Tiết 2 (TH2)')}
                />
              );
            }
            if (activeTab === 'th2') {
              return (
                <LabTH2
                  studentId={user.studentId}
                  data={sub.th2_data}
                  onChange={(th2_data) => {
                    if (!timerActivatedByQuestion) setTimerActivatedByQuestion(true);
                    scheduleAutosave({ ...sub, th2_data });
                  }}
                  onNextTab={() => requestNextPeriod('th2', 'th3', 'Tiết 3 (TH3)')}
                />
              );
            }
            if (activeTab === 'th3') {
              return (
                <LabTH3
                  data={sub.th3_data}
                  onChange={(th3_data) => {
                    if (!timerActivatedByQuestion) setTimerActivatedByQuestion(true);
                    scheduleAutosave({ ...sub, th3_data });
                  }}
                  onNextTab={() => requestNextPeriod('th3', 'th4', 'Tiết 4 (TH4)')}
                />
              );
            }
            if (activeTab === 'th4') {
              return (
                <LabTH4
                  data={sub.th4_data}
                  onChange={(th4_data) => {
                    if (!timerActivatedByQuestion) setTimerActivatedByQuestion(true);
                    scheduleAutosave({ ...sub, th4_data });
                  }}
                  onNextTab={() => requestNextPeriod('th4', 'th5', 'Tiết 5 (TH5)')}
                />
              );
            }
            if (activeTab === 'th5') {
              return (
                <LabTH5
                  data={sub.th5_data}
                  status={sub.status}
                  onChange={(th5_data) => {
                    if (!timerActivatedByQuestion) setTimerActivatedByQuestion(true);
                    scheduleAutosave({ ...sub, th5_data });
                  }}
                  onSubmitAll={() => handleSubmitAll(false)}
                  onOpenReport={() => selectTab('report')}
                />
              );
            }
            return (
              <ReportExportPage
                user={user}
                submission={sub}
                onSubmitAll={() => handleSubmitAll(false)}
              />
            );
          })()
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="no-print border-t border-blue-100 bg-white py-3 text-center text-xs text-slate-500">
        Trường Đại học Y Dược Cần Thơ — Bài 7: An toàn Phần mềm, Dữ liệu &amp; An ninh Mạng Y tế
      </footer>
    </div>
  );
}

export default App;
