// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages serves this repo at https://bayareakings.anjuman-e-jamali.com/ (custom domain set in the repo's Pages settings).
export default defineConfig({
  site: 'https://bayareakings.anjuman-e-jamali.com',
  trailingSlash: 'always',
  vite: {
    plugins: [tailwindcss()],
  },
});
