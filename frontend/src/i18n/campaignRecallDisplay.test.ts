import { describe, expect, it } from 'vitest';
import {
  displayCampaignRecall,
  displayCampaignRecallLine,
  firstCampaignRecallSummary,
} from './campaignRecallDisplay';

describe('campaign recall presentation', () => {
  const brokenMoonToken = {
    fact_id: 'clue:corridor:broken_moon_brass_token',
    summary:
      'You logged a brass token stamped with a broken moon in the corridor silt — a Goblin Market fence mark Mara and Nib both recognize.',
  };
  const caldusWardenReport = {
    fact_id: 'story:caldus:warden_victory_reported',
    summary: 'Caldus remembers you brought word that the Bell Warden fell.',
  };
  const caldusGreenHandQuest = {
    fact_id: 'story:caldus:green_hand_toll_quest',
    summary:
      'Caldus asked you to silence the false tolls at the Moonbroken Landing — the road runs past the Goblin Market.',
  };
  const nibPersuasionFailure = {
    fact_id: 'challenge:nib:bell_persuasion_failed',
    summary: 'Nib resisted your appeal for the shrine bell — that Persuasion approach is spent, but proof and other approaches remain.',
  };
  const nibLedgerTrade = {
    fact_id: 'bargain:nib:ledger_traded_for_shrine_bell',
    summary: 'You traded the bandit ledger to Nib for the shrine bell — Caldus can no longer use those pages to prepare against the Bell Chorus.',
  };
  const echoWardFought = {
    fact_id: 'story:hero:echo_ward_fought',
    summary:
      'You shattered the Echo Ward haunt in steel — muted brass dust marks the blade-work; '
      + 'Caldus feels the missing warning, and Nib smells scavenger luck.',
  };
  const greenHandCourier = {
    fact_id: 'story:hero:green_hand_courier_met',
    summary: 'A Green Hand runner recognized you as a paying customer and opened the Soft Ledger Cut.',
  };
  const greenHandCustomerRate = {
    fact_id: 'story:hero:green_hand_customer_rate',
    summary: "You paid Rell's customer rate at the Moonbroken Landing — the Soft Ledger now opens cheaper hush prices.",
  };

  it('explains a known Chapter One memory in Czech by its stable fact ID', () => {
    const line = displayCampaignRecall(brokenMoonToken, 'cs');
    expect(line).toContain('mosazný žeton');
    expect(line).toContain('rozlomeným měsícem');
    expect(line).not.toContain('You logged');
  });

  it('preserves the engine summary verbatim in English', () => {
    expect(displayCampaignRecall(brokenMoonToken, 'en')).toBe(brokenMoonToken.summary);
  });

  it('localizes Caldus’s chapter coda by stable fact ID and keeps its English source line', () => {
    expect(displayCampaignRecall(caldusWardenReport, 'cs'))
      .toBe('Caldus si pamatuje, že jsi mu oznámil pád Strážce zvonu.');
    expect(displayCampaignRecall(caldusWardenReport, 'en')).toBe(caldusWardenReport.summary);
  });

  it('localizes the active Green Hand handoff without generic hero wording', () => {
    expect(displayCampaignRecall(caldusGreenHandQuest, 'en')).not.toContain('hero asked hero');
    expect(displayCampaignRecall(caldusGreenHandQuest, 'cs'))
      .toContain('falešné mýto na Rozlomeném přístavišti');
  });

  it('keeps post-coda Green Hand recall specific in both locales', () => {
    expect(displayCampaignRecall(greenHandCourier, 'en')).toBe(greenHandCourier.summary);
    expect(displayCampaignRecall(greenHandCourier, 'en')).not.toContain('You met green hand courier');
    expect(displayCampaignRecall(greenHandCourier, 'cs'))
      .toContain('platícího zákazníka');
    expect(displayCampaignRecall(greenHandCourier, 'cs')).not.toContain('You met');
  });

  it('explains why the Green Hand customer rate matters', () => {
    expect(displayCampaignRecall(greenHandCustomerRate, 'en')).toBe(greenHandCustomerRate.summary);
    expect(displayCampaignRecall(greenHandCustomerRate, 'cs')).toContain('levnější ceny za mlčení');
    expect(displayCampaignRecall(greenHandCustomerRate, 'cs')).not.toContain('You paid');
  });

  it('localizes Echo Ward steel recall by stable fact ID', () => {
    expect(displayCampaignRecall(echoWardFought, 'cs')).toContain('ocelí');
    expect(displayCampaignRecall(echoWardFought, 'cs')).not.toContain('shattered');
    expect(displayCampaignRecall(echoWardFought, 'en')).toBe(echoWardFought.summary);
  });

  it('localizes Nib’s failed approach and trade consequences without changing English facts', () => {
    expect(displayCampaignRecall(nibPersuasionFailure, 'cs'))
      .toContain('Tento přístup je vyčerpaný');
    expect(displayCampaignRecall(nibPersuasionFailure, 'en')).toBe(nibPersuasionFailure.summary);
    expect(displayCampaignRecall(nibLedgerTrade, 'cs'))
      .toContain('Caldus už tyto stránky nemůže použít');
    expect(displayCampaignRecall(nibLedgerTrade, 'en')).toBe(nibLedgerTrade.summary);
  });

  it('uses a readable Czech fallback for unknown recall IDs without leaking English', () => {
    const unknown = { fact_id: 'future:unknown:memory', summary: 'You opened a hidden door.' };
    expect(displayCampaignRecall(unknown, 'cs')).toBe('Svět si uchovává stopu tvého dřívějšího rozhodnutí.');
  });

  it('localizes a scene fact only when it matches a campaign recall row', () => {
    expect(displayCampaignRecallLine(brokenMoonToken.summary, [brokenMoonToken], 'cs'))
      .toContain('mosazný žeton');
    expect(displayCampaignRecallLine('The altar is cracked.', [brokenMoonToken], 'cs')).toBeNull();
  });

  it('selects the latest non-empty recall when no quest-resume priority applies', () => {
    expect(firstCampaignRecallSummary([
      { fact_id: 'empty', summary: '  ' },
      caldusWardenReport,
      brokenMoonToken,
    ], 'cs')).toContain('rozlomeným měsícem');
  });

  it('prefers Echo Ward steel on quest resume over older Chapter One recall', () => {
    expect(firstCampaignRecallSummary([caldusWardenReport, echoWardFought], 'en')).toBe(echoWardFought.summary);
  });
});
