/**
 * Dane do eksportu „Mojego planu” do pliku .ics: { id: zdarzenie } dla każdego wystąpienia.
 * Pobierane dopiero po kliknięciu „Pobierz cały plan (.ics)”.
 */
import type { APIRoute } from 'astro';
import { MIEJSCE_OBRAD } from '../../config';
import { sciezka } from '../../i18n';
import { publikacja } from '../../data/zrodlo';
import { zdarzenieIcs } from '../../data/ics';

export const GET: APIRoute = async ({ site }) => {
  const p = await publikacja();
  const dane = Object.fromEntries(
    p.wystapienia.map((w) => {
      const adres = new URL(`${sciezka('program/wystapienia')}${w.id}/`, site).href;
      return [w.id, zdarzenieIcs(p, w, adres, MIEJSCE_OBRAD)];
    }),
  );
  return new Response(JSON.stringify({ wygenerowano: p.wygenerowano, wystapienia: dane }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
