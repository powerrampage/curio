import { describe, expect, it } from 'vitest';
import type { Issue } from '../../src/lib/types.ts';
import { parseReadDates } from '../lib/ntfy.ts';
import { reminder } from '../lib/reminder.ts';

const issue: Issue = {
  date: '2026-12-06',
  format: 'adapted',
  title: 'The Stone That Unlocked a Lost Language',
  sourceTitle: 'Rosetta Stone',
  url: 'https://en.wikipedia.org/wiki/Rosetta_Stone',
  publisher: 'Wikipedia',
  authors: [],
  published: '2026-12-04T20:42:20Z',
  topic: 'History',
  summary: 'A slab of rock helped scholars read a lost script.',
  wordCount: 887,
  readingMinutes: 4,
  html: '<p>Text.</p>',
  license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
};

describe('reminder', () => {
  it('links to the story and offers a read button', () => {
    const notification = reminder(issue, 'https://curio.example', 'morning');

    expect(notification).toMatchObject({
      topic: 'invuln_alerts',
      title: '📖 Today’s story · History · 4 min read',
      message: 'The Stone That Unlocked a Lost Language\nA slab of rock helped scholars read a lost script.',
      click: 'https://curio.example/a/2026-12-06/',
    });
    expect(notification.actions).toEqual([
      { action: 'view', label: 'Open the story', url: 'https://curio.example/a/2026-12-06/' },
      { action: 'http', label: '✅ Read it', url: 'https://ntfy.sh/invuln_alerts-curio-read', method: 'POST', body: '2026-12-06', clear: true },
    ]);
  });

  it('changes the wording through the day', () => {
    expect(reminder(issue, 'https://curio.example', 'afternoon').title).toMatch(/^☕ Got a few minutes\?/);
    expect(reminder(issue, 'https://curio.example', 'evening').title).toMatch(/^🌙 Last call/);
  });
});

describe('parseReadDates', () => {
  it('reads the dates marked as read from the ntfy stream', () => {
    const stream = [
      '{"event":"open","topic":"invuln_alerts-curio-read"}',
      '{"event":"message","message":"2026-12-05"}',
      '{"event":"message","message":" 2026-12-06\\n"}',
      '',
    ].join('\n');

    expect(parseReadDates(stream)).toEqual(['2026-12-05', '2026-12-06']);
  });
});
