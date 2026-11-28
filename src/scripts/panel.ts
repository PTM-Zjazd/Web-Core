/**
 * Panel uczestnika (/panel/) – jeden skrypt strony. Bez tokenu przejście do /rejestracja/#konto.
 * Najpierw `stan` (kroki, „Teraz: …”, fmp-stan), potem sekcje równolegle: zgłoszenie, referaty,
 * propozycje, opłata, zgody, komunikaty i – dla organizatora – Moja sesja.
 *
 * Dane z API wyłącznie przez textContent i atrybuty (nigdy innerHTML). Token tylko w ciele żądań
 * (src/lib/api.ts). Każdy zapis wysyła `zmieniono`; przy `konflikt` sekcja wczytuje dane od nowa.
 */
import { bledyApi } from '../i18n/pl';
import { BladApi, type Oplata } from '../lib/api';
import { dataPelna } from '../lib/czas';
import { KLUCZ_NOWEGO_KONTA, token, wezJednorazowo } from '../lib/sesja';
import { pokazKomunikat } from './naglowek';
import { wczytajPlan } from './plan';
import { $, $$, el, wstaw, zajety } from './panel/dom';
import { doLogowania, info, korzen, obsluzBlad, P, poStanie, stan, ustawStan, wywolaj, zlote } from './panel/kontekst';
import * as organizator from './panel/organizator';
import * as propozycja from './panel/propozycja';
import * as referaty from './panel/referaty';
import * as zgloszenie from './panel/zgloszenie';

const tresc = $('[data-tresc]', korzen);
const ladowanie = $('[data-ladowanie]', korzen);
const bladPanelu = $('[data-blad-panelu]', korzen);

/* ------------------------------------------------ nagłówek i kroki */
function rysujKroki(): void {
  const s = stan();
  $('[data-email]', korzen).textContent = s.email;
  $('[data-oszczedny]', korzen).hidden = !s.oszczedny;

  const szkicReferatu = referaty.moje().some((w) => w.status === 'szkic' || w.status === 'do_poprawy');
  const kroki: Record<string, { poziom: 'brak' | 'w-toku' | 'gotowe'; opis: string }> = {
    zgloszenie: {
      poziom: s.kroki.zgloszenie === 'wyslane' ? 'gotowe' : s.kroki.zgloszenie === 'szkic' ? 'w-toku' : 'brak',
      opis: P.kroki.zgloszenieStan[s.kroki.zgloszenie],
    },
    referaty: {
      poziom: s.kroki.referaty > 0 ? 'gotowe' : szkicReferatu ? 'w-toku' : 'brak',
      opis: s.kroki.referaty > 0 ? wstaw(P.kroki.referatStan.zgloszone, { n: s.kroki.referaty }) : szkicReferatu ? P.kroki.referatStan.szkic : P.kroki.referatStan.brak,
    },
    oplata: {
      poziom: s.kroki.oplata === 'oplacono' ? 'gotowe' : s.kroki.oplata === 'oczekuje' ? 'w-toku' : 'brak',
      opis: P.kroki.oplataStan[s.kroki.oplata],
    },
  };
  const etykiety = { brak: P.kroki.brak, 'w-toku': P.kroki.wToku, gotowe: P.kroki.gotowe };
  for (const li of $$('[data-krok]', korzen)) {
    const k = kroki[li.dataset.krok ?? ''];
    if (!k) continue;
    li.dataset.poziom = k.poziom;
    $('[data-stan-kroku]', li).replaceChildren(
      el('b', { class: 'panel-krok__poziom', text: etykiety[k.poziom] }),
      el('span', { class: 'panel-krok__opis', text: k.opis }),
    );
  }

  const teraz = $('[data-teraz-tekst]', korzen);
  const krok = s.nastepny_krok;
  const kotwica = krok.link && /^#[a-z-]{1,40}$/.test(krok.link) ? krok.link : null;
  teraz.replaceChildren(kotwica ? el('a', { href: kotwica, text: krok.tekst }) : document.createTextNode(krok.tekst));
}

/* ------------------------------------------------ opłata */
const sekcjaOplaty = $('#oplata');

async function wczytajOplate(): Promise<void> {
  const przed = $('[data-oplata-przed]', sekcjaOplaty);
  const blankiet = $('[data-oplata]', sekcjaOplaty);
  if (stan().status !== 'zgloszony') {
    przed.hidden = false;
    blankiet.hidden = true;
    return;
  }
  let o: Oplata;
  try {
    o = await wywolaj('oplata');
  } catch (e) {
    // brak_uprawnien przed wysłaniem zgłoszenia – zostaje zdanie zamiast blankietu.
    if (e instanceof BladApi && e.kod === 'brak_uprawnien') return;
    throw e;
  }
  const pole = (k: string) => $(`[data-o="${k}"]`, sekcjaOplaty);
  pole('odbiorca').textContent = o.odbiorca;
  pole('rachunek').textContent = o.rachunek;
  pole('tytul').textContent = o.tytul;
  pole('kwota').textContent = o.kwota === null ? `${P.oplata.kwotaXX}` : zlote(o.kwota);
  pole('kategoria').textContent = [o.kategoria ? `${P.oplata.kategoria}: ${o.kategoria}` : '', o.kwota === null ? P.oplata.kwotaBrak : ''].filter(Boolean).join(' · ');
  pole('termin').textContent = o.termin ? o.termin.split('-').reverse().join('.') : '–';
  pole('status').textContent = o.status === 'oplacono' ? wstaw(P.oplata.oplacono, { data: o.oplacono_dnia ? dataPelna(o.oplacono_dnia) : '' }).trim() : P.oplata.oczekuje;
  sekcjaOplaty.dataset.status = o.status;
  przed.hidden = true;
  blankiet.hidden = false;
}

/** „Kopiuj”: numer rachunku bez spacji, tytuł przelewu bez zmian. */
for (const b of $$<HTMLButtonElement>('[data-kopiuj]', sekcjaOplaty)) {
  b.addEventListener('click', async () => {
    const zrodlo = $(`[data-o="${b.dataset.kopiuj}"]`, sekcjaOplaty);
    const tekst = b.dataset.kopiuj === 'rachunek' ? (zrodlo.textContent ?? '').replace(/\s/g, '') : (zrodlo.textContent ?? '');
    try {
      await navigator.clipboard.writeText(tekst);
      pokazKomunikat(wstaw(P.oplata.skopiowano, { co: b.dataset.co ?? '' }));
    } catch {
      // Bez schowka (np. stara przeglądarka): zaznaczamy tekst do ręcznego skopiowania.
      const zakres = document.createRange();
      zakres.selectNodeContents(zrodlo);
      getSelection()?.removeAllRanges();
      getSelection()?.addRange(zakres);
      pokazKomunikat(P.oplata.nieSkopiowano);
    }
  });
}

/* ------------------------------------------------ Mój plan (localStorage z etapu 1) */
function rysujPlan(): void {
  const n = wczytajPlan().length;
  $('[data-plan-ile]').textContent = n ? wstaw(P.plan.ile, { n }) : P.plan.pusty;
}

/* ------------------------------------------------ zgody */
const sekcjaZgod = $('#zgody');
const statusZgod = $('[data-zgody-status]', sekcjaZgod);

async function wczytajZgody(): Promise<void> {
  const z = await wywolaj('zgody', {});
  for (const p of $$<HTMLInputElement>('[data-zgoda]', sekcjaZgod)) p.checked = z[p.dataset.zgoda as 'lista' | 'komunikaty'] === true;
}

for (const p of $$<HTMLInputElement>('[data-zgoda]', sekcjaZgod)) {
  p.addEventListener('change', async () => {
    const klucz = p.dataset.zgoda as 'lista' | 'komunikaty';
    const chce = p.checked;
    const nazwa = klucz === 'lista' ? P.zgody.lista : P.zgody.komunikaty;
    p.disabled = true;
    try {
      const z = await wywolaj('zgody', { [klucz]: chce });
      p.checked = z[klucz] === true;
      const tekst = wstaw(p.checked ? P.zgody.wlaczono : P.zgody.wylaczono, { co: nazwa });
      info(statusZgod, tekst);
      pokazKomunikat(tekst);
    } catch (e) {
      p.checked = !chce;
      await obsluzBlad(e, { info: statusZgod });
    } finally {
      p.disabled = false;
    }
  });
}

/* ------------------------------------------------ komunikaty */
async function wczytajKomunikaty(): Promise<void> {
  const lista = await wywolaj('komunikaty');
  const posortowane = [...lista].sort((a, b) => (b.data ?? '').localeCompare(a.data ?? ''));
  $('[data-komunikaty]').replaceChildren(
    ...posortowane.map((k) =>
      el(
        'li',
        { class: 'komunikat-komitetu' },
        el('h3', { text: k.tytul }),
        k.data ? el('p', { class: 'komunikat-komitetu__data', text: dataPelna(k.data) }) : null,
        el('p', { class: 'komunikat-komitetu__tresc', text: k.tresc }),
      ),
    ),
  );
  $('[data-brak-komunikatow]').hidden = lista.length > 0;
}

/* ------------------------------------------------ wylogowanie */
async function wyloguj(akcja: 'wyloguj' | 'wyloguj_wszedzie', przycisk: HTMLButtonElement): Promise<void> {
  zajety(przycisk, akcja === 'wyloguj' ? P.wylogowuje : P.wylogowujeWszedzie);
  try {
    await wywolaj(akcja);
  } catch {
    /* lokalnie i tak kończymy sesję */
  }
  doLogowania('wylogowano');
}
$<HTMLButtonElement>('[data-wyloguj]').addEventListener('click', (e) => void wyloguj('wyloguj', e.currentTarget as HTMLButtonElement));
$<HTMLButtonElement>('[data-wyloguj-wszedzie]').addEventListener('click', (e) => void wyloguj('wyloguj_wszedzie', e.currentTarget as HTMLButtonElement));

/* ------------------------------------------------ start */
function pokazBlad(e: unknown): void {
  ladowanie.hidden = true;
  if (e instanceof BladApi && (e.kod === 'brak_sesji' || e.kod === 'sesja_wygasla' || e.kod === 'panel_wylaczony')) return;
  $('[data-blad-tekst]', bladPanelu).textContent = e instanceof BladApi ? e.message : bledyApi.przegladarka;
  bladPanelu.hidden = false;
  const ponow = $<HTMLButtonElement>('[data-ponow]', bladPanelu);
  ponow.onclick = () => (e instanceof BladApi && e.kod === 'stara_wersja' ? location.reload() : void start());
}

/** Błąd jednej sekcji nie zatrzymuje reszty panelu. */
async function sekcja(nazwa: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (e) {
    const cel = document.getElementById(nazwa);
    const miejsce = cel?.querySelector<HTMLElement>('[role="status"]') ?? null;
    if (miejsce) await obsluzBlad(e, { info: miejsce });
  }
}

async function start(): Promise<void> {
  $('[data-bez-js]', korzen).hidden = true;
  bladPanelu.hidden = true;
  if (!token()) return doLogowania('brak_sesji');
  ladowanie.hidden = false;
  try {
    ustawStan(await wywolaj('stan'));
  } catch (e) {
    return pokazBlad(e);
  }
  if (wezJednorazowo(KLUCZ_NOWEGO_KONTA)) $('[data-nowe-konto]', korzen).hidden = false;
  rysujKroki();
  rysujPlan();
  await Promise.all([
    sekcja('zgloszenie', async () => {
      await zgloszenie.wczytaj();
      propozycja.przygotuj();
    }),
    sekcja('referaty', referaty.wczytaj),
    sekcja('propozycja', propozycja.wczytaj),
    sekcja('oplata', wczytajOplate),
    sekcja('zgody', wczytajZgody),
    sekcja('komunikaty', wczytajKomunikaty),
    stan().role.includes('organizator') ? sekcja('moja-sesja', organizator.wczytaj) : Promise.resolve(),
  ]);
  if (!$('[data-wylaczony]', korzen).hidden) return;
  ladowanie.hidden = true;
  tresc.hidden = false;
  rysujKroki();
  // Z linku „Twój następny krok” (#zgloszenie, #referaty, #oplata) – od razu do sekcji.
  const cel = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
  if (cel && tresc.contains(cel)) {
    cel.scrollIntoView();
    if (cel.tabIndex === -1) cel.focus({ preventScroll: true });
  }
}

poStanie(() => {
  if (!tresc.hidden) rysujKroki();
  zgloszenie.ustawTryb();
  referaty.ustawTryb();
});
zgloszenie.poWyslaniuZgloszenia(async () => {
  await sekcja('oplata', wczytajOplate);
});
window.addEventListener('storage', (e) => {
  // Wylogowanie w innej karcie.
  if ((e.key === null || e.key === 'fmp-sesja') && !token()) doLogowania('wylogowano');
});

void start();
