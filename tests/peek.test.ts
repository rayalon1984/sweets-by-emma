import { describe, expect, it } from 'vitest';
import { shouldPeek, type PeekState } from '../src/lib/peek';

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
