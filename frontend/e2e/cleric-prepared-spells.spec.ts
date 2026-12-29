import { expect, test } from '@playwright/test';
import {
  fetchCharacterState,
  postGameAction,
} from './chapter-one-e2e-helpers.ts';
import { apiTelegramToken, signedTelegramInitData } from './telegram.ts';
import { E2E_API_BASE, E2E_TELEGRAM_ID } from './test-config.ts';

type PreparationFacts = {
  can_prepare: boolean;
  available: string[];
  selected: string[];
  budget: number;
};

type CharacterStateWithPreparation = Awaited<ReturnType<typeof fetchCharacterState>> & {
  spell_preparation: PreparationFacts;
  total_turns?: number;
  turn_count?: number;
};

async function createCleric(request: Parameters<typeof fetchCharacterState>[0], token: string) {
  const response = await request.post(`${E2E_API_BASE}/characters`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      name: 'Prepared Spells E2E',
      race: 'human',
      character_class: 'cleric',
      divine_domain: 'life',
      cantrips: ['Guidance', 'Sacred Flame', 'Spare the Dying'],
      level_one_spells: ['Healing Word', 'Shield of Faith', 'Cure Wounds', 'Bless'],
      abilities: { strength: 10, dexterity: 12, constitution: 12, intelligence: 10, wisdom: 15, charisma: 10 },
    },
  });
  expect(response).toBeOK();
  return response.json() as Promise<{ id: string }>;
}

test('cleric preparation is a persisted safe-refuge choice, not a free-text promise', async ({ request }, testInfo) => {
  const telegramId = E2E_TELEGRAM_ID.classIdentity + 100 + testInfo.workerIndex;
  const token = await apiTelegramToken(request, signedTelegramInitData(telegramId));
  const hero = await createCleric(request, token);
  const initial = await fetchCharacterState(request, token, hero.id) as CharacterStateWithPreparation;

  expect(initial.location).toBe('The Whispering Cellar');
  expect(initial.spell_preparation.can_prepare).toBe(true);
  expect(initial.spell_preparation.budget).toBeGreaterThan(0);
  const replacement = initial.spell_preparation.available.find(
    spell => !initial.spell_preparation.selected.includes(spell),
  );
  expect(replacement).toBeTruthy();
  const chosen = [
    replacement!,
    ...initial.spell_preparation.selected.filter(spell => spell !== replacement).slice(
      0,
      initial.spell_preparation.budget - 1,
    ),
  ];
  expect(chosen).toHaveLength(initial.spell_preparation.budget);

  const totalTurns = initial.total_turns;
  const turnCount = initial.turn_count;
  await postGameAction(request, token, hero.id, `prepare spells: ${chosen.join(' and ')}`);
  const prepared = await fetchCharacterState(request, token, hero.id) as CharacterStateWithPreparation;
  expect(prepared.prepared_spells).toEqual(expect.arrayContaining(chosen));
  expect(prepared.spell_preparation.selected).toEqual(expect.arrayContaining(chosen));
  expect(prepared.total_turns).toBe(totalTurns);
  expect(prepared.turn_count).toBe(turnCount);

  await postGameAction(request, token, hero.id, 'prepare spells: not a real spell');
  const rejected = await fetchCharacterState(request, token, hero.id) as CharacterStateWithPreparation;
  expect(rejected.prepared_spells).toEqual(prepared.prepared_spells);
  expect(rejected.total_turns).toBe(totalTurns);
  expect(rejected.turn_count).toBe(turnCount);

  const reloaded = await fetchCharacterState(request, token, hero.id) as CharacterStateWithPreparation;
  expect(reloaded.spell_preparation.selected).toEqual(expect.arrayContaining(chosen));
});
