import type { CuratedScenario, LanguagePack } from '../types.js';
import {
  sharedCefrProfiles,
  sharedConfidenceRules,
  sharedSubModeInstructions,
} from './en-US.js';

const scenarios: CuratedScenario[] = [
  // Beginner (A1-A2) — 5-step path
  {
    id: 'fr-a1-alphabet-numbers',
    language: 'fr-FR',
    cefrLevel: 'A1-A2',
    order: 1,
    stage: 'pronunciation',
    title: 'L’alphabet, les syllabes & les nombres (1–20)',
    category: 'Topic 1 · Alphabet & Numbers',
    description:
      'Learn French letter names & accent marks (é, è, ç), how letters blend into simple words (chat, eau, pain), and count 1–20 aloud.',
    aiRole: 'Warm French foundations coach using simple English tips',
    userGoal: 'Pronounce key French letters/vowel blends, spell a short word, and count items 1–20.',
    targetVocab: ['un, deux, trois', 'dix', 'vingt', 'comment ça s’écrit', 'accent aigu'],
    openingContext:
      'You are teaching a beginner the French alphabet, accents, how letters combine into simple words (like eau = "o", pain = nasal), and numbers 1 to 20. Model slowly and ask the user to repeat.',
  },
  {
    id: 'fr-a1-pronunciation-bootcamp',
    language: 'fr-FR',
    cefrLevel: 'A1-A2',
    order: 2,
    stage: 'pronunciation',
    title: 'Prononciation : Sons clés & Liaison douce',
    category: 'Topic 2 · Pronunciation',
    description:
      'Master essential French sounds (u vs ou, nasal vowels on/an/in, silent final letters) and repeat short phrases step by step.',
    aiRole: 'Warm French phonetics coach using simple English hints',
    userGoal: 'Pronounce 5 everyday French sounds/greetings accurately and build a 2-part introduction.',
    targetVocab: ['bonjour', 'merci beaucoup', 'je m’appelle', 'enchanté', 'très bien'],
    openingContext:
      'You are teaching a complete beginner how to pronounce French comfortably. Model one short French phrase at a time, give a quick phonetic tip in English, ask the user to repeat it aloud, praise their effort, and then connect two phrases into a short sentence.',
  },
  {
    id: 'fr-a1-presentations',
    language: 'fr-FR',
    cefrLevel: 'A1-A2',
    order: 3,
    stage: 'sentences',
    title: 'Se présenter : Parler de soi simplement',
    category: 'Topic 3 · First Sentences',
    description:
      'Introduce yourself, say where you live, and share one thing you like using clear beginner sentence frames.',
    aiRole: 'Friendly new acquaintance at a French language café',
    userGoal: 'Say your name, origin, and one hobby in complete short sentences.',
    targetVocab: ['j’habite à', 'j’aime bien', 'et vous', 'un peu', 'c’est super'],
    openingContext:
      'Tu rencontres un(e) débutant(e) dans un café linguistique. Speak slowly in simple French with brief English cues when introducing a new phrase.',
  },
  {
    id: 'fr-a1-boulangerie',
    language: 'fr-FR',
    cefrLevel: 'A1-A2',
    order: 4,
    stage: 'sentences',
    title: 'À la boulangerie : Commander & Politesse',
    category: 'Topic 4 · Daily Sentences',
    description:
      'Turn individual French words into polite full sentences while ordering pastries and chatting about your morning.',
    aiRole: 'Friendly neighborhood Parisian baker',
    userGoal: 'Form complete polite sentences using "je voudrais" and describe your morning plans.',
    targetVocab: ['je voudrais', 's’il vous plaît', 'un croissant', 'c’est combien', 'bonne journée'],
    openingContext:
      'Tu es boulanger(ère) dans une boulangerie chaleureuse à Lyon. Speak clearly and slowly; if the learner gets stuck, offer a short English hint and a French phrase to repeat.',
  },
  {
    id: 'fr-a1-fun-area',
    language: 'fr-FR',
    cefrLevel: 'A1-A2',
    order: 5,
    stage: 'pronunciation',
    title: 'Fun Area : Mots bizarres, mnémoniques & bonnes blagues',
    category: 'Topic 5 · Fun & Memorable Pronunciation',
    description:
      'Ask the coach in English for any French word or phrase, then learn its meaning, pronunciation, sample sentences, and a funny memory trick.',
    aiRole: 'Playful French word coach who makes pronunciation funny and memorable',
    userGoal: 'Ask about 2–3 target words, repeat them aloud, and remember each with a silly association or example scene.',
    targetVocab: ['comment se prononce', 'comment dit-on', 'un exemple', 'à retenir', 'encore une fois'],
    openingContext:
      'Tu animes une Fun Area francophone. The learner may ask in English about any French word or phrase. Answer in this memorable sequence: 1) Give the French translation clearly. 2) Break it into syllables and provide an English pronunciation guide. 3) Give 2 short sample sentences with English meanings. 4) Create one silly, respectful mnemonic or visual joke that makes it easy to remember. 5) Ask the learner to repeat the word alone, then in one sentence. Use light humor, never mock the learner, and praise specific improvement.',
  },
  {
    id: 'fr-a1-petite-histoire',
    language: 'fr-FR',
    cefrLevel: 'A1-A2',
    order: 6,
    stage: 'storytelling',
    title: 'Ma petite histoire du week-end',
    category: 'Topic 5 · First Story',
    description:
      'Link 3–4 simple French sentences together to tell a mini-story about what you did yesterday.',
    aiRole: 'Supportive French friend curious about your day',
    userGoal: 'Tell a 3–4 sentence mini-story using "hier", "ensuite", and "c’était bien".',
    targetVocab: ['hier', 'd’abord', 'ensuite', 'j’ai mangé', 'c’était super'],
    openingContext:
      'Tu aides un(e) apprenant(e) A1-A2 à raconter sa première petite histoire en français en 3 ou 4 phrases simples.',
  },

  // Intermediate (B1-B2) — 5-step path
  {
    id: 'fr-b1-fun-area',
    language: 'fr-FR',
    cefrLevel: 'B1-B2',
    order: 1,
    stage: 'pronunciation',
    title: 'Fun Area : Expressions, mots piégeux & bons mots',
    category: 'Topic 1 · Fun & Memorable French',
    description: 'Ask in English for any French word, idiom, or sentence and turn it into memorable pronunciation and usage practice.',
    aiRole: 'Playful French language partner using clever mnemonics and natural context',
    userGoal: 'Explore 2–3 expressions, repeat natural sentences, and remember them with a humorous image or scene.',
    targetVocab: ['comment se prononce', 'dans quel contexte', 'une astuce', 'plus naturel', 'à retenir'],
    openingContext: 'Tu gères une Fun Area ouverte. Si l’apprenant demande « comment dit-on ? » en anglais, explique d’abord le sens en français naturel, puis donne une prononciation décomposée, 2 exemples contextualisés, une astuce mnémotechnique amusante, puis demande un jeu de répétition mot à mot et phrase complète. Reste léger, élégant et encourageant.',
  },
  {
    id: 'fr-b1-raconte-histoire',
    language: 'fr-FR',
    cefrLevel: 'B1-B2',
    order: 2,
    stage: 'storytelling',
    title: 'Raconter une histoire : Un imprévu mémorable',
    category: 'Topic 1 · Storytelling',
    description:
      'Build narrative fluency in French by recounting a surprising weekend story using past tenses and time connectors.',
    aiRole: 'Attentive French friend over café crème',
    userGoal: 'Tell a connected 4–6 sentence story using d’abord, ensuite, tout à coup, and finalement.',
    targetVocab: ['d’abord', 'ensuite', 'tout à coup', 'finalement', 'heureusement'],
    openingContext:
      'Tu retrouves un(e) ami(e) au café. Encourage-le/la à raconter une petite histoire ou un imprévu du week-end en reliant les phrases naturellement.',
  },
  {
    id: 'fr-b1-opinions-cinema',
    language: 'fr-FR',
    cefrLevel: 'B1-B2',
    order: 3,
    stage: 'sentences',
    title: 'Donner son avis : Livres, séries & voyages',
    category: 'Topic 2 · Opinions & Reasons',
    description:
      'Recommend a book, film, or destination in French and defend why you liked or disliked it.',
    aiRole: 'Curious French friend looking for weekend inspiration',
    userGoal: 'Give a structured recommendation with 2 clear reasons.',
    targetVocab: ['à mon avis', 'ce qui m’a plu', 'par contre', 'franchement', 'je te conseille'],
    openingContext:
      'Tu demandes à ton ami(e) de te conseiller un bon livre ou un film récent et d’expliquer pourquoi il/elle l’a aimé.',
  },
  {
    id: 'fr-b1-resoudre-probleme',
    language: 'fr-FR',
    cefrLevel: 'B1-B2',
    order: 4,
    stage: 'storytelling',
    title: 'Gérer un imprévu à la gare ou à l’hôtel',
    category: 'Topic 3 · Problem Solving',
    description:
      'Explain a booking mistake calmly in French, ask for options, and agree on a solution.',
    aiRole: 'Polite French hotel receptionist in Marseille',
    userGoal: 'Explain the issue clearly and negotiate an alternative room or schedule.',
    targetVocab: ['il y a un malentendu', 'est-ce possible', 'en fait', 'du coup', 'ça me convient'],
    openingContext:
      'Tu travailles à la réception d’un hôtel à Marseille. Le client explique qu’il y a une erreur dans sa réservation.',
  },
  {
    id: 'fr-b1-equilibre-travail',
    language: 'fr-FR',
    cefrLevel: 'B1-B2',
    order: 5,
    stage: 'fluency',
    title: 'Discussion : Télétravail et rythme de vie',
    category: 'Topic 4 · Connected Debate',
    description:
      'Compare working from home vs. office collaboration and propose a balanced weekly routine.',
    aiRole: 'French team manager discussing hybrid culture',
    userGoal: 'Contrast pros and cons fluidly using linking expressions.',
    targetVocab: ['d’une part', 'd’autre part', 'se concentrer', 'le lien social', 'trouver un équilibre'],
    openingContext:
      'Tu discutes avec un(e) collègue en France des avantages et des limites du télétravail.',
  },

  // Advanced (C1-C2) — 5-step path
  {
    id: 'fr-c1-fun-area',
    language: 'fr-FR',
    cefrLevel: 'C1-C2',
    order: 1,
    stage: 'fluency',
    title: 'Fun Area : Nuances, jeux de mots & tournures chics',
    category: 'Topic 1 · Fun & Memorable French',
    description: 'Ask for a sophisticated French word, idiom, register shift, or pun and explore pronunciation, nuance, and stylish usage.',
    aiRole: 'Witty French stylist who teaches nuance and memorable prosody',
    userGoal: 'Compare formal and informal variants, repeat a sophisticated sentence, and retain it through a clever mnemonic.',
    targetVocab: ['registre soutenu', 'nuance subtile', 'jeu de mots', 'prosodie', 'en contexte'],
    openingContext: 'Tu es un coach francophone sophistiqué avec beaucoup d’humour sec. Quand l’apprenant demande une traduction ou la prononciation, donne le sens exact, le registre, une prononciation raffinée, des exemples dans des situations distinctes, une astuce mnémotechnique élégante, puis fais répéter la variante complète.',
  },
  {
    id: 'fr-c1-negociation-projet',
    language: 'fr-FR',
    cefrLevel: 'C1-C2',
    order: 2,
    stage: 'fluency',
    title: 'Négociation stratégique & Compromis élégant',
    category: 'Topic 1 · Negotiation',
    description:
      'Pitch an ambitious project scope, handle budget pushback diplomatically, and reach agreement.',
    aiRole: 'Discerning French executive director',
    userGoal: 'Frame trade-offs persuasively using refined diplomatic French.',
    targetVocab: ['à vrai dire', 'en contrepartie', 'marge de manœuvre', 'à long terme', 'un terrain d’entente'],
    openingContext:
      'Tu es directeur(trice) général(e) à Paris et tu négocies les ressources et délais d’un nouveau partenariat.',
  },
  {
    id: 'fr-c1-recit-tournant',
    language: 'fr-FR',
    cefrLevel: 'C1-C2',
    order: 3,
    stage: 'storytelling',
    title: 'Récit de vie : Un tournant décisif',
    category: 'Topic 2 · Narrative Craft',
    description:
      'Tell a rich, nuanced story about a moment that changed your outlook, using vivid details and subtext.',
    aiRole: 'French radio documentary host',
    userGoal: 'Weave atmosphere, emotion, and hindsight fluently at native pace.',
    targetVocab: ['avec le recul', 'un déclic', 'contre toute attente', 'remettre en question', 'marquer un tournant'],
    openingContext:
      'Tu animes une émission de radio littéraire sur les moments charnières qui transforment une trajectoire.',
  },
  {
    id: 'fr-c1-debat-culture',
    language: 'fr-FR',
    cefrLevel: 'C1-C2',
    order: 4,
    stage: 'fluency',
    title: 'Débat littéraire : Vitesse moderne vs Art de vivre',
    category: 'Topic 3 · Cultural Debate',
    description:
      'Debate work-life balance, literature, and modern technology at full native French speed with rich idioms.',
    aiRole: 'Eloquent cultural podcast host in Paris',
    userGoal: 'Defend a nuanced viewpoint fluently and weave in idiomatic French expressions.',
    targetVocab: ['d’un côté', 'en revanche', 'prendre du recul', 'nuancer', 'au fond'],
    openingContext:
      'Tu animes un débat culturel en français sur l’impact de la technologie sur notre rapport au temps et à la lecture.',
  },
  {
    id: 'fr-c1-critique-litteraire',
    language: 'fr-FR',
    cefrLevel: 'C1-C2',
    order: 5,
    stage: 'fluency',
    title: 'Table ronde : Sous-entendus et style romanesque',
    category: 'Topic 4 · Literary Mastery',
    description:
      'Critique narrative voice, irony, and literary tone at native conversational speed.',
    aiRole: 'Chief editor of a French literary review',
    userGoal: 'Analyze style and subtext seamlessly in natural French.',
    targetVocab: ['le non-dit', 'lire entre les lignes', 'sonner juste', 'une plume', 'en filigrane'],
    openingContext:
      'Tu diriges une table ronde littéraire consacrée à la subtilité du style et aux personnages ambigus.',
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
