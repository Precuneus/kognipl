import { glosno, naRuch } from '../../../../karty/rycina.js';
// Ryc. 5 wpisu 28.10: półkula z kropek, która się obraca (jego słowo, 2026-11-02: *make a brain, show the networks, anchor them in the
// streams, show the spiral how it works when predicting and how it works in reverse when surprise occurs*), przerysowana z objętości
// Atlasu (jego słowa, 2026-11-11: *redraw the Ryc 5, make it good quality, show the predictions and surprise, add a graph below
// illustrating the same flow*). Kropki to punkty powierzchni lewej półkuli z szablonu MNI 2009c, każda w kolorze swojej sieci Yeo
// (`rysunki/atlas/objetosc/ryc5.py` w wątku kursu, plik `public/images/2026/ryc5-punkty.bin`). Predykcje płyną złotą falą od sieci
// domyślnej ku receptorom, z przerwą między falami; bioinformacja, która odbiega od predykcji, biegnie turkusową falą (od 2026-12-23
// zaskoczenie to wielkość błędu predykcyjnego, więc nie biegnie, tylko z każdym kliknięciem rośnie) od receptorów w stronę sieci brzusznej
// uwagi i istotności, a kolejne kliknięcia sięgają dalej (*more surprises the higher it reaches*). Droga kończy się na tych dwóch
// sieciach: tak prowadzą zaskoczenie jego trzy grafy z wieczora 2026-11-11 i siedem kart (od 2026-12-26; wcześniej szła przez sieć kontroli
// aż do domyślnej, po osi odległości). Pod mózgiem ten sam przepływ na osi od receptorów
// do sieci domyślnej, skierowanej jak mózg w widoku startowym (sieć domyślna z przodu po lewej, receptory i V1 z tyłu po prawej): predykcje
// górnym torem w prawo, zaskoczenie dolnym w lewo, w rytmie fal na mózgu. Predykcje płyną dalej, kiedy biegnie zaskoczenie (przegląd
// 2026-11-11: przerwa w predykcjach była twierdzeniem, którego podpis nie stawia). Sieć brzuszna uwagi i sieć istotności są w parcelacji
// Yeo jedną siecią, więc na rycinie mają jedno pole.
import { rozpakuj } from '../../../../karty/zgodnosc.js';
const NET = [
  null,
  // barwy sieci strony (strona startowa, Atlas, karty): wzrokowa czerwona, czuciowo-ruchowa żółta (przegląd 2026-11-11: rycina miała je
  // zamienione)
  { n: 'wzrokowa', c: [238, 107, 111] },
  { n: 'czuciowo-ruchowa', c: [249, 215, 128] },
  { n: 'grzbietowa uwagi', c: [229, 142, 118] },
  { n: 'brzuszna uwagi i istotności', c: [140, 178, 140] },
  { n: 'kontroli', c: [246, 153, 89] },
  { n: 'domyślna', c: [187, 111, 178] },
];
const SZARY = [150, 142, 128];
const ZLOTO = [255, 244, 214]; // predykcja: jasne złoto, widoczne także na żółtej sieci wzrokowej (przegląd 2026-11-11)
const TURKUS = [90, 222, 200]; // zaskoczenie
// poziomy na osi odległości od receptorów, jak w danych (ryc5.py) i na mapie wiki: predykcje 4 → 0, zaskoczenie 0 → 2
const SK = 60, SZCZYT = 4, KRES = 2; // skala poziomu w pliku, poziom sieci domyślnej, poziom sieci brzusznej uwagi i istotności
const WEZLY = [{ f: 1, p: 0 }, { f: 2, p: 0 }, { f: 3, p: 1 }, { f: 4, p: 2 }, { f: 5, p: 3 }, { f: 6, p: 4 }];
const POZIOM = Object.fromEntries(WEZLY.map((w) => [w.f, w.p]));
const ZASIEG = [0, 0, 1, KRES]; // dokąd dociera bioinformacja po kolejnych kliknięciach
const TRZY = { 0: ['wzrokowa i', 'czuciowo-', 'ruchowa'], 2: ['brzuszna', 'uwagi i', 'istotności'] };
const STOI = 5.4; // s: tyle sieci, do których dotarła, zostają rozświetlone, razem ze zdaniem nad mózgiem
const FALA_P = 4.3, PRZERWA = 1.1; // s: fala predykcji od domyślnej do receptorów i przerwa po niej
const bell = (x, s) => Math.exp(-(x * x) / (2 * s * s));

async function wczytaj(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  const b = await rozpakuj(r);
  const n = new DataView(b.buffer).getUint32(0, true);
  let o = 4;
  const pos = new Int16Array(b.buffer.slice(o, o + n * 6)); o += n * 6;
  const nrm = new Int8Array(b.buffer.slice(o, o + n * 3)); o += n * 3;
  const f = b.slice(o, o + n); o += n;
  const pp = b.slice(o, o + n); o += n;
  const pz = b.slice(o, o + n);
  return { n, pos, nrm, f, pp, pz };
}

export function mozg(root) {
  const rama = root.closest('.ryc-rama'), cv = root.querySelector('canvas'), btn = rama.querySelector('.ryc-czyn'), graj = rama.querySelector('.ryc-graj'), zdania = [...rama.querySelectorAll('.ryc-zd')], ctx = cv.getContext('2d');
  // zdanie nad mózgiem: predykcje, a po naciśnięciu „zaskoczenie” sieć, do której dociera bioinformacja (szablon rycin, 2026-12-26; wcześniej
  // napis nad mózgiem na płótnie)
  let wraca = 0, stoi = false, stop = 0; const zdanie = (i) => zdania.forEach((e, j) => e.classList.toggle('on', i === j));
  // bez ruchu, kiedy chce tego system albo przełącznik animacji strony (jego słowa, 2026-11-10: *Animations off should switch off all
  // animations*)
  let reduce = document.documentElement.classList.contains('roj-cicho') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const font = getComputedStyle(root).fontFamily;
  let D = null, W = 0, H = 0, HB = 0, S = 1, FS = 13, narrow = false;
  let yaw = -0.3, pitch = 0.16, drag = null, auto = true, t0 = performance.now(), visible = true, raf = 0;
  // kolejne kliknięcie sięga o sieć wyżej, jeśli przyszło do 6 s po poprzednim (przegląd 2026-11-11: przy 2,5 s student, który patrzy
  // na falę i klika znowu, nie dochodził dalej niż do uwagi)
  let ostatniKlik = -99, zasieg = 0;
  const bursts = [];
  let cx = 0, cy = 0, cz = 0, V1 = null, SPI = [], STR = [];

  function size() {
    const w = root.clientWidth, dpr = Math.min(2, devicePixelRatio || 1);
    narrow = w < 520; W = w; FS = narrow ? 12 : 13;
    HB = Math.round(w * (narrow ? 0.86 : 0.6)); // mózg
    H = HB + Math.round(w < 310 ? 196 : narrow ? w * 0.56 : Math.max(170, w * 0.24)); // pod nim graf
    S = (narrow ? w * 0.9 : Math.min(w * 0.7, HB * 1.45)) / 190; // piksele na milimetr: mózg ma około 180 mm od przodu do tyłu
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // kamera: z boku lewej półkuli przód stoi po lewej; obrót wokół osi pionowej pokazuje ścianę przyśrodkową
  let F = [1, 0, 0], Rr = [0, -1, 0], U = [0, 0, 1], L = [0, 0, 0];
  function kamera() {
    const ct = Math.cos(yaw), st = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    F = [ct * cp, st * cp, sp]; Rr = [st, -ct, 0];
    U = [Rr[1] * F[2] - Rr[2] * F[1], Rr[2] * F[0] - Rr[0] * F[2], Rr[0] * F[1] - Rr[1] * F[0]];
    L = [F[0] * 0.7 - U[0] * 0.5 - Rr[0] * 0.5, F[1] * 0.7 - U[1] * 0.5 - Rr[1] * 0.5, F[2] * 0.7 - U[2] * 0.5 - Rr[2] * 0.5];
  }
  const P = (x, y, z) => { const a = x - cx, b = y - cy, c = z - cz; return [W / 2 + S * (a * Rr[0] + b * Rr[1] + c * Rr[2]), HB * 0.5 - S * (a * U[0] + b * U[1] + c * U[2]), a * F[0] + b * F[1] + c * F[2]]; };

  function tag(x, y, t, al) {
    const l = t.split('\n'), n = l.length - 1, lh = FS * 1.2;
    ctx.font = '500 ' + FS + 'px ' + font; const w = Math.max(...l.map((q) => ctx.measureText(q).width)), x0 = al === 'end' ? x - w : al === 'middle' ? x - w / 2 : x;
    ctx.fillStyle = '#1c1a14'; ctx.strokeStyle = 'rgba(226,200,150,.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(x0 - FS * 0.62, y - FS * 1.05 - n * lh / 2, w + FS * 1.24, FS * 1.75 + n * lh, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ebe3d3'; l.forEach((q, i) => ctx.fillText(q, x0, y + FS * 0.12 + (i - n / 2) * lh));
    return w + FS * 1.24;
  }

  // poziomy fal w danej chwili: front predykcji, front i zasięg zaskoczenia, wygaszenie predykcji w czasie zaskoczenia
  function fale(t) {
    while (bursts.length && (reduce ? bursts.length > 1 : t - bursts[0].t > STOI + 1)) bursts.shift();
    let zF = -9, zA = 0, zR = 0, zO = -9;
    for (const b of bursts) {
      const dt = Math.max(0, t - b.t), R = ZASIEG[b.reach];
      if (reduce) { zF = 9; zR = R; zA = 1; continue; }
      const front = -0.3 + dt * 1.6; // poziomy na sekundę
      const a = dt < STOI ? 1 : Math.max(0, 1 - (dt - STOI));
      if (a >= zA) { zA = a; zF = Math.min(front, R + 0.25); zR = R; zO = b.od; }
    }
    // bez ruchu predykcje stoją jako stałe światło na wszystkich sieciach, które je niosą (przegląd 2026-11-11: przy wyłączonych
    // animacjach predykcji nie było wcale)
    if (reduce) return { pF: 0, pA: 1, pStat: true, zF, zA, zR, zO };
    let pF = -9, pA = 0;
    const tc = t % (FALA_P + PRZERWA);
    if (tc < FALA_P) { pF = SZCZYT + 0.35 - (tc / FALA_P) * (SZCZYT + 0.8); pA = 1; }
    return { pF, pA, pStat: false, zF, zA, zR, zO };
  }

  const kubly = new Map();
  function rysujMozg(w) {
    const { pos, nrm, f, pp, pz, n } = D;
    kubly.clear();
    const rd = Math.max(1.25, S * 0.62);
    const kot = {}; // kotwice etykiet: środek widocznych kropek każdej sieci
    for (let i = 0; i < n; i++) {
      const nx = nrm[i * 3] / 127, ny = nrm[i * 3 + 1] / 127, nz = nrm[i * 3 + 2] / 127;
      const fac = nx * F[0] + ny * F[1] + nz * F[2];
      if (fac > -0.05) continue; // kropki zwrócone od widza
      const x = pos[i * 3] / 10, y = pos[i * 3 + 1] / 10, z = pos[i * 3 + 2] / 10;
      const q = P(x, y, z), fi = f[i];
      const lam = Math.max(0, -(nx * L[0] + ny * L[1] + nz * L[2]));
      const sh = Math.min(2, Math.floor((0.35 + 0.65 * lam) * 3));
      let typ = 0, g = 0;
      if (fi) {
        if (w.pA > 0.02 && pp[i] < 255) { const v = (w.pStat ? 0.5 : bell(pp[i] / SK - w.pF, 0.26)) * w.pA; if (v > g) { g = v; typ = 1; } }
        if (w.zA > 0.02 && pz[i] < 255) {
          const lv = pz[i] / SK;
          const v = (lv <= w.zR + 0.05 ? Math.max(bell(lv - w.zF, 0.3), lv <= Math.max(w.zF, w.zO) ? 0.55 : 0) : 0) * w.zA;
          if (v > g) { g = v; typ = 2; }
        }
        const k = kot[fi] || (kot[fi] = [0, 0, 0, []]); k[0] += q[0]; k[1] += q[1]; k[2]++;
        if (Math.abs(pp[i] - POZIOM[fi] * SK) < 1) k[3].push(q[0], q[1]); // tylko z wnętrza pola, więc wskaźnik nie trafia w sąsiednią sieć (audyt 2026-12-26)
      }
      const lvl = Math.min(4, Math.round(g * 4));
      const key = fi * 100 + typ * 20 + lvl * 3 + sh;
      let b = kubly.get(key);
      if (!b) { b = []; kubly.set(key, b); }
      b.push(q[0], q[1]);
    }
    for (const [key, a] of kubly) {
      const fi = Math.floor(key / 100), r = key % 100, typ = Math.floor(r / 20), lvl = Math.floor((r % 20) / 3), sh = r % 3;
      const g = lvl / 4, base = fi ? NET[fi].c : SZARY, tint = typ === 1 ? ZLOTO : typ === 2 ? TURKUS : base;
      const mix = typ === 1 ? 0.75 * g : typ === 2 ? 0.75 * g : 0;
      const c = base.map((v, j) => Math.round(v * (1 - mix) + tint[j] * mix));
      const al = Math.min(1, (fi ? 0.5 : 0.16) + g * 0.5) * (0.55 + 0.225 * sh);
      ctx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + al.toFixed(3) + ')';
      const s = rd * (1 + g * 0.45);
      ctx.beginPath();
      for (let j = 0; j < a.length; j += 2) ctx.rect(a[j] - s / 2, a[j + 1] - s / 2, s, s);
      ctx.fill();
    }
    return kot;
  }

  // linia po powierzchni od strony widza: szlaki wzrokowe od V1 i spirala
  function linia(a, col, lw, dash, alpha) {
    const widac = a.filter((p) => p[3] * F[0] + p[4] * F[1] + p[5] * F[2] < 0).length > a.length / 2;
    ctx.save(); ctx.setLineDash(dash || []); ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = col;
    ctx.globalAlpha = (widac ? 1 : 0.12) * alpha;
    ctx.beginPath(); a.forEach((p, i) => { const q = P(p[0], p[1], p[2]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.stroke(); ctx.restore();
  }

  function etykiety(kot) {
    const items = [];
    // kotwica etykiety: widoczna kropka sieci najbliższa środkowi jej kropek, więc wskaźnik zawsze trafia w sieć (przegląd 2026-11-11:
    // środek sieci grzbietowej uwagi leżał w kropkach sieci domyślnej)
    for (const fi in kot) {
      const k = kot[fi];
      if (k[2] <= 40) continue;
      const cx0 = k[0] / k[2], cy0 = k[1] / k[2], p = k[3];
      let bx = cx0, by = cy0, bd = Infinity;
      for (let j = 0; j < p.length; j += 2) { const d = (p[j] - cx0) ** 2 + (p[j + 1] - cy0) ** 2; if (d < bd) { bd = d; bx = p[j]; by = p[j + 1]; } }
      items.push({ t: narrow && fi === '4' ? 'brzuszna uwagi\ni istotności' : NET[fi].n, q: [bx, by] });
    }
    if (V1) { const q = P(V1[0], V1[1], V1[2]); if (V1[3] * F[0] + V1[4] * F[1] + V1[5] * F[2] < 0.2) items.push({ t: 'V1', q }); }
    // szlaki mają nazwy przy swoich końcach (wcześniej legenda w rogu)
    if (!narrow) for (const x of STR) { const k = x.a[x.a.length - 1]; if (k[3] * F[0] + k[4] * F[1] + k[5] * F[2] < 0) items.push({ t: x.n, q: P(k[0], k[1], k[2]) }); }
    const gap = FS * 2.1, pad = FS * 0.7;
    const place = (col, x, al, ymin, ymax) => {
      const ys = col.map((o) => Math.max(ymin, Math.min(ymax, o.q[1])));
      const odst = (i) => gap + (col[i].t.includes('\n') || col[i - 1].t.includes('\n') ? FS * 0.6 : 0);
      for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + odst(i));
      for (let i = ys.length - 1; i >= 0; i--) { if (ys[i] > ymax) ys[i] = ymax; if (i > 0) ys[i - 1] = Math.min(ys[i - 1], ys[i] - odst(i)); }
      col.forEach((o, i) => {
        const y = ys[i]; ctx.font = '500 ' + FS + 'px ' + font; const w = Math.max(...o.t.split('\n').map((q) => ctx.measureText(q).width)), edge = al === 'start' ? x + w + pad : x - w - pad;
        ctx.strokeStyle = 'rgba(235,227,211,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(edge, y - FS * 0.2); ctx.lineTo(o.q[0], o.q[1]); ctx.stroke();
        ctx.fillStyle = '#ebe3d3'; ctx.beginPath(); ctx.arc(o.q[0], o.q[1], 2.2, 0, 6.3); ctx.fill();
        tag(x, y, o.t, al);
      });
    };
    const top = FS * 1.4;
    place(items.filter((o) => o.q[0] < W / 2).sort((a, b) => a.q[1] - b.q[1]), pad + 2, 'start', top, HB - FS * 1.5);
    place(items.filter((o) => o.q[0] >= W / 2).sort((a, b) => a.q[1] - b.q[1]), W - pad - 2, 'end', top, HB - FS * 1.5);
  }

  // graf pod mózgiem: oś od receptorów do sieci domyślnej, predykcje górnym torem w lewo, zaskoczenie dolnym w prawo
  function graf(w) {
    const top = HB + FS * 0.6, h = H - top, m = narrow ? FS * 1.6 : FS * 4.2;
    // oś jak mózg w widoku startowym: sieć domyślna po lewej, receptory po prawej
    const xL = m + (narrow ? FS * 3.6 : FS * 6.8), xR = W - m - (narrow ? FS * 3.4 : FS * 5), X = (lv) => xR - ((lv + 0.25) / (SZCZYT + 0.25)) * (xR - xL);
    const yP = top + h * 0.2, yN = top + h * 0.5, yZ = top + h * (W < 310 ? 0.86 : 0.8);
    ctx.save();
    ctx.strokeStyle = 'rgba(214,198,166,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(m, top); ctx.lineTo(W - m, top); ctx.stroke();
    const tor = (y, col, kier, alpha, kres) => {
      ctx.strokeStyle = col; ctx.globalAlpha = alpha; ctx.lineWidth = 1.6; ctx.setLineDash([2, 7]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X(-0.25), y); ctx.lineTo(X(kres), y); ctx.stroke(); ctx.setLineDash([]);
      for (let lv = 0.25; lv < kres; lv += 0.75) { const x = X(lv), d = kier * FS * 0.42; ctx.beginPath(); ctx.moveTo(x - d, y - FS * 0.36); ctx.lineTo(x + d, y); ctx.lineTo(x - d, y + FS * 0.36); ctx.stroke(); }
      ctx.globalAlpha = 1;
    };
    tor(yP, '#f0c060', 1, 0.55, SZCZYT);
    tor(yZ, '#6fb3a8', -1, 0.55, KRES);
    // fronty fal jako światło na torach
    const swiatlo = (x, y, rgb, a) => {
      if (a < 0.02) return;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, FS * 1.4);
      gr.addColorStop(0, 'rgba(' + rgb + ',' + (0.95 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, FS * 1.4, 0, 6.3); ctx.fill();
    };
    if (!w.pStat && w.pA > 0.02 && w.pF > -0.3 && w.pF < SZCZYT + 0.3) swiatlo(X(Math.max(-0.25, w.pF)), yP, '255,226,150', w.pA);
    if (w.zA > 0.02 && w.zF > -0.3) swiatlo(X(Math.min(w.zF, w.zR)), yZ, '150,236,220', w.zA);
    // węzły sieci na osi, rozświetlone, kiedy mija je fala
    ctx.strokeStyle = 'rgba(214,198,166,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(-0.25), yN); ctx.lineTo(X(SZCZYT), yN); ctx.stroke();
    const r = narrow ? FS * 0.55 : FS * 0.7;
    const zajete = [];
    WEZLY.forEach((wz, j) => {
      let g = 0;
      if (w.pA > 0.02) g = Math.max(g, (w.pStat ? 0.5 : bell(wz.p - w.pF, 0.26)) * w.pA);
      if (w.zA > 0.02 && wz.p <= w.zR + 0.05) g = Math.max(g, Math.max(bell(wz.p - w.zF, 0.3), wz.p <= Math.max(w.zF, w.zO) ? 0.55 : 0) * w.zA);
      const x = X(wz.p) + (wz.f === 2 ? r * 1.2 : wz.f === 1 ? -r * 1.2 : 0), c = NET[wz.f].c;
      ctx.fillStyle = 'rgba(' + c.join(',') + ',' + (0.35 + 0.65 * g).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, yN, r * (1 + 0.35 * g), 0, 6.3); ctx.fill();
      if (g > 0.05) { ctx.strokeStyle = 'rgba(' + c.join(',') + ',' + (0.6 * g).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, yN, r * 1.9, 0, 6.3); ctx.stroke(); }
    });
    // podpisy węzłów pod osią i nad nią na przemian, żeby się nie nakładały
    ctx.font = '500 ' + (FS - 1) + 'px ' + font; ctx.fillStyle = '#cfc8bb'; ctx.textAlign = 'center';
    const pod = [['wzrokowa i czuciowo-ruchowa', 0], ['grzbietowa uwagi', 1], ['brzuszna uwagi i istotności', 2], ['kontroli', 3], ['domyślna', 4]];
    // na wąskim ekranie długa nazwa w dwóch liniach, nigdy ucięta (przegląd 2026-11-11: „wzrokowa” zostawiała sieć czuciowo-ruchową bez
    // nazwy); podpis stoi cały na ekranie
    const dwie = (t) => { const s = t.split(' '); let b = 1, bm = Infinity; for (let i = 1; i < s.length; i++) { const m2 = Math.max(s.slice(0, i).join(' ').length, s.slice(i).join(' ').length); if (m2 < bm) { bm = m2; b = i; } } return [s.slice(0, b).join(' '), s.slice(b).join(' ')]; };
    pod.forEach(([t, lv], j) => {
      // na ekranie 320 px długie nazwy stoją w trzech wierszach (audyt 2026-12-26: nachodziły na siebie)
      const linie = W < 310 && TRZY[lv] ? TRZY[lv] : t.length > (narrow ? 12 : 20) && t.includes(' ') ? dwie(t) : [t];
      const wmax = Math.max(...linie.map((l) => ctx.measureText(l).width)), lh = (FS - 1) * 1.15;
      const x = Math.max(wmax / 2 + 4, Math.min(W - wmax / 2 - 4, X(lv)));
      linie.forEach((l, k) => ctx.fillText(l, x, j % 2 ? yN - r - FS * 0.55 - (linie.length - 1 - k) * lh : yN + r + FS * 1.15 + k * lh));
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8f877a'; ctx.fillText('receptory', X(-0.25) + FS * 0.6, yN + FS * 0.35);
    // nazwy torów
    tag(m - (narrow ? FS * 0.4 : 0), yP + FS * 0.35, 'predykcje', 'start');
    // nazwa stoi tam, gdzie droga się kończy
    tag(X(KRES) - FS * 1.4, yZ + FS * 0.35, 'bioinformacja', 'end');
    ctx.restore();
  }

  function draw(now) {
    if (!D) return;
    const t = (now - t0) / 1000, w = fale(t);
    kamera();
    ctx.clearRect(0, 0, W, H);
    const kot = rysujMozg(w);
    const lw = Math.max(1.2, S * 0.45);
    if (!narrow) for (const s of STR) linia(s.a, s.c, lw, s.d, 0.75);   // na telefonie bez szlaków, bo ich nazwy zakryłyby mózg, a linia bez nazwy nic nie mówi
    linia(SPI, '#ebe3d3', 1, [2, 6], 0.32);
    if (V1) {
      const v = P(V1[0], V1[1], V1[2]), przod = V1[3] * F[0] + V1[4] * F[1] + V1[5] * F[2] < 0.2;
      ctx.globalAlpha = przod ? 1 : 0.2; ctx.strokeStyle = 'rgba(235,227,211,.85)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(v[0], v[1], S * 7, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
      if (!reduce) for (const b of bursts) { const dt = Math.max(0, t - b.t); if (dt < 1.1) { ctx.strokeStyle = 'rgba(111,179,168,' + (0.9 * (1 - dt / 1.1)).toFixed(3) + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(v[0], v[1], S * 7 + dt * S * 30, 0, 6.3); ctx.stroke(); } }
      ctx.globalAlpha = 1;
    }
    etykiety(kot);
    graf(w);
  }
  function loop(now) { if (auto && !reduce) yaw += 0.0025; draw(now); raf = visible && !stoi ? requestAnimationFrame(loop) : 0; }
  graj.addEventListener('click', () => { stoi = !stoi; graj.dataset.stan = stoi ? 'stoi' : 'gra'; graj.setAttribute('aria-label', stoi ? 'Odtwórz' : 'Pauza'); if (stoi) { stop = performance.now(); clearTimeout(wraca); } else { t0 += performance.now() - stop; if (bursts.length) wraca = setTimeout(() => zdanie(0), 6000); if (!raf) raf = requestAnimationFrame(loop); } });

  // linie po bocznej powierzchni: dla punktu (y, z) najbardziej boczna kropka zwrócona na bok
  function poBoku(punkty) {
    const { pos, nrm, n } = D;
    return punkty.map(([y, z]) => {
      let best = -1, bd = 1e9;
      for (let i = 0; i < n; i++) {
        if (nrm[i * 3] > -40) continue;
        const d = (pos[i * 3 + 1] / 10 - y) ** 2 + (pos[i * 3 + 2] / 10 - z) ** 2 + 0.02 * (pos[i * 3] / 10 + 80) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      return [pos[best * 3] / 10 - 1.5, pos[best * 3 + 1] / 10, pos[best * 3 + 2] / 10, nrm[best * 3] / 127, nrm[best * 3 + 1] / 127, nrm[best * 3 + 2] / 127];
    });
  }
  const gesto = (pl, krok) => { const a = []; for (let i = 0; i < pl.length - 1; i++) for (let s = 0; s < 1; s += krok) a.push([pl[i][0] + (pl[i + 1][0] - pl[i][0]) * s, pl[i][1] + (pl[i + 1][1] - pl[i][1]) * s]); a.push(pl[pl.length - 1]); return a; };

  function start() {
    const { pos, n } = D;
    let sx = 0, sy = 0, sz = 0;
    for (let i = 0; i < n; i++) { sx += pos[i * 3]; sy += pos[i * 3 + 1]; sz += pos[i * 3 + 2]; }
    cx = sx / n / 10; cy = sy / n / 10 + 8; cz = sz / n / 10;
    // V1 na biegunie potylicznym, szlaki wzrokowe jak na ryc. 4 i spirala od V1 ku przodowi, w milimetrach MNI (y, z)
    V1 = poBoku([[-100, 2]])[0];
    STR = [
      { n: 'szlak grzbietowy', c: '#f9d780', d: [], a: poBoku(gesto([[-100, 4], [-82, 30], [-62, 52]], 0.12)) },
      { n: 'szlak boczny', c: '#6fb3a8', d: [6, 5], a: poBoku(gesto([[-100, 0], [-72, 2], [-52, 8], [-42, 12]], 0.12)) },
      { n: 'szlak brzuszny', c: '#ee6b6f', d: [], a: poBoku(gesto([[-100, -4], [-80, -14], [-50, -22], [-15, -32]], 0.12)) },
    ];
    const spi = [];
    for (let s = 0; s <= 1; s += 0.006) { const r = 6 + s * 62, a = s * Math.PI * 4.2; spi.push([-96 + s * 70 + r * Math.cos(a) * 0.95, 8 + r * Math.sin(a) * 0.6]); }
    SPI = poBoku(spi.filter(([y, z]) => y > -104 && y < 70 && z > -40 && z < 72));
  }

  // przeciąganie w poziomie obraca, w pionie przewija stronę (touch-action: pan-y)
  cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; auto = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; yaw -= (e.clientX - drag[0]) * 0.01; if (e.pointerType === 'mouse') pitch = Math.max(-0.6, Math.min(0.9, pitch + (e.clientY - drag[1]) * 0.006)); drag = [e.clientX, e.clientY]; if (reduce || !raf) draw(stoi ? stop : performance.now()); });
  const up = () => { drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  btn.addEventListener('click', () => {
    if (stoi) graj.click();
    const t = (performance.now() - t0) / 1000;
    zasieg = reduce ? (zasieg % (ZASIEG.length - 1)) + 1 : t - ostatniKlik < 6 ? Math.min(ZASIEG.length - 1, zasieg + 1) : 1;
    ostatniKlik = t;
    glosno(rama); const pop = bursts[bursts.length - 1]; bursts.length = 0; bursts.push({ t, reach: zasieg, od: pop && zasieg > 1 ? ZASIEG[pop.reach] : -9 }); zdanie(zasieg); clearTimeout(wraca); if (!reduce) wraca = setTimeout(() => zdanie(0), 6000);   // bez ruchu stan zostaje do następnego naciśnięcia
    if (!raf) raf = requestAnimationFrame(loop);
  });
  naRuch((c) => { reduce = c; clearTimeout(wraca); if (!c) { bursts.length = 0; zasieg = 0; ostatniKlik = -99; zdanie(0); } if (stoi) draw(stop); else if (!raf && visible) raf = requestAnimationFrame(loop); });
  new ResizeObserver(() => { size(); draw(stoi ? stop : performance.now()); }).observe(root);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf && !stoi) raf = requestAnimationFrame(loop); }).observe(cv);
  size();
  wczytaj('/images/2026/ryc5-punkty.bin').then((d) => { D = d; start(); draw(performance.now()); if (!raf) raf = requestAnimationFrame(loop); }).catch(() => { btn.hidden = true; });
}
