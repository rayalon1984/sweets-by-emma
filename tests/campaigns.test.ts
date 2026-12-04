import { describe, expect, it } from 'vitest';
import { campaignExtraDates, campaignState, visibleCampaigns } from '../src/lib/campaigns';

const hanukkah = { promote_from: '2026-11-15', start: '2026-12-04', end: '2026-12-12', extra_order_dates: ['2026-12-04'] };

describe('campaigns', () => {
  it('moves through upcoming, promoting, live, ended', () => {
    expect(campaignState(hanukkah, '2026-11-01')).toBe('upcoming');
    expect(campaignState(hanukkah, '2026-11-15')).toBe('promoting');
    expect(campaignState(hanukkah, '2026-12-12')).toBe('live');
    expect(campaignState(hanukkah, '2026-12-13')).toBe('ended');
  });

  it('shows banners only while promoting or live', () => {
    expect(visibleCampaigns([hanukkah], '2026-11-01')).toHaveLength(0);
    expect(visibleCampaigns([hanukkah], '2026-11-20')).toHaveLength(1);
    expect(visibleCampaigns([hanukkah], '2026-12-20')).toHaveLength(0);
  });

  it('collects extra order dates only from campaigns that have not ended', () => {
    expect(campaignExtraDates([hanukkah], '2026-11-20')).toEqual(['2026-12-04']);
    expect(campaignExtraDates([hanukkah], '2026-12-20')).toEqual([]);
  });
});
