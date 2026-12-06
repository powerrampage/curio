import { ntfyServer, readTopic } from '../../src/lib/ntfy.ts';

export interface NtfyAction {
  action: 'view' | 'http';
  label: string;
  url: string;
  method?: string;
  body?: string;
  clear?: boolean;
}

export interface Notification {
  topic: string;
  title: string;
  message: string;
  tags: string[];
  click: string;
  actions: NtfyAction[];
}

const timeoutMs = 30_000;

export async function publish(notification: Notification): Promise<void> {
  const response = await fetch(ntfyServer, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(notification),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`ntfy publish failed: ${response.status} ${await response.text()}`);
}

export async function readDates(): Promise<string[]> {
  const response = await fetch(`${ntfyServer}/${readTopic}/json?poll=1&since=all`, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`ntfy poll failed: ${response.status}`);
  return parseReadDates(await response.text());
}

export function parseReadDates(stream: string): string[] {
  return stream
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { event: string; message?: string })
    .flatMap((event) => (event.event === 'message' && event.message ? [event.message.trim()] : []));
}

export function readAction(date: string): NtfyAction {
  return { action: 'http', label: '✅ Read it', url: `${ntfyServer}/${readTopic}`, method: 'POST', body: date, clear: true };
}
