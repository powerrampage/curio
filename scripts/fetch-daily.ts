import { hasIssue, publishedUrls, saveIssue } from './lib/archive.ts';
import { buildIssue, NoSourcesReachable } from './lib/issue.ts';
import { fullTextSources, summarySources } from './lib/sources.ts';

const today = new Date().toISOString().slice(0, 10);

async function main(): Promise<void> {
  if (hasIssue(today)) {
    console.log(`Issue for ${today} already exists.`);
    return;
  }

  const issue = await buildIssue({
    date: today,
    alreadyPublished: await publishedUrls(),
    fullTextSources,
    summarySources,
  });

  if (!issue) {
    console.log(`No suitable article found for ${today}; keeping the latest issue.`);
    return;
  }

  const filePath = await saveIssue(issue);
  console.log(`Saved "${issue.title}" (${issue.publisher}, ${issue.readingMinutes} min) to ${filePath}`);
}

main().catch((error) => {
  console.error(error instanceof NoSourcesReachable ? error.message : error);
  process.exitCode = 1;
});
