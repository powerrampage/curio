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

export function includes(list: ListName, entry: ListEntry): boolean {
  return entries(list).some((stored) => isSameEntry(stored, entry));
}

export function add(list: ListName, entry: ListEntry): void {
  if (includes(list, entry)) return;
  store(list, [entry, ...entries(list)]);
}

export function remove(list: ListName, entry: ListEntry): void {
  store(list, entries(list).filter((stored) => !isSameEntry(stored, entry)));
}

export function toggle(list: ListName, entry: ListEntry): boolean {
  if (includes(list, entry)) {
    remove(list, entry);
    return false;
  }
  add(list, entry);
  return true;
}

function isSameEntry(a: ListEntry, b: ListEntry): boolean {
  return a.date === b.date && a.title === b.title;
}

function store(list: ListName, listEntries: ListEntry[]): void {
  localStorage.setItem(storageKey(list), JSON.stringify(listEntries));
}
