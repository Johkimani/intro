export type LanguageCode = 'en-US' | 'fr-FR' | 'ko-KR' | 'ja-JP' | 'nl-NL';

export type CefrLevel = 'A1-A2' | 'B1-B2' | 'C1-C2';

export type ConfidenceMode = 'gentle' | 'balanced' | 'strict';

export type SessionMode = 'scenario' | 'material';

export type MaterialSubMode = 'read_shadow' | 'summarize_recall' | 'debate_roleplay';

export type PracticeSubMode = MaterialSubMode | 'scenario_roleplay';

export type MasteryStage = 'pronunciation' | 'sentences' | 'storytelling' | 'fluency';

export interface CuratedScenario {
  id: string;
  language: LanguageCode;
  cefrLevel: CefrLevel;
  order: number;
  stage?: MasteryStage;
  title: string;
  category: string;
  description: string;
  aiRole: string;
  userGoal: string;
  targetVocab: string[];
  openingContext: string;
}

export interface CefrProfile {
  level: CefrLevel;
  label: string;
  shortLabel: string;
  summary: string;
  vocabGuidance: string;
}

export interface ConfidenceRule {
  mode: ConfidenceMode;
  label: string;
  subtitle: string;
  speechRateHint: string;
  promptRule: string;
}

export interface CoachPromptInput {
  languagePack: LanguagePack;
  cefrLevel: CefrLevel;
  confidenceMode: ConfidenceMode;
  sessionMode: SessionMode;
  subMode: PracticeSubMode;
  materialTitle: string;
  activeChapterContext: string;
  targetVocabList: string[];
  recurringMistakes?: string[];
}

export interface LanguagePack {
  code: LanguageCode;
  name: string;
  nativeName: string;
  enabled: boolean;
  phaseLabel: string;
  defaultVoiceName: string;
  availableVoices: Array<{ id: string; label: string; tone: string }>;
  fillerWords: string[];
  cefrProfiles: Record<CefrLevel, CefrProfile>;
  confidenceRules: Record<ConfidenceMode, ConfidenceRule>;
  subModeInstructions: Record<PracticeSubMode, string>;
  scenarios: CuratedScenario[];
  buildCoachSystemPrompt: (input: Omit<CoachPromptInput, 'languagePack'>) => string;
  buildPrepCardPrompt: (params: {
    title: string;
    chapterTitle: string;
    chapterText: string;
    cefrLevel: CefrLevel;
  }) => string;
  buildScorecardPrompt: (params: {
    cefrLevel: CefrLevel;
    confidenceMode: ConfidenceMode;
    sessionMode: SessionMode;
    subMode: PracticeSubMode;
    materialTitle: string;
    targetVocabList: string[];
    transcriptText: string;
    wpm: number;
    fillerCounts: Record<string, number>;
  }) => string;
}

export interface VocabItem {
  term: string;
  partOfSpeech: string;
  definition: string;
  exampleFromContext: string;
}

export interface PrepCard {
  summary: string;
  vocabulary: VocabItem[];
  discussionQuestions: string[];
}

export interface PhraseUpgrade {
  original: string;
  upgrade: string;
  reason: string;
}

export interface ScorecardData {
  wpm: number;
  totalUserWords: number;
  durationSeconds: number;
  fillerCount: number;
  fillerBreakdown: Record<string, number>;
  fluencyScore: number;
  targetVocabUsed: string[];
  targetVocabMissed: string[];
  pronunciationAccuracy?: number;
  pronunciationMissedWords?: string[];
  phraseUpgrades: PhraseUpgrade[];
  strengths: string[];
  nextFocus: string;
  recurringPatterns: Array<{
    category: string;
    pattern: string;
    example: string;
    correction: string;
  }>;
}

export interface OfflineAlphabetItem {
  symbol: string;
  reading: string;
  soundHint: string;
  exampleWord: string;
  exampleReading: string;
  exampleMeaning: string;
  coachTip: string;
  group: string;
}

export interface OfflineNumberItem {
  value: string;
  nativeText: string;
  reading: string;
  system?: string;
  coachTip: string;
}

export interface OfflinePhraseCard {
  id: string;
  category: 'alphabet_numbers' | 'basics' | 'travel' | 'storytelling';
  nativeText: string;
  syllables: string;
  phonetic: string;
  meaning: string;
  tip: string;
  coachScript: string;
  miniSentence: string;
  miniSentenceMeaning: string;
}

export interface OfflineSentenceDrill {
  id: string;
  meaning: string;
  phonetic: string;
  tokens: string[];
  grammarTip: string;
}

export interface OfflineDialogueStep {
  coachLine: string;
  coachPhonetic: string;
  coachEnglish: string;
  options: Array<{
    text: string;
    phonetic: string;
    meaning: string;
    coachReply: string;
    coachReplyEnglish: string;
    tip: string;
  }>;
}

export interface OfflineDialogue {
  id: string;
  title: string;
  subtitle: string;
  steps: OfflineDialogueStep[];
}

export interface OfflineDeck {
  language: LanguageCode;
  alphabetTitle: string;
  alphabetOverview: string;
  alphabet: OfflineAlphabetItem[];
  numbersOverview: string;
  numbers: OfflineNumberItem[];
  cards: OfflinePhraseCard[];
  drills: OfflineSentenceDrill[];
  dialogues: OfflineDialogue[];
}

export interface UserProfile {
  id: string;
  email: string | null;
  displayName: string;
  isGuest: boolean;
  targetLanguage: LanguageCode;
  cefrLevel: CefrLevel;
  confidenceMode: ConfidenceMode;
  preferredVoice: string;
}
