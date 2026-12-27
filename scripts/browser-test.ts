/** End-to-end check in Chrome. Usage: bun scripts/browser-test.ts <url> [screenshot folder] */
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import puppeteer, { type ElementHandle, type Page } from 'puppeteer-core';
import { addDays, toDay } from '../src/scripts/dates';

const url = process.argv[2] ?? 'http://localhost:4321/egg-counter/';
const shots = process.argv[3];
if (shots) await mkdir(shots, { recursive: true });
const executablePath =
  process.env['CHROME_PATH'] ??
  (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');

const browser = await puppeteer.launch({ executablePath, headless: true });
let failures = 0;
function check(name: string, ok: boolean, detail: unknown = '') {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`, ok ? '' : detail);
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const text = (page: Page, id: string) => page.$eval(`#${id}`, (e) => e.textContent?.trim() ?? '');
const visible = (page: Page, id: string) => page.$eval(`#${id}`, (e) => e.checkVisibility());

const today = toDay(new Date());
function seed(counts: number[]) {
  const days = Object.fromEntries(counts.map((eggs, i) => [addDays(today, i - counts.length), { eggs, hens: 15 }]));
  return JSON.stringify({ version: 1, hens: 15, tolerance: 10, lang: 'sk', days });
}
const steady = Array.from({ length: 60 }, (_, i) => 11 + ((i * 7) % 4));

async function open(store?: string, scheme = 'light', width = 390, height = 844) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  page.on('pageerror', (e) => check('no page error', false, e));
  page.on('console', (m) => {
    // Web filters (e.g. NordVPN Threat Protection) may inject its own scripts from outside the app's folder.
    const from = m.location().url ?? url;
    if (m.type() === 'error' && from.startsWith(url) && !from.endsWith('not-stored.txt')) check('no console error', false, `${m.text()} ${m.location().url}`);
  });
  await page.setViewport({ width, height, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }]);
  await page.goto(url);
  if (store) {
    await page.evaluate((s) => localStorage.setItem('egg-counter', s), store);
    await page.reload();
  }
  return page;
}

async function shot(page: Page, name: string, fullPage = false) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check(`${name}: no sideways scroll`, overflow <= 0, overflow);
  if (!shots) return;
  await wait(450);
  await page.screenshot({ path: `${shots}/${name}.png`, fullPage });
}

async function counting() {
  const page = await open();
  check('starts empty', (await text(page, 'saved')) === 'Zatiaľ nezapísané');
  await shot(page, 'first-run');
  for (let i = 0; i < 12; i++) await page.click('#plus');
  await page.click('#minus');
  check('counts to 11', (await text(page, 'count')) === '11');
  check('fills 11 of 15 nests', (await page.$$('.nest')).length === 15 && (await page.$$('.has-egg')).length === 11);
  await page.reload();
  check('survives reload', (await text(page, 'count')) === '11');
  await page.click('#prev-day');
  await page.click('#zero');
  check('zero eggs is a saved entry', (await text(page, 'saved')) === 'Uložené' && (await text(page, 'count')) === '0');
  await page.click('#zero');
  check('entry can be deleted', (await text(page, 'saved')) === 'Zatiaľ nezapísané');

  await page.goto(`${url}settings/`);
  await page.click('#hen-minus');
  await page.click('[name=lang][value=en]');
  check('switches to English', (await page.$eval('h1', (e) => e.textContent?.trim())) === 'Settings');
  await page.goto(url);
  check('flock size applies today', (await page.$$('.nest')).length === 14);
}

async function declineAlert() {
  const page = await open(seed([...steady, 8, 7, 6]));
  check('alert is shown', await visible(page, 'alert'));
  await shot(page, 'alert');
  await page.click('#alert summary');
  await shot(page, 'alert-open', true);
  await page.goto(`${url}stats/`);
  check('three low bars', (await page.$$('.bar.is-low')).length === 3);
  await shot(page, 'stats', true);
  await page.click('.bar:nth-child(4)');
  const read = await text(page, 'read-value');
  check('tapping a bar reads it', read.startsWith('8 '), read);
  for (const [range, bars] of [[30, 30], [90, 13], [365, 12]] as const) {
    await page.click(`label:has([value="${range}"])`);
    check(`${range} days: ${bars} bars`, (await page.$$('.bar')).length === bars);
    await shot(page, `stats-${range}`);
  }
}

async function healthyDark() {
  const page = await open(seed(steady), 'dark');
  check('no false alert', !(await visible(page, 'alert')) && (await visible(page, 'status')));
  for (let i = 0; i < 9; i++) await page.click('#plus');
  await shot(page, 'dark-today', true);
  await page.goto(`${url}stats/`);
  await shot(page, 'dark-stats', true);
  await page.goto(`${url}settings/`);
  await shot(page, 'dark-settings', true);
}

async function smallAndBackup() {
  const page = await open(seed(steady), 'light', 320, 568);
  for (let i = 0; i < 12; i++) await page.click('#plus');
  await shot(page, 'small-today', true);
  await page.goto(`${url}stats/`);
  await shot(page, 'small-stats', true);
  await page.goto(`${url}settings/`);
  await shot(page, 'small-settings', true);
  const restore = async (content: string) => {
    const path = `${tmpdir()}/egg-counter-backup-test.json`;
    await Bun.write(path, content);
    const input = await page.$('input#restore-file');
    await (input as ElementHandle<HTMLInputElement>).uploadFile(path);
    await wait(300);
  };
  await restore('{"nope":1}');
  check('rejects a wrong file', (await text(page, 'restore-result')).includes('nie je záloha'));
  await restore(seed([1, 2, 3]));
  check('asks before restoring', await page.$eval('#restore-dialog', (d) => (d as HTMLDialogElement).open));
  await shot(page, 'small-dialog');
  await page.click('#restore-dialog [value=yes]');
  await wait(200);
  const days = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('egg-counter')!).days).length);
  check('restores the backup', days === 3, days);
}

async function offline() {
  const page = await open();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  const cdp = await page.createCDPSession();
  const manifest = await cdp.send('Page.getAppManifest');
  check('manifest is valid', manifest.errors.length === 0 && manifest.url.endsWith('manifest.webmanifest'), manifest.errors);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  // Private windows can never install; anything else is a real problem.
  const problems = installabilityErrors.filter((e) => e.errorId !== 'in-incognito');
  check('app is installable', problems.length === 0, problems);
  const missing = await page.evaluate(async () => {
    const links = [...document.querySelectorAll<HTMLLinkElement>('head link')].map((l) => l.href);
    const replies = await Promise.all(links.map(async (l) => ({ l, ok: (await fetch(l)).ok })));
    return replies.filter(({ ok }) => !ok).map(({ l }) => l);
  });
  check('icons and splash screens exist', missing.length === 0, missing);

  const worker = await browser.waitForTarget(
    (target) => target.type() === 'service_worker' && target.browserContext() === page.browserContext(),
  );
  const workerCdp = await worker.createCDPSession();
  await workerCdp.send('Network.enable');
  const cut = { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 };
  await workerCdp.send('Network.emulateNetworkConditions', cut);
  await page.setOfflineMode(true);
  const reachable = await page.evaluate(() => fetch('not-stored.txt').then(() => true, () => false));
  check('network is really off', !reachable);
  for (const path of ['', 'stats/', 'settings/']) {
    await page.goto(`${url}${path}`);
    const font = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.fonts.check('20px "Bricolage Grotesque Variable"', 'vajcia');
    });
    check(`offline: /${path}`, font && (await page.$('nav')) !== null);
  }
  await page.goto(url);
  await page.click('#plus');
  check('offline: counting works', (await text(page, 'count')) === '1');
}

const flows = [counting, declineAlert, healthyDark, smallAndBackup, offline];
await Promise.all(flows.map((flow) => flow().catch((error) => check(flow.name, false, error))));
await browser.close();
console.log(failures ? `${failures} failed` : 'All browser checks passed');
process.exit(failures ? 1 : 0);
