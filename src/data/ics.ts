/** Wystąpienie z migawki jako zdarzenie kalendarza (wspólne dla plików .ics i „Mojego planu”). */
import type { ZdarzenieIcs } from '../lib/ics';
import type { Publikacja, Wystapienie } from './publikacja';
import { imieNazwisko, prezentujacy } from './widoki';

const DOMENA_UID = 'ptm-zjazd.github.io';

export function zdarzenieIcs(p: Publikacja, w: Wystapienie, adres: string, miejsceObrad: string): ZdarzenieIcs {
  const sala = p.sale.find((s) => s.id === w.sala);
  const sesja = w.sesja ? p.sesje.find((s) => s.id === w.sesja) : undefined;
  const osoba = prezentujacy(w);
  const miejsce = [sala?.nazwa, miejsceObrad, 'Gdańsk'].filter(Boolean).join(', ');
  const opis = [
    w.autorzy.map((a) => `${imieNazwisko(a)} (${a.afiliacja})`).join('; '),
    sesja ? `Sesja: ${sesja.tytul}` : '',
    adres,
  ]
    .filter(Boolean)
    .join('\n');
  return {
    uid: `${w.id}@${DOMENA_UID}`,
    tytul: `${w.tytul} – ${imieNazwisko(osoba)}`,
    dzien: w.dzien,
    od: w.od,
    do: w.do,
    miejsce,
    opis,
    url: adres,
    odwolane: w.status === 'odwolane',
  };
}
