// Lists what still stands between this site and going live: npm run launch-check
import { pathToFileURL } from 'node:url';

export function blockers(site) {
  const found = [];
  if (site.whatsapp.replace(/\D/g, '').length < 10) found.push('Add the WhatsApp number that receives orders.');
  if (site.samplePrices) found.push('Replace the sample prices with real ones, then set samplePrices to false.');
  if (site.sampleArt) found.push('Replace the stand-in bottle pictures (and check the claims printed on the kids label), then set sampleArt to false.');
  return found;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { site } = await import('../src/data/catalog.ts');
  const found = blockers(site);
  console.log(found.length ? `Not ready to go live:\n- ${found.join('\n- ')}` : 'Ready to go live.');
  process.exit(found.length ? 1 : 0);
}
