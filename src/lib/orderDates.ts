import festivals from '../data/holidays/festivals.json';
import { addDays, weekday, type ISODate } from './dates';

// Generated from the Hebcal files by scripts/campaigns/fetch-holidays.ts.
const FESTIVALS = new Set<ISODate>(festivals);

export interface OrderRules {
  /** Weekdays she bakes for, 0 = Sunday. Default Sun-Thu. */
  orderDays: number[];
  /** Minimum calendar days between today and the pickup date. */
  leadDays: number;
  /** Days she is closed, even if they are normal order days. */
  closedDates: ISODate[];
  /** Extra days opened by an active campaign (Friday, holiday eve). */
  extraDates: ISODate[];
}

export function isOrderable(date: ISODate, today: ISODate, rules: OrderRules): boolean {
  if (date < addDays(today, rules.leadDays)) return false;
  // Closed days and festivals win over a campaign's extra days.
  if (rules.closedDates.includes(date) || FESTIVALS.has(date)) return false;
  if (rules.extraDates.includes(date)) return true;
  return rules.orderDays.includes(weekday(date));
}

/** The next `count` dates a customer can pick, scanning up to `horizon` days ahead. */
export function nextOrderableDates(
  today: ISODate,
  rules: OrderRules,
  count = 14,
  horizon = 90,
): ISODate[] {
  const out: ISODate[] = [];
  for (let i = 0; i <= horizon && out.length < count; i++) {
    const d = addDays(today, i);
    if (isOrderable(d, today, rules)) out.push(d);
  }
  return out;
}
