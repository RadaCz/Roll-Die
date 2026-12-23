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

export function replyVisibleRatio(
  viewport: { top: number; bottom: number },
  reply: { top: number; bottom: number },
  paddingBottom = 16,
): number {
  if (reply.bottom <= reply.top) return 1;
  const fold = viewport.bottom - paddingBottom;
  const visibleTop = Math.max(reply.top, viewport.top);
  const visibleBottom = Math.min(reply.bottom, fold);
  return Math.max(0, visibleBottom - visibleTop) / (reply.bottom - reply.top);
}

/**
 * Mobile scene-dominant: keep world-stage glance visible when possible, but show the
 * full latest beat when it fits (or align its top when prose scrolls inside the beat).
 */
export function replyScrollDeltaSceneFirst(
  viewport: { top: number; bottom: number },
  reply: { top: number; bottom: number },
  paddingBottom = 16,
): number {
  if (viewport.bottom <= viewport.top || reply.bottom <= reply.top) return 0;
  const fold = viewport.bottom - paddingBottom;
  if (replyVisibleRatio(viewport, reply, paddingBottom) >= 0.99) return 0;

  const height = reply.bottom - reply.top;
  const viewportSpan = fold - viewport.top;
  if (height <= viewportSpan) {
    if (reply.bottom > fold) return reply.bottom - fold;
    if (reply.top < viewport.top) return reply.top - viewport.top;
    return 0;
  }

  if (reply.top > viewport.top) return reply.top - viewport.top;
  if (reply.top < viewport.top) return reply.top - viewport.top;
  return reply.bottom - fold;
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

/**
 * Keep a painted-plate glance after a reply, but still bring the latest beat
 * into the scrollport on short phones where a 72px plate cap would hide it.
 */
export function scrollDeltaKeepingPlateAndReply(
  delta: number,
  viewport: { top: number; bottom: number },
  plate: { top: number; bottom: number },
  reply: { top: number; bottom: number },
  plateGlancePx = 72,
  plateFloorPx = 36,
): number {
  if (delta <= 0) return delta;
  const replyStartsInScrollport = (applied: number) =>
    reply.top - applied < viewport.bottom - 8;
  const plateSafe = capScrollDeltaForAnchor(delta, viewport, plate, plateGlancePx);
  const replyBottomAfter = reply.bottom - plateSafe;
  if (replyBottomAfter <= viewport.bottom - 8 && replyStartsInScrollport(plateSafe)) {
    return plateSafe;
  }
  const plateFloor = capScrollDeltaForAnchor(delta, viewport, plate, plateFloorPx);
  // A plate glance is useful only while the latest reply still starts in the scrollport.
  if (replyStartsInScrollport(plateFloor)) return plateFloor;
  return delta;
}

/** Opening compact scene: nudge play-chapter-main so stakes stay in the mobile scrollport. */
export function compactOpeningSituationScrollDelta(
  viewport: { top: number; bottom: number },
  plate: { top: number; bottom: number },
  anchor: { top: number; bottom: number },
  minPlateTopInset = 12,
): number {
  const stakeMargin = 8;
  let delta = 0;
  const stakeBottomLimit = viewport.bottom - stakeMargin;
  const overflow = anchor.bottom - stakeBottomLimit;
  if (overflow > 0.25) {
    delta = overflow;
  } else if (anchor.top < viewport.top + 4) {
    delta = anchor.top - viewport.top - 4;
  }
  if (delta <= 0) return 0;

  const stakeFits = (applied: number) => anchor.bottom - applied <= stakeBottomLimit;

  const plateTopFloor = viewport.top + minPlateTopInset;
  if (plate.top - delta >= plateTopFloor && stakeFits(delta)) return delta;

  const plateGlance = capScrollDeltaForAnchor(delta, viewport, plate, 72);
  if (stakeFits(plateGlance)) return plateGlance;

  const plateTopCap = Math.max(0, plate.top - plateTopFloor);
  if (stakeFits(plateTopCap)) return Math.min(delta, plateTopCap);

  const plateStrip = capScrollDeltaForAnchor(delta, viewport, plate, 36);
  if (stakeFits(plateStrip)) return plateStrip;

  return Math.min(delta, plateTopCap);
}
