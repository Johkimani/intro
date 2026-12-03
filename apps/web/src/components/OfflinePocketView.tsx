import {
  getLanguagePack,
  getOfflineDeck,
  listLanguagePacks,
  type LanguageCode,
  type OfflinePhraseCard,
  type OfflineSentenceDrill,
} from '@fluency/shared';
import {
  ArrowLeft,
  CheckCircle2,
  Footprints,
  Headphones,
  Pause,
  Play,
  Puzzle,
  RotateCcw,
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

function shuffleTokens(tokens: string[], seedStr: string): Array<{ id: string; text: string }> {
  const items = tokens.map((text, idx) => ({ id: `${seedStr}-${idx}`, text }));
  // Deterministic-feeling Fisher-Yates shuffle that avoids matching original order when >1 token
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
  const [mode, setMode] = useState<'basics' | 'sentences'>('basics');
  const [categoryFilter, setCategoryFilter] = useState<'all' | OfflinePhraseCard['category']>('all');
  const [speechRate, setSpeechRate] = useState<0.75 | 1.0>(0.75);

  // Hands-free walk audio loop state
  const [walkPlaying, setWalkPlaying] = useState(false);
  const [walkIndex, setWalkIndex] = useState(0);
  const walkAbortRef = useRef(false);

  // Sentence builder state
  const deck = getOfflineDeck(language);
  const activePack = getLanguagePack(language);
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

  const filteredCards = useMemo(
    () =>
      categoryFilter === 'all'
        ? deck.cards
        : deck.cards.filter((c) => c.category === categoryFilter),
    [deck.cards, categoryFilter]
  );

  const currentDrill: OfflineSentenceDrill | undefined = deck.drills[drillIndex] ?? deck.drills[0];
  const shuffledPool = useMemo(
    () =>
      currentDrill ? shuffleTokens(currentDrill.tokens, `${currentDrill.id}-${language}`) : [],
    [currentDrill, language]
  );

  useEffect(() => {
    setDrillIndex(0);
    setPickedIds([]);
    setCheckResult(null);
    stopWalkMode();
  }, [language]);

  useEffect(() => {
    setPickedIds([]);
    setCheckResult(null);
  }, [drillIndex]);

  useEffect(() => {
    return () => {
      walkAbortRef.current = true;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function stopWalkMode() {
    walkAbortRef.current = true;
    setWalkPlaying(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  async function startWalkMode() {
    if (filteredCards.length === 0) return;
    walkAbortRef.current = false;
    setWalkPlaying(true);

    let idx = walkIndex % filteredCards.length;
    while (!walkAbortRef.current) {
      const card = filteredCards[idx];
      setWalkIndex(idx);
      await speakOnDevice(card.nativeText, language, speechRate);
      if (walkAbortRef.current) break;

      // Pause 2.2s so the user can repeat aloud while walking
      await new Promise((r) => setTimeout(r, 2200));
      if (walkAbortRef.current) break;

      await speakOnDevice(card.meaning, 'en-US', 0.95);
      if (walkAbortRef.current) break;

      await new Promise((r) => setTimeout(r, 1200));
      idx = (idx + 1) % filteredCards.length;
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
      void speakOnDevice(target, language, speechRate);
      if (!completedDrills.includes(currentDrill.id)) {
        const next = [...completedDrills, currentDrill.id];
        setCompletedDrills(next);
        localStorage.setItem(OFFLINE_DONE_KEY, JSON.stringify(next));
      }
    } else {
      setCheckResult('wrong');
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
            <span>Offline Pocket Tutor</span>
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
          <h2 className="text-lg font-semibold">Walk &amp; Travel Practice</h2>
          <p className="text-xs text-[#C9C1B4] mt-0.5">
            Learn alphabets, numbers, and build simple sentences anywhere—zero internet required.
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

      {/* Mode Switcher + Speed */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1 grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#EDE7DD]">
          <button
            type="button"
            onClick={() => setMode('basics')}
            className={`py-2 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === 'basics' ? 'bg-white text-[#161513] shadow-xs' : 'text-[#5E5A54]'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" />
            <span>Basics &amp; Walk</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopWalkMode();
              setMode('sentences');
            }}
            className={`py-2 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === 'sentences' ? 'bg-white text-[#161513] shadow-xs' : 'text-[#5E5A54]'
            }`}
          >
            <Puzzle className="w-3.5 h-3.5" />
            <span>Sentence Builder</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSpeechRate((r) => (r === 0.75 ? 1.0 : 0.75))}
          className="px-3 py-2.5 rounded-xl border border-[#E6E0D6] bg-white font-mono text-[11px] font-semibold text-[#161513] cursor-pointer"
        >
          {speechRate === 0.75 ? '0.75× Slow' : '1.0× Normal'}
        </button>
      </div>

      {mode === 'basics' && (
        <div className="space-y-3">
          {/* Hands-Free Walk Audio Loop */}
          <div className="rounded-2xl border border-[#2B5B4E]/30 bg-[#2B5B4E]/8 p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#161513]">
                Hands-Free Walk Loop ({activePack.nativeName})
              </div>
              <div className="text-[11px] text-[#2B5B4E]">
                Plays phrase → 2s repeat pause → meaning
              </div>
            </div>
            <button
              type="button"
              onClick={() => (walkPlaying ? stopWalkMode() : void startWalkMode())}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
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
              { id: 'all', label: 'All Cards' },
              { id: 'alphabet_numbers', label: 'Alphabet & Numbers' },
              { id: 'basics', label: 'Basics' },
              { id: 'travel', label: 'Travel & Café' },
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

          {/* Phrase & Alphabet Cards */}
          <div className="space-y-2.5">
            {filteredCards.map((card, idx) => {
              const isWalkActive = walkPlaying && idx === walkIndex;
              return (
                <div
                  key={card.id}
                  className={`rounded-2xl border p-4 space-y-2 transition ${
                    isWalkActive
                      ? 'border-[#2B5B4E] bg-[#2B5B4E]/5 shadow-xs'
                      : 'border-[#E6E0D6] bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="text-base font-semibold text-[#161513] leading-snug">
                        {card.nativeText}
                      </div>
                      <div className="text-xs font-mono text-[#D95D39]">{card.phonetic}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void speakOnDevice(card.nativeText, language, speechRate)}
                      className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#F4F0EA] hover:bg-[#E6E0D6] text-xs font-semibold text-[#161513] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#D95D39]" />
                      <span>Listen</span>
                    </button>
                  </div>
                  <div className="text-xs font-medium text-[#3E3B36]">{card.meaning}</div>
                  <div className="text-[11px] text-[#6B665E] bg-[#FAF8F5] rounded-xl px-2.5 py-1.5 border border-[#EFE9DF]">
                    Tip: {card.tip}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {mode === 'sentences' && currentDrill && (
        <div className="space-y-4">
          {/* Drill Progress Pills */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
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
              {deck.drills.length} mastered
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

            {/* Answer Tray */}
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

            {/* Available Shuffled Tiles */}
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
                <span>Hear Answer</span>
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
