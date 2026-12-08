// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://engineeringindex.dev',
  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [
    mdx(),
    sitemap({
      // Paginated feed pages past the first add little for search; keep the sitemap to real pages.
      filter: (page) => !/\/feed\/(.+\/)?\d+\/$/.test(new URL(page).pathname) && !page.endsWith('/404/'),
    }),
    react(),
  ]
});