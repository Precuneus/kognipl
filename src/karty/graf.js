// Graf wiki: karty jako komórki, odnośniki jako połączenia, rodziny jako tkanki na pierścieniu, rdzeń spójnej kognitywistyki w środku.
// Liczony przy każdym budowaniu z samych kart (ich odnośników, rodzin i dyscyplin), więc nowa karta albo nowy odnośnik wchodzi do grafu
// z następnym budowaniem i nic nie jest przepisywane ręcznie (jego słowo, 2026-12-01: *modifications to wiki (new links, new cards) should be
// always synced with the graph*). Układ jest deterministyczny: ta sama wiki daje te same miejsca, więc karta ma swoje stałe miejsce.
import { KARTY, card, BASE, INK, GRUPY, RDZEN, rodzinaG } from './data.js';

// proporcje bliskie kadrowi, który zostaje po nazwach rodzin z boków
const W = 1250, H = 1000, CX = W / 2, CY = H / 2, RX = W * 0.4, RY = H * 0.39;
// kolejność dyscyplin na pierścieniu: biologia, psychologia, socjologia, fizyka (indeksy z dyscypliny.json)
const ORDER = [2, 1, 0, 3, 4];

const r1 = (v) => Math.round(v * 10) / 10;
const nodes = KARTY.map((k, i) => ({ i, k, core: RDZEN.indexOf(k.h), fam: k.r2[0] || null }));
const byCard = new Map(nodes.map((n) => [n.k, n]));
const rad = (n) => (n.core >= 0 ? 7 + Math.sqrt(n.deg) * 1.25 : 2.6 + Math.sqrt(n.deg) * 1.35);

// odnośniki z treści karty i z powodów jej sieci, każda para raz
const pairs = new Set();
const links = [];
KARTY.forEach((k) => {
  const txt = k.body.map((b) => b.t || (b.tab ? b.tab.t : '')).join(' ') + ' ' + k.nets.map((x) => x[1]).join(' ');
  for (const m of txt.matchAll(/\[\[([^\]|#]+)/g)) {
    const t = card(m[1].trim());
    if (!t || t === k) continue;
    const a = byCard.get(k).i, b = byCard.get(t).i, key = a < b ? a + '-' + b : b + '-' + a;
    if (!pairs.has(key)) { pairs.add(key); links.push([a, b]); }
  }
});
nodes.forEach((n) => { n.deg = 0; });
links.forEach(([a, b]) => { nodes[a].deg++; nodes[b].deg++; });

// rodzina karty w grafie to jej pierwsza rodzina; pozostałe widać w jej połączeniach
const famMap = new Map();
nodes.forEach((n) => { if (n.fam && n.core < 0) { if (!famMap.has(n.fam)) famMap.set(n.fam, []); famMap.get(n.fam).push(n); } });
const major = (ms) => { const c = {}; ms.forEach((m) => { c[m.k.g] = (c[m.k.g] || 0) + 1; }); return +Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };
// dyscyplina rodziny to jej dyscyplina w dyscypliny.json, jak w indeksie i na kartach; większość jej kart tylko wtedy, gdy plik jej nie zna
let fams = [...famMap.entries()].map(([f, ms]) => ({ f, ms, g: rodzinaG(f) ?? major(ms) }))
  .sort((a, b) => ORDER.indexOf(a.g) - ORDER.indexOf(b.g) || b.ms.length - a.ms.length || a.f.localeCompare(b.f, 'pl'));

// rodziny połączone ze sobą stają obok siebie: kolejność z barycentrów sąsiadów, w obrębie dyscypliny
const NB = new Map();
links.forEach(([a, b]) => { const p = nodes[a].core < 0 && nodes[a].fam, q = nodes[b].core < 0 && nodes[b].fam; if (!p || !q || p === q) return;
  [[p, q], [q, p]].forEach(([x, y]) => { if (!NB.has(x)) NB.set(x, new Map()); NB.get(x).set(y, (NB.get(x).get(y) || 0) + 1); }); });
const place = () => { const tot = fams.reduce((s, x) => s + Math.sqrt(x.ms.length), 0); let ac = 0;
  fams.forEach((x) => { const w = Math.sqrt(x.ms.length); x.a0 = -Math.PI / 2 + 2 * Math.PI * ac / tot; x.a = -Math.PI / 2 + 2 * Math.PI * (ac + w / 2) / tot;
    ac += w; x.a1 = -Math.PI / 2 + 2 * Math.PI * ac / tot; }); };
place();
for (let it = 0; it < 40; it++) {
  const byF = new Map(fams.map((x) => [x.f, x]));
  fams.forEach((x) => { let sx = 1.5 * Math.cos(x.a), sy = 1.5 * Math.sin(x.a); const m = NB.get(x.f);
    if (m) m.forEach((c, q) => { const y = byF.get(q); if (y) { sx += c * Math.cos(y.a); sy += c * Math.sin(y.a); } }); x.key = Math.atan2(sy, sx); });
  const out = [];
  ORDER.forEach((g) => { const grp = fams.filter((x) => x.g === g); if (!grp.length) return;
    const mid = Math.atan2(grp.reduce((s, x) => s + Math.sin(x.a), 0), grp.reduce((s, x) => s + Math.cos(x.a), 0));
    grp.forEach((x) => { let v = x.key - mid; while (v > Math.PI) v -= 2 * Math.PI; while (v < -Math.PI) v += 2 * Math.PI; x.rel = v; });
    grp.sort((p, q) => p.rel - q.rel || p.f.localeCompare(q.f, 'pl')); out.push(...grp); });
  fams = out; place();
}
const famA = new Map(fams.map((x) => [x.f, x]));
fams.forEach((x) => { x.ax = CX + Math.cos(x.a) * RX; x.ay = CY + Math.sin(x.a) * RY; });

// karty bez rodziny, dyscypliny i dziedziny kognitywistyki, stoją na wewnętrznym pierścieniu, między rdzeniem a rodzinami: poziom niżej
// od rdzenia, poziom wyżej od rodzin. Kąt mówi, czyje są: karta dyscypliny w osi sektora swoich rodzin, jak brama do nich, jej dziedziny
// obok niej w tym samym sektorze, każda zwrócona ku rodzinom, z którymi łączą ją odnośniki (design: układ niesie znaczenie)
const RIX = 0.68, RIY = 0.6, SEK = {};   // szerzej w poziomie, żeby nazwy rdzenia z boków miały miejsce
fams.forEach((x) => { const s = SEK[x.g] || (SEK[x.g] = { a0: x.a0, a1: x.a1 }); s.a0 = Math.min(s.a0, x.a0); s.a1 = Math.max(s.a1, x.a1); });
const NBR = nodes.map(() => []); links.forEach(([a, b]) => { NBR[a].push(b); NBR[b].push(a); });
Object.entries(SEK).forEach(([g, s]) => {
  const ms = nodes.filter((n) => n.core < 0 && !n.fam && n.k.g === +g); if (!ms.length) return;
  const m = Math.min(0.12, (s.a1 - s.a0) / 4), lo = s.a0 + m, hi = s.a1 - m, mid = (s.a0 + s.a1) / 2;
  ms.forEach((n) => { if (n.k.h.toLowerCase() === GRUPY[n.k.g]) { n.ia = mid; return; }
    let sx = 0, sy = 0; NBR[n.i].forEach((j) => { const f = nodes[j].core < 0 && nodes[j].fam; if (f) { sx += Math.cos(famA.get(f).a); sy += Math.sin(famA.get(f).a); } });
    let a = sx || sy ? Math.atan2(sy, sx) : mid; while (a < mid - Math.PI) a += 2 * Math.PI; while (a > mid + Math.PI) a -= 2 * Math.PI;
    n.ia = Math.max(lo, Math.min(hi, a)); });
  // karty jednego sektora rozsuwają się po łuku, żeby ich nazwy się nie nakładały
  const gap = Math.min(0.3, (hi - lo) / Math.max(1, ms.length - 1)); ms.sort((p, q) => p.ia - q.ia || p.k.h.localeCompare(q.k.h, 'pl'));
  for (let it = 0; it < 60; it++) { for (let i = 1; i < ms.length; i++) { const d = ms[i].ia - ms[i - 1].ia; if (d < gap) { ms[i - 1].ia -= (gap - d) / 2; ms[i].ia += (gap - d) / 2; } }
    ms.forEach((n) => { n.ia = Math.max(lo, Math.min(hi, n.ia)); }); }
  ms.forEach((n) => { n.fx = CX + Math.cos(n.ia) * RX * RIX; n.fy = CY + Math.sin(n.ia) * RY * RIY; });
});
// karta bez rodziny, której dyscyplina nie ma jeszcze rodzin (albo karta całej wiki spoza rdzenia), staje na dole wewnętrznego pierścienia,
// każda w swoim miejscu, nigdy jedna na drugiej
nodes.filter((n) => n.core < 0 && !n.fam && n.fx === undefined).forEach((n, i, a) => {
  const ang = Math.PI / 2 + (i - (a.length - 1) / 2) * 0.3; n.fx = CX + Math.cos(ang) * RX * RIX; n.fy = CY + Math.sin(ang) * RY * RIY; });

// miejsca: rdzeń przypięty w środku, karta przy kotwicy swojej rodziny, karta bez rodziny przypięta na wewnętrznym pierścieniu
nodes.forEach((n, i) => {
  if (n.core === 0) { n.fx = CX; n.fy = CY; }
  else if (n.core > 0) { const a = -Math.PI / 2 + (n.core - 1) * 2 * Math.PI / 5; n.fx = CX + Math.cos(a) * 128; n.fy = CY + Math.sin(a) * 100; n.ca = a; }
  else if (n.fam) { n.tx = famA.get(n.fam).ax; n.ty = famA.get(n.fam).ay; }
  else if (n.fx === undefined) { n.fx = CX; n.fy = CY + RY * RIY; }
  const ph = i * Math.PI * (3 - Math.sqrt(5)), pr = 4 * Math.sqrt(i + 0.5);
  if (n.fx !== undefined) { n.x = n.fx; n.y = n.fy; } else { n.x = n.tx + Math.cos(ph) * pr; n.y = n.ty + Math.sin(ph) * pr; }
  n.vx = 0; n.vy = 0; n.r = rad(n);
});

// symulacja sił w duchu d3-force: przyciąganie do kotwicy, krótkie odpychanie, kolizje; stała liczba kroków, więc wynik zawsze ten sam
let alpha = 1; const decay = 1 - Math.pow(0.001, 1 / 300);
for (let t = 0; t < 420; t++) {
  alpha += (0 - alpha) * decay;
  for (const n of nodes) { if (n.fx !== undefined) continue; n.vx += (n.tx - n.x) * 0.5 * alpha; n.vy += (n.ty - n.y) * 0.5 * alpha; }
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j]; let dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
    if (l > 2500) continue; if (l < 1) { dx = 0.5; dy = 0.5; l = 1; }
    const w = -6 * alpha / l;
    if (a.fx === undefined) { a.vx += dx * w; a.vy += dy * w; }
    if (b.fx === undefined) { b.vx -= dx * w; b.vy -= dy * w; }
  }
  for (const n of nodes) { if (n.fx !== undefined) { n.x = n.fx; n.y = n.fy; continue; } n.vx *= 0.6; n.vy *= 0.6; n.x += n.vx; n.y += n.vy; }
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j], rr = a.r + b.r + 2.6; let dx = b.x - a.x, dy = b.y - a.y; const l2 = dx * dx + dy * dy;
    if (l2 >= rr * rr) continue; let l = Math.sqrt(l2); if (l < 0.01) { dx = 0.01; dy = 0; l = 0.01; }
    const push = (rr - l) / l * 0.5, fa = a.fx !== undefined ? 0 : (b.fx !== undefined ? 1 : 0.5), fb = b.fx !== undefined ? 0 : (a.fx !== undefined ? 1 : 0.5);
    a.x -= dx * push * fa * 2; a.y -= dy * push * fa * 2; b.x += dx * push * fb * 2; b.y += dy * push * fb * 2;
  }
}

// tkanka rodziny: gładka otoczka jej kart
function hull(pts) {
  pts = pts.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.slice().reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function smooth(h) {
  const n = h.length, P = (i) => h[(i + n) % n];
  let d = `M${r1(h[0][0])},${r1(h[0][1])}`;
  for (let i = 0; i < n; i++) { const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += `C${r1(p1[0] + (p2[0] - p0[0]) / 6)},${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)},${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])},${r1(p2[1])}`; }
  return d + 'Z';
}
fams.forEach((x) => {
  const pts = []; x.ms.forEach((m) => { const rr = m.r + 9; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; pts.push([m.x + Math.cos(a) * rr, m.y + Math.sin(a) * rr]); } });
  x.hull = smooth(hull(pts));
  x.px = x.ms.reduce((s, m) => s + m.x, 0) / x.ms.length; x.py = x.ms.reduce((s, m) => s + m.y, 0) / x.ms.length;
  x.x0 = Math.min(...x.ms.map((m) => m.x)); x.x1 = Math.max(...x.ms.map((m) => m.x)); x.y0 = Math.min(...x.ms.map((m) => m.y)); x.y1 = Math.max(...x.ms.map((m) => m.y));
});

// połączenia: karta z kartą łukiem proporcjonalnym do długości, rodzina z rodziną łukiem ku środkowi, jak wiązka przez rdzeń
const arc = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  return `M${r1(a.x)},${r1(a.y)}Q${r1(mx - dy * 0.12)},${r1(my + dx * 0.12)} ${r1(b.x)},${r1(b.y)}`; };
const agg = new Map();
links.forEach(([a, b]) => { const p = nodes[a].core < 0 && nodes[a].fam, q = nodes[b].core < 0 && nodes[b].fam; if (!p || !q || p === q) return;
  const key = p < q ? p + '|' + q : q + '|' + p; agg.set(key, (agg.get(key) || 0) + 1); });
const famIdx = new Map(fams.map((x, i) => [x.f, i]));

export const GRAF = {
  W, H, cx: CX, cy: CY, base: BASE, ink: INK,
  nodes: nodes.map((n) => ({ h: n.k.h, u: n.k.url, d: n.k.def, g: n.k.g, f: n.k.r2, x: r1(n.x), y: r1(n.y), r: r1(n.r), c: n.core >= 0 ? 1 : 0, deg: n.deg })),
  links: links.map(([a, b]) => [a, b, arc(nodes[a], nodes[b])]),
  fams: fams.map((x) => ({ f: x.f, g: x.g, n: x.ms.length, hull: x.hull, px: r1(x.px), py: r1(x.py), b: [r1(x.x0), r1(x.y0), r1(x.x1), r1(x.y1)] })),
  famLinks: [...agg.entries()].map(([key, c]) => { const [p, q] = key.split('|'), A = fams[famIdx.get(p)], B = fams[famIdx.get(q)];
    const mx = (A.px + B.px) / 2, my = (A.py + B.py) / 2;
    return [c, `M${r1(A.px)},${r1(A.py)}Q${r1(mx + (CX - mx) * 0.42)},${r1(my + (CY - my) * 0.42)} ${r1(B.px)},${r1(B.py)}`, famIdx.get(p), famIdx.get(q)]; }),
};
