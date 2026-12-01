import { Modality, type LiveServerMessage, type Session } from '@google/genai';
import { getLanguagePack, type LanguageCode } from '@fluency/shared';
import type { IncomingMessage } from 'node:http';
import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { env } from '../config/env.js';
import { pool } from '../db/pool.js';
import { getUserProfileById, verifyAuthToken } from '../middleware/auth.js';
import { getGeminiClient } from '../services/geminiService.js';

interface ClientWsMessage {
  type: 'audio' | 'audio_stream_end' | 'text' | 'end_session';
  data?: string;
  text?: string;
}

async function persistTurn(sessionId: string, role: 'user' | 'coach', rawText: string) {
  const transcript = rawText.replace(/\s+/g, ' ').trim();
  if (!transcript) return;
  const wordCount = transcript.split(/\s+/).filter(Boolean).length;
  await pool.query(
    `INSERT INTO session_turns (session_id, role, transcript, word_count)
     VALUES ($1, $2, $3, $4)`,
    [sessionId, role, transcript, wordCount]
  );
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

export function attachLiveCoachWebSocket(server: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req: IncomingMessage, socket, head) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    if (url.pathname !== '/ws/coach') {
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', async (clientWs: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    const token = url.searchParams.get('token') ?? '';
    const sessionId = url.searchParams.get('sessionId') ?? '';

    const auth = verifyAuthToken(token);
    if (!auth || !sessionId) {
      sendJson(clientWs, { type: 'error', message: 'Unauthorized WebSocket connection' });
      clientWs.close(4001, 'Unauthorized');
      return;
    }

    let liveSession: Session | null = null;
    let pendingUserTranscript = '';
    let pendingCoachTranscript = '';
    let greetingSent = false;
    let isClosing = false;
    let sessionLimitTimer: NodeJS.Timeout | null = null;

    if (env.maxSessionMinutes > 0) {
      sessionLimitTimer = setTimeout(() => {
        isClosing = true;
        sendJson(clientWs, {
          type: 'session_limit',
          message: `Session reached the ${env.maxSessionMinutes}-minute beta limit. Tap Finish to view your Scorecard!`,
        });
        try {
          liveSession?.close();
        } catch {
          // ignore
        }
      }, env.maxSessionMinutes * 60 * 1000);
    }

    const flushUserTranscript = async () => {
      const text = pendingUserTranscript.trim();
      pendingUserTranscript = '';
      if (text) {
        await persistTurn(sessionId, 'user', text);
        sendJson(clientWs, { type: 'turn_saved', role: 'user', text });
      }
    };

    const flushCoachTranscript = async () => {
      const text = pendingCoachTranscript.trim();
      pendingCoachTranscript = '';
      if (text) {
        await persistTurn(sessionId, 'coach', text);
        sendJson(clientWs, { type: 'turn_saved', role: 'coach', text });
      }
    };

    try {
      const [user, sessionRes, mistakesRes] = await Promise.all([
        getUserProfileById(auth.userId),
        pool.query(`SELECT * FROM sessions WHERE id = $1 AND user_id = $2`, [
          sessionId,
          auth.userId,
        ]),
        pool.query(
          `SELECT pattern, correction FROM mistake_logs
           WHERE user_id = $1 ORDER BY occurrences DESC, last_seen_at DESC LIMIT 3`,
          [auth.userId]
        ),
      ]);

      const session = sessionRes.rows[0];
      if (!user || !session) {
        sendJson(clientWs, { type: 'error', message: 'Session not found' });
        clientWs.close(4004, 'Session not found');
        return;
      }

      const langCode = (session.language as LanguageCode) || 'en-US';
      const pack = getLanguagePack(langCode);
      const targetVocabList: string[] = Array.isArray(session.target_vocab)
        ? session.target_vocab
        : [];
      const recurringMistakes = mistakesRes.rows.map(
        (m) => `${m.pattern} (prefer: "${m.correction}")`
      );

      const systemPrompt = pack.buildCoachSystemPrompt({
        cefrLevel: session.cefr_level,
        confidenceMode: session.confidence_mode,
        sessionMode: session.session_mode,
        subMode: session.sub_mode,
        materialTitle: session.title,
        activeChapterContext: session.active_context,
        targetVocabList,
        recurringMistakes,
      });

      const ai = getGeminiClient();
      if (!ai) {
        sendJson(clientWs, {
          type: 'ready',
          mode: 'demo_text',
          message:
            'GEMINI_API_KEY is not configured yet. Text demo mode is active — add your key in .env for real-time Gemini 3.8 Live voice.',
        });

        const demoGreeting = `Welcome! Let's practice "${session.title}". To kick us off, what stands out to you most about this topic so far?`;
        await persistTurn(sessionId, 'coach', demoGreeting);
        sendJson(clientWs, { type: 'output_transcription', text: demoGreeting, final: true });
        sendJson(clientWs, { type: 'turn_complete' });

        clientWs.on('message', async (raw) => {
          try {
            const msg = JSON.parse(raw.toString()) as ClientWsMessage;
            if (msg.type === 'text' && msg.text?.trim()) {
              await persistTurn(sessionId, 'user', msg.text);
              const reply = `That's a great point about "${msg.text.trim().slice(0, 48)}". Can you elaborate a bit more and try weaving in one of our target words (${targetVocabList.slice(0, 2).join(', ') || 'from the context'})?`;
              await persistTurn(sessionId, 'coach', reply);
              sendJson(clientWs, { type: 'output_transcription', text: reply, final: true });
              sendJson(clientWs, { type: 'turn_complete' });
            }
          } catch {
            // ignore malformed demo payloads
          }
        });
        return;
      }

      const triggerGreeting = () => {
        if (greetingSent || !liveSession) return;
        greetingSent = true;
        liveSession.sendRealtimeInput({
          text: 'Start the coaching session now. Greet me warmly and ask your opening question.',
        });
      };

      const queuedClientMessages: ClientWsMessage[] = [];

      clientWs.on('message', async (raw) => {
        let msg: ClientWsMessage;
        try {
          msg = JSON.parse(raw.toString()) as ClientWsMessage;
        } catch {
          return;
        }

        if (msg.type === 'end_session') {
          isClosing = true;
          await flushUserTranscript();
          await flushCoachTranscript();
          liveSession?.close();
          return;
        }

        if (!liveSession) {
          if (queuedClientMessages.length < 30) queuedClientMessages.push(msg);
          return;
        }

        if (msg.type === 'audio' && msg.data) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (msg.type === 'audio_stream_end') {
          liveSession.sendRealtimeInput({ audioStreamEnd: true });
        } else if (msg.type === 'text' && msg.text?.trim()) {
          await flushCoachTranscript();
          await persistTurn(sessionId, 'user', msg.text);
          sendJson(clientWs, { type: 'turn_saved', role: 'user', text: msg.text.trim() });
          liveSession.sendRealtimeInput({ text: msg.text.trim() });
        }
      });

      liveSession = await ai.live.connect({
        model: env.geminiLiveModel,
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: user.preferredVoice || pack.defaultVoiceName,
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            sendJson(clientWs, { type: 'ready', mode: 'live_audio', model: env.geminiLiveModel });
          },
          onmessage: async (response: LiveServerMessage) => {
            if (response.setupComplete) {
              sendJson(clientWs, { type: 'setup_complete' });
              triggerGreeting();
              while (queuedClientMessages.length > 0 && liveSession) {
                const queued = queuedClientMessages.shift()!;
                if (queued.type === 'audio' && queued.data) {
                  liveSession.sendRealtimeInput({
                    audio: { data: queued.data, mimeType: 'audio/pcm;rate=16000' },
                  });
                } else if (queued.type === 'text' && queued.text?.trim()) {
                  await persistTurn(sessionId, 'user', queued.text);
                  liveSession.sendRealtimeInput({ text: queued.text.trim() });
                }
              }
            }

            const content = response.serverContent;
            if (!content) return;

            if (content.inputTranscription?.text) {
              pendingUserTranscript += content.inputTranscription.text;
              sendJson(clientWs, {
                type: 'input_transcription',
                text: content.inputTranscription.text,
              });
            }

            if (content.modelTurn?.parts) {
              if (pendingUserTranscript.trim()) {
                await flushUserTranscript();
              }
              for (const part of content.modelTurn.parts) {
                if (part.inlineData?.data) {
                  sendJson(clientWs, {
                    type: 'audio',
                    data: part.inlineData.data,
                    mimeType: part.inlineData.mimeType ?? 'audio/pcm;rate=24000',
                  });
                }
              }
            }

            if (content.outputTranscription?.text) {
              if (pendingUserTranscript.trim()) {
                await flushUserTranscript();
              }
              pendingCoachTranscript += content.outputTranscription.text;
              sendJson(clientWs, {
                type: 'output_transcription',
                text: content.outputTranscription.text,
              });
            }

            if (content.interrupted) {
              await flushCoachTranscript();
              sendJson(clientWs, { type: 'interrupted' });
            }

            if (content.turnComplete) {
              await flushUserTranscript();
              await flushCoachTranscript();
              sendJson(clientWs, { type: 'turn_complete' });
            }
          },
          onerror: (err) => {
            console.error('[liveCoachProxy] Gemini Live error:', err);
            sendJson(clientWs, {
              type: 'error',
              message: err?.message || 'Gemini Live connection error',
            });
          },
          onclose: async () => {
            await flushUserTranscript();
            await flushCoachTranscript();
            if (!isClosing) {
              sendJson(clientWs, { type: 'live_closed' });
            }
          },
        },
      });

      // Fallback trigger if setupComplete didn't arrive separately
      setTimeout(() => {
        triggerGreeting();
      }, 600);
    } catch (err) {
      console.error('[liveCoachProxy] setup failed:', err);
      sendJson(clientWs, {
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to connect to Gemini Live',
      });
      clientWs.close(1011, 'Setup error');
    }

    clientWs.on('close', async () => {
      isClosing = true;
      if (sessionLimitTimer) clearTimeout(sessionLimitTimer);
      await flushUserTranscript();
      await flushCoachTranscript();
      try {
        liveSession?.close();
      } catch {
        // ignore close race
      }
    });
  });

  return wss;
}
