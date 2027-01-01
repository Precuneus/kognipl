// Mózg Atlasu w trzech wymiarach (jego słowa, 2026-11-11: *can we make C and possible to rotate?*, potem *ok*, *can we add moving the
// brain? When I scroll closely, i want to be able to change the focal point*, *clicking something will show a pop up window with what it
// is*, *go and build it ... Remember to implement the choice between regions and networks*). Powierzchnia mózgu policzona z tej samej
// objętości co przekroje (szablon MNI 2009c, odbity w linii środkowej jak przekroje), każdy jej punkt z siecią Yeo i strukturą Allena.
// Mózg tnie się z każdej strony: suwak każdej osi ma dwie gałki, mózg zostaje między nimi, a to, co za gałką, schodzi całym plastrem;
// na każdej ścianie cięcia leży przekrój (jego słowa, 2026-11-16: *So I can slice from top and from bottom on one suwak; from left and
// from right on the second, and from front and from back on the third*; pudło cięć liczy `ciecia.js`, zdarzenie `atlas-pudlo`). Przeciąganie obraca, kółko przybliża w stronę
// wskaźnika, prawy przycisk, Shift albo dwa palce przesuwają, dwuklik wraca do widoku startowego, wskazanie nazywa, a klik zaznacza to, co jest
// w miejscu. Kolory idą za przełącznikiem Sieci | Obszary i za zaznaczeniem Atlasu, które prowadzi `ziarno.js` (zdarzenia
// `atlas-wybor` na siatce Atlasu).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { rozpakuj, raz, samAtlas } from './zgodnosc.js';
import { ramaTkanki, obrazTkanki, gladka, mapaPlastra, zMapy, parceleZMapy, objetoscWidoku } from './tkanka.js';
import { szybkiPromien } from './promien.js';
import { wnetrze } from './wnetrze.js';
import { wczytajDroge, droga, wDrodze, nazwaDrogi, rysowana, szkic, jednokierunkowa } from './drogi.js';
import { SZKICE } from './szkice.js';
import { podzielObjetosc, czesc } from './podzial.js';
import { PRZYSTANKI, ZRODLA, BARWA_POSREDNIEJ, BARWA_WSPOLNA, TRASY, ZWYKLE } from './petla.js';
import { wstegi, matWstegi } from './wlokna.js';
import { podpisy } from './podpisy.js';
import { podpisySzkicu } from './podpisy-szkicu.js';
import { stronaZaznaczenia, nazwyPlatow } from './atlas-widok.js';
import { wiazkiMiejsc, rozloz } from './wiazki.js';
import { wczytajPolaczenia, dodajPrzedmurze, nrPod, stronaPar, plasterParcel, razem, razemSlowa, indeks, RAZEM, KREM, BIALE } from './polaczenia.js';

const SZARY = '#57524a'; // ziarno sieci, która nie świeci
const CIEMNY = '#3a352d'; // powierzchnia bez koloru
const ZLOTE = '#f0c060'; // zaznaczony obszar
const TKANKOWY = { anatomia: '#6b5a5b', mri: '#56534e' }; // powierzchnia w widokach Anatomia i MRI

async function gz(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return rozpakuj(r);
}
// plaster objętości: siatka lewej półkuli odbita w linii środkowej, wiersze od góry (czołowy) albo od przodu (poziomy)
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
function kontur(a, W, H, prog, x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1) {
  let d = '';
  const P = (x, y) => Math.round((x + 0.5) * 100) / 100 + ' ' + Math.round((y + 0.5) * 100) / 100;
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

// bez mózgu w 3D układ Atlasu wraca do kolumny; klasa stoi też na .at-glowny, bo Firefox do wersji 120 (na Windows 7 i 8.1 ostatni jest
// 115 ESR) nie zna :has() i odrzuca każdą regułę, która go używa, więc układ nie może pytać o dziecko
// czego brakuje, mówi zdanie w miejscu mózgu, jak w filmach (audyt 2026-12-26: przy zerwanym łączu stały same suwaki)
export function powiedz(t) { const p = document.querySelector('.at-brak'); if (p) { p.textContent = t; p.hidden = !t; } }
function brak3d(el, t) {
  powiedz(t);
  el.classList.add('at-3d-brak');
  el.closest('.at-glowny')?.classList.add('at-bez-3d');
}

export async function mozg3d(el) {
  const siatka = document.querySelector('.at-grid');
  // Kamera w adresie (`kat`): azymut i wysokość w stopniach, odległość i punkt, na który patrzy, w milimetrach, i przesunięcie kadru w tysięcznych ramki.
  // Od pierwszego obrotu ręką adres niesie kamerę, którą widać, także po obrocie, który zrobił sam Atlas. Kamera z linku stoi, póki odbiorca niczego nie
  // dotknie, bo wczytujące się cięcia i obrazy przestawiały ją po swojemu (przegląd 2026-12-31: link pokazywał inną stronę mózgu)
  const KAT0 = new URLSearchParams(location.search).get('kat') || '';
  let ruszyl = false, kadrStoi = false, katTeraz = () => KAT0;
  Object.defineProperty(siatka, '__kat', { configurable: true, get: () => katTeraz() });
  // na telefonie wyłączniki stoją pod mózgiem, poza jego oknem, więc szuka się ich w całym bloku Atlasu
  const wezel = (q) => (el.closest('.at-widoki') || el).querySelector(q);
  if (!el || !siatka) return;
  const O = JSON.parse(siatka.dataset.objetosc);
  const KOL = JSON.parse(siatka.dataset.kolory), NAZWA = JSON.parse(siatka.dataset.nazwy || '{}');
  const REG = JSON.parse(siatka.dataset.regiony || '[]'), STRONY = JSON.parse(siatka.dataset.strony || '{"siec":{}}');
  // widok Płaty: kora płata w jego barwie (jego słowa, 2026-11-11: *we should add płaty to the views*)
  const PLAT_KOL = JSON.parse(siatka.dataset.platy || '{}');
  const platPola = (a) => { const r = a ? A2R[a] : 0; return r && REG[r - 1] ? REG[r - 1][2] : ''; };
  const { JAK, A2R, RODZAJ, NAZWY } = O;
  // grupa sieci Yeo w sieciach strony; sieć, którą span bierze w całości do innej, należy też do niej (`wspolne`, jak na rysunkach:
  // kora limbiczna jest też domyślna, Girn i in. 2024)
  const WSP = JSON.parse(siatka.dataset.wspolne || '[]');
  const FAM = O.sieci.map((s) => { const f = s[1].slice(); for (const { sieci: [a, b] } of WSP) if (f.includes(a) && !f.includes(b)) f.push(b); return f; });
  const BIALA = REG.findIndex((r) => r[0] === 'istota biała przodomózgowia') + 1;
  // zaznaczona grupa zapala swoje części na każdym szczeblu, a zaznaczona część tylko swoją grupę, szczebel wyżej (przegląd 2026-11-16:
  // ciało suteczkowate zapalało całe podwzgórze, a samo było 23 % złota)
  const wLancuchu = (a, g) => { for (let x = JAK[a], i = 0; x && i < 8; x = JAK[x], i++) if (x === g) return true; return false; };
  // zbiór (jądra podstawy) składa się ze struktur różnych grup (`obszary.js`)
  const ZBIORY = O.ZBIORY || {};
  const wyzej = (a, g) => wLancuchu(a, g) || !!(ZBIORY[g] && ZBIORY[g].some((x) => x === a || wLancuchu(a, x)));
  const trafia = (zr, n) => !!zr && !!n && (zr === n || wyzej(zr, n) || JAK[n] === zr);
  // obszar wprost: sam obszar i jego części; grupa zaznaczonej części świeci bladym złotem, więc część nie tonie w niej (przegląd
  // 2026-11-16: jądra przednie wzgórza świeciły obwódką całego wzgórza)
  const wprost = (zr, n) => !!zr && !!n && (zr === n || wyzej(zr, n));

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: (devicePixelRatio || 1) < 2, alpha: true })   /* na gęstym ekranie piksel jest mniejszy niż schodek, a wygładzanie brało tam połowę klatki */;
  } catch (e) { brak3d(el, 'Ta przeglądarka nie uruchomiła grafiki 3D, więc nie obrócisz tu mózgu. Przekroje działają bez niej.'); return; }
  let vol, pow;
  try { [vol, pow] = await Promise.all([raz(O.url), gz(el.dataset.powierzchnia)]); } catch (e) { brak3d(el, 'Nie udało się wczytać danych Atlasu. Odśwież stronę.'); return; }

  podzielObjetosc(vol, O);
  const dv = new DataView(pow.buffer);
  const nv0 = dv.getUint32(0, true), nf = dv.getUint32(4, true);
  let o = 8;
  const pos16 = new Int16Array(pow.buffer.slice(o, o + nv0 * 6)); o += nv0 * 6;
  const ind = new Uint16Array(pow.buffer.slice(o, o + nf * 6)); o += nf * 6;
  const yeo0 = pow.slice(o, o + nv0); o += nv0;
  const allen0 = pow.slice(o, o + nv0); o += nv0;
  // czapa pod móżdżkiem (jego zrzut, 2026-11-19: *removing the cerebellum leaves a hole in the cerebrum*): powierzchnia mózgu liczona
  // z objętości, w której móżdżek, jego istota biała i przylegająca tkanka bez etykiety są zerem (`mozdzek.py --czapa`); ogon pliku zawiera
  // jej punkty, których stara powierzchnia nie ma, i jej trójkąty, które biorą punkty starej powierzchni na szwie, więc szew jest szczelny;
  // `blisko` to najbliższy punkt starej powierzchni poza móżdżkiem, od którego nowy punkt bierze parcelę połączeń
  let nc = 0, capI = new Uint16Array(0), blisko = new Uint16Array(0), posC = new Int16Array(0), yeoC = new Uint8Array(0), allenC = new Uint8Array(0);
  if (pow.length > o + 8) {
    nc = dv.getUint32(o, true); const nt = dv.getUint32(o + 4, true); o += 8;
    posC = new Int16Array(pow.buffer.slice(o, o + nc * 6)); o += nc * 6;
    capI = new Uint16Array(pow.buffer.slice(o, o + nt * 6)); o += nt * 6;
    yeoC = pow.slice(o, o + nc); o += nc;
    allenC = pow.slice(o, o + nc); o += nc;
    blisko = new Uint16Array(pow.buffer.slice(o, o + nc * 2)); o += nc * 2;
  }
  // czapy pnia (jego słowa, 2026-12-12: *it should have a button to remove pien mozgu also*): sekcja 'CZP2' z `pien.py`, czapa bez pnia
  // (stan 2) i bez pnia i móżdżku (stan 3), których trójkąty biorą punkty starej powierzchni na szwie albo własne; za nimi bity każdego
  // punktu starej powierzchni: 1 kora i jądra móżdżku, 2 pień, 4 istota biała móżdżku, schowana dopiero z pniem
  const CZ = []; let bity0 = null;
  if (pow.length >= o + 8 && pow[o] === 67 && pow[o + 1] === 90 && pow[o + 2] === 80 && pow[o + 3] === 50) {
    const ile = dv.getUint32(o + 4, true); o += 8;
    for (let c = 0; c < ile; c++) {
      const stan = dv.getUint32(o, true), n = dv.getUint32(o + 4, true), t = dv.getUint32(o + 8, true); o += 12;
      const p = new Int16Array(pow.buffer.slice(o, o + n * 6)); o += n * 6;
      const tri = new Uint32Array(pow.buffer.slice(o, o + t * 12)); o += t * 12;
      const y = pow.slice(o, o + n); o += n;
      const a = pow.slice(o, o + n); o += n;
      const b = new Uint16Array(pow.buffer.slice(o, o + n * 2)); o += n * 2;
      CZ.push({ stan, n, p, tri, y, a, b });
    }
    bity0 = pow.slice(o, o + nv0);
  }
  const nv = nv0 + nc + CZ.reduce((s, c) => s + c.n, 0);
  const yeo = new Uint8Array(nv), allen = new Uint8Array(nv), bliskoW = new Uint16Array(nv - nv0), wlasc = new Uint8Array(nv);
  yeo.set(yeo0); yeo.set(yeoC, nv0); allen.set(allen0); allen.set(allenC, nv0); bliskoW.set(blisko); wlasc.fill(1, nv0, nv0 + nc);
  const pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv0 * 3; i++) pos[i] = pos16[i] / 10;
  for (let i = 0; i < nc * 3; i++) pos[nv0 * 3 + i] = posC[i] / 10;
  for (let c = 0, b = nv0 + nc; c < CZ.length; b += CZ[c].n, c++) {
    const z = CZ[c];
    yeo.set(z.y, b); allen.set(z.a, b); bliskoW.set(z.b, b - nv0); wlasc.fill(z.stan, b, b + z.n);
    for (let i = 0; i < z.n * 3; i++) pos[b * 3 + i] = z.p[i] / 10;
  }
  for (let i = 0; i < nv; i++) allen[i] = czesc(allen[i], pos[i * 3 + 1]);

  const scena = el.querySelector('.at-3d-scena');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 10, 2000);
  camera.up.set(0, 0, 1);
  // adres z cięciem od lewej i od przodu patrzy od przodu i lekko z lewej, bo z boku jedna z dwóch ścian stała prawie krawędzią (przegląd
  // 2026-12-30); goły adres i linki do sieci, płatów i obszarów z boku
  const tnijA = new URLSearchParams(location.search).get('tnij') || '', zPrzodu = (/(^|\.)x-?\d+_/.test(tnijA) && /(^|\.)y-?\d*_-?\d/.test(tnijA));
  camera.position.set(...(zPrzodu ? [-125.5, 353.1, 90.5] : [-420, 150, 160]));
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.localClippingEnabled = true;
  renderer.debug.checkShaderErrors = false;   // odczyt dziennika shadera zatrzymuje stronę, aż karta skończy kompilować
  renderer.domElement.setAttribute('aria-hidden', 'true');
  scena.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  // na telefonie i tablecie palec w pionie przewija stronę, a w bok obraca mózg; w pełnym ekranie mózg bierze palec w całości
  const waski = matchMedia('(max-width:999px)'), dotykSceny = () => { scena.style.touchAction = renderer.domElement.style.touchAction = waski.matches && !el.closest('.at-pelny') ? 'pan-y' : 'none'; };
  dotykSceny(); waski.addEventListener('change', dotykSceny);
  // palec, który na mózgu zaczął przewijać stronę, zdążył go przechylić o kilka stopni: kamera wraca tam, gdzie stała (audyt 2027-01-01)
  let przedPalcem = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') przedPalcem = przedPalcem && !e.isPrimary ? null : [camera.position.clone(), controls.target.clone()]; }, { capture: true });
  renderer.domElement.addEventListener('pointercancel', () => { if (!przedPalcem) return; camera.position.copy(przedPalcem[0]); controls.target.copy(przedPalcem[1]); przedPalcem = null; controls.update(); rysuj(); });
  controls.target.set(0, -17, 5);
  const T0 = controls.target.clone();
  // poniżej 1000 px płótno zajmuje całą ramkę, więc przybliżony mózg przechodzi pod suwakami zamiast urywać się w kwadracie; pasy suwaków
  // (--pas-g, --pas-p, --pas-d, --pas-l w wiki.css) przepuszczają palec do przewijania strony, a mózg w widoku startowym mieści się
  // między nimi (jego nagranie, 2026-11-13: *this is not fixed well*)
  for (const k of ['g', 'd', 'p']) { const d = document.createElement('div'); d.className = 'at-3d-pas at-3d-pas-' + k; d.setAttribute('aria-hidden', 'true'); el.appendChild(d); }
  const pas = () => { const cs = getComputedStyle(el); return ['--pas-g', '--pas-p', '--pas-d', '--pas-l'].map((v) => parseFloat(cs.getPropertyValue(v)) || 0); };
  controls.enablePan = true; controls.screenSpacePanning = true; controls.zoomToCursor = true; controls.enableDamping = false;
  controls.minDistance = 40; controls.maxDistance = 700;
  controls.update();
  controls.saveState();
  // dwuklik i ↻ wracają do widoku startowego; pierwszy klik dwukliku nie otwiera dymka (przegląd Atlasu 2026-11-11)
  let tKlik = 0, tNazwa = 0;
  // widok startowy to też cały mózg: ↻ i dwuklik zdejmują cięcia (`ciecia.js`, zdarzenie `atlas-start`; przegląd 2026-11-16: po
  // cięciach ↻ wracał tylko kamerą, a mózg zostawał pocięty)
  const odNowa = () => { ruszyl = kadrStoi = false; clearTimeout(tKlik); clearTimeout(tObrot); ruszony = false; patrzy = kierunek; bliski = zPrzodu; oba = false; controls.reset(); wymiar(); zamknij(); schowaj(true, true); siatka.dispatchEvent(new CustomEvent('atlas-start'));
    // ↻ bez cięć otwarcia, na rysunku albo z wybraną siecią, stawia cały mózg, więc kadr jest dla całego
    setTimeout(() => { if (bliski && !oba) { bliski = false; wymiar(); } }, 30);
    // z wybranym miejscem adres niesie i ten widok, bo link sam obróciłby mózg na wybór (przegląd 2026-12-31)
    setTimeout(() => { const s = siatka.__stan; if (s && !s.przyklad && (s.wybor || (s.zestaw || []).length)) { ruszyl = true; siatka.dispatchEvent(new CustomEvent('atlas-kadr')); } }, 400); };
  renderer.domElement.addEventListener('dblclick', odNowa);
  const przyciskStart = wezel('.at-3d-start');
  if (przyciskStart) przyciskStart.addEventListener('click', () => odNowa());

  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x0d0b08, 0.7));
  const lampa = new THREE.DirectionalLight(0xffffff, 2.2);
  camera.add(lampa); lampa.position.set(80, 120, 0); scene.add(camera);

  // stan Atlasu: tryb, świecące sieci, zaznaczony obszar, położenie cięć
  const stan = { miejsca: [], pokaz: 'od', ks: new Set(), miejsce: null, zazId: '', wPolu: false, tryb: 'sieci', lit: new Set(Object.keys(KOL)), obszar: 0, plat: '', zestaw: [], hot: 0, parcela: -1, hotPar: -1, droga: '' };
  // tryb Połączenia (jego słowa, 2026-11-18: *I want the connections on the atlas, not the landing page*, potem *ok, start preparing the
  // first option*): parcele wczytują się przy pierwszym wejściu w tryb; vpar to parcela każdego punktu powierzchni (indeks w macierzy)
  let D = null, vpar = null;
  const POL_URL = siatka.dataset.polaczenia || '';
  const nazwaParceli = (k) => { const m = D && D.meta.parcele[k]; if (!m) return ''; return k >= 400 ? D.meta.pod[nrPod(k)] : NAZWY[m[1]] || ''; };
  const sieciParceli = (k) => { const m = D && D.meta.parcele[k]; return m && m[2] ? O.sieci[m[2] - 1][1] : []; };
  function zPolaczeniami() {
    if (!POL_URL || D) return;
    wczytajPolaczenia(POL_URL).then((d) => {
      dodajPrzedmurze(d, O, NAZWY, vol);
      if (D) return;
      D = d; vpar = new Int16Array(nv);
      for (let i = 0; i < nv; i++) vpar[i] = indeks(D.wierz[i < nv0 ? i : bliskoW[i - nv0]], pos[i * 3] < 0 ? 0 : 1);
      wszystko();
      // miejsce z adresu czekało na parcele, więc dopiero teraz wiadomo, z której strony je oglądać (audyt, 2027-01-01: prawy zakręt otwierał się za mózgiem);
      // adres z kamerą nadawcy trzyma jego kąt
      if (!KAT0 && !ruszyl && stan.tryb === 'polaczenia') kuWyborowi(true);
    }).catch(() => {});
  }
  // pudło cięć: na każdej osi mózg zostaje między dwiema gałkami; płaszczyzna zostawia punkty, których odległość jest nieujemna
  let P = siatka.__pudlo || { x: [-999, 999], y: [-999, 999], z: [-999, 999], tnie: { x: [false, false], y: [false, false], z: [false, false] } };
  const plaszczyzny = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([a, b, c]) => new THREE.Plane(new THREE.Vector3(a, b, c), 0));
  const ustawPlaszczyzny = () => {
    plaszczyzny[0].constant = -P.x[0]; plaszczyzny[1].constant = P.x[1];
    plaszczyzny[2].constant = -P.y[0]; plaszczyzny[3].constant = P.y[1];
    plaszczyzny[4].constant = -P.z[0]; plaszczyzny[5].constant = P.z[1];
  };
  ustawPlaszczyzny();
  // gałka 0 stoi na początku toru: lewa to mniejsze x, góra i przód to większe z i y
  const tnie = (os, j) => { const t = P.tnie[os]; return os === 'x' ? t[j] : t[1 - j]; };

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  // móżdżek do schowania (jego słowa, 2026-11-19: *we want to add a button to remove the cerebellum, as it covers the ventral part of
  // the cerebrum*): powierzchnia i jej ziarno bez trójkątów i punktów móżdżku, grupy Allena CB z częściami, a na ich miejscu czapa;
  // pień z konarami zostaje; widok startowy to cały mózg, więc ↻ przywraca móżdżek i pień
  const CB = REG.findIndex((r) => r[0] === 'móżdżek') + 1;
  const wMozdzku = (a) => { const r = a ? A2R[a] : 0; return !!CB && !!r && (r === CB || wyzej(r, CB)); };
  // pień do schowania tak samo (jego słowa, 2026-12-12): śródmózgowie z częściami, most, rdzeń przedłużony, oliwka i trzy konary móżdżku,
  // jak grupa *pień mózgu* listy obszarów; wyłączniki się łączą, więc powierzchnia ma cztery stany: 0 cała, 1 bez móżdżku, 2 bez pnia,
  // 3 bez obu, każdy z punktami starej powierzchni poza schowanymi i ze swoją czapą
  const PIEN = ['śródmózgowie', 'część podstawna mostu', 'nakrywka mostu', 'piramida rdzenia przedłużonego', 'nakrywka rdzenia przedłużonego', 'jądro dolne oliwki', 'konar górny móżdżku', 'konar środkowy móżdżku', 'konar dolny móżdżku'].map((n) => REG.findIndex((r) => r[0] === n) + 1).filter(Boolean);
  const wPniu = (a) => { const r = a ? A2R[a] : 0; return !!r && PIEN.some((g) => r === g || wyzej(r, g)); };
  // komora czwarta i kanał rdzenia leżą w pniu, więc na ścianach cięć schodzą z nim (render 2026-12-13: bez pnia i móżdżku jej obrys wisiał
  // pod międzymózgowiem)
  const KOMORY_PNIA = ['komora czwarta', 'kanał środkowy rdzenia przedłużonego'].map((n) => REG.findIndex((r) => r[0] === n) + 1).filter(Boolean);
  const wPniuLico = (a) => wPniu(a) || (!!a && KOMORY_PNIA.includes(A2R[a]));
  const MASKA = [0, 1, 2, 7];
  // okruchy: kawałek powierzchni krótszy niż 100 trójkątów, który wyłącznik odciął od większej całości albo który bierze punkty czapy,
  // schodzi ze stanu; małe kawałki całej powierzchni (ściany komór i inne) zostają, jak stoją w stanie 0 (przegląd 2026-12-13: bez pnia
  // i móżdżku pod międzymózgowiem wisiały odłamki)
  const korzen = (par, i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  const skladowe = (t) => {
    const par = new Int32Array(nv); for (let i = 0; i < nv; i++) par[i] = i;
    for (let f = 0; f < t.length; f += 3) { const a = korzen(par, t[f]), b = korzen(par, t[f + 1]), c = korzen(par, t[f + 2]); par[b] = a; par[korzen(par, c)] = a; }
    const ile = new Int32Array(nv);
    for (let f = 0; f < t.length; f += 3) ile[korzen(par, t[f])]++;
    return { par, ile };
  };
  let BAZA = null;
  function bezOkruchow(t) {
    BAZA = BAZA || skladowe(ind);
    const { par, ile } = skladowe(t), okruch = new Uint8Array(nv), sprawdzony = new Uint8Array(nv);
    for (let f = 0; f < t.length; f += 3) {
      const r = korzen(par, t[f]);
      if (sprawdzony[r]) continue;
      sprawdzony[r] = 1;
      if (ile[r] >= 100) continue;
      let v = -1;
      for (let g = f; g < t.length && v < 0; g += 3) if (korzen(par, t[g]) === r) for (let k = 0; k < 3; k++) if (t[g + k] >= nv0) { v = -2; break; }
      if (v === -2) { okruch[r] = 1; continue; }
      const rb = korzen(BAZA.par, t[f]);
      if (BAZA.ile[rb] !== ile[r]) okruch[r] = 1;
    }
    const z = [];
    for (let f = 0; f < t.length; f += 3) if (!okruch[korzen(par, t[f])]) z.push(t[f], t[f + 1], t[f + 2]);
    return new Uint32Array(z);
  }
  const schowany = (i, s) => (i < nv0 ? (bity0 ? (bity0[i] & MASKA[s]) > 0 : ((s & 1) && wMozdzku(allen[i])) || ((s & 2) && wPniu(allen[i]))) : wlasc[i] !== s);
  // powierzchnia bez móżdżku albo pnia, jej normalne i ziarno liczą się dopiero, kiedy ktoś je schowa; wcześniej wszystkie trzy przy otwarciu
  const korIdx = [new THREE.BufferAttribute(ind, 1)];
  const trojkaty = (s) => {
    const t = [];
    for (let f = 0; f < ind.length; f += 3) if (!schowany(ind[f], s) && !schowany(ind[f + 1], s) && !schowany(ind[f + 2], s)) t.push(ind[f], ind[f + 1], ind[f + 2]);
    const cz = s === 1 ? capI : (CZ.find((c) => c.stan === s) || {}).tri || [];
    for (let f = 0; f < cz.length; f++) t.push(cz[f]);
    return new THREE.BufferAttribute(bezOkruchow(t), 1);
  };
  geo.setIndex(korIdx[0]);
  geo.computeVertexNormals();
  const vc = new Float32Array(nv * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(vc, 3));
  const mat = new THREE.MeshStandardMaterial({ fog: false, vertexColors: true, roughness: 0.85, metalness: 0, clippingPlanes: plaszczyzny, clipIntersection: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const kora = new THREE.Mesh(geo, mat);
  scene.add(kora);
  // Szklany mózg: suwak nad cięciami prowadzi powierzchnię od pełnej do niewidocznej. Najpierw rysuje się sama głębia, więc widać jedną,
  // najbliższą powierzchnię, a nie wszystkie zakręty naraz; brzeg, na który patrzy się z ukosa, znika ostatni i błyszczy, jak w szkle
  const uSz = { value: 1 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uSz = uSz;
    s.fragmentShader = 'uniform float uSz;\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(0.3, roughnessFactor, uSz);')
      .replace('#include <opaque_fragment>', '  if (uSz < 1.0) { float br = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2); diffuseColor.a = mix(uSz, min(1.0, uSz + 0.5), br) * smoothstep(0.0, 0.08, uSz); outgoingLight += vec3(0.9, 0.93, 1.0) * br * (1.0 - uSz) * 0.28; }\n#include <opaque_fragment>');
  };
  const glebia = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, clippingPlanes: plaszczyzny, clipIntersection: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  glebia.renderOrder = 20; glebia.visible = false; scene.add(glebia);
  szybkiPromien(kora);
  // ziarno na powierzchni: co trzeci punkt, odsunięty o włos od powierzchni
  const nrm = geo.getAttribute('normal').array, KROK = 3, ng = Math.ceil(nv / KROK);
  const gp = new Float32Array(ng * 3), gc = new Float32Array(ng * 3), los1 = new Float32Array(ng);
  let seed = 7;
  const los = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let j = 0; j < ng; j++) {
    const i = j * KROK;
    for (let k = 0; k < 3; k++) gp[j * 3 + k] = pos[i * 3 + k] + nrm[i * 3 + k] * 0.35;
    los1[j] = los();
  }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  const ziarnaP = new THREE.Points(gg, new THREE.PointsMaterial({ fog: false, size: 2, sizeAttenuation: false, vertexColors: true, clippingPlanes: plaszczyzny, clipIntersection: false }));
  scene.add(ziarnaP);
  const ziarnoStanu = (s) => {
    const z = [];
    // ziarno tylko na punktach, które trójkąty stanu biorą, więc okruch nie zostawia po sobie kropek
    const uz = new Uint8Array(nv); if (s) { const t = korIdx[s].array; for (let f = 0; f < t.length; f++) uz[t[f]] = 1; }
    for (let j = 0; j < ng; j++) if (s === 0 ? j * KROK < nv0 : uz[j * KROK]) z.push(j);
    return new THREE.BufferAttribute(new Uint32Array(z), 1);
  };
  const ziaIdx = [ziarnoStanu(0)];
  function przygotuj(s) {
    if (korIdx[s]) return;
    korIdx[s] = trojkaty(s);
    // normalne punktów czapy liczą się na powierzchni jej stanu, a wszystkie inne zostają z całej
    const byly = nrm.slice(), teraz = geo.index; geo.setIndex(korIdx[s]); geo.computeVertexNormals(); geo.setIndex(teraz);
    for (let i = nv0; i < nv; i++) if (wlasc[i] === s) for (let k = 0; k < 3; k++) byly[i * 3 + k] = nrm[i * 3 + k];
    nrm.set(byly);
    for (let j = 0; j < ng; j++) { const i = j * KROK; if (i >= nv0 && wlasc[i] === s) for (let k = 0; k < 3; k++) gp[j * 3 + k] = pos[i * 3 + k] + nrm[i * 3 + k] * 0.35; }
    gg.getAttribute('position').needsUpdate = true;
    ziaIdx[s] = ziarnoStanu(s);
  }
  gg.setIndex(ziaIdx[0]);
  const przyciskMozdzek = wezel('.at-mozdzek'), przyciskPien = wezel('.at-pien');
  let bezMozdzku = false, bezPnia = false;
  // powierzchnie na potem liczą się, kiedy ktoś sięga po wyłączniki, każda osobno, więc samo kliknięcie nie czeka
  const naZapas = (...ss) => ss.forEach((s, i) => { if (!korIdx[s]) setTimeout(przygotuj, 60 + 300 * i, s); });
  for (const b of [przyciskMozdzek, przyciskPien]) if (b) for (const z of ['pointerenter', 'focus']) b.addEventListener(z, () => naZapas(1, 2), { once: true });
  { const m = wezel('.at-wiecej'); if (m) m.addEventListener('click', () => naZapas(1, 2), { once: true }); }
  function schowaj(mozd, pien) {
    const zmiana = bezMozdzku !== !mozd || bezPnia !== !pien; bezMozdzku = !mozd; bezPnia = !pien;
    const s = (bezMozdzku ? 1 : 0) | (bezPnia ? 2 : 0);
    if (s && s < 3) naZapas(3);
    przygotuj(s); geo.setIndex(korIdx[s]); gg.setIndex(ziaIdx[s]);
    if (przyciskMozdzek) przyciskMozdzek.setAttribute('aria-checked', String(mozd));
    if (przyciskPien) przyciskPien.setAttribute('aria-checked', String(pien));
    if (zmiana && typeof lica === 'function') { maskaZmiana(); zestawNaScenie(); calosc(); lica(true); }
    if (typeof rysuj === 'function') rysuj();
  }
  if (przyciskMozdzek) przyciskMozdzek.addEventListener('click', () => schowaj(bezMozdzku, !bezPnia));
  if (przyciskPien) przyciskPien.addEventListener('click', () => schowaj(!bezMozdzku, bezPnia));
  // wyłącznik interfejsu chowa suwaki i przekroje; cięcia mózgu w 3D zostają
  const przyciskUi = wezel('.at-interfejs');
  if (przyciskUi) przyciskUi.addEventListener('click', () => {
    const widac = przyciskUi.getAttribute('aria-checked') !== 'true';
    przyciskUi.setAttribute('aria-checked', String(widac));
    const gl = el.closest('.at-glowny');
    (gl || el).classList.toggle('at-bez-ui', !widac);
  });

  let poPelnym = () => {};
  // pełny ekran (jego słowa, 2026-12-12: *We need a fullscreen mode there, to press it and expand the interface*): cały blok Atlasu przez
  // Fullscreen API, a gdzie go nie ma albo odmawia (iPhone), nakładka na całe okno; ten sam przycisk i Esc wracają
  const przyciskPelny = wezel('.at-pelny-ekran'), blokAtlasu = el.closest('.at-widoki');
  if (przyciskPelny && blokAtlasu) {
    const wejdz = blokAtlasu.requestFullscreen || blokAtlasu.webkitRequestFullscreen;
    const wyjdz = document.exitFullscreen || document.webkitExitFullscreen;
    const naEkranie = () => (document.fullscreenElement || document.webkitFullscreenElement) === blokAtlasu;
    let nakladka = false, czeka = 0, uspione = [];
    // reszta strony jest w tym czasie bezwładna, więc Tab i czytnik ekranu zostają w bloku (audyt 2026-12-13: Tab schodził w 28 elementów
    // pod nakładką); stan mówi samo aria-pressed, nazwa przycisku zostaje jedna
    const uspij = (tak) => {
      uspione.forEach((e) => { e.inert = false; }); uspione = [];
      if (!tak) return;
      for (let w = blokAtlasu; w && w !== document.body; w = w.parentElement) for (const b of w.parentElement.children) if (b !== w && !b.inert && b.tagName !== 'SCRIPT') { b.inert = true; uspione.push(b); }
    };
    // przyciski widoku idą w pełnym ekranie do rzędu u góry, w pasek, i wracają na swoje miejsca po wyjściu (jego słowa, 2026-12-13: *In the
    // fullscreen, set every interface button to a single row at the top*)
    const rzadGora = blokAtlasu.querySelector('.at-przyciski');
    // pole wybranych miejsc zostaje po lewej stronie mózgu, jak pole suwaków po prawej (jego słowa, 2026-12-31: *make a box on the left*)
    const PRZ = ['.at-widok', '.at-3d-start', '.at-mozdzek', '.at-pien', '.at-interfejs', '.at-pelny-ekran'].map(wezel).filter(Boolean);
    let domy = [];   // miejsca sprzed wejścia: na telefonie inne niż na komputerze
    const przenies = (tak) => {
      if (!rzadGora || tak === !rzadGora.hidden) return;
      // na telefonie pełny ekran trzyma ten sam układ z zakładkami, a znak wyjścia stoi tam, gdzie wejścia
      if (tak && blokAtlasu.classList.contains('at-tel')) { poPelnym(); return; }
      const fokus = PRZ.includes(document.activeElement) ? document.activeElement : null;
      // poniżej 1000 px pełny ekran stoi w rzędzie pierwszy, także w kolejności klawiatury (audyt 2026-12-13)
      if (tak) { domy = PRZ.map((b) => [b, b.parentNode, [...b.parentNode.childNodes].indexOf(b)]).sort((a, b) => a[2] - b[2]); PRZ.forEach((b) => rzadGora.appendChild(b)); if (matchMedia('(max-width:999px)').matches) rzadGora.prepend(przyciskPelny); else blokAtlasu.appendChild(przyciskPelny); }
      else domy.forEach(([b, dom, n]) => dom.insertBefore(b, dom.childNodes[n] || null));   // od pierwszego miejsca, więc każde następne liczy się na gotowym początku
      rzadGora.hidden = !tak;
      if (fokus) fokus.focus({ preventScroll: true });
      poPelnym(); przewin();
    };
    // rząd szerszy od ekranu przewija się, a znak, że dalej coś stoi, gaśnie na jego końcu
    const przewin = () => {
      if (!rzadGora || rzadGora.hidden) return;
      const za = rzadGora.scrollWidth > rzadGora.clientWidth + 1;
      rzadGora.classList.toggle('at-przewija', za);
      rzadGora.classList.toggle('at-dalej', za && rzadGora.scrollLeft + rzadGora.clientWidth < rzadGora.scrollWidth - 4);
    };
    if (rzadGora) { rzadGora.addEventListener('scroll', przewin, { passive: true }); new ResizeObserver(przewin).observe(rzadGora); }
    // po wyjściu strona stoi tam, gdzie była przed wejściem (audyt 2026-12-30: telefon na boku lądował w źródłach na dole)
    let bylo = 0;
    const wrocDoMiejsca = () => { const y = bylo, w = () => scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(() => { w(); requestAnimationFrame(w); }); setTimeout(w, 120); };
    const pokaz = (tak) => {
      const byl = blokAtlasu.classList.contains('at-pelny');
      przenies(tak);
      blokAtlasu.classList.toggle('at-pelny', tak); blokAtlasu.classList.toggle('at-nakladka', tak && nakladka);
      document.documentElement.classList.toggle('at-bez-przewijania', tak && nakladka);
      przyciskPelny.setAttribute('aria-pressed', String(tak));
      przyciskPelny.dataset.podpis = tak ? 'zamknij pełny ekran' : 'otwórz pełny ekran';
      uspij(tak); dotykSceny(); srodkuj();
      if (byl && !tak) wrocDoMiejsca();
    };
    const naNakladke = (tak) => { clearTimeout(czeka); nakladka = tak; pokaz(tak); };
    przyciskPelny.addEventListener('click', () => {
      if (blokAtlasu.classList.contains('at-pelny')) { if (nakladka) naNakladke(false); else if (wyjdz) wyjdz.call(document); return; }
      bylo = scrollY;
      if (!wejdz) { naNakladke(true); return; }
      // przeglądarka osadzona, która na prośbę nie odpowiada wcale, dostaje nakładkę po pół sekundy (audyt 2026-12-13)
      czeka = setTimeout(() => { if (!naEkranie()) naNakladke(true); }, 500);
      try { const p = wejdz.call(blokAtlasu); if (p && p.catch) p.catch(() => naNakladke(true)); } catch (e) { naNakladke(true); }
    });
    const zmiana = () => { if (naEkranie()) clearTimeout(czeka); if (!nakladka) pokaz(naEkranie()); };
    document.addEventListener('fullscreenchange', zmiana); document.addEventListener('webkitfullscreenchange', zmiana);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nakladka && !e.defaultPrevented) naNakladke(false); });
  }

  const kol = new THREE.Color(), kol2 = new THREE.Color(), ciem = new THREE.Color(CIEMNY), szary = new THREE.Color(SZARY), zloto = new THREE.Color(ZLOTE), blade = new THREE.Color(ZLOTE).lerp(new THREE.Color(SZARY), 0.55), jasny = new THREE.Color('#bdb5a6');
  // sieci punktu, kiedy świeci któraś z nich: miejsce, które świecąca sieć dzieli z inną, świeci kolorem każdej swojej sieci, jak
  // ziarno na rysunkach
  // w widokach Anatomia i MRI barwę ma tylko zaznaczenie, a reszta powierzchni jest jednolita, bo obraz stoi na ścianach cięć
  const swieci = (y) => (stan.tryb === 'drogi' || (widok() && !stan.zaz) ? [] : y && FAM[y - 1].some((k) => stan.lit.has(k)) ? FAM[y - 1] : []);
  const krem = new THREE.Color(KREM);
  // zaznaczone miejsce w Połączeniach: obszar z listy w swoich granicach i po swojej stronie, parcela kliknięta na mózgu cała
  const wZaznaczonym = () => { const q = stan.miejsce; return q && q.typ === 'obszar' ? (k, a) => k >= 0 && (q.str === 2 || stronaPar(k) === q.str) && wprost(A2R[a], q.n) : (k) => stan.ks.has(k); };
  function koloruj() {
    // miejsce, które stoi w polu ze swoją barwą, nie dostaje złota na powierzchni
    const wZest = stan.wPolu, wZaz = wZaznaczonym();
    const pol = stan.tryb === 'polaczenia', sel = stan.parcela, tk = widok();
    ciem.set(tk ? TKANKOWY[tk] : CIEMNY); ziarnaP.visible = !tk;
    // barwa zależy tylko od parceli, struktury albo sieci punktu, więc liczy się raz na każdą z nich, a punkty ją przepisują
    const zrodlo = pol ? vpar : stan.tryb === 'sieci' ? yeo : allen, tab = new Map(), klP = (i) => (pol && vpar ? vpar[i] * 256 + allen[i] : zrodlo ? zrodlo[i] : -1);
    for (let i = 0; i < nv; i++) {
      const kl = klP(i), juz = tab.get(kl);
      if (juz) { vc[i * 3] = juz[0]; vc[i * 3 + 1] = juz[1]; vc[i * 3 + 2] = juz[2]; continue; }
      if (pol) {
        // parcela zaznaczona złotem, reszta w ciepłej bieli tym jaśniejszej, im bliżej jej aktywność idzie z zaznaczoną; bez zaznaczenia
        // ciemna powierzchnia, parcela pod wskaźnikiem jaśniejsza
        const p = vpar ? vpar[i] : -1;
        if (p < 0) kol.copy(ciem);
        else if (sel >= 0) { if (wZaz(p, allen[i])) { if (wZest) kol.copy(ciem); else kol.copy(zloto).lerp(ciem, 0.3); } else kol.copy(ciem).lerp(krem, razem(D, sel, p) * 0.8); }
        else kol.copy(p === stan.hotPar ? szary : ciem);
      } else if (stan.tryb === 'platy') {
        const p = platPola(allen[i]), hp = stan.hot && REG[stan.hot - 1] ? REG[stan.hot - 1][2] : '';
        if (p && ((!stan.plat && !tk && !stan.zestaw.length) || p === stan.plat || p === hp)) kol.set(PLAT_KOL[p]).lerp(ciem, 0.55); else kol.copy(ciem);
      } else if (stan.tryb === 'obszary') {
        const zaz = stan.obszar && trafia(A2R[allen[i]], stan.obszar);
        if (zaz) kol.copy(zloto).lerp(ciem, wprost(A2R[allen[i]], stan.obszar) ? 0.45 : 0.78); else if (stan.hot && trafia(A2R[allen[i]], stan.hot)) kol.copy(szary).lerp(ciem, 0.35); else kol.copy(ciem);
      } else {
        const f = swieci(yeo[i]);
        if (f.length) { kol.set(KOL[f[0]]); if (f.length > 1) kol.lerp(kol2.set(KOL[f[1]]), 0.5); kol.lerp(ciem, 0.55); } else kol.copy(ciem);
      }
      vc[i * 3] = kol.r; vc[i * 3 + 1] = kol.g; vc[i * 3 + 2] = kol.b; tab.set(kl, [kol.r, kol.g, kol.b]);
    }
    geo.getAttribute('color').needsUpdate = true;
    if (tk) return;   // na tkance ziarna nie widać; policzy się przy powrocie do rysunku
    tab.clear(); const dl = {};
    for (let j = 0; j < ng; j++) {
      const i = j * KROK;
      let kl = klP(i);
      if (!pol && stan.tryb === 'sieci') { const n = dl[kl] === undefined ? (dl[kl] = swieci(kl).length) : dl[kl]; kl = kl * 8 + (n ? Math.floor(los1[j] * n) : 0); }
      const juz = tab.get(kl);
      if (juz) { gc[j * 3] = juz[0]; gc[j * 3 + 1] = juz[1]; gc[j * 3 + 2] = juz[2]; continue; }
      if (pol) {
        const p = vpar ? vpar[i] : -1;
        if (p < 0) kol.copy(szary);
        else if (sel >= 0) { if (wZaz(p, allen[i])) kol.copy(wZest ? szary : zloto); else kol.copy(szary).lerp(krem, razem(D, sel, p)); }
        else kol.copy(p === stan.hotPar ? jasny : szary);
      } else if (stan.tryb === 'platy') { const p = platPola(allen[i]), hp = stan.hot && REG[stan.hot - 1] ? REG[stan.hot - 1][2] : ''; if (p && ((!stan.plat && !stan.zestaw.length) || p === stan.plat || p === hp)) kol.set(PLAT_KOL[p]); else kol.copy(szary); }
      else if (stan.tryb === 'obszary') kol.copy(stan.obszar && trafia(A2R[allen[i]], stan.obszar) ? (wprost(A2R[allen[i]], stan.obszar) ? zloto : blade) : stan.hot && trafia(A2R[allen[i]], stan.hot) ? jasny : szary);
      else { const f = swieci(yeo[i]); if (f.length) kol.set(KOL[f[Math.floor(los1[j] * f.length)]]); else kol.copy(szary); }
      gc[j * 3] = kol.r; gc[j * 3 + 1] = kol.g; gc[j * 3 + 2] = kol.b; tab.set(kl, [kol.r, kol.g, kol.b]);
    }
    gg.getAttribute('color').needsUpdate = true;
  }

  // szk: ile mózgu widać, 1 pełny, 0 sam wybór; ściany cięć gasną razem z powierzchnią
  let szk = 1;
  const uSc = { value: 1 };
  let sciGlebia = false;   // blade włókna idą po ścianach cięć, więc ściana musi zasłonić te, które leżą za nią (audyt, 2027-01-01: na pełnej ścianie znikały wszystkie)
  const szkloSciany = (m) => { const pelna = uSc.value >= 1; m.opacity = uSc.value; m.depthWrite = (!pelna || sciGlebia) && uSc.value > 0.5; const a = m.depthWrite ? 0.3 : 0; if (m.alphaTest !== a) { m.alphaTest = a; m.needsUpdate = true; } };
  // przekroje na ścianach cięć: ten sam plaster co w płaskich przekrojach, z ziarnem w trybie Atlasu
  const [NX, NY, NZ] = O.wymiar, k = O.krok, x0 = O.poczatek[0] - k / 2, Wmm = (2 * NX - 1) * k;
  const yTop = O.poczatek[1] + (NY - 0.5) * k, zTop = O.poczatek[2] + (NZ - 0.5) * k, zBot = O.poczatek[2] - k / 2, yBot = O.poczatek[1] - k / 2;
  const plastry = {};
  // istota biała tyłomózgowia (Allen HWM) to i pień, i drzewo móżdżku (ponowny audyt 2026-11-19: przy wyłączonym móżdżku ściana rysowała
  // jego rozgałęzioną istotę białą); pole HWM należy do móżdżku, kiedy przez samą istotę białą najbliżej mu do kory lub jąder móżdżku,
  // a do pnia, kiedy najbliżej do istoty szarej pnia. Konary i komory nie są źródłem, więc podział wypada tam, gdzie konary wchodzą
  // w móżdżek; liczone raz, przy pierwszym wyłączeniu
  let MASKA_HWM = null;
  function bialaMozdzku() {
    if (MASKA_HWM) return MASKA_HWM;
    const [nx, ny, nz] = O.wymiar, NV = nx * ny * nz, fA = 2 * NV;
    const HWM = NAZWY.indexOf('istota biała tyłomózgowia');
    const kto = new Int8Array(NV), q = new Int32Array(NV);
    let h = 0, t = 0;
    for (let i = 0; i < NV; i++) {
      const a = vol[fA + i];
      if (!a || a === HWM || RODZAJ[a] === 'komora' || /^konar/.test(NAZWY[a] || '')) continue;
      kto[i] = wMozdzku(a) ? 1 : 2; q[t++] = i;
    }
    const kroki = [1, -1, nx, -nx, nx * nz, -nx * nz];
    while (h < t) {
      const i = q[h++], xi = i % nx;
      for (const d of kroki) {
        if ((d === 1 && xi === nx - 1) || (d === -1 && xi === 0)) continue;
        const n = i + d;
        if (n < 0 || n >= NV || kto[n] || vol[fA + n] !== HWM) continue;
        kto[n] = kto[i]; q[t++] = n;
      }
    }
    MASKA_HWM = new Uint8Array(NV);
    // 1 istota biała móżdżku, 2 istota biała pnia
    for (let i = 0; i < NV; i++) if (kto[i] && vol[fA + i] === HWM) MASKA_HWM[i] = kto[i];
    return MASKA_HWM;
  }
  const widok = () => siatka.dataset.widok || '';
  // obrysy zestawu na ścianie cięcia, każde miejsce w swojej barwie, jak w płaskich przekrojach
  const coZestawu = (A, Y, B, PAR, p, mm) => (stan.droga && !stan.zestaw.some((q) => q.w.d === stan.droga) ? [{ widac: true, w: { typ: 'droga', d: stan.droga }, kolor: ZLOTE }] : []).concat(stan.zestaw).filter((q) => q.widac && (q.w.typ !== 'droga' || droga(q.w.d))).map(({ w, kolor }) => {
    if (w.typ === 'droga') return [wDrodze(w.d, O, p, mm), kolor];
    const kora = (i) => B.v[i] < 128 && RODZAJ[A.v[i]] === 'kora';
    return [w.typ === 'siec' ? (i) => kora(i) && Y.v[i] && FAM[Y.v[i] - 1].includes(w.kody[0]) : w.typ === 'plat' ? (i) => kora(i) && platPola(A.v[i]) === w.p : w.typ === 'obszar' ? (i) => A.v[i] && wprost(A2R[A.v[i]], w.n) && (w.str === undefined || w.str === 2 || (PAR && PAR[i] && stronaPar(PAR[i] - 1) === w.str)) : (i) => PAR && (w.ks ? w.ks.includes(PAR[i] - 1) : PAR[i] - 1 === w.k), kolor];
  });
  const kreslZestaw = (g, W, H, A, Y, B, PAR, p, mm) => {
    g.lineJoin = g.lineCap = 'round';
    for (const [jest, kolor] of coZestawu(A, Y, B, PAR, p, mm)) {
      const f = gladka(jest, W, H); if (!f) continue;
      const d = new Path2D(kontur(f, W, H, 0.5)); g.strokeStyle = 'rgba(14,13,11,.6)'; g.lineWidth = 6 / 8; g.stroke(d); g.strokeStyle = kolor; g.lineWidth = 2.6 / 8; g.stroke(d);
    }
  };
  function obraz(p, mm, id, tk = widok()) {
    const T = plaster(vol, O, 0, p, mm), B = plaster(vol, O, 1, p, mm), A = plaster(vol, O, 2, p, mm), Y = plaster(vol, O, 3, p, mm);
    // ściana przy linii środkowej bierze parcele półkuli, którą cięcie zostawia: cięcie od lewej zostawia prawą (przegląd 2026-12-15)
    const PAR = D ? plasterParcel(D, O, p, mm, id === 'x0' ? 1 : id === 'x1' ? 0 : undefined).v.slice() : null;
    // ściany cięć idą za wyłącznikiem móżdżku (audyt 2026-11-19: po cięciu od tyłu ściana rysowała plaster móżdżku z całej objętości, a
    // wskaźnik nazywał na niej część boczną półkuli): pola grupy CB i przylegająca do nich tkanka bez etykiety znikają z obrazu i ze
    // wskazania; płaskie przekroje zostają całe, bo móżdżek niczego w nich nie zasłania
    // ściany idą też za wyłącznikiem pnia (2026-12-12), tym samym sposobem
    if (bezMozdzku || bezPnia) {
      const kolejka = [];
      const zgas = (i) => { T.v[i] = 0; B.v[i] = 0; A.v[i] = 0; Y.v[i] = 0; if (PAR) PAR[i] = 0; kolejka.push(i); };
      const M = plaster(bialaMozdzku(), O, 0, p, mm).v;
      for (let i = 0; i < T.v.length; i++) if ((bezMozdzku && (wMozdzku(A.v[i]) || M[i] === 1)) || (bezPnia && (wPniuLico(A.v[i]) || M[i] === 2))) zgas(i);
      // drobiny tkanki i istoty białej bez etykiety, które płyn odcina od schowanych pól, schodzą do czterech pól od nich (render 2026-12-13:
      // ich obrysy wisiały na ścianie pod międzymózgowiem)
      const zg = new Uint8Array(T.v.length);
      for (const i of kolejka) zg[i] = 1;
      for (const i of kolejka.slice()) {
        const x = i % T.W, y = (i / T.W) | 0;
        for (let dy = -4; dy <= 4; dy++) for (let dx = Math.abs(dy) - 4; dx <= 4 - Math.abs(dy); dx++) {
          const xx = x + dx, yy = y + dy, n = yy * T.W + xx;
          if (xx >= 0 && yy >= 0 && xx < T.W && yy < T.H && !zg[n] && !A.v[n] && (T.v[n] || B.v[n])) { zg[n] = 1; zgas(n); }
        }
      }
      while (kolejka.length) {
        const i = kolejka.pop(), x = i % T.W, y = (i / T.W) | 0;
        zg[i] = 1;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const xx = x + dx, yy = y + dy, n = yy * T.W + xx;
          if (xx >= 0 && yy >= 0 && xx < T.W && yy < T.H && !A.v[n] && T.v[n] > 127) zgas(n);
        }
      }
      // kawałek rysowanej tkanki krótszy niż 25 pól, odcięty od reszty i leżący do sześciu pól od schowanych, schodzi z nimi; struktura,
      // która zostaje, jest częścią większej całości (ciało suteczkowate przy podwzgórzu)
      const W = T.W, H = T.H, blisko6 = new Uint8Array(W * H), kaw = new Int32Array(W * H).fill(-1), stos = [];
      for (let i = 0; i < W * H; i++) if (zg[i]) { const x = i % W, y = (i / W) | 0; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H) blisko6[yy * W + xx] = 1; } }
      const rys = (i) => T.v[i] > 127 || B.v[i] > 127 || A.v[i] > 0;
      for (let s = 0; s < W * H; s++) {
        if (kaw[s] >= 0 || !blisko6[s] || !rys(s)) continue;
        const czl = [s]; kaw[s] = s; stos.push(s); let duzy = false;
        while (stos.length) {
          const i = stos.pop(), x = i % W, y = (i / W) | 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const xx = x + dx, yy = y + dy, n = yy * W + xx;
            if (xx < 0 || yy < 0 || xx >= W || yy >= H || kaw[n] >= 0 || !rys(n)) continue;
            kaw[n] = s; stos.push(n);
            if (!duzy) czl.push(n);
            if (czl.length >= 25 || !blisko6[n]) duzy = true;
          }
        }
        if (!duzy) for (const i of czl) { T.v[i] = 0; B.v[i] = 0; A.v[i] = 0; Y.v[i] = 0; if (PAR) PAR[i] = 0; }
      }
    }
    plastry[id] = { T, B, A, Y, PAR };
    // ściana tkanki w ruchu ma połowę gęstości, bo i tak stoi na niej obraz z objętości co 1,5 mm; pełna wraca, kiedy cięcie stanie
    const S = tk && wRuchu ? 4 : 8, cv = plotno(id + tk + S, T.W * S, T.H * S), g = cv.getContext('2d');
    // komory też są ścianą: przez dziurę w ścianie widać było od środka ścianę komory na powierzchni 3D, a każdy jej punkt nosi strukturę,
    // której dotyka, więc zaznaczone jądro przy komorze (jądro łożyskowe prążka krańcowego) świeciło plamami za liniami przekroju (jego
    // zrzut, 2026-11-16: *it marks strange structures and they are on top of each other*)
    // brzeg komory bez etykiety komory (pole tkanki poniżej progu w promieniu 2 pól od komory) też zamyka ścianę (przegląd 2026-11-16:
    // 481 takich pól zostawało przezroczystych)
    const K = new Uint8Array(T.v.length);
    for (let i = 0; i < T.v.length; i++) {
      if (RODZAJ[A.v[i]] !== 'komora') continue;
      const x = i % T.W, y = (i / T.W) | 0;
      // pole w środku komory nic nie dokłada do brzegu, który postawili sąsiedzi
      if (x && y && x < T.W - 1 && y < T.H - 1 && RODZAJ[A.v[i - 1]] === 'komora' && RODZAJ[A.v[i + 1]] === 'komora' && RODZAJ[A.v[i - T.W]] === 'komora' && RODZAJ[A.v[i + T.W]] === 'komora') { K[i] = 1; continue; }
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < T.W && yy < T.H) K[yy * T.W + xx] = 1; }
    }
    // płyn zamknięty w przekroju, którego nie sięga pole spoza mózgu, też zamyka ścianę, w swoim kształcie (przegląd 2026-12-15: przy x = −30
    // płyn rogu skroniowego bez etykiety komory zostawiał dziurę do wnętrza modelu)
    {
      const W = T.W, H = T.H, zew = new Uint8Array(W * H), st = [];
      const pusty = (i) => T.v[i] <= 127 && RODZAJ[A.v[i]] !== 'komora' && !K[i];
      for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { const i = y * W + x; if (!zew[i] && pusty(i)) { zew[i] = 1; st.push(i); } }
      for (let y = 0; y < H; y++) for (const x of [0, W - 1]) { const i = y * W + x; if (!zew[i] && pusty(i)) { zew[i] = 1; st.push(i); } }
      while (st.length) {
        const i = st.pop(), x = i % W, y = (i / W) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy, n = yy * W + xx; if (xx >= 0 && yy >= 0 && xx < W && yy < H && !zew[n] && pusty(n)) { zew[n] = 1; st.push(n); } }
      }
      for (let i = 0; i < W * H; i++) if (!zew[i] && pusty(i)) K[i] = 1;
    }
    plastry[id].K = K;
    // ramka ściany obejmuje tkankę przekroju, a nie całą ramkę objętości (przegląd 2026-11-16: przy 1920 px złota ramka szła przez
    // przekrój w kolumnie i urywała się na dole sceny); tkanka to pole ze strukturą Allena albo siecią, z polem zapasu z każdej strony
    let c0 = T.W, c1 = -1, r0 = T.H, r1 = -1;
    for (let i = 0; i < T.v.length; i++) if (A.v[i] || Y.v[i]) { const x = i % T.W, y = (i / T.W) | 0; if (x < c0) c0 = x; if (x > c1) c1 = x; if (y < r0) r0 = y; if (y > r1) r1 = y; }
    plastry[id].bb = c1 < 0 ? null : [Math.max(0, c0 - 1) / T.W, Math.min(T.W, c1 + 2) / T.W, 1 - Math.min(T.H, r1 + 2) / T.H, 1 - Math.max(0, r0 - 1) / T.H];
    if (tk) {
      // brzeg ściany zostaje brzegiem mózgu Atlasu, a etykiety, obrys i wskazanie idą na własną anatomię obrazu, jak w płaskich przekrojach
      const mapa = mapaPlastra(tk, O, p, mm, id === 'x0', vol), B2 = zMapy(vol, O, 1, mapa), A2 = zMapy(vol, O, 2, mapa), Y2 = zMapy(vol, O, 3, mapa), P2 = D ? parceleZMapy(D, indeks, mapa) : null;
      for (let i = 0; i < A2.v.length; i++) {
        const kom = RODZAJ[A2.v[i]] === 'komora', schowane = (bezMozdzku || bezPnia) && T.v[i] <= 127 && !K[i];
        if (schowane || (mapa.szklo[i] && !kom)) { A2.v[i] = 0; Y2.v[i] = 0; if (P2) P2[i] = 0; }
      }
      plastry[id] = Object.assign(plastry[id], { B: B2, A: A2, Y: Y2, PAR: P2 });
      polozTkanke(g, tk, { T, A: A2, Y: Y2, B: B2, PAR: P2, K, A0: A }, p, mm, id, S);
      return tekstura(cv, id + tk + S);
    }
    for (let i = 0; i < T.v.length; i++) {
      const kom = T.v[i] <= 127 && (RODZAJ[A.v[i]] === 'komora' || K[i]);
      if (T.v[i] > 127 || kom) { g.fillStyle = kom ? '#100e0b' : '#1b1813'; g.fillRect((i % T.W) * S, Math.floor(i / T.W) * S, S + 1, S + 1); }
    }
    let s2 = 11; const wZaz = wZaznaczonym();
    const l2 = () => ((s2 = (s2 * 16807) % 2147483647) / 2147483647);
    for (let yy = 1.75; yy < T.H * S; yy += 3.5) for (let xx = 1.75; xx < T.W * S; xx += 3.5) {
      const i = Math.floor(yy / S) * T.W + Math.floor(xx / S), a = A.v[i], rodz = RODZAJ[a];
      const komZ = rodz === 'komora' && stan.tryb === 'obszary' && stan.obszar && trafia(A2R[a], stan.obszar);
      if (T.v[i] <= 127 && !komZ) continue;
      let c = null;
      if (stan.tryb === 'polaczenia') {
        // jak w płaskich przekrojach: parcela zaznaczona złotem, reszta w barwie aktywności razem, partnerów włókien obrysowuje biała linia
        const pk = PAR ? PAR[i] - 1 : -1, sel = stan.parcela;
        if (pk < 0) continue;
        if (sel >= 0) c = wZaz(pk, a) ? ZLOTE : RAZEM[Math.round(razem(D, sel, pk) * (RAZEM.length - 1))];
        else c = pk === stan.hotPar ? 'rgba(226,221,212,0.42)' : SZARY;
      } else if (stan.tryb === 'platy') {
        const r = rodz === 'komora' ? 0 : A2R[a];
        if (!r || r === BIALA || JAK[r] === BIALA) continue;
        const pp = REG[r - 1] ? REG[r - 1][2] : '';
        c = pp ? ((!stan.plat && !stan.zestaw.length) || pp === stan.plat ? PLAT_KOL[pp] : SZARY) : 'rgba(226,221,212,0.18)';
      } else if (stan.tryb === 'obszary') {
        const r = rodz === 'komora' && !komZ ? 0 : A2R[a], zaz = stan.obszar && trafia(r, stan.obszar);
        if (!r || ((r === BIALA || JAK[r] === BIALA) && !zaz)) continue;
        c = zaz ? (wprost(r, stan.obszar) ? ZLOTE : 'rgba(240,192,96,0.4)') : 'rgba(226,221,212,0.18)';
      } else {
        if (B.v[i] >= 128 || rodz !== 'kora') continue;
        const f = swieci(Y.v[i]);
        c = f.length ? KOL[f[Math.floor(l2() * f.length)]] : SZARY;
      }
      g.fillStyle = c;
      g.beginPath(); g.arc(xx + (l2() - 0.5) * 1.2, yy + (l2() - 0.5) * 1.2, 1.3, 0, 6.283); g.fill();
    }
    let d = kontur(T.v, T.W, T.H, 127.5) + kontur(B.v, T.W, T.H, 127.5);
    const bb = new Map();
    for (let y = 0; y < T.H; y++) for (let x = 0; x < T.W; x++) {
      const a = A.v[y * T.W + x];
      if (!a || (RODZAJ[a] !== 'gleb' && RODZAJ[a] !== 'komora')) continue;
      const b = bb.get(a) || [x, y, x, y];
      bb.set(a, [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]);
    }
    for (const [a, [ax, ay, bx, by]] of bb) {
      const f = new Float32Array(T.v.length), X0 = Math.max(0, ax - 2), Y0 = Math.max(0, ay - 2), X1 = Math.min(T.W - 1, bx + 2), Y1 = Math.min(T.H - 1, by + 2);
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        let s = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && xx >= 0 && yy < T.H && xx < T.W && A.v[yy * T.W + xx] === a) s++; }
        f[y * T.W + x] = s / 9;
      }
      d += kontur(f, T.W, T.H, 0.5, X0, Y0, X1, Y1);
    }
    g.setTransform(S, 0, 0, S, 0, 0); g.strokeStyle = 'rgba(226,221,212,.7)'; g.lineWidth = 1.3 / S; g.stroke(new Path2D(d));
    if (stan.tryb === 'polaczenia' && stan.parcela >= 0 && PAR && partnerzyZaz) {
      const m = new Float32Array(PAR.length);
      for (let i = 0; i < PAR.length; i++) m[i] = PAR[i] && partnerzyZaz.has(PAR[i] - 1) && !wZaz(PAR[i] - 1, A.v[i]) ? 1 : 0;
      g.strokeStyle = BIALE; g.lineWidth = 1.6 / S; g.stroke(new Path2D(kontur(m, T.W, T.H, 0.5)));
    }
    if (stan.zestaw.length || stan.droga) kreslZestaw(g, T.W, T.H, A, Y, B, PAR, p, mm);
    return tekstura(cv, id + tk + S);
  }
  // każda ściana ma jedno płótno i jedną teksturę, które rysuje od nowa, kiedy cięcie się rusza; nowe na każdą klatkę karta zakładała od zera
  const plotna = {}, tekstury = {};
  function plotno(kl, w, h) {
    const cv = plotna[kl] || (plotna[kl] = document.createElement('canvas'));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    else { const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); }
    return cv;
  }
  function tekstura(cv, kl) {
    const tx = tekstury[kl] || (tekstury[kl] = new THREE.CanvasTexture(cv)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.needsUpdate = true; return tx;
  }
  // ściana cięcia w widokach Anatomia i MRI: obraz tkanki przycięty do mózgu, na nim obrys zaznaczenia, jak w płaskich przekrojach. Skan
  // idzie po brzeg mózgu, bez czaszki; mózg z BigBrain ma własne zakręty, więc dostaje 3 mm zapasu, chyba że móżdżek albo pień są schowane
  function polozTkanke(g, tk, { T, A, Y, B, PAR, K, A0 }, p, mm, id, S) {
    const W = T.W, H = T.H, mk = S / k;
    // brzeg mózgu liczony cztery razy gęściej niż pole objętości, bo w jej polach co 1,5 mm szedł schodkami; ciemne tło zamyka ścianę tam,
    // gdzie obraz ma bruzdę albo komorę
    const zapas = tk === 'anatomia' && !bezMozdzku && !bezPnia ? 2 : 0, R = S / 2, w4 = W * R, h4 = H * R, pelne = new Uint8Array(W * H), pol = new Float32Array(W * H);
    const jest = new Uint8Array(W * H);
    for (let i = 0; i < jest.length; i++) if (T.v[i] > 127 || K[i] || RODZAJ[A0.v[i]] === 'komora') jest[i] = 1;
    for (let i = 0; i < pelne.length; i++) if (jest[i]) {
      const x = i % W, y = (i / W) | 0;
      // pole otoczone pełnymi nie sięga zapasem dalej niż jego sąsiedzi
      if (x && y && x < W - 1 && y < H - 1 && jest[i - 1] && jest[i + 1] && jest[i - W] && jest[i + W]) { pelne[i] = 1; continue; }
      for (let dy = -zapas; dy <= zapas; dy++) for (let dx = -zapas; dx <= zapas; dx++) { const xx = x + dx, yy = y + dy; if (dx * dx + dy * dy <= zapas * zapas + 1 && xx >= 0 && yy >= 0 && xx < W && yy < H) pelne[yy * W + xx] = 1; }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (x && y && x < W - 1 && y < H - 1) { pol[i] = (pelne[i - W - 1] + pelne[i - W] + pelne[i - W + 1] + pelne[i - 1] + pelne[i] + pelne[i + 1] + pelne[i + W - 1] + pelne[i + W] + pelne[i + W + 1]) / 9; continue; }
      let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H) { s += pelne[yy * W + xx]; n++; } } pol[y * W + x] = s / n; }
    const m = plotno('maska' + p + S, w4, h4), mg = m.getContext('2d'), im = mg.createImageData(w4, h4), d32 = new Uint32Array(im.data.buffer), PELNA = 0xff0c1012;
    // środek i pustka to jedna wartość; dokładnie liczy się tylko brzeg
    for (let y = 0; y < h4; y++) for (let x = 0; x < w4; x++) {
      const u = Math.max(0, Math.min(W - 1.001, (x + 0.5) / R - 0.5)), v = Math.max(0, Math.min(H - 1.001, (y + 0.5) / R - 0.5)), a = u | 0, b = v | 0, fu = u - a, fv = v - b, j = b * W + a, i = (y * w4 + x) * 4;
      const suma = pol[j] + pol[j + 1] + pol[j + W] + pol[j + W + 1];
      if (suma === 0) continue;
      if (suma === 4) { d32[y * w4 + x] = PELNA; continue; }
      const f = (pol[j] * (1 - fu) + pol[j + 1] * fu) * (1 - fv) + (pol[j + W] * (1 - fu) + pol[j + W + 1] * fu) * fv;
      im.data[i] = 18; im.data[i + 1] = 16; im.data[i + 2] = 12; im.data[i + 3] = Math.max(0, Math.min(255, (f - 0.42) * 1600));
    }
    mg.putImageData(im, 0, 0);
    g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, W * S, H * S);
    const o = obrazTkanki(tk, p, mm, id + tk, () => { if (widok() === tk) { postawLico(id[0], Number(id[1]), true); rysuj(); } }, id === 'x0');
    if (o) {
      const warstwa = plotno('warstwa' + p + S, W * S, H * S);
      const h = warstwa.getContext('2d'), ram = ramaTkanki(tk, p, O);
      h.imageSmoothingQuality = 'high'; h.drawImage(o.im, ram[0] * mk, ram[1] * mk, ram[2] * mk, ram[3] * mk);
      h.globalCompositeOperation = 'destination-in'; h.drawImage(m, 0, 0, W * S, H * S);
      g.drawImage(warstwa, 0, 0);
    }
    const co = [], kora = (i) => B.v[i] < 128 && RODZAJ[A.v[i]] === 'kora', wZaz = wZaznaczonym();
    if (stan.tryb === 'polaczenia') { if (PAR && stan.parcela >= 0) co.push([(i) => wZaz(PAR[i] - 1, A.v[i]), ZLOTE]); }
    else if (stan.tryb === 'platy') { if (stan.plat) co.push([(i) => kora(i) && platPola(A.v[i]) === stan.plat, PLAT_KOL[stan.plat]]); }
    else if (stan.tryb === 'obszary') { if (stan.obszar) co.push([(i) => A.v[i] && wprost(A2R[A.v[i]], stan.obszar), ZLOTE]); }
    else if (stan.zaz && stan.tryb === 'sieci') stan.lit.forEach((kod) => co.push([(i) => kora(i) && Y.v[i] && FAM[Y.v[i] - 1].includes(kod), KOL[kod]]));
    g.save(); g.setTransform(S, 0, 0, S, 0, 0); g.lineJoin = g.lineCap = 'round';
    for (const [jest, kolor] of co) {
      const f = gladka(jest, W, H);
      if (!f) continue;
      const d = new Path2D(kontur(f, W, H, 0.5));
      g.strokeStyle = 'rgba(14,13,11,.6)'; g.lineWidth = 6 / 8; g.stroke(d);
      g.strokeStyle = kolor; g.lineWidth = 2.6 / 8; g.stroke(d);
    }
    if (stan.tryb === 'polaczenia' && stan.parcela >= 0 && PAR && partnerzyZaz) {
      const f = gladka((i) => PAR[i] && partnerzyZaz.has(PAR[i] - 1) && !wZaz(PAR[i] - 1, A.v[i]), W, H);
      if (f) { const d = new Path2D(kontur(f, W, H, 0.5)); g.strokeStyle = 'rgba(14,13,11,.6)'; g.lineWidth = 6 / 8; g.stroke(d); g.strokeStyle = BIALE; g.lineWidth = 2.6 / 8; g.stroke(d); }
    }
    kreslZestaw(g, W, H, A, Y, B, PAR, p, mm);
    g.restore();
  }
  // ściana cięcia: przekrój w miejscu gałki, na szerokość tego, co z mózgu zostało na dwóch pozostałych osiach; obraz ściany liczy się
  // na nowo tylko wtedy, kiedy jej gałka się ruszyła albo zmieniło się zaznaczenie, a ruch innej osi przycina tylko jej ramę
  const lico = {};
  let wRuchu = false, ruchT = 0, stanie = 0;
  // materiał szyby i ściany zostaje na stałe: wyrzucony z ostatnią szybą zabierał ze sobą shader, a karta kompilowała go od nowa w każdej
  // klatce ciągnięcia, połowę czasu cięcia
  const tafle = {}, sciany = {};
  // cięcia, które trafiają w to samo pole objętości i ten sam milimetr obrazu, mają ten sam obraz; przy linii środkowej liczy się każde miejsce
  const kluczSciany = (os, v) => (os === 'x' && Math.abs(v) < 2 ? 'm' + v : Math.sign(v) + ':' + Math.round(((os === 'x' ? -Math.abs(v) : v) - O.poczatek[os === 'x' ? 0 : os === 'y' ? 1 : 2]) / k) + ':' + (widok() ? Math.round(v) : ''));
  // tafla: cięcie to szyba, a gałka jest jej uchwytem. Szyba wystaje 5 mm za mózg, jaśnieje na brzegu i niesie jeden skośny odblask
  const TAFLA = 7;
  let jasna = '';   // szyba pod wskaźnikiem albo w ręce
  const uSzyb = { value: 1 };
  const taflaMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uSz: uSzyb, uH: { value: 0 }, uR: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vU; uniform vec2 uR; uniform float uH; uniform float uSz; void main(){ vec2 q = abs(vU - 0.5) * uR; vec2 h = uR * 0.5 - 7.0; float d = length(max(q - h, 0.0)) - 7.0; if (d > 0.0) discard; float brzeg = smoothstep(-2.6, -0.2, d), wnetrze = smoothstep(-12.0, 0.0, d); float s = vU.x * uR.x * 0.8 + vU.y * uR.y; float odbl = smoothstep(26.0, 0.0, abs(s - uR.y * 1.15)) * 0.05 + smoothstep(5.0, 0.0, abs(s - uR.y * 1.15 - 36.0)) * 0.04; vec3 c = mix(vec3(0.93, 0.95, 1.0), vec3(1.0, 0.85, 0.55), brzeg * (1.0 - vU.y) * 0.9); float a = brzeg * (0.34 + 0.4 * vU.y + 0.12 * uH) + wnetrze * 0.06 + odbl; vec2 g = abs(vec2((vU.x - 0.5) * uR.x, (1.0 - vU.y) * uR.y - 3.4)); float uchwyt = smoothstep(1.7 + 0.5 * uH, 0.9 + 0.5 * uH, length(vec2(max(g.x - 11.0, 0.0), g.y))); gl_FragColor = vec4(mix(c, vec3(1.0, 0.85, 0.53), uchwyt), max(a, uchwyt) * uSz); }' });
  const PRZEKROJ = { x: 'strzalkowy', y: 'czolowy', z: 'poziomy' };
  const usunLico = (id, zTeksturą) => {
    const L = lico[id];
    if (!L) return;
    scene.remove(L.m, L.r); L.m.geometry.dispose(); L.r.geometry.dispose();
    if (zTeksturą) delete lico[id];
  };
  function postawLico(os, j, sila) {
    const id = os + j, v = P[os][j], L = lico[id];
    if (!tnie(os, j)) { usunLico(id, true); return; }
    const kl = kluczSciany(os, v), nowa = !L || sila || L.kl !== kl || (L.niska && !wRuchu);
    let tx;
    if (!nowa) ({ tx } = L);
    else tx = obraz(PRZEKROJ[os], v, id);
    if (L) { usunLico(id, nowa); }
    let xa = Math.max(P.x[0], x0), xb = Math.min(P.x[1], x0 + Wmm), ya = Math.max(P.y[0], yBot), yb = Math.min(P.y[1], yTop), za = Math.max(P.z[0], zBot), zb = Math.min(P.z[1], zTop);
    const bb = plastry[id] && plastry[id].bb, Dy = yTop - yBot, Dz = zTop - zBot;
    if (bb) {
      const [u0, u1, v0, v1] = bb;
      if (os !== 'x') { xa = Math.max(xa, x0 + u0 * Wmm); xb = Math.min(xb, x0 + u1 * Wmm); }
      else { ya = Math.max(ya, yTop - u1 * Dy); yb = Math.min(yb, yTop - u0 * Dy); }
      if (os === 'z') { ya = Math.max(ya, yBot + v0 * Dy); yb = Math.min(yb, yBot + v1 * Dy); }
      else { za = Math.max(za, zBot + v0 * Dz); zb = Math.min(zb, zBot + v1 * Dz); }
    }
    if (xa >= xb || ya >= yb || za >= zb) { delete lico[id]; return; }
    const ux = (x) => (x - x0) / Wmm, vy = (y) => (y - yBot) / (yTop - yBot), vz = (z) => (z - zBot) / (zTop - zBot), uy = (y) => (yTop - y) / (yTop - yBot);
    let Pp, U;
    // poziomy: obraz od przodu mózgu w tył; czołowy: od góry w dół; strzałkowy: od przodu w tył i od góry w dół, przód po lewej
    if (os === 'z') { Pp = [xa, ya, v, xb, ya, v, xb, yb, v, xa, yb, v]; U = [ux(xa), vy(ya), ux(xb), vy(ya), ux(xb), vy(yb), ux(xa), vy(yb)]; }
    else if (os === 'y') { Pp = [xa, v, za, xb, v, za, xb, v, zb, xa, v, zb]; U = [ux(xa), vz(za), ux(xb), vz(za), ux(xb), vz(zb), ux(xa), vz(zb)]; }
    else { Pp = [v, ya, za, v, yb, za, v, yb, zb, v, ya, zb]; U = [uy(ya), vz(za), uy(yb), vz(za), uy(yb), vz(zb), uy(ya), vz(zb)]; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const niska = nowa ? !!widok() && wRuchu : L.niska, mat1 = sciany[id] || (sciany[id] = new THREE.MeshBasicMaterial({ fog: false, map: tx, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    mat1.map = tx; szkloSciany(mat1);
    const m = new THREE.Mesh(g, mat1);
    m.userData.id = id;
    const e = 0.15 * (j ? 1 : -1), E = TAFLA, tg = new THREE.BufferGeometry();
    const Tp = os === 'z' ? [xa - E, ya - E, v + e, xb + E, ya - E, v + e, xb + E, yb + E, v + e, xa - E, yb + E, v + e] : os === 'y' ? [xa - E, v + e, za - E, xb + E, v + e, za - E, xb + E, v + e, zb + E, xa - E, v + e, zb + E] : [v + e, ya - E, za - E, v + e, yb + E, za - E, v + e, yb + E, zb + E, v + e, ya - E, zb + E];
    tg.setAttribute('position', new THREE.Float32BufferAttribute(Tp, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); tg.setIndex([0, 1, 2, 0, 2, 3]);
    const r = new THREE.Mesh(tg, tafle[id] || (tafle[id] = taflaMat())); r.renderOrder = 5;
    r.userData.id = id; r.material.uniforms.uH.value = jasna === id ? 1 : 0;
    r.material.uniforms.uR.value.set((os === 'x' ? yb - ya : xb - xa) + 2 * E, (os === 'z' ? yb - ya : zb - za) + 2 * E);
    m.renderOrder = szk < 1 ? 1 : 0;
    scene.add(m, r);
    lico[id] = { m, r, tx, kl, niska, mm: v, ramy: os === 'x' ? [[v, ya, za], [v, yb, zb]] : os === 'y' ? [[xa, v, za], [xb, v, zb]] : [[xa, ya, v], [xb, yb, v]] };
  }

  let czeka = 0;
  let nazwyP = null, podpisyP = null, podpisyS = null;
  // ściany liczą się tuż przed rysowaniem, w tej samej klatce, więc szyba i jej obraz ruszają się razem
  let licaCzeka = false;
  const rysuj = () => { if (czeka) return; czeka = requestAnimationFrame(() => { czeka = 0; if (licaCzeka) { licaCzeka = false; lica(false); } tloDali(); srodek.rysuj(widok(), mgla, P); renderer.render(scene, camera); if (nazwyP) nazwyP(); if (podpisyP) podpisyP(); if (podpisyS) podpisyS(); }); };
  // widok startowy mieści mózg w ramce: odległość kamery liczona z szerokości i wysokości ramki, póki czytelnik nie ruszył mózgu
  let ruszony = false, tObrot = 0;
  controls.addEventListener('start', () => { ruszony = true; clearTimeout(tObrot); });
  controls.addEventListener('start', () => { ruszyl = true; });
  controls.addEventListener('end', () => siatka.dispatchEvent(new CustomEvent('atlas-kadr')));
  const kierunek = camera.position.clone().sub(controls.target).normalize();
  // strona, na którą mózg patrzy sam z siebie: widok startowy albo strona zaznaczenia
  let patrzy = kierunek;
  // kierunek otwarcia i jego przybliżenie są zdjęte z jego zrzutu (2026-12-30, *make it open like this, exactly*; kąt 71,3° od lewej, 12,3°
  // w górę, zgodność do piksela): mózg stoi obrócony ku przodowi, a odległość i środek liczą się dalej od strony UKOS, jak w chwili zrzutu
  const UKOS = new THREE.Vector3(-318, 339, 121).normalize();
  // bliższy kadr trzyma się, póki stoją oba cięcia otwarcia. Kiedy któreś zejdzie, na przykład po wyborze obszaru, mózg wraca do rozmiaru,
  // w którym mieści się cały (przegląd 2026-12-30: kadr połowy mózgu był dla całego za ciasny). Przybliżenie zrobione ręką zostaje
  let bliski = zPrzodu, oba = false, dStart = 0;
  const sprawdzKadr = (T) => {
    const dwa = T.x.some(Boolean) && T.y.some(Boolean);
    if (dwa) { oba = true; return; }
    if (!bliski || !oba) return;
    bliski = oba = false;
    const v = camera.position.clone().sub(controls.target), d = v.length();
    if (!ruszony) obroc(patrzy, false); else if (d > dStart * 0.97) obroc(v.normalize(), false);
  };
  // tory stoją przy mózgu z widoku startowego, a obrócony mózg bywa wyższy, więc mieści się między nimi (audyt 2026-12-26: w oknie o szerokości
  // 700 px płat potyliczny wychodził na oba tory)
  let tory = null;
  const ujmij = (w, h) => {
    let [pg, pp, pd, pl] = pas();
    if (!pg) [pg, pp, pd, pl] = pole();
    if (tory && patrzy !== kierunek) { pg = Math.max(pg, tory[0] + 4); pd = Math.max(pd, h - tory[1] + 4); }
    wpasuj(w, h, pg, pp, pd, pl);
  };
  function wymiar() {
    const w = scena.clientWidth, h = scena.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
    // obrót palcem idzie za wysokością sceny (OrbitControls liczy pełny obrót na jej wysokość), więc na niskiej scenie telefonu ten sam
    // ruch palca obraca mózg tyle, ile ruch myszy na komputerze (jego słowa, 2026-11-13: *the navigation is somewhat off*)
    const [pg, pp, pd, pl] = pas(), poz = innerWidth > innerHeight;   // okno, nie scena: w pełnym ekranie scena jest wyższa niż szersza i obrócony mózg wracał do widoku startowego (student, 2027-01-01)
    controls.rotateSpeed = pg ? Math.min(1, (h - pg - pd) / 600) : 1;
    // obrót telefonu stawia mózg od nowa w widoku startowym nowej ramki: przybliżenie z pionu urywało go w poziomie
    if (pg && bylPoz !== null && poz !== bylPoz && ruszony && !kadrStoi) { ruszony = false; zamknij(); }
    bylPoz = poz;
    // nowa ramka, na przykład po pełnym ekranie, bierze obrócony mózg na swój środek (przegląd 2026-12-31: zostawał z boku, pod polem wybranych)
    if (ruszony && !kadrStoi && bylaR && Math.hypot(w - bylaR[0], h - bylaR[1]) > 60) srodkuj();
    bylaR = [w, h];
    if (!ruszony) {
      // na komputerze scena ma całą szerokość strony, a mózg mieści się w polu od lewego brzegu strony do kolumny przekrojów
      ujmij(w, h);
      controls.update(); if (patrzy === kierunek) { controls.saveState(); if (bliski) dStart = camera.position.distanceTo(controls.target); }
    }
    rysuj();
  }
  let bylPoz = null, bylaR = null, tSrodek = 0;
  // liczy się po chwili, kiedy menu, pole i przekroje stoją już w nowym układzie
  function srodkuj() {
    clearTimeout(tSrodek);
    tSrodek = setTimeout(() => {
      const w = scena.clientWidth, h = scena.clientHeight; if (!ruszony || kadrStoi || !w || !h) return;
      let [g, p, d, l] = pas(); if (!g) [g, p, d, l] = pole();
      camera.setViewOffset(w, h, -(l - p) / 2, (d - g) / 2, w, h); rysuj(); siatka.dispatchEvent(new CustomEvent('atlas-kadr'));
    }, 250);
  }
  // zaznaczenie z listy, z adresu albo z linku obraca mózg na stronę, od której je widać (`atlas-widok.js`); klik w mózg i w przekrój zaznacza
  // to, co już widać, więc niczego nie rusza. Następny wybór, który widać od przodu, wraca do widoku startowego
  let strona = null;
  function obroc(k, od_razu) {
    if (kadrStoi) return;
    if (!od_razu && siatka.__stan && !siatka.__stan.przyklad) ruszyl = true;
    const stanal = () => { if (ruszyl) siatka.dispatchEvent(new CustomEvent('atlas-kadr')); };
    const T = controls.target, w = scena.clientWidth, h = scena.clientHeight; if (!w || !h) return;
    const stan0 = [camera.position.clone(), T.clone(), camera.view ? [camera.view.offsetX, camera.view.offsetY] : [0, 0]];
    // kadr końcowy liczy się jak widok startowy, więc obrócony mózg mieści się między suwakami
    patrzy = k; ruszony = false; ujmij(w, h);
    const d1 = camera.position.distanceTo(T), o1 = [camera.view.offsetX, camera.view.offsetY], z = stan0[0].clone().sub(stan0[1]), d0 = z.length(); z.normalize();
    const staw = (q, e) => { camera.position.copy(T).addScaledVector(q, d0 + (d1 - d0) * e); camera.setViewOffset(w, h, stan0[2][0] + (o1[0] - stan0[2][0]) * e, stan0[2][1] + (o1[1] - stan0[2][1]) * e, w, h); controls.update(); rysuj(); };
    clearTimeout(tObrot); zamknij();
    const kat = z.angleTo(k);
    if (od_razu || cicho() || kat < 0.02) { staw(k, 1); stanal(); return; }
    // obrót idzie po łuku, z jednym przyspieszeniem i jednym hamowaniem, w około 0,7 s
    const os = z.clone().cross(k).normalize(), t0 = performance.now(), CZAS = 700;
    const krok = () => { const u = Math.min(1, (performance.now() - t0) / CZAS), e = u * u * (3 - 2 * u); staw(z.clone().applyAxisAngle(os, kat * e), e); if (u < 1) tObrot = setTimeout(krok, 16); else stanal(); };
    krok();
  }
  // pętla otwiera się dopiero widziana z przodu: z boku jej ramię w dół i ramię w górę leżą na jednej linii
  const NA_PETLE = new THREE.Vector3(-0.34, 0.92, 0.2).normalize(), KADR_PETLI = [-50, -20, 50, 50, -20, 50, 0, -8, 76, 0, -8, -26];
  function kuWyborowi(od_razu) {
    if (stan.tryb === 'drogi' && (rysowana(stan.droga) || (!stan.droga && petlaWidac()))) { obroc(NA_PETLE, od_razu); return; }
    if (!strona) return;
    const plat = stan.tryb === 'platy' && stan.plat && !/limbiczny|wyspowy/.test(stan.plat), siec = stan.tryb === 'sieci' && stan.zaz && stan.lit.size === 1;
    const teraz = camera.position.clone().sub(controls.target).normalize();
    // połączenie wybrane z listy na całym mózgu: patrzymy od strony jego miejsca
    const pc = stan.tryb === 'polaczenia' && stan.parcela >= 0 && D && P && !Object.values(P.tnie).flat().some(Boolean) ? (stan.miejsca.find((m) => m.id === stan.zazId && m.srodek) || { srodek: [0, 1, 2].map((i) => D.cen[stan.parcela * 3 + i]) }).srodek : null;
    if (plat || siec || pc) {
      // obszar kory z listy oglądamy od strony jego powierzchni, bo środek dużego zakrętu leży głębiej niż 16 mm od niej
      const naKorze = pc && stan.miejsce && stan.miejsce.typ === 'obszar' && !stan.miejsce.gleb ? stan.miejsce.n : 0;
      let k = strona(naKorze ? (i) => wprost(A2R[allen[i]], naKorze) : pc ? (i) => Math.hypot(pos[i * 3] + Math.abs(pc[0]), pos[i * 3 + 1] - pc[1], pos[i * 3 + 2] - pc[2]) < 16 : plat ? (i) => platPola(allen[i]) === stan.plat : (i) => !!yeo[i] && FAM[yeo[i] - 1].some((n) => stan.lit.has(n)), ruszony && !pc ? teraz : null);
      // strony liczą się z lewej półkuli, więc miejsce z prawej ogląda ich odbicie
      if (k && pc && pc[0] > 0) { k = k.clone(); k.x = -k.x; }
      if (k && k !== teraz && (k !== patrzy || ruszony)) obroc(k, od_razu);
    } else if (patrzy !== kierunek && !ruszony) obroc(kierunek, od_razu);
  }
  const pole = () => {
    const rs = scena.getBoundingClientRect(), gl = el.closest('.at-glowny'), kol = gl && gl.querySelector('.at-kol');
    const g = gl ? gl.getBoundingClientRect() : rs, kr = kol ? kol.getBoundingClientRect() : null;
    // pas nad mózgiem, pod nim i z prawej trzyma suwaki cięć, a lewy brzeg zostawia miejsce na ↻ i nazwę przodu
    const prawo = kr && kr.width ? rs.right - kr.left + 28 + 84 : rs.right - g.right;
    // 74 px u góry, bo nad torem lewa–prawa stoi przełącznik widoku (2026-12-22)
    const dok = gl && gl.querySelector('.at-dok');
    if (dok && dok.offsetWidth) { const pp = gl.querySelector('.at-przypiete'), pr = pp && pp.offsetWidth && !gl.classList.contains('at-bez-ui') ? pp.getBoundingClientRect().right - rs.left + 20 : 0, b = Math.max(24, g.left - rs.left + 20, pr); return [44, kr && kr.width ? rs.right - kr.left + 24 : rs.width < 1340 ? b + 90 : b, 112, b]; }
    return [74, Math.max(0, prawo), 60, Math.max(0, g.left - rs.left + 56)];
  };
  // poniżej 1000 px mózg wypełnia ramkę między pasami suwaków: kamera mierzy obrys powierzchni na ekranie i odsuwa się, aż zajmie pole
  // bez 4% marginesu (jego słowa, 2026-11-13: *too small on the vertical view*). Mózg obraca się w miejscu (jego słowa, 2026-11-19: *the
  // rotating of the brain is somewhat odd*): środek obrotu zostaje w środku mózgu, a na środek pola przesuwa go przesunięcie obrazu
  // kamery (setViewOffset); przesunięty środek obrotu kołysał mózgiem przez całą ramkę, pod suwak i w kolumnę przekrojów
  function wpasuj(w, h, pg, pp, pd, pl) {
    const q = new THREE.Vector3();
    const xL = -1 + 2 * pl / w, xR = 1 - 2 * pp / w, yG = 1 - 2 * pg / h, yD = -1 + 2 * pd / h;
    const icx = (xL + xR) / 2, icy = (yG + yD) / 2, ihw = (xR - xL) / 2, ihh = (yG - yD) / 2;
    controls.target.copy(T0);
    camera.clearViewOffset();
    let d = camera.position.distanceTo(controls.target) || 400, cx = 0, cy = 0;
    const kadr = bliski && patrzy === kierunek, wasko = w < 1000, strona0 = kadr && !wasko ? UKOS : patrzy;   // na telefonie i tablecie kadr liczy się od strony, z której patrzymy, bo przesunięta szyba wychodziła za brzeg
    for (let k = 0; k < 6; k++) {
      camera.position.copy(controls.target).addScaledVector(strona0, d);
      camera.lookAt(controls.target); camera.updateMatrixWorld();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      // otwarcie kadruje to, co stoi po cięciu, z miejscem na włókna, a nie cały mózg, którego połowy nie widać
      // narysowana pętla otwiera się bliżej niż cały mózg, bo jej drogi rozchodzą się na dwóch centymetrach wokół gałki bladej
      const ob = patrzy === NA_PETLE ? KADR_PETLI : pos, nob = ob.length / 3, co4 = ob === pos ? 4 : 1;
      for (let i = 0; i < nob; i += co4) {
        // na telefonie włókna otwarcia wychodzą ze ściany cięcia ku korze drugiej półkuli, więc ich końce też mają miejsce w kadrze
        const koncePr = wasko && stan.tryb === 'polaczenia' && pos[i * 3] > -46 && pos[i * 3 + 1] > -40 && pos[i * 3 + 1] < 8 && pos[i * 3 + 2] > 34;
        if (kadr && !koncePr && (wasko ? pos[i * 3] < -6 || pos[i * 3 + 1] > 46 : pos[i * 3] < -34 || pos[i * 3 + 1] > 4)) continue;
        q.set(ob[i * 3], ob[i * 3 + 1], ob[i * 3 + 2]).project(camera);
        if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y;
      }
      cx = (x0 + x1) / 2; cy = (y0 + y1) / 2;
      if (k < 5) d = Math.min(controls.maxDistance, Math.max(controls.minDistance, d * Math.max((x1 - x0) / 2 / ihw, (y1 - y0) / 2 / ihh) / 0.96));
    }
    if (kadr && !wasko) { camera.position.copy(controls.target).addScaledVector(patrzy, d); camera.lookAt(controls.target); camera.updateMatrixWorld(); }
    camera.setViewOffset(w, h, -(icx - cx) * w / 2, (icy - cy) * h / 2, w, h);
  }
  const SCIANY = [['x', 0], ['x', 1], ['y', 0], ['y', 1], ['z', 0], ['z', 1]];
  const lica = (sila) => SCIANY.forEach(([os, j]) => postawLico(os, j, sila));
  function wszystko() { koloruj(); zestawNaScenie(); calosc(); przystanki(); swiatloDrog(); lica(true); luki(); rysuj(); }
  // Wybrane w całości: kiedy mózg staje się szkłem, wybór stoi za nim cały, bez cięć. Sieć, płat i parcela kory to płat samej powierzchni,
  // struktura pod korą i obszar to bryła z objętości, ta sama, którą przypina chip
  let wybrane = null, wybraneKl = '';
  const bryly = new Map();
  // Materiały wyboru i włókien nie są zwalniane: zwolniony ostatni materiał zabiera ze sobą program karty graficznej, a ta kompilowała go od nowa przy każdym naciśnięciu
  // „od” i „między”, 60 do 130 ms na laptopie (2027-01-01). Własne shadery włókien stoją po jednym na rodzaj (`staly`), bo three.js trzyma je w pamięci, póki się ich nie zwolni
  const zdejmijCalosc = () => { if (wybrane) { scene.remove(wybrane); wybrane = null; } wybraneKl = ''; };
  function calosc() {
    const co = stan.tryb === 'sieci' ? (stan.zaz ? [...stan.lit].sort().map((kod) => [{ typ: 'siec', kody: [kod] }, KOL[kod]]) : []) : stan.tryb === 'platy' ? (stan.plat ? [[{ typ: 'plat', p: stan.plat }, PLAT_KOL[stan.plat]]] : []) : stan.tryb === 'drogi' ? (stan.droga ? [[{ typ: 'droga', d: stan.droga }, ZLOTE]] : []) : stan.tryb === 'obszary' ? (stan.obszar ? [[{ typ: 'obszar', n: stan.obszar }, ZLOTE]] : []) : stan.parcela >= 0 && D ? [[stan.miejsce || { typ: 'parcela', k: stan.parcela, ks: [...stan.ks] }, ZLOTE]] : [];
    // co jest w zestawie, stoi już samo, więc wybór nie rysuje się na nim drugi raz
    const klucz = (w) => w.typ + (w.d ? w.d + (droga(w.d) ? '!' : '') : w.kody ? w.kody[0] : w.ks ? w.ks.join('.') : w.p || (w.n ? w.n + '/' + (w.str ?? '') : w.k)), wZ = new Set(stan.zestaw.map((q) => klucz(q.w))), nowe = szk < 1 || stan.tryb === 'drogi' ? co.filter(([w]) => !wZ.has(klucz(w))) : [];
    const kl = nowe.length ? nowe.map(([w]) => klucz(w)).join('+') + '|' + korIdx.indexOf(geo.index) + (vpar ? 'v' : '') + (stan.tryb === 'drogi' ? widok() : '') : '';
    if (kl !== wybraneKl) {
      zdejmijCalosc(); wybraneKl = kl;
      nowe.forEach(([w, kolor], i) => { const f = forma(w); if (!f) return; if (!wybrane) { wybrane = new THREE.Group(); scene.add(wybrane); } const m = siatkaFormy(f, kolor); m.renderOrder = (przepusc(m, w) || -2) + i * 0.01; wybrane.add(m); });
    }
    poziomSzkla();
  }
  // Wnętrze: na tkance i na skanie mgła z ich objętości (`wnetrze.js`), a w rysunku szklane struktury pod korą
  const srodek = wnetrze({ renderer, scene, camera });
  const maskaZmiana = () => { srodek.zapomnij(); };
  function gotoweWnetrze(w) {
    if (srodek.ma(w)) return true;
    const o = objetoscWidoku(w); if (!o) return false;
    const NV = NX * NY * NZ, B = bezMozdzku || bezPnia ? bialaMozdzku() : null;
    const pole = (xi, yi, zi) => { if (xi < 0 || yi < 0 || zi < 0 || xi >= NX || yi >= NY || zi >= NZ) return 0; const i = (yi * NZ + zi) * NX + xi, a = vol[2 * NV + i]; if ((bezMozdzku && (wMozdzku(a) || (B && B[i] === 1))) || (bezPnia && (wPniuLico(a) || (B && B[i] === 2)))) return 0; return vol[i] > 127 || a ? 1 : 0; };
    const Z = w === 'anatomia' && !B ? 2 : 0;   // BigBrain ma własne zakręty, więc dostaje 3 mm zapasu, jak na ścianach
    srodek.zrob(w, o, (x, y, z) => { const xi = Math.round((-Math.abs(x) - O.poczatek[0]) / k), yi = Math.round((y - O.poczatek[1]) / k), zi = Math.round((z - O.poczatek[2]) / k); return pole(xi, yi, zi) || (Z && (pole(xi + Z, yi, zi) || pole(xi - Z, yi, zi) || pole(xi, yi + Z, zi) || pole(xi, yi - Z, zi) || pole(xi, yi, zi + Z) || pole(xi, yi, zi - Z))); });
    return true;
  }
  const POD_KORA = ['wzgórze', 'jądro ogoniaste', 'skorupa', 'gałka blada', 'hipokamp', 'ciało migdałowate', 'komora boczna', 'komora trzecia'];
  const uRys = { value: 0 };
  let podKora = null;
  function szklaneStruktury() {
    if (podKora) return;
    podKora = new THREE.Group(); scene.add(podKora);   // kolejność niosą same bryły: z kolejnością na grupie rysowały się po korze i ginęły za nią
    // jedna struktura na klatkę, więc suwak nie staje na czas liczenia brył
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, clippingPlanes: plaszczyzny, uniforms: { uA: uRys }, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec3 vN; varying vec3 vP; void main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vP = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: '#include <clipping_planes_pars_fragment>\nuniform float uA; varying vec3 vN; varying vec3 vP; void main(){\n#include <clipping_planes_fragment>\n float b = pow(1.0 - abs(dot(normalize(vN), normalize(vP))), 1.7); gl_FragColor = vec4(mix(vec3(0.62, 0.56, 0.46), vec3(1.0, 0.95, 0.85), b), uA * (0.10 + 0.62 * b)); }' });
    const kolej = POD_KORA.map((n) => REG.findIndex((x) => x[0] === n) + 1).filter(Boolean);
    const nast = () => { const n = kolej.shift(); if (!n) return; if (!bryly.has(n)) bryly.set(n, bryla(n)); const g = bryly.get(n); if (g) { const q = new THREE.Mesh(g, m); q.renderOrder = 2; podKora.add(q); } rysuj(); setTimeout(nast, 0); };
    nast();
  }
  const przejscie = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let mgla = 0;
  // co leży dalej od oka, schodzi w tło, bo przez szkło płat potyliczny wyglądał, jakby leżał na czołowym (audyt 2026-12-31)
  scene.fog = new THREE.Fog('#0e0d0b', 1, 1000);
  const tloDali = () => { const d = camera.position.distanceTo(SRODEK); scene.fog.near = d - 45; scene.fog.far = d + 190; };
  // sam ślad mózgu zostaje, kiedy nic nie jest wybrane, żeby scena nie była pusta
  // na całym mózgu struktury stoją w Obszarach; w Sieciach i Płatach, które leżą w korze, odsłania je dopiero cięcie
  const pokazPodKora = () => { if (podKora) podKora.visible = uRys.value > 0 && (stan.tryb === 'obszary' || Object.values(P.tnie).flat().some(Boolean)) && !stan.zestaw.some((q) => q.widac && q.w.typ === 'droga'); };
  function poziomSzkla() {
    const w = widok(), cos = !!wybrane || !!lukiGrupa || piny.some((p) => p.widac), o = cos ? szk : Math.max(szk, 0.1), byl = mat.transparent;
    // na tkance powierzchnia schodzi szybciej i odsłania mgłę wnętrza, która gaśnie z resztą suwaka
    // w Połączeniach szkło jest puste: mgła i struktury zasłaniały włókna (jego słowa, 2026-12-31: *polaczenia should not have the visualisations*)
    const wl = stan.tryb === 'polaczenia' || stan.tryb === 'drogi', tk = !!w && !wl && o < 1 && gotoweWnetrze(w);
    mgla = tk ? (1 - przejscie(0.72, 1, o)) * Math.pow(Math.min(1, o / 0.72), 1.5) : 0;
    if (!w && !wl && o < 1) szklaneStruktury();
    uRys.value = w || wl ? 0 : (1 - przejscie(0.6, 1, o)) * przejscie(0, 0.2, o); pokazPodKora();
    uSz.value = tk ? przejscie(0.6, 1, o) * 0.94 + o * 0.06 : o; uSzyb.value = Math.min(1, o / 0.3); uSc.value = tk ? przejscie(0.35, 1, o) : o;
    mat.transparent = o < 1; mat.depthWrite = o >= 1; if (byl !== mat.transparent) mat.needsUpdate = true;
    kora.renderOrder = o < 1 ? 21 : 0; kora.visible = o > 0; glebia.visible = o < 1 && o > 0;
    ziarnaP.material.transparent = o < 1; ziarnaP.material.opacity = o; ziarnaP.renderOrder = o < 1 ? 22 : 0; ziarnaP.visible = !w && o > 0;
    if (lukiGrupa && lukiGrupa.userData.cien && o > 0.3) lukiGrupa.userData.cien();
    if (lukiGrupa) lukiGrupa.children.forEach((c) => { if (c.userData.pelny) { c.material.uniforms.uO.value = c.userData.pelny * o * o; c.visible = o > 0.3; } if (c.renderOrder === 0 || c.renderOrder === 8) c.renderOrder = o < 1 ? 8 : 0; });
    for (const id in lico) { szkloSciany(lico[id].m.material); lico[id].m.renderOrder = o < 1 ? 1 : 0; lico[id].r.renderOrder = o < 1 ? 25 : 5; }
    // w pełnym mózgu bryłę obszaru zastępuje jej cień na korze, a płat i sieć, które leżą na powierzchni, zostają; bez tego miejsca znikały, a włókna stały (2027-01-01)
    for (const p of piny) if (p.m.userData.zWloknami) p.m.visible = p.widac && (o < 1 || !p.cien || !!w);
    cienie();
  }
  // zestaw odsłania się sam: pierwsze dołożone miejsce rozjaśnia pełny mózg, bo pod korą nie byłoby go widać
  let tOdsl = 0;
  function odsloni() { if (suwakSzkla && szk >= 1) jedzSzklo(0.5); }
  function jedzSzklo(cel) {
    siatka.__szklo = undefined;
    const od = szk, t0 = performance.now(), krok = () => { const u = cicho() ? 1 : Math.min(1, (performance.now() - t0) / 700), e = u * u * (3 - 2 * u); suwakSzkla.value = Math.round((od + (cel - od) * e) * 100); naSuwaku(); if (u < 1) tOdsl = requestAnimationFrame(krok); };
    cancelAnimationFrame(tOdsl); krok();
  }
  siatka.addEventListener('atlas-odslon', odsloni);
  function naSuwaku() { szk = Number(suwakSzkla.value) / 100; suwakSzkla.setAttribute('aria-valuetext', Math.round((1 - szk) * 100) + '% przezroczystości'); calosc(); rysuj(); }
  const suwakSzkla = wezel('.at-szklo input');
  if (suwakSzkla) {
    suwakSzkla.setAttribute('aria-valuetext', '0% przezroczystości');
    // strona startowa Atlasu otwiera się w jednej piątej krycia (jego słowa, 2027-01-01: *make the starting page of atlas full brain, rysunek, 20%
    // opacity*), a każdy inny adres w połowie przezroczysty (jego słowa, 2026-12-31: *make the default view loading at przezroczysty 50%*), więc
    // wysłane wcześniej linki pokazują to, co pokazywały; adres zmieniony na stronie startowej niesie swoje szkło; przeglądarka po odświeżeniu przywraca pole, więc wartość wpisuje się od nowa
    const zLinku = /^\d{1,3}$/.exec(new URLSearchParams(location.search).get('szklo') || '');
    suwakSzkla.value = zLinku ? zLinku[0] : samAtlas() ? 20 : 50;
    if (zLinku || samAtlas()) siatka.__szklo = Number(suwakSzkla.value);
    setTimeout(naSuwaku, 0);
    // palec, który zaczął na suwaku, a poszedł w górę albo w dół, przewija stronę i zostawia szkło, jak stało (audyt 2027-01-01)
    let szkloPrzed = suwakSzkla.value;
    suwakSzkla.addEventListener('pointerdown', () => { szkloPrzed = suwakSzkla.value; }, { capture: true });
    suwakSzkla.addEventListener('pointercancel', () => { suwakSzkla.value = szkloPrzed; suwakSzkla.dispatchEvent(new Event('input')); });
    suwakSzkla.addEventListener('input', () => { cancelAnimationFrame(tOdsl); naSuwaku(); siatka.__szklo = Number(suwakSzkla.value); siatka.dispatchEvent(new CustomEvent('atlas-kadr')); });
  }

  // włókna (jego słowa, 2026-12-06: *I like the preview, build it*, o podglądzie Kiełkowania; wcześniej łuki od środka do środka, bo
  // traktogramu w Atlasie nie było): z wybranego miejsca wyrastają jego włókna z traktogramu dTOR-985 (`wiazki.js`), najpierw do
  // najsilniejszego partnera, i każdy partner jaśnieje, kiedy dotrą do niego jego włókna; silniejszy partner dostaje więcej z jego 40 włókien,
  // od sześciu do czterdziestu (jego słowa, 2027-01-01: *make the fibers even more refined, better resolution and accuracy*; wcześniej od czterech do
  // dwudziestu czterech; przegląd 2026-12-06: po 12 do każdego partnera wzgórze zamieniało się w kłąb). Partner, którego macierz
  // i traktogram nie łączą zgodnie, dostaje przerywany łuk wygięty ku środkowi mózgu, jak droga bez włókien w Animacjach. Jasne włókna widać tam, gdzie tkankę zdjęło cięcie, a ich cień prześwituje
  // przez korę, jak cień przypiętej bryły; złota kropka stoi w środku małego miejsca. Jeden czas uT w shaderze prowadzi wzrost
  // wszystkich włókien; wzrost trwa około czterech sekund i staje, a bez animacji (ustawienie systemu albo przełącznik strony) włókna
  // stoją od razu
  const SRODEK = new THREE.Vector3(0, -18, 8);
  const cicho = () => {
    if (document.documentElement.classList.contains('roj-cicho')) return true;
    let z = null; try { z = localStorage.getItem('kogni-animacje'); } catch (e) {}
    return z ? z === 'off' : matchMedia('(prefers-reduced-motion: reduce)').matches;
  };
  const uT = { value: 0 };
  const VL = 'attribute float aT; attribute float aA; attribute float aD; varying float vT; varying float vA; varying float vD;'
    + 'void main(){ vT = aT; vA = aA; vD = aD; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const FL = 'uniform float uT; uniform float uO; varying float vT; varying float vA; varying float vD;'
    + 'void main(){ if (vT > uT || (vD >= 0.0 && mod(vD, 5.0) > 2.5)) discard; float c = clamp(1.0 - (uT - vT) / 0.25, 0.0, 1.0);'
    + ' gl_FragColor = vec4(vec3(0.97, 0.94, 0.88) * (1.0 + 0.4 * c), min(1.0, vA * uO * (1.0 + 2.5 * c))); }';
  const VP = 'attribute float aT; attribute float aS; attribute vec3 aC; uniform float uT; uniform float uPx; varying float vG; varying vec3 vC;'
    + 'void main(){ vC = mix(vec3(0.97, 0.94, 0.88), aC, 0.75); vG = clamp((uT - aT) / 0.5, 0.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);'
    + ' gl_PointSize = uPx * (6.0 + 8.0 * aS); }';
  const FP = 'varying float vG; varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5); if (r > 0.5 || vG <= 0.0) discard;'
    + ' gl_FragColor = vec4(vC, vG * 0.7 * (1.0 - 2.0 * r)); }';
  const material = (vs, fs, u, glebia) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, transparent: true,
    depthTest: glebia, depthWrite: false, blending: THREE.AdditiveBlending });
  // Włókna ze światłem i głębią (2026-12-31; od 2027-01-01 cieńsze, gęstsze i okrągłe z bliska, `wstegi` w `wlokna.js`). Grubość dodaje shader, więc każdy widok ma swoją: w rysunku włókno nosi barwę sieci, do której dochodzi, na tkance jest matowe i grube, jak
  // włókna odsłonięte na preparacie, a na skanie cienkie i jasne, jak istota biała na nim
  const PALEC = matchMedia('(pointer:coarse)').matches;
  const WLOKNO = { '': { r: 0.27, matowe: 0.45, swiatlo: 0.26 }, anatomia: { r: 0.4, matowe: 0.95, swiatlo: 0.08 }, mri: { r: 0.22, matowe: 0.6, swiatlo: 0.2 } };
  // pół najmniejszej szerokości włókna na ekranie, 0,55 piksela, liczone przed każdą klatką z bieżącej kamery
  const uPx = { value: 0 }, naPiksel = (m) => { m.onBeforeRender = (r, sc, cam) => { uPx.value = 0.55 * 2 * Math.tan(cam.fov * Math.PI / 360) / (cam.zoom * Math.max(1, renderer.domElement.height)); }; return m; };
  // rurki narysowanej pętli; wl: lista linii { L, o, t(j), k(j, c) }, gdzie t to chwila, w której linia dorasta do punktu j, a k pisze jej barwę
  function rurkiZ(wl, p, B) {
    const n = wl.length, ps = new Float32Array(n * p * B * 3), ns = new Float32Array(n * p * B * 3), at = new Float32Array(n * p * B), co = new Float32Array(n * p * B * 3), ix = new Uint32Array(n * (p - 1) * B * 6);
    const t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), c3 = [1, 1, 1], kat = Array.from({ length: B }, (_, c) => [Math.cos(c / B * 6.2832), Math.sin(c / B * 6.2832)]); let q = 0;
    wl.forEach(({ L, o: o0, t: kiedy, k }, i) => {
      for (let j = 0; j < p; j++) {
        const a = o0 + Math.max(0, j - 1) * 3, b = o0 + Math.min(p - 1, j + 1) * 3, o = o0 + j * 3;
        t.set(L[b] - L[a], L[b + 1] - L[a + 1], L[b + 2] - L[a + 2]).normalize();
        if (!j) u.set(Math.abs(t.x) < 0.8 ? 1 : 0, Math.abs(t.x) < 0.8 ? 0 : 1, 0);
        u.addScaledVector(t, -u.dot(t)).normalize(); v.crossVectors(t, u);
        const cz = kiedy(j); k(j, c3);
        for (let c = 0; c < B; c++) {
          const [x, y] = kat[c], w = (i * p + j) * B + c, w3 = w * 3;
          ns[w3] = u.x * x + v.x * y; ns[w3 + 1] = u.y * x + v.y * y; ns[w3 + 2] = u.z * x + v.z * y;
          ps[w3] = L[o]; ps[w3 + 1] = L[o + 1]; ps[w3 + 2] = L[o + 2]; co[w3] = c3[0]; co[w3 + 1] = c3[1]; co[w3 + 2] = c3[2]; at[w] = cz;
          if (j < p - 1) { const d = (i * p + j) * B + (c + 1) % B; ix[q++] = w; ix[q++] = d; ix[q++] = w + B; ix[q++] = d; ix[q++] = d + B; ix[q++] = w + B; }
        }
      }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(ps, 3)); g.setAttribute('normal', new THREE.BufferAttribute(ns, 3)); g.setAttribute('aT', new THREE.BufferAttribute(at, 1)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere();
    return g;
  }
  const matWlokien = (kolor, uCzas, uMoc, uS) => matWstegi(THREE, kolor, WLOKNO[widok()] || WLOKNO[''], uCzas, uPx, uMoc, uS);
  let lukiGrupa = null, partnerzyZaz = null;
  const wzrost = { k: '', co: '', t0: 0, koniec: 0, petla: 0 };
  // Włókna miejsc z pola wybranych, policzone w `wiazki.js`: `od` rysuje te, które z nich wychodzą, `miedzy` te z nich, które kończą się w innym wybranym
  // miejscu (jego słowa, 2026-12-31: *pokaż połączenia od wybranych obszarów and pokaż połączenia między wybranymi obszarami*, i 2027-01-01: *rethink how
  // the connections between and from works cause they are apparently off*). Włókno między dwoma miejscami idzie od barwy jednego do barwy drugiego w obu
  // trybach, więc przejście z `od` do `miedzy` gasi resztę, a te zostają
  function luki() {
    if (lukiGrupa) { scene.remove(lukiGrupa); lukiGrupa.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); lukiGrupa = null; }
    const M = stan.miejsca, jedno = M.length === 1; partnerzyZaz = null; sciGlebia = false;
    if (stan.tryb !== 'polaczenia' || !M.length || !D) { wzrost.k = ''; return; }
    const g = new THREE.Group();
    // kropka mówi, gdzie leży miejsce z jednej parceli, i stoi w nim samym (do 2027-01-01 w środku parceli, więc dla trzonu jądra ogoniastego w jego głowie);
    // większe miejsce widać bez niej
    for (const m of M) if (m.kand.length === 1 && m.srodek) {
      const kr = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshBasicMaterial({ fog: false, color: jedno ? ZLOTE : m.kolor, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false }));
      kr.position.set(...m.srodek); kr.renderOrder = 11; g.add(kr);
    }
    lukiGrupa = g; scene.add(g);
    const co = stan.pokaz, nr = M.findIndex((m) => m.id === stan.zazId);
    wiazkiMiejsc({ D, O, vol, url: POL_URL, M, pokaz: co || 'od' }).then(({ wiazki, partnerzy }) => {
      if (lukiGrupa !== g) return;
      if (nr >= 0) { partnerzyZaz = new Set([...partnerzy[nr].keys()].map((e) => rozloz(e)[0])); lica(true); }
      if (co) wyrosnij(g, wiazki, M, co); else rysuj();
      poziomSzkla();
    }).catch(() => {});   // błąd mówi `ziarno.js`
    if (szk < 1) calosc();
  }
  // mózg mieści się w jednej kuli, a three.js liczył ją z setek tysięcy punktów przy każdej nowej siatce włókien
  const KULA = new THREE.Sphere(SRODEK.clone(), 130);
  const MATERIALY = new Map(), staly = (k, zrob) => { if (!MATERIALY.has(k)) MATERIALY.set(k, zrob()); return MATERIALY.get(k); };
  // linie włókien w jednej siatce odcinków; aD to długość od początku w milimetrach, z której shader tnie kreski łuku, a włókno ma −1 i rysuje się ciągłą linią
  function odcinki(xs) {
    let n = 0; for (const x of xs) n += x.p - 1;
    const P = new Float32Array(n * 6), T = new Float32Array(n * 2), A = new Float32Array(n * 2), Z = new Float32Array(n * 2); let q = 0;
    for (const { L, od, p, t, a, luk } of xs) { let dr = 0, t0 = t(0); for (let i = 0; i < p - 1; i++, q++) {
      const o = (od + i) * 3, kr = luk ? Math.hypot(L[o + 3] - L[o], L[o + 4] - L[o + 1], L[o + 5] - L[o + 2]) : 0, t1 = t((i + 1) / (p - 1));
      for (let c = 0; c < 6; c++) P[q * 6 + c] = L[o + c];
      T[q * 2] = t0; T[q * 2 + 1] = t1; t0 = t1; A[q * 2] = A[q * 2 + 1] = a; Z[q * 2] = luk ? dr : -1; Z[q * 2 + 1] = luk ? dr + kr : -1; dr += kr; } }
    const g = new THREE.BufferGeometry(); for (const [k, v, i] of [['position', P, 3], ['aT', T, 1], ['aA', A, 1], ['aD', Z, 1]]) g.setAttribute(k, new THREE.BufferAttribute(v, i));
    g.boundingSphere = KULA; return g;
  }
  const BLADE_MOC = 0.5;   // jego słowa, 2027-01-01: *they seem too faint, not going to be visible with the brain on*, przy 0.2; przy 0.65 blade zlewają się z pewnymi
  function wyrosnij(g, wiazki, M, co) {
    const C = D.cen, jedno = M.length === 1, a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3();
    const PP = [], PT = [], PS = [], PC = [], wl = [], blade = [], LUK = 32, tk = widok();
    const luki = [];
    // barwa włókna: przy jednym miejscu w rysunku od ciepłej bieli do barwy sieci, w której leży drugi koniec, na tkance kość, na skanie jasna biel; przy
    // kilku barwa miejsca, a między dwoma od jednej do drugiej
    const kSiec = (y) => new THREE.Color(y && O.sieci[y - 1] && O.sieci[y - 1][1].length ? KOL[O.sieci[y - 1][1][0]] : '#efe6d4'), kStart = new THREE.Color('#d9cdb8'), kTk = new THREE.Color(tk === 'mri' ? '#c3ccd6' : '#d2bb99'), barwy = M.map((x) => new THREE.Color(x.kolor));
    let koniec = 0;
    wiazki.forEach((w, r) => {
      const { s, luk, kon, pocz } = w, dl = (1 - s) * 1.7 + ((r * 37) % 10) / 40, kiedy = (u) => dl + 1.5 * (1 - Math.sqrt(1 - u)), alfa = luk ? 0.22 : (0.16 + 0.12 * s) * 0.6;
      let L = w.L, lista = w.wl;
      if (luk) {
        a.fromArray(C, w.a * 3); b.fromArray(C, w.partner * 3); m.copy(a).add(b).multiplyScalar(0.5).lerp(SRODEK, 0.35);
        const kr = new THREE.QuadraticBezierCurve3(a, m, b), q = new THREE.Vector3(); L = new Float32Array(LUK * 3); lista = [[0, LUK]];
        for (let i = 0; i < LUK; i++) { kr.getPoint(i / (LUK - 1), q); L[i * 3] = q.x; L[i * 3 + 1] = q.y; L[i * 3 + 2] = q.z; }
      }
      // włókno rośnie od wybranego miejsca, a plik trzyma je w jednym kierunku, więc połowa idzie od swojego końca
      const wst = w.wstecz && !luk, strona = (u) => (wst ? 1 - u : u), para = kon >= 0, k0 = jedno ? (tk ? kTk : kStart) : barwy[pocz], k1 = para ? barwy[kon] : jedno ? (tk ? kTk : kSiec(w.siec)) : k0;
      let ex = 0, ey = 0, ez = 0;
      lista.forEach(([p0, np], l) => {
        if (luk) luki.push({ L, od: p0, p: np, t: kiedy, a: alfa, luk: true });
        const z0 = (wst ? p0 : p0 + np - 1) * 3; ex += L[z0]; ey += L[z0 + 1]; ez += L[z0 + 2];
        if (!luk) { const jas = 0.72 + ((l * 41 + r * 17) % 100) / 360; (w.blada ? blade : wl).push({ L, od: p0, p: np, a: alfa, t: (u) => kiedy(strona(u)), k: (x, c) => { const y = strona(x), u = para ? y : Math.min(1, Math.max(0, (y - 0.15) / 0.5)); c[0] = (k0.r + (k1.r - k0.r) * u) * jas; c[1] = (k0.g + (k1.g - k0.g) * u) * jas; c[2] = (k0.b + (k1.b - k0.b) * u) * jas; } }); }
      });
      if (M[pocz].kand.length === 1 && lista.length && !w.blada) { const n = lista.length; PP.push(ex / n, ey / n, ez / n); PT.push(dl + 1.5); PS.push(s); PC.push(k1.r, k1.g, k1.b); }
      koniec = Math.max(koniec, dl + 2);
    });
    // włókno odsłonięte przez cięcie albo szkło ma światło i grubość; łuk bez włókien to kreskowana linia
    if (wl.length) { const rury = naPiksel(new THREE.Mesh(wstegi(THREE, wl), matWlokien('#ffffff', uT))); rury.renderOrder = -3; rury.frustumCulled = false; g.add(rury); }
    // włókno bez potwierdzenia poza skanem prześwituje (`NIEPEWNE` w `wiazki.js`)
    if (blade.length) { const mb = matWlokien('#ffffff', uT); mb.transparent = true; mb.blending = THREE.NormalBlending; mb.opacity = BLADE_MOC; sciGlebia = true; const b2 = naPiksel(new THREE.Mesh(wstegi(THREE, blade), mb)); b2.renderOrder = 2; b2.frustumCulled = false; g.add(b2); }
    if (luki.length) { const jasne = new THREE.LineSegments(odcinki(luki), staly('luk' + (tk ? 1 : 0), () => material(VL, FL, { uT, uO: { value: tk ? 0.42 : 1 } }, true))); jasne.frustumCulled = false; g.add(jasne); }
    // cień linii prześwituje przez korę; przez szkło widać same włókna, więc cień gaśnie razem z mózgiem, a przy dużym szkle nie powstaje wcale (`poziomSzkla`)
    const pelny = tk ? 0.1 : 0.24;
    g.userData.cien = () => { g.userData.cien = null; const cien = new THREE.LineSegments(odcinki(wl.concat(blade.map((x) => ({ ...x, a: x.a * BLADE_MOC })), luki)), staly('cien', () => material(VL, FL, { uT, uO: { value: pelny } }, false))); cien.userData.pelny = pelny; cien.frustumCulled = false; cien.renderOrder = 9; g.add(cien); };
    if (PP.length) {
      const gp = new THREE.BufferGeometry();
      gp.setAttribute('position', new THREE.Float32BufferAttribute(PP, 3));
      gp.setAttribute('aT', new THREE.Float32BufferAttribute(PT, 1));
      gp.setAttribute('aS', new THREE.Float32BufferAttribute(PS, 1)); gp.setAttribute('aC', new THREE.Float32BufferAttribute(PC, 3));
      const konce = new THREE.Points(gp, staly('konce', () => material(VP, FP, { uT, uPx: { value: renderer.getPixelRatio() } }, false)));
      gp.boundingSphere = KULA; konce.frustumCulled = false; konce.renderOrder = 10; g.add(konce);
    }
    // te same miejsca po innej zmianie stanu nie rosną od nowa, a z `od` do `miedzy` nic nowego nie przybywa, więc włókna stoją
    const klucz = M.map((x) => x.id).sort().join('+');
    if (wzrost.k !== klucz || (wzrost.co !== co && co === 'od')) wzrost.t0 = performance.now();
    wzrost.k = klucz; wzrost.co = co; wzrost.koniec = koniec;
    if (cicho()) wzrost.t0 = performance.now() - (koniec + 1) * 1000;
    rosnij();
  }
  // przełącznik Animacje: wyłączony stawia włókna od razu, włączony puszcza je od nowa
  document.addEventListener('kogni-ruch', () => { if (!lukiGrupa || !wzrost.k) return; wzrost.t0 = performance.now() - (cicho() ? (wzrost.koniec + 1) * 1000 : 0); rosnij(); });
  function rosnij() {
    if (wzrost.petla) return;
    const krok = () => {
      wzrost.petla = 0;
      if (!lukiGrupa || !wzrost.k) return;
      const t = (performance.now() - wzrost.t0) / 1000;
      uT.value = Math.min(t, wzrost.koniec + 1); rysuj();
      if (t < wzrost.koniec + 0.6) wzrost.petla = requestAnimationFrame(krok);
    };
    wzrost.petla = requestAnimationFrame(krok);
  }

  // przypinanie (jego notatki, 2026-11-15: *User selects any structure (midbrain, basal ganglia, thalamic nucleus) and it stays as a 3D mesh
  // regardless of sagittal/coronal/axial slice positions. Not clipped by slice planes. Multiple pinned structures, each with its own
  // toggle*): zaznaczony obszar przypina się chipem pod mózgiem; przypięty stoi jako bryła liczona z objętości, bez płaszczyzn cięcia,
  // w obu półkulach, a jej cień prześwituje przez tkankę, więc widać, gdzie leży, także pod korą; chip pokazuje i chowa bryłę, × ją odpina
  const piny = [];
  const pinBox = el.closest('.at-glowny') ? el.closest('.at-glowny').querySelector('.at-przypiete') : null;
  if (pinBox) {
    const gl = pinBox.closest('.at-glowny'), kol = gl.querySelector('.at-kol');
    const ui = wezel('.at-interfejs');
    const rzad = () => {
      // w pełnym ekranie przyciski i chipy stoją w rzędzie w pasku, więc scena idzie zaraz pod pasek
      if (gl.closest('.at-pelny')) { gl.style.setProperty('--rzad', '0px'); return; }
      if (getComputedStyle(pinBox).position !== 'absolute') { gl.style.removeProperty('--rzad'); return; }

      // pełny ekran stoi 10 px za interfejsem, chipy na końcu
      if (ui) { const l = ui.offsetLeft + ui.offsetWidth + 10; gl.style.setProperty('--pe-l', l + 'px'); }
      gl.style.setProperty('--kol-w', (kol ? kol.offsetWidth + 16 : 200) + 'px');
      gl.style.setProperty('--rzad', '44px');
    };
    poPelnym = rzad;
    new ResizeObserver(rzad).observe(pinBox);
    if (kol) new ResizeObserver(rzad).observe(kol);
    rzad();
  }
  function bryla(n) {
    // pola obszaru n i jego części na każdym szczeblu, lewa półkula odbita w linii środkowej jak w przekrojach
    const NV = NX * NY * NZ, f = 2 * NV, ok = new Uint8Array(256);
    for (let a = 1; a < 256; a++) ok[a] = A2R[a] && (A2R[a] === n || wyzej(A2R[a], n)) ? 1 : 0;
    let bx = NX, by0 = NY, by1 = -1, bz0 = NZ, bz1 = -1;
    for (let yi = 0; yi < NY; yi++) for (let zi = 0; zi < NZ; zi++) {
      const b = f + (yi * NZ + zi) * NX;
      for (let xi = 0; xi < NX; xi++) if (ok[vol[b + xi]]) { if (xi < bx) bx = xi; if (yi < by0) by0 = yi; if (yi > by1) by1 = yi; if (zi < bz0) bz0 = zi; if (zi > bz1) bz1 = zi; }
    }
    if (by1 < 0) return null;
    const c0 = bx - 2, A = 2 * (NX - 1 - bx) + 5, B = by1 - by0 + 5, C = bz1 - bz0 + 5;
    const s = new Uint8Array(A * B * C), S = (i, j, l) => s[(i * B + j) * C + l];
    for (let i = 0; i < A; i++) {
      const c = c0 + i, xi = c < NX ? c : 2 * (NX - 1) - c;
      if (xi < 0 || xi >= NX || c > 2 * (NX - 1)) continue;
      for (let j = 0; j < B; j++) {
        const yi = by0 - 2 + j; if (yi < 0 || yi >= NY) continue;
        for (let l = 0; l < C; l++) { const zi = bz0 - 2 + l; if (zi >= 0 && zi < NZ && ok[vol[f + (yi * NZ + zi) * NX + xi]]) s[(i * B + j) * C + l] = 1; }
      }
    }
    // okruchy do 24 pól obok dużej bryły schodzą: cienki ogon jądra ogoniastego rwał się na siatce co 1,5 mm w kruszynki, a kawałek rogu potylicznego
    // wisiał sam i wyglądał jak osobna struktura (anatom w przeglądzie 2026-12-31)
    {
      const kaw = new Int32Array(s.length), rozm = [0], st = []; let naj = 0;
      for (let q = 0; q < s.length; q++) {
        if (!s[q] || kaw[q]) continue;
        const id = rozm.length; let ile = 0; kaw[q] = id; st.push(q);
        while (st.length) {
          const r = st.pop(), l = r % C, j = ((r / C) | 0) % B, i = (r / (B * C)) | 0; ile++;
          for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (let dl = -1; dl <= 1; dl++) { const x = i + di, y = j + dj, z = l + dl; if (x < 0 || y < 0 || z < 0 || x >= A || y >= B || z >= C) continue; const w = (x * B + y) * C + z; if (s[w] && !kaw[w]) { kaw[w] = id; st.push(w); } }
        }
        rozm.push(ile); naj = Math.max(naj, ile);
      }
      if (naj > 150) for (let q = 0; q < s.length; q++) if (kaw[q] && rozm[kaw[q]] < 25) s[q] = 0;
    }
    // siatka powierzchni (surface nets): wierzchołek w każdej komórce na granicy, w środku jej przecięć, ściana na każdej krawędzi granicy
    const ci = new Int32Array((A - 1) * (B - 1) * (C - 1)).fill(-1), CI = (i, j, l) => ci[(i * (B - 1) + j) * (C - 1) + l];
    const P = [];
    for (let i = 0; i < A - 1; i++) for (let j = 0; j < B - 1; j++) for (let l = 0; l < C - 1; l++) {
      let n0 = 0, sx = 0, sy = 0, sz = 0, m = 0;
      for (let d = 0; d < 8; d++) n0 += S(i + (d & 1), j + ((d >> 1) & 1), l + (d >> 2));
      if (n0 === 0 || n0 === 8) continue;
      for (let d = 0; d < 8; d++) for (const e of [1, 2, 4]) {
        if (d & e) continue;
        const a = S(i + (d & 1), j + ((d >> 1) & 1), l + (d >> 2)), d2 = d | e, b = S(i + (d2 & 1), j + ((d2 >> 1) & 1), l + (d2 >> 2));
        if (a === b) continue;
        sx += (d & 1) + (e === 1 ? 0.5 : 0); sy += ((d >> 1) & 1) + (e === 2 ? 0.5 : 0); sz += (d >> 2) + (e === 4 ? 0.5 : 0); m++;
      }
      ci[(i * (B - 1) + j) * (C - 1) + l] = P.length / 3;
      P.push(i + sx / m, j + sy / m, l + sz / m);
    }
    const I = [], quad = (a, b, c, d, w) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (w) I.push(a, b, c, a, c, d); else I.push(a, d, c, a, c, b); };
    for (let i = 0; i < A - 1; i++) for (let j = 1; j < B - 1; j++) for (let l = 1; l < C - 1; l++) {
      const a = S(i, j, l); if (a !== S(i + 1, j, l)) quad(CI(i, j - 1, l - 1), CI(i, j, l - 1), CI(i, j, l), CI(i, j - 1, l), a);
    }
    for (let i = 1; i < A - 1; i++) for (let j = 0; j < B - 1; j++) for (let l = 1; l < C - 1; l++) {
      const a = S(i, j, l); if (a !== S(i, j + 1, l)) quad(CI(i - 1, j, l - 1), CI(i - 1, j, l), CI(i, j, l), CI(i, j, l - 1), a);
    }
    for (let i = 1; i < A - 1; i++) for (let j = 1; j < B - 1; j++) for (let l = 0; l < C - 1; l++) {
      const a = S(i, j, l); if (a !== S(i, j, l + 1)) quad(CI(i - 1, j - 1, l), CI(i, j - 1, l), CI(i, j, l), CI(i - 1, j, l), a);
    }
    // wygładzenie Taubina, jak powierzchnia mózgu: schodki pól znikają, a bryła nie kurczy się
    const nv2 = P.length / 3, sas = Array.from({ length: nv2 }, () => new Set());
    for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) { sas[I[t + q]].add(I[t + (q + 1) % 3]); sas[I[t + q]].add(I[t + (q + 2) % 3]); }
    let p = Float32Array.from(P);
    for (let it = 0; it < 12; it++) {
      const w = it % 2 ? -0.53 : 0.5, q = new Float32Array(p.length);
      for (let v = 0; v < nv2; v++) {
        let mx = 0, my = 0, mz = 0; const ns = sas[v];
        for (const u of ns) { mx += p[u * 3]; my += p[u * 3 + 1]; mz += p[u * 3 + 2]; }
        const k2 = ns.size || 1;
        q[v * 3] = p[v * 3] + w * (mx / k2 - p[v * 3]); q[v * 3 + 1] = p[v * 3 + 1] + w * (my / k2 - p[v * 3 + 1]); q[v * 3 + 2] = p[v * 3 + 2] + w * (mz / k2 - p[v * 3 + 2]);
      }
      p = q;
    }
    for (let v = 0; v < nv2; v++) { p[v * 3] = O.poczatek[0] + (c0 + p[v * 3]) * k; p[v * 3 + 1] = O.poczatek[1] + (by0 - 2 + p[v * 3 + 1]) * k; p[v * 3 + 2] = O.poczatek[2] + (bz0 - 2 + p[v * 3 + 2]) * k; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setIndex(nv2 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    g.computeVertexNormals();
    return g;
  }
  // zestaw z `ziarno.js`: każde miejsce stoi w całości, bez cięć, w swojej barwie; obszar to bryła z objętości, a sieć, płat i parcela kory
  // to płat powierzchni mózgu. Kształty zostają w pamięci, więc schowane i pokazane wracają od razu
  const formy = new Map();
  // droga: cienkie włókna w jednej siatce. Rosną z obu końców ku środkowi, bo dyfuzja nie mówi, w którą stronę biegnie aktywność
  const rurki = new Map(), wzrostDrog = new Map();
  let klatkaDrog = 0;
  const nrReg = (x) => REG.findIndex((q) => q[0] === x) + 1;
  function rurkiDrogi(kod) {
    if (rurki.has(kod)) return rurki.get(kod);
    const D0 = droga(kod); if (!D0) return null;
    if (D0.bryla) { const n = nrReg(D0.bryla); if (!bryly.has(n)) bryly.set(n, bryla(n)); rurki.set(kod, bryly.get(n)); return bryly.get(n); }
    if (rysowana(kod)) { const g = rurkiPetli(kod); rurki.set(kod, g); return g; }
    // pierwsza połowa pliku pokazuje cały pęczek w obu półkulach, więc telefon bierze ją samą
    // droga, która przewodzi w jedną stronę, rośnie od swojego początku, inne z obu końców, bo dyfuzja nie mówi, w którą stronę biegnie aktywność
    const { n, L, od } = D0, wl = [], kier = jednokierunkowa(kod);
    // koniec włókna, który wystaje ponad powierzchnię narysowanego mózgu, odpada do pierwszego punktu w środku, nie dalej niż pięć punktów, czyli 8 mm
    const wMozgu = (q) => { const c = [Math.round((-Math.abs(L[q * 3]) - O.poczatek[0]) / O.krok), Math.round((L[q * 3 + 1] - O.poczatek[1]) / O.krok), Math.round((L[q * 3 + 2] - O.poczatek[2]) / O.krok)], f = 2 * NX * NY * NZ, a = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < NX && y < NY && z < NZ && vol[f + (y * NZ + z) * NX + x]; return a(c[0], c[1], c[2]) && a(c[0] - 1, c[1], c[2]) && a(c[0], c[1] - 1, c[2]) && a(c[0], c[1] + 1, c[2]) && a(c[0], c[1], c[2] + 1); };
    for (let i = 0; i < (PALEC ? n / 2 : n); i++) { let p0 = od[i], p1 = od[i + 1] - 1; if (!szkic(kod) && n > 60) { for (let q = 0; q < 5 && p1 - p0 > 8 && !wMozgu(p0); q++) p0++; for (let q = 0; q < 5 && p1 - p0 > 8 && !wMozgu(p1); q++) p1--; } const op = ((i * 73) % 100) / 400, jas = 0.7 + ((i * 41) % 100) / 330; wl.push({ L, od: p0, p: p1 - p0 + 1, s: kier ? ((i * 37) % 100) / 12 : 0, t: kier ? (u) => u + op : (u) => Math.min(u, 1 - u) * 2 + op, k: (u, c) => { c[0] = c[1] = c[2] = jas; } }); }
    const g = wstegi(THREE, wl);
    rurki.set(kod, g); return g;
  }
  // pętla narysowana ręką: cienka linia, którą biegnie światło w stronę znaną z badań anatomicznych, więc nie wygląda jak włókna ze skanu
  const uPlyn = { value: 0 }, uIle = { value: new Float32Array(7) }, uWidac = { value: new Float32Array(7).fill(1) }, uDruga = { value: new THREE.Color(BARWA_POSREDNIEJ) }, uWspolna = { value: new THREE.Color(BARWA_WSPOLNA) };
  function rurkiPetli(kod) {
    const { n, p, L, dys, czas, gr, odc } = droga(kod), B = PALEC ? 6 : 8, wl = [];
    for (let i = 0; i < n; i++) wl.push({ L, o: i * p * 3, t: (j) => czas[i * p + j], k: (j, c) => { c[0] = c[1] = c[2] = 1; } });
    const g = rurkiZ(wl, p, B), nm = g.getAttribute('normal').array, aD = new Float32Array(n * p * B), aP = new Float32Array(n * p * B);
    for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) for (let c = 0; c < B; c++) { const w = (i * p + j) * B + c; aD[w] = dys[i * p + j]; aP[w] = odc[i * p + j]; for (let q = 0; q < 3; q++) nm[w * 3 + q] *= gr[i]; }
    g.setAttribute('aD', new THREE.BufferAttribute(aD, 1)); g.setAttribute('aP', new THREE.BufferAttribute(aP, 1)); return g;
  }
  // Porcja światła ma jasne czoło i ogon, więc jej kierunek widać też na zatrzymanym obrazie, a im więcej niesie odcinek, tym jest większa i
  // jaśniejsza. Między skorupą a wewnętrzną częścią gałki bladej drogi biegną kilka milimetrów od siebie, więc wszystko jest tam o połowę mniejsze
  function matPetli(kolor, uCzas) {
    const m = new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.5, metalness: 0 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uT: uCzas, uF: uPlyn, uDr: uDruga, uWs: uWspolna, uIle, uWidac });
      s.vertexShader = 'attribute float aT; attribute float aD; attribute float aP; uniform float uF; uniform float uIle[7]; uniform float uWidac[7]; varying float vT; varying float vP; varying float vPu; varying float vWi;\n' + s.vertexShader.replace('#include <begin_vertex>',
        'int od = int(aP + 0.5); float osobna = od == 1 || od > 3 ? 1.0 : 0.0, fz = fract((aD - uF * mix(1.0, 0.5, osobna)) / mix(12.0, 6.0, osobna));\n'
        + '  vPu = uIle[od] * (fz < 0.78 ? pow(fz / 0.78, 2.6) : 1.0 - smoothstep(0.78, 1.0, fz)); vWi = uWidac[od]; vT = aT; vP = aP;\n'
        + '  vec3 transformed = position + normal * (mix(0.5, 0.34, osobna) + mix(1.0, 0.62, osobna) * vPu);');
      s.fragmentShader = 'uniform float uT; uniform vec3 uDr; uniform vec3 uWs; varying float vT; varying float vP; varying float vPu; varying float vWi;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', 'if (vT > uT) discard;\n#include <clipping_planes_fragment>')
        .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = (vP > 3.5 ? uDr : vP > 1.5 || vP < 0.5 ? uWs : diffuseColor.rgb) * min(1.0, mix(0.16, 0.34, vWi) + 1.1 * vPu);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * (0.1 + 0.12 * vWi + 1.1 * vPu + 0.9 * clamp(1.0 - (uT - vT) / 0.06, 0.0, 1.0) * step(uT, 1.3));');
    };
    m.customProgramCacheKey = () => 'petla-2'; return m;
  }
  // ta sama linia drugi raz, nad szkłem: pod nim traciła połowę jasności i ginęła między ziarnem
  function przezSzklo(g, mat0) {
    const m = mat0.clone(); m.onBeforeCompile = mat0.onBeforeCompile; m.customProgramCacheKey = mat0.customProgramCacheKey;
    m.transparent = true; m.opacity = 0.62; m.depthTest = false; m.depthWrite = false;
    const q = new THREE.Mesh(g, m); q.renderOrder = 23; q.frustumCulled = false; return q;
  }
  const petlaWidac = () => (stan.tryb === 'drogi' && rysowana(stan.droga)) || stan.zestaw.some((q) => q.widac && q.w.typ === 'droga' && rysowana(q.w.d));
  // przystanki pod korą świecą razem z pętlą, przezroczyste, więc linia przechodzi przez nie na oczach; jądro, które jest mniej aktywne, przygasa
  let przystG = null, plynie = 0, tPlyn = 0;
  const ciala = [], znaki = [], petla = { trasa: '', krok: -1, t: 0 };
  // rysunek ma przy sobie struktury, które łączy, bo bez nich linie zaczynały się i kończyły w pustym miejscu, a włókna ciała modzelowatego jego lity łuk,
  // bo z boku nie widać na nich mostu między półkulami (student, 2027-01-01)
  const PRZY_DRODZE = { ...Object.fromEntries(Object.entries(SZKICE).map(([k, s]) => [k, s.obok])), cc: [['ciało modzelowate', 0.5]] }, cialaObok = new Map();
  function cialoSzkicu() {
    const wZ = (k) => stan.zestaw.find((q) => q.w.typ === 'droga' && q.w.d === k);
    for (const [kod, xs] of Object.entries(PRZY_DRODZE)) {
      const z = wZ(kod), tak = z ? z.widac : stan.tryb === 'drogi' && stan.droga === kod;
      for (const [nazwa, moc] of xs) {
        const n = nrReg(nazwa), kl = kod + n;
        if (tak && !cialaObok.has(kl)) {
          if (!bryly.has(n)) bryly.set(n, bryla(n)); const pol = (SZKICE[kod] || {}).strona && forma({ typ: 'obszar', n, str: 0, gleb: true }), b = pol ? pol.g : bryly.get(n); if (!b) continue;
          const q = new THREE.Mesh(b, new THREE.MeshStandardMaterial({ color: '#d9cdb8', roughness: 0.6, metalness: 0, emissive: '#d9cdb8', emissiveIntensity: 0.3, transparent: true, opacity: moc, depthWrite: false })); q.renderOrder = 3; scene.add(q); cialaObok.set(kl, q);
        }
        // struktura, którą ktoś wybrał, stoi już w swojej barwie
        if (cialaObok.has(kl)) cialaObok.get(kl).visible = tak && !stan.zestaw.some((q) => q.widac && (q.w.n === n || q.w.zListy === n));
      }
    }
  }
  function przystanki() {
    cialoSzkicu();
    const tak = petlaWidac();
    if (tak && !przystG && droga('petla')) {
      przystG = new THREE.Group(); scene.add(przystG);
      // skorupa i wzgórze są duże i zasłaniały resztę, więc ledwie je widać; gałka blada, część wewnętrzna, na której drogi się schodzą, jest najjaśniejsza
      PRZYSTANKI.forEach((x, i) => {
        const n = x.o ? REG.findIndex((q) => q[0] === x.o) + 1 : 0; if (!n) return; if (!bryly.has(n)) bryly.set(n, bryla(n)); const b = bryly.get(n); if (!b) return;
        const kol = x.druga ? BARWA_POSREDNIEJ : '#d9cdb8', m = new THREE.MeshStandardMaterial({ color: kol, roughness: 0.6, metalness: 0, emissive: kol, transparent: true, depthWrite: false }), q = new THREE.Mesh(b, m);
        q.renderOrder = x.druga || x.tlo ? 3 : 4; przystG.add(q); ciala[i] = { m, o: x.tlo ? [0.1, 0.24] : x.druga ? [0.16, 0.42] : [0.3, 0.6], teraz: ZWYKLE };
      });
      // strzałka pobudza, poprzeczka hamuje
      for (const k of droga('petla').konce) for (const s of [1, -1]) {
        const os = k.s === 1 || k.s > 3, r = os ? 0.62 : 1, g = k.typ === '+' ? new THREE.ConeGeometry(1.9 * r, 4 * r, 20) : new THREE.CylinderGeometry(2.3 * r, 2.3 * r, 0.8 * r, 24);
        const m = new THREE.MeshStandardMaterial({ color: k.s === 1 ? ZLOTE : k.s > 3 ? BARWA_POSREDNIEJ : BARWA_WSPOLNA, roughness: 0.5, metalness: 0, emissiveIntensity: 0.35, transparent: true }), q = new THREE.Mesh(g, m); m.emissive.copy(m.color);
        q.position.set(k.p[0] * s, k.p[1], k.p[2]); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(k.t[0] * s, k.t[1], k.t[2]).normalize()); q.renderOrder = 24; m.depthTest = false; q.visible = false; przystG.add(q); znaki.push({ q, m, s: k.s });
      }
    }
    if (przystG) przystG.visible = tak;
    if (!tak) { if (petla.trasa) naKrok('', -1); petla.t = 0; return; }
    if (cicho()) stoi(); else if (!plynie) { tPlyn = performance.now(); plynie = requestAnimationFrame(plyn); }
  }
  // trasa i krok stoją na <html>, więc podpisy, nazwy dróg i kroki pod mózgiem idą razem ze światłem
  function naKrok(trasa, krok) { petla.trasa = trasa; petla.krok = krok; const h = document.documentElement; if (trasa) { h.dataset.petla = trasa; h.dataset.petlaKrok = krok; } else { delete h.dataset.petla; delete h.dataset.petlaKrok; } }
  const swiatlo = () => {
    ciala.forEach((c) => { const u = Math.min(1, c.teraz); c.m.opacity = c.o[0] + (c.o[1] - c.o[0]) * u; c.m.emissiveIntensity = 0.12 + 0.55 * u; });
    const gotowa = czasDrogi('petla').u.value > 1.1; znaki.forEach((z) => { z.q.visible = gotowa; z.m.opacity = 0.3 + 0.7 * uWidac.value[z.s]; });
  };
  // bez animacji wszystko stoi: obie drogi jednakowo widoczne, a porcje światła pokazują kierunek
  function stoi() { naKrok('', -1); uIle.value.fill(0.7); uWidac.value.fill(1); ciala.forEach((c) => { c.teraz = 0.6; }); swiatlo(); rysuj(); }
  function plyn(t) {
    plynie = 0; if (!petlaWidac() || cicho()) return;
    plynie = requestAnimationFrame(plyn);
    const dt = Math.min(t - tPlyn, 100); if (dt < (PALEC ? 31 : 14)) return; tPlyn = t;
    const rb = scena.getBoundingClientRect(); if (document.hidden || rb.bottom < 0 || rb.top > innerHeight) return;
    // najpierw linie, światło rusza, kiedy wszystkie już stoją
    const stoja = czasDrogi('petla').u.value > 1.2, T = stoja ? TRASY[petla.trasa || 'b'] : null;
    if (stoja) {
      if (!petla.trasa) { petla.t = 0; naKrok('b', 0); } else if ((petla.t += dt / 1000) > T.koniec) { petla.t = 0; naKrok(petla.trasa === 'b' ? 'p' : 'b', 0); }
      const A = TRASY[petla.trasa], k = A.kroki.reduce((m, q, i) => (petla.t >= q.t ? i : m), 0); if (k !== petla.krok) naKrok(petla.trasa, k);
      const e = 1 - Math.exp(-dt / 320), cel = A.widac.map((w) => w * ZWYKLE), ca = ciala.map(() => ZWYKLE); A.kroki.slice(0, k + 1).forEach((q) => { cel[q.s] = q.ile; ca[q.o] = q.ile; });
      for (let i = 0; i < 7; i++) { uIle.value[i] += (cel[i] - uIle.value[i]) * e; uWidac.value[i] += (A.widac[i] - uWidac.value[i]) * e; }
      ciala.forEach((c, i) => { c.teraz += (ca[i] - c.teraz) * e; });
    } else { uIle.value.fill(0); uWidac.value.fill(1); }
    swiatlo(); uPlyn.value = (uPlyn.value + dt * 0.015) % 12; rysuj();
  }
  document.addEventListener('kogni-ruch', () => { petla.t = 0; naKrok('', -1); przystanki(); });
  const czasDrogi = (kod) => { if (!wzrostDrog.has(kod)) wzrostDrog.set(kod, { u: { value: cicho() ? 9 : 0 }, t0: performance.now() }); return wzrostDrog.get(kod); };
  function rosnaDrogi() {
    if (klatkaDrog) return;
    const krok = () => { klatkaDrog = 0; let zyje = false; for (const [kod, w] of wzrostDrog) if (w.u.value < 1.35) { w.u.value = cicho() ? 9 : (performance.now() - w.t0) / (rysowana(kod) ? 4200 : 1700); zyje = true; } if (!zyje) return; rysuj(); klatkaDrog = requestAnimationFrame(krok); };
    klatkaDrog = requestAnimationFrame(krok);
  }
  document.addEventListener('kogni-ruch', () => { for (const w of wzrostDrog.values()) { w.u.value = cicho() ? 9 : 0; w.t0 = performance.now(); } rosnaDrogi(); rysuj(); });
  // Przepływ w drogach, których kierunek jest znany z anatomii (jego *ok for both*, 2027-01-01, o świetle w drogach, każda ze swoim źródłem): kiedy droga
  // już stoi, światło biegnie nią od początku do końca. Drogi, które przewodzą w obie strony, świecą równo
  const uMocDrog = { value: 0 }, uDrogaSw = { value: 0 };
  let klatkaSw = 0, tSw = 0;
  const drogiZeSwiatlem = () => [stan.tryb === 'drogi' ? stan.droga : '', ...stan.zestaw.filter((q) => q.widac && q.w.typ === 'droga').map((q) => q.w.d)].filter((k) => k && jednokierunkowa(k));
  function swiatloDrog() {
    if (cicho()) { uMocDrog.value = 0; return; }
    if (klatkaSw || !drogiZeSwiatlem().length) return;
    tSw = performance.now(); klatkaSw = requestAnimationFrame(krokSwiatla);
  }
  function krokSwiatla(t) {
    klatkaSw = 0; const ks = drogiZeSwiatlem(); if (!ks.length || cicho()) { uMocDrog.value = 0; if (cicho()) rysuj(); return; }
    klatkaSw = requestAnimationFrame(krokSwiatla);
    const dt = Math.min(t - tSw, 100); if (dt < (PALEC ? 31 : 14)) return; tSw = t;
    const rb = scena.getBoundingClientRect(); if (document.hidden || rb.bottom < 0 || rb.top > innerHeight) return;
    const stoja = ks.every((k) => czasDrogi(k).u.value > 1.3); uMocDrog.value += ((stoja ? 1 : 0) - uMocDrog.value) * (1 - Math.exp(-dt / 350));
    uDrogaSw.value = (uDrogaSw.value + dt * 0.042) % 48; rysuj();
  }
  document.addEventListener('kogni-ruch', () => swiatloDrog());
  // na tkance barwa drogi schodzi ku kości, żeby pęczek wyglądał na część preparatu, a nie na naklejkę
  const matDrogi = (kod, kolor) => rysowana(kod) ? matPetli(ZLOTE, czasDrogi(kod).u) : matWlokien(widok() === 'anatomia' ? '#' + new THREE.Color(kolor).lerp(new THREE.Color('#dcc7a8'), 0.4).getHexString() : kolor, czasDrogi(kod).u, ...(jednokierunkowa(kod) ? [uMocDrog, uDrogaSw] : []));
  function forma(w) {
    if (w.typ === 'droga') {
      const g = rurkiDrogi(w.d);
      if (!g) wczytajDroge(w.d, O).then(() => { if (stan.droga === w.d || stan.zestaw.some((q) => q.w.d === w.d)) wszystko(); }).catch(() => {});
      const D0 = droga(w.d); return !g ? null : D0 && D0.bryla ? { g, n: nrReg(D0.bryla) } : { g, n: 0, droga: w.d };
    }
    const st = Math.max(0, korIdx.indexOf(geo.index)), kl = w.typ + (w.kody ? w.kody[0] : w.ks ? w.ks.join('.') : w.p || (w.n ? w.n + '/' + (w.str ?? '') : w.k)) + '|' + st;
    if (formy.has(kl)) return formy.get(kl);
    // obszar przy włóknach to ta sama bryła, co w Obszarach, tylko po jednej stronie; do 2027-01-01 kora stała wtedy jako cienka powłoka i znikała (`przepusc`)
    let g = null, n = w.typ === 'obszar' ? w.n : 0;
    if (w.typ === 'parcela' && w.k >= 400) n = REG.findIndex((x) => x[0] === nazwaParceli(w.k)) + 1;
    if (n) {
      if (!bryly.has(n)) bryly.set(n, bryla(n));
      g = bryly.get(n);
      // struktura pod korą z Połączeń leży w jednej półkuli, a bryła ma obie
      if (g && (w.typ === 'parcela' || (w.str !== undefined && w.str !== 2))) { const px = g.getAttribute('position').array, z = g.index.array, t = [], prawa = w.typ === 'obszar' ? !!w.str : !!stronaPar(w.k), b = g; for (let i = 0; i < z.length; i += 3) if (px[z[i] * 3] > 0 === prawa) t.push(z[i], z[i + 1], z[i + 2]); g = new THREE.BufferGeometry(); g.setAttribute('position', b.getAttribute('position')); g.setAttribute('normal', b.getAttribute('normal')); g.setIndex(t); }
    } else {
      if (w.typ === 'parcela' && !vpar) return null;
      const jest = new Uint8Array(nv), z = geo.index.array, t = [];
      for (let i = 0; i < nv; i++) jest[i] = (w.typ === 'siec' ? yeo[i] && FAM[yeo[i] - 1].includes(w.kody[0]) : w.typ === 'plat' ? platPola(allen[i]) === w.p : w.ks ? w.ks.includes(vpar[i]) : vpar[i] === w.k) ? 1 : 0;
      for (let i = 0; i < z.length; i += 3) if (jest[z[i]] && jest[z[i + 1]] && jest[z[i + 2]]) t.push(z[i], z[i + 1], z[i + 2]);
      if (t.length) { g = new THREE.BufferGeometry(); g.setAttribute('position', geo.getAttribute('position')); g.setAttribute('normal', geo.getAttribute('normal')); g.setIndex(new THREE.Uint32BufferAttribute(t, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -18, 8), 130); }
    }
    const f = g ? { g, n } : null; formy.set(kl, f); return f;
  }
  const siatkaFormy = (f, kolor) => { const m = f.droga ? naPiksel(new THREE.Mesh(f.g, matDrogi(f.droga, kolor))) : new THREE.Mesh(f.g, new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.5, metalness: 0, emissive: kolor, emissiveIntensity: 0.1, side: f.n ? THREE.FrontSide : THREE.DoubleSide })); m.layers.enable(1); if (f.droga) { m.userData.droga = f.droga; rosnaDrogi(); if (rysowana(f.droga)) m.add(przezSzklo(f.g, m.material)); } return m; };
  // Przy włóknach wybrane miejsca stoją dalej, w swojej barwie i przezroczyste, więc widać i miejsce, i włókna, które się w nim kończą (jego słowa, 2027-01-01:
  // *we should have the regions still shown, now only the polaczenia are visible*; wcześniej powłoka o kryciu 0,3 malowana przed ścianą cięcia, więc ściana ją
  // zasłaniała). Miejsce maluje się po ścianach i włóknach, a przed szkłem kory. Dziecko bez barwy kładzie najpierw samą głębię, inaczej fałdy bryły prześwitują
  // przez siebie i robią plamy. W pełnym mózgu zostaje sam jego cień na korze (`poziomSzkla`)
  const samaGlebia = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });
  function przepusc(m, w) {
    if (stan.tryb !== 'polaczenia' || w.typ === 'droga') return 0;
    // jądro pod korą zostaje pełne, bo jest małe i leży tam, gdzie włókna się kończą
    if ((w.typ === 'parcela' && w.k >= 400) || w.gleb) return 0;
    m.material.transparent = true; m.material.opacity = w.typ === 'obszar' ? 0.52 : 0.45; m.layers.disable(1); m.userData.zWloknami = true;
    const q = new THREE.Mesh(m.geometry, samaGlebia); q.renderOrder = 8.9; m.add(q);
    return 9;
  }
  function zestawNaScenie() {
    for (const p of piny) { scene.remove(p.m); if (p.cien) scene.remove(p.cien); }
    piny.length = 0;
    stan.zestaw.forEach((q, i) => {
      const f = forma(q.w); if (!f) return;
      const m = siatkaFormy(f, q.kolor); m.visible = q.widac;
      m.renderOrder = (przepusc(m, q.w) || -1) + i * 0.01; if (f.n && q.w.typ === 'obszar' && q.w.str === undefined) m.userData.n = f.n;
      let cien = null;
      if (f.n) { cien = new THREE.Mesh(f.g, new THREE.MeshBasicMaterial({ color: q.kolor, transparent: true, opacity: 0.42, depthTest: false, depthWrite: false })); cien.renderOrder = 10; scene.add(cien); }
      scene.add(m); piny.push({ id: q.id, n: m.userData.n || 0, m, cien, widac: q.widac });
    });
    cienie();
  }
  // na tkance i na skanie cień bryły z drugiej półkuli padał na ścianę cięcia i wyglądał jak druga struktura (przegląd 2026-12-23), więc
  // tam bryła stoi bez cienia
  function cienie() { for (const p of piny) if (p.cien) p.cien.visible = p.widac && !widok() && szk >= 1; }

  // zaznaczenie i tryb z Atlasu
  const zStanu = (d) => {
    if (!d) return;
    stan.tryb = d.tryb || stan.tryb;
    stan.zestaw = d.zestaw || []; stan.miejsca = d.miejsca || []; stan.pokaz = d.pokaz === undefined ? 'od' : d.pokaz;
    stan.lit = new Set(d.lit || []); stan.zaz = !!d.wybor;
    stan.obszar = d.wybor && d.wybor.typ === 'obszar' ? d.wybor.n : 0;
    stan.plat = d.wybor && d.wybor.typ === 'plat' ? d.wybor.p : '';
    stan.parcela = d.wybor && d.wybor.typ === 'parcela' ? d.wybor.k : -1;
    stan.droga = d.wybor && d.wybor.typ === 'droga' ? d.wybor.d : '';
    stan.ks = new Set(d.ks && d.ks.length ? d.ks : stan.parcela >= 0 ? [stan.parcela] : []);
    stan.miejsce = d.miejsce || null; stan.zazId = d.zazId || ''; stan.wPolu = !!d.wPolu;
    if (stan.tryb === 'polaczenia' || stan.zestaw.some((q) => q.w.typ === 'parcela')) zPolaczeniami();
  };
  zStanu(siatka.__stan);
  siatka.addEventListener('atlas-widok', () => { zamknij(); cienie(); wszystko(); });
  // doszła pełna tkanka: ściany i obrysy liczą się na niej jeszcze raz, a włókna, widok i zaznaczenie stoją
  siatka.addEventListener('atlas-tkanka', () => { srodek.zapomnij(); poziomSzkla(); lica(true); rysuj(); });
  let bylStan = '';
  siatka.addEventListener('atlas-wybor', (e) => {
    // inny widok albo zdjęte zaznaczenie chowa nazwę części, bo nazywała coś, czego już nie ma (przegląd 2026-11-11)
    const byl = stan.tryb, d = e.detail, teraz = JSON.stringify([d.tryb, d.lit, d.wybor, d.wPolu, (d.zestaw || []).map((q) => [q.id, q.kolor, q.widac])]);
    zStanu(d);
    if (stan.tryb !== byl || !d.wybor) zamknij();
    // „od” i „między” zmieniają same włókna, więc kora, bryły i ściany cięć stoją, jak stały
    if (teraz === bylStan && stan.tryb === 'polaczenia' && D) { luki(); rysuj(); } else wszystko();
    bylStan = D ? teraz : '';
    // po wyborze czytelnika adres niesie kamerę także wtedy, gdy ręka jej nie ruszyła: link do kilku miejsc otwierał się z innej strony (audyt 2026-12-31)
    if (e.detail.wlasny && (e.detail.wybor || stan.zestaw.length)) { ruszyl = true; siatka.dispatchEvent(new CustomEvent('atlas-kadr')); }
    if (!e.detail.klik && !e.detail.stoi) kuWyborowi(false);
  });
  // cięcia otwarcia wróciły, na przykład po zdjęciu wyboru: wraca też ich kadr
  siatka.addEventListener('atlas-otwarcie', () => { if (!zPrzodu || bliski) return; bliski = oba = true; if (!ruszony) obroc(kierunek, false); });
  // cięcie od lewej, które zrobił Atlas, pokazuje swoją ścianę: kiedy patrzymy na nią prawie z krawędzi, mózg obraca się na ukos
  const naSciane = () => setTimeout(() => {
    if (!P.tnie.x[0] || P.tnie.y.some(Boolean) || P.tnie.z.some(Boolean)) return;
    if (camera.position.clone().sub(controls.target).normalize().x > -0.5 || patrzy.x > -0.5) obroc(UKOS, false);
  }, 0);
  siatka.addEventListener('atlas-punkt', naSciane); siatka.addEventListener('atlas-ciecia', naSciane);
  siatka.addEventListener('atlas-ku-wyborowi', () => kuWyborowi(false));
  // gałka się rusza: płaszczyzny od razu, ściany raz na klatkę
  // ruchem jest tylko to, co robi ręka: ↻ i wybór z listy też zmieniają cięcia dwa razy pod rząd, a mają od razu dać pełny obraz. Słucha w fazie
  // przechwytywania, bo uchwyt szyby zatrzymuje swoje zdarzenia
  let reka = false, palec = false;
  addEventListener('pointerdown', (e) => { if (e.isPrimary && e.target.closest && e.target.closest('.at-cie,.at-3d-scena')) reka = palec = true; }, true);
  addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End)/.test(e.key) && e.target.closest && e.target.closest('.at-gal')) reka = true; }, true);
  const stanelo = () => { clearTimeout(stanie); ruchT = 0; if (!wRuchu) return; wRuchu = false; licaCzeka = true; rysuj(); };
  for (const z of ['pointerup', 'pointercancel']) addEventListener(z, (e) => { if (!e.isPrimary) return; reka = palec = false; stanelo(); }, true);
  addEventListener('keyup', () => { if (palec) return; reka = false; stanelo(); }, true);
  siatka.addEventListener('atlas-pudlo', (e) => {
    P = e.detail; ustawPlaszczyzny(); pokazPodKora(); sprawdzKadr(P.tnie); licaCzeka = true; rysuj();
    // ruch trwa, póki zmiany idą jedna za drugą; na wolnym telefonie klatka bywa długa, więc przerwa jest szeroka, a puszczony palec kończy ją od razu
    const t = performance.now(); wRuchu = reka && t - ruchT < 400; ruchT = t;
    clearTimeout(stanie); stanie = setTimeout(stanelo, 400);
  });

  // wskazanie nazywa część pod wskaźnikiem w kroju znacznika przekrojów: w trybie Obszary strukturę Allena i jej płat, w trybie Sieci
  // sieć Yeo i sieci strony; klik zaznacza to samo, co klik w przekroju, a karta zaznaczenia wczytuje się pod mózgiem bez przewijania
  // (jego słowa, 2026-11-11: *clicking on the 3d brain should highlight the structure and open its card below in the background.
  // hovering over should display a name of the part*); dymek po kliknięciu zszedł
  const nazwa = el.querySelector('.at-3d-nazwa');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const zamknij = () => { if (nazwa) nazwa.hidden = true; };
  // jądra, komory i nazwane drogi istoty białej nazywa każdy tryb, jak w `ziarno.js`
  const nazwane = (a) => RODZAJ[a] === 'gleb' || RODZAJ[a] === 'komora' || (RODZAJ[a] === 'biala' && !/^istota biała/.test(NAZWY[a]));
  function opis(a, y, p) {
    // Połączenia: struktura pod wskaźnikiem albo struktura parceli, jej sieci i, przy zaznaczeniu, włókna do zaznaczonej parceli
    if (stan.tryb === 'polaczenia') {
      if (!p || !D) return '';
      const k = p - 1, sel = stan.parcela, st = a && RODZAJ[a] !== 'biala' && RODZAJ[a] !== 'komora' ? NAZWY[a] : nazwaParceli(k);
      return '<span><b>' + esc(st) + '</b></span>' + sieciParceli(k).map((c) => '<span class="wk-kod-dalej"><b style="color:' + KOL[c] + '">' + c + '</b> ' + esc(NAZWA[c] || '') + '</span>').join('')
        + (sel >= 0 && sel !== k && partnerzyZaz && partnerzyZaz.has(k) ? '<span class="wk-kod-dalej wk-kod-wlokna">włókna</span>' : '')
        + (sel >= 0 && sel !== k && razemSlowa(D, sel, k) ? '<span class="wk-kod-dalej">' + razemSlowa(D, sel, k) + '</span>' : '');
    }
    // jądro pod korą nazywa się w każdym widoku, bo w Sieciach i Płatach nie ma sieci ani płata (2026-11-16)
    const jadro = a && nazwane(a) && A2R[a] && REG[A2R[a] - 1] ? A2R[a] : 0;
    if (jadro && stan.tryb !== 'obszary') return '<span><b>' + esc(REG[jadro - 1][0]) + '</b></span>';
    if (stan.tryb === 'platy') { const p = platPola(a); return p ? '<span><b>' + esc(p) + '</b></span>' : ''; }
    if (stan.tryb === 'obszary') {
      const r = a ? A2R[a] : 0;
      if (!r) return '';
      const reg = REG[r - 1];
      return '<span><b>' + esc(NAZWY[a]) + '</b>' + (reg && reg[2] ? ' ' + esc(reg[2]) : '') + '</span>';
    }
    if (!y) return '';
    const sie = O.sieci[y - 1];
    return '<span class="wk-kod-yeo">' + esc(sie[0]) + '</span>' + sie[1].map((c, j) => '<span' + (j ? ' class="wk-kod-dalej"' : '') + '><b style="color:' + KOL[c] + '">' + c + '</b> ' + esc(NAZWA[c] || '') + '</span>').join('');
  }
  function nazwij(t, x, yy, kod) {
    const h = kod ? '<span><b>' + esc(nazwaDrogi(kod)) + '</b></span>' : t ? opis(t[0], t[1], t[2]) : '';
    if (!h || !nazwa) { zamknij(); return; }
    nazwa.innerHTML = h;
    nazwa.hidden = false;
    // na prawo od wskaźnika, a gdzie tam brak miejsca na ekranie, na lewo, i nigdy poza ekranem
    const rb = el.getBoundingClientRect(), w = nazwa.offsetWidth, E = document.documentElement.clientWidth;
    const L = x + 14 + w <= E - 4 ? x + 14 : x - 14 - w >= 4 ? x - 14 - w : 4;
    nazwa.style.left = L - rb.left + 'px';
    nazwa.style.top = Math.max(0, yy - rb.top - 10) + 'px';
  }
  const ray = new THREE.Raycaster(), mysz = new THREE.Vector2();
  // droga pod wskaźnikiem: siatka rurki trzyma sam środek włókna, więc promień w nią nie trafia; liczy się najbliższy punkt włókna na ekranie, do 8 px
  // od kursora i do 14 px od palca, a z kilku ten, który leży bliżej oka (audyt 2026-12-31: żaden klik we włókna nie działał)
  const macPV = new THREE.Matrix4();
  function drogaPod(e) {
    const rb = renderer.domElement.getBoundingClientRect(), mx = e.clientX - rb.left, my = e.clientY - rb.top, prog = e.pointerType === 'touch' ? 14 : 8;
    const kody = piny.filter((p) => p.widac && p.m.userData.droga).map((p) => p.m.userData.droga).concat(wybrane ? wybrane.children.map((m) => m.userData.droga).filter(Boolean) : []);
    if (!kody.length) return '';
    camera.updateMatrixWorld(); const E = macPV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, W2 = rb.width / 2, H2 = rb.height / 2;
    let naj = '', gl = Infinity;
    for (const kod of new Set(kody)) {
      const D0 = droga(kod); if (!D0) continue;
      const L = D0.L;
      for (let i = 0; i < L.length; i += 3) {
        const x = L[i], y = L[i + 1], z = L[i + 2], w = E[3] * x + E[7] * y + E[11] * z + E[15]; if (w <= 0 || w >= gl) continue;
        const dx = ((E[0] * x + E[4] * y + E[8] * z + E[12]) / w + 1) * W2 - mx, dy = (1 - (E[1] * x + E[5] * y + E[9] * z + E[13]) / w) * H2 - my;
        if (dx * dx + dy * dy < prog * prog) { gl = w; naj = kod; }
      }
    }
    return naj;
  }
  const usuniete = (q) => q.x < P.x[0] || q.x > P.x[1] || q.y < P.y[0] || q.y > P.y[1] || q.z < P.z[0] || q.z > P.z[1];
  function trafienie(e) {
    const r = renderer.domElement.getBoundingClientRect();
    mysz.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mysz, camera);
    // przypięta bryła bierze klik przed tkanką, bo jej cień leży na wierzchu: klik trafia w to, co oko widzi na górze (2026-11-16)
    const naPinie = ray.intersectObjects(piny.filter((p) => p.widac && p.n).map((p) => p.m), false);
    for (const h of naPinie.concat(ray.intersectObjects([...(kora.visible ? [kora] : []), ...Object.values(lico).map((L) => L.m)], false))) {
      if (h.object.userData.n) {
        // bryła przypiętego obszaru: struktura pola, w którym leży punkt, albo najbliższego pola tej bryły
        const n = h.object.userData.n, xi = Math.round((-Math.abs(h.point.x) - O.poczatek[0]) / k), yi = Math.round((h.point.y - O.poczatek[1]) / k), zi = Math.round((h.point.z - O.poczatek[2]) / k);
        let a = 0;
        for (let r = 0; r <= 2 && !a; r++) for (let dy = -r; dy <= r && !a; dy++) for (let dz = -r; dz <= r && !a; dz++) for (let dx = -r; dx <= r && !a; dx++) {
          const x = xi + dx, y = yi + dy, z = zi + dz;
          if (x < 0 || y < 0 || z < 0 || x >= NX || y >= NY || z >= NZ) continue;
          const v = vol[2 * NX * NY * NZ + (y * NZ + z) * NX + x];
          if (v && (v === n || wyzej(v, n))) a = v;
        }
        return [a || n, 0, 0];
      }
      if (h.object === kora) {
        if (usuniete(h.point)) continue;
        const f = h.face;
        let best = f.a, bd = Infinity;
        for (const i of [f.a, f.b, f.c]) { const d = (pos[i * 3] - h.point.x) ** 2 + (pos[i * 3 + 1] - h.point.y) ** 2 + (pos[i * 3 + 2] - h.point.z) ** 2; if (d < bd) { bd = d; best = i; } }
        return [allen[best], yeo[best], vpar && vpar[best] >= 0 ? vpar[best] + 1 : 0];
      }
      const pl = plastry[h.object.userData.id];
      if (!pl || !h.uv) continue;
      const c = Math.min(pl.T.W - 1, Math.floor(h.uv.x * pl.T.W)), rr = Math.min(pl.T.H - 1, Math.floor((1 - h.uv.y) * pl.T.H)), i = rr * pl.T.W + c;
      // poza tkanką ściana jest przezroczysta, ale komora ją zamyka: wskazanie w komorze nie sięga ściany komory za nią
      if (RODZAJ[pl.A.v[i]] === 'komora') return [pl.A.v[i], 0, 0];
      if (pl.T.v[i] <= 127) { if (pl.K && pl.K[i]) return null; continue; }
      const czyKora = pl.B.v[i] < 128 && RODZAJ[pl.A.v[i]] === 'kora';
      return [pl.A.v[i], czyKora ? pl.Y.v[i] : 0, pl.PAR ? pl.PAR[i] : 0];
    }
    return null;
  }
  // kółko przybliża mózg, kiedy wskaźnik jest na nim; nad pustym miejscem sceny przewija stronę, bo scena na komputerze ma całą
  // szerokość strony i inaczej strona nie dałaby się przewinąć kółkiem przez mózg
  geo.computeBoundingSphere();
  const kula = geo.boundingSphere, sr = new THREE.Vector3();
  scena.addEventListener('wheel', (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    sr.copy(kula.center).project(camera);
    const cx = r.left + ((sr.x + 1) / 2) * r.width, cy = r.top + ((1 - sr.y) / 2) * r.height;
    const pr = (kula.radius / (camera.position.distanceTo(kula.center) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))) * (r.height / 2);
    if (Math.hypot(e.clientX - cx, e.clientY - cy) > pr * 0.85) e.stopPropagation();
  }, { capture: true, passive: true });
  // szybę chwyta się tylko za złoty uchwyt na jej górnym brzegu (jego słowa, 2026-12-30: *changing the slide on the brain should work only
  // in this yellow bar, otherwise it slides when I want to rotate*; wcześniej za całe wolne szkło), a wszędzie indziej przeciągnięcie obraca (
  // *letting people grab the pane itself and push it through the brain, with the sliders kept for precision*, *show me*)
  function szklo(e) {
    if (uSzyb.value < 0.15) return null;   // szyby, której nie widać, nie da się chwycić
    const r = renderer.domElement.getBoundingClientRect();
    mysz.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mysz, camera);
    for (const h of ray.intersectObjects(Object.values(lico).map((L) => L.r), false)) {
      // pole uchwytu jest większe niż kreska, a pod palcem jeszcze większe; liczone w milimetrach szyby
      const id = h.object.userData.id, uR = h.object.material.uniforms.uR.value, palec = e.pointerType === 'touch' || !e.pointerType;
      if (Math.abs(h.uv.x - 0.5) * uR.x > (palec ? 24 : 17) || (1 - h.uv.y) * uR.y > (palec ? 15 : 9)) continue;
      if (ray.intersectObject(kora, false).some((q) => q.distance < h.distance - 1 && !usuniete(q.point))) return null;
      return { id, os: id[0], j: Number(id[1]), p: h.point.clone(), v: lico[id].mm };
    }
    return null;
  }
  const oswietl = (id) => { if (id === jasna) return; jasna = id; for (const q in lico) lico[q].r.material.uniforms.uH.value = q === id ? 1 : 0; rysuj(); };
  let trzymam = null;
  scena.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const h = szklo(e);
    if (!h) return;
    e.stopPropagation(); e.preventDefault();
    // ruch palca mierzy się wzdłuż osi cięcia widzianej na ekranie; oś patrząca prosto w oko jest krótka, więc dostaje najmniejszą miarę
    const rr = renderer.domElement.getBoundingClientRect(), ekr = (q) => { const s = q.clone().project(camera); return [s.x * rr.width / 2, -s.y * rr.height / 2]; };
    const dalej = h.p.clone(); dalej[h.os] += 10;
    const [ax, ay] = ekr(h.p), [bx, by] = ekr(dalej), dl = Math.hypot(bx - ax, by - ay) || 1;
    trzymam = { ...h, x: e.clientX, y: e.clientY, ux: (bx - ax) / dl, uy: (by - ay) / dl, miara: Math.max(0.9, dl / 10) };
    scena.setPointerCapture(e.pointerId); scena.classList.add('at-pcha'); zamknij(); oswietl(h.id);
    siatka.dispatchEvent(new CustomEvent('atlas-pchnij', { detail: { os: h.os, j: h.j, trzyma: true } }));
  }, true);
  scena.addEventListener('pointermove', (e) => {
    if (!trzymam) return;
    e.stopPropagation();
    const q = trzymam, d = ((e.clientX - q.x) * q.ux + (e.clientY - q.y) * q.uy) / q.miara;
    siatka.dispatchEvent(new CustomEvent('atlas-pchnij', { detail: { os: q.os, j: q.j, mm: q.v + d, trzyma: true } }));
  }, true);
  const puscSzklo = (e) => { if (!trzymam) return; e.stopPropagation(); siatka.dispatchEvent(new CustomEvent('atlas-pchnij', { detail: { os: trzymam.os, j: trzymam.j, trzyma: false } })); trzymam = null; scena.classList.remove('at-pcha'); oswietl(''); };
  scena.addEventListener('pointerup', puscSzklo, true); scena.addEventListener('pointercancel', puscSzklo, true);
  // palec na szkle pcha szybę, a nie stronę
  scena.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && szklo(e.touches[0])) e.preventDefault(); }, { passive: false, capture: true });
  let start = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { start = [e.clientX, e.clientY, performance.now()]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!start || e.button !== 0) { start = null; return; }
    const [sx, sy, t0] = start; start = null;
    // palec drży bardziej niż mysz, więc stuknięcie znosi 12 px ruchu
    const palec = e.pointerType === 'touch';
    if (Math.hypot(e.clientX - sx, e.clientY - sy) > (palec ? 12 : 5) || performance.now() - t0 > 600) return;
    // na telefonie stuknięcie w mózg zamyka otwartą listę i niczego nie wybiera, a obrót ją zostawia (przegląd 2027-01-01: student zamykał listę
    // i gubił wybrany hipokamp)
    if (renderer.domElement.closest('.at-ark-otw')) { renderer.domElement.dispatchEvent(new CustomEvent('at-zamknij', { bubbles: true })); return; }
    // w Drogach klik bierze drogę, której włókno leży pod wskaźnikiem
    if (stan.tryb === 'drogi') {
      const kod = drogaPod(e);
      if (kod) siatka.dispatchEvent(new CustomEvent('atlas-klik', { detail: { typ: 'droga', d: kod, ...(e.shiftKey ? { shift: true } : {}) } }));
      return;
    }
    const t = trafienie(e), cx = e.clientX, cy = e.clientY;
    clearTimeout(tKlik);
    // klik czeka 250 ms, więc dwuklik tylko wraca do widoku startowego; palec nie ma wskazania, więc stuknięcie też nazywa część
    tKlik = setTimeout(() => {
      if (!t) return;
      let w = null;
      const jadro = t[0] && nazwane(t[0]) && A2R[t[0]] ? A2R[t[0]] : 0;
      if (stan.tryb === 'polaczenia') { const n = t[0] ? A2R[t[0]] : 0; if (n) w = { typ: 'obszar', n, ...(t[2] ? { str: stronaPar(t[2] - 1) } : {}) }; else if (t[2]) w = { typ: 'parcela', k: t[2] - 1 }; }
      else if (jadro && stan.tryb !== 'obszary') w = { typ: 'obszar', n: jadro };
      else if (stan.tryb === 'platy') { const p = platPola(t[0]); if (p) w = { typ: 'plat', p }; }
      else if (stan.tryb === 'obszary') { const r = t[0] ? A2R[t[0]] : 0; if (r) w = { typ: 'obszar', n: r }; }
      else if (t[1] && O.sieci[t[1] - 1][1].length) w = { typ: 'siec', kody: O.sieci[t[1] - 1][1].slice() };
      if (w) siatka.dispatchEvent(new CustomEvent('atlas-klik', { detail: e.shiftKey ? { ...w, shift: true } : w }));
      if (palec) { nazwij(t, cx, cy); clearTimeout(tNazwa); tNazwa = setTimeout(zamknij, 3000); } // na telefonie nazwa nie zostaje na mózgu
    }, 250);
  });
  let ruch = 0, ostatni = null;
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    if (e.buttons) { zamknij(); return; }
    ostatni = e;
    if (ruch) return;
    ruch = requestAnimationFrame(() => { ruch = 0; if (trzymam) return; const s = szklo(ostatni); oswietl(s ? s.id : ''); scena.classList.toggle('at-na-szkle', !!s); if (s) { zamknij(); naHot(0); return; } const kod = drogaPod(ostatni), t = trafienie(ostatni); nazwij(t, ostatni.clientX, ostatni.clientY, kod); if (stan.tryb === 'polaczenia') naHotPar(t && t[2] ? t[2] - 1 : -1); else naHot(t ? A2R[t[0]] || 0 : 0); });
  });
  // wskazana struktura jaśnieje w 3D jak w przekrojach (przegląd 2026-11-11), kolory liczą się na nowo tylko przy zmianie
  function naHot(r) { if (stan.tryb === 'sieci' || stan.tryb === 'polaczenia') r = 0; if (r === stan.hot) return; stan.hot = r; koloruj(); rysuj(); }
  // w Połączeniach bez zaznaczenia parcela pod wskaźnikiem jaśnieje; przy zaznaczeniu barwy stoją, a wskazanie tylko nazywa
  function naHotPar(k) { if (k === stan.hotPar) return; stan.hotPar = k; if (stan.parcela < 0) { koloruj(); rysuj(); } }
  renderer.domElement.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { zamknij(); naHot(0); naHotPar(-1); if (!trzymam) oswietl(''); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') zamknij(); });
  controls.addEventListener('start', zamknij);
  controls.addEventListener('change', rysuj);

  // suwaki cięć wokół mózgu w widoku startowym (jego słowa, 2026-11-16: *make the suwaki above, below, and to the right of the brain in
  // 3d. keep the 2d brains where they are. Mind to show it well on mobile*): nad mózgiem lewa i prawa, lewa po lewej (jego słowa,
  // 2026-11-17), pod nim przód i tył, z prawej pionowo góra i dół. Końce toru to końce ramki objętości na ekranie; tor za krótki do
  // chwycenia rośnie wokół swojego środka, a brak miejsca na nazwę końca skraca go od tej strony
  const osieWidoku = () => {
    const rb = scena.getBoundingClientRect();
    const cx = el.querySelector('.at-cie-x'), cy = el.querySelector('.at-cie-y'), cz = el.querySelector('.at-cie-z');
    if (!cx) { el.classList.add('at-3d-osie'); return; }   // suwaki w swoim polu
    if (!rb.width || !cy || !cz) return;
    const W = rb.width, H = rb.height, ox = scena.offsetLeft, oy = scena.offsetTop;
    const kam = camera.clone();
    kam.position.copy(controls.position0); kam.lookAt(controls.target0); kam.updateMatrixWorld(); kam.updateProjectionMatrix();
    const q = new THREE.Vector3();
    const ekr = (x, y, z) => { q.set(x, y, z).project(kam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
    let L = 1e9, P = -1e9, G = 1e9, D = -1e9;
    for (let i = 0; i < nv; i += 5) {
      const [sx, sy] = ekr(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      if (sx < L) L = sx; if (sx > P) P = sx; if (sy < G) G = sy; if (sy > D) D = sy;
    }
    const R = (c) => [Number(c.dataset.lo), Number(c.dataset.hi)];
    const [yl, yh] = R(cy), [zl, zh] = R(cz), ys = (yl + yh) / 2, zs = (zl + zh) / 2;
    // z prawej granicą jest kolumna przekrojów, gdy stoi na scenie, inaczej brzeg ramki
    const gl = el.closest('.at-glowny'), kol = gl && gl.querySelector('.at-kol');
    const kr = kol && getComputedStyle(kol).position === 'absolute' ? kol.getBoundingClientRect() : null;
    const prawo = (kr && kr.width ? kr.left - rb.left : W) - 8, lewo = 6;
    // na telefonie nazwy końców stoją nad górnym torem i pod dolnym, więc mózg dostaje całą szerokość ramki
    const wys = cx.offsetHeight || 28, nad = matchMedia('(max-width:720px)').matches ? 13 : 0;
    const yD = Math.min(D + 8, H - wys - 6 - nad), yG = Math.max(6 + nad, G - 8 - wys);
    tory = [yG + wys / 2, yD + wys / 2];
    // tor lewa–prawa tak długi jak tor przód–tył (jego słowa, 2026-11-19: *we want to expand the left-right suwak to the length of the
    // przod-tyl one*): oba tory biorą jeden przedział, końce mózgu na osi przód–tył, przycięty nazwami końców obu torów
    const zaY = nad ? 10 : cy.querySelector('.at-za').offsetWidth + 14, zaX = nad ? 10 : cx.querySelector('.at-za').offsetWidth + 14;
    const naY = nad ? 10 : cy.querySelector('.at-koniec-a').offsetWidth + 14, naX = nad ? 10 : cx.querySelector('.at-koniec-a').offsetWidth + 14;
    let t0 = Math.min(ekr(0, yh, zs)[0], ekr(0, yl, zs)[0]), t1 = Math.max(ekr(0, yh, zs)[0], ekr(0, yl, zs)[0]);
    if (t1 - t0 < 160) { const sr = (t0 + t1) / 2; t0 = sr - 80; t1 = sr + 80; }
    t0 = Math.max(lewo + Math.max(naY, naX), t0); t1 = Math.min(prawo - Math.max(zaY, zaX), t1);
    for (const [c, y] of [[cy, yD], [cx, yG]]) { c.style.left = ox + t0 + 'px'; c.style.width = Math.max(48, t1 - t0) + 'px'; c.style.top = oy + y + 'px'; }
    // pionowy stoi tuż za tyłem mózgu; z nazwą dołu pod nim kończy się nad dolnym suwakiem
    const za = cz.querySelector('.at-za').offsetHeight - 12, szer = 34 + cz.querySelector('.at-koniec-a').offsetWidth;
    const gora = Math.max(yG + wys + 18, ekr(0, ys, zh)[1]), dol = Math.min(ekr(0, ys, zl)[1], yD - 10 - za);
    cz.style.left = ox + Math.min(prawo - Math.max(szer, za ? 64 : 0), P + 16) + 'px';
    cz.style.top = oy + gora + 'px'; cz.style.height = Math.max(60, dol - gora) + 'px';
    el.classList.add('at-3d-osie');
  };
  // suwaki stoją przy mózgu z widoku startowego i nie ruszają się, kiedy mózg się obraca (design: wszystko trzyma swoje miejsce), więc ich
  // miejsce liczy się zawsze z tego widoku, także po zmianie okna przy obróconym mózgu
  const osie = () => {
    const w = scena.clientWidth, h = scena.clientHeight;
    if (!w || !h || (patrzy === kierunek && !ruszony)) { osieWidoku(); return; }
    const c = camera.position.clone(), T = controls.target.clone(), v = camera.view ? [camera.view.offsetX, camera.view.offsetY] : null, p = patrzy;
    patrzy = kierunek; ujmij(w, h); camera.updateMatrixWorld(); controls.position0.copy(camera.position); controls.target0.copy(controls.target); osieWidoku();
    patrzy = p; camera.position.copy(c); controls.target.copy(T); if (v) camera.setViewOffset(w, h, v[0], v[1], w, h); else camera.clearViewOffset(); controls.update();
  };
  const odswiez = () => { wymiar(); osie(); if (patrzy !== kierunek && !ruszony) wymiar(); };
  new ResizeObserver(odswiez).observe(scena);
  if (el.closest('.at-glowny') && el.closest('.at-glowny').querySelector('.at-kol')) new ResizeObserver(odswiez).observe(el.closest('.at-glowny').querySelector('.at-kol'));
  if (document.fonts) document.fonts.ready.then(osie);
  if (siatka.__pudlo) sprawdzKadr(siatka.__pudlo.tnie);
  wymiar(); osie();
  strona = stronaZaznaczenia({ pos, nrm, ile: nv0, start: kierunek });
  const miejsceNaPodpisy = { pola: () => { const g = el.closest('.at-glowny'), rb = el.getBoundingClientRect(); if (!g || getComputedStyle(g.querySelector('.at-ciecia')).position !== 'absolute') return []; return ['.at-przypiete', '.at-ciecia', '.at-kol'].map((q) => g.querySelector(q)).filter((e) => e && e.offsetWidth && getComputedStyle(e).visibility !== 'hidden').map((e) => { const r = e.getBoundingClientRect(); return [r.left - rb.left, r.top - rb.top, r.right - rb.left, r.bottom - rb.top]; }); }, ramka: () => { const [g, , d] = pas(); if (g) return [g, 6, d, 6]; const [pg, pr, pd, pl] = pole(); return [pg, Math.min(pr, 60), pd, pl - 12]; } };
  podpisyP = podpisy({ el, scena, camera, przystanki: PRZYSTANKI, zrodla: ZRODLA, ...miejsceNaPodpisy, kierunki: () => el.classList.contains('at-3d-gotowy') && !el.closest('.at-bez-ui'), petla: petlaWidac, teraz: () => petla });
  // rysunek bieżący albo ostatni z pola; przy dwóch naraz nazwy obu leżałyby na sobie
  podpisyS = podpisySzkicu({ el, scena, camera, ...miejsceNaPodpisy, ktory: () => (el.closest('.at-bez-ui') ? '' : [...stan.zestaw.filter((q) => q.widac && q.w.typ === 'droga').map((q) => q.w.d), stan.tryb === 'drogi' ? stan.droga : ''].filter((k) => k && szkic(k)).pop() || '') });
  nazwyP = nazwyPlatow({ el, scena, camera, kora, pos, nrm, ile: nv0, plat: (i) => platPola(allen[i]), PLATY: Object.keys(PLAT_KOL),
    widoczne: () => stan.tryb === 'platy' && !stan.plat && !widok() && !['x', 'y', 'z'].some((os) => P.tnie[os][0] || P.tnie[os][1]) });
  wszystko();
  kuWyborowi(true);
  katTeraz = () => {
    if (!ruszyl) return '';
    const T = controls.target, v = camera.position.clone().sub(T), d = v.length(), w = scena.clientWidth || 1, h = scena.clientHeight || 1, o = camera.view;
    return [Math.atan2(v.y, v.x) * 180 / Math.PI, Math.asin(v.z / d) * 180 / Math.PI, d, T.x, T.y, T.z, o ? o.offsetX / w * 1000 : 0, o ? o.offsetY / h * 1000 : 0].map((x) => Math.round(x)).join('_');
  };
  function stawKat(t) {
    const kat = String(t || '').split('_').map(Number);
    if (kat.length !== 8 || !kat.every(Number.isFinite) || kat[2] < controls.minDistance || kat[2] > controls.maxDistance) return;
    const [a, wy, d, x, y, z, ox, oy] = kat, ra = a * Math.PI / 180, rw = wy * Math.PI / 180, w = scena.clientWidth, h = scena.clientHeight;
    ruszony = ruszyl = kadrStoi = true; clearTimeout(tObrot); controls.target.set(x, y, z);
    camera.position.set(x + d * Math.cos(rw) * Math.cos(ra), y + d * Math.cos(rw) * Math.sin(ra), z + d * Math.sin(rw)); if (w && h) camera.setViewOffset(w, h, ox * w / 1000, oy * h / 1000, w, h); controls.update(); rysuj();
    const pusc = () => { kadrStoi = false; }; for (const zd of ['pointerdown', 'keydown']) addEventListener(zd, pusc, { capture: true, once: true });
  }
  stawKat(KAT0);
  siatka.addEventListener('atlas-kat', (e) => stawKat(e.detail));
  // móżdżek i pień schowane przez nadawcę
  { const bez = (new URLSearchParams(location.search).get('bez') || '').split('.'); for (const [n, b] of [['mozdzek', przyciskMozdzek], ['pien', przyciskPien]]) if (b) { if (bez.includes(n)) b.click(); b.addEventListener('click', () => siatka.dispatchEvent(new CustomEvent('atlas-kadr'))); } }
  el.classList.add('at-3d-gotowy');
}
