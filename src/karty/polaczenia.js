// Połączenia w Atlasie (jego słowa, 2026-11-18: *I want the connections on the atlas, not the landing page*, potem *ok, start preparing
// the first option*): macierze HCP z ENIGMA Toolbox (Larivière i in. 2021) w 400 parcelach Schaefera i siedmiu strukturach pod korą na
// półkulę. Każde pole siatki Atlasu i każdy punkt powierzchni 3D nosi parcelę, w której leży; każda parcela ma partnerów włókien i to,
// jak blisko jej aktywność idzie z aktywnością każdej innej. Plik liczy `polaczenia.py` w potoku rysunków Atlasu; wczytuje się raz, kiedy
// czytelnik pierwszy raz otworzy tryb Połączenia, a przekroje i mózg w 3D biorą tę samą obietnicę.
import { rozpakuj } from './zgodnosc.js';
import { czytajWlokna } from './wlokna.js';
let obietnica = null;

async function gz(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return rozpakuj(r);
}

export function wczytajPolaczenia(url) {
  if (obietnica) return obietnica;
  obietnica = Promise.all([gz(url), fetch(url.replace(/\.bin$/, '.json')).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))]).then(([b, meta]) => {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const NV = dv.getUint32(0, true), nv = dv.getUint32(4, true), ne = dv.getUint32(8, true), NP = dv.getUint32(12, true);
    let o = 16;
    const kopia16 = (n, T) => { const a = new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n * 2)); o += n * 2; return a; };
    const cen10 = kopia16(NP * 3, Int16Array), ei = kopia16(ne, Uint16Array), ej = kopia16(ne, Uint16Array);
    const bajty = (n) => { const a = b.subarray(o, o + n); o += n; return a; };
    const ew = bajty(ne), L = bajty(NV), R = bajty(NV), wierz = bajty(nv), fc = bajty(NP * NP);
    const cen = new Float32Array((NP + 4) * 3);
    for (let i = 0; i < NP * 3; i++) cen[i] = cen10[i] / 10;
    // partnerzy włókien każdej parceli: [indeks, siła 0..1]
    const wlokna = Array.from({ length: NP }, () => []);
    for (let e = 0; e < ne; e++) { const w = ew[e] / 255; wlokna[ei[e]].push([ej[e], w]); wlokna[ej[e]].push([ei[e], w]); }
    const sasiad = Array.from({ length: NP }, () => new Map());
    wlokna.forEach((xs, i) => xs.forEach(([j, w]) => sasiad[i].set(j, w)));
    for (let i = 0; i < 4; i++) { wlokna.push([]); sasiad.push(new Map()); }
    return { NV, nv, NP, cen, L, R, wierz, fc, wlokna, sasiad, meta };
  });
  return obietnica;
}

// włókna parceli (jego słowa, 2026-12-06: *I like the preview, build it*): plik parceli z traktogramu dTOR-985 (Elias i in. 2024), dla
// każdego partnera, którego traktogram łączy, a potwierdza macierz albo nazwany pęczek HCP-1065, do 40 włókien od parceli na zewnątrz, w takiej
// kolejności, że kilka pierwszych pokazuje cały pęczek, i liczba włókien pary w traktogramie; liczą go `wlokna_gesto.py` i `wlokna_pliki.py` w potoku
// rysunków Atlasu. Wczytuje się przy pierwszym zaznaczeniu parceli. Wynik: Map partner -> { L, od, n }, gdzie L trzyma punkty w milimetrach MNI,
// a od numery pierwszych punktów n włókien partnera, z `liczba`: Map partner -> włókna
const wlokien = new Map(), ILE_W_PAMIECI = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches ? 70 : 200;
export function wczytajWlokna(url, k) {
  // plik rozpakowany zajmuje do pół megabajta, a wszystkie ponad sto pięćdziesiąt, więc w pamięci zostają ostatnio używane; starszy przychodzi drugi raz z pamięci przeglądarki
  if (wlokien.has(k)) { const o = wlokien.get(k); wlokien.delete(k); wlokien.set(k, o); return o; }
  while (wlokien.size >= ILE_W_PAMIECI) wlokien.delete(wlokien.keys().next().value);
  {
    wlokien.set(k, gz(url.replace(/[^/]*$/, 'wlokna-3/' + k + '.bin')).then((b) => {
      const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), m = dv.getUint16(0, true), out = new Map(), lic = new Map(); let o = 2, n = 0;
      const par = []; for (let i = 0; i < m; i++, o += 5) { const j = dv.getUint16(o, true), ile = dv.getUint8(o + 2); par.push([j, n, ile]); n += ile; lic.set(j, dv.getUint16(o + 3, true)); }
      const W = n ? czytajWlokna(b, o, n) : { L: new Float32Array(0), od: new Uint32Array(1) };
      for (const [j, a, ile] of par) out.set(j, { L: W.L, od: W.od.subarray(a, a + ile + 1), n: ile });
      out.liczba = lic;
      return out;
    }).catch((e) => { wlokien.delete(k); throw e; }));   // plik, który nie doszedł, to błąd do powiedzenia, a nie miejsce bez włókien
  }
  return wlokien.get(k);
}

// włókna całego mózgu w jednym lekkim pliku, dla sieci i płatów: z każdej pary parcel od jednego do czterech włókien, więcej z silniejszej (jego słowa,
// 2027-01-01: *rethink how the connections between and from works*; płat z plików swoich parcel to do 130 plików i 5 MB, a ten ma 0,6 MB). Pisze go
// `wlokna_caly.py`; z przedmurzem jest w `caly-2.bin`, a `caly.bin` zostaje dla strony otwartej na starszym skrypcie. Wynik: pary { i, j, L, od, n, liczba, s }, włókna od i do j
let caly = null;
export function wczytajCale(url) {
  if (!caly) caly = gz(url.replace(/[^/]*$/, 'wlokna-3/caly-2.bin')).then((b) => {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), m = dv.getUint16(0, true), par = []; let o = 2, n = 0, naj = 1;
    for (let q = 0; q < m; q++, o += 7) { const ile = dv.getUint8(o + 4), liczba = dv.getUint16(o + 5, true); par.push([dv.getUint16(o, true), dv.getUint16(o + 2, true), n, ile, liczba]); n += ile; naj = Math.max(naj, liczba); }
    const { L, od } = czytajWlokna(b, o, n);
    return par.map(([i, j, a, ile, liczba]) => ({ i, j, L, od: od.subarray(a, a + ile + 1), n: ile, liczba, s: Math.log1p(liczba) / Math.log1p(naj) }));
  }).catch((e) => { caly = null; throw e; });
  return caly;
}
// półkula parceli, 0 lewa i 1 prawa
// 414 i 415 to przedmurze, którego macierz nie zna, więc jego włókna przychodzą z samego traktogramu; pisze je `przedmurze.py` w potoku rysunków Atlasu
export const PRZEDMURZE = 414;
// 416 i 417: miejsce bez własnej parceli, przez które biegną nazwane drogi, jak pień mózgu (`PRZEBIEG` w `anatomia.js`)
export const PRZEBIEGI = 416;
export const stronaPar = (k) => (k < 200 || (k >= 400 && k < 407) || k === PRZEDMURZE || k === PRZEBIEGI ? 0 : 1);
export const nrPod = (k) => (k >= PRZEBIEGI ? 8 : k >= PRZEDMURZE ? 7 : (k - 400) % 7);

// indeks w macierzy wartości kanału półkuli: 1..200 parcela kory, 201..207 struktura pod korą
export const indeks = (v, h) => (!v ? -1 : v <= 200 ? h * 200 + v - 1 : v === 208 ? PRZEDMURZE + h : 400 + h * 7 + v - 201);

// przedmurze dostaje w kanałach półkul własną wartość, a jego włókna stoją w plikach 414 i 415
export function dodajPrzedmurze(D, O, NAZWY, vol) {
  if (D.meta.pod.length > 7) return D;
  const a = NAZWY.indexOf('przedmurze'), [NX, NY, NZ] = O.wymiar, [X0, Y0, Z0] = O.poczatek, NV = NX * NY * NZ, s = [0, 0, 0]; let n = 0;
  const L = D.L.slice(), R = D.R.slice();
  for (let i = 0; i < NV; i++) if (vol[2 * NV + i] === a) { L[i] = R[i] = 208; s[0] += X0 + (i % NX) * O.krok; s[1] += Y0 + Math.floor(i / (NX * NZ)) * O.krok; s[2] += Z0 + (Math.floor(i / NX) % NZ) * O.krok; n++; }
  D.L = L; D.R = R; D.meta.pod.push('przedmurze', '');
  for (const h of [0, 1]) { D.meta.parcele[PRZEDMURZE + h] = [h, a, 0]; D.meta.parcele[PRZEBIEGI + h] = [h, 0, 0]; D.cen.set([(h ? -1 : 1) * s[0] / n, s[1] / n, s[2] / n], (PRZEDMURZE + h) * 3); }
  return D;
}

// plaster parcel: jak plaster objętości, z prawą półkulą z kanału prawego (Atlas rysuje prawą półkulę jako odbicie lewej, a parcele
// prawej półkuli to parcele prawej półkuli w miejscach tego odbicia); wartość to indeks w macierzy + 1, 0 bez parceli
export function plasterParcel(D, O, p, mm, strona) {
  const [NX, NY, NZ] = O.wymiar, k = O.krok;
  const idx = (os, n, v) => Math.max(0, Math.min(n - 1, Math.round((v - O.poczatek[os]) / k)));
  // kolumna linii środkowej (x = 0) to szczelina między półkulami, ze strukturą Allena na mniej niż jednej trzeciej pól kolumny obok,
  // więc cięcie przy |x| ≤ 0,75 mm pokazuje przyśrodkową powierzchnię półkuli, kolumnę x = −1,5 mm (zgłoszenie Filipa Romańczuka,
  // 2026-12-15: przy x = 0 *środek mózgu jest niewidzialny (widać wnętrze modelu)*)
  if (p === 'strzalkowy') {
    const xi = Math.min(NX - 2, idx(0, NX, -Math.abs(mm))), W = NY, H = NZ, out = new Uint16Array(W * H), h = strona !== undefined && Math.abs(mm) <= 0.75 ? strona : mm > 0 ? 1 : 0, ch = h ? D.R : D.L;
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) out[r * W + c] = indeks(ch[((NY - 1 - c) * NZ + (NZ - 1 - r)) * NX + xi], h) + 1;
    return { W, H, v: out };
  }
  const W = 2 * NX - 1, H = p === 'czolowy' ? NZ : NY;
  const i = p === 'czolowy' ? idx(1, NY, mm) : idx(2, NZ, mm);
  const out = new Uint16Array(W * H);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const h = c < NX ? 0 : 1, xi = c < NX ? c : 2 * (NX - 1) - c;
    const yi = p === 'czolowy' ? i : NY - 1 - r, zi = p === 'czolowy' ? NZ - 1 - r : i;
    out[r * W + c] = indeks((h ? D.R : D.L)[(yi * NZ + zi) * NX + xi], h) + 1;
  }
  return { W, H, v: out };
}

// barwy trybu: aktywność razem z zaznaczoną parcelą od szarości do ciepłej bieli w ośmiu stopniach (przekroje i ściany cięć), partner
// włókien w białej obwódce, jak białe włókna w 3D
export const RAZEM = Array.from({ length: 8 }, (_, j) => { const t = j / 7, m = (a, b) => Math.round(a + (b - a) * t); return 'rgba(' + m(226, 246) + ',' + m(221, 231) + ',' + m(212, 207) + ',' + (0.13 + 0.82 * t).toFixed(2) + ')'; });
export const KREM = '#f6e7cf';
export const BIALE = 'rgba(250,248,242,0.95)';

// jak blisko aktywność dwóch parcel idzie razem, 0..1 na skali barwy: z (ujemne zero) od 0,08 do 0,58
export const razem = (D, a, b) => { if (a >= D.NP || b >= D.NP) return 0; const z = (D.fc[a * D.NP + b] / 255) * D.meta.skala_razem; return Math.max(0, Math.min(1, (z - 0.08) / 0.5)); };
// to samo słowami we wskazaniu, na trzech stopniach skali barwy (przegląd 2026-12-06: klucz barw pod tytułem był legendą, a jasne i ciemne
// plamy kory zostawały nieczytelne); poniżej najniższego stopnia nic
export const razemSlowa = (D, a, b) => { const r = razem(D, a, b); return r >= 0.66 ? 'silna aktywność razem' : r >= 0.33 ? 'umiarkowana aktywność razem' : r >= 0.1 ? 'słaba aktywność razem' : ''; };
