import type { CefrLevel, LanguageCode, LanguagePack } from '../types.js';
import { enUSPack } from './en-US.js';
import { frFRPack } from './fr-FR.js';
import { jaJPPack } from './ja-JP.js';
import { koKRPack } from './ko-KR.js';
import { nlNLPack } from './nl-NL.js';

const LANGUAGE_PACKS: Record<LanguageCode, LanguagePack> = {
  'en-US': enUSPack,
  'fr-FR': frFRPack,
  'ko-KR': koKRPack,
  'ja-JP': jaJPPack,
  'nl-NL': nlNLPack,
};

export function getLanguagePack(code: LanguageCode = 'en-US'): LanguagePack {
  return LANGUAGE_PACKS[code] ?? enUSPack;
}

export function listLanguagePacks() {
  return Object.values(LANGUAGE_PACKS).map((pack) => ({
    code: pack.code,
    name: pack.name,
    nativeName: pack.nativeName,
    enabled: pack.enabled,
    phaseLabel: pack.phaseLabel,
    defaultVoiceName: pack.defaultVoiceName,
    availableVoices: pack.availableVoices,
    cefrProfiles: pack.cefrProfiles,
    confidenceRules: pack.confidenceRules,
  }));
}

export function getScenariosForLanguage(code: LanguageCode, cefrLevel?: CefrLevel) {
  const pack = getLanguagePack(code);
  const filtered = cefrLevel
    ? pack.scenarios.filter((s) => s.cefrLevel === cefrLevel)
    : pack.scenarios;
  return [...filtered].sort((a, b) => a.order - b.order);
}
