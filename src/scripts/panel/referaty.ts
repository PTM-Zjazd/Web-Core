/**
 * Sekcja „Referaty”: lista moich wystąpień ze statusem, formularz (tytuł, autorzy z kolejnością,
 * sesja z sesje_lista, kody MSC, abstrakt w LaTeX z podglądem KaTeX, zgoda na e-mail, oświadczenie
 * o współautorach) i wycofanie. Edycja: szkic i zgłoszony – do terminu abstraktów, „do poprawy” –
 * do końca rejestracji. Zgłasza tylko zarejestrowany uczestnik (szkic można zapisać wcześniej).
 */
import { pokazKomunikat } from '../naglowek';
import type { StatusWystapienia, Wystapienie } from '../../lib/api';
import { formularz as schemat, type Osoba } from '../../lib/walidacja';
import { $, el, wstaw, zajety } from './dom';
import { Formularz } from './formularz';
import { info, minal, obsluzBlad, odswiezStan, P, panel, slownie, stan, wywolaj } from './kontekst';
import { podgladLatex } from './podglad';

const sekcja = $('#referaty');
const f = new Formularz($<HTMLFormElement>('[data-formularz="referat"]'), schemat('wystapienie').pola);
const komunikat = $('[data-referaty-info]', sekcja);
const lista = $('[data-lista-referatow]', sekcja);
const brak = $('[data-brak-referatow]', sekcja);
const dodaj = $<HTMLButtonElement>('[data-dodaj-referat]', sekcja);
const tytulFormularza = $('[data-tytul-formularza]', f.el);
const zglos = $<HTMLButtonElement>('[data-zglos-referat]', f.el);
const zapisz = $<HTMLButtonElement>('[data-zapisz-referat]', f.el);
const anuluj = $<HTMLButtonElement>('[data-anuluj-referat]', f.el);
const wyborSesji = $<HTMLSelectElement>('[data-sesje]', f.el);

let wystapienia: Wystapienie[] = [];
let sesje: { id: string; nazwa: string }[] = [];
let edytowany: Wystapienie | null = null;

podgladLatex($('[data-pole="abstrakt_tex"]', f.el));

export const moje = (): Wystapienie[] => wystapienia;

const nazwaSesji = (id: string) => sesje.find((s) => s.id === id)?.nazwa ?? '';

/** Czy autor może jeszcze zmienić wystąpienie (te same reguły co zapisz_wystapienie). */
function edytowalne(w: Wystapienie): boolean {
  const t = stan().terminy;
  if (w.status === 'szkic' || w.status === 'zgloszone') return !minal(t.abstrakty);
  if (w.status === 'do_poprawy') return !minal(t.koniec);
  return false;
}

export async function wczytaj(): Promise<void> {
  [wystapienia, sesje] = await Promise.all([wywolaj('moje_wystapienia'), wywolaj('sesje_lista')]);
  wyborSesji.replaceChildren(wyborSesji.options[0]!, ...sesje.map((s) => el('option', { value: s.id, text: s.nazwa })));
  rysuj();
}

function rysuj(): void {
  lista.replaceChildren(
    ...wystapienia.map((w) => {
      const przyciski = el('div', { class: 'referat__akcje' });
      if (edytowalne(w)) {
        const b = el('button', { type: 'button', class: 'przycisk-tekst', text: P.referaty.edytuj, 'aria-label': `${P.referaty.edytuj}: ${w.tytul || P.referaty.nowy}` });
        b.addEventListener('click', () => otworz(w));
        przyciski.append(b);
      }
      if (w.status !== 'wycofane' && w.status !== 'odrzucone') {
        const b = el('button', { type: 'button', class: 'przycisk-tekst', text: P.referaty.wycofaj, 'aria-label': `${P.referaty.wycofaj}: ${w.tytul || P.referaty.nowy}` });
        b.addEventListener('click', () => void wycofaj(w, b));
        przyciski.append(b);
      }
      return el(
        'li',
        { class: 'referat', 'data-status': w.status },
        el('p', { class: 'referat__tytul', text: w.tytul || P.referaty.nowy }),
        el(
          'p',
          { class: 'referat__meta' },
          el('span', { class: `znacznik znacznik--${w.status}`, text: P.referaty.statusy[w.status as StatusWystapienia] ?? w.status }),
          w.sesja_id ? ` ${nazwaSesji(w.sesja_id) || w.sesja_id}` : '',
        ),
        przyciski,
      );
    }),
  );
  brak.hidden = wystapienia.length > 0;
  ustawTryb();
}

export function ustawTryb(): void {
  const t = stan().terminy;
  const poTerminie = minal(t.abstrakty);
  dodaj.hidden = poTerminie || !f.el.hidden;
  if (poTerminie && !komunikat.textContent) info(komunikat, wstaw(P.referaty.poTerminie, { data: slownie(t.abstrakty) }));
  // „Zgłoś” tylko dla zarejestrowanych; szkic można zapisać wcześniej.
  if (stan().status === 'zgloszony') zglos.removeAttribute('aria-disabled');
  else zglos.setAttribute('aria-disabled', 'true');
}

function ja(): Osoba {
  const d = panel.dane;
  return { imie: String(d.imie ?? ''), nazwisko: String(d.nazwisko ?? ''), afiliacja: String(d.afiliacja ?? ''), kolejnosc: 1 };
}

function otworz(w: Wystapienie | null): void {
  edytowany = w;
  info(komunikat, '');
  f.wyczyscBledy();
  f.zablokuj(false);
  f.wpisz(
    w ?? {
      tytul: '',
      autorzy: [ja()],
      sesja_id: '',
      msc: [],
      abstrakt_tex: '',
      email_w_abstrakcie: false,
      oswiadczenie_wspolautorzy: false,
    },
  );
  tytulFormularza.textContent = w ? P.referaty.edycja : P.referaty.nowy;
  // Zgłoszony: jeden przycisk „Zapisz zmiany”; do poprawy: „Zgłoś poprawiony referat” i szkic poprawek.
  const status = w?.status;
  zglos.textContent = status === 'zgloszone' ? P.referaty.zapiszZmiany : status === 'do_poprawy' ? P.referaty.zglosPonownie : P.referaty.zglos;
  zapisz.hidden = status === 'zgloszone';
  zapisz.textContent = status === 'do_poprawy' ? P.referaty.zapiszPoprawki : P.referaty.zapiszSzkic;
  f.el.hidden = false;
  dodaj.hidden = true;
  tytulFormularza.focus();
}

function zamknij(): void {
  f.el.hidden = true;
  edytowany = null;
  ustawTryb();
  dodaj.focus();
}

async function zapiszWystapienie(zglaszam: boolean, przycisk: HTMLButtonElement): Promise<void> {
  info(komunikat, '');
  if (zglaszam && zglos.getAttribute('aria-disabled') === 'true') {
    info(komunikat, P.referaty.najpierwZgloszenie, 'blad', true);
    return;
  }
  const status = edytowany?.status;
  const pelna = zglaszam || status === 'zgloszone';
  if (!f.sprawdz({ pelna, kontekst: { sesje: sesje.map((s) => s.id) } })) return;
  zajety(przycisk, P.zapisuje);
  try {
    const we: Record<string, unknown> = { ...f.czytaj() };
    if (edytowany) {
      we.id = edytowany.id;
      we.zmieniono = edytowany.zmieniono;
    }
    if (zglaszam) we.status = 'zgloszone';
    else if (!edytowany || status === 'szkic') we.status = 'szkic';
    await wywolaj('zapisz_wystapienie', { wystapienie: we });
    const tekst = zglaszam ? (status === 'zgloszone' ? P.referaty.zapisanoZmiany : P.referaty.zgloszono) : P.referaty.zapisano;
    f.el.hidden = true;
    edytowany = null;
    await wczytaj();
    info(komunikat, tekst, 'ok', true);
    pokazKomunikat(tekst);
    await odswiezStan();
  } catch (e) {
    await obsluzBlad(e, {
      info: komunikat,
      formularz: f,
      poKonflikcie: async () => {
        await wczytaj();
        const swiezy = wystapienia.find((w) => w.id === edytowany?.id);
        if (swiezy) otworz(swiezy);
      },
      poTerminie: () => {
        f.el.hidden = true;
        void wczytaj();
      },
    });
  } finally {
    zajety(przycisk, null);
  }
}

async function wycofaj(w: Wystapienie, przycisk: HTMLButtonElement): Promise<void> {
  if (!window.confirm(wstaw(P.referaty.wycofajPytanie, { tytul: w.tytul || P.referaty.nowy }))) return;
  zajety(przycisk, P.zapisuje);
  try {
    await wywolaj('wycofaj_wystapienie', { id: w.id });
    await wczytaj();
    info(komunikat, P.referaty.wycofano, 'ok', true);
    await odswiezStan();
  } catch (e) {
    await obsluzBlad(e, { info: komunikat });
    if (przycisk.isConnected) zajety(przycisk, null);
  }
}

dodaj.addEventListener('click', () => otworz(null));
anuluj.addEventListener('click', zamknij);
zapisz.addEventListener('click', () => void zapiszWystapienie(false, zapisz));
f.el.addEventListener('submit', (e) => {
  e.preventDefault();
  void zapiszWystapienie(true, zglos);
});
