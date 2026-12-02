import type { ScorecardData } from '@fluency/shared';
import { AlertCircle, ArrowLeft, ChevronRight, History } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type MistakeLogItem, type SessionRecord } from '../lib/api';

interface HistoryViewProps {
  onOpenScorecard: (title: string, scorecard: ScorecardData) => void;
  onBack?: () => void;
}

export function HistoryView({ onOpenScorecard, onBack }: HistoryViewProps) {
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [mistakes, setMistakes] = useState<MistakeLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.listSessions(), api.getProfile()])
      .then(([sessRes, profRes]) => {
        setSessions(sessRes.sessions);
        setMistakes(profRes.recurringMistakes);
      })
      .finally(() => setLoading(false));
  }, []);

  async function openSession(sess: SessionRecord) {
    const detail = await api.getSession(sess.id);
    if (detail.scorecard) {
      onOpenScorecard(sess.title, detail.scorecard);
      return;
    }
    const generated = await api.generateScorecard(sess.id, 60);
    onOpenScorecard(sess.title, generated.scorecard);
  }

  if (loading) {
    return <div className="py-12 text-center text-xs text-[#6B665E]">Loading history...</div>;
  }

  return (
    <div className="space-y-6 pb-10">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E5A54] hover:text-[#161513] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Practice</span>
        </button>
      )}
      <div>
        <h2 className="text-xl font-semibold">Fluency Progress</h2>
        <p className="text-xs text-[#5E5A54] mt-0.5">
          Review past session scorecards and recurring patterns your coach tracks.
        </p>
      </div>

      {/* Recurring Mistake Tracker */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
          <AlertCircle className="w-3.5 h-3.5 text-[#D95D39]" />
          <span>Recurring Patterns to Watch</span>
        </div>
        {mistakes.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 text-xs text-[#6B665E]">
            Complete a speaking session to start tracking recurring grammar or phrasing patterns.
          </div>
        ) : (
          <div className="space-y-2">
            {mistakes.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-[#E6E0D6] bg-white p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase text-[#D95D39]">
                    {m.category}
                  </span>
                  <span className="text-[11px] font-mono text-[#6B665E]">
                    seen {m.occurrences}×
                  </span>
                </div>
                <div className="text-xs font-semibold">{m.pattern}</div>
                <div className="text-xs text-[#6B665E]">
                  “{m.example}” → <span className="text-[#2B5B4E] font-medium">“{m.correction}”</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Past Sessions */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
          <History className="w-3.5 h-3.5" />
          <span>Past Sessions</span>
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 text-xs text-[#6B665E]">
            No practice sessions yet. Start a scenario or upload reading material!
          </div>
        ) : (
          <div className="space-y-2">
            {sessions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => openSession(s)}
                className="w-full text-left rounded-2xl border border-[#E6E0D6] bg-white p-3.5 flex items-center justify-between gap-3 hover:border-[#C9C1B4] transition cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{s.title}</div>
                  <div className="text-[11px] font-mono text-[#6B665E] mt-0.5">
                    {s.cefr_level} · {s.confidence_mode}
                    {s.wpm ? ` · ${s.wpm} WPM` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {typeof s.fluency_score === 'number' && (
                    <span className="px-2.5 py-1 rounded-full bg-[#2B5B4E]/10 text-[#2B5B4E] font-mono text-xs font-semibold">
                      {s.fluency_score}
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-[#8C857B]" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
