/**
 * Mapa nieba na okładkę telefonu jako osobny obraz SVG (src/lib/niebo.ts – obrazNieba, glowna.css – .okl__niebo-obraz).
 */
import type { APIRoute } from 'astro';
import { obrazNieba } from '../lib/niebo';

export const GET: APIRoute = () => new Response(obrazNieba(), { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
