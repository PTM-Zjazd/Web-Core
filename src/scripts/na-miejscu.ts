/**
 * Karta „Teraz”: bieżący punkt programu z postępem, następny punkt („Za chwilę”), a przy sesjach
 * równoległych – przycisk „Co teraz w salach” (panel z src/scripts/arkusz.ts).
 * Odświeża się co minutę. Czas: Europe/Warsaw albo ?teraz= (podgląd).
 */
import { oznaczTrwajaceBloki } from './bloki-teraz';
import { minuty, teraz } from './wspolne';

const karta = document.querySelector<HTMLElement>('[data-teraz-karta]');

if (karta) {
  const tresc = karta.querySelector<HTMLElement>('[data-tresc-karty]')!;
  const d = karta.dataset;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, klasa: string, tekst?: string) => {
    const e = document.createElement(tag);
    e.className = klasa;
    if (tekst !== undefined) e.textContent = tekst;
    return e;
  };

  const pokaz = () => {
    const chwila = teraz();
    const znacznik = karta.querySelector<HTMLElement>('.teraz__znacznik')!;
    znacznik.textContent = `${d.napisTeraz} · ${chwila.godzina}`;
    if (chwila.dzien < (d.pierwszy ?? '')) return tresc.replaceChildren(el('p', '', d.przed));
    if (chwila.dzien > (d.ostatni ?? '')) return tresc.replaceChildren(el('p', '', d.po));
    const lista = document.querySelector<HTMLElement>(`[data-plan-dnia="${chwila.dzien}"]`);
    const wpisy = [...(lista?.querySelectorAll<HTMLElement>('li') ?? [])];
    // Bieżący: zaczął się i trwa (przy nakładających się – ten, który zaczął się później).
    const trwajace = wpisy.filter((w) => minuty(w.dataset.od!) <= chwila.minuty && chwila.minuty < minuty(w.dataset.do!));
    const biezacy = trwajace.at(-1);
    const nastepny = wpisy.find((w) => minuty(w.dataset.od!) > chwila.minuty);
    const czesci: Node[] = [];

    if (biezacy) {
      const od = minuty(biezacy.dataset.od!);
      const procent = Math.round(((chwila.minuty - od) / Math.max(1, minuty(biezacy.dataset.do!) - od)) * 100);
      czesci.push(el('p', 'teraz__nazwa', biezacy.dataset.nazwa), el('p', 'teraz__opis', biezacy.dataset.opis));
      const pasek = el('div', 'teraz__postep');
      pasek.setAttribute('role', 'img');
      pasek.setAttribute('aria-label', `${d.uplynelo} ${procent}%`);
      const wypelnienie = el('i', '');
      wypelnienie.style.width = `${procent}%`;
      pasek.append(wypelnienie);
      czesci.push(pasek);
      if (biezacy.dataset.blok) {
        oznaczTrwajaceBloki(chwila);
        const przycisk = el('a', 'przycisk przycisk--jasny', d.wSalach);
        przycisk.href = `#${biezacy.dataset.blok}`;
        przycisk.dataset.arkusz = biezacy.dataset.blok;
        czesci.push(przycisk);
      }
    } else {
      czesci.push(el('p', 'teraz__nazwa', d.wolne));
    }
    if (nastepny) {
      const za = el('p', 'teraz__za-chwile', `${d.zaChwile}: `);
      za.append(el('strong', '', `${nastepny.dataset.od?.replace(/^0/, '')} ${nastepny.dataset.nazwa}`));
      czesci.push(za);
    }
    tresc.replaceChildren(...czesci);
  };

  // Szybki link „Program dnia” prowadzi do dzisiejszego dnia.
  const chwila = teraz();
  if ((d.dni ?? '').split(',').includes(chwila.dzien)) {
    const link = document.querySelector<HTMLAnchorElement>('[data-szybki="program"]');
    if (link) link.hash = `dzien-${chwila.dzien}`;
  }

  pokaz();
  // Przy symulowanym czasie nie ma co odświeżać.
  if (!chwila.symulowana) setInterval(pokaz, 60_000);
}
