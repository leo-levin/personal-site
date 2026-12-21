import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://leo-levin.com',
  output: 'static',
  integrations: [sitemap()],
  markdown: {
    // ```tm blocks are left for public/tm-lang/highlight.js (tm-lang docs page)
    syntaxHighlight: { type: 'shiki', excludeLangs: ['math', 'tm'] },
    shikiConfig: {
      theme: 'github-light',
    },
  },
});
