import type { Issue } from '../../src/lib/types.ts';
import type { CallbackQuery, InlineButton, OutgoingMessage, Update } from './telegram.ts';

export type ReminderKind = 'morning' | 'evening';

const readPrefix = 'read:';

export function reminderMessage(issue: Issue, siteUrl: string, kind: ReminderKind): OutgoingMessage {
  const length = issue.format === 'summary' ? `Read on ${issue.publisher}` : `${issue.readingMinutes} min read`;
  const opening = kind === 'morning' ? '📖 Today’s story' : '⏰ Still waiting for you today';
  const text = [
    `${opening} · ${escapeHtml(issue.topic)} · ${length}`,
    '',
    `<b>${escapeHtml(issue.title)}</b>`,
    escapeHtml(issue.summary),
  ].join('\n');
  return { text, buttons: [openButton(issue, siteUrl), { text: '✅ Read it', callback_data: `${readPrefix}${issue.date}` }] };
}

export function readButtons(issue: Issue, siteUrl: string): InlineButton[] {
  return [openButton(issue, siteUrl), { text: '✅ Read', callback_data: 'done' }];
}

export function readTaps(updates: Update[], date: string, chatId: string): CallbackQuery[] {
  return updates
    .map((update) => update.callback_query)
    .filter((query): query is CallbackQuery => query?.data === `${readPrefix}${date}` && String(query.from.id) === chatId);
}

function openButton(issue: Issue, siteUrl: string): InlineButton {
  return { text: 'Open the story', url: new URL(`/a/${issue.date}/`, siteUrl).toString() };
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
