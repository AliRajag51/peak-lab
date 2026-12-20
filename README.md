# Peak Lab Peptides — headless storefront

Next.js 15 (App Router) storefront for peaklabpeptides.com, following the Voltera reference
architecture. WordPress/WooCommerce (with NVM Headless Core) stays the source of truth.

**Read [CLAUDE.md](CLAUDE.md) first** — it holds the mandatory production-protection rules, the
architecture and the progress log. Future WordPress requirements (prepared, not installed) are in
[docs/production-requirements.md](docs/production-requirements.md).

## Run locally

```sh
npm install
cp .env.example .env.local
npm run dev      # http://localhost:3000
npm test
```

With the default `.env.example` the site reads a local catalogue snapshot and sends no requests to
the live WordPress site.

The original single-file design is preserved at `reference/index.original.html`.
