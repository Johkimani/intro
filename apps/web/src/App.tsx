import type { LanguageCode, ScorecardData, UserProfile } from '@fluency/shared';
import {
  BarChart3,
  BookOpen,
  Headphones,
  LogOut,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AuthView } from './components/AuthView';
import { CalibrationView } from './components/CalibrationView';
import { HistoryView } from './components/HistoryView';
import { InstallPromptBanner } from './components/InstallPromptBanner';
import { LiveCoachStudio } from './components/LiveCoachStudio';
import { OfflinePocketView } from './components/OfflinePocketView';
import { PracticeHub } from './components/PracticeHub';
import { ScorecardView } from './components/ScorecardView';
import {
  ApiError,
  api,
  getAuthToken,
  getCachedUser,
  setAuthToken,
  setCachedUser,
  type SessionRecord,
} from './lib/api';

type NavTab = 'practice' | 'pocket' | 'progress' | 'calibration';

export function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [booting, setBooting] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [upgradePrompt, setUpgradePrompt] = useState(false);
  const [guestOfflinePocket, setGuestOfflinePocket] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [navTab, setNavTab] = useState<NavTab>('practice');
  const [activeSession, setActiveSession] = useState<SessionRecord | null>(null);
  const [scorecardResult, setScorecardResult] = useState<{
    title: string;
    scorecard: ScorecardData;
    scenarioId?: string | null;
    language?: LanguageCode;
  } | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const token = getAuthToken();
    const cached = getCachedUser();

    if (!token) {
      if (!navigator.onLine) {
        setGuestOfflinePocket(true);
      }
      setBooting(false);
      return;
    }

    // Boot immediately from cached profile when available so offline / Render sleep opens in 0ms
    if (cached) {
      setUser(cached);
      if (!navigator.onLine) {
        setNavTab('pocket');
      }
      setBooting(false);
    }

    if (!navigator.onLine) {
      if (!cached) {
        setGuestOfflinePocket(true);
        setBooting(false);
      }
      return;
    }

    api
      .me()
      .then((res) => {
        setUser(res.user);
        setCachedUser(res.user);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          setAuthToken(null);
          setUser(null);
        } else if (!cached) {
          setGuestOfflinePocket(true);
        }
      })
      .finally(() => setBooting(false));
  }, []);

  function updateUserState(nextUser: UserProfile) {
    setUser(nextUser);
    setCachedUser(nextUser);
  }

  function handleLogout() {
    setAuthToken(null);
    setUser(null);
    setActiveSession(null);
    setScorecardResult(null);
    setNeedsOnboarding(false);
    setUpgradePrompt(false);
  }

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xs font-mono text-[#6B665E]">
        Loading Lexis Studio...
      </div>
    );
  }

  if (!user && guestOfflinePocket) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-4">
        <OfflinePocketView isOnline={isOnline} onBack={() => setGuestOfflinePocket(false)} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-5 pt-4">
        <InstallPromptBanner />
        <AuthView
          onAuthenticated={(authedUser, isNew) => {
            updateUserState(authedUser);
            if (isNew) setNeedsOnboarding(true);
          }}
          onOpenOfflinePocket={() => setGuestOfflinePocket(true)}
        />
      </div>
    );
  }

  if (upgradePrompt) {
    return (
      <AuthView
        upgradeMode
        onAuthenticated={(upgradedUser) => {
          updateUserState(upgradedUser);
          setUpgradePrompt(false);
        }}
        onCancelUpgrade={() => setUpgradePrompt(false)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col max-w-xl mx-auto px-4">
      {/* Compact Header */}
      <header className="py-3.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (!activeSession) {
              setScorecardResult(null);
              setNeedsOnboarding(false);
              setNavTab('calibration');
            }
          }}
          title="Switch language, level, or voice"
          className="flex items-center gap-2 text-left cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-xl bg-[#161513] flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#D95D39]" />
          </div>
          <div>
            <div className="text-sm font-semibold leading-none group-hover:text-[#D95D39] transition">
              Lexis
            </div>
            <div className="text-[10px] font-mono text-[#6B665E] mt-0.5">
              {user.targetLanguage} · {user.cefrLevel} · {user.preferredVoice}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2">
          {user.isGuest ? (
            <button
              type="button"
              onClick={() => setUpgradePrompt(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#D95D39]/12 text-[#D95D39] text-[11px] font-semibold cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Save Account</span>
            </button>
          ) : (
            <span className="text-xs font-medium text-[#5E5A54] hidden sm:inline">
              {user.displayName}
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E6E0D6] text-[11px] font-medium text-[#6B665E] hover:text-[#161513] hover:bg-[#EDE7DD] transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pt-2 pb-20">
        {!isOnline && (
          <div className="mb-3 rounded-2xl border border-[#2B5B4E]/30 bg-[#2B5B4E]/8 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-[#2B5B4E]">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>You’re offline — Offline Pocket Tutor works without internet.</span>
            </div>
            {navTab !== 'pocket' && (
              <button
                type="button"
                onClick={() => {
                  setActiveSession(null);
                  setScorecardResult(null);
                  setNavTab('pocket');
                }}
                className="shrink-0 font-semibold underline cursor-pointer"
              >
                Open Pocket
              </button>
            )}
          </div>
        )}

        {!activeSession && <InstallPromptBanner />}

        {needsOnboarding ? (
          <CalibrationView
            user={user}
            isOnboarding
            onBack={() => {
              setNeedsOnboarding(false);
              setNavTab('practice');
            }}
            onSaved={(updated) => {
              updateUserState(updated);
              setNeedsOnboarding(false);
              setNavTab('practice');
            }}
          />
        ) : activeSession ? (
          <LiveCoachStudio
            session={activeSession}
            onCompleted={(scorecard) => {
              setScorecardResult({
                title: activeSession.title,
                scorecard,
                scenarioId: activeSession.scenario_id,
                language: activeSession.language,
              });
              setActiveSession(null);
            }}
            onExit={() => setActiveSession(null)}
            onOpenCalibration={() => {
              setActiveSession(null);
              setNavTab('calibration');
            }}
          />
        ) : scorecardResult ? (
          <ScorecardView
            title={scorecardResult.title}
            scorecard={scorecardResult.scorecard}
            scenarioId={scorecardResult.scenarioId}
            language={scorecardResult.language}
            onBack={() => setScorecardResult(null)}
          />
        ) : navTab === 'practice' ? (
          <PracticeHub
            user={user}
            onStartSession={(session) => {
              setScorecardResult(null);
              setActiveSession(session);
            }}
            onUserUpdated={(updated) => updateUserState(updated)}
          />
        ) : navTab === 'pocket' ? (
          <OfflinePocketView
            initialLanguage={user.targetLanguage}
            isOnline={isOnline}
            onBack={() => setNavTab('practice')}
          />
        ) : navTab === 'progress' ? (
          <HistoryView
            onOpenScorecard={(title, scorecard) => setScorecardResult({ title, scorecard })}
            onBack={() => setNavTab('practice')}
          />
        ) : (
          <CalibrationView
            user={user}
            onBack={() => setNavTab('practice')}
            onSaved={(updated) => updateUserState(updated)}
          />
        )}
      </main>

      {/* Mobile-First Bottom Dock */}
      {!needsOnboarding && !activeSession && !scorecardResult && (
        <nav className="fixed bottom-0 left-0 right-0 z-20 bg-[#FAF8F5]/95 backdrop-blur-md border-t border-[#E6E0D6]">
          <div className="max-w-xl mx-auto grid grid-cols-4 py-2 px-2">
            <button
              type="button"
              onClick={() => setNavTab('practice')}
              className={`flex flex-col items-center gap-1 py-1 text-[11px] font-semibold cursor-pointer ${
                navTab === 'practice' ? 'text-[#D95D39]' : 'text-[#6B665E]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Practice</span>
            </button>
            <button
              type="button"
              onClick={() => setNavTab('pocket')}
              className={`flex flex-col items-center gap-1 py-1 text-[11px] font-semibold cursor-pointer ${
                navTab === 'pocket' ? 'text-[#D95D39]' : 'text-[#6B665E]'
              }`}
            >
              <Headphones className="w-4 h-4" />
              <span>Offline</span>
            </button>
            <button
              type="button"
              onClick={() => setNavTab('progress')}
              className={`flex flex-col items-center gap-1 py-1 text-[11px] font-semibold cursor-pointer ${
                navTab === 'progress' ? 'text-[#D95D39]' : 'text-[#6B665E]'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Progress</span>
            </button>
            <button
              type="button"
              onClick={() => setNavTab('calibration')}
              className={`flex flex-col items-center gap-1 py-1 text-[11px] font-semibold cursor-pointer ${
                navTab === 'calibration' ? 'text-[#D95D39]' : 'text-[#6B665E]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Calibrate</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
export default App;
