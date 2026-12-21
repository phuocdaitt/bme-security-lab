import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  FileCheck2,
  HardDrive,
  Home,
  KeyRound,
  LogOut,
  Save,
} from 'lucide-react';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { InstructorDashboard } from './components/InstructorDashboard';
import { LoginPage } from './components/LoginPage';
import { OverviewPage } from './components/OverviewPage';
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
  IS_CLOUD_MODE,
  getMySubmission,
  getPublicSettings,
  getSavedSession,
  saveMySubmission,
  saveSession,
} from './services/labApi';
import type { LabSettings, LabSubmission, LabTabId, UserProfile } from './types/lab';
import {
  calculateAutoScores,
  evaluateOverallResult,
  getModuleCompletion,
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
  const [submitModalResult, setSubmitModalResult] = useState<OverallEvaluation | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [bannerMsg, setBannerMsg] = useState('');

  const saveTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    getPublicSettings().then(setSettings);
    const saved = getSavedSession();
    if (saved?.token && saved?.user) {
      setToken(saved.token);
      setUser(saved.user);
    }
  }, []);

  // Load student submission upon login
  useEffect(() => {
    if (!token || !user || user.role !== 'student') {
      setSubmission(null);
      return;
    }
    getMySubmission(token, user.email).then((sub) => {
      // Pre-fill first group member with logged-in student if empty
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

  const handleSubmitAll = async () => {
    if (!token || !submission) return;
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
      const evaluation = evaluateOverallResult(submitted);
      setSubmitModalResult(evaluation);
      setBannerMsg(
        `Đã nộp bài! Tỷ lệ trung bình 5 tiết: ${evaluation.averagePercent}% — Xếp loại: ${evaluation.rank}.`
      );
      window.setTimeout(() => setBannerMsg(''), 7000);
    }
  };

  const handleLogout = () => {
    saveSession(null);
    setToken(null);
    setUser(null);
    setSubmission(null);
    setActiveTab('overview');
  };

  if (!user || !token) {
    return (
      <LoginPage
        settings={settings}
        onLoginSuccess={(tok, usr) => {
          setToken(tok);
          setUser(usr);
        }}
      />
    );
  }

  // Force password change on first login
  const mustChangeNow = user.mustChangePassword;

  const activePeriodLabel =
    PERIOD_SCHEDULE.find((p) => p.id === activeTab)?.period || 'Buổi thực hành';
  const completion = submission ? getModuleCompletion(submission) : null;
  const autoScores = submission ? calculateAutoScores(submission) : null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Forced or Voluntary Password Change Modal */}
      {(mustChangeNow || showChangePwd) && (
        <ChangePasswordModal
          token={token}
          user={user}
          forced={mustChangeNow}
          onSuccess={(updated) => {
            setUser(updated);
            setShowChangePwd(false);
            setBannerMsg('Đã cập nhật mật khẩu mới an toàn thành công!');
            window.setTimeout(() => setBannerMsg(''), 4500);
          }}
          onClose={() => setShowChangePwd(false)}
        />
      )}

      {/* Overall 5-Period Result Modal on Submit */}
      {submitModalResult && (
        <SubmissionResultModal
          evaluation={submitModalResult}
          studentName={user.fullName}
          onClose={() => setSubmitModalResult(null)}
          onGoToReport={() => {
            setSubmitModalResult(null);
            setActiveTab('report');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* Sticky Top Header */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/ctump-logo.png"
              alt="Logo Trường Đại học Y Dược Cần Thơ"
              className="w-10 h-10 object-contain rounded-full bg-white p-0.5 border border-slate-200 shadow-xs shrink-0"
            />
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wide text-teal-800 leading-tight">
                Trường Đại học Y Dược Cần Thơ
              </div>
              <div className="font-extrabold text-sm text-slate-900 leading-tight flex flex-wrap items-center gap-2">
                <span>Bài 7: An toàn Phần mềm, Dữ liệu &amp; An ninh Mạng Y tế</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-normal">
                  {IS_CLOUD_MODE ? (
                    <>
                      <Cloud className="w-3 h-3 text-emerald-600" />
                      <span className="text-emerald-700 font-medium">Cloud</span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="w-3 h-3 text-sky-600" />
                      <span className="text-sky-700 font-medium">Cục bộ</span>
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {user.role === 'student' && (
              <>
                <PeriodTimer
                  defaultMinutes={settings.periodMinutes || 45}
                  activeTab={activeTab}
                  activeLabel={activePeriodLabel}
                />
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600">
                  <Save className="w-3.5 h-3.5 text-teal-600" />
                  {saveState === 'saving'
                    ? 'Đang lưu...'
                    : saveState === 'error'
                    ? 'Lỗi lưu'
                    : 'Đã tự động lưu'}
                </div>
              </>
            )}

            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="text-right hidden md:block">
                <div className="text-xs font-bold text-slate-900">{user.fullName}</div>
                <div className="text-[10px] font-mono text-slate-500">
                  {user.role === 'instructor' ? 'GIẢNG VIÊN' : user.studentId} • {user.email}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowChangePwd(true)}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                title="Đổi mật khẩu"
              >
                <KeyRound className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                title="Đăng xuất an toàn khỏi máy thực hành"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>

        {/* 5-Period Student Navigation Bar */}
        {user.role === 'student' && (
          <div className="border-t border-slate-100 bg-slate-50/80">
            <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition cursor-pointer ${
                  activeTab === 'overview'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                Tổng quan &amp; Nhóm
              </button>

              {PERIOD_SCHEDULE.map((p) => {
                const pct = completion ? completion[p.id] : 0;
                const active = activeTab === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActiveTab(p.id)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition cursor-pointer ${
                      active
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white border border-transparent hover:border-slate-200'
                    }`}
                  >
                    <span>
                      {p.period}: {p.code}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                        active
                          ? 'bg-white/20 text-white'
                          : pct >= 80
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {pct}%
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setActiveTab('report')}
                className={`ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                  activeTab === 'report'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-800 hover:border-teal-400'
                }`}
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                Báo cáo PDF ({autoScores?.total ?? 0}/10)
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Success Toast Banner */}
      {bannerMsg && (
        <div className="no-print max-w-7xl w-full mx-auto px-4 pt-4">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{bannerMsg}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {user.role === 'instructor' ? (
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
                  onNavigate={setActiveTab}
                />
              );
            }
            if (activeTab === 'th1') {
              return (
                <LabTH1
                  user={user}
                  data={sub.th1_data}
                  onChange={(th1_data) => scheduleAutosave({ ...sub, th1_data })}
                  onNextTab={() => {
                    setActiveTab('th2');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              );
            }
            if (activeTab === 'th2') {
              return (
                <LabTH2
                  studentId={user.studentId}
                  data={sub.th2_data}
                  onChange={(th2_data) => scheduleAutosave({ ...sub, th2_data })}
                  onNextTab={() => {
                    setActiveTab('th3');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              );
            }
            if (activeTab === 'th3') {
              return (
                <LabTH3
                  data={sub.th3_data}
                  onChange={(th3_data) => scheduleAutosave({ ...sub, th3_data })}
                  onNextTab={() => {
                    setActiveTab('th4');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              );
            }
            if (activeTab === 'th4') {
              return (
                <LabTH4
                  data={sub.th4_data}
                  onChange={(th4_data) => scheduleAutosave({ ...sub, th4_data })}
                  onNextTab={() => {
                    setActiveTab('th5');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              );
            }
            if (activeTab === 'th5') {
              return (
                <LabTH5
                  data={sub.th5_data}
                  status={sub.status}
                  onChange={(th5_data) => scheduleAutosave({ ...sub, th5_data })}
                  onSubmitAll={handleSubmitAll}
                  onOpenReport={() => {
                    setActiveTab('report');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              );
            }
            return (
              <ReportExportPage
                user={user}
                submission={sub}
                onSubmitAll={handleSubmitAll}
              />
            );
          })()
        )}
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Trường Đại học Y Dược Cần Thơ • Giáo trình Thực hành Bài 7: An toàn Phần mềm, Dữ liệu &amp; An ninh Mạng Y tế • 2026
      </footer>
    </div>
  );
}

export default App;
