import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { toCandidate } from '../lib/candidates.ts';
import { parseFeed } from '../lib/parse.ts';
import { fullTextSources } from '../lib/sources.ts';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const sourceFrom = (host: string) => fullTextSources.find((source) => source.url.includes(host))!;

describe('toCandidate', () => {
  it('builds a Conversation candidate with its feed topic and counter pixel', () => {
    const [entry] = parseFeed(fixture('conversation.atom'));
    const candidate = toCandidate(entry, sourceFrom('theconversation.com/us/health'));

    expect(candidate.topic).toBe('Health');
    expect(candidate.summary).toBe('Placeholder summary & nothing more.');
    expect(candidate.wordCount).toBe(10);
    expect(candidate.publisher.counterPixelUrl?.(candidate.url)).toBe(
      'https://counter.theconversation.com/content/271234/count.gif?distributor=republish-lightbox-basic',
    );
  });

  it('derives a NASA topic from categories and tidies the truncated summary', () => {
    const [entry] = parseFeed(fixture('nasa.xml'));
    const candidate = toCandidate(entry, sourceFrom('science.nasa.gov'));

    expect(candidate.topic).toBe('Environment');
    expect(candidate.summary).toBe('First sentence of the post.');
    expect(candidate.publisher.counterPixelUrl).toBeUndefined();
  });
});
