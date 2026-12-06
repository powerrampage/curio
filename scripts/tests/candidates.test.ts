import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { toCandidate } from '../lib/candidates.ts';
import { parseFeed } from '../lib/parse.ts';
import { sources, type Source } from '../lib/sources.ts';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const sourceFor = (match: (source: Source) => boolean) => sources.find(match)!;

describe('toCandidate', () => {
  it('builds a full-text candidate with readability and the Conversation counter pixel', () => {
    const [entry] = parseFeed(fixture('conversation.atom'));
    const source = sourceFor((s) => s.publisher === 'The Conversation' && s.topic === 'Health');
    const candidate = toCandidate(entry, source);

    expect(candidate.summary).toBe('Placeholder summary & nothing more.');
    expect(candidate.wordCount).toBe(10);
    expect(candidate.readingEase).toBeGreaterThan(0);
    expect(source.format === 'full-text' && source.counterPixelUrl?.(candidate.url)).toBe(
      'https://counter.theconversation.com/content/271234/count.gif?distributor=republish-lightbox-basic',
    );
  });

  it('falls back to the first paragraph when the feed has no summary', () => {
    const [entry] = parseFeed(fixture('conversation.atom'));
    const candidate = toCandidate({ ...entry, summary: '' }, sourceFor((s) => s.publisher === 'The Conversation'));

    expect(candidate.summary).toBe('First paragraph with a study link.');
  });

  it('keeps only the publisher summary for summary sources', () => {
    const [entry] = parseFeed(fixture('summaries.rss'));
    const candidate = toCandidate(entry, sourceFor((s) => s.format === 'summary'));

    expect(candidate.summary).toBe('A placeholder summary written by the publisher.');
    expect(candidate.html).toBe('');
    expect(candidate.wordCount).toBe(0);
  });

  it('cuts promotional text from podcast summaries', () => {
    const [entry] = parseFeed(fixture('summaries.rss'));
    const promo = 'Five tips to get out of debt. This episode originally published October 6, 2025. Follow us on Instagram.';
    const candidate = toCandidate({ ...entry, summary: promo }, sourceFor((s) => s.format === 'summary'));

    expect(candidate.summary).toBe('Five tips to get out of debt.');
  });
});
