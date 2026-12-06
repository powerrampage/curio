export type ListName = 'saved' | 'read';

export interface ListEntry {
  date: string;
  title: string;
}

const storageKey = (list: ListName) => `curio:${list}`;

export function entries(list: ListName): ListEntry[] {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey(list)) ?? '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function includes(list: ListName, date: string): boolean {
  return entries(list).some((entry) => entry.date === date);
}

export function add(list: ListName, entry: ListEntry): void {
  if (includes(list, entry.date)) return;
  store(list, [entry, ...entries(list)]);
}

export function remove(list: ListName, date: string): void {
  store(list, entries(list).filter((entry) => entry.date !== date));
}

export function toggle(list: ListName, entry: ListEntry): boolean {
  if (includes(list, entry.date)) {
    remove(list, entry.date);
    return false;
  }
  add(list, entry);
  return true;
}

function store(list: ListName, listEntries: ListEntry[]): void {
  localStorage.setItem(storageKey(list), JSON.stringify(listEntries));
}
