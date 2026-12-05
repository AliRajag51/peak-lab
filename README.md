# Peak Lab Peptides

The original single-file page is preserved at `reference/index.original.html`.
The site now uses React, Vite, and Tailwind CSS. Each major page section lives in
`src/components`, shared cart and overlay state lives in `src/SiteContext.jsx`,
and product data lives in `src/data/products.js`.

## Run locally

```sh
npm install
npm run dev
```

## Production build

```sh
npm run build
```

Deploy the `dist` directory on Vercel or Netlify. The supplied PNG mockups and
logo are in `public/assets`; isolated vial cutouts and the compound-shelf
image are derived from those supplied files because the original HTML's WebP
references were absent from this workspace.
# peak-lab
