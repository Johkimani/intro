import type { LanguageCode, ScorecardData } from '@fluency/shared';
import { ArrowLeft, ArrowUpRight, Award, CheckCircle2, Clock, Gauge, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api';

interface ScorecardViewProps {
  title: string;
  scorecard: ScorecardData;
  scenarioId?: string | null;
  language?: LanguageCode;
  onBack: () => void;
}

export function ScorecardView({
  title,
  scorecard,
  scenarioId,
  language,
  onBack,
}: ScorecardViewProps) {
  const fillerEntries = Object.entries(scorecard.fillerBreakdown || {});
  const [topicCompleted, setTopicCompleted] = useState(false);
  const [savingComplete, setSavingComplete] = useState(false);

  async function handleMarkTopicDone() {
    if (!scenarioId || topicCompleted) return;
    setSavingComplete(true);
    try {
      await api.setTopicCompleted(scenarioId, true, language);
      setTopicCompleted(true);
    } finally {
      setSavingComplete(false);
    }
  }

  return (
    <div className="space-y-5 pb-10">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E5A54] hover:text-[#161513] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Practice</span>
        </button>

        {scenarioId && (
          <button
            type="button"
            onClick={handleMarkTopicDone}
            disabled={savingComplete || topicCompleted}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              topicCompleted
                ? 'bg-[#2B5B4E] text-white'
                : 'bg-[#2B5B4E]/12 text-[#2B5B4E] hover:bg-[#2B5B4E]/20'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {topicCompleted
                ? 'Topic Completed'
                : savingComplete
                  ? 'Saving...'
                  : 'Mark Topic Complete'}
            </span>
          </button>
        )}
      </div>

      <div className="rounded-3xl bg-[#161513] text-[#FAF8F5] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#D95D39]">
              Post-Session Fluency Scorecard
            </div>
            <h2 className="text-xl font-semibold mt-1 leading-snug">{title}</h2>
          </div>
          <div className="shrink-0 w-16 h-16 rounded-2xl bg-[#D95D39]/20 border border-[#D95D39]/40 flex flex-col items-center justify-center">
            <span className="text-2xl font-mono font-semibold text-white">
              {scorecard.fluencyScore}
            </span>
            <span className="text-[9px] uppercase tracking-wider text-[#E6E0D6]">Score</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 mt-5">
          <div className="rounded-2xl bg-white/8 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[#C9C1B4]">
              <Gauge className="w-3.5 h-3.5 text-[#D95D39]" />
              <span>Pace</span>
            </div>
            <div className="text-lg font-mono font-semibold mt-1">{scorecard.wpm} WPM</div>
          </div>
          <div className="rounded-2xl bg-white/8 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[#C9C1B4]">
              <Clock className="w-3.5 h-3.5 text-[#D95D39]" />
              <span>Duration</span>
            </div>
            <div className="text-lg font-mono font-semibold mt-1">
              {Math.floor(scorecard.durationSeconds / 60)}m {scorecard.durationSeconds % 60}s
            </div>
          </div>
          <div className="rounded-2xl bg-white/8 p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[#C9C1B4]">
              <Sparkles className="w-3.5 h-3.5 text-[#D95D39]" />
              <span>Fillers</span>
            </div>
            <div className="text-lg font-mono font-semibold mt-1">{scorecard.fillerCount}</div>
          </div>
        </div>
      </div>

      {typeof scorecard.pronunciationAccuracy === 'number' && (
        <section className="rounded-2xl border border-[#E6E0D6] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
                Pronunciation Accuracy
              </h3>
              <p className="text-[11px] text-[#6B665E] mt-1">
                Based on recognized words compared with the reference passage.
              </p>
            </div>
            <div className="rounded-xl bg-[#2B5B4E]/10 px-3 py-2 text-lg font-mono font-semibold text-[#2B5B4E]">
              {scorecard.pronunciationAccuracy}%
            </div>
          </div>

          {(scorecard.pronunciationMissedWords?.length ?? 0) > 0 && (
            <div>
              <div className="text-[11px] font-semibold text-[#5E5A54] mb-1.5">
                Words to rehearse
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(scorecard.pronunciationMissedWords ?? []).map((word) => (
                  <span
                    key={word}
                    className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-mono text-amber-900"
                  >
                    {word}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Filler Breakdown */}
      {fillerEntries.length > 0 && (
        <section className="rounded-2xl border border-[#E6E0D6] bg-white p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#5E5A54] mb-2.5">
            Filler &amp; Hesitation Tracker
          </h3>
          <div className="flex flex-wrap gap-2">
            {fillerEntries.map(([word, count]) => (
              <span
                key={word}
                className="px-3 py-1 rounded-full bg-[#F4F0EA] text-xs font-mono text-[#161513]"
              >
                “{word}” × {count}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Native Speaker Upgrades */}
      <section className="rounded-2xl border border-[#E6E0D6] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
            Top Native Speaker Upgrades
          </h3>
          <ArrowUpRight className="w-4 h-4 text-[#D95D39]" />
        </div>

        {scorecard.phraseUpgrades.length === 0 ? (
          <p className="text-xs text-[#6B665E]">
            No awkward phrasing flagged in this session—keep building momentum!
          </p>
        ) : (
          <div className="space-y-3">
            {scorecard.phraseUpgrades.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#EFE9DF] bg-[#FAF8F5] p-3.5 space-y-1.5"
              >
                <div className="text-xs text-[#7A746C] line-through">“{item.original}”</div>
                <div className="text-sm font-semibold text-[#2B5B4E]">→ “{item.upgrade}”</div>
                <div className="text-xs text-[#5E5A54]">{item.reason}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Target Vocabulary Mastery */}
      <section className="rounded-2xl border border-[#E6E0D6] bg-white p-4 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
          Target Vocabulary Used
        </h3>
        <div className="flex flex-wrap gap-2">
          {scorecard.targetVocabUsed.map((word) => (
            <span
              key={word}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#2B5B4E]/12 text-[#2B5B4E] text-xs font-medium"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {word}
            </span>
          ))}
          {scorecard.targetVocabMissed.map((word) => (
            <span
              key={word}
              className="px-3 py-1 rounded-full bg-[#F4F0EA] text-[#7A746C] text-xs"
            >
              {word}
            </span>
          ))}
        </div>
      </section>

      {/* Strengths & Next Focus */}
      <section className="rounded-2xl border border-[#E6E0D6] bg-white p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
          <Award className="w-4 h-4 text-[#D95D39]" />
          <span>Highlights &amp; Next Focus</span>
        </div>
        <ul className="space-y-1.5 text-sm text-[#161513]">
          {scorecard.strengths.map((s, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-[#2B5B4E] font-bold">•</span>
              <span>{s}</span>
            </li>
          ))}
        </ul>
        <div className="rounded-xl bg-[#D95D39]/8 border border-[#D95D39]/20 p-3 text-xs text-[#161513]">
          <span className="font-semibold text-[#D95D39]">Next session goal: </span>
          {scorecard.nextFocus}
        </div>
      </section>
    </div>
  );
}
