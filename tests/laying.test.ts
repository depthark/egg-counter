import { describe, expect, test } from 'bun:test';
import { addDays, isDay, toDay } from '../src/scripts/dates';
import { assessLaying, buckets, summarize } from '../src/scripts/laying';
import { emptyData, parseData, type EggData } from '../src/scripts/store';

const morning = new Date(2026, 5, 20, 9);
const evening = new Date(2026, 5, 20, 19);

/** Records counts on consecutive days, the last one on `end`. */
function withEggs(counts: (number | null)[], end = '2026-06-19', hens = 15): EggData {
  const data = emptyData();
  counts.forEach((eggs, i) => {
    if (eggs !== null) data.days[addDays(end, i - counts.length + 1)] = { eggs, hens };
  });
  return data;
}
const usual = [12, 11, 12, 13, 12, 12, 11];

describe('three-day decline', () => {
  test('alerts after three low days', () => {
    const result = assessLaying(withEggs([...usual, 9, 8, 7]), morning);
    expect(result.status).toBe('alert');
    expect(result.usual).toBe(12);
    expect(result.lowDays).toEqual(['2026-06-17', '2026-06-18', '2026-06-19']);
    expect(result.drop).toBe(33);
  });
  test('stays quiet after two low days', () => {
    expect(assessLaying(withEggs([...usual, 12, 8, 7]), morning).status).toBe('ok');
  });
  test('the number of low days is configurable', () => {
    const data = withEggs([...usual, 12, 8, 7]);
    data.alertDays = 2;
    expect(assessLaying(data, morning).status).toBe('alert');
    expect(assessLaying(data, morning).lowDays).toEqual(['2026-06-18', '2026-06-19']);
  });
  test('one normal day in between resets it', () => {
    expect(assessLaying(withEggs([...usual, 8, 12, 7]), morning).status).toBe('ok');
  });
  test('small wobble is within tolerance, unless tolerance is zero', () => {
    const data = withEggs([...usual, 11, 11, 11]);
    expect(assessLaying(data, morning).status).toBe('ok');
    data.tolerance = 0;
    expect(assessLaying(data, morning).status).toBe('alert');
  });
  test('exactly usual is never low', () => {
    const data = withEggs([...usual, 12, 12, 12]);
    data.tolerance = 0;
    expect(assessLaying(data, morning).status).toBe('ok');
  });
  test('an unfinished today is ignored until the evening', () => {
    const data = withEggs([...usual, 8, 8, 3], '2026-06-20');
    expect(assessLaying(data, morning).status).toBe('ok');
    expect(assessLaying(data, evening).status).toBe('alert');
  });
  test('a missing day is a gap, not zero eggs', () => {
    expect(assessLaying(withEggs([...usual, 12, 12, null]), morning).status).toBe('ok');
    expect(assessLaying(withEggs([...usual, 8, null, 8, 7]), morning).status).toBe('alert');
  });
  test('fewer hens laying at the same rate is not a decline', () => {
    const data = withEggs([10, 10, 10, 10, 10, 10]);
    for (const day of ['2026-06-17', '2026-06-18', '2026-06-19']) data.days[day] = { eggs: 5, hens: 7 };
    data.hens = 7;
    expect(assessLaying(data, morning).status).toBe('learning');
    for (let i = 1; i < 6; i++) data.days[addDays('2026-06-14', -i)] = { eggs: 10, hens: 15 };
    expect(assessLaying(data, morning).status).toBe('ok');
  });
  test('old records do not alert', () => {
    expect(assessLaying(withEggs([...usual, 5, 5, 5], '2026-06-01'), morning).status).toBe('ok');
  });
  test('learns first', () => {
    expect(assessLaying(emptyData(), morning)).toMatchObject({ status: 'learning', daysNeeded: 8 });
    expect(assessLaying(withEggs([12, 12, 12, 12, 1, 1, 1]), morning)).toMatchObject({ status: 'learning', daysNeeded: 1 });
  });
  test('a flock that laid nothing does not divide by zero', () => {
    expect(assessLaying(withEggs(Array(10).fill(0)), morning)).toMatchObject({ status: 'ok', usual: 0, drop: 0 });
  });
});

describe('statistics', () => {
  test('averages skip unrecorded days', () => {
    const data = withEggs([10, null, 14], '2026-06-20');
    expect(buckets(data, '2026-06-20', 7).map((b) => b.value)).toEqual([null, null, null, null, 10, null, 14]);
    expect(summarize(data, '2026-06-14', '2026-06-20')).toEqual({
      total: 24, average: 12, layRate: 80, best: { day: '2026-06-20', eggs: 14 },
    });
  });
  test('weekly buckets touch without overlapping', () => {
    const list = buckets(emptyData(), '2026-06-20', 90);
    expect(list).toHaveLength(13);
    list.slice(1).forEach((b, i) => expect(b.from).toBe(addDays(list[i]!.to, 1)));
  });
  test('empty range has no summary', () => expect(summarize(emptyData(), '2026-01-01', '2026-02-01')).toBeNull());
});

describe('data', () => {
  test('days survive DST and year ends', () => {
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(toDay(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
    expect(isDay('2026-02-30')).toBe(false);
  });
  test('round-trips a backup and rejects junk', () => {
    const data = withEggs(usual);
    expect(parseData(JSON.stringify(data))).toEqual(data);
    for (const junk of ['', '{}', '[]', 'null', '{"version":1,"days":{"x":{"eggs":1,"hens":1}}}', '{"version":1,"days":{"2026-01-01":{"eggs":-1,"hens":15}}}'])
      expect(parseData(junk)).toBeNull();
  });
});
