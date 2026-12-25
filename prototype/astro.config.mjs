import { defineConfig } from 'astro/config';

// The artwork stays in the repo's /media folder; the site imports it from there.
// SITE and BASE are set by .github/workflows/publish.yml, so the same code works on github.io and on a custom domain.
export default defineConfig({
  site: process.env.SITE || undefined,
  base: process.env.BASE || '/',
  vite: { server: { fs: { allow: ['..'] } } },
});
