// Ziarno na mózgu karty (jego wybór, 2026-11-09: *ziarno, I love it*): kora to pole drobnych ziaren, każde należy w danej chwili
// do jednej sieci i co jakiś czas przechodzi do innej, z wagami sieci w swoim miejscu. Rdzeń sieci trzyma kolor, ośrodek wspólny
// kilku sieciom migocze między nimi (jego słowa: *real multi-membership and the time*). Sieci karty świecą swoim kolorem, reszta
// ziaren to ciepła szarość. Wskazane miejsce pokazuje kody wszystkich sieci, które tam są, najsilniejsza pierwsza, i zapala je
// we wszystkich widokach; klik wpisuje obszar i sieci miejsca nad tytuł karty i nie przenosi (2026-11-10). Bez ruchu (przełącznik animacji albo
// ustawienie systemu) ziarno losuje się raz i stoi.
// Przegląd 2026-11-09: wspólne są tylko miejsca, których sieci nazywa span (`wspolne` w `mozg-widoki.json`), sieci dzielą je po
// równo, bo żaden span nie podaje wag. W przekrojach z objętości (2026-11-11) wspólna jest też sieć Yeo, którą span dzieli między
// dwie sieci strony (istotności i brzuszna uwagi). Ziarno zmienia sieć na brzegach sieci i w miejscach wspólnych. Świecą też sieci,
// z którymi świecąca sieć dzieli miejsce, w tym miejscu.
const ODSTEP = 3.5; // odstęp ziaren w pikselach ekranu
const PROMIEN = 1.4;
const ZMIANA = 0.1; // część ziaren losowana na nowo w każdym takcie, więc ziarno zmienia się mniej więcej raz na sekundę
const TAKT = 100; // ms
// sieć jest w miejscu, kiedy jej udział przekracza 1/7, jak u Yeo i in. 2014 (s:yeo2014-association-multi-network-sensorimotor-isolated)
const PROG = 1 / 7;
import { wczytajPolaczenia, dodajPrzedmurze, PRZEBIEGI, nrPod, stronaPar, plasterParcel, razem, razemSlowa, indeks, RAZEM, BIALE } from './polaczenia.js';
import { wiazkiMiejsc, rozloz } from './wiazki.js';
import { raz, samAtlas, PARAMETRY } from './zgodnosc.js';
import { PRZEBIEG, Z_KORY, BEZ_WLOKIEN, CALA, OBIE_POLOWY, BARWA_DROGI, BARWA_POD_KORA, BARWA_Z_KORY, KORA, SLOWA, PUSTE, NIE_STAD, TYLKO_DROGI, DO_PRZODU } from './anatomia.js';
import { jestDroga, nazwaDrogi, angielskaDrogi, konceDrogi, wczytajDroge, wDrodze, droga, LISTA_DROG, jednokierunkowa } from './drogi.js';
import { podzielObjetosc } from './podzial.js';
import { czesci } from './czesci-dane.js';
import { jestWidokiem, wczytajTkanke, dociagnijTkanke, ramaTkanki, obrazTkanki, gladka, mapaPlastra, zMapy, parceleZMapy } from './tkanka.js';
const SZARE = 'rgba(226,221,212,0.13)';
const JASNE = 'rgba(226,221,212,0.42)'; // obszar pod wskaźnikiem w trybie obszarów
const ZLOTE = '#f0c060'; // zaznaczony obszar, kolor Iskry i fokusu
const ZLOTE_BLADE = 'rgba(240,192,96,0.4)'; // grupa zaznaczonej części
// nazwy, których student szuka po angielsku (audyt, 2027-01-01: *temporal lobe* i *default mode network* nic nie znajdowały)
const PO_ANGIELSKU = { 'płat czołowy': 'frontal lobe', 'płat ciemieniowy': 'parietal lobe', 'płat skroniowy': 'temporal lobe', 'płat potyliczny': 'occipital lobe', 'płat limbiczny': 'limbic lobe', 'płat wyspowy': 'insular lobe',
  DMN: 'default mode network', CN: 'control network frontoparietal network', SN: 'salience network', VAN: 'ventral attention network', DAN: 'dorsal attention network', SMN: 'somatomotor network', VIS: 'visual network', LIM: 'limbic network' };

function cicho() {
  if (document.documentElement.classList.contains('roj-cicho')) return true;
  let z = null;
  try { z = localStorage.getItem('kogni-animacje'); } catch (e) {}
  return z ? z === 'off' : matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// rozmycie pudełkowe trzy razy z rzędu, bliskie gaussowskiemu
function rozmyj(a, W, H, r) {
  // poza prostokątem maski i zasięgiem trzech rozmyć są same zera, więc liczy się tylko ten prostokąt
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (a[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (x1 < 0) return new Float32Array(a.length);
  x0 = Math.max(0, x0 - 3 * r); x1 = Math.min(W - 1, x1 + 3 * r); y0 = Math.max(0, y0 - 3 * r); y1 = Math.min(H - 1, y1 + 3 * r);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  if (w < W || h < H) {
    const c = new Float32Array(w * h), o = new Float32Array(a.length);
    for (let y = 0; y < h; y++) c.set(a.subarray((y + y0) * W + x0, (y + y0) * W + x0 + w), y * w);
    const b = rozmyjCale(c, w, h, r);
    for (let y = 0; y < h; y++) o.set(b.subarray(y * w, y * w + w), (y + y0) * W + x0);
    return o;
  }
  return rozmyjCale(a, W, H, r);
}
function rozmyjCale(a, W, H, r) {
  let s = a;
  const t = new Float32Array(a.length);
  for (let p = 0; p < 3; p++) {
    const o = new Float32Array(a.length);
    for (let y = 0; y < H; y++) {
      let acc = 0;
      for (let x = -r; x < W + r; x++) {
        if (x + r < W) acc += s[y * W + x + r];
        if (x - r - 1 >= 0) acc -= s[y * W + x - r - 1];
        if (x >= 0 && x < W) t[y * W + x] = acc / (2 * r + 1);
      }
    }
    for (let x = 0; x < W; x++) {
      let acc = 0;
      for (let y = -r; y < H + r; y++) {
        if (y + r < H) acc += t[(y + r) * W + x];
        if (y - r - 1 >= 0) acc -= t[(y - r - 1) * W + x];
        if (y >= 0 && y < H) o[y * W + x] = acc / (2 * r + 1);
      }
    }
    s = o;
  }
  return s;
}

// stały generator liczb, żeby ziarno bez ruchu wyglądało tak samo przy każdym otwarciu
function los(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// --- przekroje z objętości (2026-11-11): objętość to cztery pola na siatce lewej półkuli co 1,5 mm (tkanka, istota biała, struktura
// Allena, sieć Yeo), w kolejności y, z, x; przekrój bierze płaszczyznę i odbija ją w linii środkowej, jak dotąd przekroje Cartera
async function wczytajObjetosc(url) {
  return raz(url);
}
function plaster(vol, O, pole, p, mm) {
  // czołowy: stałe y, kolumny x obu półkul, wiersze z od góry; poziomy: stałe z, wiersze y od przodu; strzałkowy: stałe x (półkula
  // prawa to odbicie lewej), kolumny y od przodu, wiersze z od góry
  const [NX, NY, NZ] = O.wymiar, NV = NX * NY * NZ, f = pole * NV, k = O.krok;
  const idx = (os, n, v) => Math.max(0, Math.min(n - 1, Math.round((v - O.poczatek[os]) / k)));
  // kolumna linii środkowej (x = 0) to szczelina między półkulami, ze strukturą Allena na mniej niż jednej trzeciej pól kolumny obok,
  // więc cięcie przy |x| ≤ 0,75 mm pokazuje przyśrodkową powierzchnię półkuli, kolumnę x = −1,5 mm (zgłoszenie Filipa Romańczuka,
  // 2026-12-15: przy x = 0 *środek mózgu jest niewidzialny (widać wnętrze modelu)*)
  if (p === 'strzalkowy') {
    const xi = Math.min(NX - 2, idx(0, NX, -Math.abs(mm))), W = NY, H = NZ, out = new Uint8Array(W * H);
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) out[r * W + c] = vol[f + ((NY - 1 - c) * NZ + (NZ - 1 - r)) * NX + xi];
    return { W, H, v: out };
  }
  const W = 2 * NX - 1, H = p === 'czolowy' ? NZ : NY;
  const i = p === 'czolowy' ? idx(1, NY, mm) : idx(2, NZ, mm);
  const out = new Uint8Array(W * H);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const xi = c < NX ? c : 2 * (NX - 1) - c;
    const yi = p === 'czolowy' ? i : NY - 1 - r, zi = p === 'czolowy' ? NZ - 1 - r : i;
    out[r * W + c] = vol[f + (yi * NZ + zi) * NX + xi];
  }
  return { W, H, v: out };
}
// linia, na której pole przechodzi przez próg, odcinkami po komórkach siatki (marching squares), w jednostkach rysunku
function kontur(a, W, H, prog, k, x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1) {
  let d = '';
  const P = (x, y) => Math.round((x * k + k / 2) * 10) / 10 + ' ' + Math.round((y * k + k / 2) * 10) / 10;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const v0 = a[y * W + x], v1 = a[y * W + x + 1], v2 = a[(y + 1) * W + x + 1], v3 = a[(y + 1) * W + x];
    const c = (v0 > prog ? 8 : 0) | (v1 > prog ? 4 : 0) | (v2 > prog ? 2 : 0) | (v3 > prog ? 1 : 0);
    if (c === 0 || c === 15) continue;
    const t = (u, w) => (prog - u) / (w - u);
    const g = [x + t(v0, v1), y], pr = [x + 1, y + t(v1, v2)], dl = [x + t(v3, v2), y + 1], l = [x, y + t(v0, v3)];
    const seg = { 1: [l, dl], 2: [dl, pr], 3: [l, pr], 4: [g, pr], 5: [l, g, dl, pr], 6: [g, dl], 7: [l, g], 8: [l, g], 9: [g, dl], 10: [g, pr, l, dl], 11: [g, pr], 12: [l, pr], 13: [dl, pr], 14: [l, dl] }[c];
    for (let s = 0; s < seg.length; s += 2) d += 'M' + P(...seg[s]) + 'L' + P(...seg[s + 1]);
  }
  return d;
}

// dwa słowa różni najwyżej jedna litera: inna, zbędna, brakująca albo przestawiona z sąsiednią
function jednaLitera(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const r = (x, n) => x.slice(i + n);
  return r(a, 1) === r(b, 1) || r(a, 1) === r(b, 0) || r(a, 0) === r(b, 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && r(a, 2) === r(b, 2));
}

export async function ziarno() {
  const mozg = document.querySelector('.wk-brain[data-ziarno]');
  if (!mozg) return;
  const KOL = JSON.parse(mozg.dataset.kolory);
  const NETS = JSON.parse(mozg.dataset.kolejnosc); // numer w mapie − 1, ostatni to kora bez sieci
  const N = NETS.length - 1;
  const URL = JSON.parse(mozg.dataset.karty || '{}'); // sieć prowadzi do swojej karty w wiki
  const NAZWA = JSON.parse(mozg.dataset.nazwy || '{}');
  const WSP = JSON.parse(mozg.dataset.wspolne || '[]');
  const REG = JSON.parse(mozg.dataset.regiony || '[]'); // [nazwa, karta obszaru, płat, karta płatów, adres]; numer w mapie obszarów − 1
  // widok Płaty (jego słowa, 2026-11-11: *we should add płaty to the views*): kora każdego płata w jego barwie, płat obszaru wedle Allena;
  // klik zaznacza płat, wskazanie go nazywa, a w przekrojach płaty mają znaczniki jak sieci
  const PLAT_KOL = JSON.parse(mozg.dataset.platy || '{}');
  const PLATY = Object.keys(PLAT_KOL);
  const OPISY = JSON.parse(mozg.dataset.opisy || '{"siec":{},"plat":{}}'), rola = (t) => (t ? ' <span class="at-rola">' + esc(t) + '</span>' : '');
  const platAdres = (p) => p.replace(/^płat /, '').replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const platObszaru = (n) => (n && REG[n - 1] ? REG[n - 1][2] : '');
  // Atlas (jego słowa, 2026-11-10: *lets make an "Atlas" subpage, next to the wiki ... The view should be modified to click different
  // regions (and a switch region/network) and clicking should switch to the marked region/network*): przełącznik Sieci i Obszary,
  // klik zaznacza sieć albo obszar we wszystkich widokach naraz, drugi klik w to samo zdejmuje zaznaczenie; na karcie widoki tylko
  // pokazują, a sieci karty prowadzą do atlasu linkiem pod listą
  const ATLAS = mozg.hasAttribute('data-atlas');
  const KARTY_SIECI = JSON.parse(mozg.dataset.kartySieci || '{}');
  const PRZEGLAD = JSON.parse(mozg.dataset.przeglad || '{}');   // karty przeglądów trybów: [nazwa, adres w wiki]
  // karty obszaru: karty, których miejsce leży w tym obszarze (pole `obszary` karty), numer obszaru jak w mapie obszarów
  const KARTY_OBSZARU = JSON.parse(mozg.dataset.kartyObszaru || '{}');
  // strony Atlasu (2026-11-11, jego *ok, execute* na anatomię w Atlasie): sieć i obszar z własną kartą mają adres /atlas/<karta>/,
  // przeglądy /atlas/ i /atlas/platy-mozgu/; START to zaznaczenie strony, na której stoi czytelnik
  const STRONY = JSON.parse(mozg.dataset.strony || '{"siec":{},"obszar":{}}');
  const START = JSON.parse(mozg.dataset.start || '{}');
  const BIALA = REG.findIndex((r) => r[0] === 'istota biała przodomózgowia') + 1;
  const WSZYSTKIE = NETS.slice(0, N - 0).filter((n) => n !== 'X');
  const LIT = new Set((mozg.dataset.lit || '').split(',').filter(Boolean));
  // przekroje z objętości: 141 struktur Allena, siedem jąder CIT168 i 17 sieci Yeo takie, jakie są; JAK wskazuje obszar rysunku, którego częścią jest
  // struktura, więc zaznaczenie jednego zapala drugi
  const OBJ = ATLAS && mozg.dataset.objetosc ? JSON.parse(mozg.dataset.objetosc) : null;
  const JAK = OBJ ? OBJ.JAK : [];
  // zaznaczona grupa zapala swoje części na każdym szczeblu, a zaznaczona część tylko swoją grupę, szczebel wyżej (przegląd 2026-11-16:
  // ciało suteczkowate zapalało całe podwzgórze, a samo było 23 % złota)
  const wLancuchu = (a, g) => { for (let x = JAK[a], i = 0; x && i < 8; x = JAK[x], i++) if (x === g) return true; return false; };
  // zbiór (jądra podstawy) składa się ze struktur różnych grup (`obszary.js`)
  const ZBIORY = (OBJ && OBJ.ZBIORY) || {};
  const wyzej = (a, g) => wLancuchu(a, g) || !!(ZBIORY[g] && ZBIORY[g].some((x) => x === a || wLancuchu(a, x)));
  const trafia = (zr, n) => !!zr && !!n && (zr === n || wyzej(zr, n) || JAK[n] === zr);
  // obszar wprost: sam obszar i jego części; grupa zaznaczonej części świeci bladym złotem, więc część nie tonie w niej (przegląd
  // 2026-11-16: jądra przednie wzgórza świeciły obwódką całego wzgórza)
  const wprost = (zr, n) => !!zr && !!n && (zr === n || wyzej(zr, n));
  const objetosc = OBJ && mozg.querySelector('.wk-zywy') ? wczytajObjetosc(OBJ.url).then((v) => podzielObjetosc(v, OBJ)).catch(() => null) : null;
  const hot = new Set();
  let tryb = 'sieci', wybor = null, hotReg = 0, hotPlat = '', hotPar = -1;
  // Obszary i Połączenia otwierają się na zapalonym przykładzie (jego słowa, 2026-12-26: *fix the obszary and polaczenia, revert the rule*;
  // wcześniej na szarym mózgu bez zaznaczenia, który dwoje oceniających wzięło za pusty ekran). Przykład nie wchodzi w adres
  // pudło po cięciu, które zrobiło samo zaznaczenie (przykład, obszar z listy, z adresu albo z linku). Zmiana trybu zdejmuje takie cięcie, bo
  // czytelnik go nie zrobił, a cięcia, które sam ustawił suwakiem, zostają (audyt 2026-12-26: po jednym kliknięciu w przykład w innym trybie
  // zostawało pół mózgu, a cięcie klinka zasłaniało zapaloną parcelę Połączeń)
  let samo = '', otwieram = false;
  // Kilka miejsc naraz (jego słowa, 2026-12-31: *we want to create the option to pick several regions to have visible*, potem *implement the
  // several regions at once*): zestaw trzyma sieci, płaty, obszary i parcele, każde w swojej barwie, a zwykły wybór chodzi obok niego jak dotąd
  let zestaw = [], samWybor = false;
  // włókna od wybranych miejsc (`od`), tylko między nimi (`miedzy`) albo żadne (jego słowa, 2026-12-31: *pokaż połączenia od wybranych obszarów and
  // pokaż połączenia między wybranymi obszarami*); drugi klik w ten sam przycisk oddaje tryb, z którego czytelnik przyszedł
  let jakie = 'od', skadTryb = '';
  { const q = new URLSearchParams(location.search).get('pokaz'); if (ATLAS && q === 'miedzy') jakie = 'miedzy'; else if (ATLAS && q === 'brak') jakie = ''; }
  { const s = /^\d{1,3}$/.exec(new URLSearchParams(location.search).get('szklo') || ''); if (ATLAS && s) mozg.__szklo = Math.min(100, Number(s[0])); }
  const PIN_KOL = ['#9fd0e0', '#e6a58c', '#b9d48c', '#e8d8b0', '#c9a8e0', '#e8b8d0', '#8fd6b8', '#d8b878', '#7fa8f0', '#f09aa8', '#a6e080', '#b9bccb', '#5fc7c7', '#d58fe0'];
  const idPoz = (w) => (w.typ === 'droga' ? 'd-' + w.d : w.typ === 'siec' ? w.kody[0].toLowerCase() : w.typ === 'plat' ? 'l-' + platAdres(w.p) : w.typ === 'parcela' && !w.zListy ? 'p' + (w.k + 1) : (w.str === 2 ? 'b-' : w.typ === 'parcela' && w.str ? 'r-' : 'o-') + REG[(w.zListy || w.n) - 1][4]);
  // strona miejsca przy połączeniach: 0 lewa, 1 prawa, 2 obie (jego słowa, 2027-01-01: *L / P / O like Obustronnie? we should add this*)
  const LITERA = [' L', ' P', ' O'], NA_STRONE = ['lewą półkulę', 'prawą półkulę', 'obie półkule'], PO_STRONIE = (str, k) => str === 2 || stronaPar(k) === str;
  const pozycje = (w) => (!w ? [] : w.typ === 'siec' ? w.kody.map((kod) => ({ typ: 'siec', kody: [kod] })) : [w]);
  const kawalek = (w) => w.typ === 'parcela' && !w.zListy;
  // obszar w polu po którejkolwiek stronie: znak przy nazwie na liście mówi, czy obszar tam jest, a drugie naciśnięcie go zdejmuje (jego słowa, 2027-01-01: *after
  // adding a region with the "+", it should be recorded as added, now icon doesnt change*; przy połączeniach miejsce ma stronę, a znak jej nie znał). Liczy się też to, co wybrane
  // przed chwilą, bo stoi w polu tak samo, a z + przy nazwie wyglądało na niewybrane (student, 2027-01-01)
  const wPoluId = (id) => wszystkieMiejsca().some((q) => q.id === id);
  const wPoluObszar = (n) => wszystkieMiejsca().filter((q) => (q.w.zListy || (q.w.typ === 'obszar' ? q.w.n : 0)) === n).map((q) => q.id);
  // kawałek zakrętu, którego całość już stoi w polu, też tam jest (przegląd 2026-12-31: zakręt przedśrodkowy stał w polu jako „część 1” i „część 2”)
  const nrMiejsca = (w) => w.zListy || (w.typ === 'obszar' ? w.n : 0), obieStrony = (w) => (nrMiejsca(w) ? zestaw.find((q) => q.w.str === 2 && nrMiejsca(q.w) === nrMiejsca(w)) : null);   // obszar, który stoi po obu stronach, obejmuje swoją lewą i prawą
  const wZestawie = (w) => pozycje(w).length > 0 && pozycje(w).every((p) => !!obieStrony(p) || zestaw.some((q) => q.id === idPoz(p) || (kawalek(p) && !kawalek(q.w) && parceleW(q.w).includes(p.k))));
  const cale = (w) => { if (!w || !kawalek(w) || w.k < 400 || !D) return w; const n = REG.findIndex((x) => x[0] === nazwaParceli(w.k)) + 1; return n ? { typ: 'parcela', k: w.k, zListy: n, str: stronaPar(w.k) } : w; };
  const terazPudlo = () => JSON.stringify(mozg.__pudlo || null);
  const tnieSamo = (f) => {
    const przed = terazPudlo(), P = mozg.__pudlo, caly = !P || !Object.values(P.tnie).flat().some(Boolean);
    f();
    if ((caly || przed === samo || przed === otwarte) && terazPudlo() !== przed) samo = terazPudlo();
  };
  const zdejmijSamo = () => {
    // na tkance i na skanie mózg zostaje przecięty, więc cięcie zaznaczenia wraca na miejsce otwarcia, zamiast znikać
    if (widok && goly) { if (samo && terazPudlo() === samo) { mozg.dispatchEvent(new CustomEvent('atlas-otwarcie')); samo = terazPudlo(); } return; }
    if (samo && terazPudlo() === samo) mozg.dispatchEvent(new CustomEvent('atlas-start')); samo = ''; };
  // sieć, płat i parcela wybrane po obszarze, od którego Atlas się zaczyna, pokazują się na całym mózgu, bo jego cięcie zdejmuje połowę lewej półkuli;
  // cięcie, które czytelnik zrobił sam, zostaje (przegląd 2026-12-30: po wyborze płata czołowego zostawał na mózgu sam jego brzeg)
  const zasloniete = (w) => !!w && (w.typ === 'siec' || w.typ === 'plat' || w.typ === 'parcela');
  const wGlebi = (w) => !!w && w.typ === 'plat' && /wyspowy|limbiczny/.test(w.p);
  let samoGleb = false;   // stoi cięcie, które odsłoniło płat w głębi
  // jakie cięcie pokazuje wybór: na anatomii i na rysunku cały mózg, bo wybór ma barwę na powierzchni; płat wyspowy i limbiczny leżą w głębi,
  // więc odsłania je jedno cięcie od lewej; na MRI i w porównaniu cięcie stoi zawsze, bo cały mózg nie ma tam ściany z obrazem
  const cieciaWyboru = (w) => {
    if (w.typ === 'plat' && /wyspowy/.test(w.p)) return { x: [-38, null] };
    if (w.typ === 'plat' && /limbiczny/.test(w.p)) return { x: [-5, null] };
    if (!widok || widok === 'anatomia') return {};
    return { x: [w.typ === 'parcela' && D ? Math.min(3, Math.round(D.cen[w.k * 3])) : -5, null] };
  };
  function odslon(w, skad) {
    if (!mozg.__pudlo || otwieram || skad === 'klik' || skad === 'tryb' || skad === 'dodaj' || (skad === 'widok' && zestaw.length) || stalyWidok() || (w && (w.typ === 'obszar' || w.typ === 'droga'))) return;
    const teraz = terazPudlo(), cale = !Object.values(mozg.__pudlo.tnie).flat().some(Boolean);
    if (!goly) {
      // Atlas z linku: płat w głębi też dostaje swoje cięcie, a następny wybór je zdejmuje; cięcie czytelnika zostaje
      if (wGlebi(w) ? !(cale || teraz === samo || teraz === otwarte) : !(samoGleb && teraz === samo)) return;
      mozg.dispatchEvent(new CustomEvent('atlas-ciecia', { detail: w ? cieciaWyboru(w) : {} }));
      samo = terazPudlo(); samoGleb = wGlebi(w);
      return;
    }
    if (!samo || teraz !== samo) return;
    if (zasloniete(w)) mozg.dispatchEvent(new CustomEvent('atlas-ciecia', { detail: cieciaWyboru(w) }));
    else if (widok) mozg.dispatchEvent(new CustomEvent('atlas-otwarcie'));
    samo = terazPudlo();
  }
  const widoki = [];
  // widok (jego słowa, 2026-12-22: *default / anatomical / mri*): '' to rysunek Atlasu, `anatomia` i `mri` podkładają pod te same cięcia
  // tkankę albo skan (`tkanka.js`). Tryb mówi, co zaznacza klik, a widok, na czym: w obu nowych widokach stoi sam obraz, a zaznaczenie
  // i wskazane miejsce mają obrys, więc tkanka pod nim zostaje widoczna
  let widok = '';
  // przełącznik widoku odpowiada od pierwszej chwili: klik przed wczytaniem objętości czeka na nią (audyt 2026-12-22)
  const guzikiWidoku = [...document.querySelectorAll('.at-widok button')];
  const wAdresie = (new URLSearchParams(location.search).get('widok') || '').replace('porownanie', 'anatomia');   // widok zdjęty 2026-12-31, stare linki zostają
  // każdy adres Atlasu bez obrazu otwiera rysunek (jego słowa, 2026-12-31: *make the default view loading at przezroczysty 50% and rysunek*;
  // wcześniej, od 2026-12-30, goły adres /atlas/ zaczynał się od pełnej tkanki)
  const goly = ATLAS && samAtlas();
  otwieram = goly;
  let chceWidok = jestWidokiem(wAdresie) ? wAdresie : '', zmienWidok = null, tBledu = 0, otwarte = '';   // otwarte: pudło cięcia, które otworzył sam widok tkanki
  const wcisnij = (w, czeka) => guzikiWidoku.forEach((b) => { const ten = b.dataset.widok === w; b.setAttribute('aria-pressed', String(ten)); if (ten && czeka) b.setAttribute('aria-busy', 'true'); else b.removeAttribute('aria-busy'); });
  // opis obrazu obok przełącznika: wskazany przycisk, błąd wczytania albo widok, który stoi; rysunek opisu nie potrzebuje
  const opisWidoku = document.querySelector('.at-widok-opis');
  let bladWidoku = '';
  const opiszWidok = (b) => { if (!opisWidoku) return; const x = b || guzikiWidoku.find((g) => g.dataset.widok === chceWidok); opisWidoku.textContent = bladWidoku && !b ? bladWidoku : b || chceWidok ? x.dataset.podpis : ''; opisWidoku.dataset.uwaga = (!bladWidoku || b) && (b || chceWidok) && x.dataset.uwaga || ''; };
  if (chceWidok) { wcisnij(chceWidok, true); opiszWidok(); }
  guzikiWidoku.forEach((b) => {
    b.addEventListener('click', () => { if (b.dataset.widok === chceWidok) return; if (zmienWidok) zmienWidok(b.dataset.widok); else { chceWidok = b.dataset.widok; wcisnij(chceWidok, true); opiszWidok(); } });
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') opiszWidok(b); });
    b.addEventListener('pointerleave', () => opiszWidok());
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) opiszWidok(b); });
    b.addEventListener('blur', () => opiszWidok());
  });
  // tryb Połączenia: parcele i ich połączenia wczytują się przy pierwszym wejściu w tryb (`polaczenia.js`)
  const POL_URL = mozg.dataset.polaczenia || '';
  // adres, który otwiera Połączenia, prosi o ich dane razem z mózgiem, a nie dopiero po nim
  if (ATLAS && POL_URL && /^#polaczeni/.test(location.hash)) wczytajPolaczenia(POL_URL).catch(() => {});
  let D = null;
  const wybranaPar = () => (wybor && wybor.typ === 'parcela' ? wybor.k : -1);
  const sieciParceli = (k) => { const m = D && D.meta.parcele[k]; return m && m[2] ? OBJ.sieci[m[2] - 1][1] : []; };
  const nazwaParceli = (k) => { const m = D && D.meta.parcele[k]; if (!m) return ''; return k >= 400 ? D.meta.pod[nrPod(k)] : OBJ.NAZWY[m[1]] || ''; };
  const BEZ_POLACZEN = 'Nie udało się wczytać połączeń. Odśwież stronę.';
  // na telefonie pole wybranych stoi pod zakładką, więc o włóknach, które idą dłużej niż chwilę, mówi napis na mózgu (student, 2027-01-01: widział sam hipokamp i nic
  // poza nim)
  const WCZYTUJE = 'Włókna się wczytują.', mowWczytuje = (tak) => { const b = document.querySelector('.at-brak'); if (!b) return; if (tak && telefon() && b.hidden) { b.textContent = WCZYTUJE; b.hidden = false; } else if (!tak && b.textContent === WCZYTUJE) { b.textContent = ''; b.hidden = true; } };
  const brakPolaczen = (tak) => { const b = document.querySelector('.at-brak'); if (b && (tak || b.textContent === BEZ_POLACZEN)) { b.textContent = tak ? BEZ_POLACZEN : ''; b.hidden = !tak; } };
  function zPolaczeniami() {
    if (!POL_URL || !OBJ) return Promise.resolve(null);
    return wczytajPolaczenia(POL_URL).then((d) => {
      dodajPrzedmurze(d, OBJ, OBJ.NAZWY, vol);
      if (!D) {
        D = d;
        for (const q of zestaw) { if (q.w.zListy && q.w.k < 0) q.w.k = parcelaObszaru(d, q.w.zListy, q.w.str); q.w = cale(q.w); q.id = idPoz(q.w); }
        zestaw = zestaw.filter((q, i, a) => a.findIndex((x) => x.id === q.id) === i);
        widoki.forEach((v) => { if (v.zywy) v.par = parceleWidoku(v); });
        // zaznaczenie z adresu czekało na parcele: karta jego sieci i wiersz zaznaczenia stają teraz
        if (wybor && wybor.typ === 'parcela') wybierz(wybor, true); else if (zestaw.length) wybierz(wybor, true, 'dodaj'); else { panel(); rysujWszystko(); }
      }
      return D;
    }).catch(() => { bezDanych = true; koniecCzekania(); if (ATLAS && (tryb === 'polaczenia' || czekam)) { if (tryb === 'polaczenia') { ustawTryb('obszary'); wybierz(wybor, true, 'dodaj'); } brakPolaczen(true); if (!czekam) chipy(); } return null; });
  }

  // przekroje z objętości: mapy sieci i obszarów, linie i etykiety liczone z plastra, na nowo przy każdym przesunięciu cięcia
  // tryb, sieć albo płat wybrane, zanim dane się wczytają, czekają na nie i zastępują otwarcie (przegląd 2026-12-30: wybór przepadał)
  let wczesny = null;
  const listyWyboru = ATLAS ? [...document.querySelectorAll('.at-lista select')] : [];
  const zaWczesnie = (e) => { const b = e.type === 'click' && e.target.closest && e.target.closest('.at-tryb [data-tryb]'), l = e.type === 'change' && listyWyboru.includes(e.target) && e.target.closest('.at-lista'); if (b) wczesny = { tryb: b.dataset.tryb }; else if (l) wczesny = { tryb: l.dataset.tryb, lista: e.target, wartosc: e.target.value }; };
  if (ATLAS) for (const z of ['click', 'change']) document.addEventListener(z, zaWczesnie, true);
  const vol = objetosc ? await objetosc : null;
  if (ATLAS && objetosc && !vol) { const b = document.querySelector('.at-brak'); if (b) { b.textContent = 'Nie udało się wczytać danych Atlasu. Odśwież stronę.'; b.hidden = false; } }
  // struktury, którym szablon nigdzie nie daje tkanki ponad próg, jak opuszka węchowa: ich etykieta wystarcza
  const BEZ_TKANKI = new Set();
  if (vol) { const NV = OBJ.wymiar[0] * OBJ.wymiar[1] * OBJ.wymiar[2], ma = new Uint8Array(256); for (let i = 0; i < NV; i++) if (vol[i] > 127) ma[vol[2 * NV + i]] = 1; OBJ.RODZAJ.forEach((r, a) => { if (a && !ma[a]) BEZ_TKANKI.add(a); }); }
  const KOMORA = (r) => OBJ.RODZAJ[r] === 'komora';
  const zywe = {};
  const czeka = {};
  if (vol) for (const fig of mozg.querySelectorAll('.wk-zywy')) {
    const [VW, VH] = fig.dataset.vb.split(' ').map(Number);
    const pole = fig.querySelector('.wk-pole');
    const v = { fig, pole, cv: pole.querySelector('.wk-ziarno'), kody: pole.querySelector('.wk-kody'), VW, VH, k: OBJ.krok, ziarna: [], zywy: fig.dataset.objetosc, sciezka: pole.querySelector('.wk-linie-zywe') };
    zywe[v.zywy] = v;
    widoki.push(v);
  } else mozg.querySelectorAll('.wk-zywy').forEach((f) => { f.hidden = true; });
  // położenie cięcia; z kodu (wybór obszaru) przesuwa też suwak
  function ustaw(p, mm, zKodu) {
    const s = mozg.querySelector('.at-suwak[data-p="' + p + '"]'), v = zywe[p];
    if (!s || !v) return;
    mm = Math.max(Number(s.min), Math.min(Number(s.max), Math.round(mm * 2) / 2));
    if (zKodu) { s.value = String(mm); s.dispatchEvent(new Event('input')); return; }
    const bylo = czeka[p] !== undefined;
    czeka[p] = mm;
    if (bylo) return;
    requestAnimationFrame(() => {
      const m = czeka[p]; delete czeka[p];
      v.cel = m; clearTimeout(v.potem); v.potem = 0;
      if (Math.abs(m - v.mm) < 0.01) return;
      // mózg w 3D idzie za ręką w każdej klatce, a płaski przekrój ustępuje mu miejsca: poza ekranem czeka, aż cięcie stanie, a na wolnym
      // telefonie rysuje się rzadziej, najwyżej przez ćwierć czasu
      const teraz = performance.now(), odstep = teraz - klatkaT; klatkaT = teraz; if (reka && odstep > 25 && odstep < 400) wolnych++;
      const r = v.pole.getBoundingClientRect(), poza = reka && (r.bottom < 0 || r.top > innerHeight), reszta = 3 * (v.koszt || 0) - (performance.now() - (v.kiedy || 0));
      if (poza) v.potem = setTimeout(przesun, 220, v); else if (reka && wolnych > 2 && v.koszt > 8 && reszta > 0) v.potem = setTimeout(przesun, reszta, v); else przesun(v);
    });
  }
  // przekrój czeka tylko wtedy, gdy palec trzyma cięcie; puszczony, dogania mózg od razu
  // na wolnym telefonie znaczy: trzy klatki tego pociągnięcia trwały dłużej niż 25 ms
  let reka = false, wolnych = 0, klatkaT = 0;
  addEventListener('pointerdown', (e) => { if (e.isPrimary && e.target.closest && e.target.closest('.at-cie,.at-3d-scena')) { reka = true; wolnych = 0; } }, true);
  for (const z of ['pointerup', 'pointercancel']) addEventListener(z, (e) => { if (!e.isPrimary) return; reka = false; widoki.forEach((v) => { if (v.potem) przesun(v); }); }, true);
  function przesun(v) {
    clearTimeout(v.potem); v.potem = 0;
    if (Math.abs(v.cel - v.mm) < 0.01) return;
    const t = performance.now();
    plastry(v, v.cel); uloz(v); wspolnota(v); tagi(); podloz(v); rysuj(v);
    v.kiedy = performance.now(); v.koszt = v.kiedy - t;
  }
  // współrzędne MNI przekrojów: liczba w podpisie przekroju, którą można wpisać, i adres ?x=…&y=…&z=…, który je zapamiętuje
  // liczby całe, jak współrzędne szczytów w artykułach
  // zaokrąglone od zera w obie strony, bo Math.round dawał 1,5 → 2 i −1,5 → −1 (przegląd 2026-12-15)
  const naMM = (mm) => String(Math.sign(mm) * Math.round(Math.abs(mm)) || 0).replace('-', '\u2212');
  const zMM = (s) => Number(String(s).trim().replace(/\u2212|\u2013/g, '-').replace(',', '.'));
  const OS_P = { x: 'strzalkowy', y: 'czolowy', z: 'poziomy' };
  const ciecieMM = (p) => { const s = mozg.querySelector('.at-suwak[data-p="' + p + '"]'); return s ? Number(s.value) : 0; };
  // mózg w 3D idzie za przekrojami jak po wyborze obszaru: zdejmuje lewy plaster do x, przekroje spoczywają w punkcie
  const doPunktu = (x, y, z) => mozg.dispatchEvent(new CustomEvent('atlas-punkt', { detail: { x, y, z } }));
  let zapis = 0;
  // poza: to, od czego Atlas się zaczyna (anatomia, dwa cięcia, połączenie stopy), nie stoi w adresie, póki czytelnik niczego nie zmieni.
  // Pierwsza zmiana wpisuje cały stan, więc odświeżenie i wysłany link dają to samo (audyt 2026-12-30: po odświeżeniu znikał obraz,
  // zaznaczenie i cięcia)
  let poza = goly;
  // ?tnij=brak: nadawca zostawił cały mózg na tkance, więc widok go nie rozcina, póki nie ruszy cięcia albo ↻
  let caly = new URLSearchParams(location.search).get('tnij') === 'brak';
  mozg.addEventListener('atlas-pudlo', () => { const P = mozg.__pudlo; if (caly && P && Object.values(P.tnie).flat().some(Boolean)) caly = false; });
  mozg.addEventListener('atlas-start', () => { caly = false; });
  // sam adres /atlas/ znaczy otwarcie, więc rysunek bez zaznaczenia musi się w nim nazwać
  const widokWAdresie = (q, sciezka, hash) => { if (widok) q.set('widok', widok); else if (sciezka === STRONY.sieci && !hash && !PARAMETRY.some((k) => k !== 'widok' && q.has(k))) q.set('widok', 'rysunek'); else q.delete('widok'); if (zestaw.length) q.set('razem', zestaw.map((x) => x.id + (x.widac ? '' : '!')).join('.')); else q.delete('razem'); if (mozg.__szklo !== undefined) q.set('szklo', String(mozg.__szklo)); else q.delete('szklo'); if (mozg.__kat) q.set('kat', mozg.__kat); else if (mozg.__kat === '') q.delete('kat'); if (tryb === 'polaczenia' && jakie !== 'od') q.set('pokaz', jakie || 'brak'); else q.delete('pokaz'); const bez = ['mozdzek', 'pien'].filter((x) => { const b = document.querySelector('.at-' + x); return b && b.getAttribute('aria-checked') === 'false'; }).join('.'); if (bez) q.set('bez', bez); else q.delete('bez'); return q; };
  function zapiszCiecia() {
    if (!ATLAS || zapis || otwieram || (poza && samo && terazPudlo() === samo)) return;
    zapis = setTimeout(() => {
      zapis = 0;
      if (poza) { if (samo && terazPudlo() === samo) return; adres(); }
      const q = new URLSearchParams(location.search);
      let wlasne = false;
      for (const os in OS_P) {
        const s = mozg.querySelector('.at-suwak[data-p="' + OS_P[os] + '"]');
        if (!s) continue;
        // adres i pole czytają to samo położenie, przekroju, a nie suwaka, którego siatka stoi 0,2 mm obok (przegląd 2026-12-15: ?x=-1.5
        // dawało w polu −2, a w adresie -1)
        const w = zywe[OS_P[os]], mm = w ? (w.cel === undefined ? w.mm : w.cel) : Number(s.value);
        if (Math.abs(mm - Number(s.defaultValue)) > 0.25) wlasne = true;
        q.set(os, naMM(mm).replace('\u2212', '-'));
      }
      // cięcia startowe nie trafiają do adresu
      if (!wlasne) for (const os in OS_P) q.delete(os);
      // cięcia mózgu w 3D: x-4_ to mózg od −4 mm w prawo, z_34 to mózg do 34 mm w górę; cięcia, które otworzył sam widok, nie trafiają do adresu
      const P = mozg.__pudlo, tnij = P && JSON.stringify(P) !== otwarte ? Object.keys(OS_P).filter((os) => P.tnie[os].some(Boolean)).map((os) => {
        const [lo, hi] = os === 'x' ? P.tnie.x : [P.tnie[os][1], P.tnie[os][0]];
        return os + (lo ? Math.round(P[os][0]) : '') + '_' + (hi ? Math.round(P[os][1]) : '');
      }).join('.') : '';
      // na tkance mózg bez cięć też jest wyborem, bo widok otworzyłby go przeciętego
      if (tnij) q.set('tnij', tnij); else if ((widok || wlasne || wybor || zestaw.length) && P && !Object.values(P.tnie).flat().some(Boolean)) q.set('tnij', 'brak'); else q.delete('tnij');
      widokWAdresie(q, location.pathname, location.hash);
      const n = q.toString(), teraz = location.search.replace(/^\?/, '');
      if (n !== teraz) history.replaceState(history.state, '', location.pathname + (n ? '?' + n : '') + location.hash);
    }, 250);
  }
  // obrót, przybliżenie i szkło też wchodzą w adres, bo wysłany link ma pokazać ten sam obraz (przegląd 2026-12-31: link otwierał się z innej strony)
  let tKadr = 0;
  mozg.addEventListener('atlas-kadr', () => { clearTimeout(tKadr); tKadr = setTimeout(() => { if (otwieram) return; if (poza) { adres(); return; } const n = widokWAdresie(new URLSearchParams(location.search), location.pathname, location.hash).toString(); history.replaceState(history.state, '', location.pathname + (n ? '?' + n : '') + location.hash); }, 300); });
  function wpiszCiecia(w) {
    const x = Number.isFinite(w.x) ? w.x : ciecieMM('strzalkowy'), y = Number.isFinite(w.y) ? w.y : ciecieMM('czolowy'), z = Number.isFinite(w.z) ? w.z : ciecieMM('poziomy');
    ustaw('strzalkowy', x, true); ustaw('czolowy', y, true); ustaw('poziomy', z, true);
    doPunktu(x, y, z);
  }
  mozg.querySelectorAll('.wk-mm-pole').forEach((f) => {
    const os = Object.keys(OS_P).find((k) => OS_P[k] === f.dataset.p);
    f.addEventListener('change', () => {
      const mm = zMM(f.value);
      if (!Number.isFinite(mm)) { f.value = naMM(ciecieMM(f.dataset.p)); return; }
      wpiszCiecia({ [os]: mm });
      f.value = naMM(ciecieMM(f.dataset.p));
    });
    f.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') f.blur();
      else if (e.key === 'Escape') { f.value = naMM(ciecieMM(f.dataset.p)); f.blur(); }
    });
  });
  // obszar wybrany z listy, z adresu albo z linku: trzy cięcia przechodzą przez jego punkt najbliższy środkowi, więc obszar widać we
  // wszystkich przekrojach i na ścianie cięcia w 3D (przegląd Atlasu 2026-11-11: kora oczodołowo-czołowa i hipokamp nie leżały
  // w żadnym przekroju, a student przesuwał trzy suwaki na ślepo); klik w przekroju cięć nie rusza, bo obszar już tam widać
  const PUNKT = new Map();
  // pole parceli najbliższe jej środka na siatce Atlasu (indeks pola, −1 bez pól); prawa półkula z kanału prawego, jak ją rysuje odbicie
  function punktParceli(k) {
    if (!D || !OBJ || k < 0) return -1;
    const [NX, NY, NZ] = OBJ.wymiar, NV = NX * NY * NZ, h = stronaPar(k);
    const v = k < 400 ? (k % 200) + 1 : 201 + nrPod(k), ch = h ? D.R : D.L;
    let n = 0, sx = 0, sy = 0, sz = 0, best = -1, bd = Infinity;
    for (let i = 0; i < NV; i++) if (ch[i] === v) { const t = (i / NX) | 0; sx += i % NX; sz += t % NZ; sy += (t / NZ) | 0; n++; }
    if (!n) return -1;
    sx /= n; sy /= n; sz /= n;
    // pole w kolumnie linii środkowej przegrywa z każdym innym, bo przekrój strzałkowy jej nie rysuje (przegląd 2026-12-15)
    for (let i = 0; i < NV; i++) if (ch[i] === v) { const t = (i / NX) | 0, d = (i % NX === NX - 1 ? 1e6 : 0) + (i % NX - sx) ** 2 + (t % NZ - sz) ** 2 + (((t / NZ) | 0) - sy) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  }
  // przekroje przez pole siatki i w półkuli h; mózg w 3D tnie się do niego tylko dla struktury pod korą, którą odsłania cięcie, a parcela kory
  // zostaje na powierzchni (drugi przegląd 2026-12-06: cięcie do parceli kory zostawiało ją cienkim paskiem na krawędzi ściany)
  function przezPole(i, h, glebia) {
    const [NX, , NZ] = OBJ.wymiar, kr = OBJ.krok, [X0, Y0, Z0] = OBJ.poczatek, t = (i / NX) | 0, x0 = X0 + (i % NX) * kr;
    const x = h ? -x0 : x0, y = Y0 + ((t / NZ) | 0) * kr, z = Z0 + (t % NZ) * kr;
    if (glebia) { tnieSamo(() => wpiszCiecia({ x, y, z })); return; }
    ustaw('strzalkowy', x, true); ustaw('czolowy', y, true); ustaw('poziomy', z, true);
  }
  // parcela z adresu: przekroje przechodzą przez jej pole najbliższe środka, jak obszar z listy (przegląd 2026-12-06: otwarty adres
  // #polaczenie-… zostawiał przekroje na cięciach startowych)
  function doParceli(k) {
    const i = punktParceli(k), h = stronaPar(k);
    if (i >= 0) przezPole(i, h, k >= 400);
    else if (D) tnieSamo(() => wpiszCiecia({ x: D.cen[k * 3], y: D.cen[k * 3 + 1], z: D.cen[k * 3 + 2] }));
  }
  // wyłącznik *stały widok* (jego słowa, 2026-12-12: *choosing a different structure at the list will not change the view*): włączony,
  // wybór z listy zapala obszar, a cięcia, przekroje i kamera zostają (`mozg3d.js` przełącza go). Od kiedy sieć i płat z listy obracają mózg,
  // działa też w Sieciach i Płatach, więc włączony zostaje tam widoczny (2026-12-26)
  const stalyWidok = () => { const b = document.querySelector('.at-staly'); return !!b && b.getAttribute('aria-checked') === 'true'; };
  // wyłączony, sprowadza widok do bieżącego zaznaczenia, bo wybór, który zapalił się przy stałym widoku, nie ruszył cięć (przegląd
  // 2026-12-13: po wyłączeniu nic się nie działo, aż do ponownego wyboru z listy)
  const przyciskStaly = ATLAS ? document.querySelector('.at-staly') : null;
  if (przyciskStaly) przyciskStaly.addEventListener('click', () => {
    const tak = przyciskStaly.getAttribute('aria-checked') !== 'true';
    przyciskStaly.setAttribute('aria-checked', String(tak));
    if (!tak) zdejmijSamo();
    if (tak || !wybor) return;
    mozg.dispatchEvent(new CustomEvent('atlas-ku-wyborowi'));
    if (wybor.typ === 'obszar') doObszaru(wybor.n);
    else if (wybor.typ === 'parcela') doMiejsca(wybor);
  });
  // miejsce z listy w Połączeniach: przekroje idą przez ten obszar, a nie przez środek jego parceli, który dla trzonu jądra ogoniastego leży w głowie (2027-01-01)
  function doMiejsca(w) {
    const o = regionW(w), p = o && punktObszaru(o.n); if (!p) { doParceli(w.k); return; }
    const x = o.str === 1 ? -p[0] : p[0];
    if (parceleW(w).every((k) => k >= 400)) { tnieSamo(() => wpiszCiecia({ x, y: p[1], z: p[2] })); return; }
    ustaw('strzalkowy', x, true); ustaw('czolowy', p[1], true); ustaw('poziomy', p[2], true);
  }
  // punkt obszaru i jego części najbliższy ich środkowi, w lewej półkuli
  function punktObszaru(n) {
    if (!vol || !n) return null;
    if (!PUNKT.has(n)) {
      const [NX, NY, NZ] = OBJ.wymiar, NV = NX * NY * NZ, k = OBJ.krok, [X0, Y0, Z0] = OBJ.poczatek, pola = [];
      let sx = 0, sy = 0, sz = 0;
      for (let i = 0; i < NV; i++) {
        const a = vol[2 * NV + i];
        // środek liczony z samego obszaru i jego części, bez grupy nad nim: inaczej cięcia mijały małą część (przegląd 2026-11-16: ciało
        // kolankowate boczne nie stało w żadnym przekroju)
        if (!a || !(OBJ.A2R[a] === n || wyzej(OBJ.A2R[a], n))) continue;
        const xi = i % NX, t = (i / NX) | 0, zi = t % NZ, yi = (t / NZ) | 0;
        pola.push(xi, yi, zi); sx += xi; sy += yi; sz += zi;
      }
      const c = pola.length / 3;
      let p = null;
      if (c) {
        let bd = Infinity;
        for (let j = 0; j < pola.length; j += 3) {
          const d = (pola[j] === NX - 1 ? 1e6 : 0) + (pola[j] - sx / c) ** 2 + (pola[j + 1] - sy / c) ** 2 + (pola[j + 2] - sz / c) ** 2;
          if (d < bd) { bd = d; p = [X0 + pola[j] * k, Y0 + pola[j + 1] * k, Z0 + pola[j + 2] * k]; }
        }
      }
      PUNKT.set(n, p);
    }
    return PUNKT.get(n);
  }
  function doObszaru(n) {
    const p = punktObszaru(n);
    if (!p) return;
    ustaw('strzalkowy', p[0], true); ustaw('czolowy', p[1], true); ustaw('poziomy', p[2], true);
    // mózg w 3D zdejmuje lewy plaster aż do obszaru (`ciecia.js`), więc obszar leży na ścianie widocznej od lewej (2026-11-16)
    tnieSamo(() => mozg.dispatchEvent(new CustomEvent('atlas-punkt', { detail: { x: p[0], y: p[1], z: p[2] } })));
  }
  const mapaWidoku = (v) => (widok ? mapaPlastra(widok, OBJ, v.zywy, v.mm, undefined, vol) : null);
  const parceleWidoku = (v) => { const m = mapaWidoku(v); return m ? parceleZMapy(D, indeks, m) : plasterParcel(D, OBJ, v.zywy, v.mm).v; };
  function plastry(v, mm) {
    v.mm = mm;
    const pole = v.fig.querySelector('.wk-mm-pole');
    if (pole && document.activeElement !== pole) pole.value = naMM(mm);
    zapiszCiecia();
    // w widokach tkanki etykiety idą na własną anatomię obrazu, a na pustym szkle zostają tylko komory
    const mapa = mapaWidoku(v), z = (q) => (mapa ? zMapy(vol, OBJ, q, mapa) : plaster(vol, OBJ, q, v.zywy, mm));
    const T = z(0), B = z(1), A = z(2), Y = z(3);
    if (mapa) for (let i = 0; i < A.v.length; i++) if (mapa.szklo[i] && OBJ.RODZAJ[A.v[i]] !== 'komora') { A.v[i] = 0; T.v[i] = 0; Y.v[i] = 0; }
    const FW = T.W, FH = T.H, L = FW * FH;
    const lab = new Uint8Array(L), kora = new Float32Array(L), rv = new Uint8Array(L), dwie = new Uint8Array(L), pl = new Uint8Array(L);
    for (let i = 0; i < L; i++) {
      const a = A.v[i], rodz = OBJ.RODZAJ[a];
      // komory też są miejscem do zaznaczenia (przegląd 2026-12-23: komora boczna miała nazwę, a żadnego śladu w przekroju)
      if (a && (T.v[i] > 127 || rodz === 'komora' || BEZ_TKANKI.has(a))) rv[i] = OBJ.A2R[a];
      if (T.v[i] > 127 && B.v[i] < 128 && rodz === 'kora') {
        kora[i] = 1;
        pl[i] = PLATY.indexOf(platObszaru(rv[i])) + 1;
        const fam = Y.v[i] ? OBJ.sieci[Y.v[i] - 1][1] : [];
        lab[i] = fam.length ? NETS.indexOf(fam[0]) + 1 : N + 1;
        if (fam.length > 1) dwie[i] = NETS.indexOf(fam[1]) + 1;
      }
    }
    // udziały sieci liczą się dopiero, kiedy ktoś o nie pyta: ziarno, znaczniki albo wskaźnik; na tkance w czasie ciągnięcia nikt nie pyta
    const liczRdzen = () => {
    const rdzen = [];
    for (let n = 0; n < N; n++) {
      const a = new Float32Array(L);
      for (let i = 0; i < L; i++) a[i] = lab[i] === n + 1 || dwie[i] === n + 1 ? 1 : 0;
      const b = rozmyj(a, FW, FH, 1);
      for (let i = 0; i < L; i++) b[i] *= kora[i];
      rdzen.push(b);
    }
    for (const { sieci: [a, b] } of WSP) {
      const X = rdzen[NETS.indexOf(a)], Z = rdzen[NETS.indexOf(b)];
      for (let i = 0; i < L; i++) Z[i] = Math.max(Z[i], X[i]);
    }
    return rdzen;
    };
    Object.defineProperty(v, 'rdzen', { configurable: true, get() { const w = liczRdzen(); Object.defineProperty(v, 'rdzen', { configurable: true, writable: true, value: w }); return w; } });
    Object.assign(v, { FW, FH, lab, kora, pl, reg: { W: FW, H: FH, v: rv }, yeo: Y.v, allen: A.v });
    if (D) v.par = parceleWidoku(v);
    // linie: brzeg mózgu, granica istoty szarej i białej, brzegi jąder i komór, każde po rozmyciu do gładkiej krawędzi
    let d = kontur(T.v, FW, FH, 127.5, OBJ.krok) + kontur(B.v, FW, FH, 127.5, OBJ.krok);
    const bb = new Map();
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const a = A.v[y * FW + x], rodz = OBJ.RODZAJ[a];
      if (!a || (rodz !== 'gleb' && rodz !== 'komora')) continue;
      const b = bb.get(a) || [x, y, x, y];
      bb.set(a, [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]);
    }
    for (const [a, [x0, y0, x1, y1]] of bb) {
      const X0 = Math.max(0, x0 - 2), Y0 = Math.max(0, y0 - 2), X1 = Math.min(FW - 1, x1 + 2), Y1 = Math.min(FH - 1, y1 + 2);
      const f = new Float32Array(L);
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        let s = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && xx >= 0 && yy < FH && xx < FW && A.v[yy * FW + xx] === a) s++; }
        f[y * FW + x] = s / 9;
      }
      d += kontur(f, FW, FH, 0.5, OBJ.krok, X0, Y0, X1, Y1);
    }
    v.sciezka.setAttribute('d', d);
    v.bezEtykiet = true;
  }
  // etykiety sieci w przekroju: każda sieć z dość dużą korą dostaje znacznik w miejscu najdalszym od swojego brzegu, bez nakładania się;
  // płaty tak samo, każdy swoim przymiotnikiem, widoczne tylko w widoku Płaty
  function etykietyPrzekroju(v) {
    v.bezEtykiet = false;
    v.pole.querySelectorAll('.wk-nl').forEach((x) => x.remove());
    znaczniki(v, NETS.slice(0, N).map((kod, n) => [kod, kod, (i) => v.rdzen[n][i] > 0.5]), '', 1);
    // płaty są duże, więc ich znacznik staje także na cieńszej korze (przegląd 2026-11-11: przekrój czołowy nie miał żadnego)
    if (ATLAS && PLATY.length) znaczniki(v, PLATY.map((p, j) => [p, p.replace(/^płat /, ''), (i) => v.pl[i] === j + 1]), ' wk-nl-plat', 0.4);
  }
  function znaczniki(v, maski, klasa, grubosc) {
    const { FW, FH } = v, L = FW * FH, r = v.pole.getBoundingClientRect();
    const sx = r.width ? r.width / FW : 3, sy = r.height ? r.height / FH : 3;
    const zajete = [];
    const kand = [];
    for (const [kod, napis, jest] of maski) {
      const dist = new Float32Array(L);
      let ile = 0;
      for (let i = 0; i < L; i++) if (jest(i)) { dist[i] = 1e9; ile++; }
      if (ile < 25) continue;
      for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const i = y * FW + x; if (!dist[i]) continue; dist[i] = Math.min(dist[i], (x ? dist[i - 1] : 0) + 1, (y ? dist[i - FW] : 0) + 1); }
      for (let y = FH - 1; y >= 0; y--) for (let x = FW - 1; x >= 0; x--) { const i = y * FW + x; if (!dist[i]) continue; dist[i] = Math.min(dist[i], (x < FW - 1 ? dist[i + 1] : 0) + 1, (y < FH - 1 ? dist[i + FW] : 0) + 1); }
      const kol = [];
      // znacznik staje tylko tam, gdzie sieć jest dość gruba, żeby go objąć: na wąskim ekranie mniej znaczników, żaden nie zakrywa
      // małej sieci, którą nazywa (przegląd 2026-11-09)
      const min = (10 / Math.min(sx, sy)) * grubosc;
      for (let i = 0; i < L; i++) if (dist[i] >= Math.max(grubosc < 1 ? 1 : 2, min)) kol.push([dist[i], i]);
      kol.sort((a, b) => b[0] - a[0]);
      kand.push([ile, kod, napis, kol]);
    }
    kand.sort((a, b) => b[0] - a[0]);
    for (const [, kod, napis, kol] of kand) {
      const w = (napis.length * 8 + 16) / sx, h = 22 / sy;
      const miejsce = kol.find(([, i]) => { const x = i % FW, y = (i / FW) | 0; return x - w / 2 > 0 && x + w / 2 < FW && !zajete.some(([zx, zy, zw, zh]) => Math.abs(zx - x) < (zw + w) / 2 && Math.abs(zy - y) < (zh + h) / 2); });
      if (!miejsce) continue;
      const x = miejsce[1] % FW, y = (miejsce[1] / FW) | 0;
      zajete.push([x, y, w, h]);
      const s = document.createElement('span');
      s.className = 'wk-nl' + klasa; s.setAttribute('aria-hidden', 'true'); s.dataset.k = kod; s.textContent = napis;
      s.style.left = ((x + 0.5) / FW * 100).toFixed(2) + '%'; s.style.top = ((y + 0.5) / FH * 100).toFixed(2) + '%';
      v.pole.appendChild(s);
    }
  }
  for (const p in zywe) { const s = mozg.querySelector('.at-suwak[data-p="' + p + '"]'); plastry(zywe[p], s ? Number(s.value) : 0); }
  // bez objętości Atlas nie ma przekrojów, ale wybór z list i karty zaznaczenia działają dalej
  if (!widoki.length && !ATLAS) return;

  const Wg = new Float32Array(N);
  function wagi(v, i) {
    for (let n = 0; n < N; n++) Wg[n] = v.rdzen[n][i];
    return Wg;
  }
  // sieci, które są w miejscu (udział ponad PROG), najsilniejsza pierwsza
  function wMiejscu(v, i) {
    const w = wagi(v, i);
    let tot = 0;
    for (let n = 0; n < N; n++) tot += w[n];
    if (tot < 0.05) return [];
    const out = [];
    for (let n = 0; n < N; n++) if (w[n] / tot > PROG) out.push([n, w[n] / tot]);
    return out.sort((a, b) => b[1] - a[1]).map(([n]) => n);
  }
  function losuj(v, z, r) {
    if (!z.k) { z.n = -1; return; }
    const w = wagi(v, z.i);
    let tot = 0;
    for (let n = 0; n < N; n++) tot += w[n];
    if (tot < 0.05) { z.n = -1; return; }
    let u = r() * tot;
    for (let n = 0; n < N; n++) { u -= w[n]; if (u <= 0) { z.n = n; return; } }
    z.n = N - 1;
  }
  // ziarno w miejscu, które świecąca sieć dzieli z inną, świeci kolorem każdej sieci tego miejsca
  // wybrana sieć świeci sama (jego słowa, 2026-12-31: *the default and limbic networks switch on together, they should not*; wcześniej na rozmytym
  // brzegu zapalała też sąsiadkę); razem świecą tylko istotności i brzuszna uwagi, bo ta mapa ma dla nich jedno miejsce
  const BLIZNIAK = {}; if (OBJ) for (const q of OBJ.sieci) if (q[1].length === 2) { BLIZNIAK[NETS.indexOf(q[1][0])] = NETS.indexOf(q[1][1]); BLIZNIAK[NETS.indexOf(q[1][1])] = NETS.indexOf(q[1][0]); }
  const wspolnota = (v) => { for (const z of v.ziarna) { const s = z.tu ? z.tu.filter((n) => BLIZNIAK[n] !== undefined && LIT.has(NETS[BLIZNIAK[n]]) && z.tu.includes(BLIZNIAK[n])) : []; z.wsp = s.length ? new Set(s) : null; } };
  const regPola = (v, fx, fy) => (v.reg ? v.reg.v[Math.min(v.reg.H - 1, Math.floor((fy / v.FH) * v.reg.H)) * v.reg.W + Math.min(v.reg.W - 1, Math.floor((fx / v.FW) * v.reg.W))] : 0);

  function uloz(v) {
    const r = v.pole.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const cw = Math.round(r.width * dpr), ch = Math.round(r.height * dpr);
    if (v.cv.width !== cw || v.cv.height !== ch) { v.cv.width = cw; v.cv.height = ch; }
    v.skala = (r.width / v.VW) * dpr; // piksele płótna na jednostkę rysunku
    if (widok) { v.ziarna = []; v.bezZiarna = true; return; }
    v.bezZiarna = false;
    const krok = (ODSTEP * dpr) / v.skala; // odstęp w jednostkach rysunku
    const r2 = los(7 + v.FW);
    v.ziarna = [];
    for (let y = krok / 2; y < v.VH; y += krok) for (let x = krok / 2; x < v.VW; x += krok) {
      const jx = x + (r2() - 0.5) * krok * 0.7, jy = y + (r2() - 0.5) * krok * 0.7;
      const fx = Math.floor(jx / v.k), fy = Math.floor(jy / v.k);
      if (fx < 0 || fy < 0 || fx >= v.FW || fy >= v.FH) continue;
      const i = fy * v.FW + fx;
      const kk = v.kora[i] > 0, rr = regPola(v, fx, fy);
      if (!kk && !rr) continue;
      const z = { x: jx * v.skala, y: jy * v.skala, i, n: -1, k: kk, r: rr, tu: kk ? wMiejscu(v, i) : null, wsp: null };
      losuj(v, z, r2);
      v.ziarna.push(z);
    }
    wspolnota(v);
  }

  // obraz tkanki pod przekrojem: własne płótno, bo skan sięga poza ramkę mózgu, po czaszkę
  function podloz(v) {
    if (!widok) { if (v.tk) v.tk.hidden = true; return; }
    const ram = ramaTkanki(widok, v.zywy, OBJ), r = v.pole.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    if (!r.width) return;
    if (!v.tk) { v.tk = document.createElement('canvas'); v.tk.className = 'wk-tkanka'; v.tk.setAttribute('aria-hidden', 'true'); v.pole.prepend(v.tk); }
    v.tk.hidden = false;
    ['left', 'top', 'width', 'height'].forEach((q, i) => { v.tk.style[q] = (ram[i] / (i % 2 ? v.VH : v.VW) * 100).toFixed(3) + '%'; });
    const W = Math.round(ram[2] / v.VW * r.width * dpr), H = Math.round(ram[3] / v.VH * r.height * dpr);
    const o = obrazTkanki(widok, v.zywy, v.mm, v.zywy, () => podloz(v));
    if (!o || v.tkKlucz === o.klucz + W) return;
    v.tkKlucz = o.klucz + W;
    if (v.tk.width !== W || v.tk.height !== H) { v.tk.width = W; v.tk.height = H; }
    const g = v.tk.getContext('2d');
    g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(o.im, 0, 0, W, H);
  }
  // obrysy w widokach tkanki: zaznaczenie i wskazane miejsce w swojej barwie, na ciemnej obwódce, bo złoto na jasnej istocie białej ginęło
  // wybrana całość z częściami, w tych samych barwach co w mózgu w 3D
  let czesciZ = null; const calosc = (n) => { if (!n || !vol) return null; czesciZ = czesciZ || czesci(OBJ, REG, vol); const cz = czesciZ(n); return cz && cz.calosc === n && samoJedno() === n ? cz : null; };
  const samoJedno = () => { const w = zestaw.filter((q) => q.widac).map((q) => q.w); if (wybor && !zestaw.some((q) => tenSam(q.w, wybor))) w.push(wybor); return w.length === 1 && w[0].typ === 'obszar' ? w[0].n : 0; };
  function obrysy(v, g, sam) {
    const L = v.FW * v.FH, px = Math.min(2, devicePixelRatio || 1) / v.skala, wp = wybranaPar(), co = [];
    const reg = (n, kol) => { if (n) co.push(['r' + n, (i) => wprost(v.reg.v[i], n), kol]); };
    const siec = (kod, kol) => { const n = NETS.indexOf(kod); if (n >= 0 && n < N) co.push(['s' + n, (i) => v.kora[i] > 0 && (v.lab[i] === n + 1 || v.rdzen[n][i] > 0.4), kol]); };
    if (tryb === 'drogi' && wybor && wybor.typ === 'droga' && !wZestawie(wybor)) { const f = wDrodze(wybor.d, OBJ, v.zywy, v.mm); if (f) co.push(['d' + wybor.d, f, ZLOTE]); }
    if (sam || tryb === 'drogi') { /* rysunek ma swoje ziarno, obrys dostaje tylko zestaw */ }
    else if (tryb === 'polaczenia') { if (v.par) { if (wp >= 0) { const jest = polaW(wybor); co.push(['p' + idPoz(wybor), (i) => jest(v.par[i] - 1, v.reg.v[i]), ZLOTE]); } else if (hotPar >= 0) co.push(['p' + hotPar, (i) => v.par[i] - 1 === hotPar, BIALE]); } }
    else if (tryb === 'platy') for (const p of new Set([hotPlat, wybor && wybor.typ === 'plat' ? wybor.p : ''])) { if (p) { const j = PLATY.indexOf(p) + 1; co.push(['l' + j, (i) => v.pl[i] === j, PLAT_KOL[p]]); } }
    else if (tryb === 'obszary') { const n = wybor && wybor.typ === 'obszar' ? wybor.n : 0; const cz = calosc(n); if (hotReg !== n) reg(hotReg, BIALE); if (cz) cz.lista.forEach((x) => reg(x.n, x.kolor)); else reg(n, ZLOTE); }
    else new Set([...(wybor ? LIT : []), ...hot]).forEach((kod) => siec(kod, KOL[kod]));
    for (const q of zestaw) {
      if (!q.widac || (!sam && tryb !== 'drogi' && tenSam(q.w, wybor))) continue;
      const w = q.w, b = barwaTeraz(q);
      if (w.typ === 'droga') { const f = wDrodze(w.d, OBJ, v.zywy, v.mm); if (f) co.push(['d' + w.d, f, b]); } else if (w.typ === 'siec') siec(w.kody[0], b); else if (w.typ === 'obszar' && !(tryb === 'polaczenia' && v.par)) { const cz = tryb === 'obszary' ? calosc(w.n) : null; if (cz) cz.lista.forEach((x) => reg(x.n, x.kolor)); else reg(w.n, b); }
      else if (w.typ === 'plat') { const j = PLATY.indexOf(w.p) + 1; if (v.pl) co.push(['l' + j, (i) => v.pl[i] === j, b]); }
      else if (v.par) { const jest = polaW(w); co.push(['p' + q.id, (i) => jest(v.par[i] - 1, v.reg.v[i]), b]); }
    }
    const kl = widok + v.mm;
    if (v.obrysyMm !== kl) { v.obrysyMm = kl; v.obrysyM = new Map(); }
    g.save(); g.setTransform(v.skala, 0, 0, v.skala, 0, 0); g.lineJoin = g.lineCap = 'round';
    for (const [klucz, jest, kol] of co) {
      if (!v.obrysyM.has(klucz)) { const f = gladka(jest, v.FW, v.FH); v.obrysyM.set(klucz, f ? new Path2D(kontur(f, v.FW, v.FH, 0.5, OBJ.krok)) : null); }
      const d = v.obrysyM.get(klucz);
      if (!d) continue;
      g.strokeStyle = 'rgba(14,13,11,.6)'; g.lineWidth = 3.4 * px; g.stroke(d);
      g.strokeStyle = kol; g.lineWidth = 1.5 * px; g.stroke(d);
    }
    g.restore();
  }

  function rysuj(v) {
    const g = v.cv.getContext('2d');
    g.clearRect(0, 0, v.cv.width, v.cv.height);
    if (widok) { obrysy(v, g); partnerzy(v, g); return; }
    if (v.bezZiarna) uloz(v);
    const rr = PROMIEN * Math.min(2, devicePixelRatio || 1);
    const wybranyReg = wybor && wybor.typ === 'obszar' ? wybor.n : 0, wybranyPlat = wybor && wybor.typ === 'plat' ? wybor.p : '';
    const czW = calosc(wybranyReg), grupy = new Map(), wp = wybranaPar(), wWyborze = wp >= 0 && D ? polaW(wybor) : null;
    for (const z of v.ziarna) {
      let kolor;
      if (tryb === 'polaczenia') {
        // parcela zaznaczona złotem, reszta w barwie tego, jak blisko jej aktywność idzie z zaznaczoną; partnerów włókien obrysowuje
        // biała linia. Bez zaznaczenia ziarno szare, a parcela pod wskaźnikiem jaśnieje
        const p = D && v.par ? v.par[z.i] - 1 : -1;
        if (p < 0) continue;
        if (wp >= 0) {
          if (wWyborze(p, v.reg.v[z.i])) kolor = ZLOTE;
          else kolor = RAZEM[Math.round(razem(D, wp, p) * (RAZEM.length - 1))];
        } else kolor = p === hotPar ? JASNE : SZARE;
      } else if (tryb === 'platy') {
        // kora płata w jego barwie, przy zaznaczonym płacie tylko on i płat pod wskaźnikiem; struktury bez płata szare, istota biała bez ziarna
        if (!z.r || z.r === BIALA || JAK[z.r] === BIALA || KOMORA(z.r)) continue;
        const p = platObszaru(z.r);
        kolor = p && ((!wybranyPlat && !zestaw.length) || p === wybranyPlat || p === hotPlat) ? PLAT_KOL[p] : SZARE;
      } else if (tryb === 'obszary') {
        // istota biała ma ziarno tylko wtedy, gdy ją zaznaczono, inaczej zalałaby przekroje
        const wyb = trafia(z.r, wybranyReg);
        if (!z.r || ((z.r === BIALA || JAK[z.r] === BIALA || KOMORA(z.r)) && !wyb && !(KOMORA(z.r) && trafia(z.r, hotReg)))) continue;
        kolor = wyb ? (wprost(z.r, wybranyReg) ? (czW && czW.barwa(z.r)) || ZLOTE : ZLOTE_BLADE) : trafia(z.r, hotReg) ? JASNE : SZARE;
      } else if (tryb === 'drogi') {
        if (!z.k) continue;
        kolor = SZARE;
      } else {
        if (!z.k) continue;
        const kod = z.n >= 0 ? NETS[z.n] : null;
        kolor = kod && (LIT.has(kod) || hot.has(kod) || (z.wsp && z.wsp.has(z.n))) ? KOL[kod] : SZARE;
      }
      if (!grupy.has(kolor)) grupy.set(kolor, []);
      grupy.get(kolor).push(z);
    }
    for (const [kolor, zs] of grupy) {
      g.fillStyle = kolor;
      g.globalAlpha = kolor === SZARE || kolor === JASNE ? 1 : 0.9;
      g.beginPath();
      for (const z of zs) { g.moveTo(z.x + rr, z.y); g.arc(z.x, z.y, rr, 0, 6.2832); }
      g.fill();
    }
    g.globalAlpha = 1;
    partnerzy(v, g);
    if ((zestaw.length || tryb === 'drogi') && v.reg) obrysy(v, g, true);
  }
  function partnerzy(v, g) {
    const w = wSpisie(), zP = w && w.typ === 'parcela' ? drugieKonce(w) : null;   // miejsce, którego spis stoi pod mózgiem
    // partnerzy włókien zaznaczonego miejsca: cienki biały obrys ich miejsc w przekroju (obwódka każdego ziarna zalewała przekrój bielą); przekroje rysują
    // się od nowa, kiedy włókna przyjdą
    if (tryb === 'polaczenia' && v.par && zP) {
      const klucz = widok + idPoz(w) + ':' + v.mm;
      if (!v.obrys || v.obrys.klucz !== klucz) {
        const L = v.FW * v.FH, m = new Float32Array(L), moje = polaW(w);
        for (let i = 0; i < L; i++) m[i] = v.par[i] && zP.has(v.par[i] - 1) && !moje(v.par[i] - 1, v.reg.v[i]) ? 1 : 0;
        v.obrys = { klucz, d: new Path2D(kontur(rozmyj(m, v.FW, v.FH, 1), v.FW, v.FH, 0.5, OBJ.krok)) };
      }
      g.save(); g.setTransform(v.skala, 0, 0, v.skala, 0, 0);
      // na jasnym skanie biała linia potrzebuje ciemnej obwódki
      if (widok) { g.strokeStyle = 'rgba(14,13,11,.6)'; g.lineWidth = (2.8 * Math.min(2, devicePixelRatio || 1)) / v.skala; g.stroke(v.obrys.d); }
      g.strokeStyle = BIALE; g.lineWidth = (1.1 * Math.min(2, devicePixelRatio || 1)) / v.skala;
      g.stroke(v.obrys.d); g.restore();
    }
  }
  const rysujWszystko = () => widoki.forEach(rysuj);

  // co jest pod wskaźnikiem; bruzda, linia rysunku, bierze najbliższą korę w promieniu trzech pól mapy (przegląd 2026-11-09: co
  // dziewiąty punkt na korze nie trafiał w nic)
  function pole(v, e) {
    const r = v.pole.getBoundingClientRect();
    return [Math.floor(((e.clientX - r.left) / r.width) * v.VW / v.k), Math.floor(((e.clientY - r.top) / r.height) * v.VH / v.k)];
  }
  const komorka = (v, e) => { const [fx, fy] = pole(v, e); return Math.max(0, Math.min(v.FH - 1, fy)) * v.FW + Math.max(0, Math.min(v.FW - 1, fx)); };
  // sieć Yeo pod wskaźnikiem: najbliższa kora w promieniu trzech pól, jak przy sieciach
  function yeoPod(v, e) {
    const [fx, fy] = pole(v, e);
    for (let r = 0; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = fx + dx, y = fy + dy;
      if (x < 0 || y < 0 || x >= v.FW || y >= v.FH) continue;
      const i = y * v.FW + x;
      if (v.kora[i] && v.yeo[i]) return OBJ.sieci[v.yeo[i] - 1][0];
    }
    return '';
  }
  // najbliższe pole kory w promieniu trzech pól; wskazanie i klik biorą to samo pole, więc klik zaznacza sieci, które pokazało
  // wskazanie (przegląd Atlasu 2026-11-11: wskazanie mówiło VAN i SN, a klik w linię bruzdy zaznaczał samą VAN)
  function koraPod(v, e) {
    const [fx, fy] = pole(v, e);
    let best = -1, bd = 99;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const x = fx + dx, y = fy + dy, d = dx * dx + dy * dy;
      if (x < 0 || y < 0 || x >= v.FW || y >= v.FH || d > 9 || d >= bd) continue;
      if (v.kora[y * v.FW + x]) { best = y * v.FW + x; bd = d; }
    }
    return best;
  }
  function podWskaznikiem(v, e) {
    const best = koraPod(v, e);
    if (best < 0) return [];
    return wMiejscu(v, best).map((n) => NETS[n]);
  }
  // numer obszaru anatomicznego pod wskaźnikiem; linia rysunku bierze najbliższy obszar w promieniu trzech pól mapy
  function obszarPod(v, e) {
    if (!v.reg) return 0;
    const [fx, fy] = pole(v, e);
    let best = 0, bd = 99;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const x = fx + dx, y = fy + dy, d = dx * dx + dy * dy;
      if (x < 0 || y < 0 || x >= v.FW || y >= v.FH || d > 9 || d >= bd) continue;
      const n = regPola(v, x, y);
      if (n && REG[n - 1]) { best = n; bd = d; }
    }
    return best;
  }
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  let ostatni = null;
  function postaw(v, e, html) {
    v.kody.innerHTML = html;
    v.kody.hidden = false;
    const r = v.pole.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    v.kody.style.left = v.kody.style.right = '';
    // kody mierzone po wypełnieniu: stoją na prawo od wskaźnika, a gdzie tam brak miejsca na ekranie, na lewo, i nigdy poza ekranem
    // (przegląd Atlasu 2026-11-11: podpis przekroju czołowego wychodził za lewy brzeg)
    const w = v.kody.offsetWidth, E = document.documentElement.clientWidth;
    const L = e.clientX + 14 + w <= E - 4 ? x + 14 : e.clientX - 14 - w >= 4 ? x - 14 - w : 4 - r.left;
    v.kody.style.left = L + 'px';
    v.kody.style.top = Math.max(0, y - 10) + 'px';
  }
  // pod wskaźnikiem: w trybie sieci kod i nazwa każdej sieci miejsca, w trybie obszarów nazwa obszaru i jego płat, zawsze jako tekst
  // (jego słowa, 2026-11-10: *clicking itself should not redirect*)
  // jądro pod korą dokładnie pod wskaźnikiem (rodzaj gleb: jądra podstawy, wzgórze, pień, jądra móżdżku): w Sieciach i Płatach nie ma
  // ani sieci, ani płata, więc wskazanie je nazywa, a klik zaznacza je jako obszar i przełącza widok na Obszary (jego słowa, 2026-11-16:
  // *can we make the subcortical structures clickable?*)
  // parcela pod wskaźnikiem: najbliższe pole z parcelą w promieniu trzech pól, jak przy obszarach; −1 bez parceli
  function parcelaPod(v, e) {
    if (!D || !v.par) return -1;
    const [fx, fy] = pole(v, e);
    let best = -1, bd = 99;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const x = fx + dx, y = fy + dy, d = dx * dx + dy * dy;
      if (x < 0 || y < 0 || x >= v.FW || y >= v.FH || d > 9 || d >= bd) continue;
      const p = v.par[y * v.FW + x];
      if (p) { best = p - 1; bd = d; }
    }
    return best;
  }
  // nazwa parceli we wskazaniu: struktura pod wskaźnikiem albo struktura, w której leży parcela, jej sieci i, przy zaznaczeniu, włókna do
  // zaznaczonej parceli
  function opisParceli(k, st) {
    const wp = wybranaPar(), kody = sieciParceli(k);
    return '<span><b>' + esc(st || nazwaParceli(k)) + '</b></span>' + kody.map((n) => '<span class="wk-kod-dalej"><b style="color:' + KOL[n] + '">' + n + '</b> ' + esc(NAZWA[n] || '') + '</span>').join('')
      + (wp >= 0 && wp !== k && (drugieKonce() || new Set()).has(k) ? '<span class="wk-kod-dalej wk-kod-wlokna">włókna</span>' : '')
      + (wp >= 0 && wp !== k && razemSlowa(D, wp, k) ? '<span class="wk-kod-dalej">' + razemSlowa(D, wp, k) + '</span>' : '');
  }
  // miejsca bez sieci i bez płata, które nazywa każdy tryb: jądra, komory i nazwane drogi istoty białej (przegląd 2026-12-23: ciemna komora
  // i ciało modzelowate milczały w Sieciach)
  const nazwane = (a) => OBJ.RODZAJ[a] === 'gleb' || OBJ.RODZAJ[a] === 'komora' || (OBJ.RODZAJ[a] === 'biala' && !/^istota biała/.test(OBJ.NAZWY[a]));
  const jadroPod = (v, e) => { if (!ATLAS || !v.zywy || tryb === 'polaczenia') return 0; const a = v.allen[komorka(v, e)]; return a && nazwane(a) && REG[OBJ.A2R[a] - 1] ? OBJ.A2R[a] : 0; };
  function pokaz(v, e, palec) {
    ostatni = { v, e: { clientX: e.clientX, clientY: e.clientY }, palec };
    const jadro = tryb !== 'obszary' ? jadroPod(v, e) : 0;
    if (jadro) {
      if (hot.size || hotPlat) { hot.clear(); hotPlat = ''; rysujWszystko(); }
      postaw(v, e, '<span><b>' + esc(REG[jadro - 1][0]) + '</b></span>');
      v.pole.style.cursor = 'pointer';
      return;
    }
    if (tryb === 'polaczenia') {
      const k = parcelaPod(v, e);
      if (k !== hotPar) { hotPar = k; if (wybranaPar() < 0) rysujWszystko(); }
      if (k < 0) { v.kody.hidden = true; v.pole.style.cursor = ''; return; }
      const a = v.zywy ? v.allen[komorka(v, e)] : 0;
      postaw(v, e, opisParceli(k, a && OBJ.RODZAJ[a] !== 'biala' && OBJ.RODZAJ[a] !== 'komora' ? OBJ.NAZWY[a] : ''));
      v.pole.style.cursor = 'pointer';
      return;
    }
    if (tryb === 'platy') {
      const n = obszarPod(v, e), p = platObszaru(n);
      if (p !== hotPlat) { hotPlat = p; rysujWszystko(); }
      // struktura bez płata (móżdżek, pień, jądra) dostaje swoją nazwę zwykłym krojem, bez zaznaczania (przegląd 2026-11-11)
      if (!p && n && REG[n - 1]) { postaw(v, e, '<span>' + esc(REG[n - 1][0]) + '</span>'); v.pole.style.cursor = ''; return; }
      if (!p) { v.kody.hidden = true; v.pole.style.cursor = ''; return; }
      postaw(v, e, '<span><b>' + esc(p) + '</b></span>');
      v.pole.style.cursor = ATLAS ? 'pointer' : '';
      return;
    }
    if (tryb === 'obszary') {
      const n = obszarPod(v, e);
      if (n !== hotReg) { hotReg = n; rysujWszystko(); }
      if (!n) { v.kody.hidden = true; v.pole.style.cursor = ''; return; }
      const o = REG[n - 1];
      const st = v.zywy ? OBJ.NAZWY[v.allen[komorka(v, e)]] : '';
      postaw(v, e, '<span><b>' + esc(st || o[0]) + '</b>' + (o[2] ? ' ' + esc(o[2]) : '') + '</span>');
      v.pole.style.cursor = ATLAS ? 'pointer' : '';
      return;
    }
    const lista = podWskaznikiem(v, e);
    ostatni.lista = lista;
    hot.clear(); lista.forEach((n) => hot.add(n));
    rysujWszystko();
    // w przekroju z objętości pierwsza linia nazywa sieć Yeo pod wskaźnikiem, także skroniowo-ciemieniową bez grupy
    const yeo = v.zywy ? yeoPod(v, e) : '';
    if (!lista.length && !yeo) { v.kody.hidden = true; v.pole.style.cursor = ''; return; }
    postaw(v, e, (yeo ? '<span class="wk-kod-yeo">' + esc(yeo) + '</span>' : '') + lista.map((n, j) => '<span' + (j ? ' class="wk-kod-dalej"' : '') + '><b>' + n + '</b> ' + (NAZWA[n] || '') + '</span>').join(''));
    v.pole.style.cursor = ATLAS ? 'pointer' : '';
  }
  function schowaj(v) { ostatni = null; hot.clear(); hotReg = 0; hotPlat = ''; hotPar = -1; v.kody.hidden = true; rysujWszystko(); }

  // --- atlas: przełącznik, zaznaczenie, panel nad tytułem, adres
  const tu = ATLAS ? document.querySelector('.wk-tu') : null;
  const karty = ATLAS ? document.querySelector('.at-karty') : null;
  const przyciski = ATLAS ? [...document.querySelectorAll('.at-tryb [data-tryb]')] : [];
  // listy wyboru klawiaturą i czytnikiem ekranu, jedna w każdym trybie: obszary w trybie Obszary (audyt Atlasu, 2026-11-10), sieci
  // w trybie Sieci, odkąd rysunek z boku z linkami sieci zszedł ze strony (2026-11-11)
  const listy = ATLAS ? [...document.querySelectorAll('.at-lista')] : [];
  const wybierajSiec = ATLAS ? document.querySelector('.at-lista[data-tryb="sieci"] select') : null;
  const wybierajPlat = ATLAS ? document.querySelector('.at-lista[data-tryb="platy"] select') : null;
  const wybierajDroge = ATLAS ? document.querySelector('.at-lista[data-tryb="drogi"] select') : null;
  const szukaj = ATLAS ? document.querySelector('#at-szukaj') : null;
  const wyniki = ATLAS ? document.querySelector('#at-wyniki') : null;
  const link = (url, html) => (url ? '<a href="' + esc(url) + '">' + html + '</a>' : '<span>' + html + '</span>');
  const kodHtml = (n) => '<b style="color:' + KOL[n] + '">' + n + '</b> ' + esc(NAZWA[n] || '');
  // przy kilku sieciach i przy obszarze sama nazwa (jego słowa, 2027-01-01: *ok for both*, o *sieć czuciowo-ruchowa* w miejscu kodu SMN, którego dwoje
  // studentów z rzędu nie znało; wcześniej sam kod, dla wszystkich sieci, żeby wiersz był krótszy)
  const kodKrotki = (n) => '<b style="color:' + KOL[n] + '">' + esc(NAZWA[n] || n) + '</b>';
  // sieci obszaru: te, które zajmują co najmniej 15 % jego kory w całej objętości; sieć Yeo wspólna dwóm sieciom strony liczy się
  // w obu
  const SIECI_OBSZARU = new Map();
  function sieciObszaru(n) {
    if (!vol) return [];
    if (SIECI_OBSZARU.has(n)) return SIECI_OBSZARU.get(n);
    const [NX, NY, NZ] = OBJ.wymiar, NV = NX * NY * NZ, c = new Float64Array(N);
    let tot = 0;
    for (let i = 0; i < NV; i++) {
      const a = vol[2 * NV + i];
      if (!a || OBJ.RODZAJ[a] !== 'kora' || vol[i] <= 127 || vol[NV + i] >= 128 || !trafia(OBJ.A2R[a], n)) continue;
      const y = vol[3 * NV + i];
      for (const k of y ? OBJ.sieci[y - 1][1] : []) { c[NETS.indexOf(k)]++; tot++; }
    }
    const wyn = tot ? [...c].map((x, i) => [NETS[i], x / tot]).filter(([, s]) => s >= 0.15).sort((a, b) => b[1] - a[1]).map(([k]) => k) : [];
    SIECI_OBSZARU.set(n, wyn);
    return wyn;
  }
  function tagi() {
    const wp = wybor && wybor.typ === 'plat' ? wybor.p : '', widac = (!widok || wybor) && (tryb === 'platy' || tryb === 'sieci');
    if (widac) widoki.forEach((v) => { if (v.bezEtykiet) etykietyPrzekroju(v); });
    mozg.querySelectorAll('.wk-nl').forEach((t) => {
      const plat = t.classList.contains('wk-nl-plat');
      // na tkance znacznik nazywa tylko zaznaczenie, bo bez niego żadna sieć ani płat nie ma tam barwy
      t.style.display = (!widok || wybor) && (plat ? tryb === 'platy' && (!wp || t.dataset.k === wp) : tryb === 'sieci' && LIT.has(t.dataset.k)) ? '' : 'none';
    });
  }
  function panel() {
    if (!tu) return;
    // wiersz nad tytułem ma zawsze swoją wysokość, więc widoki nie skaczą (audyt Atlasu, 2026-11-10); bez zaznaczenia nazywa kartę
    // przeglądu trybu i prowadzi do niej w wiki, bo Atlas nie ma kart (2026-12-01)
    if (!wybor) { const p = PRZEGLAD[tryb === 'platy' || tryb === 'obszary' ? 'platy' : tryb === 'sieci' ? 'sieci' : ''];
      tu.innerHTML = ''; if (karty) karty.hidden = true; return; }
    if (wybor.typ === 'droga') {
      tu.innerHTML = '<span>' + esc(nazwaDrogi(wybor.d)) + '</span> <span class="at-ang">(ang. <span lang="en">' + esc(angielskaDrogi(wybor.d)) + '</span>)</span>' + rola(konceDrogi(wybor.d)); if (karty) karty.hidden = true;
    } else if (wybor.typ === 'parcela') {
      // parcela: struktura, w której leży, półkula i jej sieci jako linki do kart (klucz barw zszedł w przeglądzie 2026-12-06 jako legenda;
      // wskazanie mówi słowami, jak blisko aktywność idzie razem). Karty jej sieci pod kartą
      if (!D) { tu.innerHTML = ''; if (karty) karty.hidden = true; return; }
      const zObszaru = wybor.zListy ? sieciObszaru(wybor.zListy) : [], kody = zObszaru.length ? zObszaru : sieciParceli(wybor.k);
      // struktura i półkula tylko dla czytnika ekranu: nazwę niesie już przycisk listy w menu, a na telefonie pole szukania
      const hz = D.meta.parcele[wybor.k][0];
      tu.innerHTML = (wszystkieMiejsca().length > 1 ? '<span aria-hidden="true">' + esc(nazwaPoz(wybor)) + '</span>' : '') + '<span class="sr-only">' + esc(wybor.zListy ? REG[wybor.zListy - 1][0] : nazwaParceli(wybor.k)) + (wybor.str === 2 ? ', obie półkule' : hz ? ', prawa półkula' : ', lewa półkula') + '</span>' + (wszystkieMiejsca().length > 1 && kody.length ? ' · ' : '') + kody.map((n) => link(URL[n], kodKrotki(n))).join(' · ');
      const lista = [];
      kody.forEach((n) => (KARTY_SIECI[n] || []).forEach((x) => { if (!lista.some((y) => y[1] === x[1])) lista.push([x[0], x[1], x[2] || KOL[n]]); }));
      // struktura pod korą: mówi, czego na obrazie brakuje, bo traktografia nie rozróżnia tam końca włókna od przejścia, a pusty mózg czytało się jak
      // brak połączeń (jego pytanie, 2026-12-31: *skorupa and jadro ogoniaste have no connections?*), i prowadzi do kart, które opisują resztę
      if (wybor.k >= 400) {
        const nr = REG.findIndex((x) => x[0] === nazwaParceli(wybor.k)) + 1, moje = nr ? KARTY_OBSZARU[nr] || [] : [], ma = MA_WLOKNA.includes(nrPod(wybor.k)), imie = wybor.zListy ? REG[wybor.zListy - 1][0] : nazwaParceli(wybor.k), slowa = SLOWA[imie];
        moje.forEach((x) => { if (!lista.some((y) => y[1] === x[1])) lista.push(x); });
        const kj = moje.find((x) => x[0] === 'Drogi jąder podstawy');
        // miejsce, z którego nie ma czego narysować, mówi jednym zdaniem, z czym łączy je anatomia, zamiast obiecywać włókna, których nie widać
        // „między” ma w polu swoje zdanie, a zdanie o włóknach jednego miejsca mówiło obok co innego (student, 2027-01-01)
        // każde zdanie stoi samo: złożone w jedno czytało się „a Atlas rysuje tylko włókna między nimi, a karta Drogi jąder podstawy opisuje resztę” (student, 2027-01-02)
        const gdzie = nazwaParceli(wybor.k), zd = slowa ? esc(slowa) : !ma ? 'Współczesne atlasy włókien nie są jeszcze w stanie wiarygodnie pokazać połączeń tego miejsca.'
          : gdzie === 'ciało migdałowate' ? 'Atlas rysuje stąd tylko włókna do płata skroniowego.' + (imie === gdzie ? ' Połączeń z podwzgórzem i korą czołową współczesne atlasy włókien nie są jeszcze w stanie wiarygodnie pokazać.' : '')
          : 'Atlas rysuje tylko włókna między ' + (imie === 'jądra podstawy' ? 'prążkowiem' : 'tym miejscem') + ' a korą.' + (gdzie === 'hipokamp' ? ' Sklepienie łączy hipokamp z podwzgórzem.' : '');
        if (rysuje() !== 'miedzy' && (slowa || !PRZEBIEG[imie])) tu.innerHTML += '<span class="at-rola">' + zd + (kj && !slowa ? ' Karta ' + link(kj[1], 'Drogi jąder podstawy') + (ma ? ' opisuje resztę połączeń.' : ' opisuje te połączenia.') : '') + '</span>';
      }
      if (karty) {
        karty.querySelector('.wk-chips').innerHTML = lista.sort((a, b) => a[0].localeCompare(b[0], 'pl')).map(([h, u, c]) => '<a href="' + esc(u) + '" class="wk-chip" style="--c:' + c + '">' + esc(h) + '</a>').join('');
        karty.hidden = !lista.length;
      }
    } else if (wybor.typ === 'plat') {
      // płat: jego nazwa prowadzi do karty Płaty mózgu w wiki, bo płat nie ma własnej karty; pod widokami karty, których miejsce leży
      // w jego obszarach (przegląd 2026-12-01: bez linku płat nie prowadził do żadnej karty)
      tu.innerHTML = (PRZEGLAD.platy ? link(PRZEGLAD.platy[1], esc(wybor.p)) : '<span>' + esc(wybor.p) + '</span>') + rola(OPISY.plat[wybor.p]);
      const lista = REG.map((r, j) => [r, j + 1]).filter(([r]) => r[2] === wybor.p).flatMap(([, j]) => KARTY_OBSZARU[j] || []).filter((x, j, a) => a.findIndex((y) => y[1] === x[1]) === j);
      if (karty) {
        karty.querySelector('.wk-chips').innerHTML = lista.map(([h, u, c]) => '<a href="' + esc(u) + '" class="wk-chip" style="--c:' + c + '">' + esc(h) + '</a>').join('');
        karty.hidden = !lista.length;
      }
    } else if (wybor.typ === 'siec') {
      tu.innerHTML = wybor.kody.map((n) => link(URL[n], (wybor.kody.length > 1 ? kodKrotki : kodHtml)(n))).join(' · ') + (wybor.kody.length === 1 ? rola(OPISY.siec[wybor.kody[0]]) : wybor.kody.length === 2 && wybor.kody.includes('SN') && wybor.kody.includes('VAN') ? rola(OPISY.obie) : '');
      const lista = [];
      wybor.kody.forEach((n) => (KARTY_SIECI[n] || []).forEach((x) => { if (!lista.some((y) => y[1] === x[1])) lista.push([x[0], x[1], x[2] || KOL[n]]); }));
      if (karty) {
        karty.querySelector('.wk-chips').innerHTML = lista.sort((a, b) => a[0].localeCompare(b[0], 'pl')).map(([h, u, c]) => '<a href="' + esc(u) + '" class="wk-chip" style="--c:' + c + '">' + esc(h) + '</a>').join('');
        karty.hidden = !lista.length;
      }
    } else {
      const o = REG[wybor.n - 1];
      const czesci = [link(o[1], esc(o[0]))];
      const nad = JAK[wybor.n] ? REG[JAK[wybor.n] - 1] : null;
      if (nad) czesci.push(link(nad[1], esc(nad[0])));
      // płat obszaru prowadzi do widoku Płaty z tym płatem zaznaczonym
      if (o[2]) czesci.push(link(STRONY.platy ? STRONY.platy + '#plat-' + platAdres(o[2]) : o[3], esc(o[2])));
      sieciObszaru(wybor.n).forEach((n) => czesci.push(link(URL[n], kodKrotki(n))));
      tu.innerHTML = czesci.join(' · ');
      // karty grupy to jej własne i karty jej części (śródmózgowie i wzgórek górny); część bez kart pokazuje karty swojej grupy
      const zCzesci = [wybor.n].concat(REG.map((_, j) => j + 1).filter((j) => wyzej(j, wybor.n))).flatMap((j) => KARTY_OBSZARU[j] || []);
      // część bez kart pokazuje karty najbliższej grupy, która je ma, na każdym szczeblu
      let wyzszy = JAK[wybor.n];
      while (wyzszy && !(KARTY_OBSZARU[wyzszy] || []).length) wyzszy = JAK[wyzszy];
      const lista = (zCzesci.length ? zCzesci : KARTY_OBSZARU[wyzszy] || []).filter((x, j, a) => a.findIndex((y) => y[1] === x[1]) === j);
      if (karty) {
        karty.querySelector('.wk-chips').innerHTML = lista.map(([h, u, c]) => '<a href="' + esc(u) + '" class="wk-chip" style="--c:' + c + '">' + esc(h) + '</a>').join('');
        karty.hidden = !lista.length;
      }
    }
    tu.hidden = false;
  }
  // strona zaznaczenia: sieć albo obszar z kartą ma swoją stronę, brak zaznaczenia przegląd trybu, reszta adres /atlas/#siec-…
  // albo /atlas/#obszar-…; zaznaczenie zmienia adres bez nowego wpisu w historii, jak dotąd
  // płat i oba przeglądy anatomii stoją na stronie Płaty mózgu: płat z adresem #plat-…, przegląd Obszarów z #obszary
  // Połączenia stoją na stronie /atlas/ (/atlas/#polaczenia, parcela /atlas/#polaczenie-<numer>), pod widokami karty sieci zaznaczonej
  // parceli
  // Komory są działem menu, a pod spodem działają jak Obszary: ten sam wybór, te same przekroje i to samo pole wybranych. Dział idzie za tym, co wybrane, więc komora
  // kliknięta na mózgu albo otwarta z linku też stoi w Komorach (jego słowa, 2027-01-02: *make komory a separate section, not in obszary*)
  const KOMORY = REG.findIndex((r) => r[0] === 'układ komorowy') + 1, toKomora = (n) => !!KOMORY && wprost(n, KOMORY);
  let wKomorach = false;
  const dzial = () => (tryb === 'obszary' && wKomorach ? 'komory' : tryb);
  const stronaWyboru = (w, t) => (w && w.typ === 'droga' ? '' : !w ? (t === 'sieci' || t === 'polaczenia' || t === 'drogi' || t === 'komory' ? STRONY.sieci : STRONY.obszary) : w.typ === 'parcela' ? '' : w.typ === 'plat' ? STRONY.platy || STRONY.obszary : w.typ === 'siec' ? (w.kody.length === 1 ? STRONY.siec[w.kody[0]] : '') : STRONY.obszar[w.n]) || '';
  const kartyWyboru = (w, t) => (w && w.typ === 'parcela' ? sieciParceli(w.k).map((n) => STRONY.siec[n]).filter(Boolean) : w && w.typ === 'siec' && w.kody.length > 1 ? w.kody.map((n) => STRONY.siec[n]).filter(Boolean) : [stronaWyboru(w, t)].filter(Boolean));
  // struktury pod korą, które mają włókna: ciało migdałowate, jądro ogoniaste, hipokamp, skorupa, wzgórze (`wlokna_pliki.py`)
  const MA_WLOKNA = [1, 2, 3, 5, 6, 7, 8];
  const nazwaPoz = (w) => (w.typ === 'droga' ? nazwaDrogi(w.d) : w.typ === 'siec' ? NAZWA[w.kody[0]] || w.kody[0] : w.typ === 'plat' ? w.p : w.typ === 'parcela' ? (w.zListy ? REG[w.zListy - 1][0] : nazwaParceli(w.k)) + LITERA[(w.zListy ? w.str : stronaPar(w.k)) || 0] : REG[w.n - 1][0] + (tryb === 'polaczenia' && parceleW(w).length ? LITERA[regionW(w).str] : ''));
  const barwaPoz = (w) => (w.typ === 'siec' ? KOL[w.kody[0]] : w.typ === 'plat' ? PLAT_KOL[w.p] : PIN_KOL.slice().sort((a, b) => zestaw.filter((q) => q.kolor === a).length - zestaw.filter((q) => q.kolor === b).length)[0]);
  // jedno miejsce, które jest też bieżącym wyborem, nosi złoto wyboru; przy kilku każde trzyma swoją barwę, bo inaczej *ta żółta* co chwilę byłaby inna
  const barwaTeraz = (q) => ((q.w.typ === 'obszar' || q.w.typ === 'parcela' || q.w.typ === 'droga') && zestaw.length === 1 && tenSam(q.w, wybor) ? ZLOTE : q.kolor);
  const wstaw = (w) => pozycje(cale(w)).forEach((p) => { const id = idPoz(p); if (wZestawie(p)) return; if (p.str === 2) zestaw = zestaw.filter((q) => nrMiejsca(q.w) !== nrMiejsca(p)); if (!kawalek(p)) { const ks = parceleW(p); zestaw = zestaw.filter((q) => !(kawalek(q.w) && ks.includes(q.w.k))); } zestaw.push({ id, w: p, kolor: barwaPoz(p), widac: true }); });
  // + dokłada miejsce i to, co czytelnik wybrał przed nim; drugi raz zdejmuje. Cięcia i kamera zostają
  const zdejmijLuz = () => { zestaw = zestaw.filter((q) => !q.luz); };
  function dolacz(w, zostan) {
    w = cale(w);
    if (!w) return;
    if (wZestawie(w)) { zdejmij(pozycje(w).map(idPoz)); return; }
    // to, co wybrane przed chwilą, a nie zostawione, też stoi w polu, więc znak je zdejmuje
    { const l = luzne().map((q) => q.id), ids = pozycje(w).map(idPoz); if (ids.length && ids.every((x) => l.includes(x))) { const r = wybor.typ === 'siec' ? wybor.kody.filter((x) => !ids.includes(x.toLowerCase())) : []; wybierz(r.length ? { typ: 'siec', kody: r } : null, false, 'dodaj'); return; } }
    // obszar bez strony, kliknięty na mózgu albo w chipie, jest tym samym obszarem, który stoi w polu po którejś stronie
    if (w.typ === 'obszar' && w.str === undefined) { const sa = wPoluObszar(w.n); if (sa.length) { zdejmij(sa); return; } }
    for (const q of zestaw) if (q.w.typ !== 'droga') delete q.samo;   // czytelnik dokłada następne, więc miejsce, od którego zaczął, zostaje
    const pierwsze = !zestaw.length;
    if (wybor && !wZestawie(wybor)) wstaw(wybor);
    wstaw(w);
    if (w.typ === 'droga' && zostan && tryb === 'polaczenia') { wybierz(wybor, false, 'dodaj'); return; }   // jak obszar: włókna zostają (audyt, 2027-01-01)
    if (w.typ === 'droga' && tryb !== 'drogi') ustawTryb('drogi');
    // struktura dodana spod drogi zostawia drogę na miejscu
    if (w.typ === 'obszar' && tryb === 'drogi') { if (pierwsze) mozg.dispatchEvent(new CustomEvent('atlas-odslon')); wybierz(wybor, false, 'dodaj'); return; }
    if (w.typ === 'parcela' && !D) zPolaczeniami();
    // płat i sieć dołożone w Połączeniach albo w Obszarach stoją w polu, a wyborem zostaje obszar, bo ich własny adres otwierałby inny tryb
    if ((w.typ === 'plat' || w.typ === 'siec') && (tryb === 'polaczenia' || tryb === 'obszary')) wybierz(wybor, false, 'dodaj'); else
    wybierz(w, false, 'dodaj');
    if (pierwsze) mozg.dispatchEvent(new CustomEvent('atlas-odslon'));
  }
  // Miejsce, którego włókien Połączenia nie mają, pokazuje drogi, które się w nim kończą, a pęczek istoty białej siebie samego (jego słowa, 2027-01-01: *hunt the
  // mistakes and fix them*; wcześniej przycisk z ciała modzelowatego prowadził do pustego mózgu i zdania, że to miejsce nie ma włókien)
  const nrObszaru = (x) => REG.findIndex((y) => y[0] === x) + 1;
  const konczySie = (d, n) => d.gdzie.some((x) => { const q = nrObszaru(x); return q && (q === n || wyzej(q, n)); });
  // mała struktura bez własnej parceli pożycza sąsiednią, a jej drogi należą do sąsiada: przy jądrze węchowym przednim stało ciało modzelowate
  const swoja = (w) => !w.zListy || parceleW(w).some((k) => { const a = OBJ.A2R[D.meta.parcele[k][1]]; return wprost(a, w.zListy) || wprost(w.zListy, a); });
  // obszar ma te same drogi, czy stoi z połączeniami, czy bez: `tez` to obszary, od których nazywają się parcele drogi (audyt, 2027-01-01: zakręt przedśrodkowy miał
  // siedem dróg w Obszarach, a dziewięć przy połączeniach); kawałek kliknięty na mózgu ma drogi swojej parceli
  const siega = (d, n) => konczySie(d, n) || (d.tez || []).some((x) => { const q = nrObszaru(x); return q && (q === n || wyzej(q, n)); });
  const drogiTu = (w, n, ks) => LISTA_DROG.filter((d) => (kawalek(w) ? w.k < 400 && d.par.some((x) => ks.includes(x)) : siega(d, n)));
  // Obszar pokazuje włókna u siebie i nigdy nie odsyła do Dróg (jego słowa, 2027-01-02: *when the obszary menu is there you CANNOT give the drogi! this is super
  // confusing*); wyjątkiem jest stary adres pęczka, którego na liście Obszarów nie ma
  const drogaTaSama = (n) => LISTA_DROG.find((d) => d.nazwa === REG[n - 1][0]);
  // z zakrętu kory schodzą do pnia te drogi, które się w nim zaczynają; jego włókna to same końce, bo droga z sąsiedniego zakrętu też przechodzi pod jego korą
  const zKory = (n) => { const x = rodzajMiejsca(n) === 'kora' ? Z_KORY.filter((k) => siega(LISTA_DROG.find((d) => d.kod === k), n)) : []; return x.length ? x : null; };
  const pamiecDrog = new Map(), drogiMiejsca = (n) => { if (!pamiecDrog.has(n)) { const d = drogaTaSama(n); pamiecDrog.set(n, d ? [d] : []); } return pamiecDrog.get(n); };
  const rodzajMiejsca = (n) => OBJ.RODZAJ[n] || OBJ.RODZAJ[OBJ.A2R.findIndex((r, a) => a && wyzej(r, n))] || '';
  // dodaj: miejsce dochodzi do wybranych, a bez tego zastępuje to, co było wybrane i niezostawione, jak każdy wybór z listy
  // Drogi i miejsce, które do wybranych dołożył przycisk, a nie czytelnik, schodzą, kiedy wybiera się coś nowego (audyt, 2027-01-01: po trzech miejscach
  // pod rząd w polu stało dziewięć pozycji, z których nikt sześciu nie wybrał)
  function zdejmijDolozone() { zestaw = zestaw.filter((q) => !q.samo); }
  // zostan: miejsce dołożone z listy przy połączeniach staje obok swoich dróg, a włókna pozostałych miejsc i otwarta lista zostają
  function pokazDrogi(n, dodaj, zostan) {
    const xs = drogiMiejsca(n); if (!xs.length) return false;
    const w = { typ: 'obszar', n }, sama = !!drogaTaSama(n);
    if (!dodaj) zdejmijDolozone();   // przy kilku miejscach drogi drugiego zdejmowały drogi pierwszego
    const bylo = new Set(zestaw.map((q) => q.id));
    if (dodaj && wybor && !tenSam(wybor, w)) wstaw(wybor);
    if (sama) zestaw = zestaw.filter((q) => q.id !== idPoz(w)); else wstaw(w);
    if (tryb !== 'drogi' && !zostan) ustawTryb('drogi');
    if (!sama || dodaj) xs.forEach((d) => wstaw({ typ: 'droga', d: d.kod }));
    for (const q of zestaw) if (!bylo.has(q.id) && (q.w.typ === 'droga' || !dodaj)) { q.samo = true; q.z = idPoz(w); if (!zostan) q.co = 'od'; }
    if (zostan) { wybierz(wybor, false, 'dodaj'); return true; }
    wybierz({ typ: 'droga', d: xs[0].kod }, false, sama && !dodaj ? 'lista' : 'dodaj');
    return true;
  }
  function zdejmij(ids) {
    // drogi, które przyszły z miejscem, schodzą razem z nim
    ids = ids.concat(zestaw.filter((q) => q.samo && (ids.includes(q.z) || ids.includes(q.z2))).map((q) => q.id));
    zestaw = zestaw.filter((q) => !ids.includes(q.id));
    const w = wybor && pozycje(wybor).some((p) => ids.includes(idPoz(p))) ? null : wybor;
    wybierz(w, false, 'dodaj');
  }
  // Co leży na drugim końcu włókien zaznaczonego miejsca i które z nazwanych dróg się w nim kończą
  const laczy = ATLAS ? document.querySelector('.at-laczy') : null;
  const cosPrzycisk = (id, nazwa, blada) => '<button type="button" class="wk-chip' + (blada ? ' at-blada' : '') + '" data-lacz="' + id + '">' + esc(nazwa) + '</button>';
  const idKonca = (n, s, k) => { const i = REG.findIndex((x) => x[0] === n); return i < 0 ? 'p' + (k + 1) : ['o-', 'r-', 'b-'][s] + REG[i][4]; };
  // Przy kilku wybranych miejscach spis pokazuje jedno naraz, a nazwy nad nim je przełączają (jego słowa, 2027-01-02: *i want them to be displayed in this box below the
  // atlas, so I can select one of them and see where each one goes*; wcześniej spisy stały jeden pod drugim, a bez połączeń tylko ostatni)
  let spisM = [], spisKto = '', spisByly = [], spisWybor = '', spisStoi = false;
  const wSpisie = () => (spisM.find((q) => q.id === spisKto) || { w: wybor }).w;
  const skadKonce = (w) => (w.typ === 'parcela' && w.zListy && w.k >= 400 && MA_WLOKNA.includes(nrPod(w.k)) && !CALA[REG[w.zListy - 1][0]] && (nrPod(w.k) === 7 || REG[w.zListy - 1][0] !== nazwaParceli(w.k)) ? 'Część końców włókien jest niepewna, więc włókno, które w Atlasie kończy się tutaj, w mózgu może się kończyć obok.' : '');
  // miejsce, o którym spis nie ma nic, mówi jednym zdaniem, dlaczego
  let bezWlk = false;   // włókna się nie wczytały
  const pustySpis = (w, sa) => (w.typ === 'obszar' && rodzajMiejsca(w.n) === 'komora' ? 'To przestrzeń wypełniona płynem, więc nie wychodzą z niej włókna.'
    : tryb !== 'polaczenia' ? (w.typ === 'obszar' || w.typ === 'parcela' ? 'Żadna z dróg Atlasu tu nie sięga.' : 'Włókna zobaczysz po naciśnięciu „pokaż połączenia od wybranych obszarów”.')
    : !jakie ? 'Połączenia są schowane.' : !wlk ? (bezWlk || bezDanych ? BEZ_POLACZEN : 'Włókna się wczytują.') : sa ? 'Włókna stąd nie dochodzą do innych struktur.' : 'Atlas nie pokazuje stąd włókien.');
  function pokazSpis(id, fokus) {
    spisKto = id;
    laczy.querySelectorAll('.at-spis-kto [role="tab"]').forEach((b) => { const ten = b.dataset.spis === id; b.setAttribute('aria-selected', String(ten)); b.tabIndex = ten ? 0 : -1; if (ten && fokus) b.focus({ preventScroll: true }); });
    laczy.querySelectorAll('.at-spis-stos > div').forEach((d) => { d.hidden = d.dataset.spis !== id; });
  }
  // spis jednego miejsca: co leży na drugim końcu jego włókien, drogi, które przez nie biegną, i drogi, które tu sięgają
  function spisMiejsca(w, kogo, laczone) {
    // kropka sieci i drogi stoi tylko wtedy, kiedy włókna mają ich barwy: przy jednym miejscu w rysunku. Przy kilku włókno ma barwę swojego miejsca, a na tkance i na MRI
    // wszystkie mają jedną, więc kropki mówiły o barwach, których na rysunku nie było (audyt, 2027-01-02)
    const barwy = !wlk || (wlk.M.length === 1 && !widok), kropka = (c) => (barwy ? '<i style="background:' + c + '"></i>' : '');
    let h = ''; const moje = !w ? [] : w.typ === 'obszar' ? [w.n] : w.typ === 'parcela' && D ? [w.zListy || REG.findIndex((x) => x[0] === nazwaParceli(w.k)) + 1] : [], ks = w ? parceleW(w) : [];
    const naKoncu = w && wlk && !laczone && (jakie || tryb !== 'polaczenia') && !(tryb === 'polaczenia' && wlk.pokaz === 'miedzy') ? wlk.partnerzy[wlk.M.findIndex((m) => m.id === idPoz(w))] : null;
    if (naKoncu) {
      // struktura, w której leży drugi koniec włókna, a nie ta, której parcela ma najwięcej; te same struktury półkuli liczą się razem, a płat i sieć, które
      // leżą po obu stronach, biorą obie półkule razem. Struktura stoi pod każdą siecią, w której leży co najmniej 15 % jej włókien, tak jak w wierszu obszaru;
      // wcześniej pod jedną, więc fioletowe włókna sieci domyślnej nie miały na liście swojej grupy (audyt, 2027-01-01)
      const nrM = wlk.M.findIndex((m) => m.id === idPoz(w)), pewni = wlk.pewni[nrM], narys = wlk.narysowane[nrM], po = new Map(), strW = w.typ === 'siec' || w.typ === 'plat' ? 0 : (regionW(w) || { str: stronaPar(w.k) }).str, obie = w.typ === 'siec' || w.typ === 'plat' || strW === 2, moja = strW;
      naKoncu.forEach((ile, e) => { const [j, a, y] = rozloz(e), n = j >= 400 ? nazwaParceli(j) : OBJ.NAZWY[a] || nazwaParceli(j), kl = n + (obie ? '' : '|' + stronaPar(j)), sieci = y && OBJ.sieci[y - 1] ? OBJ.sieci[y - 1][1] : [], o = po.get(kl) || { n, s: obie ? moja : stronaPar(j), ile: 0, k: j, naj: 0, sieci: new Map(), pewna: false, nar: 0, sieciN: new Map() }, sc = sieci[0] || (j >= 400 ? '' : '-'); o.ile += ile; if (pewni.has(e)) o.pewna = true; const nr_ = narys.get(e) || 0; o.nar += nr_; o.sieciN.set(sc, (o.sieciN.get(sc) || 0) + nr_); o.sieci.set(sc, (o.sieci.get(sc) || 0) + ile); if (ile > o.naj) { o.naj = ile; o.k = j; } po.set(kl, o); });
      const gr = new Map(); [...po.values()].filter((o) => o.n && !(w.typ === 'parcela' && o.n === (w.zListy ? REG[w.zListy - 1][0] : nazwaParceli(w.k)) && o.s === moja)).filter((o, _, a) => o.ile >= 0.005 * a.reduce((s, x) => s + x.ile, 0) || (o.nar && o.nar >= 0.005 * a.reduce((s, x) => s + x.nar, 0))).sort((a, b) => b.ile - a.ile).forEach((o) => { const naj = Math.max(...o.sieci.values()); o.sieci.forEach((ile, sc) => { if (ile < 0.15 * o.ile && ile < naj && (o.sieciN.get(sc) || 0) < Math.max(1, 0.15 * o.nar)) return; if (!gr.has(sc)) gr.set(sc, []); gr.get(sc).push({ ...o, tu: ile }); }); });
      gr.forEach((xs) => xs.sort((a, b) => b.tu - a.tu));
      if (gr.size) h += '<h2>' + (kogo ? kogo + 'na drugim końcu włókien' : 'Na drugim końcu włókien') + '</h2>' + [...gr].map(([kod, xs]) => '<div class="at-laczy-gr"><h3>' + (kod && kod !== '-' ? kropka(KOL[kod]) + esc(NAZWA[kod]) : xs.some((o) => o.k >= 400) ? kropka(BARWA_POD_KORA) + 'pod korą' : kropka('#efe6d4') + 'sieć skroniowo-ciemieniowa') + '</h3><div class="wk-chips">' + xs.map((o) => cosPrzycisk(idKonca(o.n, o.s, o.k), o.n + (o.s === moja ? '' : o.s ? ' P' : ' L'), !o.pewna)).join('') + '</div></div>').join('');
    }
    // „między” rysuje drogi wszystkich wybranych miejsc, więc spis też wymienia je wszystkie, a nie tylko drogi ostatniego (audyt, 2027-01-02)
    const miedzyM = tryb === 'polaczenia' && wlk && wlk.pokaz === 'miedzy', przezTu = !w || !wlk || tryb !== 'polaczenia' ? null : miedzyM ? new Map(wlk.przez.flatMap((x) => [...x])) : wlk.przez[wlk.M.findIndex((m) => m.id === idPoz(w))];
    if (przezTu && przezTu.size) h += '<h2>' + (miedzyM ? 'Drogi między wybranymi miejscami' : kogo ? kogo + 'drogi, które się tu zaczynają, kończą albo tędy biegną' : 'Drogi, które się tu zaczynają, kończą albo tędy biegną') + '</h2>' + [...przezTu].sort((a, b) => b[1] - a[1]).map(([kod]) => { const d = LISTA_DROG.find((x) => x.kod === kod), xs = d.gdzie.map((x) => REG.findIndex((y) => y[0] === x) + 1).filter((n) => n && n !== moje[0]); return '<div class="at-laczy-gr"><h3>' + kropka(wlk.M[0].koncowe && wlk.M[0].drogi ? BARWA_Z_KORY : BARWA_DROGI[kod]) + esc(d.nazwa) + '</h3><div>' + (d.konce ? '<p class="at-konce">' + esc(d.konce) + '</p>' : '') + (xs.length ? '<div class="wk-chips">' + xs.map((n) => cosPrzycisk('o' + n, REG[n - 1][0])).join('') + '</div>' : '') + '</div></div>'; }).join('');
    const nr = laczone ? 0 : moje[0], drogi = (!nr ? [] : drogiTu(w, nr, ks)).filter((d) => !przezTu || !przezTu.has(d.kod));
    if (drogi.length) h += '<h2>' + (kogo ? kogo + 'drogi, które tu sięgają' : 'Drogi, które tu sięgają') + '</h2><p class="at-nazwy-drog">' + drogi.map((d) => esc(d.nazwa)).join(', ') + '</p>';
    return [h, !!((naKoncu && naKoncu.size) || drogi.length || (przezTu && przezTu.size))];
  }
  function spis() {
    if (!laczy) return;
    let h = '';
    if (wybor && wybor.typ === 'droga') {
      const krok = (n, t) => { const i = REG.findIndex((x) => x[0] === n) + 1; return i ? cosPrzycisk('o' + i, t) : t; };
      const xs = (LISTA_DROG.find((d) => d.kod === wybor.d) || { gdzie: [] }).gdzie.map((x) => REG.findIndex((y) => y[0] === x) + 1).filter(Boolean);
      if (xs.length && !(LISTA_DROG.find((d) => d.kod === wybor.d) || {}).bezSpisu) h += '<h2>' + 'Struktury na końcach drogi' + '</h2><div class="wk-chips">' + xs.map((n) => cosPrzycisk('o' + n, REG[n - 1][0])).join('') + '</div>';
    }
    // bez bieżącego wyboru spis mówi o ostatnim miejscu zestawu
    const ost = [...zestaw].reverse().find((q) => q.widac && (q.w.typ === 'parcela' || (q.w.typ === 'obszar' && tryb === 'obszary') || (tryb === 'polaczenia' && q.w.typ !== 'droga')));
    const w = wybor || (ost ? ost.w : null), kogo = zestaw.length && w ? '<span class="at-laczy-kogo">' + esc(nazwaPoz(w)) + '</span>' : '', moje = !w ? [] : w.typ === 'obszar' ? [w.n] : w.typ === 'parcela' && D ? [w.zListy || REG.findIndex((x) => x[0] === nazwaParceli(w.k)) + 1] : [];
    const ks = w ? parceleW(w) : [];
    // „między”: przy każdym miejscu struktury, w których kończą się włókna łączące je z pozostałymi. Wcześniej stały tu wszystkie połączenia ostatniego miejsca,
    // więc obok włókien między płatem czołowym a ciemieniowym spis wymieniał hipokamp i wzgórze (student, 2027-01-01)
    const laczone = tryb === 'polaczenia' && wlk && wlk.pokaz === 'miedzy' && pary.ile > 0;
    if (laczone) {
      const gr = wlk.M.map((m, i) => {
        const q = wszystkieMiejsca().find((x) => x.id === m.id), po = new Map(); if (!q) return '';
        wlk.wlasne[i].forEach((ile, e) => { const [j, a] = rozloz(e), n = j >= 400 ? nazwaParceli(j) : OBJ.NAZWY[a] || nazwaParceli(j), o = po.get(n) || { n, ile: 0, s: stronaPar(j), k: j, pewna: false }; o.ile += ile; if (wlk.pewniWlasni[i].has(e)) o.pewna = true; po.set(n, o); });
        const xs = [...po.values()].filter((o) => o.n).sort((a, b) => b.ile - a.ile).slice(0, 12); if (xs.length < 2) return '';
        return '<div class="at-laczy-gr"><h3><i style="background:' + m.kolor + '"></i>' + esc(nazwaPoz(q.w)) + '</h3><div class="wk-chips">' + xs.map((o) => cosPrzycisk(idKonca(o.n, o.s, o.k), o.n, !o.pewna)).join('') + '</div></div>';
      }).join('');
      if (gr) h += '<h2>Struktury na końcach włókien łączących wybrane miejsca</h2>' + gr;
      // przy trzech miejscach i więcej spis mówi, które pary łączą włókna, bo wymieniał same drogi z nazwą (audyt, 2027-01-02)
      const nazwaM = (i) => { const q = wszystkieMiejsca().find((x) => x.id === wlk.M[i].id); return q ? nazwaPoz(q.w) : ''; }, pary3 = wlk.M.length > 2 || !gr ? [...new Set(wlk.wiazki.filter((g) => g.kon >= 0 && !g.kodDrogi).map((g) => [g.pocz, g.kon].sort((a, b) => a - b).join()))].map((x) => x.split(',').map((i) => nazwaM(Number(i)))).filter((x) => x.every(Boolean)) : [];
      if (pary3.length) h += '<h2>Miejsca połączone włóknami</h2><p class="at-nazwy-drog">' + pary3.map((x) => esc(x.join(' i '))).join(', ') + '</p>';
    }
    spisM = tryb === 'obszary' || (tryb === 'polaczenia' && rysuje() !== 'miedzy') ? wszystkieMiejsca().filter((q) => q.widac && q.w.typ !== 'droga') : []; if (spisM.length < 2) spisM = [];
    if (spisM.length) {
      const ids = spisM.map((q) => q.id), bw = wybor ? idPoz(wybor) : '';
      // nowe miejsce i nowy wybór otwierają swój spis; nazwa dołożona z samego spisu zostawia czytelnika tam, gdzie czyta
      if (!ids.includes(spisKto) || (!spisStoi && (ids.some((x) => !spisByly.includes(x)) || (bw && bw !== spisWybor)))) spisKto = ids.includes(bw) ? bw : ids[ids.length - 1];
      spisByly = ids; spisWybor = bw;
      const S = spisM.map((q) => spisMiejsca(q.w, '', false));
      if (S.some(([, jest]) => jest)) {
        h += '<div class="at-spis-kto" role="tablist" aria-label="Wybrane miejsca">' + spisM.map((q) => '<button type="button" role="tab" id="at-sk-' + q.id + '" aria-controls="at-sp-' + q.id + '" data-spis="' + q.id + '"><i style="background:' + (q.luzne ? q.kolor : barwaTeraz(q)) + '"></i>' + esc(nazwaPoz(q.w)) + '</button>').join('') + '</div>'
          + '<div class="at-spis-stos">' + spisM.map((q, i) => '<div role="tabpanel" id="at-sp-' + q.id + '" aria-labelledby="at-sk-' + q.id + '" data-spis="' + q.id + '">' + (S[i][0] || '<p class="at-nazwy-drog">' + pustySpis(q.w, S[i][1]) + '</p>') + (tryb === 'polaczenia' && skadKonce(q.w) ? '<p class="at-laczy-skad">' + skadKonce(q.w) + '</p>' : '') + '</div>').join('') + '</div>';
      } else spisM = [];
    } else { spisByly = wszystkieMiejsca().map((q) => q.id); spisWybor = wybor ? idPoz(wybor) : ''; if (!spisStoi) spisKto = spisByly[0] || ''; }
    let opisane = spisM.length > 0;
    if (!spisM.length) { const [hm, jest] = spisMiejsca(w, kogo, laczone); h += hm; opisane = jest; }
    if ((h || laczone || (w && w.typ === 'droga')) && w && (w.typ === 'droga' || (w.typ !== 'droga' && tryb === 'polaczenia' && (laczone || opisane)))) h += '<p class="at-laczy-skad">Włókna komputer odtworzył z obrazów dyfuzyjnego MRI. Nie widać po nich, w którą stronę aktywność biegnie' + (w.typ === 'droga' && jednokierunkowa(w.d) ? ', więc strzałkę przy nazwie Atlas bierze z podręczników.' : '.') + (tryb === 'polaczenia' && wlk && wlk.przez.some((x) => x.size) ? ' Anatomia zna więcej dróg, niż Atlas pokazuje.' : '') + (wlk && tryb === 'polaczenia' && w.typ !== 'droga' && wlk.wiazki.some((x) => x.blada) ? ' Blade włókna są niepewne, bo Atlas nie ma dla nich potwierdzenia poza skanem. Krótkich włókien Atlas tak nie sprawdza.' : '') + (!spisM.length && skadKonce(w) ? ' ' + skadKonce(w) : '') + '</p>';
    const fk = document.activeElement && laczy.contains(document.activeElement) && document.activeElement.dataset.spis;
    laczy.innerHTML = h; laczy.hidden = !h; if (spisM.length) pokazSpis(spisKto, !!fk);
  }
  if (laczy) laczy.addEventListener('keydown', (e) => {
    const b = e.target.closest('.at-spis-kto [role="tab"]'), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!b || !d) return;
    e.preventDefault(); const n = spisM.findIndex((q) => q.id === b.dataset.spis); pokazSpis(spisM[(n + d + spisM.length) % spisM.length].id, true); rysujWszystko();
  });
  if (laczy) laczy.addEventListener('click', (e) => {
    const t = e.target.closest('.at-spis-kto [data-spis]'); if (t) { pokazSpis(t.dataset.spis); rysujWszystko(); return; }
    const b = e.target.closest('[data-lacz]'); if (!b) return;
    const id = b.dataset.lacz, w = id.startsWith('d-') ? { typ: 'droga', d: id.slice(2) } : /^[orb]-/.test(id) ? { typ: 'parcela', k: parcelaObszaru(D, REG.findIndex((x) => x[4] === id.slice(2)) + 1, 'orb'.indexOf(id[0])), zListy: REG.findIndex((x) => x[4] === id.slice(2)) + 1, str: 'orb'.indexOf(id[0]) } : id[0] === 'o' ? { typ: 'obszar', n: Number(id.slice(1)) } : { typ: 'parcela', k: Number(id.slice(1)) - 1 };
    if (wZestawie(w) || wPoluId(idPoz(w)) || (w.typ === 'obszar' && wPoluObszar(w.n).length)) return;
    spisStoi = true; dolacz(w); spisStoi = false;
    const g = mozg.querySelector('.at-glowny'); if (g) g.scrollIntoView({ block: 'nearest', behavior: cicho() ? 'auto' : 'smooth' });
  });
  // parcele obszaru od tej, która ma go najwięcej, w sieci, która zajmuje go najwięcej (drugi przegląd 2026-12-06: największa pojedyncza parcela zakrętu
  // przedśrodkowego należy do sieci grzbietowej uwagi, choć obszar zajmuje głównie sieć czuciowo-ruchowa); lewa półkula
  const POLA = [null, null];
  const policzPola = (d, str) => {
    if (!POLA[str]) { const NV = OBJ.wymiar[0] * OBJ.wymiar[1] * OBJ.wymiar[2], V = str ? d.R : d.L; POLA[str] = Array.from({ length: 256 }, () => new Map()); for (let i = 0; i < NV; i++) { const a = vol[2 * NV + i], v = a && V[i]; if (v) { const k = indeks(v, str); POLA[str][a].set(k, (POLA[str][a].get(k) || 0) + 1); } } }
    return POLA[str];
  };
  // liczone raz dla obszaru i strony: pole wybranych i lista pytają o to samo po kilka razy przy każdym naciśnięciu
  const pamiecParcel = new Map();
  function parceleObszaru(d, n, str = 0) {
    if (!d || !vol) return [];
    const klucz = n + '|' + str; if (!pamiecParcel.has(klucz)) pamiecParcel.set(klucz, str === 2 ? parceleObszaru(d, n, 0).concat(parceleObszaru(d, n, 1)) : liczParcele(d, n, str));
    return pamiecParcel.get(klucz);
  }
  function liczParcele(d, n, str) {
    if (TYLKO_DROGI.includes(REG[n - 1][0])) return [];   // skan nie ma stąd żadnych włókien
    policzPola(d, str);
    const ile = new Map(), naSiec = new Map(), siec = (k) => (k < 400 ? 'n' + d.meta.parcele[k][2] : 'g' + k), pola = POLA[str];
    for (let a = 1; a < 256; a++) if (pola[a].size && (OBJ.A2R[a] === n || wyzej(OBJ.A2R[a], n))) pola[a].forEach((c, k) => ile.set(k, (ile.get(k) || 0) + c));
    ile.forEach((c, x) => naSiec.set(siec(x), (naSiec.get(siec(x)) || 0) + c));
    const lista = [...ile].sort((p, q) => (naSiec.get(siec(q[0])) - naSiec.get(siec(p[0]))) || q[1] - p[1]).map(([k]) => k);
    // parcela nosi nazwę struktury, której ma najwięcej, więc najpierw te, które nazywają się jak obszar
    const swoje = lista.filter((k) => { if (k >= 400) return true; const a = OBJ.A2R[d.meta.parcele[k][1]]; return a === n || wyzej(a, n); });
    const sa = swoje.length ? swoje : lista; return sa.length || !PRZEBIEG[REG[n - 1][0]] ? sa : [PRZEBIEGI + (str === 1 ? 1 : 0)];
  }
  // Miejsce, od którego idą włókna (`wiazki.js`): sieć, płat, obszar z listy po swojej stronie albo parcela kliknięta na mózgu. Włókno należy do niego, kiedy
  // leży w nim jego koniec, w tych samych granicach, w jakich miejsce stoi na mózgu. Obszar czyta pliki parcel, których co najmniej dziesiąta część w nim
  // leży albo które zajmują co najmniej jego dziesiątą część
  const regionW = (w) => (!w ? null : w.typ === 'obszar' ? { n: w.n, str: w.str ?? stronaPola() } : w.typ === 'parcela' && w.zListy ? { n: w.zListy, str: w.str || 0 } : null);
  const polaW = (w) => { const o = regionW(w); if (o) return (k, r) => k >= 0 && PO_STRONIE(o.str, k) && wprost(r, o.n); const ks = parceleW(w); return (k) => ks.includes(k); };
  const rodzina = (y) => { const f = y && OBJ.sieci[y - 1] ? OBJ.sieci[y - 1][1].slice() : []; for (const { sieci: [a, b] } of WSP) if (f.includes(a) && !f.includes(b)) f.push(b); return f; };
  const pamiecMiejsc = new Map();
  // para struktura pod korą i kora, którą anatomia odrzuca; ta sama dla mózgu w 3D i dla spisu
  const NIE_MA = (g, k) => g[0] >= 400 && g[0] < 414 && k[0] < 400 && NIE_STAD[nazwaParceli(g[0])] === platObszaru(OBJ.A2R[k[1]]);
  const przodkowie = (n) => { const w = []; for (let x = JAK[n], i = 0; x && i < 8; x = JAK[x], i++) w.push(REG[x - 1][0]); return w; };
  function miejsceW(w) {
    const o = regionW(w), kl = o ? o.n + '|' + o.str : idPoz(w);
    if (pamiecMiejsc.has(kl)) return pamiecMiejsc.get(kl);
    const A2R = OBJ.A2R, zlicz = (str, czy) => { const ile = new Map(); for (const s of str === 2 ? [0, 1] : [str]) policzPola(D, s).forEach((m, a) => m.forEach((c, k) => { if (czy(a, k)) ile.set(k, (ile.get(k) || 0) + c); })); return ile; }, suma = (m) => [...m.values()].reduce((p, c) => p + c, 0);
    let m;
    if (o) {
      const ile = zlicz(o.str, (a) => wprost(A2R[a], o.n)), cale = zlicz(o.str, () => true), t = suma(ile), p = punktObszaru(o.n), jest = polaW({ typ: 'parcela', zListy: o.n, str: o.str });
      m = { duze: false, kand: [...ile].filter(([k, c]) => c >= 0.1 * cale.get(k) || c >= 0.1 * t).map(([k]) => k), rozmiar: t, jest: (p, a) => jest(p, A2R[a]), szuka: !!o.str, srodek: p && [o.str === 1 ? -p[0] : p[0], p[1], p[2]], obie: o.str === 2, drogi: PRZEBIEG[REG[o.n - 1][0]] || zKory(o.n), koncowe: !PRZEBIEG[REG[o.n - 1][0]], cala: CALA[REG[o.n - 1][0]] || null, str: o.str, wPolu: (a, s) => (o.str === 2 || s === o.str) && wprost(A2R[a], o.n) };
      m.szuka = m.szuka && m.kand.some((k) => k < 400);
      const zA = [REG[o.n - 1][0], ...przodkowie(o.n)].find((n) => KORA[n]);
      if (zA) { const z = KORA[zA].map((n) => REG.findIndex((x) => x[0] === n) + 1); const do1 = DO_PRZODU[zA]; m.drugi = (p, a) => p >= 400 || ((!do1 || D.cen[p * 3 + 1] <= do1) && z.some((n) => wprost(A2R[a], n))); }
      else { const nie = NIE_STAD[REG[o.n - 1][0]]; if (nie) m.drugi = (p, a) => p >= 400 || platObszaru(A2R[a]) !== nie; }
    } else if (w.typ === 'parcela') m = { duze: false, kand: [w.k], rozmiar: 1, jest: (p) => p === w.k, szuka: w.k < 400 && !!stronaPar(w.k), srodek: [0, 1, 2].map((i) => D.cen[w.k * 3 + i]) };
    else {
      const jest = w.typ === 'plat' ? (p, a) => p < 400 && platObszaru(A2R[a]) === w.p : (p, a, y) => p < 400 && rodzina(y).includes(w.kody[0]), czy = (a, k) => jest(k, a, D.meta.parcele[k][2]);
      m = { duze: true, kand: [], rozmiar: suma(zlicz(0, czy)) + suma(zlicz(1, czy)), jest, wPolu: w.typ === 'plat' ? (a) => platObszaru(A2R[a]) === w.p : null };
    }
    pamiecMiejsc.set(kl, m); return m;
  }
  // włókna bieżących miejsc, kiedy już są policzone: { M, pokaz, wiazki, ile, partnerzy }, i parcele, w których leżą drugie końce włókien bieżącego wyboru
  let wlk = null;
  const drugieKonce = (w = wybor) => { const i = wlk && w ? wlk.M.findIndex((m) => m.id === idPoz(w)) : -1; if (i < 0) return null; if (!wlk.konce) wlk.konce = new Map(); if (!wlk.konce.has(i)) wlk.konce.set(i, new Set([...wlk.partnerzy[i].keys()].map((e) => rozloz(e)[0]))); return wlk.konce.get(i); };
  let miejscaPrzed = [];
  function policzWlokna(detail) {
    // przełączenie „od” i „między” bierze te same miejsca, więc wraca do policzonych włókien
    if (detail.miejsca.length && detail.miejsca.length === miejscaPrzed.length && detail.miejsca.every((m, i) => m.id === miejscaPrzed[i].id && m.kolor === miejscaPrzed[i].kolor && m.jest === miejscaPrzed[i].jest)) detail.miejsca = miejscaPrzed; else miejscaPrzed = detail.miejsca;
    const M = detail.miejsca; wlk = null; bezWlk = false; pary = { bez: [], ile: -1 }; if (!(tryb === 'polaczenia' && !D && !bezDanych && wszystkieMiejsca().length)) koniecCzekania();
    if (!D && tryb === 'polaczenia' && !bezDanych && wszystkieMiejsca().length) { if (!czekaT) zaczekaj(); return; }
    if (!M.length || !D) { czekam = false; return; }
    zaczekaj();
    wiazkiMiejsc({ D, O: OBJ, vol, url: POL_URL, M, pokaz: detail.pokaz || 'od' }).then((R) => {
      if (mozg.__stan !== detail) return;
      koniecCzekania(); czekam = false; wlk = { M, pokaz: detail.pokaz, ...R }; brakPolaczen(false);
      pary = { pokaz: detail.pokaz, bez: M.filter((m, i) => !R.ile[i]).map((m) => m.id), ile: R.ile.reduce((a, b) => a + b, 0) };
      chipy(); spis(); rysujWszystko();
    }).catch(() => { if (mozg.__stan !== detail) return; koniecCzekania(); czekam = false; bezWlk = true; chipy(); spis(); brakPolaczen(true); });
  }
  const zaczekaj = () => { clearTimeout(czekaT); czekaT = setTimeout(() => { dlugo = true; chipy(); mowWczytuje(true); }, 600); }, koniecCzekania = () => { clearTimeout(czekaT); czekaT = 0; dlugo = false; mowWczytuje(false); };
  let czekaT = 0, dlugo = false, czekam = false, bezDanych = false;   // czekam: przycisk z innego trybu czeka na parcele (audyt 2027-01-01: na wolnym telefonie milczał 2,4 s)
  const parcelaObszaru = (d, n, str = 0) => { const p = parceleObszaru(d, n, str); return p.length ? p[0] : -1; };
  // Miejsce z listy to cały obszar, więc niesie wszystkie swoje parcele, a miejsce kliknięte na mózgu jedną (anatom, 2026-12-31: z zakrętu przedśrodkowego
  // stał na mózgu sam dolny skrawek, więc wyglądało, jakby reszta zakrętu nie łączyła się ze skorupą ani ze wzgórzem; wcześniej tego wieczoru Atlas
  // dobierał jedną parcelę, która łączy się z największą liczbą pozostałych miejsc)
  const parceleW = (w) => { const n = w.typ === 'obszar' ? w.n : w.typ === 'parcela' ? w.zListy : 0; if (n && D) { const p = parceleObszaru(D, n, w.typ === 'obszar' ? w.str ?? stronaPola() : w.str || 0); if (p.length) return p; } return w.typ === 'parcela' && w.k >= 0 ? [w.k] : []; };
  // strona, po której leżą miejsca w polu: do prawego zakrętu przedśrodkowego z otwarcia lista dokładała lewą skorupę, a między nimi nie ma włókien
  // (audyt 2026-12-31: pierwsza próba pokazywała fałszywy brak połączeń)
  // miejsce bez włókien nie ma strony, więc strona poprzedniego czeka na następne: po istocie czarnej wybór przechodził z prawej na lewą (audyt, 2027-01-02)
  let bok = 0;
  const stronaPola = () => { const p = zestaw.map((q) => q.w).concat(wybor || []).filter((w) => w.typ === 'parcela' || (w.typ === 'obszar' && w.str !== undefined)).map((w) => (w.typ === 'obszar' || w.zListy ? w.str || 0 : stronaPar(w.k))); if (!p.length) return tryb === 'polaczenia' && wybor && wybor.typ === 'obszar' ? bok : (bok = 0); return (bok = !p.every(Boolean) ? 0 : p.every((s) => s === 2) ? 2 : 1); };
  async function dolaczObszar(n) {
    const d = await zPolaczeniami(); if (!d) return;
    const str = OBIE_POLOWY.includes(REG[n - 1][0]) ? 2 : stronaPola(), k = parcelaObszaru(d, n, str); if (k < 0) { if (!pokazDrogi(n, true, true)) dolacz({ typ: 'obszar', n }); return; }
    dolacz({ typ: 'parcela', k, zListy: n, str });
  }
  // Pole wybranych miejsc po lewej stronie mózgu (jego słowa, 2026-12-31: *make a box on the left with selected regions visible*; wcześniej chipy nad
  // mózgiem): zestaw i to, co wybrane teraz, wiersz przy wierszu, a pod nimi dwa przyciski włókien. Klik w nazwę chowa i pokazuje miejsce, × je zdejmuje
  const pinBox = ATLAS ? document.querySelector('.at-przypiete') : null;
  const wPolu = (k) => pinBox && pinBox.querySelector(k), lista = wPolu('.at-wyb-lista'), uwaga = wPolu('.at-pin-brak'), czysc = wPolu('.at-pin-czysc'), polacz = pinBox ? [...pinBox.querySelectorAll('[data-pol]')] : [];
  let pary = { bez: [], ile: -1 };
  const parcelaW = (w) => parceleW(w)[0] ?? -1;
  // miejsca, od których mogą iść włókna: sieci, płaty, obszary i parcele, a droga ma własne (na jego zrzucie z 2027-01-01, 11:21, stały dwa płaty i obszar, a
  // liczył się sam obszar); póki połączenia się nie wczytały, obszar liczy się jako takie miejsce
  const zWloknami = (w) => w.typ !== 'droga' && (w.typ !== 'obszar' || (!['komora', 'biala'].includes(rodzajMiejsca(w.n)) && (!D ? !BEZ_WLOKIEN.includes(REG[w.n - 1][0]) : parcelaW(w) >= 0)));
  const maDrogi = (q) => q.w.typ === 'obszar' && !zWloknami(q.w) && drogiMiejsca(q.w.n).length > 0;
  const luzne = () => (wybor && !wZestawie(wybor) ? pozycje(wybor).filter((p) => !zestaw.some((q) => q.id === idPoz(p))).map((w) => ({ id: idPoz(w), w, kolor: w.typ === 'siec' || w.typ === 'plat' ? barwaPoz(w) : ZLOTE, widac: true, luzne: true })) : []);
  const rysuje = () => (jakie === 'miedzy' && wszystkieMiejsca().filter((q) => q.widac && zWloknami(q.w)).length < 2 ? 'od' : jakie);
  const wSobie = (a, b) => { const p = regionW(a), q = regionW(b); return !!p && !!q && (p.str === q.str || p.str === 2 || q.str === 2) && (wprost(p.n, q.n) || wprost(q.n, p.n)); };
  const wszystkieMiejsca = () => [...zestaw, ...luzne()];
  // dane połączeń idą zawczasu, kiedy ktoś ma już wybrane miejsce i sięga do przycisków albo zakładki, bo pierwsze naciśnięcie czekało na nie
  if (pinBox) for (const z of ['pointerenter', 'pointerdown', 'focusin']) pinBox.addEventListener(z, () => { if (!D && !bezDanych && wszystkieMiejsca().length) zPolaczeniami(); }, { passive: true });
  function chipy() {
    if (!pinBox) return;
    const M = wszystkieMiejsca(), ob = M.filter((q) => zWloknami(q.w)), zW = ob.filter((q) => q.widac), co = rysuje();
    const akt = document.activeElement, fk = akt && lista.contains(akt) ? [akt.dataset.id, akt.className, [...lista.children].indexOf(akt.closest('li'))] : null, bylo = lista.children.length;
    lista.innerHTML = M.map((q) => {
      const imie = nazwaPoz(q.w), takich = M.filter((x) => nazwaPoz(x.w) === imie), nz = esc(imie + (takich.length > 1 ? ', część ' + (takich.indexOf(q) + 1) : ''));
      const druga = drugaStrona(q.w), lit = / [LPO]$/.exec(imie), ktora = lit ? LITERA.indexOf(lit[0]) : 0, bezLit = druga && lit ? esc(imie.slice(0, -2)) : nz;
      return '<li class="at-pin' + (q.luzne && zestaw.length ? ' at-pin-luzny' : '') + '"><button type="button" class="at-pin-pokaz" data-id="' + q.id + '" aria-pressed="' + q.widac + '" data-podpis="' + (q.widac ? 'schowaj' : 'pokaż') + '"><i style="--c:' + (q.luzne ? q.kolor : barwaTeraz(q)) + '"></i><span>' + bezLit + (bezLit !== nz ? '<span class="sr-only">, ' + ['lewa półkula', 'prawa półkula', 'obie półkule'][ktora] + '</span>' : '') + '</span></button>'
        + (bezLit !== nz ? '<button type="button" class="at-pin-str" data-id="' + q.id + '" aria-label="' + bezLit + LITERA[ktora] + ', pokaż ' + NA_STRONE[druga.str] + '" data-podpis="pokaż ' + NA_STRONE[druga.str] + '">' + LITERA[ktora].trim() + '</button>' : '')
        + (q.luzne && zestaw.length ? '<button type="button" class="at-pin-zostaw at-plus" data-id="' + q.id + '" aria-label="Zostaw w wybranych: ' + nz + '" data-podpis="zostaw w wybranych"></button>' : '')
        + '<button type="button" class="at-pin-x" data-id="' + q.id + '" aria-label="Usuń: ' + nz + '" data-podpis="usuń">×</button></li>';
    }).join('');
    czysc.hidden = M.length < 2;
    polacz.forEach((b) => { const da = zW.length >= (b.dataset.pol === 'od' ? 1 : 2) || (b.dataset.pol === 'od' && tryb !== 'drogi' && M.some((q) => q.widac && maDrogi(q))) || drogiZ(b.dataset.pol); b.setAttribute('aria-disabled', String(!da)); b.setAttribute('aria-pressed', String(drogiZ(b.dataset.pol) || da && zW.length > 0 && tryb === 'polaczenia' && co === b.dataset.pol)); });
    // jedno zdanie: co dalej, kiedy pole jest puste albo ma jedno miejsce, i dlaczego przy wybranych miejscach nie widać włókien
    const obszary = M.filter((q) => q.w.typ === 'obszar'), jednego = obszary.length === 1, drogiStoja = M.some((q) => q.w.typ === 'droga'), rodzaje = obszary.map((q) => rodzajMiejsca(q.w.n));
    const bezW = M.filter((q) => q.widac && q.w.typ === 'obszar' && !zWloknami(q.w));
    let t = !M.length ? 'Zaznacz miejsce na mózgu albo wybierz je z listy.'
      : !ob.length ? (drogiStoja || M.some(maDrogi) ? (M.length === 1 ? 'Drugie miejsce dodasz znakiem + przy nazwie na liście.' : !drogiStoja && M.length === 2 ? 'Atlas nie ma drogi między tymi miejscami.' : '')
        : rodzaje.every((r) => r === 'komora') ? (jednego ? 'To przestrzeń wypełniona płynem, więc nie wychodzą z niej włókna.' : 'To przestrzenie wypełnione płynem, więc nie wychodzą z nich włókna.')
        : rodzaje.every((r) => r === 'biala') ? (obszary.every((q) => /^istota biała/.test(REG[q.w.n - 1][0])) ? 'To istota biała, czyli głównie włókna. Pęczki z nazwami są w trybie Drogi.' : 'To istota biała, czyli głównie włókna. Atlas pokazuje tylko kształt tego miejsca.')
        : jednego ? 'Współczesne atlasy włókien nie są jeszcze w stanie wiarygodnie pokazać połączeń tego miejsca.' : 'Współczesne atlasy włókien nie są jeszcze w stanie wiarygodnie pokazać połączeń tych miejsc.')
      : !zW.length ? (ob.length > 1 ? 'Wybrane miejsca są schowane.' : 'Wybrane miejsce jest schowane.')
      : tryb === 'polaczenia' && !jakie ? 'Połączenia są schowane.'
      : (zW.length > 1 && !bezW.length) || (drogiStoja && M.length > 1) ? '' : bezW.length ? bezW.map((q) => nazwaPoz(q.w)).join(', ') + (bezW.every((q) => rodzajMiejsca(q.w.n) === 'komora') ? ' – to przestrzeń wypełniona płynem, więc nie wychodzą z niej włókna.' : ' – współczesne atlasy włókien nie są jeszcze w stanie wiarygodnie pokazać połączeń, które stąd wychodzą.') : ob.length > 1 ? 'Pokaż drugie miejsce, żeby zobaczyć połączenia między wybranymi miejscami.' : 'Drugie miejsce dodasz znakiem + przy nazwie na liście.';
    if (zW.length && (czekam || (tryb === 'polaczenia' && co && (dlugo || (!D && !bezDanych))))) t = 'Włókna się wczytują.';
    const toSamo = ['sn', 'van'].every((x) => M.some((q) => q.id === x));
    if (toSamo) t = 'Sieć istotności i sieć brzuszna uwagi zajmują na tej mapie to samo miejsce.';
    if (tryb === 'polaczenia' && co && zW.length && pary.ile >= 0 && pary.pokaz === co) {
      const kim = pary.bez.map((id) => zW.find((q) => q.id === id)).filter(Boolean), sa = (q) => parcelaW(q.w) >= 400 && !MA_WLOKNA.includes(nrPod(parcelaW(q.w))), imiona = (xs) => xs.map((q) => nazwaPoz(q.w)).join(', ');
      const glebokie = zW.every((q) => parcelaW(q.w) >= 400);
      // droga z móżdżku krzyżuje się, więc dwa miejsca po tej samej stronie nie mają jej między sobą, choć obok stoi na liście (2027-01-02)
      const krzyz = zW.length === 2 && (() => { const [a, b] = zW.map((q) => regionW(q.w)); return !!a && !!b && a.str === b.str && a.str !== 2 && ['drtt', 'scp'].some((k) => [a, b].every((o) => (PRZEBIEG[REG[o.n - 1][0]] || []).includes(k))); })();
      if (co === 'miedzy' && !pary.ile && krzyz) t = 'Drogi z móżdżku przechodzą na drugą stronę mózgu. Zobaczysz je, kiedy przy jednym z tych miejsc zmienisz literę strony.';
      else if (co === 'miedzy' && !pary.ile) t = toSamo && zW.length === 2 ? t : glebokie && !(zW.length === 2 && wSobie(zW[0].w, zW[1].w)) ? 'Między tymi miejscami Atlas nie pokazuje włókien.' : kim.every(sa) ? 'Współczesne atlasy włókien nie są jeszcze w stanie wiarygodnie pokazać połączeń tych miejsc.' : zW.length === 2 && wSobie(zW[0].w, zW[1].w) ? 'Jedno z tych miejsc leży w drugim, a włókien między nimi Atlas nie ma.' : 'Między tymi miejscami Atlas nie pokazuje włókien.';
      else if (kim.length && co === 'miedzy') t = imiona(kim) + ' – Atlas nie rysuje włókien do pozostałych miejsc.';
      else if (kim.length) {
        // jądro migdałowate, gałka blada i jądro półleżące nie mają włókien wcale; w części struktury, w której nie kończy się żadne, całość może je mieć
        // miejsce, o którym wiersz pod mózgiem mówi swoje zdanie, nie dostaje w polu drugiego powodu ani obietnicy włókien całej struktury, bo ta ich też nie ma
        const zdanie = (q) => { const o = regionW(q.w), n = o ? REG[o.n - 1][0] : nazwaParceli(parcelaW(q.w)); return !!SLOWA[n] && !PUSTE.includes(n); };
        const niepewne = kim.filter((q) => parcelaW(q.w) >= 400), puste = kim.filter((q) => !niepewne.includes(q)), cala = [...new Set(kim.filter((q) => !zdanie(q)).map((q) => { const o = regionW(q.w), n = nazwaParceli(parcelaW(q.w)); return o && parcelaW(q.w) >= 400 && REG[o.n - 1][0] !== n ? n : ''; }).filter(Boolean))];
        t = (niepewne.length ? imiona(niepewne) + ' – współczesne atlasy włókien nie są jeszcze w stanie wiarygodnie pokazać połączeń, które stąd wychodzą. ' : '') + (puste.length ? imiona(puste) + ' – Atlas nie ma włókien, które się tu kończą.' : '') + (cala.length ? ' Włókna zobaczysz, kiedy wybierzesz całą strukturę (' + cala.join(', ') + ').' : '');
      }
    }
    // lista dłuższa niż pole pokazuje ostatnio dodane i mówi zanikiem, że jest jej więcej; klawiatura zostaje na swoim wierszu
    if (M.length > bylo) lista.scrollTop = lista.scrollHeight;
    wiecejWierszy();
    if (fk && !lista.contains(document.activeElement)) { const te = [...lista.querySelectorAll('[data-id="' + fk[0] + '"]')], w = te.find((e) => e.className === fk[1]) || te[0] || (lista.children[Math.min(fk[2], lista.children.length - 1)] || document).querySelector('button'); if (w) w.focus({ preventScroll: true }); }
    const nowa = esc(t);
    if (uwaga.dataset.t !== nowa) { uwaga.dataset.t = nowa; uwaga.innerHTML = nowa; } uwaga.hidden = !nowa;
    // listy pokazują, co już jest w zestawie
    document.querySelectorAll('.at-wybor .at-plus').forEach((b) => b.setAttribute('aria-pressed', String(wPoluId(b.dataset.id))));
    if (wyniki) wyniki.querySelectorAll('.at-plus').forEach((b) => b.classList.toggle('at-jest', b.dataset.obszar ? wPoluObszar(Number(b.dataset.obszar)).length > 0 : wPoluId(b.dataset.id)));
  }
  const wiecejWierszy = () => { if (lista) { lista.classList.toggle('at-dalej', lista.scrollTop + lista.clientHeight < lista.scrollHeight - 6); lista.classList.toggle('at-wyzej', lista.scrollTop > 6); } };
  if (lista) lista.addEventListener('scroll', wiecejWierszy, { passive: true });
  // przyciski włókien działają w każdym trybie: z innego przenoszą wybrane miejsca do Połączeń, a drugi klik oddaje tryb, z którego się przyszło
  // czy przycisk pokazał w Drogach drogi miejsc bez włókien: stoi wtedy wciśnięty, a drugie naciśnięcie chowa je i wraca do Obszarów; wcześniej oba przyciski
  // gasły i nie było drogi z powrotem (student, 2027-01-01)
  const drogiZ = (co) => tryb === 'drogi' && zestaw.some((q) => q.samo && q.co === co && q.w.typ === 'droga');
  async function polaczenieMiejsc(co) {
    if (drogiZ('od') || drogiZ('miedzy')) {
      const wraca = drogiZ(co), sam = zestaw.find((q) => q.samo && q.w.typ !== 'droga');
      zestaw = zestaw.filter((q) => !q.samo); jakie = 'od'; skadTryb = ''; ustawTryb('obszary'); wybierz(sam ? sam.w : null, false, 'dodaj'); if (wraca) return;
    }
    // w samych Połączeniach miejsce bez włókien też prowadzi do swoich dróg, a nie do pustego mózgu
    const stoi = wszystkieMiejsca().filter((q) => q.widac), zWl = stoi.filter((q) => zWloknami(q.w)).length, sameDrogi = co === 'od' && !zWl && stoi.some(maDrogi);
    if (tryb === 'polaczenia' && !sameDrogi) {
      // otwarte z adresu nie mają trybu, z którego przyszły, więc wracają do Obszarów
      if (rysuje() === co) { const t = skadTryb || 'obszary'; skadTryb = ''; jakie = 'od'; przejdz(t); return; }
      jakie = co; wybierz(wybor, false, 'dodaj'); return;
    }
    if (!D) { czekam = true; chipy(); zaczekaj(); }
    const d = await zPolaczeniami(); if (!d) { czekam = false; koniecCzekania(); chipy(); return; }
    // miejsce bez włókien w Połączeniach pokazuje swoje drogi, a kiedy i ich nie ma, zostaje na miejscu, a pole mówi dlaczego
    const M = wszystkieMiejsca().filter((q) => q.widac);
    if (co === 'od' && !M.some((q) => zWloknami(q.w))) { czekam = false; koniecCzekania(); const ma = M.filter(maDrogi); if (ma.length) ma.reverse().forEach((q) => pokazDrogi(q.w.n, M.length > 1)); else chipy(); return; }
    // dopiero po wczytaniu wiadomo, że włókna ma jedno miejsce: wcześniej „między” zapalało wtedy „od” (audyt, 2027-01-01)
    if (co === 'miedzy' && M.filter((q) => zWloknami(q.w)).length < 2) { czekam = false; koniecCzekania(); chipy(); return; }
    const byl = dzial(); jakie = co;
    przejdz('polaczenia'); if (byl !== 'polaczenia') skadTryb = byl;   // drugie naciśnięcie, zanim doszły parcele, gubiło drogę z powrotem
  }
  let przejdz = () => {};
  if (pinBox) pinBox.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
    if (b.dataset.pol) {
      polaczenieMiejsc(b.dataset.pol);
      // na telefonie mózg bywa wtedy nad ekranem i przycisk wyglądał, jakby nic nie robił (student, 2026-12-31)
      const sc = mozg.querySelector('.at-3d'), rs = sc && sc.getBoundingClientRect();
      if (rs && rs.bottom < innerHeight * 0.4) scrollTo({ top: scrollY + rs.top - 56, behavior: cicho() ? 'auto' : 'smooth' });
      return;
    }
    const id = b.dataset.id, q = zestaw.find((x) => x.id === id), l = luzne().find((x) => x.id === id);
    if (b.classList.contains('at-pin-czysc')) { zestaw = []; jakie = 'od'; skadTryb = ''; wybierz(null, false, 'dodaj'); }
    else if (b.classList.contains('at-pin-str')) { const nowe = zmienStrone(id), f = nowe && lista.querySelector('.at-pin-str[data-id="' + nowe + '"]'); if (f) f.focus({ preventScroll: true }); return; }   // drugie naciśnięcie w tym samym miejscu wraca
    else if (b.classList.contains('at-pin-zostaw')) { wstaw(l.w); wybierz(wybor, false, 'dodaj'); }
    else if (b.classList.contains('at-pin-x')) { if (q) zdejmij([id]); else { const kody = wybor.typ === 'siec' ? wybor.kody.filter((x) => x.toLowerCase() !== id) : []; wybierz(kody.length ? { typ: 'siec', kody } : null, false, 'dodaj'); }
      if (!zestaw.length && !wybor && (jakie !== 'od' || skadTryb)) { jakie = 'od'; skadTryb = ''; wybierz(null, false, 'dodaj'); } }
    else { if (l) wstaw(wybor.typ === 'siec' && wybor.kody.length > 1 ? wybor : l.w); const w = zestaw.find((x) => x.id === id); w.widac = !w.widac; wybierz(!w.widac && wybor && pozycje(wybor).some((p) => idPoz(p) === id) ? null : wybor, false, 'dodaj'); }   // bieżący zostawał na mózgu mimo schowania, a nazwy rysunku wisiały w pustce (2027-01-01)
    if (e.detail === 0 && !lista.contains(document.activeElement)) { const f = (id && lista.querySelector('[data-id="' + id + '"]')) || lista.querySelector('button') || document.querySelector('.at-tryb .sceny-btn'); if (f) f.focus(); }
  });
  if (ATLAS) {
    mozg.addEventListener('atlas-dolacz', (e) => dolacz(e.detail));
  }
  function adres() {
    const wPol = !!wybor && wybor.typ === 'obszar' && tryb === 'polaczenia', p = wPol ? '' : stronaWyboru(wybor, dzial());
    const h = wPol ? '#polaczenia-' + REG[wybor.n - 1][4] : wybor && wybor.typ === 'plat' ? '#plat-' + platAdres(wybor.p) : !wybor ? (dzial() === 'komory' ? '#komory' : tryb === 'obszary' && STRONY.platy ? '#obszary' : tryb === 'polaczenia' ? '#polaczenia' : tryb === 'drogi' ? '#drogi' : '')
      : wybor.typ === 'droga' ? '#droga-' + wybor.d
      : wybor.typ === 'parcela' ? (wybor.zListy ? '#polaczenia-' + ['', 'prawa-', 'obie-'][wybor.str || 0] + REG[wybor.zListy - 1][4] : '#polaczenie-' + (wybor.k + 1))
      : p ? '' : wybor.typ === 'siec' ? '#siec-' + wybor.kody.map((n) => n.toLowerCase()).join('+') : '#obszar-' + REG[wybor.n - 1][4];
    const sc = p || STRONY.sieci || location.pathname, n = widokWAdresie(new URLSearchParams(location.search), sc, h).toString();
    history.replaceState(null, '', sc + (n ? '?' + n : '') + h);
    if (poza) { poza = false; zapiszCiecia(); }
  }
  function ustawTryb(t, komory = false) {
    tryb = t; wKomorach = komory;
    nazwijTryb();
    mozg.classList.toggle('at-obszary', t !== 'sieci');
    // w Połączeniach w miejscu listy stoi szukanie obszaru: wybrany obszar zaznacza parcelę w swoim środku
    listy.forEach((l) => l.classList.toggle('at-lista-off', !l.dataset.tryb.split(' ').includes(t)));
    if (szukaj) nazwijPole();
    if (t === 'polaczenia') zPolaczeniami(); else brakPolaczen(false);
  }
  function nazwijTryb() {
    // połączenia włączają przyciski pod listą wybranych, więc menu nazywa wtedy Obszary
    const wMenu = tryb === 'polaczenia' ? 'obszary' : dzial();
    przyciski.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tryb === wMenu)));
    // menu trybów nazywa tryb na swoim przycisku (2026-12-13)
    const nzT = document.querySelector('.at-tryb .sceny-nazwa'), pT = przyciski.find((b) => b.dataset.tryb === wMenu);
    if (nzT && pT) nzT.textContent = pT.textContent;
  }
  // na telefonie nazwa wyboru stoi na przycisku, a pole w arkuszu służy tylko pisaniu
  const telefon = () => !!szukaj && !!szukaj.closest('.at-tel');
  function nazwijPole() {
    const b = document.querySelector('.at-pole'), t = nazwaWSzukaniu(), kom = dzial() === 'komory';
    szukaj.placeholder = kom ? 'szukaj komory' : 'szukaj obszaru'; if (wyniki) wyniki.setAttribute('aria-label', kom ? 'Komory' : 'Obszary');
    { const e = document.querySelector('label[for="at-szukaj"]'), p = b && b.querySelector('.sr-only'); if (e) e.textContent = kom ? 'Szukaj komory' : 'Szukaj obszaru'; if (p) p.textContent = kom ? 'Komora ' : 'Obszar '; }
    if (b) { b.querySelector('.sceny-nazwa').textContent = t || (kom ? 'wybierz komorę' : 'wybierz obszar'); b.classList.toggle('at-wybrane', !!t); }
    if (telefon()) { if (wyniki.hidden) szukaj.value = ''; } else if (document.activeElement !== szukaj || wyniki.hidden) szukaj.value = t;
  }
  const nazwaWSzukaniu = () => (wybor && wybor.typ === 'obszar' ? REG[wybor.n - 1][0] : wybor && wybor.typ === 'parcela' ? (wybor.zListy ? REG[wybor.zListy - 1][0] : nazwaParceli(wybor.k)) : '');
  // obrys drogi na przekrojach czeka na jej plik
  function drogiDoczytaj() {
    for (const w of [wybor, ...zestaw.map((q) => q.w)]) if (w && w.typ === 'droga' && !droga(w.d)) wczytajDroge(w.d, OBJ).then(() => { widoki.forEach((v) => { v.obrysyMm = ''; }); rysujWszystko(); }).catch(() => {});
  }
  // Miejsce trzyma swoją półkulę. Wcześniej obszar przyniesiony z innego trybu albo z linku brał ją za każdym razem od reszty pola, więc lewe miejsce obok prawego
  // przeskakiwało na prawą stronę po powrocie z innego trybu, a wysłany link pokazywał co innego niż ekran nadawcy (2027-01-01)
  function ustalStrony() {
    if (tryb !== 'polaczenia' || !D || !zestaw.some((q) => q.w.typ === 'obszar')) return;
    const s = stronaPola();
    for (const q of zestaw) if (q.w.typ === 'obszar') { const str = q.w.str ?? (OBIE_POLOWY.includes(REG[q.w.n - 1][0]) ? 2 : s), k = parcelaObszaru(D, q.w.n, str); if (k >= 0) { q.w = { typ: 'parcela', k, zListy: q.w.n, str }; q.id = idPoz(q.w); } }
    zestaw = zestaw.filter((q, i, a) => a.findIndex((x) => x.id === q.id) === i);
  }
  // litera L albo P przy nazwie przenosi miejsce do drugiej półkuli (jego słowa, 2027-01-01: *ok for all 3*, o literze L, która zmienia się w P; z listy trafiało się tylko
  // w lewą, a na telefonie prawa była nieosiągalna). Barwa i wiersz zostają; bieżący wybór zachowuje się jak wybrany z listy, więc cięcia i kamera idą za nim
  // kolejna strona po naciśnięciu litery: lewa, prawa, obie i znowu lewa. Strony, która stoi już w swoim wierszu, litera nie powtarza, a obie zabierają ten wiersz
  const drugaStrona = (w) => {
    const o = D && tryb === 'polaczenia' ? regionW(w) : null; if (!o) return null;
    for (const str of [(o.str + 1) % 3, (o.str + 2) % 3]) {
      if (str === 2 && !(parceleObszaru(D, o.n, 0).length && parceleObszaru(D, o.n, 1).length)) continue;
      const k = parcelaObszaru(D, o.n, str), d = { typ: 'parcela', k, zListy: o.n, str }; if (k >= 0 && (str === 2 || !wszystkieMiejsca().some((x) => x.id === idPoz(d)))) return d;
    }
    return null;
  };
  function zmienStrone(id) {
    const q = wszystkieMiejsca().find((x) => x.id === id), w = q && drugaStrona(q.w); if (!w) return '';
    // kawałek zaznaczony w tym miejscu idzie z nim, a kawałki z pola, które leżą w miejscu po nowej stronie, wchodzą do niego
    const z = zestaw.find((x) => x.id === id), biezacy = !!wybor && (idPoz(wybor) === id || (kawalek(wybor) && parceleW(q.w).includes(wybor.k)) || (w.str === 2 && nrMiejsca(wybor) === w.zListy));
    if (spisKto === id) spisKto = idPoz(w); spisByly = spisByly.map((x) => (x === id ? idPoz(w) : x));
    if (z) { z.w = w; z.id = idPoz(w); const ks = parceleW(w); zestaw = zestaw.filter((x) => !(kawalek(x.w) && ks.includes(x.w.k)) && (x === z || w.str !== 2 || (regionW(x.w) || {}).n !== w.zListy)); }
    wybierz(biezacy ? w : wybor, false, biezacy ? 'lista' : 'dodaj');
    if (biezacy && !stalyWidok()) doMiejsca(w);
    return idPoz(w);
  }
  function wybierz(w, bezAdresu, skad = '') {
    // bez żadnego miejsca nie ma czego łączyć, a w menu nie widać, że połączenia są włączone, więc zostają zwykłe Obszary
    if (ATLAS && tryb === 'polaczenia' && !w && !zestaw.length && skad !== 'tryb') { jakie = 'od'; skadTryb = ''; ustawTryb('obszary'); }
    if (w && (skad === 'lista' || skad === 'klik' || skad === '') && !tenSam(w, wybor) && !wZestawie(w)) zdejmijDolozone();
    ustalStrony(); w = cale(w); if (w && obieStrony(w)) w = obieStrony(w).w;
    if (skad !== 'dodaj') samWybor = !!w && skad !== 'tryb'; else if (!w) samWybor = false; else if (wZestawie(w)) samWybor = true;
    wybor = w;
    if (ATLAS && tryb === 'obszary' && w && w.typ === 'obszar' && toKomora(w.n) !== wKomorach) { wKomorach = !wKomorach; nazwijTryb(); }
    LIT.clear();
    // przy zestawie bez wyboru reszta mózgu jest szara, żeby zestaw było widać
    (w && w.typ === 'siec' ? w.kody : zestaw.length && !w ? [] : WSZYSTKIE).forEach((n) => LIT.add(n));
    widoki.forEach(wspolnota);
    tagi(); panel(); if (!bezAdresu) { adres(); zapiszCiecia(); }
    if (szukaj) nazwijPole();
    // kilka sieci naraz (z karty wiki) lista nazywa kodami (przegląd Atlasu 2026-11-11: lista mówiła *wybierz sieć* nad pięcioma
    // zaznaczonymi sieciami)
    if (wybierajSiec) {
      const wiele = wybierajSiec.querySelector('option[value="wiele"]'), kilka = w && w.typ === 'siec' && w.kody.length > 1;
      if (wiele) wiele.textContent = kilka ? w.kody.join(' · ') : '';
      wybierajSiec.value = !w || w.typ !== 'siec' ? '' : kilka ? 'wiele' : w.kody[0];
      wybierajSiec.dispatchEvent(new Event('at-zmiana'));
    }
    if (wybierajDroge) { wybierajDroge.value = w && w.typ === 'droga' ? w.d : ''; wybierajDroge.dispatchEvent(new Event('at-zmiana')); }
    drogiDoczytaj();
    if (wybierajPlat) { wybierajPlat.value = w && w.typ === 'plat' ? w.p : ''; wybierajPlat.dispatchEvent(new Event('at-zmiana')); }
    rysujWszystko();
    // zaznaczenie zmienia adres i tytuł strony Atlasu; karta zaznaczenia stoi w wiki, a wiersz nad tytułem i karty pod widokami do niej
    // prowadzą (jego słowa, 2026-12-01: *Every card should be in wiki, the atlas should not have cards*)
    // stan zostaje też na siatce, żeby mózg w 3D, który wczytuje się dłużej, zaczął od bieżącego zaznaczenia
    if (ATLAS) {
      const nazwa = !w ? '' : w.typ === 'droga' ? nazwaDrogi(w.d) : w.typ === 'obszar' ? REG[w.n - 1][0] : w.typ === 'plat' ? w.p : w.typ === 'parcela' ? (w.zListy ? REG[w.zListy - 1][0] : nazwaParceli(w.k)) : w.kody.join(' · ');
      const detail = { karty: kartyWyboru(w, tryb), tryb, lit: [...LIT], wybor: w, nazwa, klik: skad === 'klik', stoi: skad === 'dodaj' || ((skad === 'lista' || skad === 'tryb') && stalyWidok()), ks: w && w.typ === 'parcela' ? parceleW(w) : [], miejsce: w && w.typ === 'parcela' && D ? postacW(w) : null, zazId: w ? idPoz(w) : '', wPolu: zestaw.length > 1 && !!w && wZestawie(w), zestaw: zestaw.map((q) => ({ id: q.id, w: tryb === 'polaczenia' || q.w.typ === 'parcela' ? postacW(q.w) : q.w.typ === 'obszar' ? { typ: 'obszar', n: q.w.n } : q.w, kolor: barwaTeraz(q), widac: q.widac })), pokaz: rysuje(), przyklad: !!w && !samWybor, wlasny: !bezAdresu && skad !== 'tryb', miejsca: tryb === 'polaczenia' && D ? wszystkieMiejsca().filter((q) => q.widac && zWloknami(q.w)).map((q) => ({ ...miejsceW(q.w), nieMa: NIE_MA, id: q.id, kolor: q.luzne ? q.kolor : barwaTeraz(q) })) : [] };
      mozg.__stan = detail;
      policzWlokna(detail); chipy(); spis();
      odslon(w, skad);
      mozg.dispatchEvent(new CustomEvent('atlas-wybor', { detail }));
    }
  }
  // w jakiej postaci miejsce stoi na mózgu w Połączeniach: obszar z listy w swoich granicach i po swojej stronie, tak jak w Obszarach, a parcela kliknięta na
  // mózgu cała (do 2027-01-01 obszar stał jako jego parcele, więc trzon jądra ogoniastego wyglądał jak całe jądro)
  const postacW = (w) => { const o = regionW(w), ks = o || w.typ === 'parcela' ? parceleW(w) : []; return !ks.length ? (w.typ === 'obszar' ? { typ: 'obszar', n: w.n, ...(rodzajMiejsca(w.n) === 'kora' ? {} : { gleb: true }) } : w) : o ? { typ: 'obszar', n: o.n, str: o.str, gleb: ks.every((k) => k >= 400) } : { typ: 'parcela', k: ks[0], ks }; };
  const tenSam = (a, b) => a && b && a.typ === b.typ && (a.typ === 'droga' ? a.d === b.d : a.typ === 'obszar' ? a.n === b.n : a.typ === 'plat' ? a.p === b.p : a.typ === 'parcela' ? a.k === b.k && (a.zListy || 0) === (b.zListy || 0) && (a.str || 0) === (b.str || 0) : a.kody.join() === b.kody.join());
  // klik przy połączeniach bierze cały obszar po klikniętej stronie, bo menu mówi Obszary (czytelnik kodu, 2027-01-01: brał kawałek kory pod nazwą całego
  // zakrętu); obszar, który stoi już w polu, zachowuje swoją stronę. Kawałek otwiera się dalej ze starego adresu #polaczenie-…
  function zKliku(n, str = stronaPola()) {
    const jest = wszystkieMiejsca().find((q) => nrMiejsca(q.w) === n && (q.w.str === undefined || q.w.str === 2 || q.w.str === str)); if (jest) return jest.w;
    const k = D ? parcelaObszaru(D, n, str) : -1; return k >= 0 ? { typ: 'parcela', k, zListy: n, str } : { typ: 'obszar', n };
  }
  function kliknij(v, e) {
    if (tryb === 'drogi') return;   // drogę wybiera się z listy albo klikiem w jej włókna
    let w = null;
    const jadro = tryb !== 'obszary' ? jadroPod(v, e) : 0;
    if (jadro) { ustawTryb('obszary'); hot.clear(); hotPlat = ''; if (e.shiftKey) dolacz({ typ: 'obszar', n: jadro }); else wybierz({ typ: 'obszar', n: jadro }); return; }
    if (tryb === 'polaczenia') { const k = parcelaPod(v, e), n = obszarPod(v, e); if (k < 0 && !n) return; w = n ? zKliku(n, k < 0 ? undefined : stronaPar(k)) : { typ: 'parcela', k }; }
    else if (tryb === 'platy') { const p = platObszaru(obszarPod(v, e)); if (!p) return; w = { typ: 'plat', p }; }
    else if (tryb === 'obszary') { const n = obszarPod(v, e); if (!n) return; w = { typ: 'obszar', n }; }
    else {
      const lista = podWskaznikiem(v, e);
      if (!lista.length) return;
      const i = v.zywy ? koraPod(v, e) : -1;
      // sieci Yeo z siecią, którą span bierze do niej w całości (kora limbiczna jest też domyślna), jak we wskazaniu i w 3D (przegląd
      // 2026-11-11: wskazanie mówiło DMN · LIM, a klik zaznaczał samą DMN)
      const fam = i >= 0 && v.yeo[i] ? OBJ.sieci[v.yeo[i] - 1][1].slice() : [];
      for (const { sieci: [a, b] } of WSP) if (fam.includes(a) && !fam.includes(b)) fam.push(b);
      w = { typ: 'siec', kody: fam.length > 1 ? fam.slice() : [lista[0]] };
    }
    if (e.shiftKey) { dolacz(w); return; }
    wybierz(tenSam(w, wybor) ? null : w);
  }

  widoki.forEach(uloz);
  // gałka suwaka cięcia (`ciecia.js`) przesuwa ukryte pole przekroju; przekrój liczy się na nowo raz na klatkę. Nasłuch stoi przed odczytem adresu, bo obszar
  // z adresu przesuwa cięcia przez siebie (przegląd 2026-11-11: otwarty link zostawiał przekroje płaskie na cięciach startowych)
  if (vol) mozg.querySelectorAll('.at-suwak').forEach((s) => s.addEventListener('input', () => ustaw(s.dataset.p, Number(s.value))));
  if (ATLAS) {
    // adres #siec-dmn, #siec-sn+dmn albo #obszar-wyspa otwiera atlas z tym zaznaczeniem (linki z kart)
    // zaznaczenie z adresu: #siec-… albo #obszar-… z linku, inaczej strona karty albo przegląd; undefined, gdy adres nie jest Atlasem
    const zeStrony = (sciezka, hash) => {
      let h = '';
      try { h = decodeURIComponent(hash); } catch (e) {} // zepsuty adres niczego nie zaznacza (audyt Atlasu, 2026-11-10)
      const ms = /^#siec-([a-z+]+)$/.exec(h), mo = /^#obszar-([a-z0-9-]+)$/.exec(h), mp = /^#polaczenie-(\d+)$/.exec(h);
      const md = /^#droga-([a-z0-9]+)$/.exec(h);
      if (sciezka === STRONY.sieci && (h === '#drogi' || md)) return { w: md && jestDroga(md[1]) ? { typ: 'droga', d: md[1] } : null, t: 'drogi' };
      if (sciezka === STRONY.sieci && h === '#komory' && KOMORY) return { w: { typ: 'obszar', n: KOMORY }, t: 'obszary' };
      const ml = /^#polaczenia-(prawa-|obie-)?([a-z0-9-]+)$/.exec(h), nl = ml ? REG.findIndex((r) => r[4] === ml[2]) + 1 : 0;
      if (sciezka === STRONY.sieci && ml) return { w: nl ? { typ: 'obszar', n: nl, str: ml[1] === 'prawa-' ? 1 : ml[1] ? 2 : 0 } : null, t: 'polaczenia' };
      if (sciezka === STRONY.sieci && (h === '#polaczenia' || mp)) {
        const k = mp ? Number(mp[1]) - 1 : -1;
        // sam adres #polaczenia był trybem z menu; zestaw z linku dalej otwiera się z włóknami
        return { w: k >= 0 && k < 416 ? { typ: 'parcela', k } : null, t: k >= 0 || new URLSearchParams(location.search).get('razem') ? 'polaczenia' : 'obszary' };
      }
      if (sciezka === STRONY.sieci && (ms || mo)) {
        if (ms) { const kody = ms[1].split('+').map((x) => x.toUpperCase()).filter((x) => WSZYSTKIE.includes(x)); if (kody.length) return { w: { typ: 'siec', kody }, t: 'sieci' }; }
        if (mo) { const n = REG.findIndex((r) => r[4] === mo[1]) + 1; if (n) return { w: { typ: 'obszar', n }, t: 'obszary' }; }
        return { w: null, t: 'sieci' };
      }
      // #obszary na stronie /atlas/ też otwiera Obszary, a adres() przenosi je na stronę Płaty mózgu (przegląd 2026-12-15: wpisany adres
      // /atlas/#obszary otwierał Sieci)
      if (sciezka === STRONY.sieci) return { w: null, t: h === '#obszary' ? 'obszary' : 'sieci' };
      if (STRONY.platy && sciezka === STRONY.platy) {
        const mp = /^#plat-([a-z]+)$/.exec(h), p = mp ? PLATY.find((x) => platAdres(x) === mp[1]) : '';
        if (p) return { w: { typ: 'plat', p }, t: 'platy' };
        return { w: null, t: h === '#obszary' ? 'obszary' : 'platy' };
      }
      if (sciezka === STRONY.obszary) return { w: null, t: 'obszary' };
      const kod = Object.keys(STRONY.siec).find((n) => STRONY.siec[n] === sciezka);
      if (kod) return { w: { typ: 'siec', kody: [kod] }, t: 'sieci' };
      const n = Object.keys(STRONY.obszar).find((x) => STRONY.obszar[x] === sciezka);
      if (n) return { w: { typ: 'obszar', n: Number(n) }, t: 'obszary' };
      return undefined;
    };
    // cięcia zapisane w adresie są ważniejsze niż cięcie, które zrobiłoby zaznaczone połączenie
    let cieteZAdresu = new URLSearchParams(location.search).has('tnij');
    const zAdresu = () => {
      const z = zeStrony(location.pathname, location.hash) || { w: null, t: START.tryb || 'sieci' };
      ustawTryb(z.t); hotReg = 0;
      if (z.t === 'polaczenia' && z.w && z.w.typ === 'obszar') {
        wybierz(null, true, 'tryb');
        if (!D) zaczekaj();
        zPolaczeniami().then((d) => { const k = d && tryb === 'polaczenia' && !wybor ? parcelaObszaru(d, z.w.n, z.w.str) : -1; if (k < 0) {
            koniecCzekania(); if ((d && tryb !== 'polaczenia') || wybor) return; const w = { typ: 'obszar', n: z.w.n };
            // obok stoją miejsca z włóknami: połączenia zostają, a to miejsce stoi przy nich ze swoim zdaniem (czytelnik kodu, 2027-01-01: odświeżona strona
            // zamieniała włókna na Drogi, a do pola wchodziły trzy drogi, których nikt nie wybrał)
            if (d && zestaw.some((q) => zWloknami(q.w))) { wybierz(w, true, 'dodaj'); return; }
            if (d && pokazDrogi(z.w.n)) return;
            ustawTryb('obszary'); wybierz(w, true); if (!d) brakPolaczen(true); else if (!cieteZAdresu && !zestaw.length) doObszaru(z.w.n); cieteZAdresu = false; return;
          }
          wybierz({ typ: 'parcela', k, zListy: z.w.n, str: z.w.str }, true); if (!cieteZAdresu && !zestaw.length) doMiejsca(wybor); cieteZAdresu = false; });
        return;
      }
      wybierz(z.w, true);
      // link z zestawem niesie cięcia nadawcy w adresie, więc zaznaczenie nie dokłada swojego
      if (z.w && z.w.typ === 'obszar' && !zestaw.length) doObszaru(z.w.n);
      if (z.w && z.w.typ === 'parcela' && !zestaw.length) zPolaczeniami().then((d) => { if (d && !cieteZAdresu && wybor && wybor.typ === 'parcela' && wybor.k === z.w.k) doParceli(z.w.k); cieteZAdresu = false; });
    };
    // link do strony Atlasu w samym Atlasie, z wiersza nad tytułem albo z listy płatów, zaznacza na miejscu bez przeładowania; link do
    // karty w wiki prowadzi do niej. Nasłuch na oknie, po dymku terminu: pierwsze stuknięcie w termin otwiera dymek i wtedy link czeka
    addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank') return;
      const u = new globalThis.URL(a.href, location.href);
      if (u.origin !== location.origin) return;
      const z = zeStrony(u.pathname, u.hash);
      if (!z) return;
      // Atlas w menu strony: bez własnego wyboru otwiera Atlas od początku, a z wyborem zostawia go i wraca do Obszarów; wcześniej przenosił do Sieci (student,
      // 2027-01-01)
      if (a.closest('nav') && u.pathname === STRONY.sieci && !u.hash) {
        if (!samWybor && !zestaw.length) return;
        e.preventDefault(); if (tryb !== 'obszary') przejdz('obszary'); scrollTo({ top: 0, behavior: cicho() ? 'auto' : 'smooth' }); return;
      }
      e.preventDefault();
      // krok w historii, więc Wstecz wraca do tego, co stało przed kliknięciem; wybór zostaje w polu
      history.pushState(history.state, '', location.href);
      if (z.t !== tryb) { if (samWybor && wybor) wstaw(wybor); ustawTryb(z.t); }
      hotReg = 0;
      wybierz(z.w, false);
      if (z.w && z.w.typ === 'obszar') doObszaru(z.w.n);
    });
    // ?razem=dmn.o-hipokamp.l-czolowy.p261: zestaw z linku
    for (const id0 of (new URLSearchParams(location.search).get('razem') || '').split('.').filter(Boolean).slice(0, 24)) {
      const id = id0.replace(/!$/, '');
      const kod = id.toUpperCase(), n = /^[orb]-/.test(id) ? REG.findIndex((x) => x[4] === id.slice(2)) + 1 : 0, p = id.startsWith('l-') ? PLATY.find((x) => platAdres(x) === id.slice(2)) : '', k = /^p\d+$/.test(id) ? Number(id.slice(1)) - 1 : -1;
      const w = id.startsWith('d-') && jestDroga(id.slice(2)) ? { typ: 'droga', d: id.slice(2) } : WSZYSTKIE.includes(kod) ? { typ: 'siec', kody: [kod] } : n ? (id[0] === 'r' ? { typ: 'parcela', k: -1, zListy: n, str: 1 } : { typ: 'obszar', n, str: id[0] === 'b' ? 2 : 0 }) : p ? { typ: 'plat', p } : k >= 0 && k < 416 ? { typ: 'parcela', k } : null;
      if (w) { wstaw(w); if (id0 !== id) { const q = zestaw.find((x) => x.id === id); if (q) q.widac = false; } }
    }
    if (zestaw.some((q) => q.w.typ === 'parcela')) zPolaczeniami();
    zAdresu();
    // goły adres otwiera Obszary z hipokampem, tak jak wybrany z listy, z jednym cięciem od lewej (jego słowa, 2027-01-01: *make the starting page of
    // atlas full brain, rysunek, 20% opacity*, zaraz potem *or not full brain, regions -> hippocamp*; wcześniej Połączenia z włóknami zakrętu przedśrodkowego na przeciętym mózgu)
    if (goly) {
      const n = REG.findIndex((x) => x[0] === 'hipokamp') + 1;
      ustawTryb('obszary'); wybierz({ typ: 'obszar', n }, true, 'tryb'); doObszaru(n);
    }
    // współrzędne z adresu, ?x=-42&y=-60&z=30 w milimetrach MNI, ustawiają przekroje po zaznaczeniu, więc link pokazuje to samo cięcie
    if (vol) {
      const q = new URLSearchParams(location.search), w = {};
      for (const os of ['x', 'y', 'z']) if (q.has(os) && Number.isFinite(zMM(q.get(os)))) w[os] = zMM(q.get(os));
      if (Object.keys(w).length) wpiszCiecia(w);
      const tnij = {};
      for (const c of (q.get('tnij') || '').split('.')) { const m = /^([xyz])(-?\d*)_(-?\d*)$/.exec(c); if (m && (m[2] || m[3])) tnij[m[1]] = [m[2] ? Number(m[2]) : null, m[3] ? Number(m[3]) : null]; }
      if (Object.keys(tnij).length) mozg.dispatchEvent(new CustomEvent('atlas-ciecia', { detail: tnij }));
      if (wGlebi(wybor) && q.get('tnij') === 'x' + cieciaWyboru(wybor).x[0] + '_') { samo = terazPudlo(); samoGleb = true; }
      if (Object.keys(tnij).length === 0 && q.get('tnij') === 'brak') { mozg.dispatchEvent(new CustomEvent('atlas-ciecia', { detail: {} })); caly = true; }
      mozg.addEventListener('atlas-pudlo', zapiszCiecia);
      // cięcie otwarcia (`ciecia.js`) należy do Atlasu, nie do czytelnika: nie wchodzi w adres, a zmiana trybu je zdejmuje, jak cięcie przykładu
      if (goly) { samo = terazPudlo(); setTimeout(() => { otwieram = false; }, 600); }
    }
    // wstecz, dalej i link do Atlasu z samego Atlasu zmieniają tylko adres: zaznaczenie idzie za nim
    // adres, który mówi to, co już stoi, niczego nie rusza: wpisany drugi raz zdejmował cięcia i stawiał swoje (przegląd 2026-12-31)
    const poZmianie = () => { const z = zeStrony(location.pathname, location.hash); if (z && z.t === tryb && (tenSam(z.w, wybor) || (!z.w && !wybor))) return; zAdresu(); };
    addEventListener('hashchange', poZmianie);
    // klik w mózg w 3D zaznacza jak klik w przekroju: drugi klik w to samo zdejmuje zaznaczenie; karta wczytuje się bez przewijania
    mozg.addEventListener('atlas-klik', (e) => { let w = e.detail; hotReg = 0; if (w && w.typ === 'obszar' && tryb === 'polaczenia') w = zKliku(w.n, w.str); if (w && w.typ === 'obszar' && tryb !== 'obszary' && tryb !== 'polaczenia') { ustawTryb('obszary'); hot.clear(); hotPlat = ''; } if (w && e.detail.shift) { delete w.shift; dolacz(w); return; } if (w) delete w.shift; wybierz(tenSam(w, wybor) ? null : w, false, 'klik'); });
    // wstecz po zmianie ścieżki na miejscu wraca do wpisu z innym adresem bez zdarzenia hashchange (przegląd Atlasu 2026-11-11)
    addEventListener('popstate', () => {
      poZmianie();
      const q = new URLSearchParams(location.search), t = {};
      for (const c of (q.get('tnij') || '').split('.')) { const m = /^([xyz])(-?\d*)_(-?\d*)$/.exec(c); if (m && (m[2] || m[3])) t[m[1]] = [m[2] ? Number(m[2]) : null, m[3] ? Number(m[3]) : null]; }
      if (q.has('tnij')) mozg.dispatchEvent(new CustomEvent('atlas-ciecia', { detail: t }));
      if (q.get('kat')) mozg.dispatchEvent(new CustomEvent('atlas-kat', { detail: q.get('kat') }));
    });
    if (szukaj && wyniki) {
      // szukanie obszaru: wpisane słowa muszą wystąpić w nazwie, w innej nazwie albo w nazwie grupy, bez względu na wielkość liter
      // i polskie znaki; najpierw nazwy, które zaczynają się od wpisanego słowa, potem inne nazwy, potem reszta, w kolejności listy
      const LISTA = JSON.parse(szukaj.dataset.lista || '[]');
      const plasko = (t) => t.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      // nazwa grupy listy niesie po | inne nazwy do szukania; część znajduje się też po nazwie swojej grupy w Allenie (*wzgórze* znajduje jądra wzgórza)
      const WPISY = LISTA.flatMap(([gi, xs]) => { const [g, ...gInne] = gi.split('|'); return xs.map(([n, i, inne, czesty, nad, poziom, dzieci]) => ({ n, i, g, inne, czesty, nad, poziom, dzieci, pn: plasko(n), pi: inne.map(plasko), pg: plasko([g, ...gInne, nad || ''].join(' ')), pnad: plasko(nad || ''), gi: [g, ...gInne].map(plasko) })); });
      let aktywny = -1, widac = [];
      // lista pokazuje swój dział, a szukanie zna oba: wynik z drugiego działu niesie jego nazwę i otwiera go
      const wDziale = (x) => (x.g === 'układ komorowy') === (dzial() === 'komory');
      const otworz = (tak) => { wyniki.hidden = !tak; szukaj.setAttribute('aria-expanded', String(tak)); if (!tak) { szukaj.removeAttribute('aria-activedescendant'); aktywny = -1; } arkusz(tak); };
      // arkusz na telefonie: przycisk z nazwą go otwiera, × zamyka, a klawiatura wychodzi dopiero po dotknięciu szukania
      const blokA = szukaj.closest('.at-widoki'), poleA = document.querySelector('.at-pole .sceny-btn'), ark = document.querySelector('.at-ark');
      let strona = 0, dodane = false;
      const arkusz = (tak) => {
        if (poleA.getAttribute('aria-expanded') === String(tak && telefon())) return;
        poleA.setAttribute('aria-expanded', String(tak && telefon())); blokA.classList.toggle('at-ark-szuka', tak && telefon());
        poleA.dispatchEvent(new CustomEvent('lista-otwarta', { bubbles: true, detail: tak && telefon() }));
        if (!tak) { dodane = false; szukaj.value = ''; if (document.activeElement === szukaj) szukaj.blur(); }
      };
      // element listy na widoku przewija listę, nigdy stronę
      const doWidoku = (el, srodek) => { const a = el.getBoundingClientRect(), b = wyniki.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom) wyniki.scrollTop += srodek ? a.top - b.top - (b.height - a.height) / 2 : a.top < b.top ? a.top - b.top : a.bottom - b.bottom; };
      // płaty i sieci są miejscami w Połączeniach, więc szukanie też je zna (student, 2027-01-01: na „płat” lista pokazywała same zakręty)
      const MIEJSCA = [...PLATY.map((p) => ({ typ: 'plat', p })), ...WSZYSTKIE.map((k) => ({ typ: 'siec', kody: [k] }))].map((w) => ({ w, id: idPoz(w), n: nazwaPoz(w), pn: plasko(nazwaPoz(w) + ' ' + (w.kody ? w.kody[0] + ' ' : '') + (PO_ANGIELSKU[w.p || w.kody[0]] || '')) }));
      const opcjaMiejsca = (x) => '<li role="option" id="at-w-m-' + x.id + '" data-m="' + x.id + '" aria-selected="false">' + esc(x.n) + '<span class="at-plus' + (wPoluId(x.id) ? ' at-jest' : '') + '" data-id="' + x.id + '" aria-hidden="true"></span></li>';
      const miejscaPo = (q) => (q.length < 3 ? [] : MIEJSCA.filter((x) => q.split(/\s+/).every((s) => x.pn.includes(s))));
      // Lista jest drzewem: część stoi pod swoją całością, wcięta (jego słowa, 2027-01-02: *wzgorze and the specific nuclei should be better marked*). Każda nazwa da się wybrać,
      // a o miejscu bez włókien mówi pole wybranych; wcześniej lista Połączeń chowała takie miejsca albo je szarzyła
      const CALOSC = / (wzgórza|podwzgórza|ciała migdałowatego|hipokampa|jądra ogoniastego|śródmózgowia|móżdżku|komory bocznej)$/, skrot = (x) => x.inne.find((a) => ['LGN', 'MGN', 'MD', 'CM', 'STN', 'GPe', 'GPi', 'SNc', 'SNr', 'VTA'].includes(a)) || '';
      const krotko = (x) => (x.poziom ? x.n.replace(CALOSC, '').replace(/^(gałka blada|istota czarna|zakręt [a-ząćęłńóśźż]+(?: [a-ząćęłńóśźż]+)?), część/, 'część') : x.n);
      const opcja = (x, pod, wybrany, drzewo) => '<li role="option" id="at-w-' + x.i + '" data-n="' + x.i + '" aria-selected="' + wybrany + '"' + (drzewo ? ' class="at-w-p' + Math.min(3, x.poziom) + (x.dzieci ? ' at-w-nad' : '') + '"' : '') + (drzewo && krotko(x) !== x.n ? ' aria-label="' + esc(x.n) + '"' : '') + '>' + esc(drzewo ? krotko(x) : x.n) + (drzewo && skrot(x) ? ' <span class="at-w-pod">' + skrot(x) + '</span>' : '') + (pod ? ' <span class="at-w-pod">' + esc(pod) + '</span>' : '') + '<span class="at-plus' + (wPoluObszar(x.i).length ? ' at-jest' : '') + '" data-obszar="' + x.i + '" aria-hidden="true"></span></li>';
      const pokazWyniki = (e) => {
        const q = plasko(szukaj.value.trim()), teraz = !wybor ? 0 : wybor.typ === 'obszar' ? wybor.n : wybor.zListy || 0;
        let html = '';
        // w Połączeniach w polu stoi nazwa parceli, więc liczy się nazwa każdego zaznaczenia (audyt 2026-12-26: lista skracała się do niej jednej)
        const wPolu = nazwaWSzukaniu();
        if (!q || (!(e && e.type === 'input') && wPolu && szukaj.value === wPolu)) {
          // puste pole albo nazwa zaznaczenia: cała lista w grupach, z wierszem bez zaznaczenia na początku
          if (wPolu) html += '<li role="option" id="at-w-0" data-n="0" aria-selected="false" class="at-w-bez">bez zaznaczenia</li>';
          // obszary częste w grupach, pod nimi blok pozostałych w tych samych grupach; część, której grupa stoi w bloku częstych, niesie
          // jej nazwę szarym
          const blok = (czeste) => LISTA.forEach(([gi]) => {
            const g = gi.split('|')[0];
            const xs = WPISY.filter((x) => x.g === g && x.czesty === czeste && wDziale(x));
            if (!xs.length) return;
            html += (xs[0].n === g ? '' : '<li role="presentation" class="at-w-grupa">' + esc(g) + '</li>') + xs.map((x) => opcja(x, !czeste && x.nad && WPISY.some((y) => y.n === x.nad && y.czesty) ? x.nad : '', x.i === teraz, czeste)).join('');
          });
          const naLiscie = WPISY.filter(wDziale); widac = (wPolu ? [{ i: 0, n: 'bez zaznaczenia' }] : []).concat(naLiscie.filter((x) => x.czesty), naLiscie.filter((x) => !x.czesty));
          blok(true);
          if (tryb === 'polaczenia') html += ['plat', 'siec'].map((t) => '<li role="presentation" class="at-w-grupa">' + (t === 'plat' ? 'płaty' : 'sieci') + '</li>' + MIEJSCA.filter((x) => x.w.typ === t).map(opcjaMiejsca).join('')).join('');
          if (naLiscie.some((x) => !x.czesty)) html += '<li role="presentation" class="at-w-blok">pozostałe obszary</li>';
          blok(false);
        } else {
          const slowa = q.split(/\s+/);
          const pasuje = (x) => slowa.every((s) => x.pn.includes(s) || x.pi.some((a) => a.includes(s)) || x.pg.includes(s));
          const ranga = (x) => (x.pn.startsWith(q) || x.pn.includes(' ' + q) ? 0 : x.pi.some((a) => a.startsWith(q) || a.includes(' ' + q)) ? 1 : 2);
          // bez trafienia wpisane słowo może mieć jedną literę inną, zbędną, brakującą albo przestawioną, jak w szukaniu wiki (audyt 2026-12-26:
          // „hipokmap” nic nie znajdowało)
          const doslowne = WPISY.filter(pasuje);
          const zLiterowka = (x) => slowa.every((s) => (x.pn + ' ' + x.pi.join(' ') + ' ' + x.pg).split(/[^a-z0-9]+/).some((w) => w.includes(s) || (s.length > 4 && jednaLitera(s, w))));
          // sąsiedzi z grupy przychodzą tylko wtedy, gdy nazwa niczego innego nie znajduje: „striatum” wymieniało też gałkę bladą i jądro niskowzgórzowe (audyt, 2027-01-02)
          const swoje = doslowne.filter((x) => slowa.every((s) => x.pn.includes(s) || x.pi.some((a) => a.includes(s)) || x.pnad.includes(s))), zGrupy = WPISY.filter((x) => x.gi.includes(q));
          widac = (zGrupy.length ? zGrupy : swoje.length ? swoje : doslowne.length ? doslowne : WPISY.filter(zLiterowka)).map((x, k) => [ranga(x), k, x]).sort((a, b) => wDziale(b[2]) - wDziale(a[2]) || a[0] - b[0] || a[1] - b[1]).map(([, , x]) => x).slice(0, 12);
          html = widac.length ? widac.map((x) => { const inna = x.inne.find((a, k) => x.pi[k].includes(slowa[0])); return opcja(x, !wDziale(x) ? (x.g === 'układ komorowy' ? 'Komory' : 'Obszary') : inna && !x.pn.includes(slowa[0]) ? inna : x.g, x.i === teraz); }).join('') : '';
          html = miejscaPo(q).map(opcjaMiejsca).join('') + html;
          if (!html) { const d = q.length > 2 && LISTA_DROG.find((x) => plasko(x.nazwa + ' ' + x.en + (x.kod === 'cc' ? ' spoidło wielkie' : '')).includes(q)); html = '<li role="presentation" class="at-w-nic">' + (d ? esc(d.nazwa.charAt(0).toUpperCase() + d.nazwa.slice(1)) + ' to droga istoty białej. Jest w menu Drogi.' : 'Atlas nie zna tej nazwy albo nie ma tego miejsca') + '</li>'; }
        }
        wyniki.innerHTML = html;
        otworz(true);
        aktywny = -1;
        const zaz = wyniki.querySelector('[aria-selected="true"]');
        if (zaz) doWidoku(zaz, telefon()); else wyniki.scrollTop = 0;
      };
      const zaznaczAktywny = (k) => {
        const el = wyniki.querySelectorAll('[role="option"]');
        if (!el.length) return;
        aktywny = (k + el.length) % el.length;
        el.forEach((o, j) => o.classList.toggle('at-w-akt', j === aktywny));
        szukaj.setAttribute('aria-activedescendant', el[aktywny].id);
        doWidoku(el[aktywny]);
      };
      // + w wierszu albo Shift i Enter: miejsce dochodzi do zestawu, a lista zostaje otwarta na następne
      const dolaczZListy = (n) => {
        if (telefon()) { dodane = !!szukaj.value; szukaj.blur(); }   // klawiatura schodzi, więc widać, co + dołożył
        const sa = wPoluObszar(n); if (sa.length) { zdejmij(sa); return; }
        if (tryb === 'polaczenia') { dolaczObszar(n); return; }
        if (tryb !== 'obszary') ustawTryb('obszary');
        dolacz({ typ: 'obszar', n });
      };
      // droga znaleziona w szukaniu otwiera swój tryb
      const wezMiejsce = (id, plus) => {
        const x = MIEJSCA.find((m) => m.id === id); if (!x) return;
        if (plus) { if (telefon()) { dodane = !!szukaj.value; szukaj.blur(); } dolacz(x.w); return; }
        otworz(false); szukaj.blur();
        if (tryb === 'polaczenia') { if (!wPoluId(x.id)) { zdejmijLuz(); wybor = null; dolacz(x.w); const q = zestaw.find((y) => y.id === x.id); if (q) q.luz = true; } return; }
        ustawTryb(x.w.typ === 'plat' ? 'platy' : 'sieci'); wybierz(x.w, false, 'lista');
      };
      const wezDroge = (d, plus) => { if (plus) { if (telefon()) { dodane = !!szukaj.value; szukaj.blur(); } dolacz({ typ: 'droga', d }, true); return; } otworz(false); szukaj.blur(); ustawTryb('drogi'); wybierz({ typ: 'droga', d }); };
      const wez = (n) => {
        otworz(false);
        if (!n) { wybierz(null); szukaj.value = ''; return; }
        // w Połączeniach obszar z listy zaznacza parcelę, która zajmuje najwięcej jego pól (lewa półkula; prawa kliknięciem w mózg), a
        // przekroje przechodzą przez nią (drugi przegląd 2026-12-06; wcześniej parcela w punkcie najbliższym środka obszaru, który w zakręcie
        // przedśrodkowym trafiał w sieć grzbietową uwagi zamiast w korę ruchową)
        if (tryb === 'polaczenia') {
          zPolaczeniami().then((d) => {
            const str = OBIE_POLOWY.includes(REG[n - 1][0]) ? 2 : samWybor || zestaw.length ? stronaPola() : 0, k = parcelaObszaru(d, n, str);
            if (!d) return;   // bez danych zostaje zdanie o błędzie, a nie skok do Dróg
            zdejmijLuz();
            if (k < 0) { if (!pokazDrogi(n)) { wybierz({ typ: 'obszar', n }); nazwijPole(); } return; }
            wybierz({ typ: 'parcela', k, zListy: n, str }); if (!stalyWidok()) doMiejsca(wybor);
            nazwijPole();
          });
          return;
        }
        if (tryb !== 'obszary') ustawTryb('obszary');
        hotReg = 0;
        wybierz({ typ: 'obszar', n });
        nazwijPole();
        if (!stalyWidok()) doObszaru(n);
      };
      poleA.addEventListener('click', (e) => { if (!wyniki.hidden) { otworz(false); return; } pokazWyniki(); if (!e.detail && !matchMedia('(pointer: coarse)').matches) szukaj.focus({ preventScroll: true }); });   // klik z VoiceOver też niesie detail 0
      // × i puste miejsca arkusza nie zabierają fokusu polu: arkusz uciekał spod palca, zanim naciśnięcie się policzyło
      ark.addEventListener('mousedown', (e) => { if (telefon() && e.target !== szukaj) e.preventDefault(); });
      ark.querySelector('.at-ark-x').addEventListener('click', (e) => { otworz(false); if (!e.detail || !matchMedia('(pointer: coarse)').matches) poleA.focus({ preventScroll: true }); });   // po dotyku fokus zostawiał na przycisku złotą obwódkę, a VoiceOver bez niego gubi miejsce
      // Safari przewija stronę do pola, które dostaje fokus pod klawiaturą, więc pole idzie na górę ekranu, zanim go dostanie
      let dotyk = null;
      szukaj.addEventListener('touchstart', (e) => { const t = e.touches[0]; dotyk = [t.clientX, t.clientY]; }, { passive: true });
      szukaj.addEventListener('touchend', (e) => {
        const t = e.changedTouches[0]; if (!telefon() || document.activeElement === szukaj || !dotyk) return;
        if (e.cancelable) e.preventDefault(); if (Math.hypot(t.clientX - dotyk[0], t.clientY - dotyk[1]) > 12) return;   // pociągnięcie za pole rusza arkusz i nie jest dotknięciem
        pisz(); szukaj.focus({ preventScroll: true });
      }, { passive: false });
      const pisz = () => { if (blokA.classList.contains('at-ark-pisze')) return; strona = scrollY; blokA.classList.add('at-ark-pisze'); if (dodane) { dodane = false; szukaj.value = ''; pokazWyniki(); } };
      const poPisaniu = () => { blokA.classList.remove('at-ark-pisze'); const y = strona, wroc = () => { if (Math.abs(scrollY - y) > 1) scrollTo(0, y); }; wroc(); setTimeout(wroc, 300); };
      // klawiatura schowana bez „Gotowe” (gest na Androidzie) zostawia fokus w polu: okno wraca do pełnej wysokości, więc kończy się i pisanie
      if (window.visualViewport) { let niskie = false; visualViewport.addEventListener('resize', () => { if (!blokA.classList.contains('at-ark-pisze')) { niskie = false; return; } const n = visualViewport.height < innerHeight - 120; if (niskie && !n) szukaj.blur(); niskie = n; }); }
      document.addEventListener('pointerdown', (e) => { if (telefon() && !wyniki.hidden && !ark.contains(e.target) && !poleA.contains(e.target) && !e.target.closest('.at-3d')) otworz(false); });
      blokA.addEventListener('at-uklad', () => { otworz(false); nazwijPole(); });
      blokA.addEventListener('at-zamknij', () => { if (telefon() && !wyniki.hidden) otworz(false); });
      szukaj.addEventListener('focus', () => { if (telefon()) { pisz(); if (wyniki.hidden) pokazWyniki(); return; } szukaj.select(); pokazWyniki(); });
      // po wyborze fokus zostaje w polu, więc klik w pole otwiera listę jeszcze raz
      szukaj.addEventListener('click', () => { if (wyniki.hidden) { szukaj.select(); pokazWyniki(); } });
      szukaj.addEventListener('input', pokazWyniki);
      szukaj.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (wyniki.hidden) pokazWyniki(); zaznaczAktywny(aktywny + (e.key === 'ArrowDown' ? 1 : -1)); }
        else if (e.key === 'Enter') {
          e.preventDefault();
          const el = wyniki.querySelectorAll('[role="option"]'), o = el[aktywny] || (szukaj.value.trim() ? el[0] : null);
          if (o && o.getAttribute('aria-disabled') === 'true') return;
          if (o && o.dataset.m) wezMiejsce(o.dataset.m, e.shiftKey); else if (o && o.dataset.d) wezDroge(o.dataset.d, e.shiftKey); else if (o && e.shiftKey && Number(o.dataset.n)) dolaczZListy(Number(o.dataset.n)); else if (o) wez(Number(o.dataset.n));
        } else if (e.key === 'Escape') { e.preventDefault(); const t = telefon(); otworz(false); if (t) poleA.focus({ preventScroll: true }); else szukaj.value = nazwaWSzukaniu(); }
      });
      // klik w wynik nie zabiera fokusu polu, więc lista nie znika przed wyborem
      wyniki.addEventListener('mousedown', (e) => e.preventDefault());
      wyniki.addEventListener('click', (e) => { const o = e.target.closest('[role="option"]'); if (!o || o.getAttribute('aria-disabled') === 'true') return; if (o.dataset.m) { wezMiejsce(o.dataset.m, e.shiftKey || e.target.closest('.at-plus')); return; } if (o.dataset.d) { wezDroge(o.dataset.d, e.shiftKey || e.target.closest('.at-plus')); return; } const n = Number(o.dataset.n); if (n && (e.shiftKey || e.target.closest('.at-plus'))) dolaczZListy(n); else wez(n); if (telefon() && !e.detail && wyniki.hidden) poleA.focus({ preventScroll: true }); });
      szukaj.addEventListener('blur', () => { if (telefon()) { poPisaniu(); return; } otworz(false); szukaj.value = nazwaWSzukaniu(); });
    }
    if (wybierajSiec) wybierajSiec.addEventListener('change', () => { const k = wybierajSiec.value; if (k !== 'wiele') wybierz(k ? { typ: 'siec', kody: [k] } : null, false, 'lista'); });
    if (wybierajDroge) wybierajDroge.addEventListener('change', () => { const d = wybierajDroge.value; wybierz(d ? { typ: 'droga', d } : null, false, 'lista'); });
    if (wybierajPlat) wybierajPlat.addEventListener('change', () => { const p = wybierajPlat.value; wybierz(p ? { typ: 'plat', p } : null, false, 'lista'); });
    // co jest w polu, zostaje w polu: wybór, który pasuje do trybu, jest dalej bieżący, inny staje obok jako zostawiony, a kamera i cięcia stoją. Przykłady,
    // które tryb pokazywał przy wejściu, zeszły, bo wchodziły do pola, choć nikt ich nie wybrał (audyt 2026-12-31)
    przejdz = (t) => {
      if (t === dzial()) return;
      // obszar, od którego Atlas się zaczyna, idzie za czytelnikiem do Połączeń (audyt 2027-01-01: gubiły go i zostawał pusty mózg), a w Sieciach,
      // Płatach i Drogach ustępuje miejsca ich barwom
      if (t === 'polaczenia' && wybor) samWybor = true;
      const w = samWybor ? wybor : null, obszar = !!w && (w.typ === 'obszar' || (w.typ === 'parcela' && !!w.zListy));
      const pasuje = !!w && (t === 'obszary' ? obszar && !toKomora(w.n) : t === 'komory' ? w.typ === 'obszar' && toKomora(w.n) : t === 'polaczenia' ? w.typ === 'obszar' || w.typ === 'parcela' : w.typ === { sieci: 'siec', platy: 'plat', drogi: 'droga' }[t]);
      if (w && !pasuje) { wstaw(w); const q = zestaw.find((y) => y.id === idPoz(w)); if (q) q.luz = true; }   // przeniesione razem z trybem, a nie dołożone: zwykłe naciśnięcie je zastępuje
      ustawTryb(t === 'komory' ? 'obszary' : t, t === 'komory'); skadTryb = ''; hotReg = 0; hotPlat = '';
      if (t !== 'polaczenia') for (const q of zestaw) if (q.w.zListy && q.w.str !== 1) q.w = { typ: 'obszar', n: q.w.zListy, str: q.w.str || 0 };
      // Komory otwierają się na całym układzie, jak Sieci na wszystkich sieciach
      if (!pasuje && t === 'komory') { wybierz({ typ: 'obszar', n: KOMORY }, false, 'tryb'); if (!stalyWidok()) doObszaru(KOMORY); return; }
      if (!pasuje) { wybierz(null, false, zestaw.length ? 'dodaj' : 'tryb'); if (!zestaw.length && !stalyWidok()) zdejmijSamo(); return; }
      // prawe miejsce z pola stoi już w swoim wierszu, więc nie dokłada drugiego jako wybór
      if (t === 'obszary' && w.zListy && w.str === 1 && wZestawie(w)) { wybierz(null, false, 'dodaj'); return; }
      if (t === 'obszary' && w.zListy) { wybierz({ typ: 'obszar', n: w.zListy, str: w.str || 0 }, false, 'dodaj'); return; }
      if (t !== 'polaczenia' || w.typ !== 'obszar') { wybierz(w, false, 'dodaj'); return; }
      if (!D) zaczekaj();
      zPolaczeniami().then((d) => { if (!d || tryb !== 'polaczenia' || wybor !== w) { koniecCzekania(); return; } const str = w.str ?? (OBIE_POLOWY.includes(REG[w.n - 1][0]) ? 2 : stronaPola()), k = parcelaObszaru(d, w.n, str); wybierz(k < 0 ? w : { typ: 'parcela', k, zListy: w.n, str }, false, 'dodaj'); });
    };
    przyciski.forEach((b) => b.addEventListener('click', () => przejdz(b.dataset.tryb)));
    for (const z of ['click', 'change']) document.removeEventListener(z, zaWczesnie, true);
    if (wczesny) {
      const p = przyciski.find((b) => b.dataset.tryb === wczesny.tryb);
      if (p && p.dataset.tryb !== tryb) p.click();
      if (wczesny.lista) { wczesny.lista.value = wczesny.wartosc; wczesny.lista.dispatchEvent(new Event('change', { bubbles: true })); }
    }
  }
  rysujWszystko();
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => { widoki.forEach((v) => { uloz(v); if (v.zywy) etykietyPrzekroju(v); podloz(v); }); tagi(); rysujWszystko(); });
    widoki.forEach((v) => ro.observe(v.pole));
  }
  // przełącznik widoku: cięcia i zaznaczenie zostają, zmienia się obraz pod nimi; adres niesie widok, więc link otwiera to samo.
  // Cały mózg nie ma ściany, na której obraz mógłby stanąć, więc wejście w widok bez żadnego cięcia otwiera go w miejscu przekroju
  // strzałkowego, a powrót do rysunku zamyka go, jeśli nikt tego cięcia nie ruszył
  const pudlo = () => JSON.stringify(mozg.__pudlo || null);
  const bezBledu = () => { clearTimeout(tBledu); bladWidoku = ''; opiszWidok(); };
  function otworz() {
    const P = mozg.__pudlo;
    if (caly || otwieram || !P || Object.values(P.tnie).flat().some(Boolean)) return;
    if (wybor && wybor.typ === 'obszar') { doObszaru(wybor.n); return; }
    if (goly && zasloniete(wybor)) mozg.dispatchEvent(new CustomEvent('atlas-ciecia', { detail: cieciaWyboru(wybor) }));
    else if (goly) mozg.dispatchEvent(new CustomEvent('atlas-otwarcie')); else doPunktu(ciecieMM('strzalkowy'), ciecieMM('czolowy'), ciecieMM('poziomy'));
    if (goly) samo = pudlo();
    // cięcie, którego nikt nie wybrał, zamyka powrót do rysunku także po wejściu na /atlas/ (przegląd 2027-01-01: po Płatach zostawało)
    if (!goly || !wybor) otwarte = pudlo();
  }
  // ↻ i dwuklik zdejmują cięcia, a widok tkanki otwiera mózg z powrotem w miejscu startowym
  mozg.addEventListener('atlas-start', () => setTimeout(() => { if (widok) otworz(); }, 0));
  async function ustawWidok(w, bezAdresu) {
    if (!vol) return;
    chceWidok = w;
    wcisnij(w, true);
    if (w) {
      try { await wczytajTkanke(w); } catch (e) {
        if (chceWidok !== w) return;
        ustawWidok(widok);
        clearTimeout(tBledu); bladWidoku = 'obraz się nie wczytał, spróbuj jeszcze raz'; opiszWidok(); tBledu = setTimeout(bezBledu, 5000);
        return;
      }
    }
    if (chceWidok !== w) return;
    wcisnij(w, false);
    bezBledu();
    widok = w;
    if (w) mozg.dataset.widok = w; else delete mozg.dataset.widok;
    setTimeout(spis, 0);   // kropki spisu zależą od widoku
    if (!bezAdresu && poza) adres();
    else if (!bezAdresu) { const q = widokWAdresie(new URLSearchParams(location.search), location.pathname, location.hash), n = q.toString(); history.replaceState(history.state, '', location.pathname + (n ? '?' + n : '') + location.hash); }
    // zamknięty widok trzyma cięcia i kąt także przy zmianie obrazu (audyt 2026-12-31: kamera skakała i przybywało cięcie)
    if (stalyWidok()) { /* stoi */ }
    else if (w) otworz();
    else if (otwarte) { if (otwarte === pudlo()) mozg.dispatchEvent(new CustomEvent('atlas-zamknij')); otwarte = ''; }
    odslon(wybor, 'widok');
    widoki.forEach((v) => { clearTimeout(v.potem); v.potem = 0; plastry(v, v.cel === undefined ? v.mm : v.cel); uloz(v); wspolnota(v); podloz(v); }); tagi(); rysujWszystko();
    mozg.dispatchEvent(new CustomEvent('atlas-widok'));
    if (w) { clearTimeout(pelnaT); pelnaT = setTimeout(pelna, 2500); }
  }
  // pełna tkanka przychodzi po otwarciu, a kto wcześniej chwyci cięcie albo mózg, zaczyna jej pobieranie od razu
  let pelnaT = 0;
  function pelna() {
    clearTimeout(pelnaT); if (!widok) return;
    dociagnijTkanke(widok, (q) => {
      if (widok !== q) return;
      widoki.forEach((v) => { v.tkKlucz = v.obrysyMm = ''; v.obrys = null; plastry(v, v.mm); wspolnota(v); podloz(v); }); tagi(); rysujWszystko();
      mozg.dispatchEvent(new CustomEvent('atlas-tkanka'));
    });
  }
  for (const z of ['pointerdown', 'keydown']) addEventListener(z, (e) => { if (widok && e.target.closest && e.target.closest('.at-cie,.at-3d-scena')) pelna(); }, true);
  zmienWidok = ustawWidok;
  // mózg pokazuje się raz, gotowy: w swoim miejscu, z cięciem i obrazem, na którym stoi
  { const g3 = mozg.querySelector('.at-glowny'), e3 = mozg.querySelector('.at-3d'), t0 = performance.now(), gotow = () => { if (!g3 || !e3) return; const jest = e3.classList.contains('at-3d-brak') || (e3.classList.contains('at-3d-gotowy') && (widok === chceWidok || performance.now() - t0 > 12000)); if (jest) requestAnimationFrame(() => requestAnimationFrame(() => g3.classList.add('at-gotow'))); else setTimeout(gotow, 60); }; gotow(); }
  if (chceWidok || wAdresie) ustawWidok(chceWidok, chceWidok === wAdresie || wAdresie === 'rysunek');

  let palec = false;
  widoki.forEach((v) => {
    v.pole.addEventListener('pointerdown', (e) => { palec = e.pointerType === 'touch'; });
    v.pole.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') pokaz(v, e); });
    v.pole.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !(ostatni && ostatni.palec)) schowaj(v); });
    // klik nie przenosi: w atlasie zaznacza sieć albo obszar (jego słowa, 2026-11-10: *clicking itself should not redirect*)
    v.pole.addEventListener('click', (e) => {
      if (e.target.closest('.wk-kody')) return;
      e.preventDefault();
      if (palec) pokaz(v, e, true);
      if (ATLAS) kliknij(v, e);
    });
  });
  // stuknięcie poza mózgiem chowa kody
  document.addEventListener('click', (e) => {
    if (ostatni && ostatni.palec && !e.target.closest('.wk-pole')) schowaj(ostatni.v);
  });

  let widac = true;
  // timer stoi, kiedy żaden widok nie jest na ekranie
  const naEkranie = new Set();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { es.forEach((x) => (x.isIntersecting ? naEkranie.add(x.target) : naEkranie.delete(x.target))); widac = naEkranie.size > 0; });
    widoki.forEach((v) => io.observe(v.fig));
  }
  const r3 = los(11);
  setInterval(() => {
    if (!widac || document.hidden || widok || tryb !== 'sieci' || cicho()) return; // w trybie obszarów kolor ziarna nie zależy od sieci, więc płótno stoi
    for (const v of widoki) for (const z of v.ziarna) if (z.k && r3() < ZMIANA) losuj(v, z, r3);
    if (ostatni && !ostatni.palec) {
      // lista pod nieruchomym wskaźnikiem nadąża za wagami; po stuknięciu stoi
      const { v, e } = ostatni;
      pokaz(v, e);
    } else if (LIT.size || hot.size) rysujWszystko(); // bez świecącej sieci szare ziarno daje ten sam obraz, więc płótno stoi
  }, TAKT);
}
