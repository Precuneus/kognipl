// Iskra w wolnych odcinkach: wszędzie tam, gdzie żadne miejsce strony jej nie prowadzi (model: THREADS/WWW/KOGNIPL/ISKRA.md;
// jego słowa, 2026-12-05: *we want Iskra to behave as living being. And only parts of the behaviour should be scripted*).
// Moduł niczego nie rysuje i nie dotyka strony. Gospodarz (rysunek strony) podaje w każdej klatce jej ciało, to, co widać na ekranie,
// i ruch strony, a dostaje cel w tym samym kształcie, w jakim Roj.astro podaje go do krok(): { id, tryb, x, y, I, ang, len, half, gaze, mood }.
// Skok, przysiad, grawitację i lądowanie robi więc jej dotychczasowe ciało.
//
// Postrzega patrząc: zna tylko to, co omiótł jej snop. Reszta ekranu jest dla niej ciemna, dopóki tam nie spojrzy, więc rozglądanie się
// jest sposobem, w jaki znajduje następne miejsce. Co dana rzecz jej daje, zależy od ciała: słowo w zasięgu jednego skoku jest siedziskiem.
// Nawyk: miejsca, przy których została dłużej, ciągną ją przy przewijaniu w górę (jego słowa, 2026-12-05: *think about how Iskra moves in
// reverse in story. Now it jumps abruptly. Give it more freedom, more character*); przy przewijaniu w dół ciągnie ją to, czego jeszcze nie widziała.

const SEKTORY = 8, DWA_PI = Math.PI * 2;
// zasięg jednego skoku, jak przy słowach osnów w Roj.astro (kand)
const SKOK_X = 380, SKOK_Y = 230, SKOK_MIN = 24;

// generator z ziarna: ten sam dzień daje tę samą Iskrę
export function ziarno(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function nowaWolna(los = Math.random) {
  return {
    los,
    znane: new Map(),            // id rzeczy -> { ile: sekundy spędzone przy niej, widz: sekundy w snopie, t: kiedy ostatnio w snopie }
    omiot: new Array(SEKTORY).fill(-1e9), // kiedy snop ostatnio przeszedł przez każdy kierunek
    kat: Math.PI / 2,            // dokąd patrzy
    katCel: Math.PI / 2,
    nastSpojrz: 0,
    siedzi: null,                // id rzeczy, na której siedzi
    zejdz: 0,                    // kiedy zejdzie
    mrug: false,
    sploszona: 0,
  };
}

const roznica = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const sektor = (k) => ((Math.floor(((k % DWA_PI) + DWA_PI) % DWA_PI / DWA_PI * SEKTORY)) % SEKTORY);

// rzeczy: [{ id, x, y, w, el? }] w układzie okna, x i y to środek górnej krawędzi (miejsce, na którym staje)
// cialo: { x, y, r }   swiat: { W, H, dy (przesunięcie strony w tej klatce, px), kier (1 w dół, -1 w górę), ku? ({ x, y } miejsca, które ją woła) }
export function wolnaKrok(S, cialo, rzeczy, swiat, dt, now) {
  const { W, H } = swiat, R = cialo.r * 1.95, zasieg = Math.min(W, H) * .55, pol = .42;
  S.mrug = false;

  // gwałtowny ruch strony płoszy: kurczy się i mruga
  if (Math.abs(swiat.dy) > 70) { S.sploszona = .5; S.mrug = true; }
  S.sploszona = Math.max(0, S.sploszona - dt);

  // spojrzenie: co chwilę przeskakuje w kierunek najdawniej omieciony, z odrobiną przypadku; daleki przeskok to mrugnięcie
  if (now > S.nastSpojrz) {
    let naj = 0, kiedy = Infinity;
    for (let i = 0; i < SEKTORY; i++) { const t = S.omiot[i] + S.los() * 900; if (t < kiedy) { kiedy = t; naj = i; } }
    S.katCel = (naj + .5) / SEKTORY * DWA_PI;
    if (Math.abs(roznica(S.katCel, S.kat)) > 1.1) S.mrug = true;
    S.nastSpojrz = now + 380 + S.los() * 900;
  }
  S.kat += roznica(S.katCel, S.kat) * Math.min(1, dt * 14);
  S.omiot[sektor(S.kat)] = now;

  // snop omiata: rzecz w stożku staje się znana
  let nowe = 0;
  const naEkranie = new Map();
  for (const q of rzeczy) {
    if (q.y < H * .06 || q.y > H * .94) continue;
    naEkranie.set(q.id, q);
    const dx = q.x - cialo.x, dy = q.y - cialo.y, d = Math.hypot(dx, dy);
    if (d > zasieg || (d > 30 && Math.abs(roznica(Math.atan2(dy, dx), S.kat)) > pol)) continue;
    let z = S.znane.get(q.id);
    if (!z) { z = { ile: 0, widz: 0, t: now }; S.znane.set(q.id, z); nowe++; }
    z.widz += dt; z.t = now;
  }

  // siedzi: czas przy rzeczy rośnie, a rzecz jedzie ze stroną razem z nią
  let tu = S.siedzi !== null ? naEkranie.get(S.siedzi) : null;
  if (S.siedzi !== null && !tu) { S.siedzi = null; }            // siedzisko zjechało z ekranu
  if (tu) S.znane.get(S.siedzi).ile += dt;

  // wybór następnego siedziska: tylko spośród rzeczy już widzianych i w zasięgu jednego skoku
  if (!tu || now > S.zejdz) {
    const wGore = swiat.kier < 0;
    let wyb = null, waga = -Infinity;
    for (const [id, q] of naEkranie) {
      if (id === S.siedzi) continue;
      const z = S.znane.get(id); if (!z) continue;
      const dx = Math.abs(q.x - cialo.x), dy = q.y - cialo.y;
      if (dx < SKOK_MIN && Math.abs(dy) < SKOK_MIN) continue;
      if (dx > SKOK_X || Math.abs(dy) > SKOK_Y) continue;
      // w górę ciągną miejsca, przy których była dłużej, i te wyżej na ekranie (pod prąd tekstu); w dół to, przy czym jeszcze nie siedziała
      const nawyk = wGore ? Math.min(3, z.ile) * 1.2 - dy / SKOK_Y : (z.ile > 0 ? -1 : 1) + dy / SKOK_Y * .4;
      // miejsce, które ją woła (swiat.ku), ciągnie ku sobie: bliższe mu słowa ważą więcej
      const ku = swiat.ku ? Math.hypot(q.x - swiat.ku.x, q.y - swiat.ku.y) / SKOK_Y * 1.2 : 0;
      const w = nawyk - ku + S.los() * 1.1;
      if (w > waga) { waga = w; wyb = id; }
    }
    if (wyb !== null) { S.siedzi = wyb; tu = naEkranie.get(wyb); S.zejdz = now + 500 + S.los() * 1100 + (wGore ? Math.min(1400, S.znane.get(wyb).ile * 400) : 0); }
    else if (tu) S.zejdz = now + 300;                             // nic w zasięgu: zostaje i rozgląda się dalej
  }

  const oko = { pd: 1.05 + (nowe ? .2 : 0) + (S.sploszona > 0 ? .15 : 0), lid: 1, joy: tu && S.znane.get(S.siedzi).ile > 1.5 ? .3 : 0 };
  const skala = S.sploszona > 0 ? .9 : nowe ? 1.1 : 1;
  const snop = { I: .32, ang: S.kat, len: zasieg, half: pol, gaze: S.kat };
  if (tu) return { id: 'wolna-' + S.siedzi, tryb: 'stoj', x: tu.x, y: tu.y - R, el: tu.el, mood: oko, skala, mrug: S.mrug, ...snop };
  // nic jeszcze nie zna: wisi w miejscu i rozgląda się, aż snop coś omiecie
  return { id: 'wolna-szuka', tryb: 'lot', x: Math.max(14, Math.min(W - 14, cialo.x)), y: Math.max(H * .12, Math.min(H * .88, cialo.y)), mood: oko, skala, mrug: S.mrug, ...snop };
}
