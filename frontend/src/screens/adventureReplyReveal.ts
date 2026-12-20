/** UI-only lifecycle for revealing a settled adventure reply. Never changes game state. */
export interface ReplyRevealState {
  heroId: string;
  settledEventId: number | undefined;
  submitted: boolean;
}

export function advanceReplyReveal(
  previous: ReplyRevealState,
  heroId: string,
  eventId: number | undefined,
  busy: boolean,
): { state: ReplyRevealState; reveal: boolean } {
  // A different hero's history is not the result of the previous hero's action.
  if (previous.heroId !== heroId) {
    return { state: { heroId, settledEventId: eventId, submitted: false }, reveal: false };
  }
  if (busy) {
    return { state: { ...previous, submitted: true }, reveal: false };
  }
  return {
    state: { heroId, settledEventId: eventId, submitted: false },
    reveal: previous.submitted && eventId !== undefined && eventId !== previous.settledEventId,
  };
}

/** Reveal a settled reply inside the adventure scrollport (prefer the newest lines when clipped below). */
export function replyScrollDelta(
  viewport: { top: number; bottom: number },
  reply: { top: number; bottom: number },
): number {
  if (viewport.bottom <= viewport.top || reply.bottom <= reply.top) return 0;
  if (reply.top >= viewport.top && reply.bottom <= viewport.bottom) return 0;
  if (reply.bottom > viewport.bottom) return reply.bottom - viewport.bottom;
  if (reply.top < viewport.top) return reply.top - viewport.top;
  return 0;
}

/**
 * Mobile scene-dominant: keep the world-stage glance on screen.
 * Scroll only until the reply headline enters the viewport — not until long prose fits.
 */
export function replyScrollDeltaSceneFirst(
  viewport: { top: number; bottom: number },
  reply: { top: number; bottom: number },
  paddingBottom = 16,
): number {
  if (viewport.bottom <= viewport.top || reply.bottom <= reply.top) return 0;
  const fold = viewport.bottom - paddingBottom;
  if (reply.top >= viewport.top && reply.top <= fold) return 0;
  if (reply.top > fold) return reply.top - fold;
  if (reply.top < viewport.top) return reply.top - viewport.top;
  return 0;
}

/** Cap a downward scroll so at least `minVisiblePx` of the anchor element stays in view. */
export function capScrollDeltaForAnchor(
  delta: number,
  viewport: { top: number; bottom: number },
  anchor: { top: number; bottom: number },
  minVisiblePx: number,
): number {
  if (delta <= 0 || minVisiblePx <= 0) return delta;
  const anchorBottomAfter = anchor.bottom - delta;
  const minBottom = viewport.top + minVisiblePx;
  if (anchorBottomAfter >= minBottom) return delta;
  return Math.max(0, anchor.bottom - minBottom);
}
