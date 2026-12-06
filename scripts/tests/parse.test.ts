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

  it('reads RSS items despite NASA’s malformed namespace declaration', () => {
    const [entry] = parseFeed(fixture('nasa.xml'));

    expect(entry.title).toBe('Pixels & Parcels – Managing Water');
    expect(entry.url).toBe('https://science.nasa.gov/earth/pixels-and-parcels/');
    expect(entry.authors).toEqual(['Jane Writer']);
    expect(entry.categories).toEqual(['Earth', 'Landsat']);
    expect(entry.published).toBe('2026-12-04T15:01:22.000Z');
    expect(entry.html).toContain('Opening paragraph');
  });

  it('rejects documents that are not feeds', () => {
    expect(() => parseFeed('<html><body>Not a feed</body></html>')).toThrow('Unrecognised feed format');
  });
});
