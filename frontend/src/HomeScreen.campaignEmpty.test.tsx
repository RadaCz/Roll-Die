import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from './i18n';
import { HomeScreen } from './GameScreens';

describe('HomeScreen campaign empty (queue #4)', () => {
  it('shows a single fantasy empty panel with primary CTA and no stat grid', () => {
    const onCreate = vi.fn();
    render(
      <LocaleProvider>
        <HomeScreen
          character={null}
          characters={[]}
          presets={[]}
          economy={null}
          events={[]}
          onContinue={vi.fn()}
          onCreate={onCreate}
          onPreset={vi.fn()}
        />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('overview-campaign-empty')).toBeInTheDocument();
    expect(screen.queryByText(/NARRATOR CREDITS|KREDITY/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Create your character/i }));
    expect(onCreate).toHaveBeenCalledTimes(1);
  });
});