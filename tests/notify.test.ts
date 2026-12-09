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

describe('telegram notifier', () => {
  it('posts the text to the bot chat', async () => {
    const calls: { url: string; body: string }[] = [];
    const notify = makeNotifier({ TELEGRAM_TOKEN: '1:abc', TELEGRAM_CHAT_ID: '555' }, async (url, init) => { calls.push({ url: String(url), body: String(init?.body) }); return new Response('{"ok":true}'); });
    await notify!('New order');
    expect(calls[0].url).toBe('https://api.telegram.org/bot1:abc/sendMessage');
    expect(JSON.parse(calls[0].body)).toEqual({ chat_id: '555', text: 'New order' });
  });
  it('prefers telegram when both are set up', async () => {
    const urls: string[] = [];
    const notify = makeNotifier({ TELEGRAM_TOKEN: '1:abc', TELEGRAM_CHAT_ID: '5', NOTIFY_PHONE: '08136824203', CALLMEBOT_KEY: 'k' }, async (url) => { urls.push(String(url)); return new Response('ok'); });
    await notify!('x');
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain('telegram');
  });
  it('reports a refused telegram send', async () => {
    const notify = makeNotifier({ TELEGRAM_TOKEN: '1:abc', TELEGRAM_CHAT_ID: '5' }, async () => new Response('no', { status: 401 }));
    await expect(notify!('x')).rejects.toThrow();
  });
});
