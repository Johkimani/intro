import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { UserProfile } from '@fluency/shared';
import { env } from '../config/env.js';
import { pool } from '../db/pool.js';

export interface AuthPayload {
  userId: string;
}

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

export function signAuthToken(userId: string): string {
  return jwt.sign({ userId } satisfies AuthPayload, env.jwtSecret, {
    expiresIn: '30d',
  });
}

export function verifyAuthToken(token: string): AuthPayload | null {
  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    return decoded?.userId ? decoded : null;
  } catch {
    return null;
  }
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }

  req.userId = payload.userId;
  next();
}

export async function getUserProfileById(userId: string): Promise<UserProfile | null> {
  const result = await pool.query(
    `SELECT u.id, u.email, u.display_name, u.is_guest,
            c.target_language, c.cefr_level, c.confidence_mode, c.preferred_voice
     FROM users u
     LEFT JOIN user_calibrations c ON c.user_id = u.id
     WHERE u.id = $1`,
    [userId]
  );

  const row = result.rows[0];
  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    isGuest: row.is_guest,
    targetLanguage: row.target_language ?? 'en-US',
    cefrLevel: row.cefr_level ?? 'B1-B2',
    confidenceMode: row.confidence_mode ?? 'balanced',
    preferredVoice: row.preferred_voice ?? 'Kore',
  };
}
