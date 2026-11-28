/**
 * Podgląd abstraktu na żywo (KaTeX z paczki npm, ładowany dopiero przy pierwszym podglądzie).
 *
 * Opcje z architektury: trust: false, maxSize: 10, maxExpand: 1000, throwOnError: false
 * (src/lib/latex-podzial.ts). Tekst między wzorami – węzły tekstowe; wzór składa katex.render w DOM.
 * Błędy KaTeX-a (mogą zawierać surowy LaTeX) i komendy spoza listy dozwolonych (pola.json →
 * latex) pokazujemy w liście pod podglądem przez textContent.
 */
import { panelNapisy as P } from '../../i18n/pl';
import { akapity, OPCJE_KATEX } from '../../lib/latex-podzial';
import { sprawdzLatex } from '../../lib/walidacja';
import { debounce, el } from './dom';

type Katex = typeof import('katex').default;
let katex: Promise<Katex> | null = null;
const wczytajKatex = () => (katex ??= import('katex').then((m) => m.default));

export function podgladLatex(pole: HTMLElement): void {
  const wejscie = pole.querySelector<HTMLTextAreaElement>('textarea');
  const tresc = pole.querySelector<HTMLElement>('[data-podglad-tresc]');
  const bledy = pole.querySelector<HTMLElement>('[data-podglad-bledy]');
  if (!wejscie || !tresc || !bledy) return;
  const listaBledow = bledy.querySelector('ul')!;

  const odswiez = async () => {
    const tekst = wejscie.value;
    if (!tekst.trim()) {
      tresc.replaceChildren(el('p', { class: 'pomocniczy', text: P.referaty.podgladPusty }));
      bledy.hidden = true;
      return;
    }
    const k = await wczytajKatex();
    const komunikaty = new Set<string>(sprawdzLatex(tekst));
    const nowe = akapity(tekst).map((kawalki) => {
      const p = el('p');
      for (const x of kawalki) {
        if (x.t === 'tekst') {
          p.append(document.createTextNode(x.tekst));
        } else if (x.t === 'otwarty') {
          p.append(el('span', { class: 'podglad__blad', text: x.zrodlo }));
          komunikaty.add(P.referaty.niedomkniety);
        } else {
          const span = el('span', { class: x.blokowy ? 'podglad__blok' : undefined });
          k.render(x.zrodlo, span, { ...OPCJE_KATEX, displayMode: x.blokowy, throwOnError: false });
          // throwOnError: false – KaTeX wstawia źródło jako tekst, a komunikat do atrybutu title.
          for (const e of span.querySelectorAll('.katex-error')) {
            const tytul = e.getAttribute('title');
            // „ParseError: KaTeX parse error: …” – zostaje sama treść komunikatu (po angielsku, z KaTeX-a).
            if (tytul) komunikaty.add(tytul.replace(/^(ParseError:\s*)?KaTeX parse error:\s*/, ''));
          }
          p.append(span);
        }
      }
      return p;
    });
    tresc.replaceChildren(...nowe);
    listaBledow.replaceChildren(...[...komunikaty].slice(0, 6).map((m) => el('li', { text: m })));
    bledy.hidden = komunikaty.size === 0;
  };

  const zOpoznieniem = debounce(() => void odswiez(), 250);
  wejscie.addEventListener('input', zOpoznieniem);
  // Po wpisaniu wartości z API (formularz.wpisz) – zdarzenie z panelu.
  wejscie.addEventListener('fmp:wpisano', () => void odswiez());
  void odswiez();
}
