import assert from 'node:assert/strict';
import test from 'node:test';
import { getLanguagePack, getScenariosForLanguage, listLanguagePacks } from './registry.js';

test('listLanguagePacks exposes en-US, fr-FR, and ko-KR as core active languages', () => {
  const packs = listLanguagePacks();
  const en = packs.find((p) => p.code === 'en-US');
  const fr = packs.find((p) => p.code === 'fr-FR');
  const ko = packs.find((p) => p.code === 'ko-KR');
  const nl = packs.find((p) => p.code === 'nl-NL');

  assert.equal(en?.enabled, true);
  assert.equal(fr?.enabled, true);
  assert.equal(ko?.enabled, true);
  assert.equal(nl?.enabled, false);
});

test('each core language covers ordered topics across all CEFR levels', () => {
  for (const code of ['en-US', 'fr-FR', 'ko-KR'] as const) {
    const all = getScenariosForLanguage(code);
    const stages = new Set(all.map((s) => s.stage));
    assert.ok(stages.has('pronunciation'), `${code} missing pronunciation scenario`);
    assert.ok(stages.has('sentences'), `${code} missing sentence-building scenario`);
    assert.ok(stages.has('storytelling'), `${code} missing storytelling scenario`);
    assert.ok(stages.has('fluency'), `${code} missing fluency scenario`);

    for (const level of ['A1-A2', 'B1-B2', 'C1-C2'] as const) {
      const levelTopics = getScenariosForLanguage(code, level);
      assert.equal(levelTopics.length, 4, `${code} ${level} should have 4 ordered topics`);
      assert.deepEqual(
        levelTopics.map((t) => t.order),
        [1, 2, 3, 4]
      );
    }
  }
});

test('buildCoachSystemPrompt injects beginner pronunciation bridge for French and Korean', () => {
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
});
