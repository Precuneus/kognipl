// Full screen for the Animacje films, in the form of the Atlas's: the whole film, both windows, the narration and the player, through the
// Fullscreen API; where the API is missing or refuses (iPhone, an embedded browser that never answers) the film covers the window instead.
// The same button and Escape bring it back, and the rest of the page is inert meanwhile, so Tab and a screen reader stay inside the film.
export function pelnyEkran(przycisk, blok) {
  if (!przycisk || !blok) return;
  const wejdz = blok.requestFullscreen || blok.webkitRequestFullscreen;
  const wyjdz = document.exitFullscreen || document.webkitExitFullscreen;
  const naEkranie = () => (document.fullscreenElement || document.webkitFullscreenElement) === blok;
  let nakladka = false, czeka = 0, uspione = [], przewiniecie = null, chce = false;   // chce: what the viewer's last press asked for
  const uspij = (tak) => {
    uspione.forEach((e) => { e.inert = false; }); uspione = [];
    if (!tak) return;
    for (let w = blok; w && w !== document.body; w = w.parentElement) for (const b of w.parentElement.children) if (b !== w && !b.inert && b.tagName !== 'SCRIPT') { b.inert = true; uspione.push(b); }
  };
  const bar = blok.querySelector('.bar');
  const zmierz = () => {   // the player's own height without its padding, which a phone's full screen leaves on the screen
    if (!bar) return; const c = getComputedStyle(bar);
    blok.style.setProperty('--sym-bar', Math.ceil(bar.getBoundingClientRect().height - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)) + 'px');
  };
  addEventListener('resize', zmierz);
  const pokaz = (tak) => {
    zmierz();
    // the page keeps its place under the film: a phone's browser moves the scroll to the top when the film leaves the flow, so the place
    // is taken on entry and given back on leaving
    if (tak && przewiniecie === null) przewiniecie = scrollY;
    blok.classList.toggle('sym-pelny', tak); blok.classList.toggle('sym-nakladka', tak && nakladka);
    document.documentElement.classList.toggle('sym-bez-przewijania', tak && nakladka);
    przycisk.setAttribute('aria-pressed', String(tak));
    uspij(tak);
    dispatchEvent(new Event('resize'));   // the film measures its narration and its windows again, also where the window itself kept its size (the cover)
    if (!tak && przewiniecie !== null) { const y = przewiniecie; przewiniecie = null; const wroc = () => scrollTo(0, y); wroc(); requestAnimationFrame(wroc); }
  };
  const naNakladke = (tak) => { clearTimeout(czeka); nakladka = tak; pokaz(tak); };
  przycisk.addEventListener('click', () => {
    if (blok.classList.contains('sym-pelny')) { chce = false; if (nakladka) naNakladke(false); else if (wyjdz) wyjdz.call(document); return; }
    chce = true; przewiniecie = scrollY;   // taken at the press, before the browser's full screen changes the layout
    if (!wejdz) { naNakladke(true); return; }
    czeka = setTimeout(() => { if (!naEkranie()) naNakladke(true); }, 500);   // an embedded browser that does not answer the request at all
    try { const p = wejdz.call(blok); if (p && p.catch) p.catch(() => naNakladke(true)); } catch (e) { naNakladke(true); }
  });
  // a full screen that arrives after the overlay took over (macOS animates the change past half a second) replaces the overlay, so the
  // button and Escape then leave the browser's full screen and nothing is left standing
  // and one that arrives after the viewer already left the cover is left at once
  const zmiana = () => {
    if (naEkranie()) { clearTimeout(czeka); if (!chce) { if (wyjdz) wyjdz.call(document); return; } nakladka = false; pokaz(true); }
    else if (!nakladka) { chce = false; pokaz(false); }
  };
  document.addEventListener('fullscreenchange', zmiana); document.addEventListener('webkitfullscreenchange', zmiana);
  // an Escape that closed a list or let a station go is spent there, so one press never closes two things
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nakladka && !e.defaultPrevented) { chce = false; naNakladke(false); } });
}
