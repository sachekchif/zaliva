# Zaliva website

## Change drinks, prices or contacts
Edit `src/data/catalog.ts`. Real photos go in `public/art/`.

## Run it
    npm install
    npm run dev      # preview while editing
    npm test         # build and check
    npm run launch-check

## Pictures
The background and the bottle were made with Google Gemini. `node scripts/prepare-photos.mjs`
rebuilds them from `../zeliva-references/gemini`. Check Google's terms before commercial use.
Bottle sizes in ml can be added as `volume` on each size in the catalog.

## Publish (free)
Run `npm run build`, then upload the `dist` folder to Cloudflare Pages
(Workers & Pages, create, upload assets). Do this only when `npm run launch-check` passes.

## Ingredient drawings
The same script cuts out the ingredient photos (`public/art/item-*.webp`) and copies the
background video (made in Google Flow) to `public/video`.

## Stand-in artwork
`npm run assets` re-cuts the logo, ingredients and kids pictures from the reference images
in `../zeliva-references`. It overwrites files in `public/art`.

## Orders, crew and the desk (Cloudflare, free)

Requests are saved in a Cloudflare D1 database and also sent to WhatsApp. Saving never blocks WhatsApp.

1. `npx wrangler login` (you do this in your browser)
2. `npx wrangler d1 create zaliva`, then paste the printed `database_id` into `wrangler.toml`
3. `npx wrangler d1 execute zaliva --remote --file=schema.sql`
4. Set `whatsapp` in `src/data/catalog.ts` to your number
5. `npm run build`, then `npx wrangler pages deploy dist --project-name zaliva`
6. In the Cloudflare dashboard, Pages, zaliva, Settings, Variables: add a secret `ADMIN_KEY` (a long phrase). It is the key for `/admin`.

Local test: `npm run build`, then `npx wrangler pages dev dist --port 8788 --persist-to C:/zd --d1 DB=00000000-0000-0000-0000-000000000000` (put `ADMIN_KEY=something` in `.dev.vars`).

## Getting each order on your own WhatsApp

Customers stay on the site. When they order, the site saves it and sends a message to your WhatsApp through CallMeBot (free, for personal use).

1. Follow the activation steps at https://www.callmebot.com/blog/free-api-whatsapp-messages/ to get your API key (you message their bot once from your WhatsApp).
2. In Cloudflare, Pages, zaliva, Settings, Variables, add `NOTIFY_PHONE` (your number) and `CALLMEBOT_KEY` (the key, as a secret).

Without them the site still works and every request appears in `/admin`.
