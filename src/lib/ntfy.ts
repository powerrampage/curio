export const ntfyServer = 'https://ntfy.sh';
export const ntfyTopic = 'invuln_alerts';
export const readTopic = `${ntfyTopic}-curio-read`;

export function reportRead(date: string): void {
  fetch(`${ntfyServer}/${readTopic}`, { method: 'POST', body: date, keepalive: true }).catch(() => undefined);
}
