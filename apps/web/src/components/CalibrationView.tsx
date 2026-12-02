import {
  getLanguagePack,
  listLanguagePacks,
  type CefrLevel,
  type ConfidenceMode,
  type LanguageCode,
  type UserProfile,
} from '@fluency/shared';
import { Check, Globe, ShieldCheck, Sparkles, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api';

interface CalibrationViewProps {
  user: UserProfile;
  isOnboarding?: boolean;
  onSaved: (user: UserProfile) => void;
}

export function CalibrationView({ user, isOnboarding, onSaved }: CalibrationViewProps) {
  const [targetLanguage, setTargetLanguage] = useState<LanguageCode>(user.targetLanguage);
  const [cefrLevel, setCefrLevel] = useState<CefrLevel>(user.cefrLevel);
  const [confidenceMode, setConfidenceMode] = useState<ConfidenceMode>(user.confidenceMode);
  const [preferredVoice, setPreferredVoice] = useState(user.preferredVoice || 'Kore');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const languages = listLanguagePacks();
  const activePack = getLanguagePack(targetLanguage);
  const cefrList = Object.values(activePack.cefrProfiles);
  const confidenceList = Object.values(activePack.confidenceRules);

  function handleSelectLanguage(code: LanguageCode, enabled: boolean) {
    if (!enabled) return;
    setTargetLanguage(code);
    const nextPack = getLanguagePack(code);
    setPreferredVoice(nextPack.defaultVoiceName);
  }

  async function handleSave() {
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
      <div>
        <div className="text-xs font-mono uppercase tracking-wider text-[#D95D39] font-medium">
          {isOnboarding ? 'Step 1 · Self-Calibration' : 'Coach Calibration'}
        </div>
        <h2 className="text-2xl font-semibold mt-1">
          {isOnboarding ? 'Tune your speaking coach' : 'Your fluency profile'}
        </h2>
        <p className="text-sm text-[#5E5A54] mt-1">
          Choose English, French, Korean, or Japanese. Your coach adapts speaking speed,
          pronunciation help, and error correction style in real time.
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

      {/* Voice */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
          <Volume2 className="w-3.5 h-3.5" />
          <span>4. Coach Voice</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {activePack.availableVoices.map((voice) => {
            const active = preferredVoice === voice.id;
            return (
              <button
                key={voice.id}
                type="button"
                onClick={() => setPreferredVoice(voice.id)}
                className={`text-left rounded-xl border p-3 transition cursor-pointer ${
                  active
                    ? 'border-[#161513] bg-[#161513] text-[#FAF8F5]'
                    : 'border-[#E6E0D6] bg-white text-[#161513]'
                }`}
              >
                <div className="text-sm font-semibold">{voice.label}</div>
                <div
                  className={`text-[11px] mt-0.5 ${active ? 'text-[#C9C1B4]' : 'text-[#6B665E]'}`}
                >
                  {voice.tone}
                </div>
              </button>
            );
          })}
        </div>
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
            Calibration saved ({activePack.nativeName} · {cefrLevel}).
          </p>
        )}
      </div>
    </div>
  );
}
