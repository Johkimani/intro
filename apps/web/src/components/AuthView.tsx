import { ArrowRight, BookOpen, Headphones, Mic, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { UserProfile } from '@fluency/shared';
import { api, setAuthToken } from '../lib/api';

interface AuthViewProps {
  onAuthenticated: (user: UserProfile, isNewGuest?: boolean) => void;
  upgradeMode?: boolean;
  onCancelUpgrade?: () => void;
  onOpenOfflinePocket?: () => void;
}

export function AuthView({
  onAuthenticated,
  upgradeMode,
  onCancelUpgrade,
  onOpenOfflinePocket,
}: AuthViewProps) {
  const [tab, setTab] = useState<'login' | 'register'>(upgradeMode ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [inviteRequired, setInviteRequired] = useState(false);
  const [wakingServer, setWakingServer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const slowTimer = setTimeout(() => setWakingServer(true), 2500);
    api
      .authConfig()
      .then((res) => setInviteRequired(res.inviteRequired))
      .catch(() => {})
      .finally(() => {
        clearTimeout(slowTimer);
        setWakingServer(false);
      });
    return () => clearTimeout(slowTimer);
  }, []);

  async function handleGuest() {
    setError('');
    setLoading(true);
    try {
      const res = await api.guestAuth(inviteCode || undefined);
      setAuthToken(res.token);
      onAuthenticated(res.user, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start guest session');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        tab === 'register'
          ? await api.register({
              email,
              password,
              displayName,
              inviteCode: inviteCode || undefined,
            })
          : await api.login({ email, password });
      setAuthToken(res.token);
      onAuthenticated(res.user, tab === 'register' && !upgradeMode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col justify-center py-6 max-w-md mx-auto">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#161513] text-[#FAF8F5] text-xs font-medium tracking-wide mb-4">
          <Sparkles className="w-3.5 h-3.5 text-[#D95D39]" />
          <span>LEXIS FLUENCY STUDIO</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[#161513] leading-tight">
          {upgradeMode
            ? 'Save your progress & library'
            : 'Speak naturally. Discuss what you read.'}
        </h1>
        <p className="mt-2.5 text-sm text-[#5E5A54] leading-relaxed">
          Real-time Gemini Live voice coaching in English, French, Korean, and Japanese—guiding you
          from alphabets and sounds to fluent storytelling.
        </p>

        {wakingServer && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Warming up voice server (free cloud tier takes ~30s on first visit)...
          </div>
        )}

        {!upgradeMode && (
          <div className="grid grid-cols-2 gap-2.5 mt-5">
            <div className="rounded-xl border border-[#E6E0D6] bg-white/80 p-3">
              <Mic className="w-4 h-4 text-[#D95D39] mb-1.5" />
              <div className="text-xs font-semibold">Live Voice Coaching</div>
              <div className="text-[11px] text-[#6B665E] mt-0.5">
                Gentle, Balanced, or Strict pacing
              </div>
            </div>
            <div className="rounded-xl border border-[#E6E0D6] bg-white/80 p-3">
              <BookOpen className="w-4 h-4 text-[#2B5B4E] mb-1.5" />
              <div className="text-xs font-semibold">Bring Your Material</div>
              <div className="text-[11px] text-[#6B665E] mt-0.5">
                PDF, EPUB, TXT &amp; Prep Cards
              </div>
            </div>
          </div>
        )}
      </div>

      {!upgradeMode && inviteRequired && (
        <div className="mb-3">
          <label className="block text-xs font-medium text-[#5E5A54] mb-1">
            Beta Invite Code
          </label>
          <input
            type="text"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            placeholder="Enter invite code from your host"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E0D6] bg-white text-sm focus:outline-none focus:border-[#D95D39]"
          />
        </div>
      )}

      {!upgradeMode && (
        <button
          type="button"
          onClick={handleGuest}
          disabled={loading}
          className="w-full mb-5 flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#D95D39] hover:bg-[#C34E2B] text-white font-semibold text-sm shadow-sm transition cursor-pointer disabled:opacity-60"
        >
          <span>Continue as Guest (Instant Demo)</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}

      <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5 shadow-xs">
        <div className="flex gap-1 p-1 rounded-xl bg-[#F4F0EA] mb-4">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
              tab === 'login' ? 'bg-white text-[#161513] shadow-xs' : 'text-[#6B665E]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setTab('register')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
              tab === 'register' ? 'bg-white text-[#161513] shadow-xs' : 'text-[#6B665E]'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {tab === 'register' && (
            <div>
              <label className="block text-xs font-medium text-[#5E5A54] mb-1">Display Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Maya"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#D95D39]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#5E5A54] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#D95D39]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E5A54] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#D95D39]"
            />
          </div>

          {error && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#161513] hover:bg-[#2B2926] text-[#FAF8F5] text-sm font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : tab === 'register'
                ? upgradeMode
                  ? 'Save & Upgrade Account'
                  : 'Create Account'
                : 'Sign In'}
          </button>

          {upgradeMode && onCancelUpgrade && (
            <button
              type="button"
              onClick={onCancelUpgrade}
              className="w-full py-2 text-xs font-medium text-[#6B665E] hover:text-[#161513] cursor-pointer"
            >
              Back to studio
            </button>
          )}
        </form>
      </div>

      {!upgradeMode && onOpenOfflinePocket && (
        <button
          type="button"
          onClick={onOpenOfflinePocket}
          className="w-full mt-4 py-3 px-4 rounded-2xl border border-[#E6E0D6] bg-white hover:border-[#2B5B4E] text-xs font-semibold text-[#161513] flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Headphones className="w-4 h-4 text-[#2B5B4E]" />
          <span>Open Offline Pocket Tutor (No Internet Needed)</span>
        </button>
      )}
    </div>
  );
}
