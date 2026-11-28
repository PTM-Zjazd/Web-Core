/**
 * Kalendarz: pokazuje jeden dzień siatki naraz (?dzien=RRRR-MM-DD), rysuje linię „Teraz”
 * w strefie Europe/Warsaw (do testów: ?teraz=2027-09-08T10:42 – czas lokalny Forum),
 * wyszarza minione bloki i oznacza trwające. Linia tylko w dniach Forum.
 */
const korzen = document.querySelector<HTMLElement>('[data-kalendarz]');
const WZOR_DNIA = /^\d{4}-\d{2}-\d{2}$/;
const WZOR_TERAZ = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/;

interface Chwila {
  dzien: string;
  minuta: number;
}

/** Bieżąca chwila w strefie Forum. */
function terazWWarszawie(): Chwila {
  const czesci = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Warsaw',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((c) => [c.type, c.value]),
  );
  return { dzien: `${czesci.year}-${czesci.month}-${czesci.day}`, minuta: Number(czesci.hour) * 60 + Number(czesci.minute) };
}

const naMinuty = (g: string | undefined) => {
  const [h = '0', m = '0'] = (g ?? '').split(':');
  return Number(h) * 60 + Number(m);
};
const naGodzine = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

if (korzen) {
  const kalendarz: HTMLElement = korzen;
  const parametry = new URLSearchParams(location.search);
  const sztuczne = WZOR_TERAZ.exec(parametry.get('teraz') ?? '');
  const teraz = (): Chwila =>
    sztuczne ? { dzien: sztuczne[1]!, minuta: Number(sztuczne[2]) * 60 + Number(sztuczne[3]) } : terazWWarszawie();

  const siatki = [...kalendarz.querySelectorAll<HTMLElement>('[data-dzien-siatki]')];
  const dniMapy = [...kalendarz.querySelectorAll<HTMLElement>('.mapa__dzien')];
  const dni = siatki.map((s) => s.dataset.dzienSiatki!);
  const etykietaTeraz = kalendarz.dataset.terazEtykieta ?? 'Teraz';
  const etykietaTrwa = kalendarz.dataset.trwa ?? 'trwa';

  let wybrany = '';

  function pokaz(dzien: string, przewin: boolean): void {
    wybrany = dzien;
    for (const s of siatki) s.hidden = s.dataset.dzienSiatki !== dzien;
    for (const d of dniMapy) {
      const link = d.querySelector('.mapa__dzien-link');
      if (d.dataset.dzien === dzien) link?.setAttribute('aria-current', 'true');
      else link?.removeAttribute('aria-current');
    }
    const adres = new URL(location.href);
    adres.searchParams.set('dzien', dzien);
    adres.hash = '';
    history.replaceState(null, '', adres);
    if (przewin) document.getElementById('siatka')?.scrollIntoView({ block: 'start' });
  }

  function odswiez(): void {
    const t = teraz();
    const dzienForum = dni.includes(t.dzien);

    // Dzień „dziś” na mapie i w nagłówkach siatek.
    for (const el of kalendarz.querySelectorAll<HTMLElement>('[data-dzien], [data-dzien-siatki]')) {
      const dzien = el.dataset.dzien ?? el.dataset.dzienSiatki;
      const dzis = dzien === t.dzien;
      el.classList.toggle('mapa__dzien--dzis', dzis && el.classList.contains('mapa__dzien'));
      const znacznik = el.querySelector<HTMLElement>('[data-znacznik-dzis]');
      if (znacznik) znacznik.hidden = !dzis;
    }

    // Linie „teraz”.
    for (const os of kalendarz.querySelectorAll<HTMLElement>('[data-os]')) {
      const dzien = os.closest<HTMLElement>('[data-dzien], [data-dzien-siatki]');
      const tenDzien = (dzien?.dataset.dzien ?? dzien?.dataset.dzienSiatki) === t.dzien;
      os.style.setProperty('--teraz-min', String(t.minuta));
      const linia = os.querySelector<HTMLElement>(':scope > [data-teraz]');
      const etykieta = os.querySelector<HTMLElement>('[data-teraz-etykieta]');
      if (linia) linia.hidden = !tenDzien;
      if (etykieta) {
        etykieta.hidden = !tenDzien;
        etykieta.textContent = `${etykietaTeraz} ${naGodzine(t.minuta)}`;
      }
    }

    // Minione i trwające.
    for (const blok of kalendarz.querySelectorAll<HTMLElement>('.mb[data-od], .sb[data-od]')) {
      const dzien = blok.closest<HTMLElement>('[data-dzien], [data-dzien-siatki]');
      const d = dzien?.dataset.dzien ?? dzien?.dataset.dzienSiatki ?? '';
      const od = naMinuty(blok.dataset.od);
      const doM = naMinuty(blok.dataset.do);
      const minione = d < t.dzien || (d === t.dzien && doM <= t.minuta);
      const trwa = d === t.dzien && od <= t.minuta && t.minuta < doM;
      blok.classList.toggle('minione', minione);
      blok.classList.toggle('trwa', trwa);
      let znacznik = blok.querySelector<HTMLElement>('.sb__trwa');
      if (trwa && !znacznik && blok.classList.contains('sb')) {
        znacznik = document.createElement('span');
        znacznik.className = 'sb__trwa';
        znacznik.textContent = etykietaTrwa;
        blok.querySelector('.sb__wiersz')?.prepend(znacznik);
      }
      if (!trwa) znacznik?.remove();
    }

    for (const przycisk of kalendarz.querySelectorAll<HTMLButtonElement>('[data-do-teraz]')) {
      przycisk.hidden = !dzienForum || przycisk.closest<HTMLElement>('[data-dzien-siatki]')?.dataset.dzienSiatki !== t.dzien;
    }
    kalendarz.dataset.dzienForum = String(dzienForum);
  }

  function doTeraz(): void {
    const t = teraz();
    if (!dni.includes(t.dzien)) return;
    if (wybrany !== t.dzien) pokaz(t.dzien, false);
    const siatka = siatki.find((s) => s.dataset.dzienSiatki === t.dzien);
    const ramka = siatka?.querySelector<HTMLElement>('[data-ramka]');
    const linia = siatka?.querySelector<HTMLElement>('.teraz--siatka');
    if (!siatka || !ramka || !linia) return;
    siatka.scrollIntoView({ block: 'start' });
    ramka.scrollTop = Math.max(0, linia.offsetTop - ramka.clientHeight / 3);
    ramka.focus({ preventScroll: true });
  }

  kalendarz.addEventListener('click', (e) => {
    const cel = e.target as Element;
    const link = cel.closest<HTMLAnchorElement>('a[data-pokaz-dzien]');
    if (link?.dataset.pokazDzien) {
      e.preventDefault();
      pokaz(link.dataset.pokazDzien, true);
      return;
    }
    if (cel.closest('[data-do-teraz]')) doTeraz();
  });

  // Dzień startowy: z adresu, potem dziś (w dniach Forum), potem pierwszy.
  const zAdresu = parametry.get('dzien') ?? '';
  const t0 = teraz();
  const start = WZOR_DNIA.test(zAdresu) && dni.includes(zAdresu) ? zAdresu : dni.includes(t0.dzien) ? t0.dzien : dni[0];
  for (const el of kalendarz.querySelectorAll<HTMLElement>('[data-tylko-js]')) el.hidden = false;
  odswiez();
  if (start) pokaz(start, false);
  if (!sztuczne) window.setInterval(odswiez, 30_000);
}
