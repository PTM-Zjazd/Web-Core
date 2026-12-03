/**
 * Panel z dołu: <a href="#id" data-arkusz> otwiera <dialog data-arkusz-okno> z kopią ukrytej sekcji
 * o tym id. Sekcja niesie tytuł i opis w data-tytul / data-meta, a treść w [data-tresc].
 * <a href="…/wystapienia/w001/" data-arkusz-adres> pobiera tę stronę (ten sam serwis, bez danych
 * z zewnątrz) i pokazuje jej sekcję [data-arkusz-zrodlo]; przy błędzie sieci link działa zwyczajnie.
 * Kopia nie ma atrybutów id (żeby się nie powtarzały). Po otwarciu wysyła zdarzenie „arkusz:otwarty”
 * (np. przyciski „Mój plan” odświeżają wtedy swój stan).
 *
 * Inne skrypty otwierają arkusz przez otworzArkusz(id, zrodlo) – np. kalendarz programu, który sam
 * dodaje wpis w historii (#w-…) i słucha zdarzenia „close” okna (oknoArkusza).
 */
import { ruchOgraniczony } from './wspolne';

const okno = document.querySelector<HTMLDialogElement>('[data-arkusz-okno]');

/** Okno arkusza na tej stronie (albo null). */
export const oknoArkusza = okno;
let otworzZewn: (id: string, zrodlo: HTMLElement | null) => boolean = () => false;
let zamknijZewn: () => void = () => {};

/** Otwiera arkusz z treścią sekcji o danym id; false – brak sekcji albo arkusza na stronie. */
export const otworzArkusz = (id: string, zrodlo: HTMLElement | null) => otworzZewn(id, zrodlo);
/** Zamyka arkusz (zdarzenie „close” okna). */
export const zamknijArkusz = () => zamknijZewn();

if (okno) {
  const dialog: HTMLDialogElement = okno;
  const tytul = dialog.querySelector<HTMLElement>('[data-arkusz-tytul]')!;
  const nad = dialog.querySelector<HTMLElement>('[data-arkusz-nad]');
  const meta = dialog.querySelector<HTMLElement>('[data-arkusz-meta]')!;
  const tresc = dialog.querySelector<HTMLElement>('[data-arkusz-tresc]')!;
  const belka = dialog.querySelector<HTMLElement>('[data-arkusz-belka]')!;
  let powrot: HTMLElement | null = null;

  const otworz = (id: string, zrodlo: HTMLElement | null, z?: HTMLElement | null) => {
    const sekcja = z ?? document.getElementById(id);
    const wnetrze = sekcja?.querySelector<HTMLElement>('[data-tresc]');
    if (!sekcja || !wnetrze) return false;
    tytul.textContent = sekcja.dataset.tytul ?? '';
    if (nad) {
      nad.textContent = sekcja.dataset.nad ?? '';
      nad.hidden = !sekcja.dataset.nad;
    }
    meta.textContent = sekcja.dataset.meta ?? '';
    meta.hidden = !sekcja.dataset.meta;
    const kopia = wnetrze.cloneNode(true) as HTMLElement;
    kopia.removeAttribute('id');
    kopia.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    tresc.replaceChildren(...kopia.childNodes);
    tresc.scrollTop = 0;
    powrot = zrodlo ?? (document.activeElement as HTMLElement | null);
    if (!dialog.open) dialog.showModal();
    // Fokus na zamknięciu, nie na pierwszym linku w treści (i bez przewijania strony pod spodem).
    dialog.querySelector<HTMLElement>('[data-arkusz-zamknij]')?.focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent('arkusz:otwarty', { detail: { id } }));
    return true;
  };

  const zamknij = () => {
    if (dialog.open) dialog.close();
  };
  otworzZewn = (id, zrodlo) => otworz(id, zrodlo);
  zamknijZewn = zamknij;

  dialog.addEventListener('close', () => {
    dialog.style.transform = '';
    tresc.replaceChildren();
    powrot?.focus({ preventScroll: true });
    powrot = null;
  });

  /** Panel z treścią innej strony tego serwisu (np. referatu na liście prelegentów). */
  const pobrane = new Map<string, HTMLElement | null>();
  const otworzAdres = async (link: HTMLAnchorElement) => {
    const adres = new URL(link.href, location.href);
    if (adres.origin !== location.origin) return false;
    let sekcja = pobrane.get(adres.pathname);
    if (sekcja === undefined) {
      try {
        const odp = await fetch(adres.pathname, { credentials: 'same-origin' });
        if (!odp.ok) return false;
        const strona = new DOMParser().parseFromString(await odp.text(), 'text/html');
        sekcja = strona.querySelector<HTMLElement>('[data-arkusz-zrodlo]');
      } catch {
        sekcja = null;
      }
      pobrane.set(adres.pathname, sekcja);
    }
    if (!sekcja) return false;
    const kopia = document.importNode(sekcja, true) as HTMLElement;
    // Tytuł panelu to h2 – nagłówki h2 pobranej strony schodzą o poziom niżej (węzły przenoszone, bez HTML).
    kopia.querySelectorAll('h2').forEach((h2) => {
      const h3 = document.createElement('h3');
      if (h2.className) h3.className = h2.className;
      h3.append(...h2.childNodes);
      h2.replaceWith(h3);
    });
    return otworz(adres.pathname, link, kopia);
  };

  document.addEventListener('click', (e) => {
    const cel = e.target as Element | null;
    const zdalny = cel?.closest<HTMLAnchorElement>('a[data-arkusz-adres]');
    if (zdalny && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
      e.preventDefault();
      void otworzAdres(zdalny).then((ok) => {
        if (!ok) location.href = zdalny.href;
      });
      return;
    }
    const link = cel?.closest<HTMLAnchorElement>('a[data-arkusz]');
    if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
      const id = link.dataset.arkusz || link.hash.slice(1);
      if (otworz(id, dialog.contains(link) ? powrot : link)) e.preventDefault();
      return;
    }
    if (cel?.closest('[data-arkusz-zamknij]')) zamknij();
  });

  // Kliknięcie w przyciemnienie: celem jest sam <dialog> (treść leży w jego dzieciach).
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) zamknij();
  });

  // Przeciągnięcie w dół za belkę (tylko panel z dołu, nie boczny na komputerze).
  let start: number | null = null;
  let dy = 0;
  belka.addEventListener('pointerdown', (e) => {
    if (matchMedia('(min-width: 900px)').matches || (e.target as Element).closest('button')) return;
    start = e.clientY;
    dy = 0;
    belka.setPointerCapture(e.pointerId);
    dialog.style.transition = 'none';
  });
  belka.addEventListener('pointermove', (e) => {
    if (start === null) return;
    dy = Math.max(0, e.clientY - start);
    dialog.style.transform = `translateY(${dy}px)`;
  });
  const pusc = () => {
    if (start === null) return;
    start = null;
    dialog.style.transition = ruchOgraniczony() ? 'none' : '';
    if (dy > 90) zamknij();
    else dialog.style.transform = '';
  };
  belka.addEventListener('pointerup', pusc);
  belka.addEventListener('pointercancel', pusc);
}
