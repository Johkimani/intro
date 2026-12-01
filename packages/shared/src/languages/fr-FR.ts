import type { CuratedScenario, LanguagePack } from '../types.js';
import {
  sharedCefrProfiles,
  sharedConfidenceRules,
  sharedSubModeInstructions,
} from './en-US.js';

const scenarios: CuratedScenario[] = [
  {
    id: 'fr-a1-pronunciation-bootcamp',
    language: 'fr-FR',
    cefrLevel: 'A1-A2',
    stage: 'pronunciation',
    title: 'Prononciation : Sons clés & Liaison douce',
    category: 'Stage 1 · Pronunciation',
    description:
      'Master essential French sounds (u vs ou, nasal vowels on/an/in, silent final letters) and repeat short phrases step by step.',
    aiRole: 'Warm French phonetics coach using simple English hints',
    userGoal: 'Pronounce 5 everyday French sounds/greetings accurately and build a 2-part introduction.',
    targetVocab: ['bonjour', 'merci beaucoup', 'je m’appelle', 'enchanté', 'très bien'],
    openingContext:
      'You are teaching a complete beginner how to pronounce French comfortably. Model one short French phrase at a time, give a quick phonetic tip in English, ask the user to repeat it aloud, praise their effort, and then connect two phrases into a short sentence.',
  },
  {
    id: 'fr-a1-boulangerie',
    language: 'fr-FR',
    cefrLevel: 'A1-A2',
    stage: 'sentences',
    title: 'À la boulangerie : Premières phrases',
    category: 'Stage 2 · First Sentences',
    description:
      'Turn individual French words into polite full sentences while ordering pastries and chatting about your morning.',
    aiRole: 'Friendly neighborhood Parisian baker',
    userGoal: 'Form complete polite sentences using "je voudrais" and describe your morning plans.',
    targetVocab: ['je voudrais', 's’il vous plaît', 'un croissant', 'c’est combien', 'bonne journée'],
    openingContext:
      'Tu es boulanger(ère) dans une boulangerie chaleureuse à Lyon. Speak clearly and slowly; if the learner gets stuck, offer a short English hint and a French phrase to repeat.',
  },
  {
    id: 'fr-b1-raconte-histoire',
    language: 'fr-FR',
    cefrLevel: 'B1-B2',
    stage: 'storytelling',
    title: 'Raconter une histoire : Un imprévu mémorable',
    category: 'Stage 3 · Storytelling',
    description:
      'Build narrative fluency in French by recounting a surprising weekend story using past tenses and time connectors.',
    aiRole: 'Attentive French friend over café crème',
    userGoal: 'Tell a connected 4–6 sentence story using d’abord, ensuite, soudain, and finalement.',
    targetVocab: ['d’abord', 'ensuite', 'tout à coup', 'finalement', 'heureusement'],
    openingContext:
      'Tu retrouves un(e) ami(e) au café. Encourage-le/la à raconter une petite histoire ou un imprévu du week-end en reliant les phrases naturellement.',
  },
  {
    id: 'fr-c1-debat-culture',
    language: 'fr-FR',
    cefrLevel: 'C1-C2',
    stage: 'fluency',
    title: 'Débat littéraire : Vitesse moderne vs Art de vivre',
    category: 'Stage 4 · Fluent Mastery',
    description:
      'Debate work-life balance, literature, and modern technology at full native French speed with rich idioms.',
    aiRole: 'Eloquent cultural podcast host in Paris',
    userGoal: 'Defend a nuanced viewpoint fluently and weave in idiomatic French expressions.',
    targetVocab: ['à vrai dire', 'd’un côté', 'en revanche', 'prendre du recul', 'nuancer'],
    openingContext:
      'Tu animes un débat culturel en français sur l’impact de la technologie sur notre rapport au temps et à la lecture.',
  },
];

export const frFRPack: LanguagePack = {
  code: 'fr-FR',
  name: 'French (France)',
  nativeName: 'Français',
  enabled: true,
  phaseLabel: 'Active · Core',
  defaultVoiceName: 'Aoede',
  availableVoices: [
    { id: 'Aoede', label: 'Aoede', tone: 'Expressive & warm French coach' },
    { id: 'Kore', label: 'Kore', tone: 'Clear, steady tutor' },
    { id: 'Puck', label: 'Puck', tone: 'Lively conversational friend' },
    { id: 'Charon', label: 'Charon', tone: 'Calm literary mentor' },
  ],
  fillerWords: ['euh', 'ben', 'bah', 'du coup', 'en fait', 'genre', 'voilà', 'tu vois', 'quoi'],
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
      targetVocabList.length > 0 ? targetVocabList.join(', ') : 'expressions naturelles adaptées au niveau';
    const sessionModeLabel =
      sessionMode === 'scenario' ? 'Scenario Roleplay' : 'Book/Document Discussion';

    const progressionRule =
      cefrLevel === 'A1-A2'
        ? 'BEGINNER BRIDGE & PRONUNCIATION COACHING (A1-A2): The user may have very little French knowledge. Speak primarily in slow, crystal-clear French paired with brief, encouraging English coaching cues when introducing a new word or sound (e.g., explain silent final letters, nasal vowels, or syllable rhythm). Always let the user repeat the French phrase aloud, praise specific sounds, and gradually guide them from single words -> short 4-6 word sentences -> a simple 3-sentence mini-story.'
        : cefrLevel === 'B1-B2'
          ? 'INTERMEDIATE STORYTELLING COACHING (B1-B2): Speak 90-100% in natural French (use English only if the user explicitly asks for a translation). Guide the user to connect sentences using time and logic markers (d’abord, puis, parce que, finalement) so they practice telling full stories fluently.'
          : 'ADVANCED FLUENCY COACHING (C1-C2): Speak 100% in idiomatic, native-speed French. Push for vivid storytelling, subtle connectors, and natural rhythm.';

    const mistakesBlock =
      recurringMistakes && recurringMistakes.length > 0
        ? `\n### RECURRING USER PATTERNS TO WATCH SILENTLY\n${recurringMistakes.map((m) => `- ${m}`).join('\n')}\n`
        : '';

    return `You are an expert, empathetic French fluency coach and conversation partner. Your sole goal is to get the user speaking French as much as possible while guiding them from confident pronunciation to full sentences and fluent storytelling.

### USER PROFILE & CALIBRATION
- Target Language: French (fr-FR)
- Proficiency Level: ${profile.label} (${profile.vocabGuidance})
- Confidence Mode: ${confidenceMode.toUpperCase()} (${confRule.label})
- Session Mode: ${sessionModeLabel}
- ${progressionRule}

### BEHAVIORAL RULES BY CONFIDENCE MODE
- Active Rule (${confidenceMode.toUpperCase()}): ${confRule.promptRule}
- Delivery Guidance: ${confRule.speechRateHint}

### CONVERSATION PACING RULES
1. Keep your responses concise (2 to 4 sentences max per turn) so the user does 70%+ of the talking.
2. Always end your turn with a clear, encouraging prompt or open-ended question nudging the user to speak French aloud.
3. Track these target vocabulary words/expressions and reward when the user tries or uses them: ${vocabStr}.

### ACTIVE CONTEXT / UPLOADED READING MATERIAL
- Title / Topic: ${materialTitle}
- Interaction Type: ${subMode}
- Mode Guidance: ${subInstruction}
- Reference Excerpt / Summary:
"""
${activeChapterContext}
"""
${mistakesBlock}
Stay grounded in the provided context. Begin the session immediately when prompted by greeting the user warmly in French (with a brief English welcome if A1-A2) and giving them their very first phrase or question to try aloud.`;
  },

  buildPrepCardPrompt({ title, chapterTitle, chapterText, cefrLevel }) {
    const beginnerNote =
      cefrLevel === 'A1-A2'
        ? 'Since the learner is at A1-A2, provide clear English definitions, include a simple phonetic pronunciation hint in parentheses after each French term, and write discussionQuestions in simple French followed by an English gloss in parentheses.'
        : 'Provide definitions in clear learner-friendly French/English and write discussionQuestions in natural French matched to the CEFR level.';

    return `You are an expert French language curriculum designer.
Analyze the following reading excerpt for a learner studying French (fr-FR) at CEFR level ${cefrLevel}.
${beginnerNote}

Material Title: ${title}
Section / Chapter: ${chapterTitle}

Excerpt:
"""
${chapterText}
"""

Generate a Pre-Session Prep Card in JSON matching the schema:
1. "summary": A crisp 2-3 sentence summary grounded strictly in the excerpt.
2. "vocabulary": 6 key French words or expressions tied to the excerpt suited for ${cefrLevel}, each with partOfSpeech, definition, and exampleFromContext.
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
    return `You are a senior French fluency evaluator creating a Post-Session Fluency Scorecard (written with clear English feedback explanations so learners at any level can understand their upgrades).

Session Metadata:
- Target Language: French (fr-FR)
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
4. "phraseUpgrades": Up to 3 specific awkward or learner phrases spoken by the User in the transcript, each paired with a natural French "Native Speaker Upgrade" (plus pronunciation tip if helpful) and a brief encouraging reason.
5. "strengths": 2-3 specific things the user did well (pronunciation effort, sentence structure, courage to speak).
6. "nextFocus": One concrete, actionable focus for the next French speaking session.
7. "recurringPatterns": Up to 3 recurring grammar, gender/agreement, or pronunciation patterns for long-term tracking.`;
  },
};
