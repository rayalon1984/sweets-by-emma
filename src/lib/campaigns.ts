import type { ISODate } from './dates';

export interface CampaignWindow {
  promote_from: ISODate;
  start: ISODate;
  end: ISODate;
  extra_order_dates?: ISODate[];
}

export type CampaignState = 'upcoming' | 'promoting' | 'live' | 'ended';

export function campaignState(c: CampaignWindow, today: ISODate): CampaignState {
  if (today > c.end) return 'ended';
  if (today >= c.start) return 'live';
  if (today >= c.promote_from) return 'promoting';
  return 'upcoming';
}

/** Campaigns that should show a banner today (promoting or live). */
export function visibleCampaigns<T extends CampaignWindow>(all: T[], today: ISODate): T[] {
  return all
    .filter((c) => {
      const s = campaignState(c, today);
      return s === 'promoting' || s === 'live';
    })
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** Extra order days opened by every campaign that has not ended yet. */
export function campaignExtraDates(all: CampaignWindow[], today: ISODate): ISODate[] {
  return all
    .filter((c) => campaignState(c, today) !== 'ended')
    .flatMap((c) => c.extra_order_dates ?? []);
}
