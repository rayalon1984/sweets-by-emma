import { describe, expect, it } from 'vitest';
import { toVisualOrder, wrapLines } from '../src/lib/textLayout';

describe('toVisualOrder (left-to-right drawing order)', () => {
  it('reverses Hebrew', () => {
    expect(toVisualOrder('אבג')).toBe('גבא');
  });
  it('keeps numbers and Latin words readable inside Hebrew', () => {
    expect(toVisualOrder('אב 12 גד')).toBe('דג 12 בא');
    expect(toVisualOrder('אב Emma')).toBe('Emma בא');
  });
  it('mirrors brackets', () => {
    expect(toVisualOrder('(אב)')).toBe('(בא)');
  });
  it('leaves English alone', () => {
    expect(toVisualOrder('Event trays')).toBe('Event trays');
  });
});

describe('wrapLines', () => {
  const measure = (s: string) => s.length;
  it('breaks on words', () => {
    expect(wrapLines('aaa bbb ccc', 7, measure)).toEqual(['aaa bbb', 'ccc']);
  });
  it('keeps an over-long word on its own line', () => {
    expect(wrapLines('aaaaaaaaaa b', 5, measure)).toEqual(['aaaaaaaaaa', 'b']);
  });
  it('does not start a line with a separator dash', () => {
    expect(wrapLines('aaa bbb - ccc', 7, measure)).toEqual(['aaa', 'bbb -', 'ccc']);
  });
});
