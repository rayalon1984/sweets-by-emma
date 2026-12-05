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

export function shouldPeek(s: PeekState): boolean {
  return !s.reducedMotion && !s.alreadyShown && s.view === 'feed' && s.scrollTop === 0 && s.visibleCards > 1;
}
