import { toDay } from './dates';
import { $, el, onReturn } from './dom';
import { counted, date, num, t, translatePage } from './i18n';
import { assessLaying, buckets, recordsBetween, summarize, type Bucket, type Range } from './laying';
import { load } from './store';

let data = load();

function selectedRange(): Range {
  return Number(document.querySelector<HTMLInputElement>('[name=range]:checked')?.value ?? 7) as Range;
}

/** Rounds the axis up so that its middle gridline is a whole number too. */
function axisMax(value: number): number {
  const step = [2, 4, 6, 10, 16, 20, 30, 40, 50, 60, 80, 100].find((s) => s >= value);
  return step ?? Math.ceil(value / 100) * 100;
}

function bucketName({ from, to }: Bucket): string {
  const { lang } = data;
  if (from === to) return date(lang, from, { weekday: 'long', day: 'numeric', month: 'long' });
  const short = { day: 'numeric', month: 'numeric' } as const;
  return `${date(lang, from, short)} – ${date(lang, to, short)}`;
}

function axisLabel({ from, to }: Bucket, index: number, count: number): string {
  const { lang } = data;
  if (count === 7) return date(lang, from, { weekday: 'short' });
  const every = count === 30 ? 7 : count === 13 ? 4 : 3;
  // Count from the right so that the newest bar is always labelled.
  if ((count - 1 - index) % every !== 0) return '';
  return date(lang, count === 30 ? from : to, { day: 'numeric', month: 'numeric' });
}

function select(bars: HTMLElement, index: number, list: Bucket[]): void {
  const bucket = list[index];
  if (!bucket) return;
  [...bars.children].forEach((bar, i) => {
    bar.setAttribute('aria-pressed', String(i === index));
    (bar as HTMLElement).tabIndex = i === index ? 0 : -1;
  });
  $('read-value').textContent =
    bucket.value === null ? t(data.lang, 'noRecord') : counted(data.lang, 'egg', bucket.value);
  $('read-day').textContent = bucketName(bucket);
}

function renderChart(range: Range, today: string): void {
  const { lang } = data;
  const list = buckets(data, today, range);
  const { usual, lowDays } = assessLaying(data, new Date());
  const isDaily = range <= 30;
  const line = isDaily ? usual : null;
  const max = axisMax(Math.max(1, line ?? 0, ...list.map((b) => b.value ?? 0)));

  $('chart-title').textContent = t(lang, isDaily ? 'chartTitle' : 'chartAverage');
  $('axis-max').textContent = num(lang, max);
  $('axis-mid').textContent = num(lang, max / 2);

  const bars = $('bars');
  bars.style.setProperty('--count', String(list.length));
  bars.setAttribute('aria-label', t(lang, isDaily ? 'chartTitle' : 'chartAverage'));
  bars.replaceChildren(
    ...list.map((bucket, i) => {
      const bar = el('button', 'bar');
      bar.type = 'button';
      bar.style.setProperty('--v', String((bucket.value ?? 0) / max));
      const isLow = isDaily && lowDays.includes(bucket.from);
      bar.classList.toggle('is-low', isLow);
      const value = bucket.value === null ? t(lang, 'noRecord') : counted(lang, 'egg', bucket.value);
      bar.setAttribute('aria-label', `${bucketName(bucket)}: ${value}${isLow ? `, ${t(lang, 'keyLow')}` : ''}`);
      bar.append(el('span', 'bar-label', axisLabel(bucket, i, list.length)));
      bar.addEventListener('focus', () => select(bars, i, list));
      return bar;
    }),
  );

  bars.onpointermove = bars.onpointerdown = (event) => {
    const box = bars.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * list.length);
    select(bars, Math.min(list.length - 1, Math.max(0, index)), list);
  };
  bars.onkeydown = (event) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const index = [...bars.children].indexOf(document.activeElement!);
    (bars.children[index + step] as HTMLElement | undefined)?.focus();
  };

  $('usual-line').hidden = line === null;
  $('usual-line').style.setProperty('--v', String((line ?? 0) / max));
  $('key-usual').hidden = line === null;
  $('key-usual-text').textContent = t(lang, 'statusUsual', { n: num(lang, line ?? 0) });
  $('key-low').hidden = !isDaily || !lowDays.some((d) => d >= list[0]!.from);

  let newest = list.length - 1;
  while (newest > 0 && list[newest]!.value === null) newest--;
  select(bars, newest, list);
}

function render(): void {
  const { lang } = data;
  const range = selectedRange();
  const today = toDay(new Date());
  const from = buckets(data, today, range)[0]!.from;
  const summary = summarize(data, from, today);

  $('content').hidden = !summary;
  $('empty').hidden = Boolean(summary);
  if (!summary) return;

  renderChart(range, today);
  $('average').textContent = num(lang, summary.average);
  $('total').textContent = num(lang, summary.total);
  $('lay-rate').textContent = `${Math.round(summary.layRate)}\u00a0%`;
  $('best').textContent = num(lang, summary.best.eggs);
  $('best-day').textContent = date(lang, summary.best.day, { day: 'numeric', month: 'numeric' });

  $('rows').replaceChildren(
    ...recordsBetween(data, from, today).reverse().map(([day, record]) => {
      const row = el('tr');
      const link = el('a', 'row-link', date(lang, day, { weekday: 'short', day: 'numeric', month: 'long' }));
      link.href = `${import.meta.env.BASE_URL}#${day}`;
      const head = el('th');
      head.scope = 'row';
      head.append(link);
      row.append(head, el('td', '', num(lang, record.eggs)));
      return row;
    }),
  );
}

document.querySelectorAll('[name=range]').forEach((input) => input.addEventListener('change', render));
onReturn(() => {
  // Keep the chosen bar when nothing changed.
  const fresh = load();
  if (JSON.stringify(fresh) === JSON.stringify(data) && $('content').dataset['day'] === toDay(new Date())) return;
  data = fresh;
  $('content').dataset['day'] = toDay(new Date());
  render();
});

translatePage(data.lang);
$('content').dataset['day'] = toDay(new Date());
render();
