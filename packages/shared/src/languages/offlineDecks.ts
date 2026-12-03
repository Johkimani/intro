import type { LanguageCode, OfflineDeck } from '../types.js';
import { enUSOfflineDeck } from './offline/en-US.js';
import { frFROfflineDeck } from './offline/fr-FR.js';
import { jaJPOfflineDeck } from './offline/ja-JP.js';
import { koKROfflineDeck } from './offline/ko-KR.js';

export const OFFLINE_DECKS: Record<LanguageCode, OfflineDeck> = {
  'en-US': enUSOfflineDeck,
  'fr-FR': frFROfflineDeck,
  'ko-KR': koKROfflineDeck,
  'ja-JP': jaJPOfflineDeck,
  'nl-NL': {
    language: 'nl-NL',
    alphabetTitle: 'Dutch Foundations',
    alphabetOverview: 'Coming in Phase 3.',
    alphabet: [],
    numbersOverview: 'Coming in Phase 3.',
    numbers: [],
    cards: [],
    drills: [],
    dialogues: [],
  },
};

export function getOfflineDeck(code: LanguageCode): OfflineDeck {
  return OFFLINE_DECKS[code] ?? enUSOfflineDeck;
}
