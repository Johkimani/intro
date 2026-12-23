import assert from 'node:assert/strict';
import test from 'node:test';
import { getOfflineDeck } from './offlineDecks.js';
import { getLanguagePack, getScenariosForLanguage, listLanguagePacks } from './registry.js';

test('listLanguagePacks exposes en-US, fr-FR, ko-KR, and ja-JP as core active languages', () => {
  const packs = listLanguagePacks();
  const en = packs.find((p) => p.code === 'en-US');
  const fr = packs.find((p) => p.code === 'fr-FR');
  const ko = packs.find((p) => p.code === 'ko-KR');
  const ja = packs.find((p) => p.code === 'ja-JP');
  const nl = packs.find((p) => p.code === 'nl-NL');

  assert.equal(en?.enabled, true);
  assert.equal(fr?.enabled, true);
  assert.equal(ko?.enabled, true);
  assert.equal(ja?.enabled, true);
  assert.equal(nl?.enabled, false);
});

test('each core language covers alphabet/numbers foundation and ordered topics across all CEFR levels', () => {
  for (const code of ['en-US', 'fr-FR', 'ko-KR', 'ja-JP'] as const) {
    const all = getScenariosForLanguage(code);
    const stages = new Set(all.map((s) => s.stage));
    assert.ok(stages.has('pronunciation'), `${code} missing pronunciation scenario`);
    assert.ok(stages.has('sentences'), `${code} missing sentence-building scenario`);
    assert.ok(stages.has('storytelling'), `${code} missing storytelling scenario`);
    assert.ok(stages.has('fluency'), `${code} missing fluency scenario`);

    const a1 = getScenariosForLanguage(code, 'A1-A2');
    assert.equal(a1.length, 6, `${code} A1-A2 should include 6 ordered topics including Alphabet & Numbers and Fun Area`);
    assert.deepEqual(
      a1.map((t) => t.order),
      [1, 2, 3, 4, 5, 6]
    );
    assert.ok(
      a1[0].category.includes('Alphabet & Numbers'),
      `${code} Topic 1 should be Alphabet & Numbers`
    );

    for (const level of ['B1-B2', 'C1-C2'] as const) {
      const levelTopics = getScenariosForLanguage(code, level);
      assert.equal(levelTopics.length, 5, `${code} ${level} should have 5 ordered topics including Fun Area`);
      assert.deepEqual(
        levelTopics.map((t) => t.order),
        [1, 2, 3, 4, 5]
      );
    }

    for (const level of ['A1-A2', 'B1-B2', 'C1-C2'] as const) {
      const funArea = getScenariosForLanguage(code, level).find((scenario) =>
        scenario.category.includes('Fun') || scenario.title.includes('Fun Area')
      );
      assert.ok(funArea, `${code} ${level} should include a Fun Area topic`);
    }
  }
});

test('buildCoachSystemPrompt injects beginner pronunciation bridge and Japanese anime-style tutoring', () => {
  const frPrompt = getLanguagePack('fr-FR').buildCoachSystemPrompt({
    cefrLevel: 'A1-A2',
    confidenceMode: 'gentle',
    sessionMode: 'scenario',
    subMode: 'scenario_roleplay',
    materialTitle: 'Prononciation',
    activeChapterContext: 'Model nasal vowels gently.',
    targetVocabList: ['bonjour', 'merci beaucoup'],
  });
  assert.ok(frPrompt.includes('French (fr-FR)'));
  assert.ok(frPrompt.includes('BEGINNER BRIDGE & PRONUNCIATION COACHING'));
  assert.ok(frPrompt.includes('bonjour, merci beaucoup'));

  const koPrompt = getLanguagePack('ko-KR').buildCoachSystemPrompt({
    cefrLevel: 'A1-A2',
    confidenceMode: 'gentle',
    sessionMode: 'scenario',
    subMode: 'scenario_roleplay',
    materialTitle: '발음 첫걸음',
    activeChapterContext: 'Model polite -yo endings.',
    targetVocabList: ['안녕하세요', '감사합니다'],
  });
  assert.ok(koPrompt.includes('Korean (ko-KR)'));
  assert.ok(koPrompt.includes('syllable-by-syllable'));
  assert.ok(koPrompt.includes('안녕하세요, 감사합니다'));

  const jaPrompt = getLanguagePack('ja-JP').buildCoachSystemPrompt({
    cefrLevel: 'A1-A2',
    confidenceMode: 'gentle',
    sessionMode: 'scenario',
    subMode: 'scenario_roleplay',
    materialTitle: 'アニメ風発音',
    activeChapterContext: 'Teach expressive anime phrases and polite forms.',
    targetVocabList: ['すごい', 'だいじょうぶ'],
  });
  assert.ok(jaPrompt.includes('Japanese (ja-JP)'));
  assert.ok(jaPrompt.includes('ANIME-INSPIRED TUTORING STYLE'));
  assert.ok(jaPrompt.includes('すごい, だいじょうぶ'));
});

test('getOfflineDeck provides full alphabets, numbers, coached phrases, drills, and dialogues for all 4 core languages', () => {
  for (const code of ['en-US', 'fr-FR', 'ko-KR', 'ja-JP'] as const) {
    const deck = getOfflineDeck(code);
    assert.ok(deck.alphabet.length >= 15, `${code} alphabet items missing`);
    assert.ok(deck.numbers.length >= 10, `${code} numbers items missing`);
    assert.ok(deck.cards.length >= 8, `${code} offline cards missing`);
    assert.ok(
      deck.cards.every((c) => Boolean(c.coachScript && c.miniSentence && c.syllables)),
      `${code} cards missing spoken coaching scripts or mini sentences`
    );
    assert.ok(deck.drills.length >= 6, `${code} offline sentence drills missing`);
    assert.ok(deck.dialogues.length >= 1, `${code} offline guided dialogue missing`);

    if (code === 'ko-KR' || code === 'ja-JP') {
      assert.ok(deck.cards.length >= 16, `${code} needs substantial offline phrase coverage`);
      assert.ok(deck.drills.length >= 10, `${code} needs more offline sentence drills`);
      assert.ok(deck.dialogues.length >= 3, `${code} needs multiple guided offline dialogues`);
    }
  }
});
