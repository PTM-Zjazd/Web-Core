/**
 * Sekcja „Zgłoszenie udziału”: formularz z pól uczestnik + faktura + dodatki (schema/pola.json).
 * „Zapisz szkic” → zapisz_dane; „Wyślij zgłoszenie” → zapisz_dane i wyslij_zgloszenie (pełna walidacja).
 * Przed rejestracja_od wysłanie zablokowane z datą, po `koniec` (albo po wycofaniu) tylko do odczytu.
 * Po wysłaniu jeden przycisk „Zapisz zmiany” (zapis z pełną walidacją, jak na serwerze).
 */
import { pokazKomunikat } from '../naglowek';
import { formularz as schemat } from '../../lib/walidacja';
import { $, wstaw, zajety } from './dom';
import { Formularz } from './formularz';
import { info, minal, obsluzBlad, odswiezStan, P, panel, przed, slownie, stan, wywolaj } from './kontekst';

const sekcja = $('#zgloszenie');
const f = new Formularz($<HTMLFormElement>('[data-formularz="zgloszenie"]'), [
  ...schemat('uczestnik').pola,
  ...schemat('faktura').pola,
  ...schemat('dodatki').pola,
]);
const komunikat = $('[data-zgloszenie-info]', sekcja);
const przyciski = $('[data-przyciski]', sekcja);
const wyslij = $<HTMLButtonElement>('[data-wyslij-zgloszenie]', sekcja);
const zapisz = $<HTMLButtonElement>('[data-zapisz-szkic]', sekcja);
const blokada = $('[data-blokada]', sekcja);
let zmieniono = '';
let poWyslaniu: () => Promise<void> = async () => {};

export const wyslane = (): boolean => stan().status === 'zgloszony';

export async function wczytaj(): Promise<void> {
  const d = await wywolaj('moje_dane');
  zmieniono = d.zmieniono;
  panel.dane = d.dane;
  f.wpisz(d.dane);
  ustawTryb();
}

/** Przyciski i blokady według terminów i stanu zgłoszenia. */
export function ustawTryb(): void {
  const s = stan();
  const zamkniete = minal(s.terminy.koniec) || s.status === 'wycofany';
  f.zablokuj(zamkniete);
  przyciski.hidden = zamkniete;
  blokada.hidden = true;
  wyslij.removeAttribute('aria-disabled');
  wyslij.removeAttribute('aria-describedby');
  if (zamkniete) {
    info(komunikat, s.status === 'wycofany' ? s.nastepny_krok.tekst : P.zgloszenie.poTerminie);
    return;
  }
  if (wyslane()) {
    wyslij.hidden = true;
    zapisz.textContent = P.zgloszenie.zapiszZmiany;
    zapisz.classList.remove('przycisk--obrys');
    if (!komunikat.textContent) info(komunikat, P.zgloszenie.wyslane, 'ok');
    return;
  }
  wyslij.hidden = false;
  if (przed(s.terminy.rejestracja_od)) {
    // aria-disabled zamiast disabled: przycisk zostaje w kolejności Tab, a opis mówi, od kiedy.
    blokada.textContent = wstaw(P.zgloszenie.blokadaPrzed, { data: slownie(s.terminy.rejestracja_od) });
    blokada.id = 'zgloszenie-blokada';
    blokada.hidden = false;
    wyslij.setAttribute('aria-disabled', 'true');
    wyslij.setAttribute('aria-describedby', blokada.id);
  }
}

async function zapiszDane(): Promise<void> {
  const w = await wywolaj('zapisz_dane', { dane: f.czytaj(), zmieniono });
  zmieniono = w.zmieniono;
}

async function poKonflikcie(): Promise<void> {
  await wczytaj();
}

zapisz.addEventListener('click', async () => {
  info(komunikat, '');
  if (!f.sprawdz({ pelna: wyslane() })) return;
  zajety(zapisz, P.zapisuje);
  try {
    await zapiszDane();
    const tekst = wyslane() ? P.zgloszenie.zapisanoZmiany : P.zgloszenie.zapisano;
    info(komunikat, tekst, 'ok');
    pokazKomunikat(tekst);
    await odswiezStan();
  } catch (e) {
    await obsluzBlad(e, { info: komunikat, formularz: f, poKonflikcie, poTerminie: ustawTryb });
  } finally {
    zajety(zapisz, null);
  }
});

f.el.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (wyslane() || przyciski.hidden) return;
  info(komunikat, '');
  if (wyslij.getAttribute('aria-disabled') === 'true') {
    blokada.tabIndex = -1;
    blokada.focus();
    return;
  }
  if (!f.sprawdz({ pelna: true })) return;
  zajety(wyslij, P.zgloszenie.wysylam);
  try {
    await zapiszDane();
    const w = await wywolaj('wyslij_zgloszenie', { zmieniono });
    // Backend zwraca też `zmieniono` (propozycja do kontraktu); bez niego – świeży odczyt.
    zmieniono = typeof (w as { zmieniono?: unknown }).zmieniono === 'string' ? (w as { zmieniono: string }).zmieniono : (await wywolaj('moje_dane')).zmieniono;
    await odswiezStan();
    ustawTryb();
    info(komunikat, P.zgloszenie.wyslano, 'ok', true);
    await poWyslaniu();
  } catch (err) {
    await obsluzBlad(err, { info: komunikat, formularz: f, poKonflikcie, poTerminie: ustawTryb });
  } finally {
    zajety(wyslij, null);
  }
});

/** Opłata i referaty odświeżają się po wysłaniu zgłoszenia (blankiet, przycisk „Zgłoś referat”). */
export const poWyslaniuZgloszenia = (fn: () => Promise<void>): void => {
  poWyslaniu = fn;
};
