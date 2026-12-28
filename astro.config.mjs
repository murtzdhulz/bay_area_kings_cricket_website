// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages serves this repo at https://bayareakings.anjuman-e-jamali.com/ (custom domain set in the repo's Pages settings).
export default defineConfig({
  site: 'https://bayareakings.anjuman-e-jamali.com',
  trailingSlash: 'always',
  // Keep old registration links working without a separate Registration page.
  redirects: {
    '/calcup/register/': '/calcup/teams/',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
