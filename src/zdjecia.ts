/**
 * Zdjęcia i ryciny na stronie, z podpisami autorów. Lista trafia do stopki („Zdjęcia i ilustracje”).
 *
 * Dopóki zdjęcie nie jest wybrane, `autor` jest null: strona pokazuje zaślepkę z opisem.
 * Dodając zdjęcie: plik w src/assets/zdjecia/, autor, licencja i źródło. Bez zdjęć „z internetu”
 * bez jasnej licencji.
 */
export interface Zdjecie {
  id: string;
  /** Co przedstawia (tekst alternatywny i podpis). */
  opis: string;
  autor: string | null;
  licencja: string | null;
  /** Adres strony ze zdjęciem lub licencją. */
  zrodlo: string | null;
}

export const zdjecia: Zdjecie[] = [
  { id: 'gdansk-motlawa', opis: 'Gdańsk: Motława i Żuraw', autor: null, licencja: null, zrodlo: null },
  { id: 'miejsce-obrad', opis: 'Budynek, w którym odbywają się obrady', autor: null, licencja: null, zrodlo: null },
  { id: 'rycina-heweliusz', opis: 'Rycina z atlasu nieba Heweliusza', autor: null, licencja: null, zrodlo: null },
];

/** Rysunki motywów w nagłówkach (SVG) – własne, w repozytorium. */
export const AUTOR_RYSUNKOW = 'Rysunki liniowe w nagłówkach: zespół strony 11. FMP (SVG w repozytorium Web-Core).';

export function zdjecie(id: string): Zdjecie {
  const z = zdjecia.find((x) => x.id === id);
  if (!z) throw new Error(`Brak zdjęcia „${id}” w src/zdjecia.ts.`);
  return z;
}
