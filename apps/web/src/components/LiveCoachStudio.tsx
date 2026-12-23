import type { ScorecardData } from '@fluency/shared';
import {
  ArrowLeft,
  BookOpenText,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api, type SessionRecord } from '../lib/api';
import { useVoiceCoach } from '../lib/useVoiceCoach';

interface LiveCoachStudioProps {
  session: SessionRecord;
  onCompleted: (scorecard: ScorecardData) => void;
  onExit: () => void;
  onOpenCalibration?: () => void;
}

export function LiveCoachStudio({
  session,
  onCompleted,
  onExit,
  onOpenCalibration,
}: LiveCoachStudioProps) {
  const targetVocab = Array.isArray(session.target_vocab) ? session.target_vocab : [];
  const coach = useVoiceCoach(session.id, targetVocab);

  const [textInput, setTextInput] = useState('');
  const [showContextDrawer, setShowContextDrawer] = useState(
    session.sub_mode === 'read_shadow'
  );
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState('');
  const [selectedSentenceIndex, setSelectedSentenceIndex] = useState(0);
  const [accuracyFeedback, setAccuracyFeedback] = useState('');
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const passageSentences = session.active_context
    .split(/(?<=[.!?。！？])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [coach.turns]);

  function speakText(text: string, rate = 0.78) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = session.language;
    utterance.rate = rate;
    window.speechSynthesis.speak(utterance);
  }

  function tokenizeForAccuracy(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function compareAccuracy(expected: string, heard: string): number {
    const expectedTokens = tokenizeForAccuracy(expected);
    const heardTokens = tokenizeForAccuracy(heard);
    if (expectedTokens.length === 0) return 0;

    const heardSet = new Set(heardTokens);
    const matches = expectedTokens.filter((token) => heardSet.has(token)).length;
    const sequenceMatches = expectedTokens.filter((token, index) => heardTokens[index] === token).length;
    return Math.max(0, Math.min(100, Math.round(((matches * 0.55) + (sequenceMatches * 0.45)) / expectedTokens.length * 100)));
  }

  function scoreLatestShadowAttempt() {
    const latestUserTurn = [...coach.turns].reverse().find((turn) => turn.role === 'user');
    if (!latestUserTurn || passageSentences.length === 0) {
      setAccuracyFeedback('Speak or type the selected sentence once, then tap “Score this attempt.”');
      return;
    }

    const expected = passageSentences[selectedSentenceIndex] ?? passageSentences[0];
    const score = compareAccuracy(expected, latestUserTurn.text);
    setAccuracyFeedback(
      score >= 85
        ? `Excellent — ${score}% word match. Repeat once at natural speed.`
        : score >= 65
          ? `Good foundation — ${score}% word match. Replay the difficult words, then repeat the sentence.`
          : `Keep going — ${score}% word match. Listen slowly, practice one word at a time, then repeat.`
    );
  }

  function handleSendText(e: React.FormEvent) {
    e.preventDefault();
    if (!textInput.trim()) return;
    coach.sendTextTurn(textInput);
    setTextInput('');
  }

  async function handleFinish() {
    setFinishing(true);
    setFinishError('');
    try {
      await coach.endSessionStream();
      const res = await api.generateScorecard(session.id, coach.elapsedSeconds);
      onCompleted(res.scorecard);
    } catch (err) {
      setFinishError(err instanceof Error ? err.message : 'Failed to generate scorecard');
      setFinishing(false);
    }
  }

  async function handleBackToTopics() {
    await coach.endSessionStream();
    onExit();
  }

  async function handleSwitchSettings() {
    await coach.endSessionStream();
    if (onOpenCalibration) {
      onOpenCalibration();
    } else {
      onExit();
    }
  }

  const mins = String(Math.floor(coach.elapsedSeconds / 60)).padStart(2, '0');
  const secs = String(coach.elapsedSeconds % 60).padStart(2, '0');
  const orbScale = coach.coachSpeaking
    ? 1.12
    : coach.micActive
      ? 1 + Math.min(0.25, coach.micRms * 2.5)
      : 1;

  return (
    <div className="flex flex-col min-h-[calc(100vh-5rem)] pb-4">
      {/* Top Session Navigation */}
      <div className="flex items-center justify-between gap-2 pb-2">
        <button
          type="button"
          onClick={() => void handleBackToTopics()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E5A54] hover:text-[#161513] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Topics</span>
        </button>

        <div className="flex items-center gap-2">
          {onOpenCalibration && (
            <button
              type="button"
              onClick={() => void handleSwitchSettings()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4F0EA] hover:bg-[#E6E0D6] text-[11px] font-semibold text-[#161513] cursor-pointer"
            >
              <SlidersHorizontal className="w-3 h-3 text-[#D95D39]" />
              <span>Voice / Language</span>
            </button>
          )}
          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-[#F4F0EA] text-[#161513]">
            {mins}:{secs}
          </span>
        </div>
      </div>

      {/* Session Title Bar */}
      <div className="pb-3 border-b border-[#E6E0D6]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                coach.status === 'ready'
                  ? 'bg-[#2B5B4E]'
                  : coach.status === 'connecting'
                    ? 'bg-amber-500 animate-pulse'
                    : 'bg-red-500'
              }`}
            />
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#5E5A54]">
              {coach.engineMode === 'demo_text' ? 'Text Demo' : 'Gemini Live'} · {session.language} ·{' '}
              {session.cefr_level} · {session.confidence_mode}
            </span>
          </div>
          <h2 className="text-base font-semibold truncate mt-0.5">{session.title}</h2>
        </div>
      </div>

      {coach.statusNote && (
        <div className="mt-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
          {coach.statusNote}
        </div>
      )}

      {/* Acoustic Orb & Status */}
      <div className="py-5 flex flex-col items-center justify-center relative">
        <div className="relative flex items-center justify-center w-28 h-28">
          {(coach.coachSpeaking || (coach.micActive && coach.micRms > 0.02)) && (
            <span className="absolute inset-0 rounded-full bg-[#D95D39]/25 animate-pulse-ring" />
          )}
          <div
            style={{ transform: `scale(${orbScale})` }}
            className={`w-22 h-22 rounded-full transition-transform duration-150 flex items-center justify-center shadow-md ${
              coach.coachSpeaking
                ? 'bg-[#2B5B4E] text-white'
                : coach.micActive
                  ? 'bg-[#D95D39] text-white'
                  : 'bg-[#161513] text-[#FAF8F5]'
            }`}
          >
            <Mic className="w-7 h-7" />
          </div>
        </div>
        <div className="text-xs font-medium text-[#5E5A54] mt-2">
          {coach.coachSpeaking
            ? 'Coach is speaking (speak anytime to interrupt)...'
            : coach.micActive
              ? coach.micMode === 'push_to_talk'
                ? coach.pttPressed
                  ? 'Listening (Push-to-Talk)...'
                  : 'Hold mic button below to speak'
                : 'Listening — speak naturally'
              : 'Tap the mic below to speak, or type a message'}
        </div>
      </div>

      {/* Target Vocab Chips */}
      {targetVocab.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pb-3">
          {targetVocab.map((word) => {
            const hit = coach.usedVocab.includes(word);
            return (
              <span
                key={word}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                  hit
                    ? 'bg-[#2B5B4E] text-white'
                    : 'bg-white border border-[#E6E0D6] text-[#5E5A54]'
                }`}
              >
                {hit && <CheckCircle2 className="w-3 h-3" />}
                {word}
              </span>
            );
          })}
        </div>
      )}

      {/* Collapsible Reference Passage (especially useful for Read & Shadow) */}
      <div className="rounded-2xl border border-[#E6E0D6] bg-white mb-3 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowContextDrawer((v) => !v)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[#161513] cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <BookOpenText className="w-3.5 h-3.5 text-[#D95D39]" />
            <span>
              {session.session_mode === 'material' ? 'Reference Passage' : 'Scenario Brief'}
            </span>
          </span>
          {showContextDrawer ? (
            <ChevronUp className="w-4 h-4 text-[#6B665E]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#6B665E]" />
          )}
        </button>
        {showContextDrawer && (
          <div className="px-3.5 pb-3 pt-2 max-h-80 overflow-y-auto border-t border-[#F4F0EA] space-y-3">
            {session.sub_mode === 'read_shadow' && passageSentences.length > 0 ? (
              <>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {passageSentences.map((sentence, index) => (
                    <button
                      key={`${index}-${sentence.slice(0, 20)}`}
                      type="button"
                      onClick={() => {
                        setSelectedSentenceIndex(index);
                        setAccuracyFeedback('');
                      }}
                      className={`shrink-0 px-2.5 py-1.5 rounded-full border text-[10px] font-semibold cursor-pointer ${
                        selectedSentenceIndex === index
                          ? 'border-[#D95D39] bg-[#D95D39] text-white'
                          : 'border-[#E6E0D6] bg-white text-[#5E5A54]'
                      }`}
                    >
                      Sentence {index + 1}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl bg-[#FAF8F5] border border-[#EFE9DF] p-3 space-y-2.5">
                  <div className="text-xs leading-relaxed text-[#161513]">
                    {passageSentences[selectedSentenceIndex]}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {passageSentences[selectedSentenceIndex]
                      .replace(/[^\p{L}\p{N}\p{P}\s]+/gu, ' ')
                      .split(/\s+/)
                      .filter(Boolean)
                      .map((word, wordIndex) => (
                        <button
                          key={`${wordIndex}-${word}`}
                          type="button"
                          onClick={() => speakText(word.replace(/^[\p{P}]+|[\p{P}]+$/gu, ''), 0.68)}
                          className="px-2 py-1 rounded-lg border border-[#E6E0D6] bg-white text-[11px] font-semibold text-[#161513] hover:border-[#D95D39] cursor-pointer"
                        >
                          {word}
                        </button>
                      ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => speakText(passageSentences[selectedSentenceIndex], 0.72)}
                      className="px-3 py-2 rounded-xl border border-[#E6E0D6] bg-white text-[11px] font-semibold text-[#161513] cursor-pointer"
                    >
                      Hear sentence slowly
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        coach.startMic();
                        setAccuracyFeedback('Listening for the selected sentence…');
                      }}
                      className="px-3 py-2 rounded-xl bg-[#161513] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Shadow sentence
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={scoreLatestShadowAttempt}
                    className="w-full px-3 py-2 rounded-xl bg-[#2B5B4E] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Score this attempt
                  </button>

                  {accuracyFeedback && (
                    <div className="rounded-lg bg-white border border-[#D6CEC2] px-3 py-2 text-[11px] font-medium text-[#2B5B4E]">
                      {accuracyFeedback}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-xs text-[#4A4640] leading-relaxed whitespace-pre-line">
                {session.active_context}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Captions */}
      <div className="flex-1 min-h-48 max-h-72 overflow-y-auto rounded-2xl border border-[#E6E0D6] bg-white p-3.5 space-y-3">
        {coach.turns.length === 0 ? (
          <div className="text-xs text-[#8C857B] text-center py-8">
            Waiting for coach greeting...
          </div>
        ) : (
          coach.turns.map((turn) => (
            <div
              key={turn.id}
              className={`flex flex-col ${
                turn.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <span className="text-[10px] font-mono uppercase text-[#8C857B] mb-0.5">
                {turn.role === 'user' ? 'You' : 'Coach'}
              </span>
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  turn.role === 'user'
                    ? 'bg-[#161513] text-[#FAF8F5] rounded-br-sm'
                    : 'bg-[#F4F0EA] text-[#161513] rounded-bl-sm'
                }`}
              >
                {turn.text}
              </div>
            </div>
          ))
        )}
        <div ref={transcriptEndRef} />
      </div>

      {/* Text Fallback Composer */}
      <form onSubmit={handleSendText} className="mt-3 flex gap-2">
        <input
          type="text"
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="Type a response (silent mode fallback)..."
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E6E0D6] bg-white text-xs focus:outline-none focus:border-[#D95D39]"
        />
        <button
          type="submit"
          disabled={!textInput.trim()}
          className="px-3.5 py-2.5 rounded-xl bg-[#161513] text-white disabled:opacity-40 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* Bottom Ergonomic Voice Controls */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            coach.setMicMode(coach.micMode === 'hands_free' ? 'push_to_talk' : 'hands_free')
          }
          className="px-3 py-2.5 rounded-xl border border-[#E6E0D6] bg-white text-[11px] font-semibold text-[#5E5A54] cursor-pointer"
        >
          {coach.micMode === 'hands_free' ? 'Mode: Hands-Free' : 'Mode: Push-to-Talk'}
        </button>

        {coach.micMode === 'hands_free' ? (
          <button
            type="button"
            onClick={() => (coach.micActive ? coach.stopMic() : coach.startMic())}
            className={`flex-1 py-3 rounded-2xl font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer ${
              coach.micActive
                ? 'bg-[#D95D39] text-white shadow-sm'
                : 'bg-[#161513] text-[#FAF8F5]'
            }`}
          >
            {coach.micActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{coach.micActive ? 'Mute Mic' : 'Enable Mic'}</span>
          </button>
        ) : (
          <button
            type="button"
            onPointerDown={() => void coach.handlePttStart()}
            onPointerUp={coach.handlePttEnd}
            onPointerLeave={coach.handlePttEnd}
            className={`flex-1 py-3 rounded-2xl font-semibold text-xs flex items-center justify-center gap-2 select-none transition cursor-pointer ${
              coach.pttPressed
                ? 'bg-[#D95D39] text-white scale-[0.98]'
                : 'bg-[#161513] text-[#FAF8F5]'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>{coach.pttPressed ? 'Release to Send' : 'Hold to Speak'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleFinish}
          disabled={finishing}
          className="px-4 py-3 rounded-2xl bg-[#2B5B4E] hover:bg-[#224A3F] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          {finishing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <PhoneOff className="w-4 h-4" />
          )}
          <span>{finishing ? 'Scoring...' : 'Finish'}</span>
        </button>
      </div>

      {finishError && (
        <div className="mt-2 text-xs text-red-700 text-center">{finishError}</div>
      )}
    </div>
  );
}
