// Szukanie w wiki: samo dopasowanie, bez strony. Dane przychodzą z /wiki/szukaj.json (nazwy, inne nazwy, pierwsze zdania) i z
// /wiki/szukaj-tekst.json (treść kart), które powstają przy budowaniu z samych kart (indeks-szukania.js).
//
// Kolejność: nazwa karty, potem jej inne nazwy (angielska, tytuł z wyszukiwarki, słowa, którymi inne karty do niej linkują, i słowa
// z slowa.js), potem pierwsze zdanie, na końcu treść. Pytanie bez polskich znaków znajduje słowa z nimi, a słowo wpisane z polskimi
// znakami musi się z nimi zgadzać (lęk to nie lek). Odmiana słowa nie przeszkadza.

export const plasko = (t) => String(t).toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// słowo w dwóch postaciach: o, jak je napisano, i p, bez polskich znaków; każde raz, więc porównania są tanie
const SLOWNIK = new Map();
const slowo = (o) => { let s = SLOWNIK.get(o); if (!s) { const p = plasko(o); SLOWNIK.set(o, (s = { o, p, pl: p !== o })); } return s; };
// skrót z kropkami to jedno słowo: H.M. i hm znaczą to samo
export const slowa = (t) => (String(t).toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+(?:\.[\p{L}\p{N}]+)*\.?/gu) || [])
  .map((s) => slowo(/^(?:\p{L}\.)+\p{L}?\.?$/u.test(s) ? s.replace(/\./g, '') : s.replace(/\.$/, '')));

// słowa pytania, które nie mówią, o czym ono jest
const MALE = new Set(('a aby ale albo ani az bez bo by byc byl byla czego czemu czy czym co cos dla dlaczego do dlatego facet gdy gdzie i ich ile im inni innych ja jak jaka jaki jakie jakies jest jestem jej jego ' +
  'kiedy kim kto ktora ktore ktory ktos ktorego ktorej lub ma maja mam mamy mi mnie moj moja moje moze mozna moga my na nad nam nas nie nic o od on ona oni oraz po pod przed przez przy sa sam sama samego siebie sie skad ' +
  'sobie swoj swoja ta tak taka taki takie tam te tego tej ten to toba tu tutaj twoj u w we wedlug wiec wie wiem z za ze zeby znaczy oznacza definicja przyklad przyklady roznica roznice rozni miedzy polsku polega dziala dzialaja the of is what how why in and a').split(' '));

const wazne = (ws) => ws.filter((s) => !MALE.has(s.p));

const wspolny = (a, b) => { let i = 0; const n = Math.min(a.length, b.length); while (i < n && a[i] === b[i]) i++; return i; };
// reszta słowa po wspólnym początku wygląda jak polska końcówka: stres i strefa nie są odmianą jednego słowa
const koncowka = (s) => !s || /^(?:[aeiouyjcklmntw]|s[ctz])/.test(s);
// jak dobrze słowo z pytania pasuje do słowa z karty: 1 to samo, mniej dla odmiany i początku słowa, 0 nic
function plaska(q, w) {
  if (q === w) return 1;
  const n = q.length, m = w.length;
  if (n < 3 || m < 3) return 0;
  if (w.startsWith(q)) return n >= 4 ? Math.max(0.72, 0.97 - (m - n) * 0.03) : m - n <= 2 ? 0.7 : 0.35;
  let k = wspolny(q, w);
  if (k < n && k < m && ((/[crsd]$/.test(q.slice(0, k)) && /[hz]/.test(q[k])) || (/[crsd]$/.test(w.slice(0, k)) && /[hz]/.test(w[k])))) k--;   // wspólny początek nie dzieli dwuznaku: strach i stracił
  // odmiana: wspólny początek i krótkie, różne końcówki (hipokampie, hipokampem; pamięć, pamięci; sieci, sieć)
  if ((k === n || k === m) && Math.abs(n - m) === 1 && k < 5 && /[bdfgjklnprstz]$/.test(n > m ? q : w)) return 0;   // góry i goryl to dwa słowa
  const rq = q.slice(k), rw = w.slice(k);
  if (!(rq === 's' && !rw) && (!koncowka(rq) || !koncowka(rw))) return 0;   // samo s to angielska liczba mnoga (affordances)
  const luz = k >= 8 ? 5 : 3;
  if (k >= 3 && n - k <= luz && m - k <= luz + 1 && k >= Math.max(3, Math.ceil(Math.max(n, m) * 0.62))) return 0.9 - (n - k + m - k) * 0.03;
  return 0;
}
const bezO = (c) => (c === 'ó' ? 'o' : c);   // ból i boli, móc i mogę: wymiana ó na o to odmiana
export function zgodnosc(q, w) {
  const z = plaska(q.p, w.p);
  if (!z || !q.pl) return z;
  const k = wspolny(q.p, w.p), ile = q.p === w.p ? k : k - 1;   // ostatnia wspólna litera mięknie w odmianie (pamięć, pamięci)
  for (let i = 0; i < ile; i++) if (bezO(q.o[i]) !== bezO(w.o[i])) return 0;
  return z;
}
// literówka: jedna zmiana w słowie od pięciu liter, dwie od dziewięciu
function literowka(q, w) {
  q = q.p; w = w.p;
  const n = q.length, m = w.length, max = n >= 9 && q[0] === w[0] ? 2 : n >= 5 ? 1 : 0;
  if (!max || Math.abs(n - m) > max || (q[0] !== w[0] && n < 7)) return 0;
  let p2 = [], p = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const c = [i]; let min = i;
    for (let j = 1; j <= m; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (q[i - 1] === w[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && q[i - 1] === w[j - 2] && q[i - 2] === w[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
      if (c[j] < min) min = c[j];
    }
    if (min > max) return 0;
    p2 = p; p = c;
  }
  return p[m] <= max ? 0.6 : 0;
}

const PAMIEC = new WeakMap();   // policzone słowa, od nowa po wczytaniu treści
const WAGA = { nazwa: 12, inna: 8, dalsza: 4, zdanie: 3, tekst: 1, pytanie: 4 };

const napis = (ws) => ws.map((s) => s.p).join(' ');

// karty: [{ h, u, k, en: [], inne: [], dalsze: [], d }]; teksty: null albo { u: 'treść' }
export function przygotuj(karty) {
  return karty.map((x, i) => { const n = slowa(x.h), inne = x.en.concat(x.inne).map(slowa);
    const pola = [['nazwa', n], ...inne.map((t) => ['inna', t]), ...(x.dalsze || []).map((t) => ['dalsza', slowa(t)]), ['zdanie', slowa(x.d)]].map(([p, ws]) => [p, ws, wazne(ws).length]);
    const pyt = (x.pyt || []).map((t) => wazne(slowa(t))).filter((ws) => ws.length);
    return { ...x, i, pola, pyt, calosci: [n, ...inne].map(napis), zlepki: [n, ...inne].map((t) => t.map((s) => s.p).join('')) }; });
}
export function przygotujTeksty(W, teksty) {
  PAMIEC.delete(W);
  W.forEach((x) => { const m = new Map(), ws = slowa(teksty[x.u] || ''); ws.forEach((s) => m.set(s, (m.get(s) || 0) + 1)); x.tekst = m; x.dl = ws.length; });
}

// w ilu kartach stoi słowo z pytania; słowo z wielu kart (mózg, sieć, badanie) mówi o karcie mniej niż rzadkie (goryl, pręt)
const wIluKartach = (W, q) => { let M = PAMIEC.get(W); if (!M) PAMIEC.set(W, (M = new Map())); if (M.has(q)) return M.get(q); let c = 0; for (const x of W) { let jest = false; for (const [, ws] of x.pola) if (ws.some((w) => zgodnosc(q, w) >= 0.7)) { jest = true; break; }
  if (!jest && x.tekst) for (const w of x.tekst.keys()) if (w.p[0] === q.p[0] && zgodnosc(q, w) >= 0.7) { jest = true; break; }
  if (jest) c++; } M.set(q, c); return c; };

function punkty(x, q, porownaj) {
  let best = 0;
  for (const [pole, ws, ile] of x.pola) for (const w of ws) {
    const z = porownaj(q, w); if (!z) continue;
    // słowo, które samo jest całą nazwą, waży więcej niż to samo słowo w długiej nazwie
    const s = WAGA[pole] * z * (pole === 'zdanie' ? 1 : 1 / (1 + 0.16 * (ile - 1)));
    if (s > best) best = s;
  }
  return best;
}
function punktyTekstu(x, q) {
  if (!x.tekst || q.p.length < 3) return 0;
  let ile = 0;
  x.tekst.forEach((c, w) => { const z = w.p[0] === q.p[0] ? zgodnosc(q, w) : 0; if (z >= 0.7) ile += c * z; });
  return ile ? WAGA.tekst * (1 + Math.log(ile)) * (1 + 40 / (400 + x.dl)) : 0;
}

// pytanie karty z pytania.js: ile ważnych słów wpisanego pytania w nim stoi. Liczy się od dwóch słów i od większości pytania, bo jedno słowo
// (procent, studia) trafia tam przypadkiem i nie mówi, że karta na nie odpowiada
function zPytan(x, Q, porownaj) {
  let best = null;
  for (const ws of x.pyt) { const z = Q.map((q, i) => Math.max(...ws.map((w) => porownaj[i](q, w)))), n = z.filter((v) => v >= 0.6).length; if (n >= 2 && n / Q.length >= 0.6 && (!best || n > best.n)) best = { n, z }; }
  return best;
}

// wynik: x karta, s punkty, pokryte część pytania, którą karta ma, zNazwy trafienie w nazwę albo inne nazwy, oTym: najrzadsze słowo
// pytania stoi w nazwie, innych nazwach albo pierwszym zdaniu, a nie tylko gdzieś w treści
export function szukaj(W, pytanie, ile = 8) {
  const wszystkie = slowa(pytanie); if (!wszystkie.length) return [];
  const wz = wazne(wszystkie), Q = wz.length ? wz : wszystkie, caly = napis(Q), surowy = napis(wszystkie);
  const C = Q.map((q) => wIluKartach(W, q)), R = C.map((c) => (c ? Math.max(0.25, Math.min(1.6, Math.log((W.length + 1) / c) / 2.6)) : 1.6));
  const sumaR = R.reduce((a, b) => a + b, 0), sklejone = Q.map((q) => q.p).join(''), rzadkie = R.map((v, i) => (v >= Math.max(...R) * 0.85 ? i : -1)).filter((i) => i >= 0);
  // literówki tylko dla słowa, którego nie ma w żadnej karcie: smutek jest w kartach, więc nie szuka skutku
  const porownaj = C.map((c) => (c ? zgodnosc : (q, w) => zgodnosc(q, w) || literowka(q, w)));
  const r = W.map((x) => {
    const A0 = Q.map((q, i) => punkty(x, q, porownaj[i])), pyt = zPytan(x, Q, porownaj), A = pyt ? A0.map((a, i) => Math.max(a, WAGA.pytanie * pyt.z[i])) : A0, p = A.map((a, i) => { const b = punktyTekstu(x, Q[i]); return a ? a + b * 0.4 : b; });
    const traf = p.filter(Boolean).length, zlepek = sklejone.length >= 6 && x.zlepki.includes(sklejone);
    if (!traf && !zlepek) return null;
    const pokryte = p.reduce((a, v, i) => a + (v ? R[i] : 0), 0) / sumaR;
    let s = p.reduce((a, v, i) => a + v * R[i], 0) * Math.pow(pokryte, 2) + (zlepek ? 20 : 0);
    // całe pytanie jest nazwą karty albo jej początkiem
    const cale = x.calosci.some((c) => c === caly || c === surowy);
    if (cale) s += 20; else if (x.calosci.some((c) => c.startsWith(caly + ' ') || c.startsWith(surowy))) s += 5;
    return { x, s, traf, pokryte: traf ? pokryte : 1, zNazwy: zlepek || cale || p.some((v) => v >= 3.2), oTym: zlepek || cale || !!pyt || rzadkie.some((i) => A0[i] > 0) };
  }).filter(Boolean);
  const pelne = r.filter((e) => e.traf === Q.length), z = pelne.length ? pelne.concat(r.filter((e) => e.traf < Q.length && e.zNazwy)) : r;
  z.sort((a, b) => b.s - a.s || a.x.h.localeCompare(b.x.h, 'pl'));
  const prog = z.length ? Math.min(z[0].s * 0.2, 3) : 0;
  return z.filter((e) => e.s >= prog).slice(0, ile);
}

// zdanie karty, w którym stoją wszystkie ważne słowa pytania
export function zdanieZ(tekst, pytanie) {
  const Q = wazne(slowa(pytanie)); if (!Q.length || !tekst) return '';
  for (const z of tekst.split(/(?<=[.!?…)”])\s+(?=[„(]?[A-ZĄĆĘŁŃÓŚŹŻ])/)) { const ws = slowa(z); if (Q.every((q) => ws.some((w) => zgodnosc(q, w) >= 0.7))) return z; }
  return '';
}

// czy w tekście stoi któreś ważne słowo pytania
export const trafia = (pytanie, tekst) => { const Q = wazne(slowa(pytanie)), T = slowa(tekst); return Q.some((q) => T.some((w) => zgodnosc(q, w) >= 0.7)); };
