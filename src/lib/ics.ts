/**
 * Pliki kalendarza iCalendar (RFC 5545). Używane przy buildzie (plik .ics każdego wystąpienia)
 * i w przeglądarce (eksport „Mojego planu”), więc bez API Node.
 * Czas lokalny Forum ze strefą Europe/Warsaw (VTIMEZONE z regułami CET/CEST).
 */
export interface ZdarzenieIcs {
  uid: string;
  tytul: string;
  /** RRRR-MM-DD */
  dzien: string;
  /** GG:MM */
  od: string;
  do: string;
  miejsce?: string;
  opis?: string;
  url?: string;
  odwolane?: boolean;
}

const STREFA_WARSZAWA = [
  'BEGIN:VTIMEZONE',
  'TZID:Europe/Warsaw',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0200',
  'TZNAME:CEST',
  'DTSTART:19700329T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0100',
  'TZNAME:CET',
  'DTSTART:19701025T030000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
];

/** Escapowanie tekstu w wartościach (\, ;, , i nowe linie). */
function tekst(wartosc: string): string {
  return wartosc.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Łamanie linii po 75 bajtach UTF-8, bez rozcinania znaków. */
function zawin(linia: string): string {
  const koder = new TextEncoder();
  if (koder.encode(linia).length <= 75) return linia;
  const czesci: string[] = [];
  let biezaca = '';
  let bajty = 0;
  for (const znak of linia) {
    const dlugosc = koder.encode(znak).length;
    const limit = czesci.length === 0 ? 75 : 74;
    if (bajty + dlugosc > limit) {
      czesci.push(biezaca);
      biezaca = '';
      bajty = 0;
    }
    biezaca += znak;
    bajty += dlugosc;
  }
  czesci.push(biezaca);
  return czesci.join('\r\n ');
}

const czasLokalny = (dzien: string, godzina: string) => `${dzien.replace(/-/g, '')}T${godzina.replace(':', '')}00`;

/** Znacznik czasu UTC w formacie iCalendar, np. 20261128T110000Z. */
export function stempelUtc(data: Date): string {
  return data.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export function plikIcs(zdarzenia: ZdarzenieIcs[], stempel: string, nazwaKalendarza: string): string {
  const linie = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Polskie Towarzystwo Matematyczne//11. FMP//PL',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${tekst(nazwaKalendarza)}`,
    'X-WR-TIMEZONE:Europe/Warsaw',
    ...STREFA_WARSZAWA,
  ];
  for (const z of zdarzenia) {
    linie.push(
      'BEGIN:VEVENT',
      `UID:${z.uid}`,
      `DTSTAMP:${stempel}`,
      `DTSTART;TZID=Europe/Warsaw:${czasLokalny(z.dzien, z.od)}`,
      `DTEND;TZID=Europe/Warsaw:${czasLokalny(z.dzien, z.do)}`,
      `SUMMARY:${tekst(z.tytul)}`,
    );
    if (z.miejsce) linie.push(`LOCATION:${tekst(z.miejsce)}`);
    if (z.opis) linie.push(`DESCRIPTION:${tekst(z.opis)}`);
    if (z.url) linie.push(`URL:${z.url}`);
    linie.push(`STATUS:${z.odwolane ? 'CANCELLED' : 'CONFIRMED'}`, 'END:VEVENT');
  }
  linie.push('END:VCALENDAR');
  return `${linie.map(zawin).join('\r\n')}\r\n`;
}
