// Dymki rycin (jego słowa, 2026-12-14: *Clicking on something opens a bubble next to the cursor with simple explanation*; 2026-12-26: *why it
// is a repetitive mistake that when you create figures you do not automatically add the bubbles to the parts of the figure*). Naciśnięcie
// nazwy albo części rysunku otwiera obok dymek z jednym albo dwoma zdaniami, a gdy jest o niej karta, z drzwiami do karty. Drugie
// naciśnięcie w tym samym miejscu, naciśnięcie obok i Esc zamykają go. Wygląd jest ten sam co dymka terminu (TerminDymek.astro), a oba
// nigdy nie są otwarte naraz.
//
// teksty: { klucz: [tytuł, zdania, adres karty albo nic] } w atrybucie data-dymki ramy. Klucz części to data-n nazwy, data-d elementu
// rysunku albo to, co na płótnie zwróci gdzie(x, y). czynne(): czy dymki teraz odpowiadają. klucze: części bez nazwy na rysunku, które
// dla klawiatury i czytnika mają przycisk widoczny dopiero z fokusem.
let D = null, otw = null;
export const zamknij = () => { if (!otw) return; D.hidden = true; if (otw.el) otw.el.setAttribute('aria-expanded', 'false'); otw = null; };
const wroc = () => { const e = otw && otw.el; zamknij(); if (e) e.focus({ preventScroll: true }); };
function dymek() {
  D = document.createElement('div'); D.className = 'td ryc-dymek'; D.hidden = true;
  D.innerHTML = '<button type="button" class="td-x" aria-label="Zamknij">×</button><p class="td-t"></p><p class="td-p"></p><p class="td-cta"><a class="td-a wrota" href="#">Otwórz kartę</a></p>';
  D.querySelector('.td-x').addEventListener('click', wroc);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && otw) wroc(); });
  addEventListener('scroll', zamknij, { passive: true }); addEventListener('resize', zamknij);
  document.addEventListener('click', (e) => { if (otw && !e.target.closest('.ryc-dymek') && !e.ryc) zamknij(); });
  const termin = (e) => { if (otw && e.target.closest && e.target.closest('a[data-def]')) zamknij(); };
  document.addEventListener('pointerover', termin); document.addEventListener('focusin', termin);
}
function pokaz(rama, klucz, [tytul, zdanie, karta], x, y, el) {
  const ta = otw && otw.rama === rama && (otw.klucz === klucz || (!el && !otw.el && Math.hypot(otw.x - x, otw.y - y) < 14)); zamknij(); if (ta) return;
  const t0 = document.querySelector('.td-w:not([hidden]) .td-x'); if (t0) t0.click();
  D.style.setProperty('--c', getComputedStyle(rama).getPropertyValue('--ink') || '#f0c060'); D.querySelector('.td-t').textContent = tytul; D.querySelector('.td-p').textContent = zdanie;
  const c = D.querySelector('.td-cta'); c.hidden = !karta; if (karta) c.firstChild.href = karta;
  // dymek leży w dokumencie zaraz za swoją nazwą, więc Tab prowadzi z niej prosto do drzwi karty
  if (el) el.after(D); else rama.querySelector('.ryc-pole').append(D);
  D.hidden = false; const w = D.offsetWidth, h = D.offsetHeight, m = 12; let l = x + 14, t = y + 14; if (l + w > innerWidth - m) l = Math.max(m, x - w - 14); if (t + h > innerHeight - m) t = Math.max(m, y - h - 14);
  D.style.left = l + 'px'; D.style.top = t + 'px'; otw = { rama, klucz, el, x, y }; if (el) el.setAttribute('aria-expanded', 'true');
  rama.querySelector('.ryc-glos').textContent = (el && el.classList.contains('ryc-ukryty') ? '' : tytul + '. ') + zdanie;
}
export function dymki(rama, { gdzie, czynne = () => true, teksty, klucze } = {}) {
  if (!D) dymek(); const T = teksty || JSON.parse(rama.dataset.dymki || '{}'), txt = (k) => (typeof T === 'function' ? T(k) : T[k]), pole = rama.querySelector('.ryc-pole');
  const glos = document.createElement('span'); glos.className = 'ryc-glos'; glos.setAttribute('role', 'status'); rama.append(glos);
  const nacisk = (k, x, y, el) => { const q = k && czynne() && txt(k); if (!q) return false; pokaz(rama, k, q, x, y, el); return true; };
  const z = (e, k) => { const r = e.getBoundingClientRect(); return nacisk(k, r.left + r.width / 2, r.bottom - 8, e); };
  rama.querySelectorAll('.ryc-tag[data-n], [data-d]').forEach((e) => { const k = e.dataset.n || e.dataset.d; if (!txt(k)) return; e.classList.add('ryc-cel'); const nazwa = e.classList.contains('ryc-tag');
    if (nazwa) { e.removeAttribute('aria-hidden'); e.setAttribute('role', 'button'); e.setAttribute('aria-expanded', 'false'); e.tabIndex = 0; e.addEventListener('keydown', (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ') return; ev.preventDefault(); z(e, k); }); }
    e.addEventListener('click', (ev) => { if (nacisk(k, ev.clientX, ev.clientY, nazwa ? e : null)) ev.ryc = true; }); });
  (klucze || (teksty ? [] : Object.keys(T).filter((k) => !rama.querySelector(`.ryc-tag[data-n="${k}"]`)))).forEach((k) => { const q = txt(k); if (!q) return; const u = document.createElement('button'); u.type = 'button'; u.className = 'ryc-ukryty'; u.textContent = q[0]; u.setAttribute('aria-expanded', 'false'); pole.append(u);
    u.addEventListener('click', (ev) => { if (z(u, k)) ev.ryc = true; }); });
  const cv = rama.querySelector('canvas'); if (!cv || !gdzie) return;
  const co = (ev) => { const r = cv.getBoundingClientRect(); return gdzie(ev.clientX - r.left, ev.clientY - r.top); };
  cv.addEventListener('click', (ev) => { if (nacisk(co(ev), ev.clientX, ev.clientY)) ev.ryc = true; });
  cv.addEventListener('pointermove', (ev) => { cv.style.cursor = czynne() && txt(co(ev)) ? 'pointer' : ''; });
}
