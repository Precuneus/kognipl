// Krajobraz wiki: każda karta stoi tam, gdzie każe jej stać to, co sama o sobie mówi, więc miejsce coś znaczy (jego słowa, 2026-12-01: *the
// location of each discipline seems random, it must mean something*; 2026-12-23, na szkic krajobrazu: *i like the direction, review the
// details and lets implement*; przedtem pierścień rodzin z rdzeniem w środku).
//
//   światło i pomiar (fizyka) | receptory | ląd (psychologia) | inni ludzie i sztuczni agenci (socjologia), a pod lądem tkanka (biologia)
//
// Na lądzie miejsce karty liczy się z sieci wpisanych na karcie. Z receptorów trzema bramami wchodzi bioinformacja, a z wczesnych warstw
// wychodzą trzy nici (CLAUDE.md, trzy grafy): odległość przez grzbietową uwagi i kontroli ku domyślnej, zaskoczenie przez brzuszną uwagi ku
// istotności, wartość ku limbicznej. Splatają się i łączą, więc nie biegną osobnymi torami, a każda kończy się przed swoją siecią, bo biegnie
// ku niej (tendencies.md, Priors given a place). Karta bez sieci stoi pośród kart, z którymi się łączy.
// Liczone przy każdym budowaniu z samych kart, nic nie jest wpisywane ręcznie (2026-12-01: *should be always synced with the graph*); piksele
// liczy przeglądarka (graf-klient.js), żeby krajobraz wypełniał każdy ekran.
import { KARTY, card, BASE, INK, GRUPY, RDZEN, NETN, INDEX, netCard, rodzinaG } from './data.js';

// u: odległość od receptorów, od 0 do 1; v: ku czemu, od zaskoczenia (−1) do wartości (1). Kolejność sieci wzdłuż u jak w oddechu
// mózgu na stronie głównej (Roj.astro, ODD_LINIA)
const SIECI = { VIS: [0.085, -0.15], SMN: [0.115, 0.17], DAN: [0.36, 0.02], VAN: [0.42, -0.64], SN: [0.6, -0.84], CN: [0.68, -0.03], DMN: [0.93, 0.02], LIM: [0.66, 0.84] };
// trzy kategorie bioinformacji stoją w bramach, przez które wchodzi, także interocepcja, której kartę opisują sieci odległe od receptorów
const BRAMY = { Eksterocepcja: [0, -0.62], Propriocepcja: [0, 0.02], Interocepcja: [0, 0.62] };
const r3 = (v) => Math.round(v * 1000) / 1000;

const kodKarty = new Map(Object.keys(NETN).map((kod) => [netCard(kod), kod]));
const rola = (k) => (RDZEN.includes(k.h) ? 'rdzen' : kodKarty.has(k) ? 'siec' : BRAMY[k.h] ? 'brama' : k.r2.length ? 'karta' : k.h.toLowerCase() === GRUPY[k.g] ? 'dyscyplina' : 'dziedzina');
const nodes = KARTY.map((k, i) => ({ i, k, rola: rola(k), fam: k.r2[0] || null, deg: 0 }));
const nr = new Map(nodes.map((n) => [n.k, n.i]));

// odnośniki z treści karty i z powodów jej sieci, każda para raz
export const tekst = (k) => k.body.map((b) => b.t || (b.tab ? b.tab.t : '')).join(' ') + ' ' + k.nets.map((x) => x[1]).join(' ');
const pary = new Set(), links = [];
KARTY.forEach((k) => { for (const m of tekst(k).matchAll(/\[\[([^\]|#]+)/g)) { const t = card(m[1].trim()); if (!t || t === k) continue;
  const a = nr.get(k), b = nr.get(t), key = a < b ? a + '-' + b : b + '-' + a; if (!pary.has(key)) { pary.add(key); links.push([a, b]); } } });
links.forEach(([a, b]) => { nodes[a].deg++; nodes[b].deg++; });

// miejsce z sieci karty; karta bez sieci bierze środek miejsc kart, z którymi się łączy, aż układ się uspokoi. Rdzeń łączy się ze wszystkim,
// więc nikogo nie przesuwa
const sr = (ps) => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length];
const sasiedzi = nodes.map(() => []); links.forEach(([a, b]) => { sasiedzi[a].push(b); sasiedzi[b].push(a); });
nodes.forEach((n) => { const ps = n.k.nets.map((x) => SIECI[x[0]]).filter(Boolean);
  n.stale = n.rola === 'siec' ? SIECI[kodKarty.get(n.k)] : n.rola === 'brama' ? BRAMY[n.k.h] : ps.length ? sr(ps) : null; n.p = n.stale || [0.5, 0]; });
const ruchome = nodes.filter((n) => !n.stale && n.rola !== 'rdzen');
for (let it = 0; it < 80; it++) { const nowe = ruchome.map((n) => { const ps = sasiedzi[n.i].map((j) => nodes[j]).filter((m) => m.rola !== 'rdzen').map((m) => m.p); return ps.length ? sr(ps) : [0.5, 0]; }); ruchome.forEach((n, i) => { n.p = nowe[i]; }); }

// rodzina karty w krajobrazie to jej pierwsza rodzina; dyscyplina rodziny (dyscypliny.json) mówi, w której krainie stoi
const famMap = new Map();
nodes.forEach((n) => { if (n.rola !== 'karta') return; if (!famMap.has(n.fam)) famMap.set(n.fam, []); famMap.get(n.fam).push(n); });
const fams = [...famMap.entries()].map(([f, ms]) => ({ f, g: rodzinaG(f) ?? ms[0].k.g, ms: ms.sort((a, b) => a.p[0] - b.p[0] || a.k.h.localeCompare(b.k.h, 'pl')), p: sr(ms.map((m) => m.p)) }))
  .sort((a, b) => b.ms.length - a.ms.length || a.f.localeCompare(b.f, 'pl'));

// kraina nosi nazwę karty swojej dyscypliny, a gdy krainy mają własne nazwy (GRUPY), nazwę krainy, która prowadzi do swojej części indeksu
const krainy = GRUPY.map((n, g) => (nodes.some((m) => m.rola === 'dyscyplina' && m.k.g === g) ? null : { n: n.charAt(0).toUpperCase() + n.slice(1), id: INDEX[g].id }));

export const GRAF = {
  krainy, base: BASE, ink: INK, sieci: SIECI, bramy: BRAMY,
  nodes: nodes.map((n) => ({ h: n.k.h, u: n.k.url, id: n.k.id, d: n.k.def, g: n.k.g, r: n.rola, kod: kodKarty.get(n.k), p: n.p.map(r3), deg: n.deg })),
  links,
  // m: karty, które w rodzinie stoją; w: wszystkie jej karty, także te, dla których jest drugą rodziną, jak w indeksie;
  // s: sieci wpisane na jej kartach
  fams: fams.map((x) => ({ f: x.f, g: x.g, m: x.ms.map((m) => m.i), w: nodes.filter((n) => n.k.r2.includes(x.f)).map((n) => n.i), s: [...new Set(x.ms.flatMap((m) => m.k.nets.map((y) => y[0])))], p: x.p.map(r3) })),
};
