// nazwy, inne nazwy i pierwsze zdania kart do szukania w wiki (szukaj-klient.js)
import { INDEKS_SZUKANIA, PYTANIA } from '../../karty/indeks-szukania.js';
export const GET = () => new Response(JSON.stringify({ karty: INDEKS_SZUKANIA, pytania: PYTANIA }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
