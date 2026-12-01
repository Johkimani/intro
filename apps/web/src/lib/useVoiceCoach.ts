import { useCallback, useEffect, useRef, useState } from 'react';
import { buildCoachWsUrl } from './api';
import { arrayBufferToBase64, PcmAudioPlayer } from './audioPlayer';

export interface CaptionTurn {
  id: string;
  role: 'user' | 'coach';
  text: string;
  final: boolean;
}

export type MicMode = 'hands_free' | 'push_to_talk';

export function useVoiceCoach(sessionId: string, targetVocab: string[]) {
  const [status, setStatus] = useState<'connecting' | 'ready' | 'error' | 'closed'>('connecting');
  const [engineMode, setEngineMode] = useState<'live_audio' | 'demo_text'>('live_audio');
  const [statusNote, setStatusNote] = useState<string>('');
  const [micActive, setMicActive] = useState(false);
  const [micMode, setMicMode] = useState<MicMode>('hands_free');
  const [pttPressed, setPttPressed] = useState(false);
  const [micRms, setMicRms] = useState(0);
  const [coachSpeaking, setCoachSpeaking] = useState(false);
  const [turns, setTurns] = useState<CaptionTurn[]>([]);
  const [usedVocab, setUsedVocab] = useState<string[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const playerRef = useRef<PcmAudioPlayer | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const micActiveRef = useRef(false);
  const micModeRef = useRef<MicMode>('hands_free');
  const pttPressedRef = useRef(false);

  micModeRef.current = micMode;
  pttPressedRef.current = pttPressed;

  const trackVocabFromText = useCallback(
    (text: string) => {
      if (!targetVocab.length) return;
      const lower = text.toLowerCase();
      setUsedVocab((prev) => {
        const next = new Set(prev);
        for (const word of targetVocab) {
          if (lower.includes(word.toLowerCase())) {
            next.add(word);
          }
        }
        return Array.from(next);
      });
    },
    [targetVocab]
  );

  const appendStreamingText = useCallback(
    (role: 'user' | 'coach', chunk: string, isFinal = false) => {
      if (!chunk) return;
      if (role === 'user') trackVocabFromText(chunk);

      setTurns((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === role && !last.final) {
          const updated = [...prev];
          const combined = last.text + (last.text.endsWith(' ') || chunk.startsWith(' ') ? '' : '') + chunk;
          updated[updated.length - 1] = {
            ...last,
            text: combined,
            final: isFinal,
          };
          if (role === 'user') trackVocabFromText(combined);
          return updated;
        }
        return [
          ...prev,
          {
            id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role,
            text: chunk.trimStart(),
            final: isFinal,
          },
        ];
      });
    },
    [trackVocabFromText]
  );

  const finalizeActiveTurns = useCallback(() => {
    setTurns((prev) => prev.map((t) => (t.final ? t : { ...t, final: true })));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const player = new PcmAudioPlayer((speaking) => setCoachSpeaking(speaking));
    playerRef.current = player;

    const ws = new WebSocket(buildCoachWsUrl(sessionId));
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'ready') {
          setStatus('ready');
          setEngineMode(msg.mode === 'demo_text' ? 'demo_text' : 'live_audio');
          if (msg.message) setStatusNote(msg.message);
        } else if (msg.type === 'audio' && msg.data) {
          player.enqueueBase64Pcm24k(msg.data);
        } else if (msg.type === 'input_transcription' && msg.text) {
          appendStreamingText('user', msg.text);
        } else if (msg.type === 'output_transcription' && msg.text) {
          appendStreamingText('coach', msg.text, Boolean(msg.final));
        } else if (msg.type === 'interrupted') {
          player.clear();
          finalizeActiveTurns();
        } else if (msg.type === 'turn_complete') {
          finalizeActiveTurns();
        } else if (msg.type === 'error') {
          setStatus('error');
          setStatusNote(msg.message || 'Voice connection error');
        } else if (msg.type === 'session_limit') {
          setStatus('closed');
          setStatusNote(msg.message || 'Session time limit reached.');
        } else if (msg.type === 'live_closed') {
          setStatus('closed');
        }
      } catch {
        // ignore invalid json
      }
    };

    ws.onerror = () => {
      setStatus('error');
      setStatusNote('WebSocket connection failed. Ensure the API server is running.');
    };

    ws.onclose = () => {
      setStatus((prev) => (prev === 'error' ? prev : 'closed'));
    };

    return () => {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'end_session' }));
        }
        ws.close();
      } catch {
        // ignore
      }
      void player.close();
    };
  }, [sessionId, appendStreamingText, finalizeActiveTurns]);

  const stopMic = useCallback(async () => {
    micActiveRef.current = false;
    setMicActive(false);
    setMicRms(0);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'audio_stream_end' }));
    }
    workletNodeRef.current?.disconnect();
    workletNodeRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current) {
      await audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const startMic = useCallback(async () => {
    if (micActiveRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      await audioCtx.audioWorklet.addModule('/pcm-processor.worklet.js');

      const source = audioCtx.createMediaStreamSource(stream);
      const workletNode = new AudioWorkletNode(audioCtx, 'pcm16-downsample-processor');
      workletNodeRef.current = workletNode;

      workletNode.port.onmessage = (e) => {
        if (e.data?.type !== 'audio') return;
        const shouldTransmit =
          micModeRef.current === 'hands_free' || pttPressedRef.current;

        setMicRms(shouldTransmit ? e.data.rms : 0);

        if (shouldTransmit && wsRef.current?.readyState === WebSocket.OPEN) {
          const base64 = arrayBufferToBase64(e.data.pcmBuffer);
          wsRef.current.send(JSON.stringify({ type: 'audio', data: base64 }));
        }
      };

      // Route through a muted gain node so AudioWorklet stays alive without speaker feedback
      const silentGain = audioCtx.createGain();
      silentGain.gain.value = 0;
      source.connect(workletNode);
      workletNode.connect(silentGain);
      silentGain.connect(audioCtx.destination);

      micActiveRef.current = true;
      setMicActive(true);
    } catch (err) {
      setStatusNote(
        err instanceof Error ? err.message : 'Microphone permission denied. You can still type below.'
      );
    }
  }, []);

  useEffect(() => {
    return () => {
      void stopMic();
    };
  }, [stopMic]);

  const sendTextTurn = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || wsRef.current?.readyState !== WebSocket.OPEN) return;
      finalizeActiveTurns();
      trackVocabFromText(trimmed);
      setTurns((prev) => [
        ...prev,
        { id: `user-${Date.now()}`, role: 'user', text: trimmed, final: true },
      ]);
      wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
    },
    [finalizeActiveTurns, trackVocabFromText]
  );

  const handlePttStart = useCallback(async () => {
    if (!micActiveRef.current) {
      await startMic();
    }
    setPttPressed(true);
  }, [startMic]);

  const handlePttEnd = useCallback(() => {
    setPttPressed(false);
    setMicRms(0);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'audio_stream_end' }));
    }
  }, []);

  const endSessionStream = useCallback(async () => {
    await stopMic();
    playerRef.current?.clear();
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'end_session' }));
      wsRef.current.close();
    }
  }, [stopMic]);

  return {
    status,
    engineMode,
    statusNote,
    micActive,
    micMode,
    setMicMode,
    pttPressed,
    micRms,
    coachSpeaking,
    turns,
    usedVocab,
    elapsedSeconds,
    startMic,
    stopMic,
    sendTextTurn,
    handlePttStart,
    handlePttEnd,
    endSessionStream,
  };
}
