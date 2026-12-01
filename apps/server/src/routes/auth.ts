import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { pool } from '../db/pool.js';
import {
  getUserProfileById,
  requireAuth,
  signAuthToken,
  verifyAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.js';

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  displayName: z.string().min(1).max(60),
  inviteCode: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function isInviteValid(provided?: string): boolean {
  if (!env.betaInviteCode) return true;
  return (provided ?? '').trim() === env.betaInviteCode;
}

authRouter.get('/config', (_req, res) => {
  res.json({ inviteRequired: Boolean(env.betaInviteCode) });
});

authRouter.post('/guest', async (req, res) => {
  if (!isInviteValid(req.body?.inviteCode)) {
    res.status(403).json({ error: 'Valid beta invite code required' });
    return;
  }

  try {
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const userRes = await pool.query(
      `INSERT INTO users (display_name, is_guest)
       VALUES ($1, true)
       RETURNING id`,
      [`Guest Speaker ${suffix}`]
    );
    const userId = userRes.rows[0].id as string;

    await pool.query(
      `INSERT INTO user_calibrations (user_id, target_language, cefr_level, confidence_mode, preferred_voice)
       VALUES ($1, 'en-US', 'B1-B2', 'balanced', 'Kore')`,
      [userId]
    );

    const user = await getUserProfileById(userId);
    const token = signAuthToken(userId);
    res.status(201).json({ token, user });
  } catch (err) {
    console.error('[auth/guest]', err);
    res.status(500).json({ error: 'Failed to create guest session' });
  }
});

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration fields', details: parsed.error.flatten() });
    return;
  }

  const { email, password, displayName, inviteCode } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const existing = await pool.query(`SELECT id FROM users WHERE email = $1`, [normalizedEmail]);
    if (existing.rows.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // If caller currently holds a guest JWT, upgrade that guest profile so their library is preserved
    const authHeader = req.headers.authorization;
    const rawToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const tokenPayload = rawToken ? verifyAuthToken(rawToken) : null;

    let userId: string | null = null;
    if (tokenPayload) {
      const guestCheck = await pool.query(
        `SELECT id, is_guest FROM users WHERE id = $1`,
        [tokenPayload.userId]
      );
      if (guestCheck.rows[0]?.is_guest) {
        await pool.query(
          `UPDATE users
           SET email = $1, password_hash = $2, display_name = $3, is_guest = false
           WHERE id = $4`,
          [normalizedEmail, passwordHash, displayName.trim(), tokenPayload.userId]
        );
        userId = tokenPayload.userId;
      }
    }

    if (!userId && !isInviteValid(inviteCode)) {
      res.status(403).json({ error: 'Valid beta invite code required' });
      return;
    }

    if (!userId) {
      const created = await pool.query(
        `INSERT INTO users (email, password_hash, display_name, is_guest)
         VALUES ($1, $2, $3, false)
         RETURNING id`,
        [normalizedEmail, passwordHash, displayName.trim()]
      );
      userId = created.rows[0].id as string;
      await pool.query(
        `INSERT INTO user_calibrations (user_id) VALUES ($1)`,
        [userId]
      );
    }

    const user = await getUserProfileById(userId);
    const token = signAuthToken(userId);
    res.status(201).json({ token, user });
  } catch (err) {
    console.error('[auth/register]', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid login credentials' });
    return;
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();

  try {
    const result = await pool.query(
      `SELECT id, password_hash FROM users WHERE email = $1`,
      [normalizedEmail]
    );
    const row = result.rows[0];
    if (!row || !row.password_hash) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const valid = await bcrypt.compare(parsed.data.password, row.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const user = await getUserProfileById(row.id);
    const token = signAuthToken(row.id);
    res.json({ token, user });
  } catch (err) {
    console.error('[auth/login]', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await getUserProfileById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user });
  } catch (err) {
    console.error('[auth/me]', err);
    res.status(500).json({ error: 'Failed to load profile' });
  }
});
