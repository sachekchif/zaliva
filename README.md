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
