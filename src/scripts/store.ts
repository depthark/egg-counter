import { isDay, type Day } from './dates';

export type Lang = 'sk' | 'en';

export interface DayRecord {
  eggs: number;
  /** Flock size on that day, so a smaller flock is not mistaken for poor laying. */
  hens: number;
}

export interface EggData {
  version: 1;
  hens: number;
  /** How far below usual (in %) a day must be to count as low. */
  tolerance: number;
  /** How many recorded days in a row must be low before an alert. */
  alertDays: number;
  lang: Lang;
  days: Record<Day, DayRecord>;
}

export const MAX_EGGS = 999;
export const MAX_HENS = 500;
export const TOLERANCES = [0, 10, 20, 30] as const;
export const ALERT_DAY_OPTIONS = [2, 3, 4, 5] as const;

const KEY = 'egg-counter';

export function emptyData(): EggData {
  return { version: 1, hens: 15, tolerance: 10, alertDays: 3, lang: 'sk', days: {} };
}

function isCount(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

/** Validates stored or imported JSON. Returns null when it is not our data. */
export function parseData(json: string): EggData | null {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const { version, hens, tolerance, alertDays, lang, days } = raw as Record<string, unknown>;
  if (version !== 1 || typeof days !== 'object' || days === null || Array.isArray(days)) return null;

  const data = emptyData();
  if (isCount(hens, 1, MAX_HENS)) data.hens = hens;
  if (TOLERANCES.some((t) => t === tolerance)) data.tolerance = tolerance as number;
  if (ALERT_DAY_OPTIONS.some((d) => d === alertDays)) data.alertDays = alertDays as number;
  if (lang === 'sk' || lang === 'en') data.lang = lang;

  for (const [day, record] of Object.entries(days)) {
    if (!isDay(day) || typeof record !== 'object' || record === null) return null;
    const { eggs, hens: flock } = record as Record<string, unknown>;
    if (!isCount(eggs, 0, MAX_EGGS) || !isCount(flock, 1, MAX_HENS)) return null;
    data.days[day] = { eggs, hens: flock };
  }
  return data;
}

export function load(): EggData {
  const json = localStorage.getItem(KEY);
  if (json === null) return emptyData();
  const data = parseData(json);
  if (data) return data;
  // Never let the next save silently destroy something we could not read.
  localStorage.setItem(`${KEY}-unreadable`, json);
  return emptyData();
}

export function save(data: EggData): void {
  localStorage.setItem(KEY, JSON.stringify(data));
}
