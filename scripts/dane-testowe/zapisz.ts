// Zapisuje dane testowe do podglądu i schemat JSON migawki dla backendu.
//
//   npm run dane-testowe
//
// Wynik:
//   dane/testowe/publikacja.json   – migawka testowa (katalog dane/ jest w .gitignore: nie commitujemy
//                                    danych uczestników, także testowych; strona i tak liczy je przy buildzie)
//   schema/publikacja.schema.json  – JSON Schema kształtu migawki (bez reguł spójności z superRefine)
import { mkdirSync, writeFileSync } from 'node:fs';
import { z } from 'astro/zod';
import { TERMIN_FORUM, ZIARNO_DANYCH_TESTOWYCH } from '../../src/config.ts';
import { schematPublikacji } from '../../src/data/publikacja.ts';
import { generujPublikacje, przypadkiBrzegowe } from './generator.ts';

const surowe = generujPublikacje({ ziarno: ZIARNO_DANYCH_TESTOWYCH, od: TERMIN_FORUM.od, do: TERMIN_FORUM.do });
const wynik = schematPublikacji.safeParse(surowe);
if (!wynik.success) {
  console.error(z.prettifyError(wynik.error));
  process.exit(1);
}
const p = wynik.data;

mkdirSync('dane/testowe', { recursive: true });
writeFileSync('dane/testowe/publikacja.json', `${JSON.stringify(p, null, 2)}\n`);
writeFileSync(
  'schema/publikacja.schema.json',
  `${JSON.stringify(z.toJSONSchema(schematPublikacji, { unrepresentable: 'any' }), null, 2)}\n`,
);

const dlugosci = p.wystapienia.map((w) => w.abstrakt.length);
const wSesjach = p.wystapienia.filter((w) => w.typ === 'referat').length;
console.log(`Dni: ${p.dni.join(', ')} · sale: ${p.sale.length} · sesje: ${p.sesje.length}`);
console.log(
  `Wystąpienia: ${p.wystapienia.length} (plenarne ${p.wystapienia.filter((w) => w.typ === 'plenarny').length}, ` +
    `laureatów ${p.wystapienia.filter((w) => w.typ === 'laureata').length}, w sesjach ${wSesjach}, ` +
    `zgłoszone ${p.wystapienia.filter((w) => w.typ === 'zgloszony').length})`,
);
console.log(`Abstrakty: ${Math.min(...dlugosci)}–${Math.max(...dlugosci)} znaków · wydarzenia: ${p.wydarzenia.length}`);
console.log(`Uczestnicy na publicznej liście: ${p.uczestnicy.length}`);
console.log('Przypadki brzegowe:', przypadkiBrzegowe(p));
console.log('Zapisano dane/testowe/publikacja.json i schema/publikacja.schema.json');
