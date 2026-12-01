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

export const profileRouter = Router();

const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(60).optional(),
  targetLanguage: z.enum(['en-US', 'fr-FR', 'ko-KR', 'nl-NL']).optional(),
  cefrLevel: z.enum(['A1-A2', 'B1-B2', 'C1-C2']).optional(),
  confidenceMode: z.enum(['gentle', 'balanced', 'strict']).optional(),
  preferredVoice: z.string().min(1).max(40).optional(),
});

profileRouter.get('/languages', (_req, res) => {
  res.json({ languages: listLanguagePacks() });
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
      error: `${data.targetLanguage} is not enabled yet. Active languages: en-US, fr-FR, ko-KR.`,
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
