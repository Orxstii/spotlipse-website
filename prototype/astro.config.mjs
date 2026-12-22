import { defineConfig } from 'astro/config';

// The artwork stays in the repo's /media folder; the prototype imports it from there.
export default defineConfig({
  vite: { server: { fs: { allow: ['..'] } } },
});
