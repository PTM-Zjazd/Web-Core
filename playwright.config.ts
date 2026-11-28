/**
 * Testy panelu uczestnika na atrapie API (Playwright). Użycie: npm run build && npm run test:e2e
 * Przeglądarka (jednorazowo): npx playwright install chromium
 *
 * Testy chodzą po zbudowanej stronie (astro preview) w trybie API 'mock' – build w trybie 'live'
 * nie ma atrapy, więc testy się wtedy nie uruchamiają (testy/panel.spec.ts). Dzień „dziś” zawsze
 * z parametru ?teraz=, żeby wynik nie zależał od daty uruchomienia.
 */
import { defineConfig, devices } from '@playwright/test';

// Port podglądu Astro. Astro nie uruchomi drugiego podglądu obok działającego, więc lokalnie
// testy korzystają z już uruchomionego `npm run preview` (ten sam dist/), a w CI startują własny.
const PORT = 4321;

export default defineConfig({
  testDir: 'testy',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}/Web-Core/`,
    locale: 'pl-PL',
    timezoneId: 'Europe/Warsaw',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'telefon', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: `npx astro preview --host 127.0.0.1 --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/Web-Core/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
