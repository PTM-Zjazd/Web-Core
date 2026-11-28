/**
 * Panel z dołu: <a href="#id" data-arkusz> otwiera <dialog data-arkusz-okno> z kopią ukrytej sekcji
 * o tym id. Sekcja niesie tytuł i opis w data-tytul / data-meta, a treść w [data-tresc].
 * Kopia nie ma atrybutów id (żeby się nie powtarzały). Po otwarciu wysyła zdarzenie „arkusz:otwarty”
 * (np. przyciski „Mój plan” odświeżają wtedy swój stan).
 */
import { ruchOgraniczony } from './wspolne';

const okno = document.querySelector<HTMLDialogElement>('[data-arkusz-okno]');

if (okno) {
  const dialog: HTMLDialogElement = okno;
  const tytul = dialog.querySelector<HTMLElement>('[data-arkusz-tytul]')!;
  const meta = dialog.querySelector<HTMLElement>('[data-arkusz-meta]')!;
  const tresc = dialog.querySelector<HTMLElement>('[data-arkusz-tresc]')!;
  const belka = dialog.querySelector<HTMLElement>('[data-arkusz-belka]')!;
  let powrot: HTMLElement | null = null;

  const otworz = (id: string, zrodlo: HTMLElement | null) => {
    const sekcja = document.getElementById(id);
    const wnetrze = sekcja?.querySelector<HTMLElement>('[data-tresc]');
    if (!sekcja || !wnetrze) return false;
    tytul.textContent = sekcja.dataset.tytul ?? '';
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

  dialog.addEventListener('close', () => {
    dialog.style.transform = '';
    tresc.replaceChildren();
    powrot?.focus({ preventScroll: true });
    powrot = null;
  });

  document.addEventListener('click', (e) => {
    const cel = e.target as Element | null;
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
