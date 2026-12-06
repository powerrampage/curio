const userAgent = 'CurioReader/1.0 (personal, non-commercial daily reader)';
const timeoutMs = 30_000;
const attempts = 3;

export async function fetchText(url: string): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fetchOnce(url);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

async function fetchOnce(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { 'User-Agent': userAgent, Accept: 'application/atom+xml, application/rss+xml, application/xml, text/xml' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return response.text();
}
