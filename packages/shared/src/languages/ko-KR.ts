import type { CuratedScenario, LanguagePack } from '../types.js';
import {
  sharedCefrProfiles,
  sharedConfidenceRules,
  sharedSubModeInstructions,
} from './en-US.js';

const scenarios: CuratedScenario[] = [
  // Beginner (A1-A2) — 5-step path
  {
    id: 'ko-a1-hangul-numbers',
    language: 'ko-KR',
    cefrLevel: 'A1-A2',
    order: 1,
    stage: 'pronunciation',
    title: '한글과 숫자 : Hangul Building Blocks & Numbers',
    category: 'Topic 1 · Alphabet & Numbers',
    description:
      'Discover how Korean consonants (ㄱ,ㄴ,ㅁ) and vowels (ㅏ,ㅓ,ㅗ,ㅜ) snap together into word blocks, plus practice numbers 1–10!',
    aiRole: 'Patient Korean Hangul & numbers coach with clear English explanations',
    userGoal: 'Build 3 simple syllable words from Hangul sounds and count 1–10 aloud.',
    targetVocab: ['하나, 둘, 셋', '일, 이, 삼', '가나다', '한글', '몇 개'],
    openingContext:
      'You are teaching a beginner how Hangul works like Lego blocks (consonant + vowel = syllable like 가, 나, 바, 사) and how to pronounce Korean numbers 1 to 10 (both 하나/둘/셋 for counting and 일/이/삼 for prices/dates). Model slowly and have them repeat.',
  },
  {
    id: 'ko-a1-pronunciation-bootcamp',
    language: 'ko-KR',
    cefrLevel: 'A1-A2',
    order: 2,
    stage: 'pronunciation',
    title: '발음 첫걸음 : Korean Sounds & Polite Endings',
    category: 'Topic 2 · Pronunciation',
    description:
      'Learn clean Korean vowel & consonant sounds (plain vs aspirated), syllable timing, and polite "-요" greetings by repeating aloud.',
    aiRole: 'Patient Korean pronunciation coach using clear English guidance & romanization',
    userGoal: 'Pronounce 5 foundational Korean greetings/expressions clearly and say your first 2-word sentence.',
    targetVocab: ['안녕하세요', '감사합니다', '저는', '좋아요', '천천히'],
    openingContext:
      'You are teaching a beginner with little or no Korean background. Introduce one Korean sound or greeting at a time, speak it slowly and clearly, give a quick English pronunciation tip (like syllable-by-syllable timing), ask the user to repeat it aloud, and gradually combine words into a friendly self-introduction.',
  },
  {
    id: 'ko-a1-self-intro',
    language: 'ko-KR',
    cefrLevel: 'A1-A2',
    order: 3,
    stage: 'sentences',
    title: '자기소개 : Introducing Yourself & Hobbies',
    category: 'Topic 3 · First Sentences',
    description:
      'Put basic Korean words together to say your name, what you like, and ask someone a friendly question.',
    aiRole: 'Friendly language partner in Seoul speaking slowly',
    userGoal: 'Say your name, one hobby you enjoy, and ask "뭐 좋아해요?" naturally.',
    targetVocab: ['반가워요', '이름이 뭐예요', '한국어 공부', '좋아해요', '진짜요'],
    openingContext:
      '당신은 한국어를 처음 배우는 친구와 인사하는 따뜻한 언어 교환 파트너입니다. Give short English hints if needed and encourage full polite sentences.',
  },
  {
    id: 'ko-a1-cafe-sentences',
    language: 'ko-KR',
    cefrLevel: 'A1-A2',
    order: 4,
    stage: 'sentences',
    title: '서울 카페 주문 : Ordering & Daily Sentences',
    category: 'Topic 4 · Daily Sentences',
    description:
      'Move from single words to complete polite sentences in a Seoul café ("주세요", "있어요", "맛있어요").',
    aiRole: 'Warm, patient barista at a cozy café in Seoul',
    userGoal: 'Order a drink in a full polite sentence and share one thing you like.',
    targetVocab: ['아이스 아메리카노', '주세요', '얼마예요', '맛있어요', '잘 먹겠습니다'],
    openingContext:
      '당신은 서울 연남동의 따뜻한 카페 바리스타입니다. Speak clearly and slowly. If the learner hesitates, gently give them a short Korean phrase with English meaning to repeat aloud.',
  },
  {
    id: 'ko-a1-fun-area',
    language: 'ko-KR',
    cefrLevel: 'A1-A2',
    order: 5,
    stage: 'pronunciation',
    title: 'Fun Area : 말장난, 기억법 & 엉뚱한 예문',
    category: 'Topic 5 · Fun & Memorable Pronunciation',
    description:
      'Ask the coach in English for any Korean word or phrase, then learn its meaning, syllable pronunciation, sample sentences, and a funny memory trick.',
    aiRole: 'Playful Korean word coach who makes Hangul pronunciation funny and memorable',
    userGoal: 'Ask about 2–3 Korean words, repeat them syllable by syllable, and remember them through silly associations.',
    targetVocab: ['발음이 뭐예요', '무슨 뜻이에요', '예문', '다시 말해 주세요', '기억해요'],
    openingContext:
      '당신은 한국어 Fun Area 코치입니다. The learner may ask in English about any Korean word or phrase. Answer in this memorable sequence: 1) Give the Korean word clearly. 2) Divide it into Hangul syllable blocks and add a simple English pronunciation guide. 3) Give 2 short natural sample sentences with English meanings. 4) Create one silly, respectful image or pun that helps memory. 5) Ask the learner to say the word alone, then in one sentence. Use light humor, explain batchim or aspiration simply, and praise specific improvement.',
  },
  {
    id: 'ko-a1-mini-story',
    language: 'ko-KR',
    cefrLevel: 'A1-A2',
    order: 6,
    stage: 'storytelling',
    title: '오늘 하루 : My First 3-Sentence Story',
    category: 'Topic 5 · First Story',
    description:
      'Combine morning, afternoon, and evening actions into your very first connected Korean mini-story.',
    aiRole: 'Encouraging Korean tutor guiding your first mini-story',
    userGoal: 'Link 3–4 simple sentences using "아침에", "그리고", and "정말 재미있었어요".',
    targetVocab: ['오늘', '아침에', '그리고', '친구랑', '재미있었어요'],
    openingContext:
      '당신은 초급 학습자가 오늘 하루나 어제 일을 3~4문장의 짧은 이야기로 말할 수 있도록 도와주는 친절한 코치입니다.',
  },

  // Intermediate (B1-B2) — 5-step path
  {
    id: 'ko-b1-fun-area',
    language: 'ko-KR',
    cefrLevel: 'B1-B2',
    order: 1,
    stage: 'pronunciation',
    title: 'Fun Area : 회화 표현, 헷갈리는 말 & 말장난',
    category: 'Topic 1 · Fun & Memorable Korean',
    description: 'Ask in English for any Korean word, idiom, or sentence and turn it into memorable pronunciation and usage practice.',
    aiRole: 'Playful Korean language partner using visual mnemonics and natural context',
    userGoal: 'Explore 2–3 expressions, repeat natural Korean sentences, and remember them through a humorous visual or word connection.',
    targetVocab: ['발음해 주세요', '은/는 차이', '자연스러운 표현', '기억 방법', '한 번만 더'],
    openingContext: '당신은 열린 한국어 Fun Area 코치입니다. 학습자가 영어로 뜻이나 발음을 물으면 자연스러운 한국어 뜻을 먼저 설명하고, 음절과 batchim을 안내한 뒤 2개 예문, 가볍고 센스 있는 기억법을 제시하세요. 그리고 단어를 한 번, 전체 문장을 한 번씩 따라 말하도록 요청하고 구체적으로 칭찬하세요.',
  },
  {
    id: 'ko-b1-storytelling',
    language: 'ko-KR',
    cefrLevel: 'B1-B2',
    order: 2,
    stage: 'storytelling',
    title: '이야기 들려주기 : Weekend Story & Connectors',
    category: 'Topic 1 · Storytelling',
    description:
      'Connect sentences into a lively mini-story about your day or a memorable trip using natural Korean transitions.',
    aiRole: 'Curious Korean conversation partner over dinner',
    userGoal: 'Tell a connected 4–6 sentence story using 먼저, 그런데, 그래서, and 결국.',
    targetVocab: ['먼저', '그 다음에', '그런데', '그래서', '결국'],
    openingContext:
      '당신은 저녁 식사 자리에서 친구의 주말 이야기를 듣고 있습니다. Encourage the learner to link events step by step into a smooth story.',
  },
  {
    id: 'ko-b1-opinions-recommendations',
    language: 'ko-KR',
    cefrLevel: 'B1-B2',
    order: 3,
    stage: 'sentences',
    title: '생각 말하기 : Recommending Books & Shows',
    category: 'Topic 2 · Opinions & Reasons',
    description:
      'Explain why you enjoyed a book, drama, or movie using natural reason clauses (-아서/어서, -기 때문에).',
    aiRole: 'Korean friend asking for a weekend watch or read',
    userGoal: 'Recommend one story and explain 2 reasons why it stood out.',
    targetVocab: ['제 생각에는', '특히', '감동적이다', '왜냐하면', '추천하고 싶어요'],
    openingContext:
      '당신은 주말에 볼 만한 드라마나 읽을 만한 책을 찾고 있는 한국인 친구입니다. Ask thoughtful follow-up questions.',
  },
  {
    id: 'ko-b1-problem-solving',
    language: 'ko-KR',
    cefrLevel: 'B1-B2',
    order: 4,
    stage: 'storytelling',
    title: '문제 해결하기 : Travel & Schedule Mix-Up',
    category: 'Topic 3 · Problem Solving',
    description:
      'Politely explain a schedule or reservation issue in Korean and ask for a practical adjustment.',
    aiRole: 'Helpful guesthouse manager in Busan',
    userGoal: 'Describe what happened clearly and negotiate a smooth solution.',
    targetVocab: ['혹시', '착오가 있는 것 같아요', '변경할 수 있을까요', '다행히', '감사합니다'],
    openingContext:
      '당신은 부산 게스트하우스의 친절한 매니저입니다. 손님이 예약 날짜 변경이나 문제를 설명하려고 합니다.',
  },
  {
    id: 'ko-b1-work-life-discussion',
    language: 'ko-KR',
    cefrLevel: 'B1-B2',
    order: 5,
    stage: 'fluency',
    title: '일상 토론 : Remote Work & Balance',
    category: 'Topic 4 · Connected Debate',
    description:
      'Discuss the pros and cons of remote work vs. office teamwork in natural, polite Korean.',
    aiRole: 'Collaborative Korean teammate over coffee',
    userGoal: 'Compare both sides smoothly and share a balanced conclusion.',
    targetVocab: ['장점', '단점', '집중하다', '소통하다', '균형을 잡다'],
    openingContext:
      '당신은 회사 동료와 재택근무와 사무실 출근의 장단점에 대해 편하게 이야기하고 있습니다.',
  },

  // Advanced (C1-C2) — 5-step path
  {
    id: 'ko-c1-fun-area',
    language: 'ko-KR',
    cefrLevel: 'C1-C2',
    order: 1,
    stage: 'fluency',
    title: 'Fun Area : 고급 표현, 말줄임, 재치 있는 한국어',
    category: 'Topic 1 · Fun & Memorable Korean',
    description: 'Ask for a sophisticated Korean word, idiom, register shift, or pun and explore pronunciation, nuance, and natural usage.',
    aiRole: 'Witty Korean stylist who teaches nuance and memorable prosody',
    userGoal: 'Compare formal and informal variants, repeat a sophisticated sentence, and retain it through a clever mnemonic.',
    targetVocab: ['높임말', '뉘앙스', '속담', '말맛', '상황에 맞게'],
    openingContext: '당신은 재치 있고 세련된 한국어 코치입니다. 학습자가 영어로 뜻이나 발음을 묻으면 정확한 의미와 높임법, 자연스러운 리듬, 상황별 예문 2개를 설명하고 기발하지만 존중하는 기억법을 만든 뒤 완성 문장까지 쉐도잉하도록 하세요.',
  },
  {
    id: 'ko-c1-persuasive-pitch',
    language: 'ko-KR',
    cefrLevel: 'C1-C2',
    order: 2,
    stage: 'fluency',
    title: '설득과 협상 : Framing Ideas & Trade-offs',
    category: 'Topic 1 · Negotiation',
    description:
      'Present a strategic proposal, address concerns respectfully using formal Korean, and find mutual ground.',
    aiRole: 'Thoughtful Korean director evaluating a proposal',
    userGoal: 'Articulate trade-offs diplomatically and respond to tough questions.',
    targetVocab: ['핵심은', '현실적으로', '타협점', '장기적으로 보면', '충분히 이해합니다'],
    openingContext:
      '당신은 서울의 한 기업 임원으로, 새로운 프로젝트 일정과 예산을 두고 실무자와 심도 있게 협의하고 있습니다.',
  },
  {
    id: 'ko-c1-narrative-turning-point',
    language: 'ko-KR',
    cefrLevel: 'C1-C2',
    order: 3,
    stage: 'storytelling',
    title: '인생의 전환점 : High-Craft Storytelling',
    category: 'Topic 2 · Narrative Craft',
    description:
      'Share an evocative story about a pivotal experience or decision using rich pacing and reflection.',
    aiRole: 'Korean podcast interviewer recording life stories',
    userGoal: 'Deliver a compelling, reflective narrative at natural native speed.',
    targetVocab: ['돌이켜 보면', '결정적인 계기', '뜻밖에도', '고민 끝에', '터닝포인트'],
    openingContext:
      '당신은 삶의 전환점이 된 순간들을 다루는 한국어 팟캐스트 진행자입니다.',
  },
  {
    id: 'ko-c1-debate-culture',
    language: 'ko-KR',
    cefrLevel: 'C1-C2',
    order: 4,
    stage: 'fluency',
    title: '심층 토론 : Modern Work, Reading & Digital Life',
    category: 'Topic 3 · Cultural Debate',
    description:
      'Discuss books, technology, and society at natural native speed using nuanced connectors and idiomatic Korean.',
    aiRole: 'Insightful Korean book-club host and essayist',
    userGoal: 'Articulate a clear argument, respond to counterpoints, and tell an illustrative anecdote fluently.',
    targetVocab: ['반면에', '결국에는', '공감하다', '관점', '균형을 맞추다'],
    openingContext:
      '당신은 한국의 인문학 북클럽 진행자입니다. Lead a thoughtful, native-paced conversation exploring how modern speed shapes deep reading and human connection.',
  },
  {
    id: 'ko-c1-literary-nuance',
    language: 'ko-KR',
    cefrLevel: 'C1-C2',
    order: 5,
    stage: 'fluency',
    title: '문학 비평 : Subtext, Metaphor & Tone',
    category: 'Topic 4 · Literary Mastery',
    description:
      'Analyze literary voice, unspoken emotions, and metaphor in depth at native Korean fluency.',
    aiRole: 'Korean literary critic and magazine columnist',
    userGoal: 'Interpret subtext and critique authorial choices fluidly.',
    targetVocab: ['행간을 읽다', '여운이 남다', '은유', '입체적이다', '설득력 있다'],
    openingContext:
      '당신은 한국의 문학 평론가로서 작품 속 여운과 인물의 내면 묘사에 대해 대담을 나누고 있습니다.',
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
    { id: 'Charon', label: 'Charon', tone: 'Calm & measured mentor' },
    { id: 'Aoede', label: 'Aoede', tone: 'Expressive & gentle tutor' },
    { id: 'Puck', label: 'Puck', tone: 'Friendly everyday partner' },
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
