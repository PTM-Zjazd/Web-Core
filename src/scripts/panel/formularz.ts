/**
 * Formularz panelu złożony przy buildzie ze schema/pola.json (src/components/panel/Pole.astro):
 * wartości z DOM i do DOM według typu pola, warunki widoczności, liczniki znaków, podpowiedź działów
 * MSC, błędy przy polach (aria-invalid + tekst w elemencie z aria-describedby) i fokus na pierwszym
 * błędzie. Walidacja ta sama co na serwerze (src/lib/walidacja.ts) – tu tylko podpowiada.
 */
import { panelNapisy as P } from '../../i18n/pl';
import { dzialyMsc } from '../../lib/msc';
import { dlugosc, kodyMsc, waliduj, warunekSpelniony, type DefPola, type Kontekst, type Osoba, type Wartosc } from '../../lib/walidacja';
import { $$, wstaw } from './dom';
import { EdytorOsob } from './osoby';

export class Formularz {
  private readonly osoby = new Map<string, EdytorOsob>();
  private readonly pola = new Map<string, HTMLElement>();
  readonly podsumowanie: HTMLElement | null;

  constructor(
    readonly el: HTMLFormElement,
    readonly defs: DefPola[],
  ) {
    this.podsumowanie = el.querySelector('[data-podsumowanie-bledow]');
    for (const d of defs) {
      const p = el.querySelector<HTMLElement>(`[data-pole="${d.id}"]`);
      if (!p) continue;
      this.pola.set(d.id, p);
      if (d.typ === 'osoby') this.osoby.set(d.id, EdytorOsob.z(p, () => this.wyczyscBladPola(d.id)));
    }
    el.addEventListener('input', (e) => this.poZmianie(e.target));
    el.addEventListener('change', (e) => this.poZmianie(e.target));
    this.liczniki();
    this.dzialyMsc();
  }

  /** Pola, które zmienia uczestnik (bez e-maila konta i innych pól komitetu). */
  get edytowalne(): DefPola[] {
    return this.defs.filter((d) => (d.edytuje ?? 'uczestnik') === 'uczestnik' || d.edytuje === 'wszyscy');
  }

  edytor(id: string): EdytorOsob | undefined {
    return this.osoby.get(id);
  }

  private kontrolki(id: string): HTMLInputElement[] {
    const p = this.pola.get(id);
    return p ? $$<HTMLInputElement>('input, select, textarea', p).filter((x) => !x.closest('[data-osoby]')) : [];
  }

  /** Wartość pola według typu (tak jak oczekuje walidacja i API). */
  wartosc(d: DefPola): Wartosc {
    const k = this.kontrolki(d.id);
    switch (d.typ) {
      case 'wybor':
        return k.find((x) => x.checked)?.value ?? '';
      case 'wybor-wiele':
        return k.filter((x) => x.checked).map((x) => x.value);
      case 'zgoda':
      case 'tak-nie':
        return k[0]?.checked ?? false;
      case 'osoby':
        return this.osoby.get(d.id)?.wartosc() ?? [];
      case 'liczba': {
        const v = (k[0]?.value ?? '').trim();
        const n = Number(v);
        return v === '' ? '' : Number.isFinite(n) ? n : v;
      }
      case 'msc':
        return kodyMsc((k[0]?.value ?? '').toUpperCase());
      default:
        return k[0]?.value ?? '';
    }
  }

  /** Dane do wysłania: tylko pola edytowalne przez uczestnika. */
  czytaj(): Record<string, Wartosc> {
    return Object.fromEntries(this.edytowalne.map((d) => [d.id, this.wartosc(d)]));
  }

  /** Wszystkie wartości (także do odczytu) – do warunków widoczności. */
  private wszystkie(): Record<string, Wartosc> {
    return Object.fromEntries(this.defs.map((d) => [d.id, this.wartosc(d)]));
  }

  wpisz(wartosci: object): void {
    const dane = wartosci as Record<string, unknown>;
    for (const d of this.defs) {
      if (!(d.id in dane)) continue;
      const v = dane[d.id];
      const k = this.kontrolki(d.id);
      switch (d.typ) {
        case 'wybor':
          for (const x of k) x.checked = x.value === String(v ?? '');
          break;
        case 'wybor-wiele': {
          const lista = Array.isArray(v) ? v.map(String) : [];
          for (const x of k) x.checked = lista.includes(x.value);
          break;
        }
        case 'zgoda':
        case 'tak-nie':
          if (k[0]) k[0].checked = v === true;
          break;
        case 'osoby':
          this.osoby.get(d.id)?.ustaw(Array.isArray(v) ? (v as Osoba[]) : []);
          break;
        case 'msc':
          if (k[0]) k[0].value = Array.isArray(v) ? v.join(', ') : String(v ?? '');
          break;
        default:
          if (k[0]) k[0].value = v === null || v === undefined ? '' : String(v);
      }
    }
    this.warunki();
    this.liczniki();
    this.dzialyMsc();
    // Podgląd LaTeX-a (podglad.ts) odświeża się po wpisaniu wartości z API.
    for (const t of $$<HTMLTextAreaElement>('textarea', this.el)) t.dispatchEvent(new Event('fmp:wpisano'));
  }

  /** Pola z warunkiem pokazują się tylko, gdy warunek jest spełniony (np. dane do faktury). */
  warunki(): void {
    const dane = this.wszystkie();
    for (const d of this.defs) {
      if (!d.warunek) continue;
      const p = this.pola.get(d.id);
      if (!p) continue;
      const widoczne = warunekSpelniony(d.warunek, dane);
      if (p.hidden === widoczne) {
        p.hidden = !widoczne;
        if (!widoczne) this.wyczyscBladPola(d.id);
      }
    }
  }

  private liczniki(): void {
    for (const l of $$<HTMLElement>('[data-licznik]', this.el)) {
      const pole = l.closest<HTMLElement>('[data-pole]')?.querySelector<HTMLTextAreaElement>('textarea');
      const maks = Number(l.dataset.maks);
      const n = dlugosc(pole?.value ?? '');
      l.textContent = wstaw(P.referaty.znaki, { n, maks });
      l.classList.toggle('za-duzo', n > maks);
    }
  }

  /** „Działy MSC: 35 – Równania różniczkowe cząstkowe” pod polem kodów. */
  private dzialyMsc(): void {
    for (const pod of $$<HTMLElement>('[data-msc-dzialy]', this.el)) {
      const wej = pod.closest<HTMLElement>('[data-pole]')?.querySelector<HTMLInputElement>('input');
      const dzialy = [...new Set(kodyMsc((wej?.value ?? '').toUpperCase()).map((k) => k.slice(0, 2)))].filter((k) => dzialyMsc[k]);
      const tekst = dzialy.map((k) => `${k} – ${dzialyMsc[k]}`).join('; ');
      if (pod.textContent !== (tekst ? P.referaty.dzialy + tekst : '')) pod.textContent = tekst ? P.referaty.dzialy + tekst : '';
    }
  }

  private poZmianie(cel: EventTarget | null): void {
    const pole = (cel as Element | null)?.closest<HTMLElement>('[data-pole]');
    if (pole?.dataset.pole) this.wyczyscBladPola(pole.dataset.pole);
    this.warunki();
    this.liczniki();
    this.dzialyMsc();
  }

  wyczyscBladPola(id: string): void {
    const p = this.pola.get(id);
    if (!p) return;
    const b = p.querySelector<HTMLElement>(':scope > [data-blad]');
    if (b) b.textContent = '';
    for (const k of this.kontrolki(id)) k.removeAttribute('aria-invalid');
    this.osoby.get(id)?.wyczyscBledy();
  }

  wyczyscBledy(): void {
    for (const d of this.defs) this.wyczyscBladPola(d.id);
    if (this.podsumowanie) this.podsumowanie.textContent = '';
  }

  /**
   * Błędy przy polach ({id: komunikat} albo „autorzy.0.imie”) i podsumowanie nad formularzem;
   * fokus na pierwszym błędnym polu w kolejności formularza. Zwraca liczbę błędów.
   */
  pokazBledy(bledy: Record<string, string>, fokus = true): number {
    this.wyczyscBledy();
    const pierwsze: HTMLElement[] = [];
    let ile = 0;
    for (const [klucz, tekst] of Object.entries(bledy)) {
      const [id = '', nr, pod] = klucz.split('.');
      const p = this.pola.get(id);
      if (!p || p.hidden) continue;
      ile++;
      if (nr !== undefined && pod) {
        const wej = this.osoby.get(id)?.blad(Number(nr), pod, tekst);
        if (wej) pierwsze.push(wej);
        continue;
      }
      const b = p.querySelector<HTMLElement>(':scope > [data-blad]');
      if (b) b.textContent = tekst;
      const k = this.kontrolki(id);
      for (const x of k) x.setAttribute('aria-invalid', 'true');
      const cel = k[0] ?? p.querySelector<HTMLElement>('input, button');
      if (cel) pierwsze.push(cel);
    }
    if (this.podsumowanie) this.podsumowanie.textContent = ile ? wstaw(P.zgloszenie.bledy, { n: ile }) : '';
    if (fokus && pierwsze.length) {
      pierwsze.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      pierwsze[0]!.focus();
    }
    return ile;
  }

  /** Walidacja jak na serwerze; przy błędach pokazuje je i zwraca false. */
  sprawdz(opcje: { pelna: boolean; zapisane?: Record<string, unknown>; kontekst?: Kontekst }): boolean {
    const w = waliduj(this.edytowalne, this.czytaj(), opcje);
    if (w.ok) {
      this.wyczyscBledy();
      return true;
    }
    this.pokazBledy(w.pola);
    return false;
  }

  /** Tylko do odczytu: kontrolki wyłączone (pola komitetu zostają wyłączone zawsze). */
  zablokuj(tak: boolean): void {
    for (const d of this.defs) {
      const komitet = (d.edytuje ?? 'uczestnik') !== 'uczestnik' && d.edytuje !== 'wszyscy';
      for (const k of this.kontrolki(d.id)) k.disabled = tak || komitet;
      this.osoby.get(d.id)?.zablokuj(tak);
    }
  }
}
