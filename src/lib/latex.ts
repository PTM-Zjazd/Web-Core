/**
 * Abstrakty z LaTeX-em składane w czasie budowania (KaTeX: HTML do oglądania + MathML dla czytników
 * ekranu). W przeglądarce nie ma KaTeX-a ani żadnego skryptu do wzorów.
 *
 * Bezpieczeństwo: tekst między wzorami zwracamy jako zwykły tekst (Astro go escapuje). Jedyny HTML
 * to wynik KaTeX-a z `trust: false` (bez \href, \url, \includegraphics, \htmlClass) i z limitami
 * rozmiaru – tylko on trafia do set:html.
 */
import katex from 'katex';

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
    const html = katex.renderToString(zrodlo, {
      displayMode: blokowy,
      throwOnError: true,
      output: 'htmlAndMathml',
      trust: false,
      strict: 'ignore',
      maxSize: 20,
      maxExpand: 500,
    });
    return { t: 'wzor', html, blokowy };
  } catch {
    return { t: 'blad', zrodlo, blokowy };
  }
}

/** Dzieli akapit na tekst i wzory: $$…$$ (blokowe) i $…$ (w tekście); \$ to zwykły znak dolara. */
function akapit(tekst: string): { fragmenty: Fragment[]; bledy: number } {
  const fragmenty: Fragment[] = [];
  let bufor = '';
  let bledy = 0;
  let i = 0;
  const wypchnij = () => {
    if (bufor) fragmenty.push({ t: 'tekst', tekst: bufor });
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
      if (koniec >= tekst.length) {
        // Brak zamknięcia: reszta jako błędny wzór.
        wypchnij();
        fragmenty.push({ t: 'blad', zrodlo: tekst.slice(i), blokowy: false });
        bledy++;
        break;
      }
      wypchnij();
      const fragment = zloz(tekst.slice(start, koniec).trim(), blokowy);
      if (fragment.t === 'blad') bledy++;
      fragmenty.push(fragment);
      i = koniec + ogranicznik.length;
      continue;
    }
    bufor += znak;
    i++;
  }
  wypchnij();
  return { fragmenty, bledy };
}

/** Tekst z wzorami podzielony na akapity (pusta linia). */
export function zlozTekst(tekst: string): ZlozonyTekst {
  const wynik: ZlozonyTekst = { akapity: [], bledy: 0 };
  for (const a of tekst.split(/\n\s*\n/)) {
    if (!a.trim()) continue;
    const { fragmenty, bledy } = akapit(a.trim());
    wynik.akapity.push(fragmenty);
    wynik.bledy += bledy;
  }
  return wynik;
}
