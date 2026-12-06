import { describe, expect, it } from 'vitest';
import type { Issue } from '../../src/lib/types.ts';
import { readTaps, reminderMessage } from '../lib/reminder.ts';
import type { Update } from '../lib/telegram.ts';

const issue: Issue = {
  date: '2026-12-06',
  format: 'adapted',
  title: 'Salt & <secrets>',
  sourceTitle: 'Salt',
  url: 'https://en.wikipedia.org/wiki/Salt',
  publisher: 'Wikipedia',
  authors: [],
  published: '2026-12-04T07:53:23Z',
  topic: 'Life',
  summary: 'How a rock seasoned history.',
  wordCount: 1000,
  readingMinutes: 5,
  html: '<p>Salt.</p>',
  license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
};

const tap = (data: string, fromId = 42): Update => ({
  update_id: 1,
  callback_query: { data, from: { id: fromId }, message: { message_id: 7, chat: { id: fromId } } },
});

describe('reminderMessage', () => {
  it('shows the story with an open link and a read button', () => {
    const message = reminderMessage(issue, 'https://curio.example', 'morning');

    expect(message.text).toBe('📖 Today’s story · Life · 5 min read\n\n<b>Salt &amp; &lt;secrets&gt;</b>\nHow a rock seasoned history.');
    expect(message.buttons).toEqual([
      { text: 'Open the story', url: 'https://curio.example/a/2026-12-06/' },
      { text: '✅ Read it', callback_data: 'read:2026-12-06' },
    ]);
  });

  it('words the evening message as a nudge', () => {
    expect(reminderMessage(issue, 'https://curio.example', 'evening').text).toMatch(/^⏰ Still waiting for you today/);
  });
});

describe('readTaps', () => {
  it('finds taps on today’s read button from the reader only', () => {
    const updates = [tap('read:2026-12-06'), tap('read:2026-12-05'), tap('read:2026-12-06', 99), { update_id: 2 }];

    expect(readTaps(updates, '2026-12-06', '42')).toHaveLength(1);
  });
});
