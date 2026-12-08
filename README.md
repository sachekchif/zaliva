# Zaliva website

## Change drinks, prices or contacts
Edit `src/data/catalog.ts`. Real photos go in `public/art/`.

## Run it
    npm install
    npm run dev      # preview while editing
    npm test         # build and check
    npm run launch-check

## Add a splash video
Put a clip you are licensed to use commercially at `public/media/splash.mp4`.

## Publish (free)
Run `npm run build`, then upload the `dist` folder to Cloudflare Pages
(Workers & Pages, create, upload assets). Do this only when `npm run launch-check` passes.

## Stand-in artwork
`npm run assets` re-cuts the logo, ingredients and kids pictures from the reference images
in `../zeliva-references`. It overwrites files in `public/art`.
