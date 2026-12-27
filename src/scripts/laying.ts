import { addDays, toDay, type Day } from './dates';
import type { EggData } from './store';

export const ALERT_DAYS = 3;
export const MIN_BASELINE_DAYS = 5;
const BASELINE_DAYS = 14;
const BASELINE_SPAN = 30;
/** The last three records may contain gaps, but must be reasonably recent. */
const RECENT_SPAN = 7;
/** Before this hour today's collection may not be finished, so it is not judged yet. */
export const DAY_COMPLETE_HOUR = 18;

export interface Laying {
  status: 'learning' | 'ok' | 'alert';
  /** Usual eggs per day for the current flock, or null while learning. */
  usual: number | null;
  /** Finished days still to be recorded before a decline can be detected. */
  daysNeeded: number;
  /** The low days; filled only for an alert. */
  lowDays: Day[];
  /** Average of the low days compared with usual, in % (positive = drop). */
  drop: number;
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const upper = sorted[mid] ?? 0;
  return sorted.length % 2 ? upper : ((sorted[mid - 1] ?? 0) + upper) / 2;
}

/**
 * Raises an alert when each of the last three recorded days is below usual.
 * Usual is the median of the days before those three, measured per hen.
 */
export function assessLaying(data: EggData, now: Date): Laying {
  const today = toDay(now);
  const lastFinished = now.getHours() >= DAY_COMPLETE_HOUR ? today : addDays(today, -1);
  const days = Object.keys(data.days)
    .filter((day) => day <= lastFinished)
    .sort()
    .map((day) => {
      const { eggs, hens } = data.days[day]!;
      return { day, rate: eggs / hens };
    });

  const recent = days.slice(-ALERT_DAYS);
  const firstRecent = recent[0]?.day ?? today;
  const baseline = days
    .slice(0, -ALERT_DAYS)
    .filter(({ day }) => day >= addDays(firstRecent, -BASELINE_SPAN))
    .slice(-BASELINE_DAYS);

  if (baseline.length < MIN_BASELINE_DAYS) {
    const daysNeeded = MIN_BASELINE_DAYS - baseline.length + (ALERT_DAYS - recent.length);
    return { status: 'learning', usual: null, daysNeeded, lowDays: [], drop: 0 };
  }

  const usualRate = median(baseline.map(({ rate }) => rate));
  const limit = usualRate * (1 - data.tolerance / 100);
  const isRecent = firstRecent >= addDays(today, -RECENT_SPAN);
  const isLow = isRecent && recent.every(({ rate }) => rate < limit - 1e-9);
  const recentRate = recent.reduce((sum, { rate }) => sum + rate, 0) / recent.length;

  return {
    status: isLow ? 'alert' : 'ok',
    usual: usualRate * data.hens,
    daysNeeded: 0,
    lowDays: isLow ? recent.map(({ day }) => day) : [],
    drop: isLow ? Math.round((1 - recentRate / usualRate) * 100) : 0,
  };
}

export type Range = 7 | 30 | 90 | 365;

export interface Bucket {
  from: Day;
  to: Day;
  /** Average eggs per recorded day, or null when nothing was recorded. */
  value: number | null;
}

/** 7 and 30 days show single days, 90 days shows weeks, a year shows ~30-day blocks. */
export function buckets(data: EggData, today: Day, range: Range): Bucket[] {
  const size = range <= 30 ? 1 : range === 90 ? 7 : 30;
  const count = range <= 30 ? range : range === 90 ? 13 : 12;
  return Array.from({ length: count }, (_, i) => {
    const to = addDays(today, -(count - 1 - i) * size);
    const from = addDays(to, 1 - size);
    const eggs = recordsBetween(data, from, to).map(([, record]) => record.eggs);
    const value = eggs.length ? eggs.reduce((a, b) => a + b, 0) / eggs.length : null;
    return { from, to, value };
  });
}

export function recordsBetween(data: EggData, from: Day, to: Day) {
  return Object.entries(data.days)
    .filter(([day]) => day >= from && day <= to)
    .sort(([a], [b]) => (a < b ? -1 : 1));
}

export interface Summary {
  total: number;
  average: number;
  /** Eggs per 100 hens per day. */
  layRate: number;
  best: { day: Day; eggs: number };
}

export function summarize(data: EggData, from: Day, to: Day): Summary | null {
  const records = recordsBetween(data, from, to);
  const first = records[0];
  if (!first) return null;
  let total = 0;
  let hens = 0;
  let best = { day: first[0], eggs: first[1].eggs };
  for (const [day, record] of records) {
    total += record.eggs;
    hens += record.hens;
    if (record.eggs > best.eggs) best = { day, eggs: record.eggs };
  }
  return { total, average: total / records.length, layRate: (total / hens) * 100, best };
}
