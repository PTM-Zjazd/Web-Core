// Sprawdza public/admin/config.yml ze schematem JSON dostarczanym z Sveltia CMS.
// Łapie literówki w nazwach opcji i złe wartości, zanim panel przestanie działać redaktorom.
//
// Użycie: npm run check:cms
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import Ajv from 'ajv';
import { parse } from 'yaml';

const require = createRequire(import.meta.url);
// Pakiet nie eksportuje schema/, więc ścieżkę bierzemy z jego pliku głównego.
const katalogSveltii = join(dirname(require.resolve('@sveltia/cms')), '..');
const schemat = JSON.parse(readFileSync(join(katalogSveltii, 'schema', 'sveltia-cms.json'), 'utf8'));
const konfiguracja = parse(readFileSync('public/admin/config.yml', 'utf8'));

const ajv = new Ajv({ allErrors: true, strict: false, logger: false });
if (ajv.validate(schemat, konfiguracja)) {
  console.log('public/admin/config.yml: zgodny ze schematem Sveltia CMS.');
} else {
  console.error('public/admin/config.yml: błędy względem schematu Sveltia CMS:');
  for (const blad of ajv.errors ?? []) console.error(`  ${blad.instancePath || '/'} ${blad.message}`);
  process.exit(1);
}
