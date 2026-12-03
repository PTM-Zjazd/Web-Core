/**
 * Zdjęcia banerów działów i strony głównej (licencja Unsplash: wolno je trzymać w repozytorium,
 * podpis niewymagany). Pliki w src/assets/zdjecia/ – Astro robi z nich mniejsze wersje WebP.
 *
 * Baner: zdjęcie z prawej, przyciemnione kolorem działu (z lewej ciemno), na nim gwiazdozbiór
 * Heweliusza. Strony spoza działów (polityka prywatności, deklaracja…) – sam granat bez zdjęcia.
 */
import type { ImageMetadata } from 'astro';
import panorama from './assets/zdjecia/baner-program-panorama.jpg';
import dachy from './assets/zdjecia/baner-rejestracja-dachy.jpg';
import kamienice from './assets/zdjecia/baner-uczestnicy-kamienice.jpg';
import panoramaNoca from './assets/zdjecia/baner-pobyt-panorama.jpg';
import neptun from './assets/zdjecia/baner-oforum-neptun-hd.jpg';
import zuraw from './assets/zdjecia/zuraw-noc-1600.jpg';
import type { KluczStrony } from './i18n/pl';
import type { KluczBanera } from './lib/niebo';

export type Dzial = 'program' | 'rejestracja' | 'uczestnicy' | 'pobyt' | 'o-forum';

export interface ZdjecieBanera {
  plik: ImageMetadata;
  /** Co przedstawia (galeria O Gdańsku; w banerze zdjęcie jest dekoracyjne). */
  opis: string;
}

export const ZDJECIA = {
  panorama: { plik: panorama, opis: 'Panorama Głównego Miasta znad Motławy' },
  dachy: { plik: dachy, opis: 'Dachy Starego Miasta w Gdańsku' },
  kamienice: { plik: kamienice, opis: 'Kamienice Głównego Miasta' },
  panoramaNoca: { plik: panoramaNoca, opis: 'Nabrzeże Motławy nocą' },
  neptun: { plik: neptun, opis: 'Fontanna Neptuna na Długim Targu' },
  zuraw: { plik: zuraw, opis: 'Żuraw nad Motławą nocą' },
} satisfies Record<string, ZdjecieBanera>;

/** Zdjęcie banera każdego działu. */
export const BANERY: Record<Dzial, ZdjecieBanera> = {
  program: ZDJECIA.panorama,
  rejestracja: ZDJECIA.dachy,
  uczestnicy: ZDJECIA.kamienice,
  pobyt: ZDJECIA.panoramaNoca,
  'o-forum': ZDJECIA.neptun,
};

/**
 * Gwiazdozbiór banera: dział, Panel uczestnika i jego podstrony (Trójkąt Mniejszy – kolor i zdjęcie
 * zostają z Rejestracji) albo strony tekstowe spoza działów (Lutnia).
 */
export function kluczBanera(strona: KluczStrony, dzial: Dzial | null): KluczBanera {
  if (strona === 'panel' || strona.startsWith('panel/')) return 'panel';
  return dzial ?? 'info';
}
