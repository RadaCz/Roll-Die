import { describe, expect, it } from 'vitest';
import { extractMoralChoiceOptions } from './AdventureScreen';

describe('extractMoralChoiceOptions', () => {
  it('extracts authored slash-separated moral options', () => {
    expect(
      extractMoralChoiceOptions(
        "You can help him ('help the bandit' / 'give potion') or refuse him ('ignore the wounded bandit' / 'walk past').",
      ),
    ).toEqual(['help the bandit', 'give potion', 'ignore the wounded bandit', 'walk past']);
  });

  it('does not turn apostrophes in ordinary narration into fake choices', () => {
    expect(
      extractMoralChoiceOptions(
        "New discovery: Rustic hospitality — Mara's bond eases the waterway stalker's lash (Dexterity / Perception DC −2 when you face it).",
      ),
    ).toBeNull();
  });
});
