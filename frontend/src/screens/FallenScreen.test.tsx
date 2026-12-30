import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LocaleProvider } from '../i18n';
import type { Character } from '../types';
import { FallenScreen } from './FallenScreen';

function renderFallen(character: Character) {
  return render(
    <LocaleProvider>
      <FallenScreen
        character={character}
        busy={false}
        onRevive={async () => undefined}
        onGoHub={() => undefined}
      />
    </LocaleProvider>,
  );
}

describe('FallenScreen campaign context', () => {
  it('keeps a fallen continuation hero in the current campaign chapter', () => {
    renderFallen({
      id: 'fallen-hero',
      name: 'Test',
      gold: 12,
      quest_flags: {
        green_hand_campaign_complete: true,
        echo_ward_complete: true,
        waterway_river_ledger_closed: true,
      },
    } as unknown as Character);

    expect(screen.getByText('YOUR NEXT CHAPTER')).toBeInTheDocument();
    expect(screen.queryByText('CHAPTER ONE')).not.toBeInTheDocument();
  });
});
