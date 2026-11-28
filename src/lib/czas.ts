/**
 * Daty i godziny po polsku. Daty programu to dni kalendarzowe (RRRR-MM-DD), godziny to czas lokalny
 * Forum (Europe/Warsaw), więc formatujemy je bez przeliczania stref.
 */
const STREFA = 'Europe/Warsaw';

const naDate = (data: string) => new Date(`${data}T12:00:00Z`);
const format = (opcje: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('pl-PL', { timeZone: 'UTC', ...opcje });

const fDzienTygodnia = format({ weekday: 'long' });
const fDzienKrotki = format({ weekday: 'short' });
const fDzienMiesiac = format({ day: 'numeric', month: 'long' });
const fPelna = format({ day: 'numeric', month: 'long', year: 'numeric' });

/** „poniedziałek, 6 września” */
export function nazwaDnia(data: string): string {
  return `${fDzienTygodnia.format(naDate(data))}, ${fDzienMiesiac.format(naDate(data))}`;
}

/** „Poniedziałek” */
export function dzienTygodnia(data: string): string {
  const d = fDzienTygodnia.format(naDate(data));
  return d.charAt(0).toUpperCase() + d.slice(1);
}

/** „pon.” */
export function dzienTygodniaKrotko(data: string): string {
  return fDzienKrotki.format(naDate(data));
}

/** „6.09” */
export function dataKrotko(data: string): string {
  const [, m, d] = data.split('-');
  return `${Number(d)}.${m}`;
}

/** „6 września 2027” dla daty RRRR-MM-DD albo obiektu Date (dzień w strefie Forum). */
export function dataPelna(data: string | Date): string {
  if (typeof data === 'string') return fPelna.format(naDate(data));
  return new Intl.DateTimeFormat('pl-PL', { timeZone: STREFA, day: 'numeric', month: 'long', year: 'numeric' }).format(data);
}

/** RRRR-MM-DD dnia w strefie Forum dla obiektu Date. */
export function dzienWStrefie(data: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: STREFA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(data);
}

/** „6–10 września 2027” (albo „30 września – 2 października 2027”). */
export function zakresDat(od: string, doDnia: string): string {
  const [ro, mo, dO] = od.split('-');
  const [rd, md, dd] = doDnia.split('-');
  if (ro === rd && mo === md) return `${Number(dO)}–${Number(dd)} ${format({ month: 'long', day: 'numeric' }).format(naDate(doDnia)).replace(/^\d+\s/, '')} ${rd}`;
  return `${fDzienMiesiac.format(naDate(od))} – ${fPelna.format(naDate(doDnia))}`;
}

/** „09:30” → „9:30” */
export function godzina(g: string): string {
  return g.replace(/^0(\d)/, '$1');
}

/** „9:30–10:30” */
export function zakresGodzin(od: string, doG: string): string {
  return `${godzina(od)}–${godzina(doG)}`;
}

export function minuty(g: string): number {
  const [h = 0, m = 0] = g.split(':').map(Number);
  return h * 60 + m;
}

/** Liczba dni od dziś (w strefie Forum) do daty RRRR-MM-DD. */
export function dniDo(data: string, teraz = new Date()): number {
  const dzis = naDate(dzienWStrefie(teraz)).getTime();
  return Math.round((naDate(data).getTime() - dzis) / 86_400_000);
}
