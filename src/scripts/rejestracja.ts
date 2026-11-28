/**
 * Rejestracja: podgląd konta (e-mail → kod → „Zalogowano jako…”; nic nie jest wysyłane ani
 * zapisywane) oraz przeliczenie na dziś (strefa Forum, ?teraz= do podglądu): „za N dni”, widoczność
 * zgłaszania sesji, zdanie o otwarciu zgłoszeń, wyróżniona kolumna opłat i stopień zwrotu.
 * Teksty biorą się z atrybutów data-* (napisy z src/i18n/pl.ts), adres e-mail tylko przez textContent.
 */
import { forma } from '../lib/odmiana';
import { pokazKomunikat } from './naglowek';
import { dzisWarszawa } from './wspolne';

const czas = (d: string) => Date.parse(`${d}T12:00:00Z`);
const dzis = czas(dzisWarszawa());
const dniDo = (d: string) => Math.round((czas(d) - dzis) / 86_400_000);
const korzen = document.querySelector<HTMLElement>('[data-rejestracja]');

/* ------------------------------------------------ konto (tylko interfejs) */
const konto = document.querySelector<HTMLElement>('[data-konto]');
if (konto) {
  const email = konto.querySelector<HTMLFormElement>('[data-krok="email"]')!;
  const kod = konto.querySelector<HTMLFormElement>('[data-krok="kod"]')!;
  const gotowe = konto.querySelector<HTMLElement>('[data-gotowe]')!;
  konto.querySelector<HTMLElement>('[data-bez-js]')!.hidden = true;
  email.hidden = false;

  email.addEventListener('submit', (e) => {
    e.preventDefault();
    const pole = email.querySelector<HTMLInputElement>('input')!;
    const blad = email.querySelector<HTMLElement>('[data-blad]')!;
    if (!pole.checkValidity()) {
      blad.textContent = pole.validationMessage;
      pole.setAttribute('aria-invalid', 'true');
      pole.focus();
      return;
    }
    blad.textContent = '';
    pole.removeAttribute('aria-invalid');
    kod.querySelector<HTMLElement>('[data-adres]')!.textContent = pole.value.trim();
    email.hidden = true;
    kod.hidden = false;
    kod.querySelector<HTMLInputElement>('input')!.focus();
  });

  kod.addEventListener('submit', (e) => {
    e.preventDefault();
    const pole = kod.querySelector<HTMLInputElement>('input')!;
    const blad = kod.querySelector<HTMLElement>('[data-blad]')!;
    if (!/^\d{6}$/.test(pole.value.trim())) {
      blad.textContent = blad.dataset.trescBledu ?? '';
      pole.setAttribute('aria-invalid', 'true');
      pole.focus();
      return;
    }
    const adres = email.querySelector<HTMLInputElement>('input')!.value.trim();
    const kto = gotowe.querySelector<HTMLElement>('[data-kto]')!;
    kto.textContent = `${kto.textContent} ${adres}.`;
    const stan = gotowe.querySelector<HTMLElement>('[data-stan]')!;
    const otwarte = dniDo(konto.dataset.otwarcie ?? '') <= 0;
    stan.textContent = (otwarte ? stan.dataset.niewyslane : stan.dataset.od) ?? '';
    kod.hidden = true;
    gotowe.hidden = false;
    kto.focus();
    const zalogowano = konto.dataset.zalogowano;
    if (zalogowano) pokazKomunikat(zalogowano);
  });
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
