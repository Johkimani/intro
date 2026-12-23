import { GoogleGenAI } from '@google/genai';
import {
  getLanguagePack,
  type CefrLevel,
  type ConfidenceMode,
  type LanguageCode,
  type PracticeSubMode,
  type PrepCard,
  type ScorecardData,
  type SessionMode,
} from '@fluency/shared';
import { z } from 'zod';
import { env, hasGeminiKey } from '../config/env.js';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI | null {
  if (!hasGeminiKey()) return null;
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: env.geminiApiKey,
      httpOptions: { apiVersion: 'v1beta' },
    });
  }
  return cachedClient;
}

const prepCardSchema = z.object({
  summary: z.string(),
  vocabulary: z
    .array(
      z.object({
        term: z.string(),
        partOfSpeech: z.string(),
        definition: z.string(),
        exampleFromContext: z.string(),
      })
    )
    .min(3)
    .max(8),
  discussionQuestions: z.array(z.string()).min(2).max(4),
});

const prepCardJsonSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: 'Concise 2-3 sentence summary of the excerpt.' },
    vocabulary: {
      type: 'array',
      description: '5 to 8 key vocabulary words or idioms from the excerpt.',
      items: {
        type: 'object',
        properties: {
          term: { type: 'string' },
          partOfSpeech: { type: 'string' },
          definition: { type: 'string' },
          exampleFromContext: { type: 'string' },
        },
        required: ['term', 'partOfSpeech', 'definition', 'exampleFromContext'],
      },
    },
    discussionQuestions: {
      type: 'array',
      description: '3 open-ended discussion questions grounded in the excerpt.',
      items: { type: 'string' },
    },
  },
  required: ['summary', 'vocabulary', 'discussionQuestions'],
};

const scorecardAiSchema = z.object({
  fluencyScore: z.number().int().min(0).max(100),
  targetVocabUsed: z.array(z.string()),
  targetVocabMissed: z.array(z.string()),
  phraseUpgrades: z
    .array(
      z.object({
        original: z.string(),
        upgrade: z.string(),
        reason: z.string(),
      })
    )
    .max(3),
  strengths: z.array(z.string()).min(1).max(4),
  nextFocus: z.string(),
  recurringPatterns: z
    .array(
      z.object({
        category: z.string(),
        pattern: z.string(),
        example: z.string(),
        correction: z.string(),
      })
    )
    .max(3),
});

const scorecardAiJsonSchema = {
  type: 'object',
  properties: {
    fluencyScore: { type: 'integer', description: 'Overall fluency score from 0 to 100.' },
    targetVocabUsed: { type: 'array', items: { type: 'string' } },
    targetVocabMissed: { type: 'array', items: { type: 'string' } },
    phraseUpgrades: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          original: { type: 'string' },
          upgrade: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['original', 'upgrade', 'reason'],
      },
    },
    strengths: { type: 'array', items: { type: 'string' } },
    nextFocus: { type: 'string' },
    recurringPatterns: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          pattern: { type: 'string' },
          example: { type: 'string' },
          correction: { type: 'string' },
        },
        required: ['category', 'pattern', 'example', 'correction'],
      },
    },
  },
  required: [
    'fluencyScore',
    'targetVocabUsed',
    'targetVocabMissed',
    'phraseUpgrades',
    'strengths',
    'nextFocus',
    'recurringPatterns',
  ],
};

const VOICE_PREVIEW_SAMPLES: Record<LanguageCode, string> = {
  'en-US': "Hi there! I'm your English fluency coach. Let's speak naturally together!",
  'fr-FR': 'Bonjour ! Je suis ton coach de français. On y va doucement, à ton rythme !',
  'ko-KR': '안녕하세요! 저는 한국어 코치예요. 천천히 함께 연습해 봐요!',
  'ja-JP': 'こんにちは！日本語コーチです。アニメみたいに楽しく話しましょう！',
  'nl-NL': 'Hallo! Ik ben je taalcoach. Laten we samen oefenen!',
};

const voicePreviewCache = new Map<
  string,
  { audioBase64: string; mimeType: string; sampleText: string }
>();

export async function generateVoicePreview(params: {
  language: LanguageCode;
  voice: string;
}): Promise<{ audioBase64: string | null; mimeType: string; sampleText: string }> {
  const sampleText = VOICE_PREVIEW_SAMPLES[params.language] ?? VOICE_PREVIEW_SAMPLES['en-US'];
  const allowedVoices = new Set(['Kore', 'Puck', 'Charon', 'Aoede']);
  const safeVoice = allowedVoices.has(params.voice) ? params.voice : 'Kore';
  const cacheKey = `${params.language}:${safeVoice}`;

  const cached = voicePreviewCache.get(cacheKey);
  if (cached) return cached;

  const ai = getGeminiClient();
  if (!ai) {
    return { audioBase64: null, mimeType: 'audio/wav', sampleText };
  }

  try {
    const interaction = await ai.interactions.create({
      model: env.geminiTtsModel,
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'text',
              text: sampleText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: 'warm, friendly, and clear language tutor',
                },
              ],
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ voice: safeVoice }],
      },
    });

    const audio = interaction.output_audio;
    if (audio?.data) {
      const result = {
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        sampleText,
      };
      voicePreviewCache.set(cacheKey, result);
      return result;
    }
  } catch (err) {
    console.warn('[geminiService] generateVoicePreview fallback triggered:', err);
  }

  return { audioBase64: null, mimeType: 'audio/wav', sampleText };
}

export async function embedText(text: string): Promise<number[] | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  try {
    const res = await ai.models.embedContent({
      model: env.geminiEmbeddingModel,
      contents: text.slice(0, 6000),
      config: {
        outputDimensionality: 768,
      },
    });
    const values = res.embeddings?.[0]?.values;
    return Array.isArray(values) && values.length === 768 ? values : null;
  } catch (err) {
    console.warn('[geminiService] embedText failed, continuing without vector:', err);
    return null;
  }
}

export interface TranslatedMaterialResult {
  sourceLanguage: LanguageCode | 'auto';
  translatedText: string;
}

export async function translateMaterialForLearner(params: {
  text: string;
  targetLanguage: LanguageCode;
  cefrLevel: CefrLevel;
  sourceLanguage?: LanguageCode;
}): Promise<TranslatedMaterialResult> {
  const sourceText = params.text.trim().slice(0, 12000);
  if (!sourceText) return { sourceLanguage: 'auto', translatedText: '' };

  const ai = getGeminiClient();
  if (!ai) {
    return {
      sourceLanguage: params.sourceLanguage ?? 'auto',
      translatedText: params.sourceLanguage === params.targetLanguage ? sourceText : sourceText,
    };
  }

  const pack = getLanguagePack(params.targetLanguage);
  const sourceHint = params.sourceLanguage
    ? `The source language is ${params.sourceLanguage}.`
    : 'Detect the source language automatically.';

  try {
    const interaction = await ai.interactions.create({
      model: env.geminiTextModel,
      input:
        `Translate a reading passage for a ${params.cefrLevel} learner of ${pack.nativeName} (${params.targetLanguage}).\n` +
        `${sourceHint}\n` +
        'Preserve paragraph breaks and the meaning of the story. Use natural, age-appropriate, learner-friendly language.\n' +
        'Do not add explanations inside the translated passage.\n' +
        'Return JSON with exactly these fields: {"sourceLanguage":"en-US|fr-FR|ko-KR|ja-JP|nl-NL|unknown","translatedText":"..."}.\n\n' +
        `PASSAGE:\n${sourceText}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
    });

    if (interaction.output_text) {
      const parsed = JSON.parse(interaction.output_text) as {
        sourceLanguage?: string;
        translatedText?: string;
      };
      const allowedSource = ['en-US', 'fr-FR', 'ko-KR', 'ja-JP', 'nl-NL'].includes(parsed.sourceLanguage ?? '')
        ? (parsed.sourceLanguage as LanguageCode)
        : 'auto';
      if (parsed.translatedText?.trim()) {
        return { sourceLanguage: allowedSource, translatedText: parsed.translatedText.trim() };
      }
    }
  } catch (err) {
    console.warn('[geminiService] translateMaterialForLearner fallback triggered:', err);
  }

  return {
    sourceLanguage: params.sourceLanguage ?? 'auto',
    translatedText: sourceText,
  };
}

export async function generatePrepCard(params: {
  language: LanguageCode;
  cefrLevel: CefrLevel;
  title: string;
  chapterTitle: string;
  chapterText: string;
}): Promise<PrepCard> {
  const pack = getLanguagePack(params.language);
  const ai = getGeminiClient();

  if (ai) {
    try {
      const prompt = pack.buildPrepCardPrompt({
        title: params.title,
        chapterTitle: params.chapterTitle,
        chapterText: params.chapterText.slice(0, 10000),
        cefrLevel: params.cefrLevel,
      });

      const interaction = await ai.interactions.create({
        model: env.geminiTextModel,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: prepCardJsonSchema,
        },
      });

      if (interaction.output_text) {
        const parsed = prepCardSchema.parse(JSON.parse(interaction.output_text));
        return parsed;
      }
    } catch (err) {
      console.warn('[geminiService] generatePrepCard fallback triggered:', err);
    }
  }

  // Deterministic fallback when API key is absent or offline
  const sentences = params.chapterText
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
  const words = Array.from(
    new Set((params.chapterText.toLowerCase().match(/\p{L}{4,}/gu) ?? []).slice(0, 6))
  );

  return {
    summary:
      sentences.slice(0, 2).join(' ') ||
      `Excerpt from ${params.title} (${params.chapterTitle}).`,
    vocabulary: (words.length >= 3 ? words : ['perspective', 'narrative', 'elaborate', 'context']).map(
      (term) => ({
        term,
        partOfSpeech: 'noun/verb',
        definition: `Key term appearing in ${params.chapterTitle}.`,
        exampleFromContext:
          sentences.find((s) => s.toLowerCase().includes(term)) ??
          sentences[0] ??
          params.chapterText.slice(0, 120),
      })
    ),
    discussionQuestions: [
      `What stood out most to you in "${params.chapterTitle}"?`,
      'How would you explain the central idea of this passage in your own words?',
      'Do you agree with the perspective presented here? Why or why not?',
    ],
  };
}

function countSpokenWords(text: string, language: LanguageCode): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  if (language === 'ja-JP') {
    const segmenter = new Intl.Segmenter('ja', { granularity: 'word' });
    const count = Array.from(segmenter.segment(trimmed)).filter((s) => s.isWordLike).length;
    return count || trimmed.split(/\s+/).length;
  }
  return trimmed.split(/\s+/).length;
}

export function computeSpeechMetrics(params: {
  language: LanguageCode;
  userTurns: Array<{ transcript: string; wordCount: number }>;
  durationSeconds: number;
}): {
  wpm: number;
  totalUserWords: number;
  fillerCount: number;
  fillerBreakdown: Record<string, number>;
} {
  const pack = getLanguagePack(params.language);
  const combined = params.userTurns.map((t) => t.transcript).join(' ').toLowerCase();
  const totalUserWords = params.userTurns.reduce(
    (sum, t) =>
      sum +
      (params.language === 'ja-JP'
        ? countSpokenWords(t.transcript, params.language)
        : t.wordCount || countSpokenWords(t.transcript, params.language)),
    0
  );

  const safeMinutes = Math.max(params.durationSeconds / 60, 0.25);
  const wpm = Math.round(totalUserWords / safeMinutes);

  const fillerBreakdown: Record<string, number> = {};
  let fillerCount = 0;

  if (params.language === 'ja-JP') {
    const segmenter = new Intl.Segmenter('ja', { granularity: 'word' });
    const tokens = Array.from(segmenter.segment(combined))
      .filter((s) => s.isWordLike)
      .map((s) => s.segment);
    for (const filler of pack.fillerWords) {
      if (filler.length >= 3) {
        const escaped = filler.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(?<=^|[\\s、。.,!?;:"'()\\-])${escaped}`, 'gu');
        const hits = combined.match(regex)?.length ?? 0;
        if (hits > 0) {
          fillerBreakdown[filler] = hits;
          fillerCount += hits;
        }
      } else {
        const hits = tokens.filter((tok) => tok === filler).length;
        if (hits > 0) {
          fillerBreakdown[filler] = hits;
          fillerCount += hits;
        }
      }
    }
  } else {
    for (const filler of pack.fillerWords) {
      const escaped = filler.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(
        `(?<=^|[\\s.,!?;:"'()\\-])${escaped}(?=$|[\\s.,!?;:"'()\\-])`,
        'giu'
      );
      const matches = combined.match(regex);
      if (matches && matches.length > 0) {
        fillerBreakdown[filler] = matches.length;
        fillerCount += matches.length;
      }
    }
  }

  return { wpm, totalUserWords, fillerCount, fillerBreakdown };
}

function pronunciationTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function calculatePronunciationAccuracy(params: { referenceText?: string; spokenText: string }) {
  const referenceTokens = pronunciationTokens(params.referenceText ?? '').slice(0, 500);
  const spokenTokens = pronunciationTokens(params.spokenText);
  if (referenceTokens.length === 0 || spokenTokens.length === 0) {
    return { score: undefined as number | undefined, missedWords: [] as string[] };
  }

  const spokenSet = new Set(spokenTokens);
  const missedWords = referenceTokens.filter((token) => !spokenSet.has(token));
  const uniqueMissedWords = Array.from(new Set(missedWords)).slice(0, 12);
  const matched = referenceTokens.length - missedWords.length;
  const score = Math.max(0, Math.min(100, Math.round((matched / referenceTokens.length) * 100)));
  return { score, missedWords: uniqueMissedWords };
}

export async function generateScorecard(params: {
  language: LanguageCode;
  cefrLevel: CefrLevel;
  confidenceMode: ConfidenceMode;
  sessionMode: SessionMode;
  subMode: PracticeSubMode;
  materialTitle: string;
  targetVocabList: string[];
  referenceText?: string;
  turns: Array<{ role: string; transcript: string; wordCount: number }>;
  durationSeconds: number;
}): Promise<ScorecardData> {
  const userTurns = params.turns.filter((t) => t.role === 'user');
  const metrics = computeSpeechMetrics({
    language: params.language,
    userTurns,
    durationSeconds: params.durationSeconds,
  });

  const transcriptText = params.turns
    .map((t) => `${t.role === 'user' ? 'User' : 'Coach'}: ${t.transcript}`)
    .join('\n');
  const spokenText = userTurns.map((turn) => turn.transcript).join(' ');
  const pronunciation = params.subMode === 'read_shadow'
    ? calculatePronunciationAccuracy({ referenceText: params.referenceText, spokenText })
    : { score: undefined as number | undefined, missedWords: [] as string[] };

  const pack = getLanguagePack(params.language);
  const ai = getGeminiClient();

  if (ai && userTurns.length > 0) {
    try {
      const prompt = pack.buildScorecardPrompt({
        cefrLevel: params.cefrLevel,
        confidenceMode: params.confidenceMode,
        sessionMode: params.sessionMode,
        subMode: params.subMode,
        materialTitle: params.materialTitle,
        targetVocabList: params.targetVocabList,
        transcriptText: transcriptText.slice(0, 16000),
        wpm: metrics.wpm,
        fillerCounts: metrics.fillerBreakdown,
      });

      const interaction = await ai.interactions.create({
        model: env.geminiTextModel,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: scorecardAiJsonSchema,
        },
      });

      if (interaction.output_text) {
        const aiResult = scorecardAiSchema.parse(JSON.parse(interaction.output_text));
        return {
          ...metrics,
          durationSeconds: params.durationSeconds,
          pronunciationAccuracy: pronunciation.score,
          pronunciationMissedWords: pronunciation.missedWords,
          ...aiResult,
        };
      }
    } catch (err) {
      console.warn('[geminiService] generateScorecard fallback triggered:', err);
    }
  }

  const userTextLower = userTurns.map((t) => t.transcript.toLowerCase()).join(' ');
  const targetVocabUsed = params.targetVocabList.filter((v) =>
    userTextLower.includes(v.toLowerCase())
  );
  const targetVocabMissed = params.targetVocabList.filter(
    (v) => !targetVocabUsed.includes(v)
  );

  return {
    ...metrics,
    durationSeconds: params.durationSeconds,
    pronunciationAccuracy: pronunciation.score,
    pronunciationMissedWords: pronunciation.missedWords,
    fluencyScore: userTurns.length > 0 ? Math.min(92, 68 + targetVocabUsed.length * 5) : 50,
    targetVocabUsed,
    targetVocabMissed,
    phraseUpgrades: [],
    strengths:
      userTurns.length > 0
        ? ['Maintained conversational engagement throughout the session.']
        : ['Session initialized—speak or type a few turns to receive tailored upgrades.'],
    nextFocus: 'Try incorporating 2–3 target vocabulary expressions naturally in longer follow-up answers.',
    recurringPatterns: [],
  };
}
