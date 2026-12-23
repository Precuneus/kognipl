// Zdanie na nitce: dla każdej pary połączonych kart zdanie, w którym stoi odnośnik między nimi, więc nitka mówi, dlaczego jest (jego słowa,
// 2026-12-23: *how can we make it look better and more intuitive?*, *i like the direction*). Liczone przy budowaniu z treści kart; przeglądarka
// wczytuje je dopiero, gdy ktoś wskaże kartę w krajobrazie. Słowa odnośnika stoją między \u0001 i \u0002.
import { KARTY, card } from './data.js';

const bezGlos = (t) => t.replace(/\s*\((?:ang|łac|niem|gr)\.[^)]*?,\s*([A-Z][A-Za-z0-9+]{1,6})\)/g, ' ($1)').replace(/\s*\((?:ang|łac|niem|gr)\.[^)]*\)/g, '')
  .replace(/\s*\([^()]*\b\d{4}[a-z]?[^()]*\)/g, '').replace(/\{\{#?([^}|]+)(?:\|([^}]+))?\}\}/g, (_, a, c) => c || a);
// zdanie kończy się przed wielką literą albo cudzysłowem; skrót (np., in., m.in.) i inicjał (H.M.) go nie kończą
const zdania = (t) => { const out = []; let od = 0; const re = /[.!?…][”")]?(?=\s+[„(\[]*[A-ZĄĆĘŁŃÓŚŹŻ0-9])/g; let m;
  while ((m = re.exec(t))) { const przed = t.slice(od, m.index + 1); if (/(?:^|[\s(„])(?:np|in|m\.in|tzw|ok|ang|tys|mln|r|w|por|dr|prof|św|[A-ZŁŚŻ](?:\.[A-Z])?)\.$/.test(przed) && m[0][0] === '.') continue; out.push(t.slice(od, m.index + m[0].length).trim()); od = m.index + m[0].length; }
  out.push(t.slice(od).trim()); return out.filter(Boolean); };
// zdanie, które zaczyna się od wskazania wstecz, samo na nitce gubi, o czym mówi
const WSTECZ = /^(?:[WZ] (?:jego|jej|ich|tej|tego|tym|tych)|Trzeci|Trzecia|Badacze ci|Ten|Ta|To|Te|Ci|Tak|Taki|Taka|Takie|Tym|Tego|Tej|Tych|Jego|Jej|Ich|On|Ona|Ono|Oni|One|Dlatego|Dzięki temu|Według autor|Autorzy|Autorki|Badani|Drugi|Druga|Potem|Wtedy|Tam|Obie|Oba|Obaj|Także|Podobnie|W tym|Z tego|Do tego|Podręcznik|Jeśli tak|Oboje)(?![a-ząćęłńóśźż])/;

// zdanie, które tylko odsyła do karty, niczego nie łączy; wtedy na nitce stoi opis sąsiada
const ODSYLA = /(?:Więcej o|mówi karta|mówią karty|zobacz kart|^Na kogni\.pl|dotyczą karty|opisują karty)/i;

function najlepsze(k, t) {
  let best = null, bs = -Infinity;
  const kawalki = k.body.filter((b) => b.t).map((b, i) => [b.t, (b.przyklad ? -25 : 0) + (b.kurs ? -8 : 0) - i]).concat(k.nets.map((x) => [x[1], -30]));
  for (const [txt, waga] of kawalki) for (const z of zdania(bezGlos(txt))) {
    let trafione = false;
    const s = z.replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, (_, a, c) => { const slowa = c || a; if (!trafione && card(a.trim()) === t) { trafione = true; return '\u0001' + slowa + '\u0002'; } return slowa; });
    if (!trafione || ODSYLA.test(s) || WSTECZ.test(s.replace(/[\u0001\u0002]/g, ''))) continue;
    const c = s.replace(/, co opisuj[eą] kart[ay] \u0001[^\u0002]*\u0002/, '');   // „co opisuje karta…” odpada, zdanie zostaje
    const n = c.length, imie = s.toLowerCase().includes(k.h.toLowerCase().slice(0, Math.max(5, k.h.length - 2)));
    const w = waga + (imie ? 18 : 0) - Math.max(0, n - 190) * 0.35 - Math.max(0, 50 - n);
    if (w > bs) { bs = w; best = c; }
  }
  return best && { z: skroc(best), w: bs };
}
// długie zdanie zostaje w kawałku wokół odnośnika, cięte na granicy słowa
function skroc(s) {
  const M = 270; if (s.length <= M) return s;
  const a = s.indexOf('\u0001'), b = s.indexOf('\u0002');
  let od = Math.max(0, Math.min(a - 60, s.length - M)), dok = Math.min(s.length, Math.max(b + 40, od + M));
  if (b < M - 30) { od = 0; dok = M; }
  if (od > 0) od = s.indexOf(' ', od) + 1; if (dok < s.length) dok = s.lastIndexOf(' ', dok);
  return (od > 0 ? '…\u00a0' : '') + s.slice(od, dok).replace(/[,;:–]$/, '') + (dok < s.length ? '…' : '');
}

// { karta: { karta: zdanie } }, każda para raz, pod tą kartą, z której zdanie pochodzi
export const NITKI = {};
KARTY.forEach((k) => {
  const cele = new Set(); for (const m of (k.body.map((b) => b.t || '').join(' ') + ' ' + k.nets.map((x) => x[1]).join(' ')).matchAll(/\[\[([^\]|#]+)/g)) { const t = card(m[1].trim()); if (t && t !== k) cele.add(t); }
  cele.forEach((t) => { const x = najlepsze(k, t); if (!x) return; const juz = NITKI[t.id] && NITKI[t.id][k.id];
    if (juz && juz.w >= x.w) return; if (juz) delete NITKI[t.id][k.id]; (NITKI[k.id] = NITKI[k.id] || {})[t.id] = x; });
});
Object.values(NITKI).forEach((o) => Object.keys(o).forEach((k) => { o[k] = o[k].z; }));
