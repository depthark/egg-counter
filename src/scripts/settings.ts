import { toDay } from './dates';
import { $, onReturn, trySave } from './dom';
import { counted, t, translatePage } from './i18n';
import { load, MAX_HENS, parseData, type EggData, type Lang } from './store';

interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

let data = load();
let pending: EggData | null = null;

function commit(): void {
  if (!trySave(data)) data = load();
  render();
}

function render(): void {
  translatePage(data.lang);
  $('hen-count').textContent = String(data.hens);
  $<HTMLButtonElement>('hen-minus').disabled = data.hens <= 1;
  $<HTMLButtonElement>('hen-plus').disabled = data.hens >= MAX_HENS;
  const checked = [`[name=tolerance][value="${data.tolerance}"]`, `[name=alertDays][value="${data.alertDays}"]`, `[name=lang][value="${data.lang}"]`];
  for (const input of document.querySelectorAll<HTMLInputElement>(checked.join())) input.checked = true;
}

function setHens(hens: number): void {
  data.hens = hens;
  const record = data.days[toDay(new Date())];
  if (record) record.hens = hens;
  commit();
}

$('hen-minus').addEventListener('click', () => setHens(data.hens - 1));
$('hen-plus').addEventListener('click', () => setHens(data.hens + 1));
for (const input of document.querySelectorAll<HTMLInputElement>('[name=tolerance]'))
  input.addEventListener('change', () => {
    data.tolerance = Number(input.value);
    commit();
  });
for (const input of document.querySelectorAll<HTMLInputElement>('[name=alertDays]'))
  input.addEventListener('change', () => {
    data.alertDays = Number(input.value);
    commit();
  });
for (const input of document.querySelectorAll<HTMLInputElement>('[name=lang]'))
  input.addEventListener('change', () => {
    data.lang = input.value as Lang;
    commit();
  });

$('download').addEventListener('click', async () => {
  const name = `vajicka-${toDay(new Date())}.json`;
  const file = new File([JSON.stringify(data, null, 2)], name, { type: 'application/json' });
  // Installed iOS apps cannot download files, but they can share them to Files.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] });
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
});

const fileInput = $<HTMLInputElement>('restore-file');
const dialog = $<HTMLDialogElement>('restore-dialog');
$('restore').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  pending = parseData(await file.text());
  fileInput.value = '';
  $('restore-result').textContent = pending ? '' : t(data.lang, 'restoreBad');
  if (!pending) return;
  const entries = counted(data.lang, 'entry', Object.keys(pending.days).length);
  $('restore-text').textContent = t(data.lang, 'restoreText', { n: entries });
  dialog.returnValue = '';
  dialog.showModal();
});
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'yes' || !pending) return;
  const previous = data;
  data = pending;
  if (!trySave(data)) data = previous;
  else $('restore-result').textContent = t(data.lang, 'restored');
  render();
});

const installButton = $('install-button');
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installButton.hidden = false;
  $('install-steps').hidden = true;
  installButton.onclick = () => void (event as InstallPromptEvent).prompt();
});
window.addEventListener('appinstalled', () => ($('install').hidden = true));

onReturn(() => {
  data = load();
  render();
});
render();
