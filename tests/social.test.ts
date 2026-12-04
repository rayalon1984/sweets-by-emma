import { describe, expect, it } from 'vitest';
import { absoluteUrl, campaignPath, instagramUrl, isPublicProduct, productPath, whatsappChatUrl } from '../src/lib/social';

describe('isPublicProduct', () => {
  it('shows an active product with no hold', () => {
    expect(isPublicProduct({ active: true })).toBe(true);
  });
  it('fails closed on either flag', () => {
    expect(isPublicProduct({ active: false })).toBe(false);
    expect(isPublicProduct({ active: true, hold_reason: 'family OK needed' })).toBe(false);
  });
});

describe('paths', () => {
  it('builds product paths per language', () => {
    expect(productPath('he', 'cookies-box')).toBe('/p/cookies-box');
    expect(productPath('en', 'cookies-box')).toBe('/en/p/cookies-box');
  });
  it('makes absolute URLs from the configured site', () => {
    expect(absoluteUrl(new URL('https://example.pages.dev'), '/p/x')).toBe('https://example.pages.dev/p/x');
  });
});

describe('campaignPath', () => {
  const live = new Set(['designed-cake']);
  it('opens the first public product of the campaign', () => {
    expect(campaignPath('en', [{ id: 'party-set' }, { id: 'designed-cake' }], live)).toBe('/en/p/designed-cake');
  });
  it('falls back to the home page when none of its products is public', () => {
    expect(campaignPath('he', [{ id: 'party-set' }], live)).toBe('/');
    expect(campaignPath('en', [], live)).toBe('/en/');
  });
});

describe('instagramUrl', () => {
  it('accepts a handle, @handle or profile URL', () => {
    for (const v of ['sweets.by_emma', '@sweets.by_emma', 'https://www.instagram.com/sweets.by_emma/?hl=he'])
      expect(instagramUrl(v)).toBe('https://www.instagram.com/sweets.by_emma/');
  });
  it('is empty when unset or not a handle', () => {
    expect(instagramUrl('')).toBeUndefined();
    expect(instagramUrl('  ')).toBeUndefined();
    expect(instagramUrl('not a handle')).toBeUndefined();
    expect(instagramUrl('https://example.com/someone')).toBeUndefined();
  });
});

describe('whatsappChatUrl', () => {
  it('opens a chat with the normalized number', () => {
    expect(whatsappChatUrl('050-000-0000')).toBe('https://wa.me/972500000000');
  });
  it('is empty when no number is set', () => {
    expect(whatsappChatUrl('')).toBeUndefined();
    expect(whatsappChatUrl('-')).toBeUndefined();
  });
});
