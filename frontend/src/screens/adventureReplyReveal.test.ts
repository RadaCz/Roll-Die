import { describe, expect, it } from 'vitest';
import {
  advanceReplyReveal,
  capScrollDeltaForAnchor,
  compactOpeningSituationScrollDelta,
  replyScrollDelta,
  replyScrollDeltaSceneFirst,
  scrollDeltaKeepingPlateAndReply,
  type ReplyRevealState,
} from './adventureReplyReveal';

const initial: ReplyRevealState = { heroId: 'hero-a', settledEventId: 1, submitted: false };

describe('adventure reply reveal', () => {
  it('reveals only once after a submitted turn settles, including streamed events', () => {
    const pending = advanceReplyReveal(initial, 'hero-a', 1, true);
    const streamed = advanceReplyReveal(pending.state, 'hero-a', 2, true);
    expect(streamed.reveal).toBe(false);
    const settled = advanceReplyReveal(streamed.state, 'hero-a', 2, false);
    expect(settled.reveal).toBe(true);
    expect(advanceReplyReveal(settled.state, 'hero-a', 2, false).reveal).toBe(false);
  });
  it('does not jump on reload, background updates, rejected turns or hero changes', () => {
    expect(advanceReplyReveal(initial, 'hero-a', 2, false).reveal).toBe(false);
    const pending = advanceReplyReveal(initial, 'hero-a', 1, true).state;
    expect(advanceReplyReveal(pending, 'hero-a', 1, false).reveal).toBe(false);
    const switched = advanceReplyReveal(pending, 'hero-b', 9, false);
    expect(switched.reveal).toBe(false);
    expect(switched.state.submitted).toBe(false);
    expect(advanceReplyReveal(switched.state, 'hero-b', 10, false).reveal).toBe(false);
  });
  it('does not reveal an absent event', () => {
    const pending = advanceReplyReveal(initial, 'hero-a', 1, true).state;
    expect(advanceReplyReveal(pending, 'hero-a', undefined, false).reveal).toBe(false);
  });
  it('reveals a reply clipped below the scrollport (newest lines first)', () => {
    const viewport = { top: 100, bottom: 300 };
    expect(replyScrollDelta(viewport, { top: 320, bottom: 400 })).toBe(100);
    expect(replyScrollDelta(viewport, { top: 320, bottom: 720 })).toBe(420);
    expect(replyScrollDelta(viewport, { top: 70, bottom: 400 })).toBe(100);
    expect(replyScrollDelta(viewport, { top: 70, bottom: 150 })).toBe(-30);
    expect(replyScrollDelta(viewport, { top: 120, bottom: 250 })).toBe(0);
    expect(replyScrollDelta(viewport, { top: 120, bottom: 120 })).toBe(0);
  });

  it('scene-first scroll fits a beat that is shorter than the scrollport', () => {
    const viewport = { top: 100, bottom: 300 };
    expect(replyScrollDeltaSceneFirst(viewport, { top: 120, bottom: 250 })).toBe(0);
    expect(replyScrollDeltaSceneFirst(viewport, { top: 200, bottom: 350 })).toBe(66);
    expect(replyScrollDeltaSceneFirst(viewport, { top: 320, bottom: 720 })).toBe(220);
  });

  it('scene-first scroll aligns tall beats at the top instead of bottom-flush', () => {
    const viewport = { top: 100, bottom: 300 };
    expect(replyScrollDeltaSceneFirst(viewport, { top: 180, bottom: 720 })).toBe(80);
  });

  it('caps downward scroll so the world stage stays partially visible', () => {
    const viewport = { top: 100, bottom: 400 };
    const anchor = { top: 80, bottom: 220 };
    expect(capScrollDeltaForAnchor(200, viewport, anchor, 72)).toBe(48);
    expect(capScrollDeltaForAnchor(30, viewport, anchor, 72)).toBe(30);
  });

  it('caps downward scroll against the painted plate rather than the taller stage', () => {
    const viewport = { top: 79, bottom: 448 };
    const plate = { top: 79, bottom: 207 };
    const stage = { top: 79, bottom: 309 };
    expect(capScrollDeltaForAnchor(158, viewport, stage, 72)).toBe(158);
    expect(capScrollDeltaForAnchor(158, viewport, plate, 72)).toBe(56);
  });

  it('keeps a plate glance when the reply still starts inside the scrollport', () => {
    const viewport = { top: 79, bottom: 448 };
    const plate = { top: 79, bottom: 207 };
    const reply = { top: 250, bottom: 360 };
    expect(scrollDeltaKeepingPlateAndReply(158, viewport, plate, reply)).toBe(56);
  });

  it('scrolls further on a short phone if a 72px plate glance would clip the reply', () => {
    const viewport = { top: 79, bottom: 280 };
    const plate = { top: 79, bottom: 207 };
    const reply = { top: 220, bottom: 360 };
    expect(capScrollDeltaForAnchor(158, viewport, plate, 72)).toBe(56);
    expect(scrollDeltaKeepingPlateAndReply(158, viewport, plate, reply)).toBe(92);
  });

  it('reveals the reply when a plate floor would leave it below the scrollport', () => {
    const viewport = { top: 146, bottom: 538 };
    const plate = { top: 146, bottom: 326 };
    const reply = { top: 685, bottom: 801 };
    expect(capScrollDeltaForAnchor(279, viewport, plate, 36)).toBe(144);
    expect(scrollDeltaKeepingPlateAndReply(279, viewport, plate, reply)).toBe(279);
  });

  it('scrolls further when a plate-top cap would still clip compact-opening stakes', () => {
    const viewport = { top: 120, bottom: 340 };
    const plate = { top: 120, bottom: 340 };
    const stake = { top: 300, bottom: 365 };
    const delta = compactOpeningSituationScrollDelta(viewport, plate, stake);
    expect(stake.bottom - delta).toBeLessThanOrEqual(viewport.bottom - 8);
    expect(delta).toBeGreaterThan(plate.top - (viewport.top + 12));
  });
});
