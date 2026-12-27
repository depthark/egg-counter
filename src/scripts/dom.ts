import { t } from './i18n';
import { save, type EggData } from './store';

export function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
}

/** Text always goes in as text, never as HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = '',
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function trySave(data: EggData): boolean {
  try {
    save(data);
    return true;
  } catch {
    alert(t(data.lang, 'saveFailed'));
    return false;
  }
}

/** An installed app can stay open overnight; refresh when it comes back into view. */
export function onReturn(render: () => void): void {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) render();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) render();
  });
}
