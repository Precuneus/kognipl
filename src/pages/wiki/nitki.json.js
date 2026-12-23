// zdania na nitkach krajobrazu wiki, wczytywane dopiero, gdy ktoś wskaże kartę (graf-klient.js)
import { NITKI } from '../../karty/nitki.js';
export const GET = () => new Response(JSON.stringify(NITKI), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
