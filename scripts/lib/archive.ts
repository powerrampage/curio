import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Issue } from '../../src/lib/types.ts';

export const issuesDirectory = path.resolve(import.meta.dirname, '../../data/issues');

export function hasIssue(date: string): boolean {
  return existsSync(issuePath(date));
}

export async function publishedUrls(): Promise<Set<string>> {
  const issues = await readIssues();
  return new Set(issues.map((issue) => issue.url));
}

export async function saveIssue(issue: Issue): Promise<string> {
  await mkdir(issuesDirectory, { recursive: true });
  const filePath = issuePath(issue.date);
  await writeFile(filePath, `${JSON.stringify(issue, null, 2)}\n`);
  return filePath;
}

async function readIssues(): Promise<Issue[]> {
  if (!existsSync(issuesDirectory)) return [];
  const files = (await readdir(issuesDirectory)).filter((file) => file.endsWith('.json'));
  return Promise.all(files.map(async (file) => JSON.parse(await readFile(path.join(issuesDirectory, file), 'utf8')) as Issue));
}

function issuePath(date: string): string {
  return path.join(issuesDirectory, `${date}.json`);
}
