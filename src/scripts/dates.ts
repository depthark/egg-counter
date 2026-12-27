/** Calendar days are plain local `YYYY-MM-DD` strings, so they sort and compare as text. */
export type Day = string;

export function toDay(date: Date): Day {
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Noon keeps the date stable across daylight-saving changes. */
export function toDate(day: Day): Date {
  return new Date(`${day}T12:00:00`);
}

export function addDays(day: Day, amount: number): Day {
  const date = toDate(day);
  date.setDate(date.getDate() + amount);
  return toDay(date);
}

export function isDay(value: unknown): value is Day {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toDate(value);
  return !Number.isNaN(date.getTime()) && toDay(date) === value;
}
