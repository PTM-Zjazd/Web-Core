/**
 * Treść panelu „Sesje równoległe” (src/components/program/ZrodlaBlokow.astro): w trwającym bloku
 * dopisuje „trwają teraz” i zamienia „Pierwszy referat” na bieżący. Wspólne dla Programu i Na miejscu.
 */
import { minuty, type Chwila } from './wspolne';

export function oznaczTrwajaceBloki(chwila: Chwila): void {
  const korzen = document.querySelector<HTMLElement>('[data-zrodla-blokow]');
  if (!korzen) return;
  for (const zrodlo of korzen.querySelectorAll<HTMLElement>('[data-blok-zrodlo]')) {
    if (zrodlo.dataset.dzien !== chwila.dzien) continue;
    const trwa = minuty(zrodlo.dataset.od ?? '') <= chwila.minuty && chwila.minuty < minuty(zrodlo.dataset.do ?? '');
    if (!trwa) continue;
    zrodlo.dataset.metaBazowa ??= zrodlo.dataset.meta ?? '';
    zrodlo.dataset.meta = `${zrodlo.dataset.metaBazowa} · ${korzen.dataset.trwaja}`;
    for (const sesja of zrodlo.querySelectorAll<HTMLElement>('.sesja-w-bloku')) {
      const pole = sesja.querySelector<HTMLElement>('[data-referat-teraz]');
      const obecny = [...sesja.querySelectorAll<HTMLElement>('[data-referaty] [data-od]')].find(
        (r) => minuty(r.dataset.od ?? '') <= chwila.minuty && chwila.minuty < minuty(r.dataset.do ?? ''),
      );
      if (!pole || !obecny) continue;
      const etykieta = document.createElement('b');
      etykieta.className = 'na-zywo';
      etykieta.textContent = korzen.dataset.terazDuze ?? '';
      pole.replaceChildren(etykieta, ` ${obecny.textContent ?? ''}`);
    }
  }
}
