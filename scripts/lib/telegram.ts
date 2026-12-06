const api = 'https://api.telegram.org';
const timeoutMs = 30_000;

export interface InlineButton {
  text: string;
  url?: string;
  callback_data?: string;
}

export interface OutgoingMessage {
  text: string;
  buttons: InlineButton[];
}

export interface CallbackQuery {
  data?: string;
  from: { id: number };
  message?: { message_id: number; chat: { id: number } };
}

export interface Update {
  update_id: number;
  message?: { chat: { id: number; first_name?: string; username?: string }; text?: string };
  callback_query?: CallbackQuery;
}

export function telegram(token: string) {
  async function call<T>(method: string, body: object): Promise<T> {
    const response = await fetch(`${api}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const reply = (await response.json()) as { ok: boolean; result: T; description?: string };
    if (!reply.ok) throw new Error(`Telegram ${method} failed: ${reply.description ?? response.status}`);
    return reply.result;
  }

  return {
    send: (chatId: string, message: OutgoingMessage) =>
      call('sendMessage', {
        chat_id: chatId,
        text: message.text,
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
        reply_markup: { inline_keyboard: [message.buttons] },
      }),

    replaceButtons: (chatId: number, messageId: number, buttons: InlineButton[]) =>
      call('editMessageReplyMarkup', { chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [buttons] } }),

    updates: () => call<Update[]>('getUpdates', { allowed_updates: ['message', 'callback_query'] }),
  };
}
