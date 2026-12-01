import cors from 'cors';
import express from 'express';
import http from 'node:http';
import { env, hasGeminiKey } from './config/env.js';
import { initDatabase, pool } from './db/pool.js';
import { authRouter } from './routes/auth.js';
import { materialsRouter } from './routes/materials.js';
import { profileRouter } from './routes/profile.js';
import { sessionsRouter } from './routes/sessions.js';
import { attachLiveCoachWebSocket } from './ws/liveCoachProxy.js';

const app = express();

app.use(
  cors({
    origin:
      env.corsOrigin === '*'
        ? true
        : env.corsOrigin.split(',').map((s) => s.trim().replace(/\/+$/, '')),
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      ok: true,
      database: 'connected',
      geminiConfigured: hasGeminiKey(),
      models: {
        live: env.geminiLiveModel,
        text: env.geminiTextModel,
        embedding: env.geminiEmbeddingModel,
      },
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      database: 'error',
      error: err instanceof Error ? err.message : 'DB connection failed',
    });
  }
});

app.use('/api/auth', authRouter);
app.use('/api', profileRouter);
app.use('/api/materials', materialsRouter);
app.use('/api/sessions', sessionsRouter);

const server = http.createServer(app);
attachLiveCoachWebSocket(server);

async function start() {
  try {
    await initDatabase();
    console.log('[server] PostgreSQL + pgvector schema initialized.');
  } catch (err) {
    console.error('[server] Database initialization warning:', err);
  }

  server.listen(env.port, () => {
    console.log(`[server] Lexis API & Live Coach WS listening on http://localhost:${env.port}`);
  });
}

start();
