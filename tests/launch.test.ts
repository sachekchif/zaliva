import { describe, expect, it } from 'vitest';
import { blockers } from '../scripts/launch-check.mjs';
import { site } from '../src/data/catalog';

describe('launch check', () => {
  it('names what still blocks going live', () => {
    const text = blockers({ ...site, whatsapp: '' }).join(' ');
    for (const word of ['WhatsApp', 'prices', 'bottle']) expect(text).toContain(word);
  });
  it('passes finished settings', () => {
    expect(blockers({ ...site, whatsapp: '0801 234 5678', samplePrices: false, sampleArt: false })).toEqual([]);
  });
  it('rejects a number that is too short to be real', () => {
    expect(blockers({ ...site, whatsapp: '0801', samplePrices: false, sampleArt: false }).join(' ')).toContain('WhatsApp');
  });
});
