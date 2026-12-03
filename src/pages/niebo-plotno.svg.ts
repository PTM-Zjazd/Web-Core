/**
 * Źródło obracanej mapy nieba na płótnie (telefon): tarcza, rysunek i obiekty w jednym obrazie
 * (src/lib/niebo.ts – plotnoNieba, src/scripts/niebo-plotno.ts).
 */
import type { APIRoute } from 'astro';
import { plotnoNieba } from '../lib/niebo';

export const GET: APIRoute = () => new Response(plotnoNieba().svg, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
