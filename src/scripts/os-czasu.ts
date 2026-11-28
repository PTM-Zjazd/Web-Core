/**
 * Oś czasu „Ważne daty”: karta pod osią przesuwana palcem, strzałkami albo kliknięciem kulki;
 * kulka i krótka data podążają za przesunięciem. Przelicza też „za N dni” i postęp na dziś
 * (HTML z builda jest aktualny z dokładnością do nocnej przebudowy).
 */
import { forma } from '../lib/odmiana';
import { dzisWarszawa, ruchOgraniczony } from './wspolne';

const dzien = 86_400_000;
const czas = (d: string) => Date.parse(`${d}T12:00:00Z`);

for (const os of document.querySelectorAll<HTMLElement>('[data-os]')) {
  const karty = os.querySelector<HTMLElement>('[data-karty]');
  if (!karty) continue;
  const pas: HTMLElement = karty;
  const kulki = [...os.querySelectorAll<HTMLAnchorElement>('[data-kulka]')];
  const daty = [...os.querySelectorAll<HTMLElement>('.os__data')];
  const kartyLista = [...os.querySelectorAll<HTMLElement>('[data-karta]')];
  const n = kulki.length;
  let biezaca = -1;

  // „Za N dni”, minione kulki, najbliższy termin i postęp – na dziś w strefie Forum.
  const dzis = czas(dzisWarszawa());
  const formy = (os.dataset.formy ?? '').split('|');
  const najblizszy = kartyLista.findIndex((k) => czas(k.dataset.do ?? '') >= dzis);
  kartyLista.forEach((k, i) => {
    const za = Math.round((czas(k.dataset.data ?? '') - dzis) / dzien);
    const minal = czas(k.dataset.do ?? '') < dzis;
    const pole = k.querySelector<HTMLElement>('[data-ile]');
    if (pole) {
      const tekst = minal ? os.dataset.minelo : za <= 0 ? os.dataset.dzis : `${os.dataset.za} ${za} ${forma(za, formy)}`;
      pole.textContent = i === najblizszy ? `${tekst} · ${os.dataset.najblizszy}` : (tekst ?? '');
      pole.classList.toggle('minelo', minal);
    }
    kulki[i]?.classList.toggle('os__kulka--minela', minal);
    kulki[i]?.classList.toggle('os__kulka--najblizsza', i === najblizszy);
  });
  const pierwsza = czas(kartyLista[0]?.dataset.data ?? '');
  const ostatnia = czas(kartyLista.at(-1)?.dataset.data ?? '');
  const postep = Math.max(0, Math.min(1, (dzis - pierwsza) / Math.max(1, ostatnia - pierwsza)));
  os.querySelector<HTMLElement>('[data-postep]')?.style.setProperty('--postep', postep.toFixed(4));

  const zaznacz = (i: number) => {
    if (i === biezaca) return;
    biezaca = i;
    kulki.forEach((k, j) => (j === i ? k.setAttribute('aria-current', 'true') : k.removeAttribute('aria-current')));
    daty.forEach((d, j) => d.classList.toggle('os__data--wybrana', j === i));
  };
  const idz = (i: number, plynnie: boolean) => {
    const cel = Math.max(0, Math.min(n - 1, i));
    zaznacz(cel);
    pas.scrollTo({ left: cel * pas.clientWidth, behavior: plynnie && !ruchOgraniczony() ? 'smooth' : 'auto' });
  };

  let klatka = 0;
  pas.addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(klatka);
      klatka = requestAnimationFrame(() => {
        if (pas.clientWidth) zaznacz(Math.round(pas.scrollLeft / pas.clientWidth));
      });
    },
    { passive: true },
  );
  pas.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    idz(biezaca + (e.key === 'ArrowRight' ? 1 : -1), true);
  });
  os.addEventListener('click', (e) => {
    const kulka = (e.target as Element).closest<HTMLElement>('[data-kulka]');
    if (!kulka) return;
    e.preventDefault();
    idz(Number(kulka.dataset.kulka), true);
  });

  const start = najblizszy < 0 ? n - 1 : najblizszy;
  const wyrownaj = () => {
    if (pas.clientWidth) pas.scrollLeft = (biezaca < 0 ? start : biezaca) * pas.clientWidth;
  };
  zaznacz(start);
  requestAnimationFrame(wyrownaj);
  addEventListener('resize', wyrownaj);
}
