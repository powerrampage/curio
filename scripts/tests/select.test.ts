import { describe, expect, it } from 'vitest';
import { feedTopics, type FeedTopic } from '../../src/lib/types.ts';
import type { Candidate } from '../lib/candidates.ts';
import { pickArticle, topicRotationFor } from '../lib/select.ts';
import type { Source } from '../lib/sources.ts';

const issueDate = '2026-12-06';
const todaysTopic = topicRotationFor(issueDate)[0];
const nextTopic = topicRotationFor(issueDate)[1];

function source(topic: FeedTopic, format: Source['format'], maxAgeDays = 14): Source {
  if (format === 'summary') return { format, topic, maxAgeDays, publisher: 'Summary Publisher', url: 'https://example.org/feed' };
  return {
    format,
    topic,
    maxAgeDays,
    publisher: 'Full Text Publisher',
    url: 'https://example.org/feed',
    license: { name: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' },
  };
}

function fullText(overrides: Partial<Candidate> = {}, topic: FeedTopic = todaysTopic): Candidate {
  return {
    title: 'An interesting article',
    url: `https://example.org/${Math.random()}`,
    authors: [],
    published: '2026-12-05T10:00:00.000Z',
    summary: 'A summary.',
    html: '<p>Text</p>',
    wordCount: 1200,
    readingEase: 60,
    source: source(topic, 'full-text'),
    ...overrides,
  };
}

function summary(overrides: Partial<Candidate> = {}, topic: FeedTopic = todaysTopic): Candidate {
  return fullText({ html: '', wordCount: 0, readingEase: 0, source: source(topic, 'summary', 7), ...overrides }, topic);
}

describe('topicRotationFor', () => {
  it('starts on a different topic each day and covers every topic', () => {
    const today = topicRotationFor('2026-12-06');
    const tomorrow = topicRotationFor('2026-12-07');

    expect(today[0]).not.toBe(tomorrow[0]);
    expect([...today].sort()).toEqual([...feedTopics].sort());
  });
});

describe('pickArticle', () => {
  it('prefers an easy full-text article over a summary', () => {
    const easy = fullText({ readingEase: 62 });
    const link = summary({ published: '2026-12-06T09:00:00.000Z' });

    expect(pickArticle([link, easy], issueDate, new Set())).toBe(easy);
  });

  it('prefers a fresh summary over a harder full-text article', () => {
    const hard = fullText({ readingEase: 40 });
    const link = summary();

    expect(pickArticle([hard, link], issueDate, new Set())).toBe(link);
  });

  it('uses a harder full-text article when there is nothing else', () => {
    const hard = fullText({ readingEase: 40 });

    expect(pickArticle([hard], issueDate, new Set())).toBe(hard);
  });

  it('picks the easiest full-text article, then the newest', () => {
    const easier = fullText({ readingEase: 70 });
    const older = fullText({ readingEase: 55, published: '2026-12-01T10:00:00.000Z' });
    const newer = fullText({ readingEase: 55, published: '2026-12-05T10:00:00.000Z' });

    expect(pickArticle([older, newer, easier], issueDate, new Set())).toBe(easier);
    expect(pickArticle([older, newer], issueDate, new Set())).toBe(newer);
  });

  it('falls back to the next topic in the rotation', () => {
    const fallback = summary({}, nextTopic);

    expect(pickArticle([fallback], issueDate, new Set())).toBe(fallback);
  });

  it('keeps evergreen sources eligible for longer', () => {
    const oldButEvergreen = fullText({ published: '2025-06-01T10:00:00.000Z', source: source(todaysTopic, 'full-text', 3650) });

    expect(pickArticle([oldButEvergreen], issueDate, new Set())).toBe(oldButEvergreen);
  });

  it('skips unsuitable candidates', () => {
    const rejected = [
      fullText({ wordCount: 200 }),
      fullText({ wordCount: 5000 }),
      fullText({ readingEase: 15 }),
      fullText({ published: '2026-11-01T10:00:00.000Z' }),
      fullText({ title: 'Live: election results' }),
      summary({ url: 'https://www.example.org/football/live/2026/dec/06/match' }),
      summary({ summary: '' }),
      summary({ url: 'https://example.org/already-read' }),
    ];

    expect(pickArticle(rejected, issueDate, new Set(['https://example.org/already-read']))).toBeUndefined();
  });
});
