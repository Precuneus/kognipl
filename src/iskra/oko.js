// Oko Iskry: jedno dla całej strony (model: THREADS/WWW/KOGNIPL/ISKRA.md; jego słowa, 2026-12-05: *Make her behave more like an eye.
// Blinking, it can enlarge or get smaller also*, *I want iskra to be on other subpages also*). Moduł niczego sam nie rysuje i nie ma
// własnej pętli: gospodarz, czyli rysunek strony, woła go w swojej klatce i na swoim płótnie. Na ekranie startowym i w historii
// gospodarzem jest Roj.astro, na kartach i na stronie 404 mała ramka przy kropce (okoWSpanie niżej).
//
// Stan oka, I: { x, y, r, skala, sq, vy, kontakt, lean, rot, mach, joy, lid, mrug, pd, gx, gy, bi, bang, blen, bhalf, zdz, splosz,
// gora, dol, skos, mrugW, skV }.
// Pierścień to tęczówka, rdzeń to źrenica. Źrenica patrzy tam, dokąd świeci snop albo dokąd Iskra leci, rozszerza się z zaskoczenia
// i zaciekawienia, zwęża się, kiedy patrzy w zapaloną sieć; powieki przymykają się, radość mruży oko w łuk. Daleki przeskok spojrzenia
// to mrugnięcie. Całe oko rośnie, kiedy coś ją ciekawi, i kurczy się, kiedy się spłoszy.

// snop światła
export function rysujSnop(g, I, r) {
  if (!(I.bi > .02 && I.blen > 4)) return;
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1;
  const gr = g.createRadialGradient(I.x, I.y, r, I.x, I.y, I.blen);
  gr.addColorStop(0, 'rgba(255,214,140,' + .26 * I.bi + ')'); gr.addColorStop(.55, 'rgba(240,192,96,' + .07 * I.bi + ')'); gr.addColorStop(1, 'rgba(240,192,96,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(I.x, I.y); g.arc(I.x, I.y, I.blen, I.bang - I.bhalf, I.bang + I.bhalf); g.closePath(); g.fill();
}

// ciało oka: poświata, powieki z mrugnięciem, łuk radości, tęczówka, źrenica, machająca rączka; A to widoczność od 0 do 1
export function rysujOko(g, I, A, cicho) {
  const r = I.r * I.skala;
  const st = I.kontakt ? 0 : Math.min(.22, Math.abs(I.vy) / 3000), sx = (1 + I.sq * .9) * (1 - st * .5), sy = (1 - I.sq * .7) * (1 + st);
  g.save(); g.globalCompositeOperation = 'source-over';
  g.translate(I.x, I.y + r * 1.95); g.rotate(I.lean); g.scale(sx, sy); g.translate(0, -r * 1.95);
  // machanie: rączka w górę, kołysze się nad iskrą
  if (I.mach > .02) {
    const ka = -1.15 + .55 * Math.sin(performance.now() / 120), L = r * 2.8 * I.mach, x0 = Math.cos(-.75) * r * 1.75, y0 = Math.sin(-.75) * r * 1.75;
    g.globalAlpha = .9 * A * I.mach; g.strokeStyle = '#f0c060'; g.lineWidth = r * .34; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(ka) * L, y0 + Math.sin(ka) * L); g.stroke();
    g.fillStyle = '#f0c060'; g.beginPath(); g.arc(x0 + Math.cos(ka) * L, y0 + Math.sin(ka) * L, r * .42, 0, 6.283); g.fill();
  }
  g.rotate(I.rot);
  // poświata rośnie z okiem najwyżej do 1,3 jego rozmiaru, więc duże oko nie zalewa strony światłem
  const rg = I.r * Math.min(I.skala, 1.3);
  const gl = g.createRadialGradient(0, 0, rg * .5, 0, 0, rg * 5.5);
  gl.addColorStop(0, 'rgba(240,192,96,' + .4 * A + ')'); gl.addColorStop(1, 'rgba(240,192,96,0)');
  g.globalAlpha = 1; g.fillStyle = gl; g.beginPath(); g.arc(0, 0, rg * 5.5, 0, 6.283); g.fill();
  // powolne mrugnięcie (mrugW) trwa 650 ms, zwykłe 150 ms
  const bu = (performance.now() - I.mrug) / (I.mrug === I.mrugW ? 650 : 150), lid = cicho ? 1 : Math.min(I.lid, bu < 0 || bu > 1 ? 1 : Math.abs(1 - 2 * bu) * .92 + .08); g.scale(1, lid);
  if (I.joy > .02) {
    const R2 = r * 1.95; g.beginPath(); g.rect(-R2 * 2, -R2 * 2, R2 * 4, R2 * 4);
    g.moveTo(R2 * 1.05, R2 * (.75 + (1 - I.joy) * 1.9)); g.arc(0, R2 * (.75 + (1 - I.joy) * 1.9), R2 * 1.05, 0, Math.PI * 2); g.clip('evenodd');
  }
  // powieki: górna opada (gora), dolna się podnosi (dol), górna przechyla się na jedną stronę (skos); tęczówka i źrenica chowają się pod nimi,
  // a brzeg powieki rysuje się złotą kreską. Bez nich oko jest takie jak zawsze.
  const gT = I.gora || 0, gB = I.dol || 0, sk = I.skos || 0, RL = r * 1.95, yT = -RL + 1.7 * RL * gT, yB = RL - 1.7 * RL * gB, a = sk * RL * .55;
  const wiecz = gT > .02 || gB > .02 || Math.abs(sk) > .02;
  const gorna = () => { g.moveTo(-RL * 1.3, yT - a); g.quadraticCurveTo(0, yT - RL * .22 * (1 - gT), RL * 1.3, yT + a); };
  const dolna = () => { g.moveTo(RL * 1.3, yB); g.quadraticCurveTo(0, yB + RL * .22 * (1 - gB), -RL * 1.3, yB); };
  g.save();
  if (wiecz) { g.beginPath(); gorna(); g.lineTo(RL * 1.3, yB); g.quadraticCurveTo(0, yB + RL * .22 * (1 - gB), -RL * 1.3, yB); g.closePath(); g.clip(); }
  g.globalAlpha = .92 * A; g.strokeStyle = '#f0c060'; g.lineWidth = r * .36; g.beginPath(); g.arc(0, 0, r * 1.75, 0, 6.283); g.stroke();
  const pr = r * Math.max(.45, Math.min(1.4, I.pd)), maxo = Math.max(0, r * 1.75 - r * .36 / 2 - pr - r * .12);
  g.globalAlpha = A; g.fillStyle = '#f0c060'; g.beginPath(); g.arc(I.gx * maxo, I.gy * maxo, pr, 0, 6.283); g.fill();
  g.restore();
  if (wiecz) {
    g.beginPath(); g.arc(0, 0, r * 1.75 + r * .2, 0, 6.283); g.clip();
    g.globalAlpha = .92 * A; g.strokeStyle = '#f0c060'; g.lineWidth = r * .4; g.lineCap = 'round';
    if (gT > .02 || Math.abs(sk) > .02) { g.beginPath(); gorna(); g.stroke(); }
    if (gB > .02) { g.beginPath(); dolna(); g.stroke(); }
  }
  g.restore();
}

// krok oka. c to cel klatki (jego gaze, mood, skala, mrug, id, slizg, hura, macha), o to stan gospodarza:
// { cicho, wstecz (0..1, przewijanie w górę), wSkoku (w powietrzu na łyżwach), przech (przechył po hamowaniu), jasno (0..1, jak jasne jest to, w co patrzy) }
export function okoKrok(I, c, dt, now, o) {
  let ang = 0, amt = 0;
  const v = Math.hypot(I.vx, I.vy), cicho = o.cicho, WS = o.wstecz || 0;
  if (I.bi > .1) { ang = I.bang; amt = 1; }
  else if (v > 60) { ang = Math.atan2(I.vy, I.vx); amt = Math.min(1, v / 420); }
  else if (c.gaze !== undefined) { ang = c.gaze; amt = c.gazeAmt ?? .8; }
  if (WS > .05 && I.bi < .3) { ang = c.id === 'osnowy' ? 0 : -Math.PI / 2; amt = Math.max(amt, .9 * WS); }
  const m = c.mood || { pd: 1, lid: 1 };
  if (c.id === 'dom' || c.id === 'wiki') amt = 0;
  const e = cicho ? 1 : Math.min(1, dt * 11);
  // daleki przeskok spojrzenia to mrugnięcie, jak w oku; cel może też mrugnąć sam (c.mrug)
  const tx = Math.cos(ang) * amt, ty = Math.sin(ang) * amt;
  if (!cicho && I.joy < .1 && now - I.mrug > 900 && ((amt > .5 && Math.hypot(tx - I.gx, ty - I.gy) > 1.3) || c.mrug)) { I.mrug = now; if (c.mrug === 'wolno') I.mrugW = now; }
  I.gx += (tx - I.gx) * e; I.gy += (ty - I.gy) * e;
  // bez animacji źrenica, powieki i postawa stają od razu w stanie celu, jednym ruchem (jego słowa,
  // 2026-11-10: *Animations off should switch off all animations*)
  const kr = (k) => (cicho ? 1 : Math.min(1, dt * k));
  I.zdz *= cicho ? 0 : Math.exp(-dt * 2.6);
  I.splosz = cicho ? 0 : (I.splosz || 0) * Math.exp(-dt * 3);
  // źrenica zwęża się, kiedy snop pada na zapaloną sieć
  const jasno = I.bi > .3 ? (o.jasno || 0) : 0;
  I.pd += ((m.pd || 1) * (1 - .12 * WS) * (1 - .14 * jasno) + I.zdz * .45 + (o.wSkoku ? .3 : 0) - I.pd) * kr(7);
  I.lid += ((m.lid || 1) * (1 - .14 * WS) - I.lid) * kr(6);
  I.gora = (I.gora || 0) + ((m.gora || 0) - (I.gora || 0)) * kr(8); I.dol = (I.dol || 0) + ((m.dol || 0) - (I.dol || 0)) * kr(8); I.skos = (I.skos || 0) + ((m.skos || 0) - (I.skos || 0)) * kr(8);
  if (!cicho && now > I.nast) { if (I.nast && I.joy < .1) I.mrug = now; I.nast = now + 9000 + Math.random() * 7000; }
  I.joy += ((m.joy || 0) * (1 - .35 * WS) * (o.wSkoku ? .15 : 1) * (c.hura && !I.kontakt ? .3 : 1) - I.joy) * kr(9);
  I.lean += ((c.slizg && I.kontakt ? Math.max(-.35, Math.min(.35, I.vx / 700)) + (o.przech || 0) : 0) - I.lean) * kr(8);
  I.mach += ((c.macha && I.kontakt ? 1 : 0) - I.mach) * kr(6);
  // całe oko rośnie z zaciekawienia (szeroka źrenica celu) i kurczy się, kiedy się spłoszy; cel z własną skalą (kropka w wiki) zostaje przy niej
  const ciek = c.skala ? 1 : 1 + .5 * Math.max(0, (m.pd || 1) - 1.05);
  const cel = (c.skala || 1) * ciek * (1 - .14 * I.splosz);
  // cel ze sprężyną (c.sprez) dochodzi do rozmiaru z przestrzeleniem i wraca, jak żywe oko, które się wybałusza albo kurczy
  if (c.sprez && !cicho) {
    // c.sprez może podać sztywność: twarde wybałuszenie (180), miękkie puszczenie (35); tłumienie zawsze to samo, z przestrzeleniem
    const kS = typeof c.sprez === 'number' ? c.sprez : 70;
    I.skV = (I.skV || 0) + ((cel - I.skala) * kS - (I.skV || 0) * 2 * Math.sqrt(kS) * .54) * dt; I.skala += I.skV * dt;
  }
  else { I.skV = 0; I.skala += (cel - I.skala) * kr(5); }
}

// Oko w kropce dokumentu: karty wiki i strona 404, gdzie Iskra jest elementem strony i jedzie z jej przewijaniem. Element dostaje małe
// płótno z tym samym okiem; rysuje się tylko wtedy, kiedy coś się w oku zmienia, i potem staje.
export function okoWSpanie(span, cicho = false) {
  const r = 4.4, B = Math.ceil(r * 12), dpr = Math.min(2, window.devicePixelRatio || 1);
  const cv = document.createElement('canvas'); cv.width = cv.height = Math.round(B * dpr);
  cv.style.cssText = 'position:absolute;left:50%;top:50%;width:' + B + 'px;height:' + B + 'px;transform:translate(-50%,-50%);pointer-events:none';
  span.appendChild(cv); span.classList.add('wk-oko');
  const g = cv.getContext('2d');
  const I = { x: B / 2, y: B / 2, r, skala: 1, sq: 0, vy: 0, kontakt: true, lean: 0, rot: 0, mach: 0, joy: 0, lid: 1, mrug: -1e9, pd: 1, gx: 0, gy: 0 };
  const C = { gx: 0, gy: 0, pd: 1, skala: 1, joy: 0 };
  let raf = 0, koniec = 0, ost = 0;
  const rys = () => { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, B, B); rysujOko(g, I, 1, cicho); };
  const daleko = () => Math.hypot(C.gx - I.gx, C.gy - I.gy) > .01 || Math.abs(C.pd - I.pd) > .01 || Math.abs(C.skala - I.skala) > .005 || Math.abs(C.joy - I.joy) > .01 || Math.abs(I.sq) > .01;
  const klatka = (t) => {
    const dt = Math.min(.033, Math.max(.001, (t - ost) / 1000)); ost = t;
    const e = Math.min(1, dt * 11);
    I.gx += (C.gx - I.gx) * e; I.gy += (C.gy - I.gy) * e; I.pd += (C.pd - I.pd) * Math.min(1, dt * 7);
    I.skala += (C.skala - I.skala) * Math.min(1, dt * 5); I.joy += (C.joy - I.joy) * Math.min(1, dt * 9); I.sq *= Math.exp(-dt * 9);
    rys();
    raf = t < koniec || daleko() ? requestAnimationFrame(klatka) : 0;
  };
  const ozyw = (ms = 0) => {
    if (cicho) { I.gx = C.gx; I.gy = C.gy; I.pd = C.pd; I.skala = C.skala; I.joy = C.joy; I.sq = 0; rys(); return; }
    koniec = Math.max(koniec, performance.now() + ms);
    if (!raf) { ost = performance.now(); raf = requestAnimationFrame(klatka); }
  };
  rys();
  return {
    I,
    // przełącznik Animacje: oko staje od razu albo znów się rusza
    cichy(b) { cicho = b; cancelAnimationFrame(raf); raf = 0; ozyw(); },
    // spojrzenie w kierunku ang (radiany, 0 w prawo, w dół dodatnie) z siłą 0..1; daleki przeskok mruga
    patrz(ang, amt = .8) {
      const tx = Math.cos(ang) * amt, ty = Math.sin(ang) * amt;
      if (!cicho && Math.hypot(tx - C.gx, ty - C.gy) > 1.3 && performance.now() - I.mrug > 900) I.mrug = performance.now();
      C.gx = tx; C.gy = ty; ozyw(200);
    },
    prosto() { C.gx = C.gy = 0; ozyw(); },
    mrugnij() { if (cicho) return; I.mrug = performance.now(); ozyw(200); },
    zrenica(pd) { C.pd = pd; ozyw(); },
    rozmiar(s) { C.skala = s; ozyw(); },
    radosc(j) { C.joy = j; ozyw(); },
    przysiad(sq) { if (cicho) return; I.sq = sq; ozyw(300); },
  };
}
