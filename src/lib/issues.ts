import type { Issue } from './types.ts';

const issueFiles = import.meta.glob<Issue>('../../data/issues/*.json', { eager: true, import: 'default' });

export const issues: Issue[] = Object.values(issueFiles).sort((a, b) => b.date.localeCompare(a.date));

export const latestIssue: Issue | undefined = issues[0];

export function issueNumber(issue: Issue): number {
  return issues.length - issues.indexOf(issue);
}

export function issuePath(issue: Issue): string {
  return `/a/${issue.date}/`;
}
