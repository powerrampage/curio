import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Issue } from '../../src/lib/types.ts';

const dataDirectory = path.resolve(import.meta.dirname, '../../data');
const issuesDirectory = path.join(dataDirectory, 'issues');
const skippedPath = path.join(dataDirectory, 'skipped.json');

export function hasIssue(date: string): boolean {
  return existsSync(issuePath(date));
}

export async function usedUrls(): Promise<Set<string>> {
  const issues = await readIssues();
  return new Set([...issues.flatMap(sourceUrls), ...(await readSkippedUrls())]);
}

export async function publishedTitles(): Promise<string[]> {
  const issues = await readIssues();
  return issues.filter((issue) => issue.format === 'essay').map((issue) => issue.title);
}

export async function saveIssue(issue: Issue): Promise<string> {
  await mkdir(issuesDirectory, { recursive: true });
  const filePath = issuePath(issue.date);
  await writeFile(filePath, `${JSON.stringify(issue, null, 2)}\n`);
  return filePath;
}

export async function readIssue(date: string): Promise<Issue> {
  return JSON.parse(await readFile(issuePath(date), 'utf8')) as Issue;
}

export async function skipIssue(date: string): Promise<Issue> {
  const issue = await readIssue(date);
  const skipped = await readSkippedUrls();
  await writeFile(skippedPath, `${JSON.stringify([...skipped, ...sourceUrls(issue)], null, 2)}\n`);
  return issue;
}

function sourceUrls(issue: Issue): string[] {
  if (issue.format === 'essay') return issue.inspiration ? [issue.inspiration.url] : [];
  return [issue.url];
}

async function readIssues(): Promise<Issue[]> {
  if (!existsSync(issuesDirectory)) return [];
  const files = (await readdir(issuesDirectory)).filter((file) => file.endsWith('.json'));
  return Promise.all(files.map(async (file) => JSON.parse(await readFile(path.join(issuesDirectory, file), 'utf8')) as Issue));
}

async function readSkippedUrls(): Promise<string[]> {
  if (!existsSync(skippedPath)) return [];
  return JSON.parse(await readFile(skippedPath, 'utf8')) as string[];
}

function issuePath(date: string): string {
  return path.join(issuesDirectory, `${date}.json`);
}
