/**
 * Rejestracja: logowanie kodem w panelu „Konto uczestnika” (kod_wyslij → kod_sprawdz → /panel/;
 * to samo logowanie zakłada konto) oraz przeliczenie na dziś (strefa Forum, ?teraz= do podglądu):
 * „za N dni”, widoczność zgłaszania sesji, zdanie o otwarciu zgłoszeń, wyróżniona kolumna opłat
 * i stopień zwrotu. Teksty z API i adres e-mail wyłącznie przez textContent.
 */
import { forma } from '../lib/odmiana';
import { normalizujEmail, poprawnyEmail } from '../lib/email';
import { etykietaUrzadzenia, KLUCZ_NOWEGO_KONTA, KLUCZ_POWODU, stanZapisany, token, ustawJednorazowo, wezJednorazowo, zapiszToken } from '../lib/sesja';
import { bledyApi, logowanieNapisy as L } from '../i18n/pl';
import { dzisWarszawa } from './wspolne';

const czas = (d: string) => Date.parse(`${d}T12:00:00Z`);
const dzis = czas(dzisWarszawa());
const dniDo = (d: string) => Math.round((czas(d) - dzis) / 86_400_000);
const korzen = document.querySelector<HTMLElement>('[data-rejestracja]');

/* ------------------------------------------------ konto: logowanie kodem */
const MIN_CZAS_MS = 3000;
const PONOWNIE_PO_S = 60;

const konto = document.querySelector<HTMLElement>('[data-konto]');
if (konto) {
  const wczytano = performance.now();
  const fEmail = konto.querySelector<HTMLFormElement>('[data-krok="email"]')!;
  const fKod = konto.querySelector<HTMLFormElement>('[data-krok="kod"]')!;
  const gotowe = konto.querySelector<HTMLElement>('[data-gotowe]')!;
  const status = konto.querySelector<HTMLElement>('[data-status]')!;
  const poleEmail = fEmail.querySelector<HTMLInputElement>('#email')!;
  const pulapka = fEmail.querySelector<HTMLInputElement>('#strona-www')!;
  const bladEmail = fEmail.querySelector<HTMLElement>('[data-blad]')!;
  const wyslij = fEmail.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const poleKod = fKod.querySelector<HTMLInputElement>('#kod')!;
  const bladKod = fKod.querySelector<HTMLElement>('[data-blad]')!;
  const zaloguj = fKod.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const ponownie = fKod.querySelector<HTMLButtonElement>('[data-ponownie]')!;
  // Do panelu z tymi samymi parametrami podglądu (?teraz=, ?tryb=); token nigdy w adresie.
  // Liczone przy przejściu: atrapa API usuwa z adresu swoje jednorazowe przełączniki (?atrapa=).
  const adresPanelu = () => (konto.dataset.panel ?? '') + location.search;
  let adres = '';
  let zegar = 0;

  konto.querySelector<HTMLElement>('[data-bez-js]')!.hidden = true;

  const blad = (pole: HTMLInputElement, el: HTMLElement, tekst: string) => {
    el.textContent = tekst;
    if (tekst) pole.setAttribute('aria-invalid', 'true');
    else pole.removeAttribute('aria-invalid');
  };

  /** Przycisk w trakcie żądania: wyłączony, z napisem „Wysyłam…”; null – z powrotem. */
  const zajety = (przycisk: HTMLButtonElement, tekst: string | null) => {
    przycisk.dataset.etykieta ??= przycisk.textContent ?? '';
    przycisk.disabled = tekst !== null;
    przycisk.textContent = tekst ?? przycisk.dataset.etykieta;
  };

  const odblokujPonownie = () => {
    window.clearInterval(zegar);
    ponownie.disabled = false;
    ponownie.textContent = L.wyslijPonownie;
  };

  /** „Wyślij kod ponownie” aktywny po 60 s. */
  const odliczaj = () => {
    window.clearInterval(zegar);
    const koniec = Date.now() + PONOWNIE_PO_S * 1000;
    const krok = () => {
      const s = Math.ceil((koniec - Date.now()) / 1000);
      if (s <= 0) return odblokujPonownie();
      ponownie.disabled = true;
      ponownie.textContent = L.ponownieZa.replace('{s}', String(s));
    };
    krok();
    zegar = window.setInterval(krok, 1000);
  };

  /**
   * Błąd API do pokazania przy polu: przy zle_dane tekst pola z serwera, inaczej komunikat kodu z pl.ts.
   * Inne wyjątki (np. nieudany import skryptu po aktualizacji serwisu) – ogólny tekst, bez szczegółów.
   */
  const tekstBledu = (e: unknown, pole: string): string => {
    const b = e as { kod?: unknown; pola?: Record<string, string>; message?: string };
    if (typeof b?.kod !== 'string') return bledyApi.przegladarka;
    if (b.kod === 'zle_dane' && b.pola?.[pole]) return b.pola[pole]!;
    return b.message || bledyApi.blad_serwera;
  };

  async function wyslijKod(): Promise<void> {
    const { api } = await import('../lib/api');
    // Minimalny czas od wczytania formularza (boty wysyłają od razu); człowiek zwykle go nie zauważy.
    // setTimeout obcina ułamek milisekundy, a backend odrzuca po cichu czas_ms < 3000 – stąd zapas.
    const brakuje = MIN_CZAS_MS - (performance.now() - wczytano);
    if (brakuje > 0) await new Promise((r) => setTimeout(r, Math.ceil(brakuje) + 50));
    await api('kod_wyslij', { email: adres, pulapka: pulapka.value, czas_ms: Math.ceil(performance.now() - wczytano) });
  }

  const pokazKod = () => {
    fKod.querySelector<HTMLElement>('[data-adres]')!.textContent = adres;
    fEmail.hidden = true;
    gotowe.hidden = true;
    fKod.hidden = false;
    poleKod.value = '';
    blad(poleKod, bladKod, '');
    odliczaj();
    poleKod.focus();
  };

  fEmail.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.textContent = '';
    const wpisany = normalizujEmail(poleEmail.value);
    if (!poprawnyEmail(wpisany)) {
      blad(poleEmail, bladEmail, wpisany ? L.emailZly : L.emailWymagany);
      poleEmail.focus();
      return;
    }
    blad(poleEmail, bladEmail, '');
    adres = wpisany;
    zajety(wyslij, L.wysylam);
    try {
      await wyslijKod();
      pokazKod();
    } catch (err) {
      blad(poleEmail, bladEmail, tekstBledu(err, 'email'));
      poleEmail.focus();
    } finally {
      zajety(wyslij, null);
    }
  });

  ponownie.addEventListener('click', async () => {
    status.textContent = '';
    zajety(ponownie, L.wysylam);
    try {
      await wyslijKod();
      pokazKod();
      status.textContent = L.kodWyslany;
    } catch (err) {
      odblokujPonownie();
      blad(poleKod, bladKod, tekstBledu(err, 'email'));
    } finally {
      delete ponownie.dataset.etykieta;
    }
  });

  fKod.querySelector<HTMLButtonElement>('[data-inny-adres]')!.addEventListener('click', () => {
    status.textContent = '';
    window.clearInterval(zegar);
    fKod.hidden = true;
    fEmail.hidden = false;
    poleEmail.focus();
  });

  // Kod wklejony ze spacją albo myślnikiem („123 456”) – zostają same cyfry.
  poleKod.addEventListener('input', () => {
    const cyfry = poleKod.value.replace(/\D/g, '').slice(0, 6);
    if (cyfry !== poleKod.value) poleKod.value = cyfry;
  });

  fKod.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.textContent = '';
    const kod = poleKod.value.replace(/\D/g, '');
    if (!/^\d{6}$/.test(kod)) {
      blad(poleKod, bladKod, L.kodFormat);
      poleKod.focus();
      return;
    }
    zajety(zaloguj, L.sprawdzam);
    let przechodzi = false;
    try {
      const { api } = await import('../lib/api');
      const w = await api('kod_sprawdz', { email: adres, kod, urzadzenie: etykietaUrzadzenia() });
      if (!zapiszToken(w.sesja)) {
        blad(poleKod, bladKod, L.pamiecZablokowana);
        return;
      }
      if (w.nowe_konto) ustawJednorazowo(KLUCZ_NOWEGO_KONTA, '1');
      przechodzi = true;
      location.assign(adresPanelu());
    } catch (err) {
      const b = err as { kod?: string; dane?: Record<string, unknown> };
      if (b.kod === 'zle_dane' && b.dane?.kod_niewazny) {
        blad(poleKod, bladKod, L.kodWygasl);
        odblokujPonownie();
      } else if (b.kod === 'zle_dane' && typeof b.dane?.pozostalo_prob === 'number') {
        blad(poleKod, bladKod, L.kodZly.replace('{n}', String(b.dane.pozostalo_prob)));
      } else {
        blad(poleKod, bladKod, tekstBledu(err, 'kod'));
      }
      poleKod.focus();
      poleKod.select();
    } finally {
      if (!przechodzi) zajety(zaloguj, null);
    }
  });

  // Start: zalogowany widzi „Zalogowano jako…” (adres wpisuje konto.ts) i link do panelu; gość – formularz.
  if (token()) {
    const krok = stanZapisany()?.nastepny_krok;
    const teraz = gotowe.querySelector<HTMLElement>('[data-krok-teraz]')!;
    if (krok) {
      teraz.querySelector('span')!.textContent = krok.tekst;
      teraz.hidden = false;
    }
    gotowe.hidden = false;
  } else {
    fEmail.hidden = false;
    const powod = wezJednorazowo(KLUCZ_POWODU);
    if (powod === 'sesja_wygasla') status.textContent = bledyApi.sesja_wygasla;
    else if (powod === 'brak_sesji') status.textContent = bledyApi.brak_sesji;
    else if (powod === 'wylogowano') status.textContent = L.wylogowano;
    // Z linku „Zaloguj się” (#konto) i z panelu – od razu do pola e-mail.
    if (location.hash === '#konto' || powod) poleEmail.focus({ preventScroll: location.hash === '#konto' });
  }
}

/* ------------------------------------------------ stan na dziś */
if (korzen) {
  const formy = (korzen.dataset.formy ?? '').split('|');
  const ile = (od: string, doDnia = od) => {
    const za = dniDo(od);
    if (czas(doDnia) < dzis) return korzen.dataset.minelo ?? '';
    return za <= 0 ? (korzen.dataset.dzis ?? '') : `${korzen.dataset.za} ${za} ${forma(za, formy)}`;
  };

  // Zgłoszenie sesji: do terminu „sesje”, z dopiskiem „za N dni”.
  const sesje = korzen.querySelector<HTMLElement>('#zgloszenie-sesji');
  if (sesje?.dataset.do) {
    const minal = czas(sesje.dataset.do) < dzis;
    sesje.hidden = minal;
    const dopisek = sesje.querySelector<HTMLElement>('[data-ile-dopisek]');
    if (dopisek) dopisek.textContent = minal ? '' : ` · ${ile(sesje.dataset.do)}`;
  }

  // „Zgłoszenia udziału od …” albo „przyjmujemy w panelu”.
  const otwarcie = korzen.querySelector<HTMLElement>('p[data-otwarcie]');
  if (otwarcie?.dataset.otwarcie && otwarcie.dataset.po && dniDo(otwarcie.dataset.otwarcie) <= 0) {
    otwarcie.textContent = otwarcie.dataset.po;
  }

  // Terminy.
  for (const wiersz of korzen.querySelectorAll<HTMLElement>('[data-terminy] [data-data]')) {
    const od = wiersz.dataset.data ?? '';
    const doDnia = wiersz.dataset.do ?? od;
    wiersz.classList.toggle('minal', czas(doDnia) < dzis);
    const pole = wiersz.querySelector<HTMLElement>('[data-ile]');
    if (pole) pole.textContent = ile(od, doDnia);
  }

  // Opłaty: kolumna obowiązująca dziś (przed otwarciem rejestracji – „najbliższa”).
  const tabela = korzen.querySelector<HTMLElement>('[data-oplaty]');
  if (tabela?.dataset.granice) {
    const [nizsza = '', platnosc = ''] = tabela.dataset.granice.split('|');
    const kolumna = czas(nizsza) >= dzis ? 0 : czas(platnosc) >= dzis ? 1 : -1;
    const przed = dniDo(tabela.dataset.otwarcie ?? '') > 0;
    for (const komorka of tabela.querySelectorAll<HTMLElement>('[data-kolumna]')) {
      komorka.classList.toggle('on', Number(komorka.dataset.kolumna) === kolumna);
    }
    tabela.querySelectorAll<HTMLElement>('[data-etykieta-kolumny]').forEach((em, i) => {
      em.hidden = i !== kolumna;
      em.textContent = (przed ? tabela.dataset.najblizsza : tabela.dataset.teraz) ?? '';
    });
  }

  // Zwrot: pierwszy stopień, którego termin jeszcze nie minął (ostatni – „później”).
  const zwrot = korzen.querySelector<HTMLElement>('[data-zwrot]');
  if (zwrot) {
    const stopnie = [...zwrot.querySelectorAll<HTMLElement>('[data-stopien]')];
    const obecny = stopnie.findIndex((s) => !s.dataset.do || czas(s.dataset.do) >= dzis);
    stopnie.forEach((s, i) => s.classList.toggle('on', i === obecny));
  }
}
