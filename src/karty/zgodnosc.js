// Zgodność ze starszymi przeglądarkami: to, czego im brakuje, a czego strona potrzebuje.
//
// rozpakuj(odp): dane mózgu leżą na serwerze w gzipie. Przeglądarka rozpakowuje je sama przez DecompressionStream, a tam, gdzie go nie
// ma (Safari przed 16.4: iOS 15 i macOS Catalina), robi to inflate niżej, napisany wprost z RFC 1951 i 1952. Bez niego Atlas i filmy
// zostawały puste.
//
// roundRect: Safari przed 16 nie zna CanvasRenderingContext2D.roundRect; wywołanie rzucało błąd i zatrzymywało rysowanie klatki (na
// stronie startowej przy plakietce pod lupą Iskry). Tam, gdzie go brakuje, ścieżka powstaje z łuków.

export async function rozpakuj(odp) {
  if (typeof DecompressionStream !== 'undefined' && odp.body) {
    return rozplec(new Uint8Array(await new Response(odp.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()));
  }
  return rozplec(gunzip(new Uint8Array(await odp.arrayBuffer())));
}

// siatka mózgu zapisana różnicami (`pakuj.py`, nagłówek RZN1) wraca do swoich bajtów, co do jednego; każdy inny plik przechodzi nietknięty
export function rozplec(b) {
  if (b[0] !== 82 || b[1] !== 90 || b[2] !== 78 || b[3] !== 49) return b;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), out = new Uint8Array(dv.getUint32(4, true)), ile = dv.getUint32(8, true);
  let o = 12 + 8 * ile, q = 0;
  for (let c = 0; c < ile; c++) {
    const w = dv.getUint32(12 + 8 * c, true), n = dv.getUint32(16 + 8 * c, true);
    if (!w) out.set(b.subarray(o, o + n), q);
    else {
      const m = n / (3 * w);
      for (let k = 0; k < 3; k++) for (let i = 0, a = 0, p = o + k * w * m, d = q + k * w; i < m; i++, d += 3 * w) {
        let z = b[p + i] | b[p + m + i] << 8;
        if (w === 4) z = (z | b[p + 2 * m + i] << 16 | b[p + 3 * m + i] << 24) >>> 0;
        a = (a + ((z >>> 1) ^ -(z & 1))) | 0;
        out[d] = a; out[d + 1] = a >> 8;
        if (w === 4) { out[d + 2] = a >> 16; out[d + 3] = a >> 24; }
      }
    }
    o += n; q += n;
  }
  return out;
}

// plik, który czytają dwa moduły (objętość mózgu: przekroje i mózg w 3D), idzie po sieci raz; oba tylko z niego czytają
const RAZ = {};
export const raz = (url) => (RAZ[url] = RAZ[url] || fetch(url).then((r) => { if (!r.ok) throw new Error(url); return rozpakuj(r); }).catch((e) => { delete RAZ[url]; throw e; }));

// czy to sam adres Atlasu, od którego zaczyna się jego otwarcie: liczą się tylko parametry Atlasu, więc znacznik dopisany do linku przez
// serwis, na przykład ?fbclid=, niczego nie zmienia (przegląd 2026-12-30)
export const PARAMETRY = ['widok', 'tnij', 'x', 'y', 'z', 'razem', 'szklo', 'kat', 'pokaz', 'bez'];
export const samAtlas = () => { const q = new URLSearchParams(location.search); return !location.hash && /^\/atlas\/?$/.test(location.pathname) && !PARAMETRY.some((k) => q.has(k)); };

// długości i odległości: podstawy i liczby dodatkowych bitów (RFC 1951, 3.2.5)
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const KOLEJ = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

// kod Huffmana z samych długości: ile kodów ma każdą długość i symbole w kolejności kodów
function drzewo(dl, n) {
  const ile = new Uint16Array(16), od = new Uint16Array(16), sym = new Uint16Array(n);
  for (let i = 0; i < n; i++) ile[dl[i]]++;
  ile[0] = 0;
  for (let i = 1; i < 16; i++) od[i] = od[i - 1] + ile[i - 1];
  for (let i = 0; i < n; i++) if (dl[i]) sym[od[dl[i]]++] = i;
  return { ile, sym };
}

let STALE = null;
function stale() {
  if (STALE) return STALE;
  const l = new Uint8Array(288);
  for (let i = 0; i < 288; i++) l[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8;
  const d = new Uint8Array(30).fill(5);
  return (STALE = [drzewo(l, 288), drzewo(d, 30)]);
}

export function gunzip(b) {
  if (b[0] !== 31 || b[1] !== 139 || b[2] !== 8) throw new Error('gzip');
  const flg = b[3];
  let p = 10;
  if (flg & 4) p += 2 + (b[p] | (b[p + 1] << 8));
  if (flg & 8) while (b[p++]);
  if (flg & 16) while (b[p++]);
  if (flg & 2) p += 2;
  const n = (b[b.length - 4] | (b[b.length - 3] << 8) | (b[b.length - 2] << 16) | (b[b.length - 1] << 24)) >>> 0;
  const out = new Uint8Array(n);
  const k = inflate(b, p, out);
  if (k !== n) throw new Error('gzip');
  return out;
}

function inflate(src, start, out) {
  let pos = start, buf = 0, nb = 0, op = 0;
  const bity = (n) => {
    while (nb < n) { buf |= (src[pos++] | 0) << nb; nb += 8; }
    const v = buf & ((1 << n) - 1);
    buf >>>= n; nb -= n;
    return v;
  };
  const dekoduj = (h) => {
    let kod = 0, pierwszy = 0, indeks = 0;
    for (let dl = 1; dl < 16; dl++) {
      kod |= bity(1);
      const c = h.ile[dl];
      if (kod - c < pierwszy) return h.sym[indeks + (kod - pierwszy)];
      indeks += c; pierwszy += c; pierwszy <<= 1; kod <<= 1;
    }
    throw new Error('inflate');
  };
  const kody = (L, D) => {
    for (;;) {
      let s = dekoduj(L);
      if (s < 256) out[op++] = s;
      else if (s === 256) return;
      else {
        s -= 257;
        const dl = LB[s] + bity(LE[s]), ds = dekoduj(D), odl = DB[ds] + bity(DE[ds]);
        for (let i = 0; i < dl; i++, op++) out[op] = out[op - odl];
      }
    }
  };
  let ostatni;
  do {
    ostatni = bity(1);
    const typ = bity(2);
    if (typ === 0) {
      buf = 0; nb = 0;   // reszta bieżącego bajtu przepada, blok zaczyna się od pełnego bajtu
      const dl = src[pos] | (src[pos + 1] << 8);
      pos += 4;
      out.set(src.subarray(pos, pos + dl), op); op += dl; pos += dl;
    } else if (typ === 1) {
      const [L, D] = stale();
      kody(L, D);
    } else if (typ === 2) {
      const nl = bity(5) + 257, nd = bity(5) + 1, nk = bity(4) + 4;
      const dk = new Uint8Array(19);
      for (let i = 0; i < nk; i++) dk[KOLEJ[i]] = bity(3);
      const K = drzewo(dk, 19), dl = new Uint8Array(nl + nd);
      for (let i = 0; i < nl + nd;) {
        const s = dekoduj(K);
        if (s < 16) dl[i++] = s;
        else {
          let w = 0, r;
          if (s === 16) { if (!i) throw new Error('inflate'); w = dl[i - 1]; r = 3 + bity(2); }
          else if (s === 17) r = 3 + bity(3);
          else r = 11 + bity(7);
          while (r--) dl[i++] = w;
        }
      }
      kody(drzewo(dl.subarray(0, nl), nl), drzewo(dl.subarray(nl), nd));
    } else throw new Error('inflate');
  } while (!ostatni);
  return op;
}

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const q = Math.max(0, Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + q, y);
    this.arcTo(x + w, y, x + w, y + h, q);
    this.arcTo(x + w, y + h, x, y + h, q);
    this.arcTo(x, y + h, x, y, q);
    this.arcTo(x, y, x + w, y, q);
    this.closePath();
  };
}
