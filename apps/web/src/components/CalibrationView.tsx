import {
  getLanguagePack,
  listLanguagePacks,
  type CefrLevel,
  type ConfidenceMode,
  type LanguageCode,
  type UserProfile,
} from '@fluency/shared';
import {
  ArrowLeft,
  Check,
  Globe,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';

interface CalibrationViewProps {
  user: UserProfile;
  isOnboarding?: boolean;
  onSaved: (user: UserProfile) => void;
  onBack?: () => void;
}

export function CalibrationView({ user, isOnboarding, onSaved, onBack }: CalibrationViewProps) {
  const [targetLanguage, setTargetLanguage] = useState<LanguageCode>(user.targetLanguage);
  const [cefrLevel, setCefrLevel] = useState<CefrLevel>(user.cefrLevel);
  const [confidenceMode, setConfidenceMode] = useState<ConfidenceMode>(user.confidenceMode);
  const [preferredVoice, setPreferredVoice] = useState(user.preferredVoice || 'Kore');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [previewSampleText, setPreviewSampleText] = useState<string>('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const languages = listLanguagePacks();
  const activePack = getLanguagePack(targetLanguage);
  const cefrList = Object.values(activePack.cefrProfiles);
  const confidenceList = Object.values(activePack.confidenceRules);

  function stopPreviewAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingVoiceId(null);
  }

  useEffect(() => {
    return () => {
      stopPreviewAudio();
    };
  }, []);

  function handleSelectLanguage(code: LanguageCode, enabled: boolean) {
    if (!enabled) return;
    stopPreviewAudio();
    setTargetLanguage(code);
    const nextPack = getLanguagePack(code);
    setPreferredVoice(nextPack.defaultVoiceName);
  }

  async function handlePreviewVoice(e: React.MouseEvent, voiceId: string) {
    e.stopPropagation();

    if (playingVoiceId === voiceId) {
      stopPreviewAudio();
      return;
    }

    stopPreviewAudio();
    setPreferredVoice(voiceId);
    setPreviewLoadingId(voiceId);
    setPreviewSampleText('');

    try {
      const res = await api.previewVoice(targetLanguage, voiceId);
      setPreviewSampleText(res.sampleText);

      if (res.audioBase64) {
        const audio = new Audio(`data:${res.mimeType};base64,${res.audioBase64}`);
        audioRef.current = audio;
        setPlayingVoiceId(voiceId);
        audio.onended = () => {
          setPlayingVoiceId(null);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setPlayingVoiceId(null);
          audioRef.current = null;
        };
        await audio.play();
      } else if ('speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(res.sampleText);
        utter.lang = targetLanguage;
        setPlayingVoiceId(voiceId);
        utter.onend = () => setPlayingVoiceId(null);
        utter.onerror = () => setPlayingVoiceId(null);
        window.speechSynthesis.speak(utter);
      }
    } catch {
      setPlayingVoiceId(null);
    } finally {
      setPreviewLoadingId(null);
    }
  }

  async function handleSave() {
    stopPreviewAudio();
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = await api.updateProfile({
        targetLanguage,
        cefrLevel,
        confidenceMode,
        preferredVoice,
      });
      setSavedNotice(true);
      onSaved(res.user);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      {onBack && (
        <button
          type="button"
          onClick={() => {
            stopPreviewAudio();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E5A54] hover:text-[#161513] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Practice</span>
        </button>
      )}

      <div>
        <div className="text-xs font-mono uppercase tracking-wider text-[#D95D39] font-medium">
          {isOnboarding ? 'Step 1 · Self-Calibration' : 'Coach Calibration'}
        </div>
        <h2 className="text-2xl font-semibold mt-1">
          {isOnboarding ? 'Tune your speaking coach' : 'Your fluency profile'}
        </h2>
        <p className="text-sm text-[#5E5A54] mt-1">
          Choose English, French, Korean, or Japanese. Preview voices below and pick the style you
          prefer.
        </p>
      </div>

      {/* Modular Language Registry */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
          <Globe className="w-3.5 h-3.5" />
          <span>1. Target Language</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {languages.map((lang) => {
            const selected = targetLanguage === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                disabled={!lang.enabled}
                onClick={() => handleSelectLanguage(lang.code, lang.enabled)}
                className={`text-left rounded-2xl border p-3.5 transition ${
                  !lang.enabled
                    ? 'border-[#E6E0D6] bg-[#F4F0EA]/60 opacity-65 cursor-not-allowed'
                    : selected
                      ? 'border-[#D95D39] bg-[#D95D39]/6 shadow-xs cursor-pointer'
                      : 'border-[#E6E0D6] bg-white hover:border-[#C9C1B4] cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{lang.nativeName}</span>
                  {lang.enabled ? (
                    <span
                      className={`w-4.5 h-4.5 rounded-full flex items-center justify-center border ${
                        selected
                          ? 'bg-[#D95D39] border-[#D95D39] text-white'
                          : 'border-[#C9C1B4]'
                      }`}
                    >
                      {selected && <Check className="w-2.5 h-2.5" />}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6E0D6] text-[#6B665E]">
                      SOON
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#6B665E] mt-1">
                  {lang.name} · <span className="font-mono">{lang.code}</span>
                </div>
              </button>
            );
          })}
        </div>
        {targetLanguage === 'ja-JP' && (
          <div className="rounded-2xl bg-[#D95D39]/8 border border-[#D95D39]/25 p-3.5 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-[#D95D39] shrink-0 mt-0.5" />
            <div className="text-xs text-[#161513] leading-relaxed">
              <span className="font-semibold text-[#D95D39]">Anime-Inspired Tutoring Active:</span>{' '}
              Learn with energetic anime-club senpai coaching, expressive phrases, and clear notes
              on casual anime speech vs. polite everyday Japanese.
            </div>
          </div>
        )}
      </section>

      {/* CEFR Level */}
      <section className="space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
          2. Proficiency Level
        </div>
        <div className="space-y-2">
          {cefrList.map((item) => {
            const active = cefrLevel === item.level;
            return (
              <button
                key={item.level}
                type="button"
                onClick={() => setCefrLevel(item.level)}
                className={`w-full text-left rounded-2xl border p-4 transition cursor-pointer ${
                  active
                    ? 'border-[#D95D39] bg-[#D95D39]/5 shadow-xs'
                    : 'border-[#E6E0D6] bg-white hover:border-[#C9C1B4]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{item.label}</span>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                      active
                        ? 'bg-[#D95D39] border-[#D95D39] text-white'
                        : 'border-[#C9C1B4]'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                  </span>
                </div>
                <p className="text-xs text-[#5E5A54] mt-1">{item.summary}</p>
              </button>
            );
          })}
        </div>

        {cefrLevel === 'A1-A2' && (
          <div className="rounded-2xl bg-[#2B5B4E]/8 border border-[#2B5B4E]/20 p-3.5 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-[#2B5B4E] shrink-0 mt-0.5" />
            <div className="text-xs text-[#2B5B4E] leading-relaxed">
              <span className="font-semibold">Guided Beginner Bridge enabled:</span> Your{' '}
              {activePack.nativeName} coach will model sounds slowly, include brief English
              pronunciation hints, and walk you from single words to full sentences and short
              stories.
            </div>
          </div>
        )}
      </section>

      {/* Confidence & Correction Mode */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>3. Speaking Confidence &amp; Correction Style</span>
        </div>
        <div className="space-y-2">
          {confidenceList.map((rule) => {
            const active = confidenceMode === rule.mode;
            return (
              <button
                key={rule.mode}
                type="button"
                onClick={() => setConfidenceMode(rule.mode)}
                className={`w-full text-left rounded-2xl border p-4 transition cursor-pointer ${
                  active
                    ? 'border-[#2B5B4E] bg-[#2B5B4E]/5 shadow-xs'
                    : 'border-[#E6E0D6] bg-white hover:border-[#C9C1B4]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm">{rule.label}</div>
                    <div className="text-[11px] font-mono text-[#6B665E] mt-0.5">
                      {rule.subtitle}
                    </div>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 ${
                      active
                        ? 'bg-[#2B5B4E] border-[#2B5B4E] text-white'
                        : 'border-[#C9C1B4]'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                  </span>
                </div>
                <p className="text-xs text-[#5E5A54] mt-2 leading-relaxed">{rule.promptRule}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Voice Selector with Live Audio Preview */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
            <Volume2 className="w-3.5 h-3.5" />
            <span>4. Coach Voice (Tap Play to Hear)</span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {activePack.availableVoices.map((voice) => {
            const active = preferredVoice === voice.id;
            const loadingPreview = previewLoadingId === voice.id;
            const playingPreview = playingVoiceId === voice.id;

            return (
              <div
                key={voice.id}
                role="button"
                tabIndex={0}
                onClick={() => setPreferredVoice(voice.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPreferredVoice(voice.id);
                  }
                }}
                className={`rounded-xl border p-3 flex items-center justify-between gap-2 transition cursor-pointer ${
                  active
                    ? 'border-[#161513] bg-[#161513] text-[#FAF8F5]'
                    : 'border-[#E6E0D6] bg-white text-[#161513] hover:border-[#C9C1B4]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold flex items-center gap-1.5">
                    <span>{voice.label}</span>
                    {active && <Check className="w-3.5 h-3.5 text-[#D95D39]" />}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 truncate ${
                      active ? 'text-[#C9C1B4]' : 'text-[#6B665E]'
                    }`}
                  >
                    {voice.tone}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => void handlePreviewVoice(e, voice.id)}
                  disabled={loadingPreview}
                  aria-label={`Preview ${voice.label} voice`}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                    playingPreview
                      ? 'bg-[#D95D39] text-white'
                      : active
                        ? 'bg-white/15 text-white hover:bg-white/25'
                        : 'bg-[#F4F0EA] text-[#161513] hover:bg-[#E6E0D6]'
                  }`}
                >
                  {loadingPreview ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : playingPreview ? (
                    <Square className="w-3 h-3 fill-current" />
                  ) : (
                    <Play className="w-3 h-3 fill-current" />
                  )}
                  <span>{loadingPreview ? '...' : playingPreview ? 'Stop' : 'Hear'}</span>
                </button>
              </div>
            );
          })}
        </div>
        {previewSampleText && (
          <div className="rounded-xl bg-[#F4F0EA] px-3 py-2 text-[11px] text-[#5E5A54]">
            <span className="font-semibold text-[#161513]">Sample: </span>
            “{previewSampleText}”
          </div>
        )}
      </section>

      <div className="pt-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3.5 rounded-2xl bg-[#D95D39] hover:bg-[#C34E2B] text-white font-semibold text-sm shadow-sm transition cursor-pointer disabled:opacity-60"
        >
          {saving
            ? 'Saving calibration...'
            : isOnboarding
              ? 'Save & Start Practicing'
              : 'Save Calibration'}
        </button>
        {savedNotice && !isOnboarding && (
          <p className="text-center text-xs text-[#2B5B4E] font-medium mt-2">
            Calibration saved ({activePack.nativeName} · {cefrLevel} · {preferredVoice}).
          </p>
        )}
      </div>
    </div>
  );
}
