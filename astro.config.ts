import { unified } from '@astrojs/markdown-remark';
import { defineConfig } from 'astro/config';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import { BASE, SITE_URL, TRESCI_DIR } from './src/config';
import { rehypeBaza } from './src/lib/rehype-baza';
import { pl } from './src/i18n/pl';
import { loadEnv } from 'vite';

// Tryb 'live' panelu wymaga adresu wdrożenia Apps Script – bez niego panel nie miałby z kim rozmawiać.
const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), 'PUBLIC_');
if (env.PUBLIC_API_TRYB === 'live' && !env.PUBLIC_API_URL) {
  throw new Error('PUBLIC_API_TRYB=live wymaga PUBLIC_API_URL (adres wdrożenia Apps Script, zmienna repozytorium API_URL).');
}

export default defineConfig({
  site: SITE_URL,
  base: BASE,
  trailingSlash: 'always',
  build: { format: 'directory' },

  // Na razie tylko polski, bez prefiksu w adresach. Angielski dojdzie pod /en/
  // po dopisaniu 'en' do locales; polskie adresy się nie zmienią.
  i18n: {
    locales: ['pl'],
    defaultLocale: 'pl',
    routing: { prefixDefaultLocale: false },
  },

  markdown: {
    // Podświetlanie kodu niepotrzebne, a jego atrybuty i tak usuwa sanitizer.
    syntaxHighlight: false,
    // Domyślny silnik Astro 7 (Sätteri) przepuszcza surowy HTML z Markdownu.
    // Treści z CMS renderujemy przez unified z rehype-sanitize: surowy HTML,
    // skrypty, atrybuty on* i linki javascript: są usuwane.
    processor: unified({
      remarkRehype: {
        footnoteLabel: pl.markdown.przypisy,
        footnoteBackLabel: (nr: number) => `${pl.markdown.wrocDoOdwolania} ${nr + 1}`,
      },
      rehypePlugins: [
        [
          rehypeSanitize,
          {
            ...defaultSchema,
            // remark-rehype sam dodaje prefiks user-content- do id przypisów.
            // Bez tego sanitizer dodałby go drugi raz i zepsuł linki do przypisów.
            clobber: [],
          },
        ],
        // Linki „/program/…” z CMS z prefiksem BASE (po sanitizerze, który ich nie zmienia).
        rehypeBaza(BASE),
      ],
    }),
  },

  vite: {
    // Obrazy z treści leżą w Web-Tresci, poza katalogiem projektu.
    server: { fs: { allow: ['.', TRESCI_DIR] } },
    build: {
      // Panel Sveltia CMS (/admin/) to duży pakiet ładowany tylko w panelu.
      chunkSizeWarningLimit: 6000,
      // Skrypty zawsze jako osobne pliki (pod CSP script-src 'self'). Astro wkleja małe skrypty
      // do HTML, jeśli mieszczą się w tym limicie; dla .js zwracamy false, reszta bez zmian.
      assetsInlineLimit: (plik: string) => (plik.endsWith('.js') ? false : undefined),
    },
  },
});
