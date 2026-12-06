import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseFeed } from '../lib/parse.ts';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

describe('parseFeed', () => {
  it('reads Atom entries from The Conversation', () => {
    const [entry] = parseFeed(fixture('conversation.atom'));

    expect(entry.title).toBe('Why walking helps you think – a researcher’s view');
    expect(entry.url).toBe('https://theconversation.com/why-walking-helps-you-think-271234');
    expect(entry.authors).toEqual(['Ada Example', 'Ben Example']);
    expect(entry.published).toBe('2026-12-05T13:00:00.000Z');
    expect(entry.summary).toBe('Placeholder summary & nothing more.');
    expect(entry.html).toContain('<p>First paragraph with a <a href="https://example.org/study">study link</a>.</p>');
  });

  it('reads RSS items from summary feeds', () => {
    const [entry] = parseFeed(fixture('summaries.rss'));

    expect(entry.title).toBe('Eagles & baboons – a placeholder headline');
    expect(entry.url).toBe('https://www.example.org/lifeandstyle/2026/dec/04/placeholder');
    expect(entry.authors).toEqual(['Jane Writer']);
    expect(entry.published).toBe('2026-12-04T18:28:02.000Z');
    expect(entry.summary).toContain('A placeholder summary written by the publisher.');
  });

  it('rejects documents that are not feeds', () => {
    expect(() => parseFeed('<html><body>Not a feed</body></html>')).toThrow('Unrecognised feed format');
  });
});
