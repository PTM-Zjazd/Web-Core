// Zdjęcia testowe z makiety – tylko do podglądu lokalnego (bez sprawdzonych licencji).
//
// Kopiuje pliki z ../makiety/podglad-telefon/img do public/img/test/ (katalog w .gitignore)
// i opcjonalnie uruchamia Astro z ZDJECIA_TESTOWE=1. W CI zdjęcia są zawsze wyłączone
// (src/zdjecia.ts), a krok „Bez zdjęć testowych” sprawdza, że nie trafiły do dist/.
//
// Użycie:
//   npm run zdjecia-testowe            – tylko skopiuj pliki
//   npm run dev:zdjecia                – skopiuj i uruchom astro dev ze zdjęciami
//   npm run build:zdjecia              – skopiuj i zbuduj stronę ze zdjęciami (do podglądu)
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ZRODLO = resolve(process.env.MAKIETA_IMG ?? '../makiety/podglad-telefon/img');
const CEL = resolve('public/img/test');

if (process.env.CI) {
  console.error('Zdjęcia testowe nie są dozwolone w CI.');
  process.exit(1);
}

if (!existsSync(ZRODLO)) {
  console.error(`Brak katalogu ze zdjęciami makiety: ${ZRODLO}`);
  console.error('Ustaw MAKIETA_IMG albo uruchom bez zdjęć (strona pokaże granatowe zaślepki).');
  process.exit(1);
}

mkdirSync(CEL, { recursive: true });
let ile = 0;
for (const plik of readdirSync(ZRODLO)) {
  if (!/\.jpe?g$/i.test(plik)) continue;
  copyFileSync(join(ZRODLO, plik), join(CEL, plik));
  ile++;
}
console.log(`Skopiowano ${ile} zdjęć testowych do public/img/test/ (poza repozytorium).`);

const tryb = process.argv[2];
if (tryb === '--dev' || tryb === '--build') {
  const polecenie = tryb === '--dev' ? 'dev' : 'build';
  const astro = spawn('npx', ['astro', polecenie, ...process.argv.slice(3)], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, ZDJECIA_TESTOWE: '1' },
  });
  astro.on('exit', (kod) => process.exit(kod ?? 0));
}
