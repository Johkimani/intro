import type { LanguagePack } from '../types.js';
import { enUSPack } from './en-US.js';

/**
 * Future Phase 3 Dutch language pack skeleton.
 * Kept disabled to demonstrate modular zero-rewrite language expansion.
 */
export const nlNLPack: LanguagePack = {
  ...enUSPack,
  code: 'nl-NL',
  name: 'Dutch (Netherlands)',
  nativeName: 'Nederlands',
  enabled: false,
  phaseLabel: 'Phase 3 · Coming Soon',
  defaultVoiceName: 'Puck',
  fillerWords: ['eh', 'uhm', 'zeg maar', 'eigenlijk', 'gewoon', 'weet je'],
  scenarios: [
    {
      id: 'nl-a1-koffie',
      language: 'nl-NL',
      cefrLevel: 'A1-A2',
      order: 1,
      stage: 'sentences',
      title: 'Koffie bestellen op het terras',
      category: 'Daily Life',
      description: 'Order coffee and practice casual Dutch small talk.',
      aiRole: 'Friendly café server in Utrecht',
      userGoal: 'Order drinks and chat briefly about the weather or weekend.',
      targetVocab: ['mag ik', 'alsjeblieft', 'lekker', 'fijne dag'],
      openingContext: 'Je werkt op een gezellig terras in Utrecht.',
    },
  ],
};
