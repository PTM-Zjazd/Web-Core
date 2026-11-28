/**
 * Strona „Mój plan”: pokazuje wystąpienia z planu, zaznacza kolizje, obsługuje link z planem
 * (?plan=w001,p1 – zastąp / dołącz / zostaw), kopiowanie linku i eksport .ics całego planu.
 */
import { forma } from '../lib/odmiana';
import { plikIcs, stempelUtc, type ZdarzenieIcs } from '../lib/ics';
import { oczysc, pamiecDostepna, poZmianie, wczytajPlan, zapiszPlan } from './plan';

const strona = document.querySelector<HTMLElement>('[data-plan-strona]');

if (strona) {
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => strona.querySelector<T>(sel)!;
  const wpisy = [...strona.querySelectorAll<HTMLElement>('[data-plan-wpis]')];
  const znane = new Set(wpisy.map((w) => w.dataset.wpis!));
  const dni = [...strona.querySelectorAll<HTMLElement>('[data-dzien-planu]')];
  const formy = (strona.dataset.formy ?? '').split('|');

  function pokaz(): void {
    const plan = wczytajPlan();
    const wPlanie = new Set(plan);
    const widoczne: HTMLElement[] = [];
    for (const w of wpisy) {
      const jest = wPlanie.has(w.dataset.wpis!);
      w.hidden = !jest;
      if (jest) widoczne.push(w);
      w.classList.remove('wpis-listy--kolizja');
      w.querySelector('[data-kolizja]')?.remove();
    }
    // Kolizje: nakładające się w czasie wystąpienia z planu (odwołanych nie liczymy).
    const aktywne = widoczne.filter((w) => !w.classList.contains('wpis-listy--odwolane'));
    for (const a of aktywne) {
      const koliduje = aktywne.some(
        (b) => a !== b && a.dataset.dzien === b.dataset.dzien && a.dataset.od! < b.dataset.do! && b.dataset.od! < a.dataset.do!,
      );
      if (!koliduje) continue;
      a.classList.add('wpis-listy--kolizja');
      const uwaga = document.createElement('p');
      uwaga.className = 'wpis-listy__kolizja';
      uwaga.dataset.kolizja = '';
      uwaga.textContent = strona!.dataset.kolizja ?? '';
      a.querySelector('.wpis-listy__dodatki')?.after(uwaga);
    }
    for (const d of dni) d.hidden = !d.querySelector('[data-plan-wpis]:not([hidden])');

    const nieznane = plan.filter((id) => !znane.has(id));
    $('[data-nieznane]').hidden = nieznane.length === 0;
    $('[data-nieznane-lista]').textContent = nieznane.join(', ');

    const liczba = widoczne.length;
    $('[data-pusty]').hidden = liczba > 0;
    $('[data-pasek]').hidden = liczba === 0;
    $('[data-udostepnij]').hidden = liczba === 0;
    const licznik = $('[data-licznik-planu]');
    licznik.textContent = `${liczba} ${forma(liczba, formy)}`;
    // Usunięcie gwiazdką chowa wpis razem z przyciskiem – fokus wraca na licznik albo komunikat.
    const aktywny = document.activeElement;
    if (!aktywny || aktywny === document.body || aktywny.closest('[hidden]')) {
      (liczba > 0 ? licznik : $('[data-pusty]')).focus();
    }

    const link = new URL(location.pathname, location.origin);
    // Identyfikatory to tylko [a-z0-9-] (oczysc w plan.ts), więc przecinki mogą zostać czytelne (bez %2C).
    link.search = `plan=${plan.filter((id) => znane.has(id)).join(',')}`;
    $<HTMLInputElement>('[data-link-planu]').value = link.href;
  }

  /** Plan z linku: pytamy, co zrobić, chyba że jest taki sam albo nasz plan jest pusty. */
  function zLinku(): void {
    const parametr = new URLSearchParams(location.search).get('plan');
    if (parametr === null) return;
    const zLinku = oczysc(parametr.split(',').map((x) => x.trim())).filter((id) => znane.has(id));
    const wlasny = wczytajPlan();
    const usunParametr = () => {
      const adres = new URL(location.href);
      adres.searchParams.delete('plan');
      history.replaceState(null, '', adres);
    };
    const takiSam = zLinku.length === wlasny.length && zLinku.every((id) => wlasny.includes(id));
    if (zLinku.length === 0 || takiSam) {
      usunParametr();
      return;
    }
    if (wlasny.length === 0) {
      zapiszPlan(zLinku);
      usunParametr();
      return;
    }
    const panel = $('[data-import]');
    $('[data-import-liczba]').textContent = `${zLinku.length} ${forma(zLinku.length, formy)}`;
    panel.hidden = false;
    panel.addEventListener('click', (e) => {
      const akcja = (e.target as Element).closest<HTMLElement>('[data-import-akcja]')?.dataset.importAkcja;
      if (!akcja) return;
      if (akcja === 'zastap') zapiszPlan(zLinku);
      if (akcja === 'dolacz') zapiszPlan([...wczytajPlan(), ...zLinku]);
      panel.hidden = true;
      usunParametr();
      $('[data-licznik-planu]').focus();
    });
  }

  async function eksport(): Promise<void> {
    const odpowiedz = await fetch(strona!.dataset.dane!);
    const dane = (await odpowiedz.json()) as { wygenerowano: string; wystapienia: Record<string, ZdarzenieIcs> };
    const zdarzenia = wczytajPlan()
      .map((id) => dane.wystapienia[id])
      .filter((z): z is ZdarzenieIcs => Boolean(z));
    const plik = plikIcs(zdarzenia, stempelUtc(new Date()), strona!.dataset.nazwaKalendarza ?? '');
    const url = URL.createObjectURL(new Blob([plik], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = strona!.dataset.nazwaPliku ?? 'plan.ics';
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $('[data-eksport]').addEventListener('click', () => {
    eksport().catch(() => undefined);
  });

  $('[data-kopiuj]').addEventListener('click', async () => {
    const pole = $<HTMLInputElement>('[data-link-planu]');
    try {
      await navigator.clipboard.writeText(pole.value);
    } catch {
      pole.select();
      document.execCommand?.('copy');
    }
    $('[data-kopiuj-status]').textContent = strona.dataset.skopiowano ?? '';
  });

  $('[data-bez-js]').hidden = true;
  $('[data-brak-pamieci]').hidden = pamiecDostepna();
  zLinku();
  poZmianie(pokaz);
  pokaz();
}
