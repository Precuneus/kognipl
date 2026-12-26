// Karty: jeden zbiór kart pojęć dla całej strony (src/karty/*.md), każda pod /wiki/<slug>/.
// Karta jest publiczna, gdy ma `stan: gotowa`; link do karty jeszcze niegotowej zostaje samą nazwą.
// WIKI_SZKICE=1 buduje także szkice, tylko do podglądu przed wypchnięciem.
import D from './krainy.json';
import { OBSZARY, numerObszaru } from './obszary.js';

const notes = import.meta.glob('./*.md', { eager: true });
const SZKICE = typeof process !== 'undefined' && process.env.WIKI_SZKICE === '1';

export function slugify(t) {
  return t.replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
const unlink = (v) => String(v || '').replace(/^\[\[|\]\]$/g, '');
const strip = (t) => String(t || '').replace(/<!--\[s:[^\]]*\]-->/g, '');

// Indeks kart stoi na /wiki/, pod grafem. Karta stoi w krainie nazwanej od tego, o czym mówi: energia i pomiar, żywe ciało, doświadczanie,
// inni ludzie i AI. Żadna dyscyplina nie jest właścicielką karty; skąd rama pojęciowa pochodzi, mówi sama karta (jego słowa,
// 2026-12-23, na zdanie „sztuczna inteligencja należy do socjologii”: *in spojna we should not appeal to specific disciplines... instead, we
// can phrase where a given framework was developed historically and how it relates to the spojna kognitywistyka*; wcześniej, od 2026-11-24,
// dyscyplina › rodzina). Krainę daje pierwsza rodzina karty, więc pole `dyscyplina` w starszych kartach nie jest czytane.
export const INDEKS = '/wiki/';
export const GRUPY = D.krainy.map((g) => g.nazwa);
const famOf = {};
D.krainy.forEach((g, gi) => g.rodziny.forEach((r) => { famOf[r] = gi; }));
// rdzeń spójnej kognitywistyki: pojęcia, do których prowadzi najwięcej odnośników; w środku grafu i na swoich kartach w złocie Iskry,
// (design: kolor należy do struktury, ta sama w grafie i na karcie)
export const RDZEN = ['Kognitywistyka', 'Modele Mentalne', 'Bioinformacja', 'Predykcja', 'Zaskoczenie', 'Odległość od receptorów'];

// Kolor grupy: base do mózgu i nici, ink do tekstu na ciemnym tle.
// piąty kolor, złoty, ma rdzeń i sama Kognitywistyka
export const BASE = ['#8fa274', '#5f9a96', '#6585b0', '#8577b3', '#c89a3c'];
export const INK = ['#b3c39b', '#8fc4bf', '#9fb7da', '#b4aada', '#f0c060'];

export const NETN = { VIS: 'sieć wzrokowa', SMN: 'sieć czuciowo-ruchowa', DAN: 'sieć grzbietowa uwagi', VAN: 'sieć brzuszna uwagi', SN: 'sieć istotności', CN: 'sieć kontroli', DMN: 'sieć domyślna', LIM: 'sieć limbiczna' };
// Karta każdej sieci (jego, 2026-10-20) nosi jej pełną nazwę jako tytuł.
const NETCARD = Object.fromEntries(Object.entries(NETN).map(([k, v]) => [k, v.charAt(0).toUpperCase() + v.slice(1)]));

const blocks = (body) => strip(body).trim().split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)
  .map((b) => {
    const f = /^!\[\[([^\]]+?)\.svg\]\]$/.exec(b); if (f) return { fig: f[1] };
    // śródtytuł długiej karty: wiersz ### Tytuł, jedno albo dwa słowa nad akapitami jednego tematu (2026-12-26)
    const na = /^###\s+(.+)$/.exec(b); if (na) return { h: na[1].trim() };
    // akapit kursu: wywołanie Obsidiana > [!kurs], na stronie oświetlony snopem Iskry (jego wybór A, 2026-11-09)
    const ku = /^>\s*\[!kurs\][^\n]*\n?/.exec(b);
    if (ku) return { t: b.slice(ku[0].length).replace(/^>\s?/gm, '').replace(/\s*\n\s*/g, ' ').trim(), kurs: true };
    // scena zamykająca jako przykład: wywołanie > [!przykład], na stronie głosem opowieści (jego wybór B, 2026-11-09)
    const pr = /^>\s*\[!przyk(?:ł|l)ad\][^\n]*\n?/.exec(b);
    if (pr) return { t: b.slice(pr[0].length).replace(/^>\s?/gm, '').replace(/\s*\n\s*/g, ' ').trim(), przyklad: true };
    // tabela: wywołanie > [!tabela] Podpis, wiersze tabeli Markdown i zdania pod nią; kreskę w linku poprzedza ukośnik, jak w Obsidianie (2026-12-23)
    const ta = /^>\s*\[!tabela\]\s*([^\n]*)\n/.exec(b);
    if (ta) {
      const l = b.slice(ta[0].length).split('\n').map((x) => x.replace(/^>\s?/, '').trim()).filter(Boolean);
      const w = l.filter((x) => x.startsWith('|')).map((x) => x.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, '|').trim()));
      const pod = l.filter((x) => !x.startsWith('|')).join(' ');
      return { tab: { podpis: ta[1].trim(), glowa: w[0], wiersze: w.slice(2), pod, t: w.slice(2).flat().join(' ') + ' ' + pod } };
    }
    return { t: b.replace(/\s*\n\s*/g, ' ') };
  });

export const ALL = Object.entries(notes).map(([file, mod]) => {
  const f = mod.frontmatter;
  const stem = decodeURIComponent(file.split('/').pop().replace(/\.md$/, '')).normalize('NFC');
  const title = f['tytuł'] || stem;
  const r2 = (f.rodziny || []).map(unlink);
  r2.forEach((r) => { if (famOf[r] === undefined) throw new Error('Karta ' + stem + ': nieznana rodzina ' + r); });
  const g = r2.length ? famOf[r2[0]] : 4;
  return {
    id: slugify(title), stem, h: title, url: '/wiki/' + slugify(title) + '/',
    // tytuł w wyszukiwarce i na karcie przeglądarki, kiedy fraza, której ludzie szukają, jest dłuższa od nazwy karty (2026-12-23)
    ts: f['tytuł_strony'] || title,
    // kolor karty to kolor jej krainy, poza rdzeniem w złocie; dziedzina kognitywistyki nie ma rodziny i dostaje krainę niżej
    g, dziedzina: !r2.length && title !== 'Kognitywistyka', r2, kol: RDZEN.includes(title) ? 4 : g,
    body: blocks(mod.rawContent()),
    // sieć limbiczna jest ósmą siecią modelu, osobno od domyślnej (jego słowo, 2026-11-09: *i do not add the limbiczna network to the
    // domyslna anymore*; w soczewce z 2026-11-01 leży na osi wartości, w poprzek osi odległości od receptorów)
    nets: (f.sieci || []).map((x) => [x.kod, strip(x['powód'])]),
    nw: strip(f.bez_sieci || ''),
    l: (f['materiały'] || []).map((x) => [x['tytuł'], x.url, x.czas ? String(x.czas) : '']),
    fig: (f.ryciny || []).map((x) => x.replace(/\.svg$/, '')),
    // obszary Atlasu, w których leży miejsce karty (zmiana, bodziec, aktywność), każdy oparty na zdaniu karty; Atlas wymienia kartę przy
    // zaznaczonym obszarze (2026-11-11)
    obszary: (f.obszary || []).map((n) => { const i = numerObszaru(n); if (!i) throw new Error('Karta ' + stem + ': nieznany obszar ' + n); return i; }),
    ready: f.stan === 'gotowa',
  };
});

// definicja do dymka terminu (jego słowo, 2026-11-01: *clicking it should open a bubble with 1-2 sentences of explanations and cta in the
// bottom right to open a card in the wiki*): pierwsze jedno albo dwa zdania karty, bez cytowań i bez angielskich nazw
const defOf = (body) => {
  const b = body.find((x) => x.t); if (!b) return '';
  // skrót podany po angielskiej nazwie zostaje w opisie (EEG, MRI), reszta glosy wypada
  const s = b.t.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, c) => c || a).replace(/\{\{#?([^}|]+)(?:\|([^}]+))?\}\}/g, (_, a, c) => c || a).replace(/\s*\(ang\.[^)]*?,\s*([A-Z][A-Za-z0-9+]{1,6})\)/g, ' ($1)').replace(/\s*\(ang\.[^)]*\)/g, '').replace(/\s*\([^()]*\d{4}[^()]*\)/g, '');
  // kropka bez spacji po niej (kogni.pl, 0,1 s zapisane 0.1) nie kończy zdania (audyt 2026-11-16: opis karty kogni.pl zaczynał się od „pl”), a kropka przed małą literą
  // to skrót („pol. ucieleśniony umysł”)
  const z = s.match(/(?:[^.!?]|[.!?](?!\s|$)|\.(?=\s+[a-ząćęłńóśźż]))+[.!?](?=\s|$)/g) || [s];
  return (z[0].length < 150 && z[1] ? z[0] + z[1] : z[0]).trim();
};
ALL.forEach((k) => { k.def = defOf(k.body); });
// Słowa „spójna kognitywistyka” prowadzą do karty Kognitywistyka, której pierwsze zdanie nazywa całą dziedzinę, więc ich dymek ma własną nazwę
// i opis, słowami tej karty i kart dziedzin (audyt 2026-12-26: czterech z pięciu gości stanęło na tych słowach, a dymek objaśniał zwykłą kognitywistykę)
const SPOJNA = { h: 'Spójna kognitywistyka', def: 'Spójna kognitywistyka to propozycja jednej nauki o doświadczaniu. Możesz je wyjaśniać naraz pojęciami, które powstały w różnych dziedzinach, na przykład w fizyce, biologii, psychologii i socjologii.' };
const SPOJNEJ = /[Ss]pójn(?:a|ą|ej) kognitywisty\p{L}+/u;
// karta, która nazywa spójną kognitywistykę tylko w wierszu sieci, dostaje tam link do tego samego dymka; znacznik @spójna nie liczy się jako
// odnośnik karty, więc graf i „Linkują tutaj” zostają, jakie były
ALL.filter((k) => k.h !== 'Kognitywistyka' && !k.body.some((b) => /\[\[Kognitywistyka\|[^\]]*pójn/.test(b.t || ''))).forEach((k) => {
  const link = (t) => t.replace(SPOJNEJ, (m) => '{{@spójna|' + m + '}}');
  const i = k.nets.findIndex(([, t]) => SPOJNEJ.test(t));
  if (i >= 0) k.nets[i][1] = link(k.nets[i][1]);
});
// Karta dziedziny (Psychologia, Sztuczna inteligencja) stoi wśród kart, do których prowadzi: w krainie, w której leży ich najwięcej
const poNazwie = {}; ALL.forEach((k) => { poNazwie[k.stem] = k; poNazwie[k.h] = k; });
ALL.filter((k) => k.dziedzina).forEach((k) => {
  const ile = [0, 0, 0, 0];
  new Set([...k.body.map((b) => b.t || '').join(' ').matchAll(/\[\[([^\]|]+)/g)].map((m) => poNazwie[m[1]])).forEach((c) => { if (c && c.r2.length && !RDZEN.includes(c.h)) ile[c.g]++; });
  if (!Math.max(...ile)) throw new Error('Karta dziedziny ' + k.stem + ' nie prowadzi do żadnej karty');
  k.g = k.kol = ile.indexOf(Math.max(...ile));
});
export const KARTY = ALL.filter((k) => k.ready || SZKICE).sort((a, b) => a.h.localeCompare(b.h, 'pl'));
export const WIKI_ON = KARTY.length > 0;

const byName = {};
KARTY.forEach((k) => { byName[k.h] = k; byName[k.stem] = k; });
export const card = (name) => byName[name];
// Rodzina na karcie prowadzi do karty o tej nazwie, gdy taka jest (Predykcja, Interocepcja), a inaczej do swojego akapitu w indeksie.
// rodzina zawsze prowadzi do swojego akapitu w indeksie, także gdy nosi nazwę karty (przegląd 2026-11-25: jedna etykieta, jeden cel)
export const rodzinaUrl = (r) => (famOf[r] !== undefined ? INDEKS + '#' + slugify(r) : '');
// kolor rodziny to kolor jej krainy, jak jej tkanka w grafie, także na karcie rdzenia w złocie
export const rodzinaKol = (r) => INK[famOf[r]];
export const rodzinaG = (r) => famOf[r];
export const netCard = (kod) => byName[NETCARD[kod]];

// Każda karta stoi w wiki, a Atlas nie ma kart (jego słowa, 2026-12-01: *Every card should be in wiki, the atlas should not have cards.
// Cards in wiki should point to the atlas*; wcześniej od 2026-11-11 karty anatomii stały pod widokami Atlasu, a ich adres w wiki tam
// przekierowywał). Karta, którą Atlas zaznacza, karta każdej sieci, karta obszaru z listy obszarów i dwa przeglądy, Sieci wielkoskalowe
// w trybie Sieci i Płaty mózgu w trybie Płaty, ma w Atlasie stronę ze swoim zaznaczeniem, bez karty; `atlas` karty niesie jej adres,
// a karta w wiki prowadzi tam linkiem „Zobacz w atlasie”.
export const KARTA_OBSZARU = { 'istota biała przodomózgowia': 'Istota szara i istota biała', 'jądra podstawy': 'Drogi jąder podstawy' };
export const kartaObszaru = (n) => byName[KARTA_OBSZARU[n] || n.charAt(0).toUpperCase() + n.slice(1)];
export const ATLAS = [];
const doAtlasu = (k, s) => { if (k) k.atlas = s; ATLAS.push({ k: k || null, ...s }); };
doAtlasu(byName['Sieci wielkoskalowe'], { sciezka: '/atlas/', tryb: 'sieci' });
doAtlasu(byName['Płaty mózgu'], { sciezka: '/atlas/' + slugify('Płaty mózgu') + '/', tryb: 'platy' });
Object.keys(NETN).forEach((kod) => { const k = netCard(kod); if (k) doAtlasu(k, { sciezka: '/atlas/' + k.id + '/', tryb: 'sieci', siec: kod }); });
OBSZARY.forEach(({ nazwa }, i) => { const k = kartaObszaru(nazwa); if (k && !k.atlas) doAtlasu(k, { sciezka: '/atlas/' + k.id + '/', tryb: 'obszary', obszar: i + 1 }); });
// adresy Atlasu dla skryptu: sieć i obszar z kartą, oba przeglądy
export const STRONY = {
  sieci: '/atlas/', obszary: ATLAS[1].sciezka, platy: ATLAS[1].sciezka,
  siec: Object.fromEntries(ATLAS.filter((s) => s.siec).map((s) => [s.siec, s.sciezka])),
  obszar: Object.fromEntries(ATLAS.filter((s) => s.obszar).map((s) => [s.obszar, s.sciezka])),
};

// Tekst z [[linkami]] na odcinki: link do karty gotowej, reszta zostaje słowami.
// [[Karta|słowa]] linkuje kartę; {{Rodzina|słowa}} jej akapit w indeksie.
export function segs(t) {
  const out = [];
  const re = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\{\{([^}|]+)(?:\|([^}]+))?\}\}/g;
  let last = 0, m;
  while ((m = re.exec(t))) {
    if (m.index > last) out.push({ t: t.slice(last, m.index) });
    if (m[3] === '@spójna') {
      const k = byName.Kognitywistyka;
      out.push(k ? { t: m[4], url: k.url, color: INK[k.kol], label: SPOJNA.h, def: SPOJNA.def } : { t: m[4] });
    } else if (m[3]) {
      const fam = famOf[m[3]];
      out.push(fam !== undefined ? { t: m[4] || m[3], url: INDEKS + '#' + slugify(m[3]), color: INK[fam], label: m[3] } : { t: m[4] || m[3] });
    } else {
      const k = byName[m[1]];
      const sp = k && k.h === 'Kognitywistyka' && SPOJNEJ.test(m[2] || '');
      out.push(k ? { t: m[2] || m[1], url: k.url, color: INK[k.kol], label: sp ? SPOJNA.h : k.h, def: sp ? SPOJNA.def : k.def } : { t: m[2] || m[1] });
    }
    last = re.lastIndex;
  }
  if (last < t.length) out.push({ t: t.slice(last) });
  return out;
}

const text = (k) => k.body.map((b) => b.t || (b.tab ? b.tab.t : '')).join(' ') + ' ' + k.nets.map((n) => n[1]).join(' ');
export const backlinks = (k) => KARTY.filter((x) => x !== k && text(x).indexOf('[[' + k.stem) >= 0);


// Indeks: kraina › rodzina › karty; karta stoi przy każdej swojej rodzinie. Kolejność krain i rodzin układa IndeksWiki.
export const INDEX = D.krainy.map((g, gi) => ({
  nazwa: g.nazwa, g: gi, id: slugify(g.nazwa),
  rodziny: g.rodziny.map((r) => ({ nazwa: r, id: slugify(r), karty: KARTY.filter((k) => k.r2.indexOf(r) >= 0) })).filter((r) => r.karty.length),
}));
