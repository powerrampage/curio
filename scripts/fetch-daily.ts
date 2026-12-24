import type { Issue } from '../src/lib/types.ts';
import { hasIssue, publishedTitles, saveIssue, skipIssue, usedUrls } from './lib/archive.ts';
import { buildEssayIssue, buildIssue, errorMessage, NoSourcesReachable } from './lib/issue.ts';
import { sources } from './lib/sources.ts';
import { unsplashPhotos } from './lib/unsplash.ts';
import { claudeWriter } from './lib/writer.ts';

const today = new Date().toISOString().slice(0, 10);
const replaceToday = process.argv.includes('--replace') || process.env.REPLACE === 'true';
const unsplashKey = process.env.UNSPLASH_ACCESS_KEY;

async function main(): Promise<void> {
  if (hasIssue(today) && !replaceToday) {
    console.log(`Issue for ${today} already exists. Run "npm run fetch:another" for a different article.`);
    return;
  }

  const alreadyPublished = await usedUrls();
  const issue = (await essayIssue(alreadyPublished)) ?? (await buildIssue({ date: today, alreadyPublished, sources }));

  if (!issue) {
    console.log(`No other suitable article found for ${today}; keeping the current one.`);
    return;
  }

  if (hasIssue(today)) {
    const skipped = await skipIssue(today);
    console.log(`Skipped "${skipped.title}".`);
  }

  const filePath = await saveIssue(issue);
  console.log(`Saved "${issue.title}" (${describe(issue)}) to ${filePath}`);
}

async function essayIssue(alreadyPublished: Set<string>): Promise<Issue | undefined> {
  try {
    return await buildEssayIssue({
      date: today,
      alreadyPublished,
      publishedTitles: await publishedTitles(),
      writer: claudeWriter(),
      findPhoto: unsplashKey ? unsplashPhotos(unsplashKey) : undefined,
    });
  } catch (error) {
    console.warn(`No AI essay today (${errorMessage(error)}); using the feeds instead.`);
    return undefined;
  }
}

function describe(issue: Issue): string {
  switch (issue.format) {
    case 'essay':
      return `${issue.topic}, from "${issue.inspiration?.title}", ${issue.readingMinutes} min, ${issue.photo ? `photo by ${issue.photo.photographer}` : 'no photo'}`;
    case 'summary':
      return `${issue.topic}, ${issue.publisher}, summary and link`;
    default:
      return `${issue.topic}, ${issue.publisher}, ${issue.format}, ${issue.readingMinutes} min`;
  }
}

main().catch((error) => {
  console.error(error instanceof NoSourcesReachable ? error.message : error);
  process.exitCode = 1;
});
