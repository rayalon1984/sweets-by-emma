import { describe, expect, it } from 'vitest';
import { otherTheme, resolveTheme, themeBootScript } from '../src/lib/theme';

describe('theme', () => {
  it('defaults to cream', () => {
    expect(resolveTheme(null, false)).toBe('cream');
  });

  it('follows the phone dark mode when nothing is saved', () => {
    expect(resolveTheme(null, true)).toBe('choc');
  });

  it('a saved choice beats the phone setting', () => {
    expect(resolveTheme('cream', true)).toBe('cream');
    expect(resolveTheme('choc', false)).toBe('choc');
  });

  it('ignores broken storage', () => {
    expect(resolveTheme('purple', false)).toBe('cream');
    expect(resolveTheme('', true)).toBe('choc');
  });

  it('flips between the two', () => {
    expect(otherTheme('cream')).toBe('choc');
    expect(otherTheme('choc')).toBe('cream');
  });

  it('boot script is valid standalone JavaScript', () => {
    expect(() => new Function(themeBootScript)).not.toThrow();
    expect(themeBootScript).not.toContain('import');
  });
});
