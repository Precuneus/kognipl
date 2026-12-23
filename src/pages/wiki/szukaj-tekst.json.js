// treść kart do szukania w wiki, wczytywana dopiero, gdy ktoś zacznie pisać (szukaj-klient.js)
import { TEKSTY } from '../../karty/indeks-szukania.js';
export const GET = () => new Response(JSON.stringify(TEKSTY), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
