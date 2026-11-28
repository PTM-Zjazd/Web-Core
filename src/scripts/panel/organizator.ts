/**
 * Sekcja „Moja sesja” (tylko rola organizator): wystąpienia mojej sesji, zmiana statusu (ustaw_status
 * z `zmieniono`) i kolejność – przeciąganiem albo przyciskami „Wyżej / Niżej” (klawiatura), zapis
 * ustaw_kolejnosc. Zmiany ogłaszane w aria-live. Teksty autorów tylko przez textContent.
 */
import type { MojaSesja, StatusWystapienia, WystapienieSesji } from '../../lib/api';
import { $, el, wstaw } from './dom';
import { info, obsluzBlad, P, wywolaj } from './kontekst';

const sekcja = $('[data-moja-sesja]');
const lista = $<HTMLOListElement>('[data-wystapienia-sesji]', sekcja);
const brak = $('[data-brak-wystapien]', sekcja);
const status = $('[data-sesja-status]', sekcja);
const nazwa = $('[data-nazwa-sesji]', sekcja);
const STATUSY = ['zgloszone', 'przyjete', 'do_poprawy', 'odrzucone'] as const;
let wystapienia: WystapienieSesji[] = [];
let przeciagany: string | null = null;

export async function wczytaj(): Promise<void> {
  const s: MojaSesja = await wywolaj('moja_sesja');
  sekcja.hidden = false;
  nazwa.textContent = s.sesja.nazwa;
  wystapienia = s.wystapienia;
  rysuj();
}

const autorzy = (w: WystapienieSesji) => w.autorzy.map((a) => `${a.imie} ${a.nazwisko}`.trim()).join(', ');

function rysuj(fokus?: { id: string; przycisk: string }): void {
  const n = wystapienia.length;
  lista.replaceChildren(
    ...wystapienia.map((w, i) => {
      const idStatusu = `sesja-status-${w.id}`;
      const zmienny = (STATUSY as readonly string[]).includes(w.status);
      const wybor = el('select', { id: idStatusu, disabled: !zmienny });
      for (const s of zmienny ? STATUSY : [w.status]) {
        const o = el('option', { value: s, text: P.referaty.statusy[s as StatusWystapienia] ?? s });
        o.selected = s === w.status;
        wybor.append(o);
      }
      wybor.addEventListener('change', () => void zmienStatus(w, wybor));
      const przycisk = (klucz: 'wyzej' | 'nizej', tekst: string, o: number) => {
        const b = el('button', {
          type: 'button',
          class: 'przycisk-tekst',
          'data-przycisk': klucz,
          text: tekst,
          'aria-label': `${tekst}: ${w.tytul}`,
          disabled: (o < 0 && i === 0) || (o > 0 && i === n - 1),
        });
        b.addEventListener('click', () => void przesun(i, i + o, klucz));
        return b;
      };
      const li = el(
        'li',
        { class: 'sesja-wystapienie', draggable: 'true', 'data-id': w.id },
        el('span', { class: 'sesja-wystapienie__uchwyt', 'aria-hidden': 'true', title: P.organizator.uchwyt }),
        el('div', { class: 'sesja-wystapienie__opis' }, el('p', { class: 'referat__tytul', text: w.tytul }), el('p', { class: 'pomocniczy', text: autorzy(w) })),
        el('div', { class: 'pole sesja-wystapienie__status' }, el('label', { for: idStatusu, text: P.organizator.status }), wybor),
        el('div', { class: 'referat__akcje' }, przycisk('wyzej', P.referaty.wyzej, -1), przycisk('nizej', P.referaty.nizej, 1)),
      );
      li.addEventListener('dragstart', (e) => {
        przeciagany = w.id;
        li.classList.add('przeciagany');
        e.dataTransfer?.setData('text/plain', w.id);
        if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      });
      li.addEventListener('dragend', () => {
        przeciagany = null;
        li.classList.remove('przeciagany');
      });
      li.addEventListener('dragover', (e) => {
        if (!przeciagany || przeciagany === w.id) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      });
      li.addEventListener('drop', (e) => {
        e.preventDefault();
        const z = wystapienia.findIndex((x) => x.id === przeciagany);
        if (z >= 0 && z !== i) void przesun(z, i, null);
      });
      return li;
    }),
  );
  brak.hidden = n > 0;
  if (fokus) {
    const cel = lista.querySelector<HTMLButtonElement>(`[data-id="${fokus.id}"] [data-przycisk="${fokus.przycisk}"]`);
    (cel && !cel.disabled ? cel : lista.querySelector<HTMLButtonElement>(`[data-id="${fokus.id}"] button:not(:disabled)`))?.focus();
  }
}

async function przesun(z: number, na: number, przycisk: 'wyzej' | 'nizej' | null): Promise<void> {
  if (na < 0 || na >= wystapienia.length) return;
  const poprzednie = [...wystapienia];
  const [w] = wystapienia.splice(z, 1);
  wystapienia.splice(na, 0, w!);
  rysuj(przycisk ? { id: w!.id, przycisk } : undefined);
  status.textContent = wstaw(P.organizator.przeniesiono, { tytul: w!.tytul, p: na + 1, z: wystapienia.length });
  try {
    await wywolaj('ustaw_kolejnosc', { ids: wystapienia.map((x) => x.id) });
    status.textContent = `${status.textContent} ${P.organizator.zapisanoKolejnosc}`;
  } catch (e) {
    wystapienia = poprzednie;
    rysuj();
    await obsluzBlad(e, { info: status });
  }
}

async function zmienStatus(w: WystapienieSesji, wybor: HTMLSelectElement): Promise<void> {
  const nowy = wybor.value;
  wybor.disabled = true;
  try {
    const r = await wywolaj('ustaw_status', { id: w.id, status: nowy, zmieniono: w.zmieniono });
    w.status = r.status;
    w.zmieniono = r.zmieniono;
    info(status, wstaw(P.organizator.zapisanoStatus, { tytul: w.tytul, status: P.referaty.statusy[r.status] ?? r.status }));
  } catch (e) {
    wybor.value = w.status;
    await obsluzBlad(e, {
      info: status,
      poKonflikcie: async () => {
        await wczytaj();
      },
    });
  } finally {
    if (wybor.isConnected) wybor.disabled = false;
  }
}
