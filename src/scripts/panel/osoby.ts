/**
 * Lista osób w formularzu (autorzy referatu, organizatorzy sesji): dodawanie, usuwanie i kolejność
 * przyciskami „Wyżej / Niżej” (klawiatura i czytnik). Każda osoba to fieldset z legend „Autor N”,
 * pola z etykietami i błędami powiązanymi przez aria-describedby. Zmiana kolejności ogłaszana
 * w aria-live. Wartości tylko przez .value / textContent.
 */
import { panelNapisy as P } from '../../i18n/pl';
import type { Osoba } from '../../lib/walidacja';
import { el, wstaw } from './dom';

interface Opcje {
  min: number;
  maks: number;
  zEmailem: boolean;
  kolejnosc: boolean;
  prefiks: string;
  /** „Autor {n}” albo „Organizator {n}” */
  etykieta: string;
}

const POLA: { klucz: 'imie' | 'nazwisko' | 'afiliacja' | 'email'; etykieta: string; autocomplete: string; typ: string; maks: number }[] = [
  { klucz: 'imie', etykieta: P.referaty.imie, autocomplete: 'off', typ: 'text', maks: 100 },
  { klucz: 'nazwisko', etykieta: P.referaty.nazwisko, autocomplete: 'off', typ: 'text', maks: 100 },
  { klucz: 'afiliacja', etykieta: P.referaty.afiliacja, autocomplete: 'off', typ: 'text', maks: 200 },
  { klucz: 'email', etykieta: P.referaty.email, autocomplete: 'off', typ: 'email', maks: 254 },
];

export class EdytorOsob {
  private osoby: Osoba[] = [];
  private zablokowany = false;
  private readonly status: HTMLElement;

  constructor(
    private readonly lista: HTMLOListElement,
    private readonly dodaj: HTMLButtonElement,
    private readonly o: Opcje,
    private readonly poZmianie: () => void = () => {},
  ) {
    this.status = el('p', { class: 'sr-only', role: 'status' });
    lista.after(this.status);
    dodaj.addEventListener('click', () => {
      this.zbierz();
      if (this.osoby.length >= this.o.maks) return;
      this.osoby.push({ imie: '', nazwisko: '', afiliacja: '', ...(this.o.zEmailem ? { email: '' } : {}) });
      this.rysuj();
      this.lista.querySelector<HTMLInputElement>(`li:last-child input`)?.focus();
      this.poZmianie();
    });
  }

  static z(fieldset: HTMLElement, poZmianie?: () => void): EdytorOsob {
    const lista = fieldset.querySelector<HTMLOListElement>('[data-osoby]')!;
    const d = lista.dataset;
    const organizatorzy = fieldset.dataset.pole === 'organizatorzy';
    return new EdytorOsob(
      lista,
      fieldset.querySelector<HTMLButtonElement>('[data-dodaj-osobe]')!,
      {
        min: Number(d.min) || 1,
        maks: Number(d.maks) || 10,
        zEmailem: d.zEmailem !== undefined,
        kolejnosc: d.kolejnosc !== undefined,
        prefiks: d.prefiks ?? 'osoba',
        etykieta: organizatorzy ? P.propozycja.organizator : P.referaty.autor,
      },
      poZmianie,
    );
  }

  ustaw(lista: Osoba[]): void {
    const kopia = [...lista].sort((a, b) => (a.kolejnosc ?? 0) - (b.kolejnosc ?? 0));
    this.osoby = kopia.map((x) => ({ imie: x.imie ?? '', nazwisko: x.nazwisko ?? '', afiliacja: x.afiliacja ?? '', ...(this.o.zEmailem ? { email: x.email ?? '' } : {}) }));
    while (this.osoby.length < this.o.min) this.osoby.push({ imie: '', nazwisko: '', afiliacja: '', ...(this.o.zEmailem ? { email: '' } : {}) });
    this.rysuj();
  }

  wartosc(): Osoba[] {
    this.zbierz();
    return this.osoby.map((x, i) => ({ ...x, ...(this.o.kolejnosc ? { kolejnosc: i + 1 } : {}) }));
  }

  /** Błąd przy polu osoby („0.imie”) albo – bez klucza – przy całej liście. */
  blad(i: number, klucz: string, tekst: string): HTMLElement | null {
    const pole = this.lista.querySelector<HTMLInputElement>(`#${this.o.prefiks}-${i}-${klucz}`);
    const komunikat = this.lista.querySelector<HTMLElement>(`#${this.o.prefiks}-${i}-${klucz}-blad`);
    if (!pole || !komunikat) return null;
    komunikat.textContent = tekst;
    pole.setAttribute('aria-invalid', 'true');
    return pole;
  }

  wyczyscBledy(): void {
    for (const p of this.lista.querySelectorAll<HTMLElement>('.pole__blad')) p.textContent = '';
    for (const p of this.lista.querySelectorAll('[aria-invalid]')) p.removeAttribute('aria-invalid');
  }

  zablokuj(tak: boolean): void {
    this.zablokowany = tak;
    this.rysuj();
  }

  private zbierz(): void {
    this.lista.querySelectorAll<HTMLElement>(':scope > li').forEach((li, i) => {
      const o = this.osoby[i];
      if (!o) return;
      for (const p of POLA) {
        const wej = li.querySelector<HTMLInputElement>(`[data-klucz="${p.klucz}"]`);
        if (wej) o[p.klucz] = wej.value;
      }
    });
  }

  private przesun(i: number, o: number, przycisk: 'wyzej' | 'nizej'): void {
    this.zbierz();
    const j = i + o;
    if (j < 0 || j >= this.osoby.length) return;
    [this.osoby[i], this.osoby[j]] = [this.osoby[j]!, this.osoby[i]!];
    this.rysuj();
    const cel = this.lista.children[j]?.querySelector<HTMLButtonElement>(`[data-${przycisk}]`);
    (cel && !cel.disabled ? cel : this.lista.children[j]?.querySelector<HTMLButtonElement>('button:not(:disabled)'))?.focus();
    this.status.textContent = wstaw(P.referaty.przeniesiono, { kto: wstaw(this.o.etykieta, { n: i + 1 }), p: j + 1 });
    this.poZmianie();
  }

  private rysuj(): void {
    const n = this.osoby.length;
    this.lista.replaceChildren(
      ...this.osoby.map((osoba, i) => {
        const nazwa = wstaw(this.o.etykieta, { n: i + 1 });
        const pola = POLA.filter((p) => p.klucz !== 'email' || this.o.zEmailem).map((p) => {
          const id = `${this.o.prefiks}-${i}-${p.klucz}`;
          const wej = el('input', {
            id,
            type: p.typ,
            maxlength: p.maks,
            autocomplete: p.autocomplete,
            'data-klucz': p.klucz,
            'aria-describedby': `${id}-blad`,
            'aria-required': 'true',
            disabled: this.zablokowany,
          });
          wej.value = osoba[p.klucz] ?? '';
          return el('div', { class: 'pole' }, el('label', { for: id, text: p.etykieta }), wej, el('p', { class: 'pole__blad', id: `${id}-blad` }));
        });
        const akcja = (klucz: 'wyzej' | 'nizej' | 'usun', tekst: string, wylaczony: boolean, fn: () => void) => {
          const b = el('button', { type: 'button', class: 'przycisk-tekst', [`data-${klucz}`]: true, 'aria-label': `${nazwa}: ${tekst}`, text: tekst, disabled: wylaczony || this.zablokowany });
          b.addEventListener('click', fn);
          return b;
        };
        const akcje = el(
          'div',
          { class: 'osoba__akcje' },
          this.o.kolejnosc && akcja('wyzej', P.referaty.wyzej, i === 0, () => this.przesun(i, -1, 'wyzej')),
          this.o.kolejnosc && akcja('nizej', P.referaty.nizej, i === n - 1, () => this.przesun(i, 1, 'nizej')),
          akcja('usun', P.referaty.usun, n <= this.o.min, () => {
            this.zbierz();
            this.osoby.splice(i, 1);
            this.rysuj();
            (this.lista.children[Math.min(i, this.osoby.length - 1)]?.querySelector('input') ?? this.dodaj).focus();
            this.poZmianie();
          }),
        );
        return el('li', { class: 'osoba' }, el('fieldset', {}, el('legend', { text: nazwa }), el('div', { class: 'osoba__pola' }, ...pola), akcje));
      }),
    );
    this.dodaj.hidden = this.zablokowany;
    this.dodaj.disabled = n >= this.o.maks;
  }
}
