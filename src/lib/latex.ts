/**
 * Abstrakty z LaTeX-em składane w czasie budowania (KaTeX: HTML do oglądania + MathML dla czytników
 * ekranu). W przeglądarce nie ma KaTeX-a ani żadnego skryptu do wzorów.
 *
 * Bezpieczeństwo: tekst między wzorami zwracamy jako zwykły tekst (Astro go escapuje). Jedyny HTML
 * to wynik KaTeX-a z `trust: false` (bez \href, \url, \includegraphics, \htmlClass) i z limitami
 * rozmiaru – tylko on trafia do set:html. Te same opcje i ten sam podział tekstu co w podglądzie
 * w panelu (src/lib/latex-podzial.ts).
 */
import katex from 'katex';
import { akapity, OPCJE_KATEX } from './latex-podzial';

export type Fragment =
  | { t: 'tekst'; tekst: string }
  | { t: 'wzor'; html: string; blokowy: boolean }
  | { t: 'blad'; zrodlo: string; blokowy: boolean };

export interface ZlozonyTekst {
  akapity: Fragment[][];
  /** Liczba wzorów, których nie udało się złożyć. */
  bledy: number;
}

function zloz(zrodlo: string, blokowy: boolean): Fragment {
  try {
    // throwOnError: true tylko tu, przy buildzie: błędny wzór zostaje tekstem źródłowym (escapowanym).
    const html = katex.renderToString(zrodlo, { ...OPCJE_KATEX, displayMode: blokowy, throwOnError: true });
    return { t: 'wzor', html, blokowy };
  } catch {
    return { t: 'blad', zrodlo, blokowy };
  }
}

/** Tekst z wzorami podzielony na akapity (pusta linia). Podział – src/lib/latex-podzial.ts. */
export function zlozTekst(tekst: string): ZlozonyTekst {
  const wynik: ZlozonyTekst = { akapity: [], bledy: 0 };
  for (const kawalki of akapity(tekst)) {
    const fragmenty = kawalki.map((k): Fragment => {
      if (k.t === 'tekst') return k;
      if (k.t === 'otwarty') return { t: 'blad', zrodlo: k.zrodlo, blokowy: false };
      return zloz(k.zrodlo, k.blokowy);
    });
    wynik.bledy += fragmenty.filter((f) => f.t === 'blad').length;
    wynik.akapity.push(fragmenty);
  }
  return wynik;
}
