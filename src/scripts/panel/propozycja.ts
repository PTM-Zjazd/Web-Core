/**
 * Sekcja „Propozycja sesji tematycznej”: formularz do terminu `sesje` (tytuł, opis, 1–3 organizatorów
 * z e-mailami – zgłaszający jest jednym z nich, dział MSC, liczba wystąpień) i lista moich propozycji
 * ze statusem. Po terminie zostaje sama lista (albo sekcja znika, gdy propozycji nie było).
 */
import { pokazKomunikat } from '../naglowek';
import type { Propozycja } from '../../lib/api';
import { formularz as schemat } from '../../lib/walidacja';
import { $, el, wstaw, zajety } from './dom';
import { Formularz } from './formularz';
import { info, minal, obsluzBlad, P, panel, slownie, stan, wywolaj } from './kontekst';

const sekcja = $('#propozycja');
const f = new Formularz($<HTMLFormElement>('[data-formularz="propozycja"]'), schemat('propozycja').pola);
const komunikat = $('[data-propozycja-info]', sekcja);
const opis = $('[data-propozycja-opis]', sekcja);
const moje = $('[data-moje-propozycje]', sekcja);
const lista = $('[data-lista-propozycji]', sekcja);
const wyslij = $<HTMLButtonElement>('button[type="submit"]', f.el);
let propozycje: Propozycja[] = [];

/** Formularz z wpisanym sobą jako pierwszym organizatorem. */
function czysty(): void {
  const d = panel.dane;
  f.wyczyscBledy();
  f.wpisz({
    tytul: '',
    opis: '',
    organizatorzy: [{ imie: String(d.imie ?? ''), nazwisko: String(d.nazwisko ?? ''), afiliacja: String(d.afiliacja ?? ''), email: stan().email }],
    msc: '',
    liczba_wystapien: '',
  });
}

export async function wczytaj(): Promise<void> {
  propozycje = await wywolaj('moje_propozycje');
  rysuj();
  ustawTryb();
}

/** Po wczytaniu danych uczestnika (imię do podpowiedzi organizatora). */
export const przygotuj = czysty;

function rysuj(): void {
  lista.replaceChildren(
    ...propozycje.map((p) =>
      el(
        'li',
        {},
        el('span', { text: p.tytul }),
        ' ',
        el('span', { class: `znacznik znacznik--${p.status}`, text: P.propozycja.statusy[p.status] ?? p.status }),
      ),
    ),
  );
  moje.hidden = propozycje.length === 0;
}

function ustawTryb(): void {
  const termin = stan().terminy.sesje;
  const poTerminie = minal(termin);
  f.el.hidden = poTerminie;
  opis.textContent = poTerminie ? P.propozycja.poTerminie : wstaw(P.propozycja.opis, { data: slownie(termin) });
  sekcja.hidden = poTerminie && propozycje.length === 0;
}

f.el.addEventListener('submit', async (e) => {
  e.preventDefault();
  info(komunikat, '');
  if (!f.sprawdz({ pelna: true })) return;
  zajety(wyslij, P.zgloszenie.wysylam);
  try {
    await wywolaj('zaproponuj_sesje', f.czytaj());
    czysty();
    await wczytaj();
    info(komunikat, P.propozycja.wyslano, 'ok', true);
    pokazKomunikat(P.propozycja.wyslano);
  } catch (err) {
    await obsluzBlad(err, { info: komunikat, formularz: f, poTerminie: ustawTryb });
  } finally {
    zajety(wyslij, null);
  }
});
