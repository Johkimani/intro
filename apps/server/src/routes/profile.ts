import {
  getLanguagePack,
  getScenariosForLanguage,
  listLanguagePacks,
  type CefrLevel,
  type LanguageCode,
} from '@fluency/shared';
import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { getUserProfileById, requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { generateVoicePreview } from '../services/geminiService.js';

export const profileRouter = Router();

const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(60).optional(),
  targetLanguage: z.enum(['en-US', 'fr-FR', 'ko-KR', 'ja-JP', 'nl-NL']).optional(),
  cefrLevel: z.enum(['A1-A2', 'B1-B2', 'C1-C2']).optional(),
  confidenceMode: z.enum(['gentle', 'balanced', 'strict']).optional(),
  preferredVoice: z.string().min(1).max(40).optional(),
});

profileRouter.get('/languages', (_req, res) => {
  res.json({ languages: listLanguagePacks() });
});

profileRouter.get('/voices/preview', requireAuth, async (req, res) => {
  const language = (req.query.language as LanguageCode | undefined) ?? 'en-US';
  const voice = String(req.query.voice ?? 'Kore').trim();
  try {
    const preview = await generateVoicePreview({ language, voice });
    res.json(preview);
  } catch (err) {
    console.error('[voices/preview]', err);
    res.status(500).json({ error: 'Failed to generate voice preview' });
  }
});

profileRouter.get('/scenarios', (req, res) => {
  const language = (req.query.language as LanguageCode | undefined) ?? 'en-US';
  const cefrLevel = req.query.cefrLevel as CefrLevel | undefined;
  const scenarios = getScenariosForLanguage(language, cefrLevel);
  res.json({ scenarios });
});

profileRouter.get('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await getUserProfileById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const mistakesRes = await pool.query(
      `SELECT id, language, category, pattern, example, correction, occurrences, last_seen_at
       FROM mistake_logs
       WHERE user_id = $1
       ORDER BY last_seen_at DESC
       LIMIT 15`,
      [req.userId]
    );

    res.json({ user, recurringMistakes: mistakesRes.rows });
  } catch (err) {
    console.error('[profile/get]', err);
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

profileRouter.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid calibration payload', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  if (data.targetLanguage && !getLanguagePack(data.targetLanguage).enabled) {
    res.status(400).json({
      error: `${data.targetLanguage} is not enabled yet. Active languages: en-US, fr-FR, ko-KR, ja-JP.`,
    });
    return;
  }

  try {
    if (data.displayName) {
      await pool.query(`UPDATE users SET display_name = $1 WHERE id = $2`, [
        data.displayName.trim(),
        req.userId,
      ]);
    }

    await pool.query(
      `INSERT INTO user_calibrations (user_id, target_language, cefr_level, confidence_mode, preferred_voice, updated_at)
       VALUES ($1, COALESCE($2, 'en-US'), COALESCE($3, 'B1-B2'), COALESCE($4, 'balanced'), COALESCE($5, 'Kore'), now())
       ON CONFLICT (user_id) DO UPDATE SET
         target_language = COALESCE($2, user_calibrations.target_language),
         cefr_level = COALESCE($3, user_calibrations.cefr_level),
         confidence_mode = COALESCE($4, user_calibrations.confidence_mode),
         preferred_voice = COALESCE($5, user_calibrations.preferred_voice),
         updated_at = now()`,
      [
        req.userId,
        data.targetLanguage ?? null,
        data.cefrLevel ?? null,
        data.confidenceMode ?? null,
        data.preferredVoice ?? null,
      ]
    );

    const user = await getUserProfileById(req.userId!);
    res.json({ user });
  } catch (err) {
    console.error('[profile/patch]', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

const toggleTopicSchema = z.object({
  completed: z.boolean().default(true),
  language: z.enum(['en-US', 'fr-FR', 'ko-KR', 'ja-JP', 'nl-NL']).optional(),
});

profileRouter.get('/progress', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT scenario_id FROM user_topic_progress WHERE user_id = $1 AND completed = true`,
      [req.userId]
    );
    res.json({ completedScenarioIds: result.rows.map((r) => r.scenario_id as string) });
  } catch (err) {
    console.error('[progress/get]', err);
    res.status(500).json({ error: 'Failed to load topic progress' });
  }
});

profileRouter.post('/progress/:scenarioId', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = toggleTopicSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid progress payload' });
    return;
  }

  const scenarioId = String(req.params.scenarioId || '').trim();
  if (!scenarioId) {
    res.status(400).json({ error: 'scenarioId is required' });
    return;
  }

  try {
    const user = await getUserProfileById(req.userId!);
    const language = parsed.data.language ?? user?.targetLanguage ?? 'en-US';

    if (parsed.data.completed) {
      await pool.query(
        `INSERT INTO user_topic_progress (user_id, language, scenario_id, completed, completed_at)
         VALUES ($1, $2, $3, true, now())
         ON CONFLICT (user_id, scenario_id) DO UPDATE SET
           completed = true,
           completed_at = now()`,
        [req.userId, language, scenarioId]
      );
    } else {
      await pool.query(
        `DELETE FROM user_topic_progress WHERE user_id = $1 AND scenario_id = $2`,
        [req.userId, scenarioId]
      );
    }

    const updated = await pool.query(
      `SELECT scenario_id FROM user_topic_progress WHERE user_id = $1 AND completed = true`,
      [req.userId]
    );
    res.json({ completedScenarioIds: updated.rows.map((r) => r.scenario_id as string) });
  } catch (err) {
    console.error('[progress/post]', err);
    res.status(500).json({ error: 'Failed to update topic progress' });
  }
});
