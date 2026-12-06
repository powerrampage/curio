export const readerOptions = {
  size: ['s', 'm', 'l', 'xl'],
  font: ['serif', 'sans'],
  theme: ['auto', 'paper', 'sepia', 'night'],
} as const;

export type ReaderSetting = keyof typeof readerOptions;

export const readerDefaults: Record<ReaderSetting, string> = { size: 'm', font: 'serif', theme: 'auto' };

export const readerStorageKey = 'curio:reader';

export function isReaderSetting(name: string | undefined): name is ReaderSetting {
  return name !== undefined && name in readerOptions;
}

export function currentReaderSetting(name: ReaderSetting): string {
  return document.documentElement.dataset[name] ?? readerDefaults[name];
}

export function changeReaderSetting(name: ReaderSetting, value: string): void {
  if (!(readerOptions[name] as readonly string[]).includes(value)) return;
  document.documentElement.dataset[name] = value;
  const stored = Object.fromEntries(Object.keys(readerOptions).map((key) => [key, currentReaderSetting(key as ReaderSetting)]));
  localStorage.setItem(readerStorageKey, JSON.stringify(stored));
}
