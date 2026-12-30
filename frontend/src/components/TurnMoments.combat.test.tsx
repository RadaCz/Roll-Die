import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CombatVictoryOverlay, DefeatOverlay, HardcoreDefeatOverlay } from './TurnMoments';
import type { Character } from '../types';

vi.mock('../i18n', () => ({
  useI18n: () => ({
    t: (key: string) => key,
    locale: 'cs' as const,
  }),
}));

describe('AC16-3 combat outcome overlays', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders victory card with rewards', () => {
    render(
      <CombatVictoryOverlay
        rewards={{ xp: 50, gold: 0, lootLines: [], storyLines: [], foeName: 'Goblin scout' }}
        onDismiss={() => undefined}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Victory' })).toBeInTheDocument();
    expect(screen.getByText(/Experience gained/)).toBeInTheDocument();
  });

  it('renders boss aftermath story lines before the reward list', () => {
    render(
      <CombatVictoryOverlay
        rewards={{
          xp: 200,
          gold: 25,
          lootLines: [],
          storyLines: [
            'Return to Caldus at the Shrine of the Forgotten — he will want to hear how the Warden fell.',
            'Quiet mercy in the Vault denied the Warden\'s first reaction — that breath still lingers as the pit falls silent.',
          ],
          foeName: 'Bell Warden',
        }}
        onDismiss={() => undefined}
      />,
    );
    expect(screen.getByTestId('combat-victory-story')).toBeInTheDocument();
    expect(screen.getByText(/Return to Caldus/i)).toBeInTheDocument();
    expect(screen.getByText(/quiet mercy/i)).toBeInTheDocument();
  });

  it('keeps victory rewards visible until the player continues', () => {
    const onDismiss = vi.fn();
    render(
      <CombatVictoryOverlay
        rewards={{ xp: 40, gold: 5, lootLines: ['Rusty key'], storyLines: [], foeName: 'Alerted bandit captain' }}
        onDismiss={onDismiss}
      />,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Experience gained/)).toBeInTheDocument();
    expect(screen.getByText(/Gold gained/)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(onDismiss).not.toHaveBeenCalled();
    expect(screen.getByText(/Experience gained/)).toBeInTheDocument();
    expect(screen.getByText(/Gold gained/)).toBeInTheDocument();

    screen.getByRole('button', { name: /Continue adventure/ }).click();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('Escape dismisses victory immediately', () => {
    const onDismiss = vi.fn();
    render(
      <CombatVictoryOverlay
        rewards={{ xp: 10, gold: 0, lootLines: [], storyLines: [], foeName: 'Goblin scout' }}
        onDismiss={onDismiss}
      />,
    );
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders defeat card with recovery hint', () => {
    render(<DefeatOverlay onDismiss={() => undefined} />);
    expect(screen.getByRole('heading', { name: 'You have been defeated' })).toBeInTheDocument();
    expect(screen.getByText(/try the fight again/i)).toBeInTheDocument();
  });

  it('shows the actual campaign phase on a hardcore death after Chapter One', () => {
    const character = {
      name: 'Vela',
      race: 'human',
      character_class: 'fighter',
      level: 4,
      gold: 12,
      total_turns: 37,
      quest_flags: {
        chapter_one_complete: true,
        green_hand_campaign_complete: true,
      },
      hardcore_mode: true,
    } as unknown as Character;

    render(<HardcoreDefeatOverlay character={character} onNewGame={() => undefined} />);

    expect(screen.getByText('Campaign phase: Echo Ward')).toBeInTheDocument();
    expect(screen.queryByText('Chapter One: completed')).not.toBeInTheDocument();
  });
});
