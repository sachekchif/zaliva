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
`node scripts/draw-ingredients.mjs` redraws `public/art/item-*.webp`. Real pictures can take the same names.

## Stand-in artwork
`npm run assets` re-cuts the logo, ingredients and kids pictures from the reference images
in `../zeliva-references`. It overwrites files in `public/art`.
