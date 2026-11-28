// Przygotowanie zbudowanej strony do sprawdzenia linków przez lychee.
//
// Linki na stronie zaczynają się od BASE (np. /Web-Core/program/). Kopiujemy dist/
// do .linki/<BASE>/, żeby lychee z --root-dir .linki znalazł pliki pod tymi adresami.
//
// Użycie: npm run build && npm run test:links
// Bez lychee w PATH skrypt tylko przygotowuje katalog (tak działa w CI,
// gdzie lychee uruchamia lycheeverse/lychee-action). Instalacja lychee:
// https://lychee.cli.rs/installation/
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { BASE } from '../src/config.ts';

const DIST = 'dist';
const CEL = '.linki';

if (!existsSync(DIST)) {
  console.error('Brak katalogu dist/. Najpierw uruchom: npm run build');
  process.exit(1);
}

rmSync(CEL, { recursive: true, force: true });
cpSync(DIST, join(CEL, BASE), { recursive: true });
console.log(`Strona skopiowana do ${join(CEL, BASE)}`);

if (process.argv.includes('--tylko-przygotuj')) process.exit(0);

const lychee = spawnSync('lychee', ['--version'], { stdio: 'ignore' });
if (lychee.error) {
  console.log('lychee nie jest zainstalowany, pomijam sprawdzanie (w CI działa zawsze).');
  process.exit(0);
}

const wynik = spawnSync(
  'lychee',
  ['--config', 'lychee.toml', '--root-dir', resolve(CEL), `${CEL}/**/*.html`],
  { stdio: 'inherit' },
);
process.exit(wynik.status ?? 1);
