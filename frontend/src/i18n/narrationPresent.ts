import type { Locale } from '../i18n';
import {
  displayCreature,
  displayInventoryLabel,
  localizeEmbeddedSceneNames,
  presentEngineEventLine,
  presentEngineNarration,
  rewriteLeftoverCzechSkillProse,
} from './gameDisplay';

/** Engine cooldown lines that must never appear as player-facing prose in CS. */
const ENGINE_LINES_IN_PROSE =
  /^(You take a moment to catch your breath|You pause to watch and listen|You pause to steady your breathing|Searching again so soon|No new threat appears)/i;

const EN_PROSE_LINE =
  /^(?:You\b|A quieter beat\b|Steel flashes\b|You probe\b|You commit to search\b|You explore the area\b|He\b|She\b|They\b|It\b|The\b|An?\b|Before\b|After\b|While\b|Spend\b)/i;

const ENGLISH_NARRATION_MARKERS =
  /\b(?:the|and|but|you|your|he|she|they|it|we|his|her|their|is|are|was|were|has|have|had|does|do|can|will|would|could|should|when|while|before|after|already|still|that|this|with|from|into|onto|at|in|on|of|for|to|by|as|not|there|here|more|some|first)\b/gi;

const ENGLISH_NPC_SENTENCE =
  /^(?:Caldus|Mara|Nib)(?:'s)?\s+(?:has|have|had|is|are|was|were|glances|nods|watches|looks|offers|says|smiles|already|still)\b/i;

const PRESENTED_ENGINE_FACT =
  /^(?:Průzkum:|Útočný hod:|Útok\b|Iniciativa:|Boj začíná\b|Objevuje se nepřítel:|Zvol další akci\.?|Test\b|Záchranný hod\b|Poškození\b|.+\bmine střelou\.?$|.+\bmine\.?$)/i;

function isEnglishProseLine(line: string): boolean {
  if (/[áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(line)) return false;
  if (EN_PROSE_LINE.test(line) || ENGLISH_NPC_SENTENCE.test(line)) return true;
  return (line.match(ENGLISH_NARRATION_MARKERS) ?? []).length >= 2;
}

/** Substitute canonical EN place/creature/item tokens inside already-localized prose. */
export function localizeEmbeddedCatalogNames(text: string, locale: Locale): string {
  return localizeEmbeddedSceneNames(text, locale);
}

/**
 * Presentation-only: strip leaked engine echoes and localize names in journal/adventure prose.
 * Does not change stored events or engine facts.
 */
export function presentNarrationProse(text: string, locale: Locale): string {
  if (!text.trim()) return text;
  if (locale !== 'cs') return text;
  const lines = presentEngineNarration(text, locale).split('\n');
  const filtered = lines.flatMap(line => {
    const trimmed = line.trim();
    if (!trimmed) return [line];
    if (PRESENTED_ENGINE_FACT.test(trimmed)) return [];
    if (/^New discovery:/i.test(trimmed)) {
      const discovery = presentEngineEventLine(trimmed, locale);
      return isEnglishProseLine(discovery) ? [] : [discovery];
    }
    const localized = presentEngineEventLine(trimmed, locale);
    const leftover = rewriteLeftoverCzechSkillProse(localized);
    if (localized !== trimmed || leftover !== localized) {
      const shown = leftover !== localized ? leftover : localized;
      if (PRESENTED_ENGINE_FACT.test(shown)) return [];
      return isEnglishProseLine(shown) ? [] : [shown];
    }
    if (ENGINE_LINES_IN_PROSE.test(trimmed) || isEnglishProseLine(trimmed)) return [];
    return [line];
  });
  const joined = filtered.join('\n').trim();
  if (!joined && lines.some(line => EN_PROSE_LINE.test(line.trim()))) {
    return '';
  }
  return localizeEmbeddedCatalogNames(joined, locale);
}

export function presentCreatureName(name: string, locale: Locale): string {
  return displayCreature(name, locale);
}

export function presentItemLabel(label: string, locale: Locale): string {
  return displayInventoryLabel(label, locale);
}
