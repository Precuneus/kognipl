// Iskra na karcie (jego wybór A, 2026-11-09): kropka nad ı w logo budzi się, mruga, wylatuje łukiem i oświetla akapit kursu snopem,
// który zostaje ciepłą plamą światła; mruga co jakiś czas. Na górze strony wraca do logo (jego słowo o stronie startowej: *when
// the page is at the top, Iskra should be in the logo*). Bez ruchu (przełącznik albo ustawienie systemu) siedzi od razu przy akapicie,
// a plama świeci od początku.
// Od 2026-12-05 kropka jest tym samym okiem co na stronie startowej (src/iskra/oko.js; jego słowa: *I want iskra to be on other subpages
// also*): patrzy tam, dokąd leci, przy akapicie patrzy w jego tekst i co jakiś czas rzuca okiem gdzie indziej, mruga jak oko.
// zmienna: strona, na której karta zmienia się bez przeładowania (Atlas, 2026-11-11); funkcja zwraca wtedy odśwież(), które szuka
// akapitu kursu od nowa po każdej zmianie karty
import { okoWSpanie } from '../iskra/oko.js';

export function iskraKursu(opcje = {}) {
  const html = document.documentElement;
  // przełącznik działa także na kartach bez akapitu kursu, gdzie rusza się tylko ziarno mózgu. Strona zmienia się w miejscu, bez
  // przeładowania, więc przycisk nie znika (jego słowa, 2026-12-31: *the button disappears for a momment*, potem *same for other subpages*):
  // klasa na html zatrzymuje style, a zdarzenie `kogni-ruch` mówi rycinom, krajobrazowi i Atlasowi, żeby stanęły albo ruszyły
  const btn = document.querySelector('.wk-anim');
  let iskra = lot(opcje);
  if (btn) {
    btn.setAttribute('aria-checked', String(!html.classList.contains('roj-cicho')));
    btn.addEventListener('click', () => {
      const cicho = html.classList.toggle('roj-cicho');
      try { localStorage.setItem('kogni-animacje', cicho ? 'off' : 'on'); } catch (e) {}
      btn.setAttribute('aria-checked', String(!cicho));
      iskra = lot(opcje, iskra.koniec());
      document.dispatchEvent(new CustomEvent('kogni-ruch'));
    });
  }
  return () => iskra.odswiez();
}

// jedno życie Iskry, z ruchem albo bez; koniec() sprząta po nim i mówi, czy siedziała przy akapicie, skąd następne zaczyna
function lot({ zmienna = false } = {}, przyAkapicie = false) {
  const cicho = document.documentElement.classList.contains('roj-cicho');
  let kurs = document.querySelector('.wk-kurs');
  if (!kurs && !zmienna) return { odswiez() {}, koniec: () => false };
  const zycie = new AbortController(), signal = zycie.signal;
  const koniec = () => { const przy = where === 'kurs' || where === 'lot'; zycie.abort(); clearTimeout(blinkT); cancelAnimationFrame(flying); is.remove(); if (knot) knot.style.visibility = ''; return przy && widacAkapit(); };
  const knot = document.querySelector('.rocznik-knot');

  const is = document.createElement('span');
  is.className = 'wk-iskra';
  is.setAttribute('aria-hidden', 'true');
  document.body.appendChild(is);
  const size = () => (knot ? Math.max(6, knot.getBoundingClientRect().width) : 7);
  const S = size();
  is.style.width = is.style.height = S + 'px';
  const oko = okoWSpanie(is, cicho);
  // w akapit patrzy w dół i w prawo, tam, gdzie pada jej światło
  const wAkapit = () => { oko.patrz(.6 + Math.random() * .7, .85); oko.zrenica(1.12); };

  const docXY = (el, fx, fy) => { const r = el.getBoundingClientRect(); return [r.left + scrollX + r.width * fx, r.top + scrollY + r.height * fy]; };
  const home = () => (knot ? docXY(knot, 0.5, 0.5) : [scrollX + 24, 24]);
  // przy lewym górnym rogu akapitu, tuż poza plamą, jak snop padający z góry
  const perch = () => { if (!kurs) return home(); const r = kurs.getBoundingClientRect(); return [r.left + scrollX + 2, r.top + scrollY - 10]; };
  const widacAkapit = () => { if (!kurs) return false; const r = kurs.getBoundingClientRect(); return r.top < innerHeight * 0.75 && r.bottom > innerHeight * 0.25; };
  let pos = home();
  const place = (p) => { pos = p; is.style.left = (p[0] - S / 2) + 'px'; is.style.top = (p[1] - S / 2) + 'px'; };

  let blinkT = 0, flying = 0;
  const blink = () => oko.mrugnij();
  const blinks = () => {
    clearTimeout(blinkT);
    const next = () => { blinkT = setTimeout(() => { if (where === 'kurs' && !flying) { if (Math.random() < .55) blink(); else wAkapit(); } next(); }, 3200 + Math.random() * 4200); };
    next();
  };

  let where = 'home';
  if (cicho) {
    // bez ruchu Iskra jest w jednym miejscu naraz, jak z ruchem: przy akapicie, kiedy go widać, w logo na górze strony; zmiana
    // miejsca jest natychmiastowa, a plama świeci cały czas (audyt 2026-11-09: dwie kropki naraz)
    if (kurs) kurs.classList.add('lit');
    const at = (w) => {
      where = w;
      if (w === 'kurs') { place(perch()); oko.patrz(.9, .85); is.classList.add('widac'); if (knot) knot.style.visibility = 'hidden'; }
      else { is.classList.remove('widac'); if (knot) knot.style.visibility = ''; }
    };
    const still = () => {
      const inView = widacAkapit();
      if (inView && where !== 'kurs') at('kurs');
      else if (!inView && (scrollY < 60 || !kurs) && where === 'kurs') at('home');
      else if (where === 'kurs') place(perch());
    };
    addEventListener('scroll', still, { passive: true, signal });
    addEventListener('resize', () => { if (where === 'kurs') place(perch()); }, { signal });
    still();
    return { koniec, odswiez() { kurs = document.querySelector('.wk-kurs'); if (kurs) kurs.classList.add('lit'); still(); } };
  }

  place(home());
  const fly = (to, done) => {
    cancelAnimationFrame(flying);
    const from = pos.slice();
    const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy);
    const T = Math.min(1600, Math.max(700, d * 0.55));
    const lift = Math.min(140, d * 0.18);
    const t0 = performance.now();
    // patrzy tam, dokąd leci; daleki przeskok spojrzenia sam mruga
    oko.patrz(Math.atan2(dy, dx), 1); oko.zrenica(1.2); oko.rozmiar(1.08);
    const step = (t) => {
      let k = Math.min(1, (t - t0) / T);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      place([from[0] + dx * e, from[1] + dy * e - Math.sin(Math.PI * e) * lift]);
      if (k < 1) flying = requestAnimationFrame(step);
      else { flying = 0; oko.rozmiar(1); oko.przysiad(.3); done && done(); }
    };
    flying = requestAnimationFrame(step);
  };

  const leave = () => {
    where = 'lot';
    if (knot) knot.style.visibility = 'hidden';
    is.classList.add('widac');
    blink();
    setTimeout(() => blink(), 320);
    setTimeout(() => signal.aborted || fly(perch(), () => { where = 'kurs'; if (kurs) kurs.classList.add('lit'); wAkapit(); blinks(); }), 650);
  };
  const back = () => {
    where = 'lot';
    if (kurs) kurs.classList.remove('lit');
    fly(home(), () => { where = 'home'; is.classList.remove('widac'); if (knot) knot.style.visibility = ''; });
  };

  let tick = 0;
  const check = () => {
    tick = 0; if (signal.aborted) return;
    const inView = widacAkapit();
    if (inView && where === 'home') leave();
    else if (!inView && (scrollY < 60 || !kurs) && where === 'kurs') back();
  };
  addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(check); }, { passive: true, signal });
  addEventListener('resize', () => { if (where === 'kurs') place(perch()); else if (where === 'home') place(home()); }, { signal });
  if (przyAkapicie) { where = 'kurs'; place(perch()); is.classList.add('widac'); if (knot) knot.style.visibility = 'hidden'; kurs.classList.add('lit'); wAkapit(); blinks(); }
  else if (kurs) kurs.classList.remove('lit');
  check();
  // nowa karta: Iskra przelatuje na jej akapit kursu albo wraca do logo, kiedy karta go nie ma
  return { koniec, odswiez() {
    const nowy = document.querySelector('.wk-kurs');
    if (nowy === kurs) return;
    kurs = nowy;
    if (where === 'kurs') { if (kurs && widacAkapit()) { kurs.classList.add('lit'); fly(perch()); } else back(); }
    else check();
  } };
}
