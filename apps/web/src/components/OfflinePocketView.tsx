import {
  getLanguagePack,
  getOfflineDeck,
  listLanguagePacks,
  type LanguageCode,
  type OfflineAlphabetItem,
  type OfflineDialogue,
  type OfflineNumberItem,
  type OfflinePhraseCard,
  type OfflineSentenceDrill,
} from '@fluency/shared';
import {
  ArrowLeft,
  CheckCircle2,
  Footprints,
  Hash,
  Headphones,
  MessageCircle,
  Mic,
  Pause,
  Play,
  Puzzle,
  RotateCcw,
  Sparkles,
  Type,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

interface OfflinePocketViewProps {
  initialLanguage?: LanguageCode;
  isOnline?: boolean;
  onBack?: () => void;
}

const OFFLINE_DONE_KEY = 'lexis_offline_done_drills';
const OFFLINE_SRS_KEY = 'lexis_offline_spaced_repetition';

interface OfflineReviewRecord {
  id: string;
  language: LanguageCode;
  content: string;
  meaning: string;
  repetitions: number;
  intervalDays: number;
  ease: number;
  dueAt: string;
  lastReviewedAt?: string;
}

interface OfflineReviewState {
  records: OfflineReviewRecord[];
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  [index: number]: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function shuffleTokens(tokens: string[], seedStr: string): Array<{ id: string; text: string }> {
  const items = tokens.map((text, idx) => ({ id: `${seedStr}-${idx}`, text }));
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  if (items.length > 1 && items.every((it, i) => it.text === tokens[i])) {
    [items[0], items[items.length - 1]] = [items[items.length - 1], items[0]];
  }
  return items;
}

function speakOnDevice(text: string, lang: string, rate = 0.9): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = rate;
    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    window.speechSynthesis.speak(utter);
  });
}

export function OfflinePocketView({
  initialLanguage = 'en-US',
  isOnline = true,
  onBack,
}: OfflinePocketViewProps) {
  const enabledLanguages = listLanguagePacks().filter((l) => l.enabled);
  const [language, setLanguage] = useState<LanguageCode>(
    enabledLanguages.some((l) => l.code === initialLanguage) ? initialLanguage : 'en-US'
  );
  const [section, setSection] = useState<'alphabets' | 'numbers' | 'phrases' | 'sentences'>(
    'alphabets'
  );
  const [speechRate, setSpeechRate] = useState<0.75 | 1.0>(0.75);

  const deck = getOfflineDeck(language);
  const activePack = getLanguagePack(language);
  const offlineCoachName = language === 'ko-KR' ? 'Kore' : language === 'ja-JP' ? 'Charon' : activePack.defaultVoiceName;

  // Alphabet spotlight state
  const [selectedAlpha, setSelectedAlpha] = useState<OfflineAlphabetItem | null>(
    () => deck.alphabet[0] ?? null
  );
  const [coachingStatus, setCoachingStatus] = useState<string>('');
  const [listeningMic, setListeningMic] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Numbers & Quiz state
  const [selectedNumber, setSelectedNumber] = useState<OfflineNumberItem | null>(
    () => deck.numbers[0] ?? null
  );
  const [quizTarget, setQuizTarget] = useState<OfflineNumberItem | null>(null);
  const [quizOptions, setQuizOptions] = useState<OfflineNumberItem[]>([]);
  const [quizFeedback, setQuizFeedback] = useState<string>('');

  // Phrases & Walk Coach Loop
  const [categoryFilter, setCategoryFilter] = useState<'all' | OfflinePhraseCard['category']>('all');
  const [activeCoachCardId, setActiveCoachCardId] = useState<string | null>(null);
  const [walkPlaying, setWalkPlaying] = useState(false);
  const [walkIndex, setWalkIndex] = useState(0);
  const walkAbortRef = useRef(false);

  // Sentences & Guided Mini-Dialogue
  const [sentenceMode, setSentenceMode] = useState<'builder' | 'dialogue'>('builder');
  const [drillIndex, setDrillIndex] = useState(0);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [checkResult, setCheckResult] = useState<'correct' | 'wrong' | null>(null);
  const [completedDrills, setCompletedDrills] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(OFFLINE_DONE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [offlineReviews, setOfflineReviews] = useState<OfflineReviewState>(() => {
    try {
      const raw = localStorage.getItem(OFFLINE_SRS_KEY);
      return raw ? (JSON.parse(raw) as OfflineReviewState) : { records: [] };
    } catch {
      return { records: [] };
    }
  });

  const activeDialogue: OfflineDialogue | undefined = deck.dialogues[0];
  const [dlgStep, setDlgStep] = useState(0);
  const [dlgFeedback, setDlgFeedback] = useState<{
    reply: string;
    english: string;
    tip: string;
  } | null>(null);

  const filteredCards = useMemo(
    () =>
      categoryFilter === 'all'
        ? deck.cards
        : deck.cards.filter((c) => c.category === categoryFilter),
    [deck.cards, categoryFilter]
  );

  const alphabetGroups = useMemo(() => {
    const map = new Map<string, OfflineAlphabetItem[]>();
    for (const item of deck.alphabet) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [deck.alphabet]);

  const currentDrill: OfflineSentenceDrill | undefined = deck.drills[drillIndex] ?? deck.drills[0];

  const dueReviews = offlineReviews.records
    .filter((record) => record.language === language && new Date(record.dueAt).getTime() <= Date.now())
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());

  function saveOfflineReviewUpdate(record: OfflineReviewRecord) {
    setOfflineReviews((previous) => {
      const nextRecords = [
        ...previous.records.filter((item) => !(item.id === record.id && item.language === record.language)),
        record,
      ];
      const next = { records: nextRecords };
      localStorage.setItem(OFFLINE_SRS_KEY, JSON.stringify(next));
      return next;
    });
  }

  function scheduleOfflineReview(params: { id: string; content: string; meaning: string; correct: boolean }) {
    const existing = offlineReviews.records.find(
      (record) => record.id === params.id && record.language === language
    );

    const repetitions = params.correct ? (existing?.repetitions ?? 0) + 1 : 0;
    const ease = Math.max(1.3, (existing?.ease ?? 2.5) + (params.correct ? 0.08 : -0.2));
    const intervalDays = params.correct
      ? repetitions === 1
        ? 1
        : repetitions === 2
          ? 3
          : Math.min(90, Math.max(7, Math.round((existing?.intervalDays ?? 3) * ease)))
      : 0;

    const dueAt = new Date();
    if (params.correct) {
      dueAt.setDate(dueAt.getDate() + intervalDays);
    } else {
      dueAt.setMinutes(dueAt.getMinutes() + 10);
    }

    saveOfflineReviewUpdate({
      id: params.id,
      language,
      content: params.content,
      meaning: params.meaning,
      repetitions,
      intervalDays,
      ease,
      dueAt: dueAt.toISOString(),
      lastReviewedAt: new Date().toISOString(),
    });
  }
  const shuffledPool = useMemo(
    () =>
      currentDrill ? shuffleTokens(currentDrill.tokens, `${currentDrill.id}-${language}`) : [],
    [currentDrill, language]
  );

  useEffect(() => {
    const nextDeck = getOfflineDeck(language);
    setSelectedAlpha(nextDeck.alphabet[0] ?? null);
    setSelectedNumber(nextDeck.numbers[0] ?? null);
    setQuizTarget(null);
    setQuizFeedback('');
    setDrillIndex(0);
    setPickedIds([]);
    setCheckResult(null);
    setDlgStep(0);
    setDlgFeedback(null);
    setCoachingStatus('');
    stopWalkMode();
    stopMicCheck();
  }, [language]);

  useEffect(() => {
    setPickedIds([]);
    setCheckResult(null);
  }, [drillIndex]);

  useEffect(() => {
    return () => {
      walkAbortRef.current = true;
      stopMicCheck();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function stopMicCheck() {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setListeningMic(false);
  }

  function stopWalkMode() {
    walkAbortRef.current = true;
    setWalkPlaying(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  async function coachPronounce(params: {
    englishTip: string;
    targetText: string;
    followUpText?: string;
    label: string;
  }) {
    stopWalkMode();
    stopMicCheck();
    setCoachingStatus(`Coach explaining ${params.label}...`);
    await speakOnDevice(params.englishTip, 'en-US', 0.95);
    setCoachingStatus(`Listen slowly: "${params.targetText}"`);
    await speakOnDevice(params.targetText, language, 0.7);
    await new Promise((r) => setTimeout(r, 400));
    await speakOnDevice(params.targetText, language, 0.95);

    if (params.followUpText) {
      setCoachingStatus(`In a phrase: "${params.followUpText}"`);
      await new Promise((r) => setTimeout(r, 400));
      await speakOnDevice(params.followUpText, language, speechRate);
    }

    const SpeechRec = getSpeechRecognitionCtor();
    if (SpeechRec) {
      setCoachingStatus(`Your turn! Say "${params.targetText}" aloud...`);
      try {
        const rec = new SpeechRec();
        recognitionRef.current = rec;
        rec.lang = language;
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        setListeningMic(true);

        rec.onresult = (ev) => {
          const heard = ev.results?.[0]?.[0]?.transcript?.trim() ?? '';
          setListeningMic(false);
          if (heard) {
            setCoachingStatus(`Heard "${heard}"! Great job practicing aloud—try once more or move on.`);
            void speakOnDevice('Nice effort! Keep going!', 'en-US', 1.0);
          }
        };
        rec.onerror = () => {
          setListeningMic(false);
          setCoachingStatus(`Shadow "${params.targetText}" aloud 2×—focus on: ${params.englishTip}`);
        };
        rec.onend = () => {
          setListeningMic(false);
        };
        rec.start();
        return;
      } catch {
        setListeningMic(false);
      }
    }

    setCoachingStatus(`Now repeat "${params.targetText}" aloud twice! Tip: ${params.englishTip}`);
  }

  async function startWalkMode() {
    if (filteredCards.length === 0) return;
    stopMicCheck();
    walkAbortRef.current = false;
    setWalkPlaying(true);

    let idx = walkIndex % filteredCards.length;
    while (!walkAbortRef.current) {
      const card = filteredCards[idx];
      setWalkIndex(idx);

      await speakOnDevice(card.coachScript, 'en-US', 0.95);
      if (walkAbortRef.current) break;

      await speakOnDevice(card.nativeText, language, 0.72);
      if (walkAbortRef.current) break;

      await speakOnDevice('Repeat after me.', 'en-US', 0.95);
      if (walkAbortRef.current) break;

      await new Promise((r) => setTimeout(r, 2600));
      if (walkAbortRef.current) break;

      await speakOnDevice(card.miniSentence, language, speechRate);
      if (walkAbortRef.current) break;

      await speakOnDevice(card.miniSentenceMeaning, 'en-US', 0.95);
      if (walkAbortRef.current) break;

      await new Promise((r) => setTimeout(r, 1200));
      idx = (idx + 1) % filteredCards.length;
    }
  }

  function startNumberQuiz() {
    if (deck.numbers.length < 4) return;
    const pool = [...deck.numbers];
    const target = pool[Math.floor(Math.random() * pool.length)];
    const distractors = pool
      .filter((n) => n.value !== target.value)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const choices = [target, ...distractors].sort(() => Math.random() - 0.5);
    setQuizTarget(target);
    setQuizOptions(choices);
    setQuizFeedback('Listen closely and tap the number you hear!');
    void speakOnDevice(target.nativeText, language, speechRate);
  }

  function answerNumberQuiz(choice: OfflineNumberItem) {
    if (!quizTarget) return;
    if (choice.value === quizTarget.value) {
      setQuizFeedback(`Correct! "${quizTarget.nativeText}" (${quizTarget.reading}) = ${quizTarget.value}.`);
      void speakOnDevice('Correct!', 'en-US', 1.0);
    } else {
      setQuizFeedback(
        `That was ${choice.value} (${choice.nativeText}). Listen again for ${quizTarget.value}: ${quizTarget.coachTip}`
      );
      void speakOnDevice(quizTarget.nativeText, language, 0.72);
    }
  }

  function handlePickToken(id: string) {
    if (pickedIds.includes(id)) {
      setPickedIds((prev) => prev.filter((x) => x !== id));
    } else {
      setPickedIds((prev) => [...prev, id]);
    }
    setCheckResult(null);
  }

  function checkSentence() {
    if (!currentDrill) return;
    const built = pickedIds
      .map((id) => shuffledPool.find((item) => item.id === id)?.text ?? '')
      .join(' ');
    const target = currentDrill.tokens.join(' ');
    if (built === target) {
      setCheckResult('correct');
      scheduleOfflineReview({
        id: currentDrill.id,
        content: target,
        meaning: currentDrill.meaning,
        correct: true,
      });
      void speakOnDevice(target, language, speechRate);
      if (!completedDrills.includes(currentDrill.id)) {
        const next = [...completedDrills, currentDrill.id];
        setCompletedDrills(next);
        localStorage.setItem(OFFLINE_DONE_KEY, JSON.stringify(next));
      }
    } else {
      setCheckResult('wrong');
      scheduleOfflineReview({
        id: currentDrill.id,
        content: target,
        meaning: currentDrill.meaning,
        correct: false,
      });
    }
  }

  const builtSentence = pickedIds
    .map((id) => shuffledPool.find((item) => item.id === id)?.text ?? '')
    .join(language === 'ja-JP' ? '' : ' ');

  return (
    <div className="space-y-4 pb-10">
      {onBack && (
        <button
          type="button"
          onClick={() => {
            stopWalkMode();
            stopMicCheck();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E5A54] hover:text-[#161513] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
      )}

      {/* Offline Status & Header */}
      <div className="rounded-2xl bg-[#161513] text-[#FAF8F5] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#D95D39]">
            <Headphones className="w-3.5 h-3.5" />
            <span>Offline Coach Studio</span>
          </div>
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
              isOnline ? 'bg-white/10 text-[#E6E0D6]' : 'bg-[#D95D39] text-white'
            }`}
          >
            {isOnline ? 'WORKS OFFLINE' : 'OFFLINE ACTIVE'}
          </span>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">Pronunciation, Alphabets, Numbers &amp; Sentences</h2>
            <span className="rounded-full border border-[#D95D39]/60 px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wide text-[#F5A58F]">
              Coach · {offlineCoachName}
            </span>
            {(language === 'ko-KR' || language === 'ja-JP') && dueReviews.length > 0 && (
              <span className="rounded-full border border-[#2B5B4E]/60 px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wide text-[#BFE3D5]">
                Review · {dueReviews.length}
              </span>
            )}
          </div>
          <p className="text-xs text-[#C9C1B4] mt-0.5">
            Step-by-step spoken coaching, alphabet grids, number quizzes, and sentence builders—zero
            internet needed.
          </p>
        </div>

        {/* Language Pills */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {enabledLanguages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                language === lang.code
                  ? 'bg-[#D95D39] text-white'
                  : 'bg-white/10 text-[#FAF8F5] hover:bg-white/20'
              }`}
            >
              {lang.nativeName}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Section Tabs + Speed */}
      <div className="space-y-2">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#EDE7DD]">
          {[
            { id: 'alphabets', label: 'Letters', icon: Type },
            { id: 'numbers', label: 'Numbers', icon: Hash },
            { id: 'phrases', label: 'Coach', icon: Footprints },
            { id: 'sentences', label: 'Build', icon: Puzzle },
          ].map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  stopWalkMode();
                  stopMicCheck();
                  setSection(item.id as typeof section);
                }}
                className={`py-2 px-1 rounded-xl text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                  active ? 'bg-white text-[#161513] shadow-xs' : 'text-[#5E5A54]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#5E5A54] px-1">
          <span>{activePack.nativeName} on-device voice speed:</span>
          <button
            type="button"
            onClick={() => setSpeechRate((r) => (r === 0.75 ? 1.0 : 0.75))}
            className="px-2.5 py-1 rounded-lg border border-[#E6E0D6] bg-white font-mono font-semibold text-[#161513] cursor-pointer"
          >
            {speechRate === 0.75 ? '0.75× Slow Learner' : '1.0× Natural'}
          </button>
        </div>
      </div>

      {/* SECTION 1: ALPHABETS & SOUNDS COACH */}
      {section === 'alphabets' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 space-y-3">
            <div>
              <div className="text-xs font-semibold text-[#D95D39] uppercase tracking-wide">
                {deck.alphabetTitle}
              </div>
              <p className="text-xs text-[#5E5A54] mt-1 leading-relaxed">
                {deck.alphabetOverview}
              </p>
            </div>

            {selectedAlpha && (
              <div className="rounded-2xl bg-[#FAF8F5] border border-[#E6E0D6] p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="min-w-12 h-12 px-2 rounded-xl bg-[#161513] text-[#FAF8F5] flex items-center justify-center text-xl font-semibold">
                      {selectedAlpha.symbol}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#161513]">
                        {selectedAlpha.reading}{' '}
                        <span className="font-mono text-xs text-[#6B665E]">
                          {selectedAlpha.soundHint}
                        </span>
                      </div>
                      <div className="text-xs text-[#2B5B4E] font-medium mt-0.5">
                        Example: <span className="font-semibold">{selectedAlpha.exampleWord}</span>{' '}
                        ({selectedAlpha.exampleReading}) = {selectedAlpha.exampleMeaning}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-[#3E3B36] bg-white rounded-xl p-2.5 border border-[#EFE9DF]">
                  <span className="font-semibold text-[#D95D39]">How to pronounce: </span>
                  {selectedAlpha.coachTip}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void speakOnDevice(selectedAlpha.exampleWord, language, speechRate)
                    }
                    className="px-3 py-2 rounded-xl border border-[#E6E0D6] bg-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#D95D39]" />
                    <span>Hear Word</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void coachPronounce({
                        label: selectedAlpha.symbol,
                        englishTip: selectedAlpha.coachTip,
                        targetText: selectedAlpha.exampleWord,
                      })
                    }
                    className="flex-1 py-2 rounded-xl bg-[#D95D39] hover:bg-[#C34E2B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {listeningMic ? (
                      <Mic className="w-3.5 h-3.5 animate-pulse" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{listeningMic ? 'Listening...' : 'Coach Me & Check'}</span>
                  </button>
                </div>

                {coachingStatus && (
                  <div className="text-[11px] text-[#2B5B4E] font-medium bg-[#2B5B4E]/8 rounded-xl px-3 py-2">
                    {coachingStatus}
                  </div>
                )}
              </div>
            )}
          </div>

          {alphabetGroups.map(([groupName, items]) => (
            <div key={groupName} className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
                {groupName} ({items.length})
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {items.map((item) => {
                  const active = selectedAlpha?.symbol === item.symbol;
                  return (
                    <button
                      key={item.symbol}
                      type="button"
                      onClick={() => {
                        setSelectedAlpha(item);
                        setCoachingStatus('');
                        void speakOnDevice(item.exampleWord, language, speechRate);
                      }}
                      className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        active
                          ? 'border-[#D95D39] bg-[#D95D39]/8 shadow-2xs'
                          : 'border-[#E6E0D6] bg-white hover:border-[#C9C1B4]'
                      }`}
                    >
                      <div className="text-base font-semibold text-[#161513] leading-tight">
                        {item.symbol}
                      </div>
                      <div className="text-[10px] font-mono text-[#D95D39] mt-0.5 truncate">
                        {item.reading}
                      </div>
                      <div className="text-[10px] text-[#6B665E] truncate">{item.exampleWord}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SECTION 2: NUMBERS & LISTENING QUIZ */}
      {section === 'numbers' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 space-y-3">
            <p className="text-xs text-[#5E5A54] leading-relaxed">{deck.numbersOverview}</p>

            {/* Quick Number Listening Quiz */}
            <div className="rounded-2xl bg-[#2B5B4E]/8 border border-[#2B5B4E]/25 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#161513]">
                    Offline Number Coach Quiz
                  </div>
                  <div className="text-[11px] text-[#2B5B4E]">
                    Hear a number aloud and tap the right match
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startNumberQuiz}
                  className="px-3 py-1.5 rounded-xl bg-[#2B5B4E] text-white text-xs font-semibold cursor-pointer"
                >
                  {quizTarget ? 'Next Number' : 'Start Quiz'}
                </button>
              </div>

              {quizTarget && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    {quizOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => answerNumberQuiz(opt)}
                        className="py-2.5 px-3 rounded-xl bg-white border border-[#E6E0D6] hover:border-[#2B5B4E] text-sm font-mono font-semibold text-[#161513] cursor-pointer"
                      >
                        {opt.value}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#161513] font-medium">{quizFeedback}</span>
                    <button
                      type="button"
                      onClick={() => void speakOnDevice(quizTarget.nativeText, language, 0.72)}
                      className="shrink-0 text-[11px] font-semibold text-[#2B5B4E] underline cursor-pointer"
                    >
                      Replay
                    </button>
                  </div>
                </div>
              )}
            </div>

            {selectedNumber && (
              <div className="rounded-2xl bg-[#FAF8F5] border border-[#E6E0D6] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono text-[#D95D39]">
                      {selectedNumber.value}
                      {selectedNumber.system ? ` · ${selectedNumber.system}` : ''}
                    </div>
                    <div className="text-lg font-semibold text-[#161513]">
                      {selectedNumber.nativeText}
                    </div>
                    <div className="text-xs font-mono text-[#5E5A54]">{selectedNumber.reading}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void coachPronounce({
                        label: selectedNumber.value,
                        englishTip: selectedNumber.coachTip,
                        targetText: selectedNumber.nativeText,
                      })
                    }
                    className="px-3 py-2 rounded-xl bg-[#D95D39] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Coach Me</span>
                  </button>
                </div>
                <div className="text-xs text-[#3E3B36]">{selectedNumber.coachTip}</div>
                {coachingStatus && (
                  <div className="text-[11px] text-[#2B5B4E] font-medium bg-[#2B5B4E]/8 rounded-xl px-3 py-2">
                    {coachingStatus}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {deck.numbers.map((num) => {
              const active = selectedNumber?.value === num.value;
              return (
                <button
                  key={num.value}
                  type="button"
                  onClick={() => {
                    setSelectedNumber(num);
                    setCoachingStatus('');
                    void speakOnDevice(num.nativeText, language, speechRate);
                  }}
                  className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                    active
                      ? 'border-[#D95D39] bg-[#D95D39]/6 shadow-2xs'
                      : 'border-[#E6E0D6] bg-white hover:border-[#C9C1B4]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold text-[#D95D39]">
                      {num.value}
                    </span>
                    <Volume2 className="w-3.5 h-3.5 text-[#8C857B]" />
                  </div>
                  <div className="text-sm font-semibold text-[#161513] mt-1">{num.nativeText}</div>
                  <div className="text-[11px] font-mono text-[#6B665E] mt-0.5">{num.reading}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 3: STEP-BY-STEP PHRASE COACH & WALK LOOP */}
      {section === 'phrases' && (
        <div className="space-y-3">
          {/* Hands-Free Walk Coach Loop */}
          <div className="rounded-2xl border border-[#2B5B4E]/30 bg-[#2B5B4E]/8 p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#161513]">
                Walk Coach Loop ({activePack.nativeName})
              </div>
              <div className="text-[11px] text-[#2B5B4E]">
                Explains tip → speaks slow → repeat pause → uses in a sentence
              </div>
            </div>
            <button
              type="button"
              onClick={() => (walkPlaying ? stopWalkMode() : void startWalkMode())}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                walkPlaying ? 'bg-[#161513] text-white' : 'bg-[#2B5B4E] text-white'
              }`}
            >
              {walkPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{walkPlaying ? 'Stop Loop' : 'Play Walk'}</span>
            </button>
          </div>

          {/* Category Filter */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'all', label: 'All Lessons' },
              { id: 'alphabet_numbers', label: 'Letters & Numbers' },
              { id: 'basics', label: 'Core Basics' },
              { id: 'travel', label: 'Travel & Café' },
              { id: 'storytelling', label: 'Mini-Stories' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  stopWalkMode();
                  setCategoryFilter(cat.id as typeof categoryFilter);
                  setWalkIndex(0);
                }}
                className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-[#161513] text-white border-[#161513]'
                    : 'bg-white text-[#5E5A54] border-[#E6E0D6]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {coachingStatus && (
            <div className="rounded-xl bg-[#2B5B4E]/10 border border-[#2B5B4E]/25 px-3 py-2 text-xs text-[#2B5B4E] font-medium">
              {coachingStatus}
            </div>
          )}

          {/* Coaching Cards */}
          <div className="space-y-3">
            {filteredCards.map((card, idx) => {
              const isWalkActive = walkPlaying && idx === walkIndex;
              const isCoached = activeCoachCardId === card.id;
              return (
                <div
                  key={card.id}
                  className={`rounded-2xl border p-4 space-y-2.5 transition ${
                    isWalkActive || isCoached
                      ? 'border-[#D95D39] bg-[#D95D39]/[0.03] shadow-xs'
                      : 'border-[#E6E0D6] bg-white'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="text-base font-semibold text-[#161513] leading-snug">
                      {card.nativeText}
                    </div>
                    <div className="text-[11px] font-mono text-[#6B665E]">
                      Syllables: {card.syllables}
                    </div>
                    <div className="text-xs font-mono text-[#D95D39]">{card.phonetic}</div>
                  </div>

                  <div className="text-xs font-medium text-[#3E3B36]">{card.meaning}</div>

                  <div className="text-[11px] text-[#5E5A54] bg-[#FAF8F5] rounded-xl px-3 py-2 border border-[#EFE9DF] space-y-1">
                    <div>
                      <span className="font-semibold text-[#161513]">Coach Tip: </span>
                      {card.tip}
                    </div>
                    <div>
                      <span className="font-semibold text-[#2B5B4E]">Sentence: </span>
                      {card.miniSentence}{' '}
                      <span className="text-[#6B665E]">({card.miniSentenceMeaning})</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => void speakOnDevice(card.nativeText, language, speechRate)}
                      className="px-3 py-2 rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#D95D39]" />
                      <span>Listen</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveCoachCardId(card.id);
                        void coachPronounce({
                          label: 'phrase',
                          englishTip: card.coachScript,
                          targetText: card.nativeText,
                          followUpText: card.miniSentence,
                        });
                        scheduleOfflineReview({
                          id: card.id,
                          content: card.nativeText,
                          meaning: card.meaning,
                          correct: true,
                        });
                      }}
                      className="flex-1 py-2 rounded-xl bg-[#161513] hover:bg-[#2B2926] text-[#FAF8F5] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#D95D39]" />
                      <span>Coach Me Step-by-Step</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 4: SENTENCE BUILDER & GUIDED OFFLINE DIALOGUE */}
      {section === 'sentences' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#EDE7DD]">
            <button
              type="button"
              onClick={() => setSentenceMode('builder')}
              className={`py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                sentenceMode === 'builder' ? 'bg-white text-[#161513] shadow-xs' : 'text-[#5E5A54]'
              }`}
            >
              <Puzzle className="w-3.5 h-3.5" />
              <span>Sentence Builder</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSentenceMode('dialogue');
                if (activeDialogue?.steps[0]) {
                  void speakOnDevice(activeDialogue.steps[0].coachLine, language, speechRate);
                }
              }}
              className={`py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                sentenceMode === 'dialogue' ? 'bg-white text-[#161513] shadow-xs' : 'text-[#5E5A54]'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Guided Dialogue</span>
            </button>
          </div>

          {sentenceMode === 'builder' && currentDrill && (
            <div className="space-y-3">
              {dueReviews.length > 0 && (
                <div className="rounded-2xl border border-[#2B5B4E]/30 bg-[#2B5B4E]/8 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#161513]">Smart Review Due</div>
                      <div className="text-[11px] text-[#2B5B4E]">
                        {dueReviews.length} saved Korean/Japanese sentence{dueReviews.length === 1 ? '' : 's'} ready
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const first = dueReviews[0];
                        const deckIndex = deck.drills.findIndex((drill) => drill.id === first.id);
                        if (deckIndex >= 0) setDrillIndex(deckIndex);
                        setCoachingStatus(`Review: ${first.meaning}`);
                        void speakOnDevice(first.content, language, speechRate);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#2B5B4E] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Review Now
                    </button>
                  </div>
                  <div className="text-[11px] text-[#5E5A54]">
                    Next card: <span className="font-semibold text-[#161513]">{dueReviews[0].meaning}</span>
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {deck.drills.map((d, idx) => {
                    const done = completedDrills.includes(d.id);
                    const active = idx === drillIndex;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDrillIndex(idx)}
                        className={`w-8 h-8 rounded-full text-xs font-mono font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-[#161513] text-white border-[#161513]'
                            : done
                              ? 'bg-[#2B5B4E]/15 text-[#2B5B4E] border-[#2B5B4E]/40'
                              : 'bg-white text-[#5E5A54] border-[#E6E0D6]'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] font-mono text-[#2B5B4E] font-semibold">
                  {deck.drills.filter((d) => completedDrills.includes(d.id)).length} /{' '}
                  {deck.drills.length}
                </span>
              </div>

              <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 space-y-4">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#D95D39]">
                    Build This Sentence ({activePack.nativeName})
                  </div>
                  <div className="text-base font-semibold mt-1">{currentDrill.meaning}</div>
                  <div className="text-xs font-mono text-[#6B665E] mt-0.5">
                    Pronunciation: {currentDrill.phonetic}
                  </div>
                </div>

                <div className="min-h-14 rounded-2xl border-2 border-dashed border-[#D6CEC2] bg-[#FAF8F5] p-3 flex flex-wrap gap-2 items-center">
                  {pickedIds.length === 0 ? (
                    <span className="text-xs text-[#8C857B]">
                      Tap the word tiles below in the right order...
                    </span>
                  ) : (
                    pickedIds.map((id) => {
                      const token = shuffledPool.find((item) => item.id === id);
                      if (!token) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handlePickToken(id)}
                          className="px-3 py-1.5 rounded-xl bg-[#161513] text-[#FAF8F5] text-xs font-semibold cursor-pointer"
                        >
                          {token.text}
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {shuffledPool.map((item) => {
                    const used = pickedIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={used}
                        onClick={() => handlePickToken(item.id)}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                          used
                            ? 'opacity-30 border-[#E6E0D6] bg-[#F4F0EA] cursor-default'
                            : 'border-[#E6E0D6] bg-white hover:border-[#D95D39] text-[#161513] cursor-pointer shadow-2xs'
                        }`}
                      >
                        {item.text}
                      </button>
                    );
                  })}
                </div>

                {checkResult === 'correct' && (
                  <div className="rounded-xl bg-[#2B5B4E]/10 border border-[#2B5B4E]/30 p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2B5B4E]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Spot on! “{builtSentence}”</span>
                    </div>
                    <div className="text-[11px] text-[#3E3B36]">{currentDrill.grammarTip}</div>
                  </div>
                )}

                {checkResult === 'wrong' && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                    Not quite in order yet! Hint: {currentDrill.grammarTip}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPickedIds([]);
                      setCheckResult(null);
                    }}
                    className="p-2.5 rounded-xl border border-[#E6E0D6] text-[#5E5A54] hover:text-[#161513] cursor-pointer"
                    title="Reset tiles"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void speakOnDevice(
                        currentDrill.tokens.join(language === 'ja-JP' ? '' : ' '),
                        language,
                        speechRate
                      )
                    }
                    className="px-3 py-2.5 rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#D95D39]" />
                    <span>Hear</span>
                  </button>

                  <button
                    type="button"
                    onClick={checkSentence}
                    disabled={pickedIds.length !== shuffledPool.length}
                    className="flex-1 py-2.5 rounded-xl bg-[#D95D39] hover:bg-[#C34E2B] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-45"
                  >
                    Check Sentence
                  </button>
                </div>
              </div>
            </div>
          )}

          {sentenceMode === 'dialogue' && activeDialogue && (
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">{activeDialogue.title}</h3>
                  <p className="text-[11px] text-[#5E5A54]">{activeDialogue.subtitle}</p>
                </div>
                <span className="text-[11px] font-mono text-[#6B665E]">
                  Step {dlgStep + 1} / {activeDialogue.steps.length}
                </span>
              </div>

              {(() => {
                const step = activeDialogue.steps[dlgStep] ?? activeDialogue.steps[0];
                return (
                  <div className="space-y-3">
                    <div className="rounded-2xl bg-[#F4F0EA] p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase text-[#6B665E]">
                          Coach asks:
                        </span>
                        <button
                          type="button"
                          onClick={() => void speakOnDevice(step.coachLine, language, speechRate)}
                          className="text-xs font-semibold text-[#D95D39] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Hear</span>
                        </button>
                      </div>
                      <div className="text-sm font-semibold text-[#161513]">{step.coachLine}</div>
                      <div className="text-[11px] font-mono text-[#D95D39]">
                        {step.coachPhonetic}
                      </div>
                      <div className="text-xs text-[#5E5A54]">{step.coachEnglish}</div>
                    </div>

                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54]">
                      Say one of these aloud, then tap it:
                    </div>

                    <div className="space-y-2">
                      {step.options.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={async () => {
                            await speakOnDevice(opt.text, language, speechRate);
                            setDlgFeedback({
                              reply: opt.coachReply,
                              english: opt.coachReplyEnglish,
                              tip: opt.tip,
                            });
                            await speakOnDevice(opt.coachReply, language, speechRate);
                          }}
                          className="w-full text-left rounded-2xl border border-[#E6E0D6] hover:border-[#D95D39] bg-[#FAF8F5] p-3 space-y-1 transition cursor-pointer"
                        >
                          <div className="text-sm font-semibold text-[#161513]">{opt.text}</div>
                          <div className="text-[11px] font-mono text-[#D95D39]">{opt.phonetic}</div>
                          <div className="text-xs text-[#5E5A54]">{opt.meaning}</div>
                        </button>
                      ))}
                    </div>

                    {dlgFeedback && (
                      <div className="rounded-2xl bg-[#2B5B4E]/10 border border-[#2B5B4E]/30 p-3.5 space-y-1.5">
                        <div className="text-xs font-semibold text-[#2B5B4E]">
                          Coach: “{dlgFeedback.reply}”
                        </div>
                        <div className="text-xs text-[#161513]">{dlgFeedback.english}</div>
                        <div className="text-[11px] text-[#5E5A54]">Tip: {dlgFeedback.tip}</div>
                        <div className="pt-1">
                          {dlgStep + 1 < activeDialogue.steps.length ? (
                            <button
                              type="button"
                              onClick={() => {
                                const nextStep = dlgStep + 1;
                                setDlgStep(nextStep);
                                setDlgFeedback(null);
                                void speakOnDevice(
                                  activeDialogue.steps[nextStep].coachLine,
                                  language,
                                  speechRate
                                );
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-[#2B5B4E] text-white text-xs font-semibold cursor-pointer"
                            >
                              Continue Dialogue →
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setDlgStep(0);
                                setDlgFeedback(null);
                                void speakOnDevice(
                                  activeDialogue.steps[0].coachLine,
                                  language,
                                  speechRate
                                );
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-[#161513] text-white text-xs font-semibold cursor-pointer"
                            >
                              Restart Dialogue
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {!isOnline && (
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#6B665E]">
              <WifiOff className="w-3.5 h-3.5" />
              <span>Offline mode — progress saved locally on this device</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
