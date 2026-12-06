import { telegram } from './lib/telegram.ts';

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.error('Put TELEGRAM_BOT_TOKEN=... in .env first.');
  process.exitCode = 1;
} else {
  const chats = new Map(
    (await telegram(token).updates()).flatMap((update) => (update.message ? [[update.message.chat.id, update.message.chat]] : [])),
  );
  if (chats.size === 0) console.log('No messages yet. Send /start to your bot in Telegram, then run this again.');
  for (const [id, chat] of chats) console.log(`TELEGRAM_CHAT_ID=${id}  (${chat.username ?? chat.first_name ?? 'unknown'})`);
}
