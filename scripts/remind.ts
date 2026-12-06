import { hasIssue, readIssue } from './lib/archive.ts';
import { readButtons, readTaps, reminderMessage, type ReminderKind } from './lib/reminder.ts';
import { telegram } from './lib/telegram.ts';

const kinds: ReminderKind[] = ['morning', 'evening'];
const today = new Date().toISOString().slice(0, 10);

async function main(): Promise<void> {
  const kind = kinds.find((candidate) => candidate === process.argv[2]);
  if (!kind) throw new Error('Usage: node scripts/remind.ts morning|evening');

  const chatId = requiredEnv('TELEGRAM_CHAT_ID');
  const siteUrl = requiredEnv('SITE_URL');
  const bot = telegram(requiredEnv('TELEGRAM_BOT_TOKEN'));

  if (!hasIssue(today)) {
    console.log(`No issue for ${today}; nothing to send.`);
    return;
  }
  const issue = await readIssue(today);

  if (kind === 'evening') {
    const taps = readTaps(await bot.updates(), today, chatId);
    if (taps.length > 0) {
      const messages = new Map(taps.flatMap((tap) => (tap.message ? [[tap.message.message_id, tap.message.chat.id]] : [])));
      for (const [messageId, chat] of messages) await bot.replaceButtons(chat, messageId, readButtons(issue, siteUrl));
      console.log(`"${issue.title}" is already read; no reminder.`);
      return;
    }
  }

  await bot.send(chatId, reminderMessage(issue, siteUrl, kind));
  console.log(`Sent the ${kind} message for "${issue.title}".`);
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} first.`);
  return value;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
