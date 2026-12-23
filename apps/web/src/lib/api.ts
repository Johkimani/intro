import type {
  CefrLevel,
  ConfidenceMode,
  CuratedScenario,
  LanguageCode,
  MaterialSubMode,
  PrepCard,
  ScorecardData,
  UserProfile,
} from '@fluency/shared';

const TOKEN_KEY = 'lexis_auth_token';
const CACHED_USER_KEY = 'lexis_cached_user';

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api`
  : '/api';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(CACHED_USER_KEY);
  }
}

export function getCachedUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(CACHED_USER_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export function setCachedUser(user: UserProfile | null): void {
  if (user) {
    localStorage.setItem(CACHED_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(CACHED_USER_KEY);
  }
}

export function buildCoachWsUrl(sessionId: string): string {
  const token = getAuthToken() ?? '';
  const explicitWs = import.meta.env.VITE_WS_URL as string | undefined;
  const base = explicitWs
    ? explicitWs.replace(/\/$/, '')
    : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`;
  return `${base}/ws/coach?token=${encodeURIComponent(token)}&sessionId=${encodeURIComponent(sessionId)}`;
}

async function request<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const controller = new AbortController();
  const timeoutId = options.timeoutMs
    ? setTimeout(() => controller.abort(), options.timeoutMs)
    : null;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: options.signal ?? controller.signal,
    });
  } catch {
    throw new ApiError('Offline or server unreachable', 0);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export interface MaterialSummary {
  id: string;
  title: string;
  source_type: string;
  language: LanguageCode;
  source_language?: LanguageCode | null;
  word_count: number;
  chunk_count: number;
  created_at: string;
}

export interface MaterialChunk {
  id: string;
  chunk_index: number;
  chapter_title: string;
  content: string;
  source_content?: string | null;
  word_count: number;
  prep_card: PrepCard | null;
}

export interface SessionRecord {
  id: string;
  language: LanguageCode;
  cefr_level: CefrLevel;
  confidence_mode: ConfidenceMode;
  session_mode: 'scenario' | 'material';
  sub_mode: string;
  scenario_id?: string | null;
  title: string;
  active_context: string;
  target_vocab: string[];
  status: string;
  started_at: string;
  ended_at: string | null;
  fluency_score?: number | null;
  wpm?: number | null;
  filler_count?: number | null;
  duration_seconds?: number | null;
}

export interface MistakeLogItem {
  id: string;
  language: LanguageCode;
  category: string;
  pattern: string;
  example: string;
  correction: string;
  occurrences: number;
  last_seen_at: string;
}

export const api = {
  health: () =>
    request<{ ok: boolean; geminiConfigured: boolean; models: Record<string, string> }>('/health'),

  authConfig: () => request<{ inviteRequired: boolean }>('/auth/config'),

  guestAuth: (inviteCode?: string) =>
    request<{ token: string; user: UserProfile }>('/auth/guest', {
      method: 'POST',
      body: JSON.stringify({ inviteCode }),
    }),

  register: (payload: {
    email: string;
    password: string;
    displayName: string;
    inviteCode?: string;
  }) =>
    request<{ token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: UserProfile }>('/auth/me', { timeoutMs: 4000 }),

  getProfile: () =>
    request<{ user: UserProfile; recurringMistakes: MistakeLogItem[] }>('/profile'),

  updateProfile: (payload: Partial<UserProfile>) =>
    request<{ user: UserProfile }>('/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getLanguages: () =>
    request<{
      languages: Array<{
        code: LanguageCode;
        name: string;
        nativeName: string;
        enabled: boolean;
        phaseLabel: string;
        defaultVoiceName: string;
        availableVoices: Array<{ id: string; label: string; tone: string }>;
      }>;
    }>('/languages'),

  previewVoice: (language: LanguageCode, voice: string) =>
    request<{ audioBase64: string | null; mimeType: string; sampleText: string }>(
      `/voices/preview?language=${encodeURIComponent(language)}&voice=${encodeURIComponent(voice)}`
    ),

  getScenarios: (language: LanguageCode, cefrLevel?: CefrLevel) => {
    const qs = new URLSearchParams({ language });
    if (cefrLevel) qs.set('cefrLevel', cefrLevel);
    return request<{ scenarios: CuratedScenario[] }>(`/scenarios?${qs.toString()}`);
  },

  getProgress: () => request<{ completedScenarioIds: string[] }>('/progress'),

  setTopicCompleted: (scenarioId: string, completed: boolean, language?: LanguageCode) =>
    request<{ completedScenarioIds: string[] }>(`/progress/${encodeURIComponent(scenarioId)}`, {
      method: 'POST',
      body: JSON.stringify({ completed, language }),
    }),

  listMaterials: () => request<{ materials: MaterialSummary[] }>('/materials'),

  getMaterial: (id: string) =>
    request<{ material: MaterialSummary; chunks: MaterialChunk[] }>(`/materials/${id}`),

  uploadMaterial: (formData: FormData) =>
    request<{ material: MaterialSummary; chunks: MaterialChunk[] }>('/materials', {
      method: 'POST',
      body: formData,
    }),

  pasteMaterial: (payload: { title: string; pastedText: string; language: LanguageCode }) =>
    request<{ material: MaterialSummary; chunks: MaterialChunk[] }>('/materials', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateChunkPrep: (materialId: string, chunkId: string) =>
    request<{ prepCard: PrepCard }>(`/materials/${materialId}/chunks/${chunkId}/prep`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  deleteMaterial: (id: string) =>
    request<{ deleted: boolean }>(`/materials/${id}`, { method: 'DELETE' }),

  listSessions: () => request<{ sessions: SessionRecord[] }>('/sessions'),

  createScenarioSession: (scenarioId: string) =>
    request<{ session: SessionRecord }>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ sessionMode: 'scenario', scenarioId }),
    }),

  createMaterialSession: (payload: {
    materialId: string;
    chunkId: string;
    subMode: MaterialSubMode;
  }) =>
    request<{ session: SessionRecord }>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ sessionMode: 'material', ...payload }),
    }),

  getSession: (id: string) =>
    request<{
      session: SessionRecord;
      turns: Array<{ id: string; role: 'user' | 'coach'; transcript: string; created_at: string }>;
      scorecard: ScorecardData | null;
    }>(`/sessions/${id}`),

  generateScorecard: (id: string, durationSeconds: number) =>
    request<{ scorecard: ScorecardData }>(`/sessions/${id}/scorecard`, {
      method: 'POST',
      body: JSON.stringify({ durationSeconds }),
    }),
};
