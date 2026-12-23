// nazwy, inne nazwy i pierwsze zdania kart do szukania w wiki (szukaj-klient.js)
import { INDEKS_SZUKANIA, PYTANIA, ILE_PIERWSZYCH } from '../../karty/indeks-szukania.js';
export const GET = () => new Response(JSON.stringify({ karty: INDEKS_SZUKANIA, pytania: PYTANIA, pierwsze: ILE_PIERWSZYCH }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
