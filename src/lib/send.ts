// Saves a request on our server. It never blocks the WhatsApp message: if saving fails, the customer still reaches us.
export async function saveRequest(payload: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
