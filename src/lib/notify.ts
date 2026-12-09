import { normaliseNumber } from './order';

export interface NotifyEnv { TELEGRAM_TOKEN?: string; TELEGRAM_CHAT_ID?: string; NOTIFY_PHONE?: string; CALLMEBOT_KEY?: string }
type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

// Sends the owner a message on their phone. Telegram first (free, official); CallMeBot WhatsApp as the fallback.
// Returns nothing when neither is set up, so the site still works and every request still shows in /admin.
export function makeNotifier(env: NotifyEnv, fetcher: Fetcher = (url, init) => fetch(url, init)) {
  if (env.TELEGRAM_TOKEN && env.TELEGRAM_CHAT_ID) {
    const { TELEGRAM_TOKEN: token, TELEGRAM_CHAT_ID: chat } = env;
    return async (text: string) => {
      const res = await fetcher(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text }),
      });
      if (!res.ok) throw new Error(`Telegram refused: ${res.status}`);
    };
  }
  if (!env.NOTIFY_PHONE || !env.CALLMEBOT_KEY) return undefined;
  const phone = '+' + normaliseNumber(env.NOTIFY_PHONE);
  if (!/^\+234[789]\d{9}$/.test(phone)) return undefined;
  const key = env.CALLMEBOT_KEY;
  return async (text: string) => {
    const url = new URL('https://api.callmebot.com/whatsapp.php');
    url.search = new URLSearchParams({ phone, text, apikey: key }).toString();
    const res = await fetcher(url.toString());
    if (!res.ok) throw new Error(`Notification refused: ${res.status}`);
  };
}
