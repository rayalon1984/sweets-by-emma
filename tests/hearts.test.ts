import { describe, expect, it } from 'vitest';
import { parseHearts, toggleHeart } from '../src/lib/hearts';

describe('hearts', () => {
  it('reads a stored list', () => {
    expect(parseHearts('["a","b"]')).toEqual(['a', 'b']);
  });

  it('ignores missing or broken storage', () => {
    expect(parseHearts(null)).toEqual([]);
    expect(parseHearts('{nope')).toEqual([]);
    expect(parseHearts('{"a":1}')).toEqual([]);
    expect(parseHearts('[1,"a"]')).toEqual(['a']);
  });

  it('adds and removes a heart', () => {
    expect(toggleHeart(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleHeart(['a', 'b'], 'a')).toEqual(['b']);
  });
});
