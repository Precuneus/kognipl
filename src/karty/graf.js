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
import KRAINY from './krainy.json';
import { KARTY, card, BASE, INK, GRUPY, RDZEN, NETN, netCard, rodzinaG } from './data.js';

// u: odległość od receptorów, od 0 do 1; v: ku czemu, od zaskoczenia (−1) do wartości (1). Kolejność sieci wzdłuż u jak w oddechu
// mózgu na stronie głównej (Roj.astro, ODD_LINIA)
const SIECI = { VIS: [0.1, -0.15], SMN: [0.1, 0.17], DAN: [0.36, 0.02], VAN: [0.51, -0.64], SN: [0.51, -0.84], CN: [0.68, -0.03], DMN: [0.93, 0.02], LIM: [0.93, 0.84] };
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

// rodzina karty w krajobrazie to jej pierwsza rodzina; kraina rodziny (krainy.json) mówi, gdzie rodzina stoi
const famMap = new Map();
nodes.forEach((n) => { if (n.rola !== 'karta') return; if (!famMap.has(n.fam)) famMap.set(n.fam, []); famMap.get(n.fam).push(n); });
const fams = [...famMap.entries()].map(([f, ms]) => ({ f, g: rodzinaG(f) ?? ms[0].k.g, ms: ms.sort((a, b) => a.p[0] - b.p[0] || a.k.h.localeCompare(b.k.h, 'pl')), p: sr(ms.map((m) => m.p)) }))
  .sort((a, b) => b.ms.length - a.ms.length || a.f.localeCompare(b.f, 'pl'));

// grupy krajobrazu na szerokim ekranie: mało i prosto. k: sieć, przy której grupa stoi, st: strona kręgosłupa; pas: temat, który biegnie przez wszystkie sieci
const GRUPY_MAPY = [
  { f: 'Zmysły', k: 'VIS', st: -1, r: ['Zaburzenia widzenia', 'Oko i barwa', 'Kora wzrokowa i szlaki', 'Inne zmysły', 'Poznanie zwierząt'] },
  { f: 'Ciało i ruch', k: 'SMN', st: 1, r: ['Sterowanie ruchem', 'Schemat ciała i narzędzia', 'Propriocepcja i dotyk', 'Wprawa i ekspertyza'] },
  { f: 'Uwaga', k: 'DAN', st: -1, r: ['Uwaga'] },
  { f: 'Emocje', k: 'SN', st: 1, r: ['Konstruowanie emocji', 'Strach i stres', 'Nastrój i lęk', 'Ból i placebo'] },
  { f: 'Wybór i wartość', k: 'LIM', st: 1, r: ['Wybór i wartość', 'Uczenie ze wzmocnieniem', 'Muzyka'] },
  { f: 'Rozumowanie i planowanie', k: 'CN', st: -1, r: ['Rozumowanie i wnioskowanie', 'Rozwiązywanie problemów i planowanie', 'Funkcje wykonawcze'] },
  { f: 'Pamięć i wyobraźnia', k: 'DMN', st: -1, r: ['Systemy pamięci', 'Rekonstrukcja i wyobrażanie', 'Mapy przestrzeni', 'Przestrzenie pojęć'] },
  { f: 'Inni ludzie', k: 'DMN', st: -1, r: ['Umysły innych', 'Współpraca i konflikt', 'Więź i przywiązanie', 'Rozwój dziecka'] },
  { f: 'Ujęcia poznania', pas: -4, r: ['Ujęcia poznania', 'Nauka jako zbiorowość'] },
  { f: 'Osobowość, sprawczość i neuroróżnorodność', pas: -3, r: ['Osobowość', 'Intencja i sprawczość', 'Neuroróżnorodność'] },
  { f: 'Świadomość', pas: -2, r: ['Oznaki świadomości', 'Stany zmienione'] },
  { f: 'Język', pas: -1, r: ['Mózg języka', 'Język a myślenie', 'Rozumienie i czytanie', 'Modele językowe'] },
  { f: 'Predykcja i aktualizacja', pas: 1, r: ['Predykcja i aktualizacja'] },
  { f: 'Anatomia i pomiar mózgu', pas: 2, r: ['Anatomia mózgu', 'Sieci wielkoskalowe', 'Rytmy i fale', 'Sygnał elektryczny', 'Sygnał hemodynamiczny i magnetyczny'] },
  { f: 'Rozwój i plastyczność', pas: 3, r: ['Rozwój mózgu', 'Plastyczność i połączenia'] },
  { f: 'Neuron i synapsa', pas: 4, r: ['Budowa i elektryka neuronu', 'Przekaźnictwo synaptyczne'] },
  { f: 'Energia', bok: 'L1', r: ['Elektryczność i fale elektromagnetyczne'] },
];
// karta stoi w grupie swojej pierwszej rodziny; te dwie w grupie drugiej, bo tę wymienia ich sieć, a pierwsza nazywałaby je źle
const DRUGA = { Aleksytymia: 'Konstruowanie emocji', 'Wspomnienia z zapachu': 'Rekonstrukcja i wyobrażanie' };
const maRodzine = (f) => GRUPY_MAPY.find((q) => q.r.includes(f)), KRAINA_GRUPA = ['Ujęcia poznania', 'Ujęcia poznania', 'Anatomia i pomiar mózgu', 'Energia'];
const grupaKarty = (n) => maRodzine(n.k.r2.includes(DRUGA[n.k.h]) ? DRUGA[n.k.h] : n.fam) || n.k.r2.map(maRodzine).find(Boolean) || n.k.nets.map((y) => GRUPY_MAPY.find((q) => q.k === y[0])).find(Boolean) || GRUPY_MAPY.find((q) => q.f === KRAINA_GRUPA[n.k.g]) || GRUPY_MAPY.find((q) => q.f === 'Ujęcia poznania');
const grupy = GRUPY_MAPY.map((q) => { const xs = q.r.map((f) => fams.find((x) => x.f === f)).filter(Boolean), ms = [...xs.flatMap((x) => x.ms).filter((n) => grupaKarty(n) === q), ...nodes.filter((n) => n.rola === 'karta' && !q.r.includes(n.fam) && grupaKarty(n) === q)]; return { f: q.f, k: q.k || null, st: q.st, pas: q.pas, bok: q.bok, g: xs[0].g, o: 0, b: 0, m: ms.map((m) => m.i), w: ms.map((m) => m.i), s: [], p: sr(ms.map((m) => m.p)).map(r3) }; });
{ const poza = fams.filter((x) => !GRUPY_MAPY.some((q) => q.r.includes(x.f))); if (poza.length) console.warn('mapa wiki: rodziny bez swojej grupy (graf.js, GRUPY_MAPY), karty stoją na razie gdzie indziej: ' + poza.map((x) => x.f).join(', ')); }

export const GRAF = {
  grupy,
  base: BASE, ink: INK, sieci: SIECI, bramy: BRAMY,
  nodes: nodes.map((n) => ({ h: n.k.h, u: n.k.url, id: n.k.id, d: n.k.def, g: n.k.g, r: n.rola, kod: kodKarty.get(n.k), g: n.k.h === 'Socjologia' ? nodes.find((m) => m.k.h === 'Psychologia').k.g : n.k.g, s: n.k.nets.map((y) => y[0]), p: n.p.map(r3), deg: n.deg })),
  links,
};
