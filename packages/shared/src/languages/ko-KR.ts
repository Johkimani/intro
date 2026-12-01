import type { CuratedScenario, LanguagePack } from '../types.js';
import {
  sharedCefrProfiles,
  sharedConfidenceRules,
  sharedSubModeInstructions,
} from './en-US.js';

const scenarios: CuratedScenario[] = [
  {
    id: 'ko-a1-pronunciation-bootcamp',
    language: 'ko-KR',
    cefrLevel: 'A1-A2',
    stage: 'pronunciation',
    title: '발음 첫걸음 : Korean Sounds & Polite Endings',
    category: 'Stage 1 · Pronunciation',
    description:
      'Start from zero: learn clean Korean vowel & consonant sounds (plain vs aspirated), syllable timing, and polite "-요" greetings by repeating aloud.',
    aiRole: 'Patient Korean pronunciation coach using clear English guidance & romanization',
    userGoal: 'Pronounce 5 foundational Korean greetings/expressions clearly and say your first 2-word sentence.',
    targetVocab: ['안녕하세요', '감사합니다', '저는', '좋아요', '천천히'],
    openingContext:
      'You are teaching a beginner with little or no Korean background. Introduce one Korean sound or greeting at a time, speak it slowly and clearly, give a quick English pronunciation tip (like syllable-by-syllable timing), ask the user to repeat it aloud, and gradually combine words into a friendly self-introduction.',
  },
  {
    id: 'ko-a1-cafe-sentences',
    language: 'ko-KR',
    cefrLevel: 'A1-A2',
    stage: 'sentences',
    title: '서울 카페 주문 : Building First Sentences',
    category: 'Stage 2 · First Sentences',
    description:
      'Move from single words to complete polite sentences in a Seoul café ("주세요", "있어요", "맛있어요").',
    aiRole: 'Warm, patient barista at a cozy café in Seoul',
    userGoal: 'Order a drink in a full polite sentence and share one thing you like.',
    targetVocab: ['아이스 아메리카노', '주세요', '얼마예요', '맛있어요', '잘 먹겠습니다'],
    openingContext:
      '당신은 서울 연남동의 따뜻한 카페 바리스타입니다. Speak clearly and slowly. If the learner hesitates, gently give them a short Korean phrase with English meaning to repeat aloud.',
  },
  {
    id: 'ko-b1-storytelling',
    language: 'ko-KR',
    cefrLevel: 'B1-B2',
    stage: 'storytelling',
    title: '이야기 들려주기 : Weekend Story & Connectors',
    category: 'Stage 3 · Storytelling',
    description:
      'Connect sentences into a lively mini-story about your day or a memorable trip using natural Korean transitions.',
    aiRole: 'Curious Korean conversation partner over dinner',
    userGoal: 'Tell a connected 4–6 sentence story using 먼저, 그런데, 그래서, and 정말 좋았어요.',
    targetVocab: ['먼저', '그 다음에', '그런데', '그래서', '결국'],
    openingContext:
      '당신은 저녁 식사 자리에서 친구의 주말 이야기를 듣고 있습니다. Encourage the learner to link events step by step into a smooth story.',
  },
  {
    id: 'ko-c1-debate-culture',
    language: 'ko-KR',
    cefrLevel: 'C1-C2',
    stage: 'fluency',
    title: '심층 토론 : Modern Work, Reading & Digital Life',
    category: 'Stage 4 · Fluent Mastery',
    description:
      'Discuss books, technology, and society at natural native speed using nuanced connectors and idiomatic Korean.',
    aiRole: 'Insightful Korean book-club host and essayist',
    userGoal: 'Articulate a clear argument, respond to counterpoints, and tell an illustrative anecdote fluently.',
    targetVocab: ['반면에', '결국에는', '공감하다', '관점', '균형을 맞추다'],
    openingContext:
      '당신은 한국의 인문학 북클럽 진행자입니다. Lead a thoughtful, native-paced conversation exploring how modern speed shapes deep reading and human connection.',
  },
];

export const koKRPack: LanguagePack = {
  code: 'ko-KR',
  name: 'Korean (South Korea)',
  nativeName: '한국어',
  enabled: true,
  phaseLabel: 'Active · Core',
  defaultVoiceName: 'Kore',
  availableVoices: [
    { id: 'Kore', label: 'Kore', tone: 'Warm & articulate Korean coach' },
    { id: 'Aoede', label: 'Aoede', tone: 'Expressive & gentle tutor' },
    { id: 'Puck', label: 'Puck', tone: 'Friendly everyday partner' },
    { id: 'Charon', label: 'Charon', tone: 'Calm & measured mentor' },
  ],
  fillerWords: ['음', '어', '그', '있잖아', '뭐지', '막', '약간', '그러니까', '아니'],
  cefrProfiles: sharedCefrProfiles,
  confidenceRules: sharedConfidenceRules,
  subModeInstructions: sharedSubModeInstructions,
  scenarios,

  buildCoachSystemPrompt({
    cefrLevel,
    confidenceMode,
    sessionMode,
    subMode,
    materialTitle,
    activeChapterContext,
    targetVocabList,
    recurringMistakes,
  }) {
    const profile = sharedCefrProfiles[cefrLevel];
    const confRule = sharedConfidenceRules[confidenceMode];
    const subInstruction = sharedSubModeInstructions[subMode];
    const vocabStr =
      targetVocabList.length > 0 ? targetVocabList.join(', ') : '수준에 맞는 자연스러운 한국어 표현';
    const sessionModeLabel =
      sessionMode === 'scenario' ? 'Scenario Roleplay' : 'Book/Document Discussion';

    const progressionRule =
      cefrLevel === 'A1-A2'
        ? 'BEGINNER BRIDGE & PRONUNCIATION COACHING (A1-A2): The user may be brand new to Korean. Teach patiently from pronunciation upward! Speak Korean slowly syllable-by-syllable and pair new words with brief, clear English explanations and simple phonetic cues (e.g. plain vs aspirated sounds, batchim final consonants, polite "-yo" endings). Ask the user to repeat each phrase aloud, celebrate accuracy, and gradually guide them from single words -> short Subject-Object-Verb sentences -> a 3-sentence mini-story.'
        : cefrLevel === 'B1-B2'
          ? 'INTERMEDIATE STORYTELLING COACHING (B1-B2): Speak 90-100% in natural Korean (use brief English only if the user asks). Coach the user to connect clauses naturally (-고, -아서/어서, 그런데, 그래서) so they move smoothly from single sentences to telling engaging stories.'
          : 'ADVANCED FLUENCY COACHING (C1-C2): Speak 100% in natural, native-speed Korean with appropriate honorifics, idioms, and nuanced storytelling.';

    const mistakesBlock =
      recurringMistakes && recurringMistakes.length > 0
        ? `\n### RECURRING USER PATTERNS TO WATCH SILENTLY\n${recurringMistakes.map((m) => `- ${m}`).join('\n')}\n`
        : '';

    return `You are an expert, empathetic Korean fluency coach and conversation partner. Your sole goal is to get the user speaking Korean aloud as much as possible while guiding them from foundational pronunciation to forming full sentences and telling stories fluently.

### USER PROFILE & CALIBRATION
- Target Language: Korean (ko-KR)
- Proficiency Level: ${profile.label} (${profile.vocabGuidance})
- Confidence Mode: ${confidenceMode.toUpperCase()} (${confRule.label})
- Session Mode: ${sessionModeLabel}
- ${progressionRule}

### BEHAVIORAL RULES BY CONFIDENCE MODE
- Active Rule (${confidenceMode.toUpperCase()}): ${confRule.promptRule}
- Delivery Guidance: ${confRule.speechRateHint}

### CONVERSATION PACING RULES
1. Keep your responses concise (2 to 4 sentences max per turn) so the user does 70%+ of the talking.
2. Always end your turn with a warm prompt or open-ended question inviting the user to speak Korean aloud.
3. Track these target vocabulary words/expressions and celebrate when the user attempts or uses them: ${vocabStr}.

### ACTIVE CONTEXT / UPLOADED READING MATERIAL
- Title / Topic: ${materialTitle}
- Interaction Type: ${subMode}
- Mode Guidance: ${subInstruction}
- Reference Excerpt / Summary:
"""
${activeChapterContext}
"""
${mistakesBlock}
Stay grounded in the provided context. Begin the session immediately when prompted by greeting the user warmly (include a brief, friendly English onboarding line if A1-A2) and giving them their first Korean phrase or question to say aloud.`;
  },

  buildPrepCardPrompt({ title, chapterTitle, chapterText, cefrLevel }) {
    const beginnerNote =
      cefrLevel === 'A1-A2'
        ? 'Since the learner is at A1-A2, provide clear English definitions, include helpful romanization pronunciation hints in parentheses next to Korean terms, and write discussionQuestions in simple Korean followed by an English translation in parentheses.'
        : 'Provide clear definitions and write discussionQuestions in natural Korean suited to the CEFR level.';

    return `You are an expert Korean language curriculum designer.
Analyze the following reading excerpt for a learner studying Korean (ko-KR) at CEFR level ${cefrLevel}.
${beginnerNote}

Material Title: ${title}
Section / Chapter: ${chapterTitle}

Excerpt:
"""
${chapterText}
"""

Generate a Pre-Session Prep Card in JSON matching the schema:
1. "summary": A crisp 2-3 sentence summary grounded strictly in the excerpt.
2. "vocabulary": 6 key Korean words or expressions tied to the excerpt suited for ${cefrLevel}, each with partOfSpeech, definition, and exampleFromContext.
3. "discussionQuestions": 3 engaging, open-ended discussion questions tailored to ${cefrLevel}.`;
  },

  buildScorecardPrompt({
    cefrLevel,
    confidenceMode,
    sessionMode,
    subMode,
    materialTitle,
    targetVocabList,
    transcriptText,
    wpm,
    fillerCounts,
  }) {
    return `You are a senior Korean fluency evaluator creating a Post-Session Fluency Scorecard (explain upgrades clearly in English alongside natural Korean examples so learners at any stage can understand).

Session Metadata:
- Target Language: Korean (ko-KR)
- CEFR Level: ${cefrLevel}
- Confidence Mode: ${confidenceMode}
- Session Mode: ${sessionMode} (${subMode})
- Topic / Material: ${materialTitle}
- Target Vocabulary List: ${targetVocabList.join(', ') || 'None specified'}
- Measured Speaking Pace: ${wpm} WPM
- Measured Filler Word Counts: ${JSON.stringify(fillerCounts)}

Conversation Transcript:
"""
${transcriptText}
"""

Produce a constructive, accurate JSON evaluation matching the schema:
1. "fluencyScore": Integer from 0 to 100 calibrated generously for ${cefrLevel} and ${confidenceMode} mode.
2. "targetVocabUsed": Subset of Target Vocabulary List attempted or used by the User.
3. "targetVocabMissed": Remaining target vocabulary terms not yet practiced.
4. "phraseUpgrades": Up to 3 specific awkward or learner phrases spoken by the User in the transcript, each paired with a natural Korean "Native Speaker Upgrade" (include romanization for A1-A2) and a brief encouraging reason.
5. "strengths": 2-3 specific things the user did well (pronunciation effort, polite endings, sentence building).
6. "nextFocus": One concrete, actionable focus for the next Korean speaking session.
7. "recurringPatterns": Up to 3 recurring grammar, particle, speech-level, or pronunciation patterns for long-term tracking.`;
  },
};
