// Które włókna należą do wybranych miejsc (jego słowa, 2027-01-01: *rethink how the connections between and from works cause they are apparently
// off*). Jedna zasada dla każdego miejsca, sieci, płata, obszaru i kawałka klikniętego na mózgu: włókno należy do miejsca, w którym leży jego koniec.
// `od` to włókna, które z wybranego miejsca wychodzą, `miedzy` to te z nich, które kończą się w innym wybranym miejscu, więc `miedzy` zawsze zawiera się
// w `od`. Wcześniej miejscem był tylko obszar, a włókna brał z całej swojej parceli: płat i sieć w polu nie liczyły się wcale, więc przy trzech miejscach
// przycisk „między” był szary, a z trzonu jądra ogoniastego wychodziły włókna, z których cztery na pięć kończą się w jego głowie.
import { wczytajWlokna, wczytajCale, stronaPar, indeks, PRZEDMURZE } from './polaczenia.js';
import { wczytajDroge } from './drogi.js';
import BLADE from './blade.json';
// Włókna, dla których Atlas nie ma potwierdzenia poza skanem (jego słowa, 2027-01-01: *we can go with the fainter lines for the connections we are not sure*).
// O włóknie rozstrzygają jego własne końce. Po jednej stronie mózgu, kiedy leżą co najmniej 60 mm od siebie, jest pewne, jeśli jego parcele łączą silne
// połączenia u makaka przeniesione na mózg człowieka (Huang i in. 2026; `pary` to te, których nie łączą) albo jeśli pęczek znaleziony w sekcjach ludzkich mózgów
// łączy zakręty, w których leżą końce (`sekcja`). Między półkulami jest pewne, kiedy kończy się nie dalej niż 30 mm od miejsca naprzeciwko. Spis pisze
// `niepewne.py` w potoku rysunków Atlasu. Do tego wieczoru rozstrzygały środek i główny zakręt parceli, więc włókna wyspy do płata ciemieniowego brały jasność
// od pęczka, który zaczyna się obok, w korze słuchowej (przegląd)
const PARY = new Set(BLADE.pary), numer = (i, j) => Math.min(i, j) * 400 + Math.max(i, j);
const odstep = ({ L, od }, l, s) => { const p = od[l] * 3, q = (od[l + 1] - 1) * 3; return Math.hypot(s * L[p] - L[q], L[p + 1] - L[q + 1], L[p + 2] - L[q + 2]); };
const SEKCJE = new Map(); BLADE.sekcja.forEach((s, r) => s.forEach((xs, b) => xs.forEach((n) => { const q = SEKCJE.get(n) || [0, 0]; q[b] |= 1 << r; SEKCJE.set(n, q); })));
const zakret = (O, e) => { const n = O.NAZWY[rozloz(e)[1]] || ''; return SEKCJE.get(n.startsWith('zakręt czołowy górny') ? 'zakręt czołowy górny' : n) || [0, 0]; };
const wSekcji = (O, a, b) => { const p = zakret(O, a), q = zakret(O, b); return !!((p[0] & q[1]) | (p[1] & q[0])); };

// Koniec włókna to parcela, struktura i sieć w miejscu, w którym dotyka narysowanego mózgu, w jednej liczbie (`rozloz` ją rozkłada). Po lewej i pod korą to
// najbliższe pole własnej parceli. Prawa półkula jest na rysunku odbiciem lewej, a jej włókna kończą się tam, gdzie kończą się naprawdę, więc jej kora
// oddaje najbliższe pole, czyjekolwiek jest: z parceli włókna prawie połowa końców prawej sieci istotności stała w barwie innej sieci (audyt 2027-01-01)
const KROKI = []; for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) KROKI.push([x, y, z, x * x + y * y + z * z]);
KROKI.sort((a, b) => a[3] - b[3]);
const zloz = (p, a, y) => (p * 256 + a) * 32 + y;
export const rozloz = (e) => [Math.floor(e / 8192), Math.floor(e / 32) % 256, e % 32];
function koniec(D, O, vol, k, x, y, z) {
  const [NX, NY, NZ] = O.wymiar, [X0, Y0, Z0] = O.poczatek, kr = O.krok, str = stronaPar(k), ch = str ? D.R : D.L, v = k < 400 ? (k % 200) + 1 : k >= PRZEDMURZE ? 208 : 201 + (k - 400) % 7, NV = NX * NY * NZ, czyjekolwiek = k < 400 && str === 1;
  const xi = Math.round((-Math.abs(x) - X0) / kr), yi = Math.round((y - Y0) / kr), zi = Math.round((z - Z0) / kr);
  for (const [a, b, c, d] of KROKI) {
    if (d > 16) break;
    const p = xi + a, q = yi + b, r = zi + c; if (p < 0 || q < 0 || r < 0 || p >= NX || q >= NY || r >= NZ) continue;
    const i = (q * NZ + r) * NX + p, w = ch[i]; if ((czyjekolwiek ? w > 0 && w <= 200 : w === v) && vol[2 * NV + i]) return zloz(indeks(w, str), vol[2 * NV + i], k < 400 ? vol[3 * NV + i] : 0);
  }
  return zloz(k, D.meta.parcele[k][1], D.meta.parcele[k][2] || 0);
}
// końce włókien jednej pary, liczone raz na parę
const KONCE = new WeakMap();
function konce(D, O, vol, i, j, w) {
  if (KONCE.has(w)) return KONCE.get(w);
  const a = new Int32Array(w.n), b = new Int32Array(w.n), { L, od } = w;
  for (let l = 0; l < w.n; l++) { const p = od[l] * 3, q = (od[l + 1] - 1) * 3; a[l] = koniec(D, O, vol, i, L[p], L[p + 1], L[p + 2]); b[l] = koniec(D, O, vol, j, L[q], L[q + 1], L[q + 2]); }
  const k = [a, b]; KONCE.set(w, k); return k;
}

// M: miejsca { id, kand, duze, szuka, rozmiar, jest(p, a, y) }: kand to parcele, z których miejsce czyta pliki, duze to sieć i płat, które biorą włókna z
// jednego lekkiego pliku całego mózgu, szuka to miejsce w korze prawej półkuli, które z tego pliku dowiaduje się, czyje włókna jeszcze się w nim kończą, a
// jest mówi, czy koniec w parceli p, strukturze a i sieci y leży w tym miejscu. Miejsce pod korą może mieć jeszcze drugi(p, a, y): włókno liczy się w nim tylko
// wtedy, kiedy jego drugi koniec leży w korze, z którą łączy to miejsce anatomia (`anatomia.js`), bo koniec w głębi mózgu bywa przypadkowy.
// Wynik: wiazki, od najsilniejszej, { L, wl: [[pierwszy punkt, punkty]], wstecz, pocz, kon, partner, siec, s, luk }, gdzie pocz i kon to numery miejsc na
// początku i na końcu, blada, kiedy włókna nie mają potwierdzenia poza skanem, kon −1, kiedy włókno kończy się poza wybranymi; ile: liczba wiązek każdego miejsca; partnerzy: co leży na drugim końcu włókien
// każdego miejsca, Map koniec -> włókna w traktogramie; wlasne: to samo dla końców, które leżą w samym miejscu, a drugim końcem sięgają innego wybranego
const PALEC = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
export async function policz({ D, O, vol, url, M, pokaz, palec = PALEC }) {
  const nieMa = M.length ? M[0].nieMa : null;
  const cale = M.some((m) => m.duze || m.szuka) ? await wczytajCale(url) : null, K = new Set(M.filter((m) => !m.duze).flatMap((m) => m.kand));
  for (const m of M.filter((x) => x.szuka && !x.duze)) {
    const ile = new Map(), policzKoniec = (k, e) => { const q = ile.get(k) || [0, 0]; q[1]++; if (m.jest(...rozloz(e))) q[0]++; ile.set(k, q); };
    for (const w of cale) { if (!stronaPar(w.i) && !stronaPar(w.j)) continue; const [a, b] = konce(D, O, vol, w.i, w.j, w); for (let l = 0; l < w.n; l++) { policzKoniec(w.i, a[l]); policzKoniec(w.j, b[l]); } }
    ile.forEach(([t, n], k) => { if (t > 1 && t >= 0.08 * n) K.add(k); });
  }
  const zPrzedmurzem = [0, 1].map((h) => ([...K].some((k) => k < 400 && stronaPar(k) === h) && !K.has(PRZEDMURZE + h) ? wczytajWlokna(url, PRZEDMURZE + h) : null)), pliki = await Promise.all([...K].map((k) => wczytajWlokna(url, k).then((W) => [k, W])));
  const W = new Map(pliki), byly = new Map(), wynik = [], partnerzy = M.map(() => new Map()), pewni = M.map(() => new Set()), pewniWlasni = M.map(() => new Set()), wlasne = M.map(() => new Map()), ile = M.map(() => 0);
  const gdzie = (e) => { let g = byly.get(e); if (!g) { const x = rozloz(e); g = []; M.forEach((m, i) => { if (m.jest(...x)) g.push(i); }); byly.set(e, g); } return g; };
  // miejsce w miejscu, zakręt w swoim płacie: koniec nosi barwę mniejszego z nich
  const mniejsze = (xs) => xs.reduce((p, i) => (p < 0 || M[i].rozmiar < M[p].rozmiar ? i : p), -1);
  // jedna para parcel, włókna od i do j; te same dwa końce w tych samych miejscach to włókno wewnątrz nich, więc nie jest ich połączeniem
  const zAnatomia = (xs, drugi) => (xs.some((x) => M[x].drugi) ? xs.filter((x) => !M[x].drugi || M[x].drugi(...rozloz(drugi))) : xs);
  const para = (i, j, w, a, b, s, liczba) => {
    const gr = new Map(), kora = i < 400 && j < 400 && !!w, przez = kora && stronaPar(i) !== stronaPar(j), wPary = kora && !przez && PARY.has(numer(i, j));
    for (let l = 0; l < a.length; l++) {
      const blada = (przez && odstep(w, l, -1) > 30) || (wPary && odstep(w, l, 1) >= 60 && !wSekcji(O, a[l], b[l]));
      // połączenie, którego anatomia nie zna, odpada z obu stron: płat potyliczny wymieniał skorupę, a skorupa jego nie (audyt, 2027-01-02)
      if (nieMa && (i >= 400 || j >= 400) && (nieMa(rozloz(a[l]), rozloz(b[l])) || nieMa(rozloz(b[l]), rozloz(a[l])))) continue;
      const p = zAnatomia(gdzie(a[l]), b[l]); let q = zAnatomia(gdzie(b[l]), a[l]); if (!p.length && !q.length) continue;
      const tu = p.filter((x) => !q.includes(x)), tam = q.filter((x) => !p.includes(x));
      // miejsce po obu stronach ma też włókna między swoimi półkulami: oba końce leżą w nim, ale po dwóch stronach; „między” mówi o różnych miejscach, więc je pomija
      if (!tu.length && !tam.length) { const wSobie = pokaz === 'miedzy' || stronaPar(i) === stronaPar(j) ? [] : p.filter((x) => M[x].obie); if (!wSobie.length) continue; tu.push(...wSobie); q = []; }   // nowa lista, bo `gdzie` oddaje tę samą przy każdym pytaniu
      if (w && !blada) { for (const x of tu) pewni[x].add(b[l]); for (const x of tam) pewni[x].add(a[l]); }
      if (w) { for (const x of tu) partnerzy[x].set(b[l], (partnerzy[x].get(b[l]) || 0) + liczba / a.length); for (const x of tam) partnerzy[x].set(a[l], (partnerzy[x].get(a[l]) || 0) + liczba / a.length); }
      const laczy = (tu.length && q.length) || (tam.length && p.length);
      if (w && laczy && !blada) { for (const x of p) pewniWlasni[x].add(a[l]); for (const x of q) pewniWlasni[x].add(b[l]); }
      if (w && laczy) { for (const x of p) wlasne[x].set(a[l], (wlasne[x].get(a[l]) || 0) + liczba / a.length); for (const x of q) wlasne[x].set(b[l], (wlasne[x].get(b[l]) || 0) + liczba / a.length); }
      if (pokaz === 'miedzy' && !laczy) continue;
      const wstecz = !p.length, e1 = mniejsze(tu.length ? tu : p), e2 = mniejsze(tam.length ? tam : q), pocz = wstecz ? e2 : e1, kon = laczy ? e2 : -1, kl = pocz + ',' + kon + (blada ? ',b' : '');
      if (!gr.has(kl)) gr.set(kl, { L: w && w.L, wl: [], wstecz, pocz, kon, a: wstecz ? j : i, partner: wstecz ? i : j, s, luk: !w, blada, ma: new Set(), sieci: new Map(), liczba });
      const g = gr.get(kl); (laczy ? p.concat(q) : tu.concat(tam)).forEach((x) => g.ma.add(x)); { const y = (wstecz ? a[l] : b[l]) % 32; g.sieci.set(y, (g.sieci.get(y) || 0) + 1); } g.wl.push(w ? [w.od[l], w.od[l + 1] - w.od[l], a[l], b[l]] : null);
    }
    const razem = new Map(); for (const g of gr.values()) { const k = g.pocz + ',' + g.kon; razem.set(k, (razem.get(k) || 0) + g.wl.length); }
    for (const g of gr.values()) { g.czesc = g.wl.length / razem.get(g.pocz + ',' + g.kon); g.siec = [...g.sieci].sort((x, y) => y[1] - x[1])[0][0]; g.male = [...g.ma].some((x) => !M[x].duze); if (g.luk && !g.male) continue; g.ma.forEach((x) => ile[x]++); wynik.push(g); }
  };
  // siła pary: z macierzy, względem najsilniejszego partnera parceli; partner, którego macierz nie ma, a traktogram i nazwany pęczek łączą, dostaje ją z
  // liczby włókien (przegląd 2026-12-06: macierz pomijała drogi, które pokazują i traktogram, i pęczek)
  const miary = new Map(), miara = (k) => { if (!miary.has(k)) miary.set(k, [Math.max(1e-6, ...D.wlokna[k].map((x) => x[1])), Math.log1p(Math.max(1, ...(W.get(k).liczba || new Map()).values()))]); return miary.get(k); };
  const sila = (k, j, liczba) => { const [w, n] = miara(k); return D.sasiad[k].has(j) ? D.sasiad[k].get(j) / w : Math.log1p(liczba || 1) / n; };
  const srodekParceli = (k) => zloz(k, D.meta.parcele[k][1], D.meta.parcele[k][2] || 0);
  for (const [k, X] of W) {
    for (const [j, w] of X) { if (K.has(j) && j < k && k < PRZEDMURZE) continue; const [a, b] = konce(D, O, vol, k, j, w), n = X.liczba.get(j) || 1; para(k, j, w, a, b, K.has(j) ? Math.max(sila(k, j, n), sila(j, k, n)) : sila(k, j, n), n); }
    // para kory, którą łączy macierz, a traktogram nie: przerywany łuk od środka do środka; ze strukturą pod korą bez łuku, bo macierz łączy tam to samo, co
    // traktografia myli (drugi przegląd 2026-12-06: łuki gałki bladej biegły do kory ruchowej)
    if (k < 400) for (const [j] of D.wlokna[k]) if (j < 400 && !X.has(j) && !(K.has(j) && j < k)) para(k, j, null, [srodekParceli(k)], [srodekParceli(j)], sila(k, j), 0);
  }
  // przedmurza nie ma w plikach kory, więc miejsce w korze pyta o nie plik przedmurza swojej półkuli; siła pary jak u każdego partnera spoza macierzy
  for (const h of [0, 1]) {
    const X = await zPrzedmurzem[h]; if (!X) continue;
    for (const k of K) { const w = k < 400 && stronaPar(k) === h && X.get(k); if (!w) continue; const [a, b] = konce(D, O, vol, PRZEDMURZE + h, k, w), n = X.liczba.get(k) || 1; para(PRZEDMURZE + h, k, w, a, b, Math.log1p(n) / miara(k)[1], n); }
  }
  if (cale) for (const w of cale) if (!K.has(w.i) && !K.has(w.j)) { const [a, b] = konce(D, O, vol, w.i, w.j, w); para(w.i, w.j, w, a, b, w.s, w.liczba); }
  // ile włókien z wiązki: te, które łączą dwa wybrane miejsca, stoją w obu trybach tak samo gęsto; reszta tym rzadziej, im więcej miejsc i parceli, bo inaczej
  // zlewa się w kłąb; płat i sieć biorą z pary od jednego do czterech
  const jedno = M.length === 1, gest = (m) => (jedno ? 1 : M.length < 3 ? 0.4 : M.length < 5 ? 0.3 : 0.2) / Math.sqrt(Math.max(1, m.kand.length));
  for (const g of wynik) {
    g.sam = Math.min(g.wl.length, Math.max(1, Math.round(g.czesc * Math.max(palec ? 4 : 6, Math.round((palec ? 20 : 40) * g.s)))));   // ile miałaby, gdyby jej miejsce stało samo
    if (!g.male) { const x = Math.min(g.wl.length, g.liczba < 50 ? 1 : g.liczba < 200 ? 2 : g.liczba < 700 ? 3 : 4); g.ile = palec ? Math.ceil(x / 2) : x; continue; }
    const q = g.kon >= 0 ? 1 : gest(M[g.pocz]);
    // wiązka, w której są włókna pewne i blade, dzieli między nie tyle, ile miałaby jedna
    g.ile = Math.min(g.wl.length, Math.max(1, Math.round(g.czesc * Math.max(q < 0.3 ? 2 : q < 1 ? 3 : palec ? 4 : 6, Math.round((palec ? 20 : 40) * g.s * q)))));
  }
  wynik.sort((a, b) => b.s - a.s);
  // duży zakręt obok innych miejsc zostawia swoje mocniejsze połączenia, bo włókna wszystkich jego parceli zakrywały resztę
  const mam = M.map(() => 0), swoich = M.map((m, i) => wynik.filter((g) => g.male && g.kon < 0 && g.pocz === i).length);
  // słabsze zostają po jednym włóknie, a nie znikają, bo spis tego samego miejsca zmieniał się z tym, co stało obok (audyt, 2027-01-02)
  const male = wynik.filter((g) => g.male); for (const g of male) if (!(g.kon >= 0 || jedno || M[g.pocz].kand.length <= 3 || mam[g.pocz]++ < Math.ceil(swoich[g.pocz] / 2))) g.ile = 1;
  // płat i sieć mają ponad tysiąc wiązek, które razem dają pełną barwę i zakrywają mniejsze miejsce obok, więc każdy ich kawałek oddaje najpierw swoją
  // najsilniejszą, potem drugą i dalej, aż do sufitu; osobno te, które łączą wybrane miejsca, i te, które z nich wychodzą
  const przerzedz = (xs, sufit) => {
    const ktora = new Map(), po = xs.map((g) => { const r = ktora.get(g.a) || 0; ktora.set(g.a, r + 1); return [r, g]; }).sort((a, b) => a[0] - b[0] || b[1].s - a[1].s), zost = []; let n = 0;
    for (const [, g] of po) { if (n >= sufit) break; zost.push(g); n += g.ile; }
    return zost;
  };
  const duze = wynik.filter((g) => !g.male), sufity = palec ? [360, jedno ? 600 : 260] : [720, jedno ? 1400 : 560];
  const zost = male.concat(przerzedz(duze.filter((g) => g.kon >= 0), sufity[0]), przerzedz(duze.filter((g) => g.kon < 0), sufity[1])).sort((a, b) => b.s - a.s);
  // liczone przed sufitem i tak, jakby miejsce stało samo, więc spis miejsca nie zależy od sąsiadów, a każda wiązka ze spisu ma na rysunku choć jedno włókno
  const narysowane = M.map(() => new Map());
  for (const g of zost) if (!g.luk && !g.kodDrogi) for (const [, , a, b] of g.male ? g.wl.slice(0, g.sam) : g.wl.slice(0, g.ile)) for (const x of g.ma) { const p = gdzie(a).includes(x), q = gdzie(b).includes(x), e = p && (!q || M[x].obie) ? b : q && !p ? a : null; if (e !== null) narysowane[x].set(e, (narysowane[x].get(e) || 0) + 1); }
  // sufit na całość, żeby telefon obracał mózg płynnie; każda wiązka, która została, zachowuje choć jedno włókno. Te, które łączą miejsca, mają swój, żeby w
  // obu trybach stało ich tyle samo
  const przytnij = (xs, sufit) => { const razem = xs.reduce((n, g) => n + g.ile, 0); for (const g of xs) { if (razem > sufit) g.ile = Math.max(1, Math.round(g.ile * sufit / razem)); g.wl.length = g.ile; } };
  przytnij(zost.filter((g) => g.kon >= 0), palec ? 1000 : 2400); przytnij(zost.filter((g) => g.kon < 0), palec ? (jedno ? 1500 : 600) : jedno ? 3600 : 1400);
  // Nazwane drogi przez wybrane miejsca (`PRZEBIEG`): włókno należy do miejsca, przez które biegnie albo w którym się kończy; do miejsca w korze tylko, kiedy się w nim
  // kończy. Między dwoma miejscami stoi to, które dotyka obu, a miejsce w miejscu nie liczy się za drugie
  const przez = M.map(() => new Map()), kody = [...new Set(M.flatMap((m) => m.drogi || []))], zDrog = [];
  if (kody.length) {
    const T = await Promise.all(kody.map((k) => wczytajDroge(k, O))), [NX, NY, NZ] = O.wymiar, [X0, Y0, Z0] = O.poczatek, kr = O.krok, NV = NX * NY * NZ;
    const pole = (L, q) => { const x = Math.round((-Math.abs(L[q]) - X0) / kr), y = Math.round((L[q + 1] - Y0) / kr), z = Math.round((L[q + 2] - Z0) / kr); return x < 0 || y < 0 || z < 0 || x >= NX || y >= NY || z >= NZ ? 0 : vol[2 * NV + (y * NZ + z) * NX + x]; };
    kody.forEach((kod, t) => {
      const { n, L, od } = T[t], gr = new Map(), ma = M.map((m) => !!m.drogi && m.drogi.includes(kod));
      for (let l = 0; l < n; l++) {
        const p0 = od[l], p1 = od[l + 1] - 1, ile_ = M.map(() => 0), samo = M.map(() => 0);
        for (let i = p0; i <= p1; i++) {
          const a = pole(L, i * 3); if (!a) continue;
          const s = L[i * 3] > 0 ? 1 : 0, kraj = i - p0 < 3 || p1 - i < 3, tu = []; M.forEach((m, x) => { if (m.wPolu && ((ma[x] && !m.koncowe) || (kraj && (ma[x] || !m.drogi))) && m.wPolu(a, s)) tu.push(x); });
          for (const x of tu) { ile_[x] += kraj ? 2 : 1; if (tu.length === 1) samo[x]++; }
        }
        M.forEach((m, x) => { if (m.cala && m.cala.includes(kod) && (m.obie || (L[p0 * 3] > 0 ? 1 : 0) === m.str)) { ile_[x] += 2; samo[x]++; } });
        const tu = M.map((_, x) => x).filter((x) => ile_[x] >= 2); if (!tu.some((x) => ma[x])) continue;
        const dwa = tu.filter((x) => samo[x] > 0); if (pokaz === 'miedzy' && dwa.length < 2) continue;
        const pocz = mniejsze(tu), kon = dwa.length > 1 ? dwa.find((x) => x !== pocz) ?? -1 : -1, kl = pocz + ',' + kon;
        if (!gr.has(kl)) gr.set(kl, { L, wl: [], wstecz: false, pocz, kon, a: 0, partner: 0, s: 0.6, luk: false, blada: false, male: true, siec: 0, liczba: n, kodDrogi: kod, ma: new Set() });
        const g = gr.get(kl); tu.forEach((x) => g.ma.add(x)); g.wl.push([p0, p1 - p0 + 1, 0, 0]); for (const x of tu) przez[x].set(kod, (przez[x].get(kod) || 0) + 1);
      }
      for (const g of gr.values()) {
        const naj = Math.round((palec ? 0.5 : 1) * Math.min(240, (M.length === 1 ? 1500 : 900) / kody.length)), k = g.wl.length;
        if (k > naj) g.wl = Array.from({ length: naj }, (_, i) => g.wl[Math.floor(i * k / naj)]);
        g.ile = g.wl.length; g.ma.forEach((x) => ile[x]++); zDrog.push(g);
      }
    });
    zost.push(...zDrog);
  }
  // ile narysowanych włókien kończy się gdzie: spis brał liczby ze skanu, a rysunek bierze siłę z macierzy i jej logarytm, więc z zakrętu kątowego szła gruba fioletowa
  // wiązka, której nie było na liście (audyt, 2027-01-02)
  // same przerywane łuki: macierz podaje połączenie, a traktogram nie ma dla niego ani jednego włókna
  return { wiazki: zost, ile, partnerzy, przez, narysowane, pewni, pewniWlasni, wlasne, samLuk: zost.length > 0 && zost.every((g) => g.luk) };
}

// ten sam zestaw miejsc liczy się raz, choć biorą go i mózg w 3D, i przekroje z listą pod mózgiem
const PAMIEC = new WeakMap();
export function wiazkiMiejsc(x) {
  if (!PAMIEC.has(x.M)) PAMIEC.set(x.M, new Map());
  const p = PAMIEC.get(x.M); if (!p.has(x.pokaz)) p.set(x.pokaz, policz(x).catch((e) => { p.delete(x.pokaz); throw e; }));   // po błędzie następne naciśnięcie próbuje od nowa
  return p.get(x.pokaz);
}
