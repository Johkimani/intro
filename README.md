# Lexis — AI Language Fluency & Literature Discussion Coach

A mobile-first, PWA-ready voice fluency coach and reading companion built with React, Vite, Tailwind CSS, Node.js/Express, WebSockets, PostgreSQL (`pgvector`), and Google Gemini (`gemini-3.8-live` for low-latency bidirectional voice, `gemini-4-hydrogen` for structured Prep Cards & Scorecards, and `gemini-embedding-001` for chapter vector indexing).

## Architecture

- `packages/shared` (`@fluency/shared`): Language-modular registry with 4 core active languages (`en-US`, `fr-FR`, `ko-KR`, and anime-inspired `ja-JP`; `nl-NL` ready as a future config), CEFR rubrics, alphabet/numbers foundations, beginner pronunciation-to-storytelling progression, confidence mode rules (`gentle`, `balanced`, `strict`), curated scenarios, and prompt builders.
- `apps/server` (`@fluency/server`): Express REST API (JWT + Guest auth, calibration, `.pdf`/`.epub`/`.txt`/paste parsing & chunking, `pgvector` embeddings, Pre-Session Prep Cards, Post-Session Scorecards) + `/ws/coach` WebSocket proxy to Gemini Live API.
- `apps/web` (`@fluency/web`): Mobile-first React PWA with `AudioWorklet` 16kHz PCM mic capture, 24kHz gapless playback with barge-in interruption clearing, Push-to-Talk & text fallback, and Fluency Scorecards.

## Quick Start

1. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Add your `GEMINI_API_KEY` inside `.env`. (Without a key, the app still runs in offline text-demo fallback mode so you can explore the full UI.)

2. **Start PostgreSQL with `pgvector`:**
   ```bash
   docker compose up -d
   ```

3. **Install dependencies and build shared package:**
   ```bash
   npm install
   npm run build -w @fluency/shared
   ```

4. **Run both backend and frontend in dev mode:**
   ```bash
   npm run dev
   ```
   - Web PWA: http://localhost:5173
   - API & WS Server: http://localhost:4000

## Deploying for Friends (Supabase + Render + Vercel)

1. **Supabase (PostgreSQL + `pgvector`):**
   - Create a free project at https://supabase.com/dashboard.
   - Go to **Database → Extensions**, search **`vector`**, and click **Enable**.
   - Click **Connect** at the top of your dashboard, choose **Method: Session Pooler** (port `5432`, IPv4-compatible), and copy the URI (replace `[YOUR-PASSWORD]` with your DB password).
2. **Render (Backend API + WebSockets):**
   - Push `intro/` to GitHub and create a **Web Service** on https://render.com (or use `render.yaml`).
   - Build Command: `npm install && npm run build -w @fluency/shared && npm run build -w @fluency/server`
   - Start Command: `npm run start -w @fluency/server`
   - Set env vars: `DATABASE_URL` (Supabase Session Pooler URI), `GEMINI_API_KEY`, `JWT_SECRET`, `CORS_ORIGIN` (your Vercel URL), and optionally `BETA_INVITE_CODE`.
3. **Vercel (Frontend PWA):**
   - Import the same repo on https://vercel.com (uses `vercel.json`).
   - Add env vars:
     - `VITE_API_URL=https://<your-render-service>.onrender.com`
     - `VITE_WS_URL=wss://<your-render-service>.onrender.com`
   - Deploy and update `CORS_ORIGIN` on Render to match your exact `https://...vercel.app` URL.
