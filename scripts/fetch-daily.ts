import { hasIssue, saveIssue, skipIssue, usedUrls } from './lib/archive.ts';
import { buildIssue, NoSourcesReachable } from './lib/issue.ts';
import { sources } from './lib/sources.ts';

const today = new Date().toISOString().slice(0, 10);
const replaceToday = process.argv.includes('--replace');

async function main(): Promise<void> {
  if (hasIssue(today) && !replaceToday) {
    console.log(`Issue for ${today} already exists. Run "npm run fetch:another" for a different article.`);
    return;
  }

  const issue = await buildIssue({
    date: today,
    alreadyPublished: await usedUrls(),
    sources,
  });

  if (!issue) {
    console.log(`No other suitable article found for ${today}; keeping the current one.`);
    return;
  }

  if (hasIssue(today)) {
    const skipped = await skipIssue(today);
    console.log(`Skipped "${skipped.title}".`);
  }

  const filePath = await saveIssue(issue);
  const length = issue.format === 'full-text' ? `${issue.readingMinutes} min` : 'summary and link';
  console.log(`Saved "${issue.title}" (${issue.topic}, ${issue.publisher}, ${length}) to ${filePath}`);
}

main().catch((error) => {
  console.error(error instanceof NoSourcesReachable ? error.message : error);
  process.exitCode = 1;
});
