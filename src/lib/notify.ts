import { normaliseNumber } from './order';

export interface NotifyEnv { NOTIFY_PHONE?: string; CALLMEBOT_KEY?: string }

// Sends the owner a WhatsApp message through CallMeBot (free, for personal use).
// Returns nothing when the phone and key are not set, so the site works without it.
export function makeNotifier(env: NotifyEnv, fetcher: (url: string) => Promise<Response> = fetch) {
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
