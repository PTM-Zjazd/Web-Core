/**
 * Kalendarz sesji (src/widoki/Sesja.astro): blok, z którego przyszedł gość (?blok=0-1130), w kolorze
 * akcentu; trwający blok z „· trwa” i czerwoną linią; minione bloki i referaty wyszarzone; wybrany
 * referat (adres #r-…, inaczej trwający albo pierwszy w bloku) – szczegóły pod kalendarzem.
 * Czas: strefa Forum, ?teraz= do podglądu. Na telefonie kalendarz przewija się do wybranego bloku.
 */
import { teraz } from '../wspolne';

const sek = document.querySelector<HTMLElement>('[data-sesja]');
const DZIEN_MS = 86_400_000;

if (sek) {
  const poczatek = sek.dataset.poczatek ?? '';
  const minut = Number(sek.dataset.minut) || 20;
  const kolumny = [...sek.querySelectorAll<HTMLElement>('.ks-kol')];
  const kafle = [...sek.querySelectorAll<HTMLAnchorElement>('.ks-ref')];
  const szczegoly = [...document.querySelectorAll<HTMLElement>('.ks-ref-det')];
  const wrap = sek.querySelector<HTMLElement>('.ks-wrap');
  const zAdresu = new URLSearchParams(location.search).get('blok');

  const chwila = teraz();
  const roznica = Math.round((Date.parse(`${chwila.dzien}T12:00:00Z`) - Date.parse(`${poczatek}T12:00:00Z`)) / DZIEN_MS);
  const m = chwila.minuty;
  /** Pozycja chwili względem (dzień, minuta): <0 – przed, >0 – po. */
  const wzgledem = (dzien: number, min: number) => (roznica - dzien) * 1440 + (m - min);

  let trwajacy: HTMLElement | null = null;
  kolumny.forEach((k) => {
    const d = Number(k.dataset.dzien);
    const od = Number(k.dataset.od);
    const koniec = Number(k.dataset.do);
    const minal = wzgledem(d, koniec) >= 0;
    const trwa = wzgledem(d, od) >= 0 && !minal;
    k.classList.toggle('bylo', minal);
    k.classList.toggle('trwa', trwa);
    if (trwa) {
      trwajacy = k;
      const linia = document.createElement('div');
      linia.className = 'ks-teraz';
      linia.setAttribute('aria-hidden', 'true');
      linia.style.top = `calc(6px + ${(m - od) / minut} * 66px)`;
      k.querySelector('.ks-cialo')?.append(linia);
    }
  });

  let terazRef: string | null = null;
  kafle.forEach((a) => {
    const kol = a.closest<HTMLElement>('.ks-kol');
    const d = Number(kol?.dataset.dzien);
    const minal = wzgledem(d, Number(a.dataset.do)) >= 0;
    const teraz = wzgledem(d, Number(a.dataset.od)) >= 0 && !minal;
    a.classList.toggle('bylo', minal);
    a.classList.toggle('teraz', teraz);
    if (teraz) terazRef = a.dataset.ref ?? null;
  });
  szczegoly.forEach((s) => {
    const e = s.querySelector<HTMLElement>('[data-teraz-etykieta]');
    if (e) e.hidden = s.dataset.ref !== terazRef;
  });

  const zrodlo = kolumny.find((k) => k.dataset.klucz === zAdresu) ?? trwajacy ?? kolumny.find((k) => !k.classList.contains('bylo')) ?? kolumny[0];
  zrodlo?.classList.add('zrodlo');

  function wybierz(id: string | null, przewin = false): void {
    if (!id) return;
    kafle.forEach((a) => a.setAttribute('aria-current', String(a.dataset.ref === id)));
    szczegoly.forEach((s) => s.classList.toggle('wybrany', s.dataset.ref === id));
    if (przewin) document.getElementById(`r-${id}`)?.scrollIntoView({ block: 'nearest' });
  }

  const zHasha = location.hash.startsWith('#r-') ? location.hash.slice(3) : null;
  const domyslny =
    (zHasha && kafle.some((a) => a.dataset.ref === zHasha) ? zHasha : null) ??
    (terazRef && trwajacy === zrodlo ? terazRef : null) ??
    zrodlo?.querySelector<HTMLElement>('.ks-ref')?.dataset.ref ??
    null;
  wybierz(domyslny);

  if (wrap && zrodlo && wrap.scrollWidth > wrap.clientWidth) {
    wrap.scrollLeft += zrodlo.getBoundingClientRect().left - wrap.getBoundingClientRect().left;
  }

  sek.addEventListener('click', (e) => {
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a.ks-ref') : null;
    if (!a) return;
    e.preventDefault();
    wybierz(a.dataset.ref ?? null);
    history.replaceState(null, '', `${location.pathname}${location.search}#r-${a.dataset.ref}`);
  });
}
