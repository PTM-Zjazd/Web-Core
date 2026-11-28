/**
 * Wspólne drobiazgi skryptów: czas Forum (Europe/Warsaw) z symulacją ?teraz=2027-09-06T11:47,
 * ustawienie „ogranicz ruch” i szerokość ekranu.
 */
const STREFA = 'Europe/Warsaw';

export interface Chwila {
  /** RRRR-MM-DD */
  dzien: string;
  /** Minuty od północy. */
  minuty: number;
  /** „11:47” */
  godzina: string;
  symulowana: boolean;
}

/**
 * Bieżąca chwila w strefie Forum. Parametr ?teraz=RRRR-MM-DDTGG:MM ją symuluje (do podglądu);
 * sama data (?teraz=RRRR-MM-DD) oznacza południe tego dnia.
 */
export function teraz(): Chwila {
  const parametr = new URLSearchParams(location.search).get('teraz');
  const dopasowanie = parametr?.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (dopasowanie) {
    const [, dzien = '', h = '12', m = '00'] = dopasowanie;
    return { dzien, minuty: Number(h) * 60 + Number(m), godzina: `${Number(h)}:${m}`, symulowana: true };
  }
  const czesci = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: STREFA,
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
  const h = Number(czesci.hour);
  const m = czesci.minute ?? '00';
  return { dzien: `${czesci.year}-${czesci.month}-${czesci.day}`, minuty: h * 60 + Number(m), godzina: `${h}:${m}`, symulowana: false };
}

/** Dzisiejsza data w strefie Forum (z symulacją ?teraz). */
export function dzisWarszawa(): string {
  return teraz().dzien;
}

export function minuty(g: string): number {
  const [h = 0, m = 0] = g.split(':').map(Number);
  return h * 60 + m;
}

export function ruchOgraniczony(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function komputer(): boolean {
  return matchMedia('(min-width: 900px)').matches;
}
