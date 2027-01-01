// Szukanie w wiki w przeglądarce: pole nad grafem i pole w wierszu ścieżki każdej karty (jego słowo, 2026-12-23: *we need a search bar for wiki*).
// Zachowuje się jak szukanie obszaru w Atlasie: strzałki chodzą po liście, Enter otwiera, Esc zamyka. Na stronie grafu znalezione
// karty zapalają się w grafie. Dopasowanie liczy szukaj-rdzen.js, a dane przychodzą z kogni.pl dopiero, gdy ktoś dotknie pola.
import { przygotuj, przygotujTeksty, szukaj, zdanieZ, trafia } from './szukaj-rdzen.js';

// próg, od którego wiki ma kartę na to pytanie, i próg najbliższych kart (180 pytań próbnych, 2026-12-23); do tego najrzadsze słowo
// pytania musi stać w nazwie, innych nazwach albo pierwszym zdaniu karty, a nie tylko gdzieś w jej treści
const PEWNE = 2.5, BLISKIE = 0.5;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ileKart = (n) => n + (n === 1 ? ' karta' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? ' karty' : ' kart');

// pierwsze pytania stoją zawsze na początku, reszta przychodzi za każdym otwarciem strony w innej kolejności
const tasuj = (P, ile) => { const r = P.slice(ile); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return P.slice(0, ile).concat(r); };

let nazwy = null, teksty = null;   // jedno wczytanie na stronę, także gdy pola są dwa
const wezNazwy = () => (nazwy = nazwy || fetch('/wiki/szukaj.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => ({ W: przygotuj(j.karty), pytania: tasuj(j.pytania, j.pierwsze || 5), T: null })).catch(() => { nazwy = null; return null; }));
const wezTeksty = () => (teksty = teksty || Promise.all([wezNazwy(), fetch('/wiki/szukaj-tekst.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })]).then(([D, T]) => { if (!D) throw new Error('brak nazw'); przygotujTeksty(D.W, T); D.T = T; return D; }).catch(() => { teksty = null; return null; }));

export function szukajWiki(root) {
  if (!root) return;
  const pole = root.querySelector('input'), pudlo = root.querySelector('.sz-pudlo'), lista = root.querySelector('ul'), nic = root.querySelector('.sz-nic'), stan = root.querySelector('[role="status"]');
  const gw = root.closest('.gw'), G = () => gw && gw.grafWiki;
  let D = null, widac = [], aktywny = -1, pewne = false, nr = 0, bezTekstow = false, zapas = [], klucz = '';   // zapas: pytania, które przyjdą przy przewijaniu
  const PORCJA = 12;

  const otwarta = () => !pudlo.hidden;
  const otworz = (tak) => {
    pole.setAttribute('aria-expanded', String(tak && widac.length > 0));
    if (tak === otwarta()) return;
    pudlo.hidden = !tak; root.classList.toggle('sz-otw', tak);
    if (!tak) { pole.removeAttribute('aria-activedescendant'); aktywny = -1; stan.textContent = ''; }
    const g = G(); if (g) { if (tak) g.miejsce(pudlo); else g.zgas(); }
  };
  const zapal = () => { const g = G(); if (g) g.swiec(widac.filter((x) => !x.pyt).map((x) => x.u), aktywny >= 0 ? widac[aktywny].u : ''); };
  const opcje = () => lista.querySelectorAll('[role="option"]');
  const zaznacz = (i) => {
    aktywny = i; klucz = i >= 0 ? widac[i].u + widac[i].n : '';
    opcje().forEach((o, j) => { const t = j === i; o.setAttribute('aria-selected', String(t)); if (t) { pole.setAttribute('aria-activedescendant', o.id); o.scrollIntoView({ block: 'nearest' }); } });
    if (i < 0) pole.removeAttribute('aria-activedescendant');
    zapal();
  };
  // słowo z pytania pogrubione w zdaniu, w którym stoi; długie zdanie przycięte do niego
  const zeSlowem = (z, q) => {
    let k = -1; const cz = z.split(/([\p{L}\p{N}]+)/u); let dl = 0;
    const html = cz.map((c, i) => { const t = i % 2 && trafia(q, c); if (t && k < 0) k = dl; dl += c.length; return t ? '<b>' + esc(c) + '</b>' : esc(c); });
    if (k <= 40) return html.join('');
    let od = 0, s = 0; while (s < k - 20 && od < cz.length) { s += cz[od].length; od++; }
    return '… ' + html.slice(od).join('').replace(/^[\s,;:.)–-]+/, '');
  };
  const opcja = (x, j) => '<li role="presentation"' + (x.pierwsze ? ' class="sz-dalej"' : '') + '><a role="option" id="' + lista.id + '-' + j + '" aria-selected="false" href="' + x.u + '" tabindex="-1"><span class="sz-n">' + esc(x.n) + '</span>' + (x.z ? '<span class="sz-z">' + x.z + '</span>' : '') + '</a></li>';
  // przewijanie listy dokłada następne pytania, aż do ostatniego
  const doloz = () => { if (!zapas.length) return false; const od = widac.length, nowe = zapas.splice(0, PORCJA); if (od && !widac[od - 1].pyt) nowe[0] = { ...nowe[0], pierwsze: 1 }; widac = widac.concat(nowe); lista.insertAdjacentHTML('beforeend', nowe.map((x, i) => opcja(x, od + i)).join('')); lista.hidden = false; return true; };
  const wypisz = (przed) => {
    pole.removeAttribute('aria-activedescendant');
    nic.innerHTML = przed; nic.hidden = !przed; lista.innerHTML = widac.map(opcja).join(''); lista.hidden = !widac.length; lista.scrollTop = 0;
    const byl = aktywny >= 0 ? klucz : ''; aktywny = -1; doloz();
    const i = byl ? widac.findIndex((x) => x.u + x.n === byl) : -1; if (i >= 0) zaznacz(i); else zapal();
  };
  // pod kartami stoją najpierw pytania, na które te karty odpowiadają, i te, w których stoi wpisane słowo, potem pozostałe
  const pytaniaDo = (q, adresy) => { const P = D.pytania.map(([p, h, u]) => ({ u, n: p, z: esc(h), pyt: 1 })); if (!q) return P; const w = new Map(P.map((x) => [x, (trafia(q, x.n) ? 0 : 2) + (adresy.includes(x.u) ? 0 : 1)])); return P.slice().sort((a, b) => w.get(a) - w.get(b)); };
  const pokaz = () => {
    zapas = [];
    if (!D) { if (!nazwy) { widac = []; pewne = false; wypisz('Nie udało się wczytać szukania. Wszystkie karty są w <a href="/wiki/#indeks">indeksie</a>.'); otworz(true); stan.textContent = nic.textContent; } return; }
    const q = pole.value.trim();
    if (!q) {
      widac = []; zapas = pytaniaDo('', []); pewne = false;
      wypisz(''); otworz(true); stan.textContent = ''; return;
    }
    const r = szukaj(D.W, q, 8), sila = r.length ? r[0].s * r[0].pokryte : 0;
    pewne = r.length > 0 && r[0].oTym && sila >= PEWNE;
    const wspominaja = !pewne && r.length > 0 && !r[0].oTym && r[0].pokryte > 0.99 && !!D.T;   // karty, które o tym tylko mówią
    const w = pewne ? r : sila >= BLISKIE ? r.slice(0, wspominaja ? 5 : 3) : [];
    widac = w.map((e) => {
      const x = e.x, zd = D.T && !x.a && !e.oTym ? zdanieZ(D.T[x.u], q) : '';   // karta znaleziona po treści pokazuje zdanie, w którym stoi słowo
      return { u: x.u, n: x.h, z: zd ? zeSlowem(zd, q) : esc(x.d) };
    });
    zapas = pytaniaDo(q, widac.map((x) => x.u));
    const czeka = !D.T && !pewne && !bezTekstow, brak = wspominaja ? 'Nie ma o tym osobnej karty. Te karty o tym wspominają.' : w.length ? 'Nie ma jeszcze takiej karty. Zobacz najbliższe.' : 'Nie ma jeszcze takiej karty.';
    const slowo = pewne ? '' : czeka ? 'Szukam w treści kart…' : bezTekstow ? 'Nie udało się przeszukać treści kart. Spróbuj jeszcze raz.' : brak;
    wypisz(slowo); otworz(true);
    if (!czeka) stan.textContent = pewne ? ileKart(w.length) : slowo;
  };
  // wstecz z karty wraca do wpisanego pytania
  const idz = (u) => { try { history.replaceState({ ...(history.state || {}), szukaj: pole.value }, ''); } catch (e) {} location.href = u; };

  const zacznij = () => { const t = ++nr; wezNazwy().then((d) => { D = d; if (t === nr && document.activeElement === pole) pokaz(); }); };
  pole.addEventListener('focus', () => { pole.select(); zacznij(); });
  // Esc zamyka listę, a fokus zostaje w polu, więc klik w pole otwiera ją jeszcze raz
  pole.addEventListener('click', () => { if (!otwarta()) zacznij(); });
  pole.addEventListener('input', () => { aktywny = -1; if (pole.value.trim() && !(D && D.T)) wezTeksty().then((d) => { bezTekstow = !d; if (d) D = d; if (otwarta() && document.activeElement === pole) pokaz(); }); if (D) pokaz(); else zacznij(); });
  pole.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!otwarta()) { pokaz(); if (!otwarta()) return; }
      if (!widac.length) return;
      const dol = e.key === 'ArrowDown'; if (dol && aktywny >= widac.length - 2) doloz();
      const n = widac.length; zaznacz(dol ? (aktywny + 1) % n : (aktywny <= 0 ? n : aktywny) - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault(); if (!otwarta()) { pokaz(); return; }
      if (aktywny >= 0) { idz(widac[aktywny].u); return; }
      if (!pole.value.trim()) return;
      if (pewne) { idz(widac[0].u); return; }
      const v = pole.value; if (D && !D.T) wezTeksty().then(() => { if (pole.value === v && otwarta()) { pokaz(); if (pewne) idz(widac[0].u); } });
    } else if (e.key === 'Escape') {
      if (otwarta()) { e.preventDefault(); e.stopPropagation(); otworz(false); } else if (pole.value) { e.stopPropagation(); pole.value = ''; }
    }
  });
  pudlo.addEventListener('mousedown', (e) => e.preventDefault());   // klik w wynik nie zabiera fokusu polu, więc lista nie znika przed wyborem
  lista.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); idz(a.getAttribute('href')); });
  lista.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const o = e.target.closest('[role="option"]'), i = o ? [...opcje()].indexOf(o) : -1; if (i >= 0 && i !== aktywny) zaznacz(i); });
  lista.addEventListener('scroll', () => { if (lista.scrollTop + lista.clientHeight > lista.scrollHeight - 160) doloz(); }, { passive: true });
  // lista zostaje, gdy ręka idzie do zapalonych kart w grafie, a znika, gdy idzie gdzie indziej
  document.addEventListener('pointerdown', (e) => { if (otwarta() && !root.contains(e.target) && !(gw && gw.contains(e.target))) otworz(false); });
  // na karcie lista znika razem z fokusem, także po „Gotowe” na klawiaturze telefonu
  // Safari oddaje fokus przodkowi pola, kiedy palec dotyka czegoś, co go nie bierze: to znaczy tyle, co fokus donikąd (2027-01-01)
  root.addEventListener('focusout', (e) => { const c = e.relatedTarget; if (c && !c.contains(root) ? !root.contains(c) : !gw) otworz(false); });
  if (gw) gw.addEventListener('graf-pusty', () => otworz(false));
  try { if (history.state && history.state.szukaj) pole.value = history.state.szukaj; } catch (e) {}
}
