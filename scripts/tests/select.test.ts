import { describe, expect, it } from 'vitest';
import type { SummaryLink, Topic } from '../../src/lib/types.ts';
import type { Candidate } from '../lib/candidates.ts';
import { pickArticle, pickSummaryLinks, topicRotationFor } from '../lib/select.ts';
import type { Publisher } from '../lib/sources.ts';

const issueDate = '2026-12-06';

const publisher: Publisher = {
  name: 'Test Publisher',
  minWords: 900,
  license: { name: 'CC BY-ND 4.0', url: 'https://creativecommons.org/licenses/by-nd/4.0/' },
};

function candidate(overrides: Partial<Candidate> & { topic: Topic }): Candidate {
  return {
    title: 'An interesting article',
    url: `https://example.org/${Math.random()}`,
    authors: [],
    published: '2026-12-05T10:00:00.000Z',
    summary: '',
    html: '',
    wordCount: 1200,
    publisher,
    ...overrides,
  };
}

function summaryLink(publisherName: string, published: string): SummaryLink {
  return { title: `${publisherName} ${published}`, url: `https://example.org/${publisherName}/${published}`, publisher: publisherName, published, summary: '' };
}

describe('topicRotationFor', () => {
  it('starts on a different topic each day and covers every topic', () => {
    const today = topicRotationFor('2026-12-06');
    const tomorrow = topicRotationFor('2026-12-07');

    expect(today[0]).not.toBe(tomorrow[0]);
    expect([...today].sort()).toEqual([...tomorrow].sort());
    expect(new Set(today).size).toBe(5);
  });
});

describe('pickArticle', () => {
  const todaysTopic = topicRotationFor(issueDate)[0];
  const nextTopic = topicRotationFor(issueDate)[1];

  it('prefers the newest article on today’s topic', () => {
    const older = candidate({ topic: todaysTopic, published: '2026-12-03T10:00:00.000Z' });
    const newer = candidate({ topic: todaysTopic, published: '2026-12-05T10:00:00.000Z' });
    const otherTopic = candidate({ topic: nextTopic, published: '2026-12-06T09:00:00.000Z' });

    expect(pickArticle([older, otherTopic, newer], issueDate, new Set())).toBe(newer);
  });

  it('falls back to the next topic in the rotation', () => {
    const fallback = candidate({ topic: nextTopic });

    expect(pickArticle([fallback], issueDate, new Set())).toBe(fallback);
  });

  it('skips articles that are too short, too long, too old, unsuitable or already published', () => {
    const rejected = [
      candidate({ topic: todaysTopic, wordCount: 400 }),
      candidate({ topic: todaysTopic, wordCount: 5000 }),
      candidate({ topic: todaysTopic, published: '2026-11-01T10:00:00.000Z' }),
      candidate({ topic: todaysTopic, title: 'APOD: 2026 December 6' }),
      candidate({ topic: todaysTopic, url: 'https://example.org/already-read' }),
    ];

    expect(pickArticle(rejected, issueDate, new Set(['https://example.org/already-read']))).toBeUndefined();
  });
});

describe('pickSummaryLinks', () => {
  it('takes recent links from each source in turn', () => {
    const scienceDaily = [summaryLink('A', '2026-12-05T10:00:00.000Z'), summaryLink('A', '2026-12-06T10:00:00.000Z'), summaryLink('A', '2026-12-04T10:00:00.000Z')];
    const bbc = [summaryLink('B', '2026-12-03T10:00:00.000Z'), summaryLink('B', '2026-10-01T10:00:00.000Z')];

    expect(pickSummaryLinks([scienceDaily, bbc], issueDate).map((link) => link.title)).toEqual([
      'A 2026-12-06T10:00:00.000Z',
      'B 2026-12-03T10:00:00.000Z',
      'A 2026-12-05T10:00:00.000Z',
    ]);
  });
});
