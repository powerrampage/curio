import { describe, expect, it } from 'vitest';
import { sparksFrom } from '../lib/newscientist.ts';
import type { FeedEntry } from '../lib/parse.ts';

function entry(title: string, published = '2026-12-20T10:00:00.000Z', summary = 'A short summary.'): FeedEntry {
  const slug = title.toLowerCase().replaceAll(' ', '-');
  return {
    title,
    url: `https://www.newscientist.com/article/${slug}/?utm_campaign=RSS|NSNS&utm_source=NSNS`,
    authors: [],
    published,
    summary,
    html: '',
  };
}

describe('sparksFrom', () => {
  it('keeps recent, unused news stories without tracking parameters', () => {
    const sparks = sparksFrom(
      [
        entry('Some genes have memories'),
        entry('Tade Thompson chooses his favourite science-fiction novel'),
        entry('Our weekly quiz'),
        entry('An old story', '2026-10-01T10:00:00.000Z'),
        entry('No summary', '2026-12-20T10:00:00.000Z', ''),
        entry('Already used'),
      ],
      '2026-12-24',
      new Set(['https://www.newscientist.com/article/already-used/']),
    );

    expect(sparks).toEqual([
      {
        title: 'Some genes have memories',
        summary: 'A short summary.',
        url: 'https://www.newscientist.com/article/some-genes-have-memories/',
        published: '2026-12-20T10:00:00.000Z',
      },
    ]);
  });

  it('keeps at most ten stories', () => {
    const entries = Array.from({ length: 12 }, (_, index) => entry(`Story ${index}`));
    expect(sparksFrom(entries, '2026-12-24', new Set())).toHaveLength(10);
  });
});
