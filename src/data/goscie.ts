/**
 * Zaproszeni prelegenci i laureaci: wpisy z CMS (Web-Tresci/prelegenci) połączone z wykładami
 * w programie (pole „wystapienie”, np. p1, l2). Tytuł wykładu z programu, a gdy go jeszcze nie ma –
 * z CMS. Kolejność z CMS.
 */
import type { CollectionEntry } from 'astro:content';
import { prelegenci } from './tresci';
import { publikacja } from './zrodlo';
import type { Wystapienie } from './publikacja';

export interface Gosc {
  wpis: CollectionEntry<'prelegenci'>;
  imie: string;
  nazwisko: string;
  afiliacja: string;
  zdjecie: CollectionEntry<'prelegenci'>['data']['zdjecie'];
  tytul: string | null;
  nagroda: string | null;
  /** Krótka nazwa na kartach („Nagroda im. Banacha”). */
  nagrodaKrotka: string | null;
  grupaNagrody: 'banach' | 'ptm';
  w: Wystapienie | undefined;
}

export async function goscie(rodzaj: 'plenarny' | 'laureat'): Promise<Gosc[]> {
  const [wpisy, p] = await Promise.all([prelegenci(rodzaj), publikacja()]);
  return wpisy.map((wpis) => {
    const d = wpis.data;
    const w = d.wystapienie ? p.wystapienia.find((x) => x.id === d.wystapienie) : undefined;
    return {
      wpis,
      imie: d.imie,
      nazwisko: d.nazwisko,
      afiliacja: d.afiliacja,
      zdjecie: d.zdjecie,
      tytul: w?.tytul ?? d.tytulWykladu ?? null,
      nagroda: d.nagroda ?? w?.nagroda ?? null,
      nagrodaKrotka: d.nagrodaKrotka ?? d.nagroda ?? null,
      grupaNagrody: d.grupaNagrody,
      w,
    };
  });
}
