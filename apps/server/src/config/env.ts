import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load workspace root .env first if present, then local .env
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl:
    process.env.DATABASE_URL ??
    'postgresql://coach:coach_dev_password@localhost:5433/fluency_coach',
  geminiApiKey: process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY ?? '',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-insecure-secret-change-me',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  betaInviteCode: (process.env.BETA_INVITE_CODE ?? '').trim(),
  maxMaterialsPerUser: Number(process.env.MAX_MATERIALS_PER_USER ?? 10),
  maxSessionMinutes: Number(process.env.MAX_SESSION_MINUTES ?? 15),
  geminiLiveModel: process.env.GEMINI_LIVE_MODEL ?? 'gemini-3.8-live',
  geminiTextModel: process.env.GEMINI_TEXT_MODEL ?? 'gemini-4-hydrogen',
  geminiTtsModel: process.env.GEMINI_TTS_MODEL ?? 'gemini-3.8-flash-lite-tts',
  geminiEmbeddingModel: process.env.GEMINI_EMBEDDING_MODEL ?? 'gemini-embedding-001',
};

export function hasGeminiKey(): boolean {
  return Boolean(env.geminiApiKey && env.geminiApiKey !== 'your_gemini_api_key_here');
}
