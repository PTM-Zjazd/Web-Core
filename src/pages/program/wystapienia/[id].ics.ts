/** Plik kalendarza jednego wystąpienia: /program/wystapienia/w001.ics */
import type { APIRoute, GetStaticPaths } from 'astro';
import { MIEJSCE_OBRAD } from '../../../config';
import { sciezka, t } from '../../../i18n';
import { plikIcs, stempelUtc } from '../../../lib/ics';
import { publikacja } from '../../../data/zrodlo';
import { zdarzenieIcs } from '../../../data/ics';

export const getStaticPaths = (async () => {
  const p = await publikacja();
  return p.wystapienia.map((w) => ({ params: { id: w.id } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params, site }) => {
  const p = await publikacja();
  const w = p.wystapienia.find((x) => x.id === params.id)!;
  const napisy = t();
  const adres = new URL(`${sciezka('program/wystapienia')}${w.id}/`, site);
  const zdarzenie = zdarzenieIcs(p, w, adres.href, MIEJSCE_OBRAD);
  return new Response(plikIcs([zdarzenie], stempelUtc(new Date(p.wygenerowano)), napisy.meta.nazwaForum), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
};
