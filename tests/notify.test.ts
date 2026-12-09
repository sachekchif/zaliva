import { describe, expect, it } from 'vitest';
import { makeNotifier } from '../src/lib/notify';

describe('owner notifier', () => {
  it('sends the text to the owner number with the key, over WhatsApp', async () => {
    const calls: string[] = [];
    const notify = makeNotifier({ NOTIFY_PHONE: '08136824203', CALLMEBOT_KEY: 'abc123' }, async (url) => { calls.push(String(url)); return new Response('ok'); });
    await notify!('New order\nTolu');
    const url = new URL(calls[0]);
    expect(url.origin + url.pathname).toBe('https://api.callmebot.com/whatsapp.php');
    expect(url.searchParams.get('phone')).toBe('+2348136824203');
    expect(url.searchParams.get('apikey')).toBe('abc123');
    expect(url.searchParams.get('text')).toBe('New order\nTolu');
  });
  it('does nothing when it is not set up yet', () => {
    expect(makeNotifier({}, async () => new Response())).toBeUndefined();
    expect(makeNotifier({ NOTIFY_PHONE: '0813' }, async () => new Response())).toBeUndefined();
  });
  it('reports a refused send so it can be seen in the logs', async () => {
    const notify = makeNotifier({ NOTIFY_PHONE: '08136824203', CALLMEBOT_KEY: 'k' }, async () => new Response('bad', { status: 400 }));
    await expect(notify!('x')).rejects.toThrow();
  });
});
