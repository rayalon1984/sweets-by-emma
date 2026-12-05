// The feed's one-time "there is more below" peek: when it may run.
export interface PeekState {
  reducedMotion: boolean;
  /** Already shown in this visit (sessionStorage). */
  alreadyShown: boolean;
  view: string | undefined;
  scrollTop: number;
  visibleCards: number;
}

export const PEEK_KEY = 'sbe:peek';

/** Remembered for good (localStorage): the sideways nudge shows once, not on every visit. */
export const RAIL_NUDGE_KEY = 'sbe:rail-nudge';

export interface RailNudgeState {
  reducedMotion: boolean;
  alreadyShown: boolean;
  view: string | undefined;
  /** The rail's own sideways scroll: a visitor who already swiped needs no hint. */
  scrollLeft: number;
  visibleSlides: number;
}

/** The cakes rail ("עוגות נוספות" in the brief) is a sideways row, not a dotted carousel: nudge it once so the next cake shows. */
export function shouldNudgeRail(s: RailNudgeState): boolean {
  return !s.reducedMotion && !s.alreadyShown && s.view === 'feed' && s.scrollLeft === 0 && s.visibleSlides > 1;
}

export function shouldPeek(s: PeekState): boolean {
  return !s.reducedMotion && !s.alreadyShown && s.view === 'feed' && s.scrollTop === 0 && s.visibleCards > 1;
}
