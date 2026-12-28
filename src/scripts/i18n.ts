import { toDate, type Day } from './dates';
import type { Lang } from './store';

const sk = {
  appName: 'Vajíčka',
  navToday: 'Dnes',
  navStats: 'Prehľad',
  navSettings: 'Nastavenia',
  navLabel: 'Hlavné menu',
  today: 'Dnes',
  yesterday: 'Včera',
  prevDay: 'Predchádzajúci deň',
  nextDay: 'Nasledujúci deň',
  question: 'Koľko vajíčok zniesli?',
  addEgg: 'Pridať vajíčko',
  removeEgg: 'Ubrať vajíčko',
  noEggs: 'Dnes žiadne vajíčko',
  noEggsPast: 'Žiadne vajíčko',
  clearDay: 'Zmazať zápis',
  saved: 'Uložené',
  notRecorded: 'Zatiaľ nezapísané',
  missingYesterday: 'Včera chýba zápis. Doplniť?',
  statusOk: 'Sliepočky nesú ako zvyčajne',
  statusUsual: 'Zvyčajne {n} denne',
  statusLearning: 'Spoznávam vaše sliepočky',
  statusLearningText: 'Zapisujte každý deň. Potrebujem ešte {n}, potom vás upozorním, keď začnú niesť menej.',
  alertTitle: 'Sliepočky nesú menej',
  alertText: 'Posledné {n} zápisy sú pod zvyčajným počtom, spolu o {drop} % menej. Zvyčajne máte {usual} denne.',
  alertHelp: 'Čo skontrolovať',
  tip1: 'Majú dosť čistej vody a krmiva?',
  tip2: 'Nemajú klieštiky alebo iné parazity?',
  tip3: 'Nepĺchnu? Vtedy nesú menej.',
  tip4: 'Je krátky deň? V zime je menej svetla.',
  tip5: 'Nevyrušilo ich niečo, napríklad líška alebo kuna?',
  tip6: 'Nenosia vajíčka niekam inam?',
  tipVet: 'Ak vyzerajú choré, zavolajte veterinára.',
  statsTitle: 'Ako sliepočky nesú',
  range: 'Obdobie',
  range7: '7 dní',
  range30: '30 dní',
  range90: '3 mesiace',
  range365: 'Rok',
  chartTitle: 'Vajíčka za deň',
  chartAverage: 'Priemer na deň',
  chartHint: 'Ťuknite na stĺpec',
  keyEggs: 'Vajíčka',
  keyLow: 'Pokles',
  average: 'Priemer na deň',
  total: 'Spolu',
  layRate: 'Znáška',
  best: 'Najlepší deň',
  records: 'Všetky zápisy',
  day: 'Deň',
  noData: 'V tomto období zatiaľ nič nie je. Zapíšte prvé vajíčka a uvidíte ich tu.',
  noRecord: 'bez zápisu',
  settingsTitle: 'Nastavenia',
  hens: 'Koľko máte sliepok?',
  addHen: 'Pridať sliepku',
  removeHen: 'Ubrať sliepku',
  tolerance: 'Kedy upozorniť?',
  toleranceHelp: 'Keď je nastavený počet dní po sebe menej vajíčok než zvyčajne. Dnešok sa počíta až po 18. hodine.',
  tolerance0: 'Pri každom poklese',
  toleranceN: 'Menej aspoň o {n} %',
  alertDays: 'Koľko dní po sebe má trvať pokles?',
  alertDaysFew: '{n} dni po sebe',
  alertDaysMany: '{n} dní po sebe',
  install: 'Pridať na plochu',
  installText: 'Aplikácia bude medzi ostatnými v telefóne a pôjde aj bez internetu.',
  installButton: 'Pridať do telefónu',
  installIos: 'iPhone: v Safari ťuknite na Zdieľať a vyberte „Pridať na plochu“.',
  installAndroid: 'Android: v Chrome ťuknite na tri bodky a vyberte „Pridať na plochu“.',
  backup: 'Záloha',
  backupText: 'Zápisy sú uložené iba v tomto telefóne. Občas si ich zálohujte.',
  download: 'Uložiť zálohu',
  restore: 'Obnoviť zo zálohy',
  restoreConfirm: 'Obnoviť túto zálohu?',
  restoreText: 'Záloha má {n}. Nahradí všetko, čo je teraz v telefóne.',
  restoreYes: 'Áno, obnoviť',
  cancel: 'Zrušiť',
  restored: 'Hotovo, záloha je obnovená.',
  restoreBad: 'Tento súbor nie je záloha z tejto aplikácie.',
  saveFailed: 'Zápis sa nepodarilo uložiť. V telefóne možno nie je miesto.',
  language: 'Jazyk',
};

export type Key = keyof typeof sk;

const en: Record<Key, string> = {
  appName: 'Eggs',
  navToday: 'Today',
  navStats: 'Overview',
  navSettings: 'Settings',
  navLabel: 'Main menu',
  today: 'Today',
  yesterday: 'Yesterday',
  prevDay: 'Previous day',
  nextDay: 'Next day',
  question: 'How many eggs did they lay?',
  addEgg: 'Add an egg',
  removeEgg: 'Remove an egg',
  noEggs: 'No eggs today',
  noEggsPast: 'No eggs',
  clearDay: 'Delete entry',
  saved: 'Saved',
  notRecorded: 'Not recorded yet',
  missingYesterday: 'Yesterday is missing. Fill it in?',
  statusOk: 'Your hens are laying as usual',
  statusUsual: 'Usually {n} a day',
  statusLearning: 'Getting to know your hens',
  statusLearningText: 'Write the eggs down daily. After {n} more I can warn you when they lay less.',
  alertTitle: 'Your hens are laying less',
  alertText: 'The last {n} entries are below usual, {drop}% less overall. You usually get {usual} a day.',
  alertHelp: 'What to check',
  tip1: 'Do they have enough clean water and feed?',
  tip2: 'Any mites or other parasites?',
  tip3: 'Are they moulting? They lay less then.',
  tip4: 'Are the days short? Winter means less light.',
  tip5: 'Did something scare them, such as a fox or marten?',
  tip6: 'Are they laying somewhere else?',
  tipVet: 'If they look ill, call a vet.',
  statsTitle: 'How your hens lay',
  range: 'Period',
  range7: '7 days',
  range30: '30 days',
  range90: '3 months',
  range365: 'Year',
  chartTitle: 'Eggs per day',
  chartAverage: 'Average per day',
  chartHint: 'Tap a bar',
  keyEggs: 'Eggs',
  keyLow: 'Decline',
  average: 'Average per day',
  total: 'Total',
  layRate: 'Laying rate',
  best: 'Best day',
  records: 'All entries',
  day: 'Day',
  noData: 'Nothing here for this period yet. Write down your first eggs to see them.',
  noRecord: 'no entry',
  settingsTitle: 'Settings',
  hens: 'How many hens do you have?',
  addHen: 'Add a hen',
  removeHen: 'Remove a hen',
  tolerance: 'When to warn you?',
  toleranceHelp: 'When there are fewer eggs than usual for the set number of days in a row. Today counts only after 6 pm.',
  tolerance0: 'At any decrease',
  toleranceN: 'At least {n}% fewer',
  alertDays: 'How many days in a row must the decline last?',
  alertDaysFew: '{n} days in a row',
  alertDaysMany: '{n} days in a row',
  install: 'Add to home screen',
  installText: 'The app will sit with your other apps and work without internet.',
  installButton: 'Add to phone',
  installIos: 'iPhone: in Safari tap Share, then “Add to Home Screen”.',
  installAndroid: 'Android: in Chrome tap the three dots, then “Add to Home screen”.',
  backup: 'Backup',
  backupText: 'Entries are stored only on this phone. Back them up now and then.',
  download: 'Save backup',
  restore: 'Restore backup',
  restoreConfirm: 'Restore this backup?',
  restoreText: 'The backup has {n}. It replaces everything on this phone.',
  restoreYes: 'Yes, restore',
  cancel: 'Cancel',
  restored: 'Done, the backup is restored.',
  restoreBad: 'This file is not a backup from this app.',
  saveFailed: 'The entry could not be saved. The phone may be out of space.',
  language: 'Language',
};

const texts = { sk, en };

export function t(lang: Lang, key: Key, values: Record<string, string | number> = {}): string {
  return texts[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));
}

type Forms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
const nouns: Record<Lang, Record<'egg' | 'day' | 'entry', Forms>> = {
  sk: {
    egg: { one: 'vajíčko', few: 'vajíčka', many: 'vajíčka', other: 'vajíčok' },
    day: { one: 'deň', few: 'dni', many: 'dňa', other: 'dní' },
    entry: { one: 'zápis', few: 'zápisy', many: 'zápisu', other: 'zápisov' },
  },
  en: {
    egg: { one: 'egg', other: 'eggs' },
    day: { one: 'day', other: 'days' },
    entry: { one: 'entry', other: 'entries' },
  },
};

export function noun(lang: Lang, word: 'egg' | 'day' | 'entry', count: number): string {
  const forms = nouns[lang][word];
  return forms[new Intl.PluralRules(lang).select(Math.round(count * 10) / 10)] ?? forms.other;
}

export function num(lang: Lang, value: number): string {
  return new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(value);
}

export function counted(lang: Lang, word: 'egg' | 'day' | 'entry', count: number): string {
  return `${num(lang, count)} ${noun(lang, word, count)}`;
}

export function date(lang: Lang, day: Day, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, options).format(toDate(day));
}

/** Pages are prerendered in Slovak; this switches them when another language is chosen. */
export function translatePage(lang: Lang): void {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll<HTMLElement>('[data-t]'))
    el.textContent = t(lang, el.dataset['t'] as Key, { n: el.dataset['n'] ?? '' });
  for (const el of document.querySelectorAll<HTMLElement>('[data-t-label]'))
    el.setAttribute('aria-label', t(lang, el.dataset['tLabel'] as Key));
}
