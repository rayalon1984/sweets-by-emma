import { describe, expect, it } from 'vitest';
import { shouldNudgeRail, shouldPeek, type PeekState, type RailNudgeState } from '../src/lib/peek';

const base: PeekState = { reducedMotion: false, alreadyShown: false, view: 'feed', scrollTop: 0, visibleCards: 3 };

describe('shouldPeek', () => {
  it('runs on a fresh visit at the top of the feed', () => {
    expect(shouldPeek(base)).toBe(true);
  });
  it('never runs with reduced motion', () => {
    expect(shouldPeek({ ...base, reducedMotion: true })).toBe(false);
  });
  it('runs once per visit', () => {
    expect(shouldPeek({ ...base, alreadyShown: true })).toBe(false);
  });
  it('skips the catalogue grid', () => {
    expect(shouldPeek({ ...base, view: 'grid' })).toBe(false);
  });
  it('skips once the visitor has already scrolled', () => {
    expect(shouldPeek({ ...base, scrollTop: 120 })).toBe(false);
  });
  it('skips when there is nothing below', () => {
    expect(shouldPeek({ ...base, visibleCards: 1 })).toBe(false);
  });
});

const rail: RailNudgeState = { reducedMotion: false, alreadyShown: false, view: 'feed', scrollLeft: 0, visibleSlides: 3 };

describe('shouldNudgeRail', () => {
  it('runs the first time the rail is on screen', () => {
    expect(shouldNudgeRail(rail)).toBe(true);
  });
  it('never runs with reduced motion', () => {
    expect(shouldNudgeRail({ ...rail, reducedMotion: true })).toBe(false);
  });
  it('runs once, not again on later visits', () => {
    expect(shouldNudgeRail({ ...rail, alreadyShown: true })).toBe(false);
  });
  it('skips the catalogue grid', () => {
    expect(shouldNudgeRail({ ...rail, view: 'grid' })).toBe(false);
  });
  it('skips once the visitor has swiped sideways (RTL scrolls negative)', () => {
    expect(shouldNudgeRail({ ...rail, scrollLeft: -375 })).toBe(false);
    expect(shouldNudgeRail({ ...rail, scrollLeft: 375 })).toBe(false);
  });
  it('skips a rail with a single cake', () => {
    expect(shouldNudgeRail({ ...rail, visibleSlides: 1 })).toBe(false);
  });
});
