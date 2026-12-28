import { addDays, isDay, toDay, type Day } from './dates';
import { $, el, onReturn, trySave } from './dom';
import { counted, date, noun, num, t, translatePage } from './i18n';
import { assessLaying } from './laying';
import { load, MAX_EGGS } from './store';

let data = load();
let today = toDay(new Date());
let day = dayFromHash();

function dayFromHash(): Day {
  const hash = location.hash.slice(1);
  return isDay(hash) && hash <= today ? hash : today;
}

function goTo(target: Day): void {
  if (target > today) return;
  history.replaceState(null, '', target === today ? location.pathname : `#${target}`);
  day = target;
  render();
}

function setEggs(eggs: number): void {
  const previous = data.days[day];
  data.days[day] = { eggs: Math.min(MAX_EGGS, Math.max(0, eggs)), hens: previous?.hens ?? data.hens };
  if (!trySave(data)) data = load();
  navigator.vibrate?.(12);
  // Ask the browser not to evict the only copy of the records.
  void navigator.storage?.persist?.();
  render();
}

function renderCarton(eggs: number, hens: number): void {
  const carton = $('carton');
  const slots = Math.max(hens, eggs);
  carton.style.setProperty('--cols', String(slots <= 20 ? 5 : slots <= 48 ? 8 : 12));
  while (carton.children.length > slots) carton.lastElementChild?.remove();
  while (carton.children.length < slots) carton.append(el('span', 'nest'));
  [...carton.children].forEach((nest, i) => nest.classList.toggle('has-egg', i < eggs));
}

function renderStatus(): void {
  const { lang } = data;
  const laying = assessLaying(data, new Date());
  const isAlert = laying.status === 'alert';
  const usual = counted(lang, 'egg', Math.round(laying.usual ?? 0));

  $('alert').hidden = !isAlert;
  $('alert-text').textContent = isAlert ? t(lang, 'alertText', { n: data.alertDays, drop: laying.drop, usual }) : '';
  $('status').hidden = isAlert;
  $('status-title').textContent = t(lang, laying.status === 'ok' ? 'statusOk' : 'statusLearning');
  $('status-text').textContent =
    laying.status === 'ok'
      ? t(lang, 'statusUsual', { n: usual })
      : t(lang, 'statusLearningText', { n: counted(lang, 'day', laying.daysNeeded) });

  if (isAlert) void navigator.setAppBadge?.().catch(() => {});
  else void navigator.clearAppBadge?.().catch(() => {});
}

function render(): void {
  const { lang } = data;
  const record = data.days[day];
  const eggs = record?.eggs ?? 0;
  const yesterday = addDays(today, -1);

  $('day-name').textContent =
    day === today ? t(lang, 'today')
    : day === yesterday ? t(lang, 'yesterday')
    : date(lang, day, { weekday: 'long' });
  $('day-date').textContent = date(lang, day, {
    ...(day >= yesterday && { weekday: 'long' }),
    day: 'numeric',
    month: 'long',
    ...(day.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }),
  });
  $<HTMLButtonElement>('next-day').disabled = day === today;

  $('count').textContent = record ? num(lang, eggs) : '0';
  $('count-noun').textContent = noun(lang, 'egg', eggs);
  $('count-box').classList.toggle('is-empty', !record);
  $('saved').textContent = t(lang, record ? 'saved' : 'notRecorded');
  $<HTMLButtonElement>('minus').disabled = eggs === 0;
  $<HTMLButtonElement>('plus').disabled = eggs === MAX_EGGS;
  $('zero').textContent = t(lang, record ? 'clearDay' : day === today ? 'noEggs' : 'noEggsPast');
  renderCarton(eggs, record?.hens ?? data.hens);

  const hasOlder = Object.keys(data.days).some((d) => d < yesterday);
  $('missing').hidden = !(day === today && hasOlder && !data.days[yesterday]);
  renderStatus();
}

$('plus').addEventListener('click', () => setEggs((data.days[day]?.eggs ?? 0) + 1));
$('minus').addEventListener('click', () => setEggs((data.days[day]?.eggs ?? 0) - 1));
$('zero').addEventListener('click', () => {
  if (!data.days[day]) return setEggs(0);
  delete data.days[day];
  if (!trySave(data)) data = load();
  render();
});
$('prev-day').addEventListener('click', () => goTo(addDays(day, -1)));
$('next-day').addEventListener('click', () => goTo(addDays(day, 1)));
$('missing').addEventListener('click', () => goTo(addDays(today, -1)));
window.addEventListener('hashchange', () => {
  day = dayFromHash();
  render();
});
onReturn(() => {
  const wasToday = day === today;
  data = load();
  today = toDay(new Date());
  if (wasToday) day = today;
  render();
});

translatePage(data.lang);
render();
