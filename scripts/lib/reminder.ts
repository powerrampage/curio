import { ntfyTopic } from '../../src/lib/ntfy.ts';
import type { Issue } from '../../src/lib/types.ts';
import { readAction, type Notification } from './ntfy.ts';

export const reminderKinds = ['morning', 'afternoon', 'evening'] as const;

export type ReminderKind = (typeof reminderKinds)[number];

const openings: Record<ReminderKind, string> = {
  morning: '📖 Today’s story',
  afternoon: '☕ Got a few minutes?',
  evening: '🌙 Last call for today’s story',
};

export function reminder(issue: Issue, siteUrl: string, kind: ReminderKind): Notification {
  const storyUrl = new URL(`/a/${issue.date}/`, siteUrl).toString();
  const length = issue.format === 'summary' ? `Read on ${issue.publisher}` : `${issue.readingMinutes} min read`;
  return {
    topic: ntfyTopic,
    title: `${openings[kind]} · ${issue.topic} · ${length}`,
    message: `${issue.title}\n${issue.summary}`,
    tags: ['books'],
    click: storyUrl,
    actions: [{ action: 'view', label: 'Open the story', url: storyUrl }, readAction(issue.date)],
  };
}
