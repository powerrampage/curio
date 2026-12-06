import type { Issue } from '../src/lib/types.ts';
import { adaptArticle } from './lib/adapt.ts';
import { hasIssue, saveIssue, skipIssue, usedUrls } from './lib/archive.ts';
import { buildAdaptedIssue, buildIssue, errorMessage, NoSourcesReachable, type IssueRequest } from './lib/issue.ts';
import { sources } from './lib/sources.ts';

const today = new Date().toISOString().slice(0, 10);
const replaceToday = process.argv.includes('--replace');

async function main(): Promise<void> {
  if (hasIssue(today) && !replaceToday) {
    console.log(`Issue for ${today} already exists. Run "npm run fetch:another" for a different article.`);
    return;
  }

  const request = { date: today, alreadyPublished: await usedUrls(), sources };
  const issue = (await adaptedIssue(request)) ?? (await buildIssue(request));

  if (!issue) {
    console.log(`No other suitable article found for ${today}; keeping the current one.`);
    return;
  }

  if (hasIssue(today)) {
    const skipped = await skipIssue(today);
    console.log(`Skipped "${skipped.title}".`);
  }

  const filePath = await saveIssue(issue);
  const length = issue.format === 'summary' ? 'summary and link' : `${issue.readingMinutes} min`;
  console.log(`Saved "${issue.title}" (${issue.topic}, ${issue.publisher}, ${issue.format}, ${length}) to ${filePath}`);
}

async function adaptedIssue(request: IssueRequest): Promise<Issue | undefined> {
  try {
    return await buildAdaptedIssue({ ...request, adapt: (article) => adaptArticle(article) });
  } catch (error) {
    console.warn(`No AI edition today (${errorMessage(error)}); using the feeds instead.`);
    return undefined;
  }
}

main().catch((error) => {
  console.error(error instanceof NoSourcesReachable ? error.message : error);
  process.exitCode = 1;
});
