import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CharacterWizard } from './CharacterWizard';
import { LocaleProvider } from './i18n';
import type { ReferenceCatalog } from './types';
import catalogJson from './test/referenceCatalogMvp.json';

const catalog = catalogJson as ReferenceCatalog;

function renderWizard() {
  localStorage.setItem('app_locale', 'en');
  return render(
    <LocaleProvider>
      <CharacterWizard
        catalog={catalog}
        presets={[]}
        spells={[]}
        busy={false}
        error={null}
        onCreate={() => {}}
        onPreset={() => {}}
        onCancel={() => {}}
      />
    </LocaleProvider>,
  );
}

function continueButton() {
  return screen.getByRole('button', { name: /^Continue$/i });
}

describe('CharacterWizard continue gate', () => {
  beforeEach(() => {
    renderWizard();
    fireEvent.click(screen.getByRole('button', { name: /step-by-step wizard/i }));
  });

  it('keeps Continue disabled until a race is selected', () => {
    expect(screen.getByRole('heading', { name: /choose a species/i })).toBeTruthy();
    expect(continueButton()).toBeDisabled();
    fireEvent.click(continueButton());
    expect(screen.getByRole('heading', { name: /choose a species/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /human/i }));
    expect(continueButton()).toBeEnabled();
  });

  it('does not skip the class step on a double advance', () => {
    fireEvent.click(screen.getByRole('button', { name: /human/i }));
    fireEvent.click(continueButton());
    fireEvent.click(continueButton());
    expect(screen.getByRole('heading', { name: /choose a class/i })).toBeTruthy();
    expect(continueButton()).toBeDisabled();
    expect(screen.queryByRole('heading', { name: /choose a background/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /fighter/i }));
    expect(screen.getByText(/Second Wind and a fighting style/i)).toBeInTheDocument();
    expect(continueButton()).toBeEnabled();
  });

  it('lets a new player choose motivation and campaign style before entering play', () => {
    fireEvent.click(screen.getByRole('button', { name: /back/i }));
    fireEvent.click(screen.getByRole('button', { name: /quick generate/i }));

    expect(screen.getByRole('heading', { name: /name and campaign tone/i })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/\d+ \([+-]\d+\)/);
    expect(screen.getByRole('status')).not.toHaveTextContent(/\+\d{2}/);
    expect(screen.getByRole('group', { name: /hero motivation/i })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /hero motivation/i })).toHaveTextContent(/Protect someone/i);
    expect(screen.getByText('Narrative tone')).toBeInTheDocument();
    expect(screen.getByText('Humor')).toBeInTheDocument();

    const motive = screen.getByRole('button', { name: /Uncover the secret of my past/i });
    fireEvent.click(motive);
    expect(motive).toHaveAttribute('aria-pressed', 'true');

    const dark = screen.getByRole('button', { name: /Dark.*Leans into dread/i });
    fireEvent.click(dark);
    expect(dark).toHaveAttribute('aria-pressed', 'true');
  });
});
