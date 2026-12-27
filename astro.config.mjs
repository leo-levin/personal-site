import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// personal pages that exist only under `astro dev`, never in the built site
const devPages = {
  name: 'dev-pages',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command !== 'dev') return;
      injectRoute({ pattern: '/tm-lang/lab', entrypoint: './src/dev/tm-lab.astro' });
    },
  },
};

export default defineConfig({
  site: 'https://leo-levin.com',
  output: 'static',
  integrations: [sitemap(), devPages],
  markdown: {
    // ```tm blocks are left for public/tm-lang/highlight.js (tm-lang docs page)
    syntaxHighlight: { type: 'shiki', excludeLangs: ['math', 'tm'] },
    shikiConfig: {
      theme: 'github-light',
    },
  },
});
