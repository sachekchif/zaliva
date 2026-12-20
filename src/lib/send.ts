// Saves a request on our server. It never blocks the WhatsApp message: if saving fails, the customer still reaches us.
export async function saveRequest(payload: Record<string, unknown>): Promise<{ code?: string; key?: string } | null> {
  try {
    // An order carries the code of whoever's link brought this visitor.
    let ref: string | null = null;
    try { ref = localStorage.getItem('zaliva-ref'); } catch { /* storage blocked */ }
    if (payload.kind === 'order' && ref) payload = { ...payload, ref };
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const saved = await res.json();
    if (payload.kind === 'order' && saved.code) {
      try {
        const mine: string[] = JSON.parse(localStorage.getItem('zaliva-orders') ?? '[]');
        localStorage.setItem('zaliva-orders', JSON.stringify([saved.code, ...mine].slice(0, 20)));
      } catch { /* storage blocked: the order is still saved */ }
    }
    return saved;
  } catch {
    return null;
  }
}

// When saving fails the customer is not stuck: they get a plain message and a WhatsApp link to us.
export function showFailure(box: HTMLElement, whatsappHref: string) {
  box.replaceChildren('We could not send that just now. Please try again, or ');
  const link = document.createElement('a');
  link.href = whatsappHref;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = 'message us on WhatsApp';
  box.append(link, '.');
}
