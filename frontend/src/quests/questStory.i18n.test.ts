import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const QUEST_STORY = path.join(path.dirname(fileURLToPath(import.meta.url)), 'questStory.ts');
const I18N = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'i18n.tsx');

function authoredMilestoneKeys(source: string): string[] {
  const milestoneKeys = [...source.matchAll(/messageKey:\s*'((?:\\.|[^'\\])*)'/g)]
    .map(match => match[1].replace(/\\'/g, "'"));
  const returnedCopy = [...source.matchAll(/return\s+'((?:\\.|[^'\\])*)'/g)]
    .map(match => match[1].replace(/\\'/g, "'"))
    .filter(Boolean);
  return [...milestoneKeys, ...returnedCopy];
}

function czechKeys(source: string): Set<string> {
  const start = source.indexOf('const cs: Record<string, string> = {');
  const end = source.indexOf('\n};', start);
  const keys = new Set<string>();
  const body = source.slice(start, end);
  for (const match of body.matchAll(/^\s*(['"])((?:\\.|(?!\1).)*)\1\s*:/gm)) {
    keys.add(match[2].replace(/\\'/g, "'").replace(/\\"/g, '"'));
  }
  for (const match of body.matchAll(/^\s*([A-Za-z][\w]*)\s*:/gm)) keys.add(match[1]);
  return keys;
}

describe('quest chronicle localization contract', () => {
  it('keeps every learned milestone available in Czech', () => {
    const keys = authoredMilestoneKeys(readFileSync(QUEST_STORY, 'utf8'));
    const translations = czechKeys(readFileSync(I18N, 'utf8'));
    const missing = [...new Set(keys)].filter(key => !translations.has(key));
    expect(missing, `Missing Czech quest milestone keys: ${missing.join(' | ')}`).toEqual([]);
  });
});
