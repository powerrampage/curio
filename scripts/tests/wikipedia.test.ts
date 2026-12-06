import { describe, expect, it } from 'vitest';
import { articleText, shortlist, type SearchHit } from '../lib/wikipedia.ts';

const hit = (title: string, length = 60_000): SearchHit => ({
  title,
  description: '',
  url: `https://en.wikipedia.org/wiki/${title}`,
  length,
});

describe('shortlist', () => {
  it('keeps long, unpublished, suitable articles in search order', () => {
    const hits = [hit('Salt', 9_000), hit('Rice'), hit('Election'), hit('Tea'), hit('Coffee')];
    const titles = shortlist(hits, new Set(['https://en.wikipedia.org/wiki/Rice'])).map((h) => h.title);

    expect(titles).toEqual(['Tea', 'Coffee']);
  });

  it('offers at most forty subjects', () => {
    const hits = Array.from({ length: 60 }, (_, index) => hit(`Subject ${index}`));

    expect(shortlist(hits, new Set())).toHaveLength(40);
  });
});

describe('articleText', () => {
  it('drops the reference sections at the end', () => {
    const extract = 'Tea is a drink.\n\n== History ==\nIt is old.\n\n\n== See also ==\nCoffee\n\n== References ==\n';

    expect(articleText(extract)).toBe('Tea is a drink.\n\n== History ==\nIt is old.');
  });
});
