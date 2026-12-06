import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { toCandidate } from '../lib/candidates.ts';
import { parseFeed } from '../lib/parse.ts';
import { fullTextSources } from '../lib/sources.ts';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

describe('toCandidate', () => {
  it('builds a Conversation candidate with its feed topic, readability and counter pixel', () => {
    const [entry] = parseFeed(fixture('conversation.atom'));
    const healthSource = fullTextSources.find((source) => source.topic === 'Health')!;
    const candidate = toCandidate(entry, healthSource);

    expect(candidate.topic).toBe('Health');
    expect(candidate.summary).toBe('Placeholder summary & nothing more.');
    expect(candidate.wordCount).toBe(10);
    expect(candidate.readingEase).toBeGreaterThan(0);
    expect(candidate.publisher.counterPixelUrl?.(candidate.url)).toBe(
      'https://counter.theconversation.com/content/271234/count.gif?distributor=republish-lightbox-basic',
    );
  });

  it('falls back to the first paragraph when the feed has no summary', () => {
    const [entry] = parseFeed(fixture('conversation.atom'));
    const candidate = toCandidate({ ...entry, summary: '' }, fullTextSources[0]);

    expect(candidate.summary).toBe('First paragraph with a study link.');
  });
});
