import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// Social previews (WhatsApp, iMessage, Facebook, X) need an absolute image URL.
// On Vercel the production domain is provided at build time; SITE_URL overrides it.
const siteUrl = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`) ||
  ''
).replace(/\/$/, '');

const siteUrlPlugin = {
  name: 'site-url',
  transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl),
};

export default defineConfig({ plugins: [tailwindcss(), siteUrlPlugin] });
