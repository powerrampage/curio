import { setTimeout as delay } from 'node:timers/promises';

const userAgent = 'CurioReader/1.0 (personal, non-commercial daily reader)';
const feedTypes = 'application/atom+xml, application/rss+xml, application/xml, text/xml';
const timeoutMs = 30_000;
const attempts = 3;
const retryDelayMs = 1_000;

export function fetchText(url: string): Promise<string> {
  return withRetries(async () => (await request(url, feedTypes)).text());
}

export function fetchJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
  return withRetries(async () => (await request(url, 'application/json', headers)).json() as Promise<T>);
}

async function withRetries<T>(attempt: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attemptNumber = 1; attemptNumber <= attempts; attemptNumber++) {
    try {
      return await attempt();
    } catch (error) {
      lastError = error;
      if (attemptNumber < attempts) await delay(retryDelayMs * attemptNumber);
    }
  }
  throw lastError;
}

async function request(url: string, accept: string, headers: Record<string, string> = {}): Promise<Response> {
  const response = await fetch(url, {
    headers: { 'User-Agent': userAgent, Accept: accept, ...headers },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return response;
}
