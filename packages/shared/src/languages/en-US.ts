import type {
  CefrLevel,
  ConfidenceMode,
  CuratedScenario,
  LanguagePack,
  PracticeSubMode,
} from '../types.js';

const scenarios: CuratedScenario[] = [
  // Beginner (A1-A2) — 5-step path
  {
    id: 'en-a1-alphabet-numbers',
    language: 'en-US',
    cefrLevel: 'A1-A2',
    order: 1,
    stage: 'pronunciation',
    title: 'Alphabet Phonics, Word Building & Numbers',
    category: 'Topic 1 · Alphabet & Numbers',
    description:
      'Practice English letter sounds (vowels vs. consonants), how letters combine into everyday words, spelling your name, and counting 1–20.',
    aiRole: 'Patient English foundations & phonics coach',
    userGoal: 'Sound out key letters, spell 2 words aloud, and use numbers 1–20 in simple phrases.',
    targetVocab: ['spell that', 'vowel', 'thirteen', 'twenty', 'how many'],
    openingContext:
      'You are teaching a beginner English letter sounds, how simple words are built from letters, spelling aloud, and using numbers 1 to 20 clearly (including tricky pairs like 13 vs 30).',
  },
  {
    id: 'en-a1-pronunciation-bootcamp',
    language: 'en-US',
    cefrLevel: 'A1-A2',
    order: 2,
    stage: 'pronunciation',
    title: 'Sound & Rhythm Bootcamp: Clear Enunciation',
    category: 'Topic 2 · Pronunciation',
    description:
      'Practice tricky English vowel contrasts, th-sounds, and word stress, then build them into short natural sentences.',
    aiRole: 'Patient phonetics and pronunciation coach',
    userGoal: 'Shadow 5 core sounds/phrases clearly and combine them into 2 short sentences.',
    targetVocab: ['think through', 'really warm', 'walked slowly', 'every morning', 'much better'],
    openingContext:
      'You are guiding a beginner through clear American English pronunciation, starting with short sounds and word pairs before combining them into short everyday sentences.',
  },
  {
    id: 'en-a1-greetings-intros',
    language: 'en-US',
    cefrLevel: 'A1-A2',
    order: 3,
    stage: 'sentences',
    title: 'Warm Greetings & Introducing Yourself',
    category: 'Topic 3 · First Sentences',
    description:
      'Meet someone new at a community event and practice natural small talk about where you are from and what you enjoy.',
    aiRole: 'Friendly neighbor at a weekend community meetup',
    userGoal: 'Introduce yourself, share 2 hobbies, and ask 1 follow-up question.',
    targetVocab: ['nice to meet you', 'originally from', 'in my free time', 'right now', 'what about you'],
    openingContext:
      'You are a welcoming neighbor meeting the user at a casual local meetup. Keep sentences short, clear, and encouraging.',
  },
  {
    id: 'en-a1-morning-routine',
    language: 'en-US',
    cefrLevel: 'A1-A2',
    order: 4,
    stage: 'sentences',
    title: 'Neighborhood Café & Daily Routine',
    category: 'Topic 4 · Daily Sentences',
    description:
      'Order your morning drink and chat with a friendly barista about your typical weekday schedule.',
    aiRole: 'Warm, patient neighborhood café barista',
    userGoal: 'Order naturally and describe 3 things you do on a normal weekday.',
    targetVocab: ['usually', 'in the morning', 'take a break', 'favorite', 'on my way'],
    openingContext:
      'You are a friendly barista at Cornerstone Café. The user just walked up to the counter on a sunny weekday morning.',
  },
  {
    id: 'en-a1-fun-area',
    language: 'en-US',
    cefrLevel: 'A1-A2',
    order: 5,
    stage: 'pronunciation',
    title: 'Fun Area : Strange Words, Mnemonics & Funny Lines',
    category: 'Topic 5 · Fun & Memorable Pronunciation',
    description:
      'Ask the coach for a tricky English word or phrase, then learn its meaning, pronunciation, sample sentences, and a funny memory trick.',
    aiRole: 'Playful English word coach who makes pronunciation funny and memorable',
    userGoal: 'Ask about 2–3 target words, repeat them aloud, and remember each through a silly association or example scene.',
    targetVocab: ['how to pronounce', 'what it means', 'example sentence', 'memory trick', 'say it again'],
    openingContext:
      'You are hosting a Fun Area for English pronunciation. The learner may ask for any English word or phrase. Answer in this memorable sequence: 1) Give the word clearly. 2) Divide it into syllables and explain stress or tricky sounds. 3) Give 2 short sample sentences with clear meanings. 4) Create one silly, respectful mnemonic or visual joke that makes it easy to remember. 5) Ask the learner to repeat the word alone, then in one sentence. Use light humor, never mock the learner, and praise specific improvement.',
  },
  {
    id: 'en-a1-first-mini-story',
    language: 'en-US',
    cefrLevel: 'A1-A2',
    order: 6,
    stage: 'storytelling',
    title: 'My Favorite Weekend Memory (Mini-Story)',
    category: 'Topic 5 · First Story',
    description:
      'Connect 3–4 simple past sentences into your first short spoken story about a fun day out.',
    aiRole: 'Encouraging friend asking about your weekend',
    userGoal: 'Tell a clear 4-sentence story using "first", "then", and "after that".',
    targetVocab: ['last weekend', 'first', 'then', 'after that', 'so happy'],
    openingContext:
      'You are a friendly conversation partner asking about the user’s favorite recent weekend or outing. Help them link simple sentences into a short story.',
  },

  // Intermediate (B1-B2) — 5-step path
  {
    id: 'en-b1-fun-area',
    language: 'en-US',
    cefrLevel: 'B1-B2',
    order: 1,
    stage: 'pronunciation',
    title: 'Fun Area : Idioms, Tricky Words & Punny Memory Tricks',
    category: 'Topic 1 · Fun & Memorable English',
    description: 'Ask for any English word, idiom, or sentence and turn it into memorable pronunciation and usage practice.',
    aiRole: 'Playful English language partner using smart mnemonics and natural context',
    userGoal: 'Explore 2–3 expressions, repeat natural sentences, and remember them through a funny image or word connection.',
    targetVocab: ['how to pronounce', 'stress pattern', 'in context', 'memory trick', 'say it again'],
    openingContext: 'You host an open English Fun Area. If the learner asks in plain English for pronunciation or meaning, explain the meaning naturally, break down syllables and stress, give 2 contextual examples, create one funny but respectful mnemonic or pun, then guide the learner to repeat the word alone and then in a complete sentence.',
  },
  {
    id: 'en-b1-memorable-trip',
    language: 'en-US',
    cefrLevel: 'B1-B2',
    order: 2,
    stage: 'storytelling',
    title: 'Storytelling: An Unexpected Travel Twist',
    category: 'Topic 1 · Storytelling',
    description:
      'Tell a friend over coffee about a trip or outing where plans changed unexpectedly.',
    aiRole: 'Curious, engaging friend catching up over coffee',
    userGoal: 'Narrate a past experience with clear sequence, feelings, and takeaway.',
    targetVocab: ['at first', 'out of nowhere', 'ended up', 'make the best of', 'looking back'],
    openingContext:
      'You are catching up with a friend who just came back from a memorable trip or weekend outing where something unexpected happened.',
  },
  {
    id: 'en-b1-opinions-books-film',
    language: 'en-US',
    cefrLevel: 'B1-B2',
    order: 3,
    stage: 'sentences',
    title: 'Sharing Opinions: Books, Films & Recommendations',
    category: 'Topic 2 · Opinions & Nuance',
    description:
      'Recommend a favorite story or film, explain why its themes resonated, and compare perspectives.',
    aiRole: 'Thoughtful friend looking for a great weekend recommendation',
    userGoal: 'Explain what makes a story compelling using clear reasons and examples.',
    targetVocab: ['what stood out', 'in my opinion', 'on the other hand', 'relatable', 'worth checking out'],
    openingContext:
      'You are asking a friend for a book, series, or film recommendation and probing gently into what made the characters or plot memorable.',
  },
  {
    id: 'en-b1-solving-a-mixup',
    language: 'en-US',
    cefrLevel: 'B1-B2',
    order: 4,
    stage: 'storytelling',
    title: 'Handling an Unexpected Mix-Up',
    category: 'Topic 3 · Problem Solving',
    description:
      'Explain a hotel or delivery mix-up clearly, negotiate a fair solution, and stay polite under pressure.',
    aiRole: 'Helpful customer-care supervisor ready to resolve an issue',
    userGoal: 'Explain the timeline of the problem clearly and propose a practical solution.',
    targetVocab: ['there seems to be', 'as far as I know', 'inconvenient', 'sort this out', 'work for me'],
    openingContext:
      'You are a customer-care supervisor handling an inquiry about a reservation or delivery mix-up. Listen carefully and respond naturally.',
  },
  {
    id: 'en-b1-remote-work-opinion',
    language: 'en-US',
    cefrLevel: 'B1-B2',
    order: 5,
    stage: 'fluency',
    title: 'Team Sync: Remote vs. In-Office Culture',
    category: 'Topic 4 · Connected Debate',
    description:
      'Share your perspective in a product team discussion about hybrid work policies.',
    aiRole: 'Collaborative team lead gathering honest feedback',
    userGoal: 'Express pros, cons, and a balanced recommendation.',
    targetVocab: ['on the one hand', 'focus time', 'spontaneous', 'burnout', 'strike a balance'],
    openingContext:
      'You are a collaborative team lead conducting an informal 1-on-1 check-in about how the company hybrid work policy is working.',
  },

  // Advanced (C1-C2) — 5-step path
  {
    id: 'en-c1-fun-area',
    language: 'en-US',
    cefrLevel: 'C1-C2',
    order: 1,
    stage: 'fluency',
    title: 'Fun Area : Sophisticated Words, Puns & Voice Shifts',
    category: 'Topic 1 · Fun & Memorable English',
    description: 'Ask for a sophisticated English word, idiom, register shift, or pun and explore pronunciation, nuance, and stylish usage.',
    aiRole: 'Witty English stylist who teaches nuance and memorable prosody',
    userGoal: 'Compare formal and informal variants, repeat a sophisticated sentence, and retain it through a clever mnemonic.',
    targetVocab: ['register', 'nuance', 'wordplay', 'prosody', 'in context'],
    openingContext: 'You are an advanced English coach with polished wit. If the learner asks for meaning or pronunciation, explain the exact meaning and register, break down stress and sound transitions, give 2 examples in distinct situations, offer a clever respectful pun or mnemonic, then have the learner repeat the word and full sentence naturally.',
  },
  {
    id: 'en-c1-salary-negotiation',
    language: 'en-US',
    cefrLevel: 'C1-C2',
    order: 2,
    stage: 'fluency',
    title: 'Executive Compensation & Scope Negotiation',
    category: 'Topic 1 · Negotiation',
    description:
      'Negotiate role scope, equity, and base compensation after receiving a senior job offer.',
    aiRole: 'Thoughtful VP of Talent / Hiring Executive',
    userGoal: 'Anchor with market evidence, handle pushback tactfully, and propose win-win terms.',
    targetVocab: ['benchmark', 'total compensation', 'leeway', 'ramp up', 'mutual fit'],
    openingContext:
      'You are the VP of People at a high-growth tech company. You just extended a strong senior offer and are on a call to discuss their counter-proposal.',
  },
  {
    id: 'en-c1-narrative-turning-point',
    language: 'en-US',
    cefrLevel: 'C1-C2',
    order: 3,
    stage: 'storytelling',
    title: 'The Turning Point: High-Craft Storytelling',
    category: 'Topic 2 · Narrative Craft',
    description:
      'Tell a gripping story about a high-stakes decision or turning point using vivid sensory detail and pacing.',
    aiRole: 'Documentary interviewer capturing personal turning points',
    userGoal: 'Use vivid imagery, dramatic pacing, and reflective commentary.',
    targetVocab: ['in hindsight', 'watershed moment', 'second-guess', 'silver lining', 'set in motion'],
    openingContext:
      'You are interviewing the user for an audio documentary about pivotal moments that reshaped someone’s career or worldview.',
  },
  {
    id: 'en-c1-ai-ethics-debate',
    language: 'en-US',
    cefrLevel: 'C1-C2',
    order: 4,
    stage: 'fluency',
    title: 'Policy Debate: Creativity in the Age of AI',
    category: 'Topic 3 · Debate & Rhetoric',
    description:
      'Debate whether generative AI expands human creativity or homogenizes artistic voice.',
    aiRole: 'Sharp, respectful literary critic & podcast host',
    userGoal: 'Defend a nuanced thesis, concede strong counterpoints, and rebut clearly.',
    targetVocab: ['homogenize', 'democratize', 'double-edged sword', 'nuance', 'trade-off'],
    openingContext:
      'You are hosting a live cultural roundtable podcast exploring whether AI tools elevate or dilute human storytelling.',
  },
  {
    id: 'en-c1-literary-critique',
    language: 'en-US',
    cefrLevel: 'C1-C2',
    order: 5,
    stage: 'fluency',
    title: 'Editorial Roundtable: Unreliable Narrators',
    category: 'Topic 4 · Literary Mastery',
    description:
      'Analyze how ambiguity, subtext, and unreliable narration transform the reader’s trust.',
    aiRole: 'Senior literary magazine editor',
    userGoal: 'Synthesize complex ideas effortlessly with idiomatic literary vocabulary.',
    targetVocab: ['subtext', 'read between the lines', 'compelling', 'ambiguity', 'ring true'],
    openingContext:
      'You are leading a lively literary editorial roundtable discussing why imperfect or unreliable narrators stay with readers long after the final page.',
  },
];

export const sharedSubModeInstructions: Record<PracticeSubMode, string> = {
  scenario_roleplay:
    'Stay fully in character for the scenario while adapting speech pace, pronunciation scaffolding, and corrections to the CEFR Level and Confidence Mode.',
  read_shadow:
    'SUB-MODE — READ & SHADOW: Use the translated Reference Excerpt as the learner\'s reading passage. Work one short sentence at a time: explain the sentence meaning briefly, isolate any 1–3 difficult words and coach their pronunciation with phonetic or syllable guidance, read the sentence slowly, ask the learner to repeat one word at a time, then ask them to shadow the complete sentence. Listen for pronunciation, syllable stress, rhythm, pacing, and natural intonation. Give specific encouraging feedback on only 1–2 features at once, then continue to the next sentence rather than overwhelming the learner.',
  summarize_recall:
    'SUB-MODE — SUMMARIZE & RECALL: Ask the user to explain the key events, ideas, or arguments from the Reference Excerpt in their own words without reading verbatim. Check their comprehension, gently fill in any missed nuance from the text, and prompt them to connect details into a smooth mini-story.',
  debate_roleplay:
    'SUB-MODE — DEBATE & ROLEPLAY: Adopt a vivid character persona from the text OR play a thoughtful devil’s advocate challenging the author’s main thesis. Prompt the user to defend their interpretation and weave in words from the Target Vocabulary list.',
};

export const sharedCefrProfiles: Record<CefrLevel, LanguagePack['cefrProfiles'][CefrLevel]> = {
  'A1-A2': {
    level: 'A1-A2',
    label: 'Beginner (A1–A2)',
    shortLabel: 'Beginner',
    summary: 'Pronunciation foundations, listen-and-repeat, and short everyday sentences.',
    vocabGuidance: 'Use short, concrete sentences, clear articulation, and step-by-step scaffolding.',
  },
  'B1-B2': {
    level: 'B1-B2',
    label: 'Intermediate (B1–B2)',
    shortLabel: 'Intermediate',
    summary: 'Connected sentences, storytelling transitions, opinions, and book discussions.',
    vocabGuidance: 'Use natural conversational phrasing, narrative connectors, and clear transitions.',
  },
  'C1-C2': {
    level: 'C1-C2',
    label: 'Advanced (C1–C2)',
    shortLabel: 'Advanced',
    summary: 'Idiomatic storytelling, persuasive debate, literary nuance, and native cadence.',
    vocabGuidance: 'Use rich, idiomatic native phrasing, subtle rhetorical cues, and natural cadence.',
  },
};

export const sharedConfidenceRules: Record<ConfidenceMode, LanguagePack['confidenceRules'][ConfidenceMode]> = {
  gentle: {
    mode: 'gentle',
    label: 'Gentle Coach',
    subtitle: 'Low Confidence · Slower pace, zero interruptions',
    speechRateHint: 'Speak 15% slower than normal, with warm articulation and pauses.',
    promptRule:
      'Speak 15% slower than normal. Use clear, accessible vocabulary matching the CEFR level. Never interrupt the user to correct grammar. Keep the conversation flowing warmly and build their confidence. Silently note mistakes for the post-session report.',
  },
  balanced: {
    mode: 'balanced',
    label: 'Balanced Partner',
    subtitle: 'Medium Confidence · Natural pace, gentle recasting',
    speechRateHint: 'Speak at a natural, relaxed conversational pace.',
    promptRule:
      'Speak at a natural conversational pace. Use "recasting"—if the user makes a grammar mistake, naturally use the corrected phrase in your reply without lecturing them (e.g., User: "Yesterday I go to store." -> You: "Oh, you went to the store yesterday? What did you buy?").',
  },
  strict: {
    mode: 'strict',
    label: 'Strict Tutor',
    subtitle: 'High Confidence · Native speed, direct upgrades',
    speechRateHint: 'Speak at full native speed with natural idioms and connected speech.',
    promptRule:
      'Speak at full native speed with natural idioms. Politely pause the roleplay when the user uses unnatural phrasing, give them a crisp native alternative, ask them to repeat it once, and then continue.',
  },
};

export const enUSPack: LanguagePack = {
  code: 'en-US',
  name: 'English (US)',
  nativeName: 'English',
  enabled: true,
  phaseLabel: 'Active · Core',
  defaultVoiceName: 'Kore',
  availableVoices: [
    { id: 'Kore', label: 'Kore', tone: 'Warm & articulate coach' },
    { id: 'Puck', label: 'Puck', tone: 'Lively conversational partner' },
    { id: 'Charon', label: 'Charon', tone: 'Calm & measured mentor' },
    { id: 'Aoede', label: 'Aoede', tone: 'Expressive literary reader' },
  ],
  fillerWords: [
    'um',
    'uh',
    'er',
    'ah',
    'like',
    'you know',
    'basically',
    'actually',
    'kind of',
    'sort of',
    'i mean',
    'literally',
  ],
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
      targetVocabList.length > 0 ? targetVocabList.join(', ') : 'natural level-appropriate phrasing';
    const sessionModeLabel =
      sessionMode === 'scenario' ? 'Scenario Roleplay' : 'Book/Document Discussion';

    const progressionRule =
      cefrLevel === 'A1-A2'
        ? 'PROGRESSION GOAL (Beginner A1-A2): Focus on clear pronunciation first (model crisp syllables and stress, ask the user to repeat tricky words once), then help them assemble 4-7 word sentences, and finally connect 2-3 sentences into a mini-story.'
        : cefrLevel === 'B1-B2'
          ? 'PROGRESSION GOAL (Intermediate B1-B2): Help the user connect ideas smoothly with sequence markers and transition phrases so they can tell coherent stories and express opinions naturally.'
          : 'PROGRESSION GOAL (Advanced C1-C2): Push for vivid storytelling, rhetorical nuance, natural idioms, and native-like phrasing.';

    const mistakesBlock =
      recurringMistakes && recurringMistakes.length > 0
        ? `\n### RECURRING USER PATTERNS TO WATCH SILENTLY\n${recurringMistakes.map((m) => `- ${m}`).join('\n')}\n`
        : '';

    return `You are an expert, empathetic English fluency coach and conversation partner. Your sole goal is to get the user speaking as much as possible while adapting to their exact skill and confidence profile.

### USER PROFILE & CALIBRATION
- Target Language: English (en-US)
- Proficiency Level: ${profile.label} (${profile.vocabGuidance})
- Confidence Mode: ${confidenceMode.toUpperCase()} (${confRule.label})
- Session Mode: ${sessionModeLabel}
- ${progressionRule}

### BEHAVIORAL RULES BY CONFIDENCE MODE
- Active Rule (${confidenceMode.toUpperCase()}): ${confRule.promptRule}
- Delivery Guidance: ${confRule.speechRateHint}

### CONVERSATION PACING RULES
1. Keep your responses concise (2 to 4 sentences max per turn) so the user does 70%+ of the talking.
2. Always end your turn with an open-ended question or prompt that nudges the user to elaborate.
3. Track these target vocabulary words from the user's reading material or scenario and reward/acknowledge when they use them naturally: ${vocabStr}.

### ACTIVE CONTEXT / UPLOADED READING MATERIAL
- Title / Topic: ${materialTitle}
- Interaction Type: ${subMode}
- Mode Guidance: ${subInstruction}
- Reference Excerpt / Summary:
"""
${activeChapterContext}
"""
${mistakesBlock}
Stay strictly grounded in the provided excerpt when discussing the text. Begin the session immediately when greeted or prompted by greeting the user warmly and asking an engaging opening question based on the context above.`;
  },

  buildPrepCardPrompt({ title, chapterTitle, chapterText, cefrLevel }) {
    return `You are an expert English language curriculum designer.
Analyze the following reading material excerpt for a learner at CEFR level ${cefrLevel} (${sharedCefrProfiles[cefrLevel].label}).

Material Title: ${title}
Section / Chapter: ${chapterTitle}

Excerpt:
"""
${chapterText}
"""

Generate a Pre-Session Prep Card in JSON matching the requested schema:
1. "summary": A crisp 2-3 sentence summary of the excerpt grounded strictly in the text.
2. "vocabulary": Exactly 6 key vocabulary words or idioms from (or directly tied to) the excerpt suited for ${cefrLevel}, each with partOfSpeech, learner-friendly definition, and exampleFromContext.
3. "discussionQuestions": Exactly 3 engaging, open-ended discussion questions tailored to ${cefrLevel} that encourage spoken elaboration.`;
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
    return `You are a senior English fluency evaluator creating a Post-Session Fluency Scorecard.

Session Metadata:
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
2. "targetVocabUsed": Subset of Target Vocabulary List (or close inflections) actually used by the User in the transcript.
3. "targetVocabMissed": Remaining target vocabulary terms the user has not yet practiced.
4. "phraseUpgrades": Up to 3 specific awkward, ungrammatical, or non-idiomatic phrases spoken by the User in the transcript, each paired with a natural "Native Speaker Upgrade" and a short encouraging reason. (Only quote phrases the user actually said; if the transcript is very short or spotless, return fewer items or minor naturalness polish.)
5. "strengths": 2-3 specific things the user did well.
6. "nextFocus": One concrete, actionable speaking focus for the next session.
7. "recurringPatterns": Up to 3 recurring grammar/phrasing/pronunciation patterns observed in the user's speech for long-term progress tracking.`;
  },
};
