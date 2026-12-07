import { hasIssue, readIssue } from './lib/archive.ts';
import { publish, readDates } from './lib/ntfy.ts';
import { reminder, reminderKinds } from './lib/reminder.ts';

const today = new Date().toISOString().slice(0, 10);

async function main(): Promise<void> {
  const kind = reminderKinds.find((candidate) => candidate === process.argv[2]);
  if (!kind) throw new Error(`Usage: node scripts/remind.ts ${reminderKinds.join('|')}`);

  const siteUrl = process.env.SITE_URL;
  if (!siteUrl) {
    console.log('SITE_URL is not set; skipping reminders.');
    return;
  }

  if (!hasIssue(today)) {
    console.log(`No issue for ${today}; nothing to send.`);
    return;
  }
  const issue = await readIssue(today);

  if ((await readDates()).includes(today)) {
    console.log(`"${issue.title}" is already read; no reminder.`);
    return;
  }

  await publish(reminder(issue, siteUrl, kind));
  console.log(`Sent the ${kind} reminder for "${issue.title}".`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
