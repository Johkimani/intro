import { getScenariosForLanguage, type PrepCard } from '@fluency/shared';
import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { getUserProfileById, requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { generatePrepCard, generateScorecard } from '../services/geminiService.js';

export const sessionsRouter = Router();

const createSessionSchema = z.discriminatedUnion('sessionMode', [
  z.object({
    sessionMode: z.literal('scenario'),
    scenarioId: z.string().min(1),
  }),
  z.object({
    sessionMode: z.literal('material'),
    materialId: z.string().uuid(),
    chunkId: z.string().uuid(),
    subMode: z.enum(['read_shadow', 'summarize_recall', 'debate_roleplay']),
  }),
]);

const addTurnSchema = z.object({
  role: z.enum(['user', 'coach']),
  transcript: z.string().min(1),
  durationMs: z.number().int().min(0).optional(),
});

sessionsRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT s.id, s.language, s.cefr_level, s.confidence_mode, s.session_mode, s.sub_mode,
              s.title, s.status, s.started_at, s.ended_at,
              sc.fluency_score, sc.wpm, sc.filler_count, sc.duration_seconds
       FROM sessions s
       LEFT JOIN scorecards sc ON sc.session_id = s.id
       WHERE s.user_id = $1
       ORDER BY s.started_at DESC
       LIMIT 30`,
      [req.userId]
    );
    res.json({ sessions: result.rows });
  } catch (err) {
    console.error('[sessions/list]', err);
    res.status(500).json({ error: 'Failed to list sessions' });
  }
});

sessionsRouter.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = createSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid session payload', details: parsed.error.flatten() });
    return;
  }

  try {
    const user = await getUserProfileById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (parsed.data.sessionMode === 'scenario') {
      const { scenarioId } = parsed.data;
      const scenarios = getScenariosForLanguage(user.targetLanguage);
      const scenario = scenarios.find((s) => s.id === scenarioId);
      if (!scenario) {
        res.status(404).json({ error: 'Scenario not found' });
        return;
      }

      const activeContext = `${scenario.openingContext}\nUser Goal: ${scenario.userGoal}`;
      const inserted = await pool.query(
        `INSERT INTO sessions (
           user_id, language, cefr_level, confidence_mode, session_mode, sub_mode,
           scenario_id, title, active_context, target_vocab
         )
         VALUES ($1, $2, $3, $4, 'scenario', 'scenario_roleplay', $5, $6, $7, $8)
         RETURNING *`,
        [
          user.id,
          user.targetLanguage,
          user.cefrLevel,
          user.confidenceMode,
          scenario.id,
          scenario.title,
          activeContext,
          JSON.stringify(scenario.targetVocab),
        ]
      );

      res.status(201).json({ session: inserted.rows[0] });
      return;
    }

    const chunkRes = await pool.query(
      `SELECT c.id, c.chapter_title, c.content, c.prep_card, m.id AS material_id, m.title AS material_title, m.language
       FROM material_chunks c
       JOIN materials m ON m.id = c.material_id
       WHERE c.id = $1 AND m.id = $2 AND m.user_id = $3`,
      [parsed.data.chunkId, parsed.data.materialId, user.id]
    );

    const row = chunkRes.rows[0];
    if (!row) {
      res.status(404).json({ error: 'Material chapter not found' });
      return;
    }

    let prepCard: PrepCard | null = row.prep_card;
    if (!prepCard) {
      prepCard = await generatePrepCard({
        language: row.language ?? user.targetLanguage,
        cefrLevel: user.cefrLevel,
        title: row.material_title,
        chapterTitle: row.chapter_title,
        chapterText: row.content,
      });
      await pool.query(`UPDATE material_chunks SET prep_card = $1 WHERE id = $2`, [
        JSON.stringify(prepCard),
        row.id,
      ]);
    }

    const targetVocab = prepCard.vocabulary.map((v) => v.term);
    const title = `${row.material_title} — ${row.chapter_title}`;
    const excerptContext = row.content.slice(0, 4500);

    const inserted = await pool.query(
      `INSERT INTO sessions (
         user_id, language, cefr_level, confidence_mode, session_mode, sub_mode,
         material_id, chunk_id, title, active_context, target_vocab
       )
       VALUES ($1, $2, $3, $4, 'material', $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        user.id,
        user.targetLanguage,
        user.cefrLevel,
        user.confidenceMode,
        parsed.data.subMode,
        row.material_id,
        row.id,
        title,
        excerptContext,
        JSON.stringify(targetVocab),
      ]
    );

    res.status(201).json({ session: inserted.rows[0] });
  } catch (err) {
    console.error('[sessions/create]', err);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

sessionsRouter.get('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const sessionRes = await pool.query(
      `SELECT * FROM sessions WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.userId]
    );
    const session = sessionRes.rows[0];
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    const turnsRes = await pool.query(
      `SELECT id, role, transcript, word_count, duration_ms, created_at
       FROM session_turns
       WHERE session_id = $1
       ORDER BY created_at ASC`,
      [session.id]
    );

    const scorecardRes = await pool.query(
      `SELECT id, wpm, total_user_words, duration_seconds, filler_count, fluency_score, data, created_at
       FROM scorecards
       WHERE session_id = $1`,
      [session.id]
    );

    res.json({
      session,
      turns: turnsRes.rows,
      scorecard: scorecardRes.rows[0]?.data ?? null,
    });
  } catch (err) {
    console.error('[sessions/get]', err);
    res.status(500).json({ error: 'Failed to load session' });
  }
});

sessionsRouter.post('/:id/turns', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = addTurnSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid turn payload' });
    return;
  }

  try {
    const ownCheck = await pool.query(
      `SELECT id FROM sessions WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.userId]
    );
    if (ownCheck.rows.length === 0) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    const wordCount = parsed.data.transcript.trim().split(/\s+/).filter(Boolean).length;
    const inserted = await pool.query(
      `INSERT INTO session_turns (session_id, role, transcript, word_count, duration_ms)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, role, transcript, word_count, duration_ms, created_at`,
      [req.params.id, parsed.data.role, parsed.data.transcript.trim(), wordCount, parsed.data.durationMs ?? 0]
    );

    res.status(201).json({ turn: inserted.rows[0] });
  } catch (err) {
    console.error('[sessions/turn]', err);
    res.status(500).json({ error: 'Failed to record turn' });
  }
});

sessionsRouter.post('/:id/scorecard', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const sessionRes = await pool.query(
      `SELECT * FROM sessions WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.userId]
    );
    const session = sessionRes.rows[0];
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    const existingScorecard = await pool.query(
      `SELECT data FROM scorecards WHERE session_id = $1`,
      [session.id]
    );
    if (existingScorecard.rows[0] && !req.body?.force) {
      res.json({ scorecard: existingScorecard.rows[0].data });
      return;
    }

    const endedAt = session.ended_at ? new Date(session.ended_at) : new Date();
    const startedAt = new Date(session.started_at);
    const elapsedSeconds = Math.max(
      15,
      Math.round((endedAt.getTime() - startedAt.getTime()) / 1000)
    );
    const durationSeconds = Number(req.body?.durationSeconds) || elapsedSeconds;

    await pool.query(
      `UPDATE sessions SET status = 'completed', ended_at = COALESCE(ended_at, now()) WHERE id = $1`,
      [session.id]
    );

    const turnsRes = await pool.query(
      `SELECT role, transcript, word_count FROM session_turns WHERE session_id = $1 ORDER BY created_at ASC`,
      [session.id]
    );

    const targetVocabList: string[] = Array.isArray(session.target_vocab)
      ? session.target_vocab
      : [];

    const scorecard = await generateScorecard({
      language: session.language,
      cefrLevel: session.cefr_level,
      confidenceMode: session.confidence_mode,
      sessionMode: session.session_mode,
      subMode: session.sub_mode,
      materialTitle: session.title,
      referenceText: session.sub_mode === 'read_shadow' ? session.active_context : undefined,
      targetVocabList,
      turns: turnsRes.rows.map((r) => ({
        role: r.role,
        transcript: r.transcript,
        wordCount: r.word_count,
      })),
      durationSeconds,
    });

    await pool.query(
      `INSERT INTO scorecards (session_id, user_id, wpm, total_user_words, duration_seconds, filler_count, fluency_score, data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (session_id) DO UPDATE SET
         wpm = EXCLUDED.wpm,
         total_user_words = EXCLUDED.total_user_words,
         duration_seconds = EXCLUDED.duration_seconds,
         filler_count = EXCLUDED.filler_count,
         fluency_score = EXCLUDED.fluency_score,
         data = EXCLUDED.data`,
      [
        session.id,
        req.userId,
        scorecard.wpm,
        scorecard.totalUserWords,
        scorecard.durationSeconds,
        scorecard.fillerCount,
        scorecard.fluencyScore,
        JSON.stringify(scorecard),
      ]
    );

    for (const pattern of scorecard.recurringPatterns) {
      const existingPattern = await pool.query(
        `SELECT id FROM mistake_logs WHERE user_id = $1 AND LOWER(pattern) = LOWER($2) LIMIT 1`,
        [req.userId, pattern.pattern]
      );

      if (existingPattern.rows[0]) {
        await pool.query(
          `UPDATE mistake_logs
           SET occurrences = occurrences + 1, example = $1, correction = $2, session_id = $3, last_seen_at = now()
           WHERE id = $4`,
          [pattern.example, pattern.correction, session.id, existingPattern.rows[0].id]
        );
      } else {
        await pool.query(
          `INSERT INTO mistake_logs (user_id, session_id, language, category, pattern, example, correction)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            req.userId,
            session.id,
            session.language,
            pattern.category,
            pattern.pattern,
            pattern.example,
            pattern.correction,
          ]
        );
      }
    }

    res.json({ scorecard });
  } catch (err) {
    console.error('[sessions/scorecard]', err);
    res.status(500).json({ error: 'Failed to generate scorecard' });
  }
});
