// Indeks szukania w wiki, liczony przy każdym budowaniu z samych kart, jak graf: nowa karta, nowy odnośnik i nowe słowo w karcie są
// w szukaniu z następnym budowaniem. Nazwy i pierwsze zdania idą w /wiki/szukaj.json, treść kart osobno w /wiki/szukaj-tekst.json,
// którą przeglądarka wczytuje dopiero, gdy ktoś zacznie pisać.
import { KARTY, card, segs } from './data.js';
import { regiony, ALIASY } from './widoki.js';
import { SLOWA } from './slowa.js';
import { PIERWSZE, PYTANIA_KART } from './pytania.js';

const plaski = (t) => segs(t).map((s) => s.t).join('');
const tekstKarty = (k) => k.body.map((b) => plaski(b.t || (b.tab ? b.tab.t : ''))).join(' ') + ' ' + k.nets.map((n) => plaski(n[1])).join(' ');

// słowa, którymi inne karty prowadzą do karty: „teorią umysłu” prowadzi do Konstruowania innych umysłów
const zOdnosnikow = new Map(KARTY.map((k) => [k, new Set()]));
KARTY.forEach((k) => {
  const txt = k.body.map((b) => b.t || (b.tab ? b.tab.t : '')).join(' ') + ' ' + k.nets.map((n) => n[1]).join(' ');
  for (const m of txt.matchAll(/\[\[([^\]|#]+)\|([^\]]+)\]\]/g)) { const c = card(m[1].trim()); if (c && c !== k) zOdnosnikow.get(c).add(m[2].trim().toLowerCase().replace(/[„”"]/g, '')); }
});
Object.keys(SLOWA).forEach((h) => { if (!card(h)) console.warn('slowa.js: nie ma karty „' + h + '”'); });

// wiersz pod nazwą mówi, czym jest pojęcie, bez powtarzania nazwy: „Hipokamp to struktura…” daje „struktura…”
const bezNazwy = (h, d) => { if (!d.startsWith(h)) return d; const m = /^(?: \([^)]*\))? to /.exec(d.slice(h.length)); return m ? d.slice(h.length + m[0].length) : d; };

const karty = KARTY.map((k) => {
  const t = (k.body.find((b) => b.t) || { t: '' }).t, o = [...zOdnosnikow.get(k)];
  return {
    h: k.h, u: k.url,
    en: [...plaski(t).matchAll(/\((?:ang|łac|niem)\. ([^);]+)/g)].slice(0, 2).map((m) => m[1].trim()),
    // rodziny karty z indeksu: „lęk i stres” znajduje karty rodzin Nastrój i lęk oraz Strach i stres (audyt 2026-12-26)
    inne: (SLOWA[k.h] || []).concat(o.filter((x) => x.split(/\s+/).length <= 3), k.r2.map((r) => r.toLowerCase())),
    dalsze: o.filter((x) => x.split(/\s+/).length > 3).concat(k.ts !== k.h ? [k.ts] : []),
    pyt: (PYTANIA_KART[k.h] || []).concat(PIERWSZE.filter(([, h]) => h === k.h).map(([q]) => q)),
    d: bezNazwy(k.h, k.def),
  };
});
// obszar, który Atlas zaznacza, a wiki nie ma jego karty (ciało migdałowate, móżdżek), prowadzi do Atlasu
const atlas = regiony().filter((r) => !r[1]).map((r) => ({ h: r[0].charAt(0).toUpperCase() + r[0].slice(1), u: '/atlas/#obszar-' + r[4], en: [], inne: ALIASY[r[0]] || [], dalsze: [], d: 'obszar w Atlasie mózgu', a: 1 }));

export const INDEKS_SZUKANIA = karty.concat(atlas);
export const TEKSTY = Object.fromEntries(KARTY.map((k) => [k.url, tekstKarty(k).replace(/\s+/g, ' ').trim()]));

// puste pole podsuwa pytania, a przewijanie listy następne; każde prowadzi do karty, która na nie odpowiada (pytania.js)
Object.keys(PYTANIA_KART).forEach((h) => { if (!card(h)) console.warn('pytania.js: nie ma karty „' + h + '”'); });
const zKarta = ([p, h]) => { const k = card(h); return k ? [p, k.h, k.url] : null; };
export const PYTANIA = PIERWSZE.concat(Object.entries(PYTANIA_KART).flatMap(([h, ps]) => ps.map((p) => [p, h]))).map(zKarta).filter(Boolean);
export const ILE_PIERWSZYCH = PIERWSZE.length;
