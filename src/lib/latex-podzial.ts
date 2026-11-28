/**
 * Podział tekstu abstraktu na akapity, tekst i wzory – wspólny dla składu przy buildzie
 * (src/lib/latex.ts) i podglądu na żywo w panelu (src/scripts/panel/podglad.ts). Bez KaTeX-a i bez DOM.
 *
 * Akapity oddziela pusta linia. Wzory: $$…$$ (blokowe) i $…$ (w tekście); \$ to zwykły znak dolara.
 * Wzór bez zamknięcia – reszta akapitu jako „otwarty” (błąd do pokazania jako tekst).
 */
export type Kawalek = { t: 'tekst'; tekst: string } | { t: 'wzor'; zrodlo: string; blokowy: boolean } | { t: 'otwarty'; zrodlo: string };

/** Opcje KaTeX-a z architektury (makiety/architektura-szczegoly.md): bez \href, \url, \includegraphics. */
export const OPCJE_KATEX = {
  trust: false,
  maxSize: 10,
  maxExpand: 1000,
  strict: 'ignore',
  output: 'htmlAndMathml',
} as const;

export function podzielAkapit(tekst: string): Kawalek[] {
  const kawalki: Kawalek[] = [];
  let bufor = '';
  let i = 0;
  const wypchnij = () => {
    if (bufor) kawalki.push({ t: 'tekst', tekst: bufor });
    bufor = '';
  };
  while (i < tekst.length) {
    const znak = tekst[i];
    if (znak === '\\' && tekst[i + 1] === '$') {
      bufor += '$';
      i += 2;
      continue;
    }
    if (znak === '$') {
      const blokowy = tekst[i + 1] === '$';
      const ogranicznik = blokowy ? '$$' : '$';
      const start = i + ogranicznik.length;
      let koniec = start;
      while (koniec < tekst.length) {
        if (tekst[koniec] === '\\') koniec += 2;
        else if (tekst.startsWith(ogranicznik, koniec)) break;
        else koniec++;
      }
      wypchnij();
      if (koniec >= tekst.length) {
        kawalki.push({ t: 'otwarty', zrodlo: tekst.slice(i) });
        break;
      }
      kawalki.push({ t: 'wzor', zrodlo: tekst.slice(start, koniec).trim(), blokowy });
      i = koniec + ogranicznik.length;
      continue;
    }
    bufor += znak;
    i++;
  }
  wypchnij();
  return kawalki;
}

/** Akapity (pusta linia) podzielone na tekst i wzory; puste akapity pominięte. */
export function akapity(tekst: string): Kawalek[][] {
  return tekst
    .split(/\n\s*\n/)
    .map((a) => a.trim())
    .filter(Boolean)
    .map(podzielAkapit);
}
