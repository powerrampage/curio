import { describe, expect, it } from 'vitest';
import { articleText, pickSearchHit, type SearchHit } from '../lib/wikipedia.ts';

const hit = (title: string, length = 60_000): SearchHit => ({
  title,
  url: `https://en.wikipedia.org/wiki/${title}`,
  length,
});

describe('pickSearchHit', () => {
  it('takes the most linked article that is long enough and not yet published', () => {
    const hits = [hit('Salt', 9_000), hit('Rice'), hit('Election'), hit('Tea')];

    expect(pickSearchHit(hits, new Set(['https://en.wikipedia.org/wiki/Rice']))?.title).toBe('Tea');
  });

  it('returns nothing when every article is used up', () => {
    expect(pickSearchHit([hit('Tea')], new Set(['https://en.wikipedia.org/wiki/Tea']))).toBeUndefined();
  });
});

describe('articleText', () => {
  it('drops the reference sections at the end', () => {
    const extract = 'Tea is a drink.\n\n== History ==\nIt is old.\n\n\n== See also ==\nCoffee\n\n== References ==\n';

    expect(articleText(extract)).toBe('Tea is a drink.\n\n== History ==\nIt is old.');
  });
});
