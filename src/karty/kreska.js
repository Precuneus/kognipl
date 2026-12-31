import { glosno, cicho, gl, naRuch } from './rycina.js';
import { dymki } from './dymki.js';
// Rycina karty Kodowanie predykcyjne: kreskę wydłuża osoba, która czyta. Predykcja schodzi cały czas, przy krótkiej kresce słaba, a im
// więcej kreski jest w otoczeniu kółka, tym silniejsza, jak na Fig. 3c Rao i Ballarda (1999, s. 82), bo obszar dalszy od receptorów
// odbiera też otoczenie (przerywana ramka). Błąd predykcyjny i odpowiedź komórki słabną razem z tym. Niebieski pas w kółku to część kreski, którą predykcja obejmuje. Po odcięciu
// połączeń zwrotnych komórka odpowiada tak samo na krótką i na długą. Schemat modelu Rao i Ballarda (1999), bez skali. Niebieski to
// predykcje, czerwony to błąd predykcyjny i odpowiedź, która go przekazuje, jak w animacjach.
const POLE = 56, X0 = 96, KROTKA = 56, DLUGA = 128, PED = 150;
export function kreska(root) {
  if (!root || root.dataset.gra) return; root.dataset.gra = '1';
  const suw = root.querySelector('input'), b = root.querySelector('.ryc-czyn'), linia = root.querySelector('.kr-kr'), pred = root.querySelector('.kr-pred'), imp = root.querySelector('.kr-imp'), zdania = [...root.querySelectorAll('.ryc-zd')];
  let L = Number(suw.value), ciete = false, bylo = -1, widac = false, biegnie = false, ost = 0, dlug = 0, ruszane = false, kreski = [], r = 1;
  const los = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  const p = () => (ciete ? 0 : .985 * gl(POLE * 1.02, DLUGA + 6, L)), e = () => 1 - p();
  const zapis = () => imp.setAttribute('d', kreski.map((x) => `M${x.toFixed(1)} 214V236`).join(''));
  // zdania: 0 zaproszenie, 1 krótka, 2 pomiędzy, 3 długa, 4 odcięte i krótka, 5 odcięte i długa
  const cel = root.querySelector('[data-d=kreska]'), rys = root.querySelector('.kr-rys svg'), opis = rys.getAttribute('aria-label');
  const co = () => (ciete ? (L > KROTKA ? 5 : 4) : L >= DLUGA ? 3 : L > KROTKA ? 2 : ruszane ? 1 : 0);
  const stan = () => { linia.setAttribute('d', `M${X0 - L / 2} 104H${X0 + L / 2}`); cel.setAttribute('x', X0 - L / 2); cel.setAttribute('width', L); const w = Math.min(L, POLE - 2) / 2; pred.setAttribute('d', `M${X0 - w} 104H${X0 + w}`); root.style.setProperty('--p', p().toFixed(3)); root.style.setProperty('--e', e().toFixed(3)); if (ciete) root.dataset.ciete = '1'; else delete root.dataset.ciete;
    root.style.setProperty('--suw', ((L - Number(suw.min)) / (Number(suw.max) - Number(suw.min))).toFixed(3)); suw.setAttribute('aria-valuetext', L <= POLE ? 'krótka, w kółku' : L >= DLUGA ? 'długa, daleko poza kółko' : 'wychodzi poza kółko');
    rys.setAttribute('aria-label', ciete ? opis.replace('schodzi predykcja', 'predykcja już nie schodzi, bo połączenia są odcięte') : opis);
    const i = co(); if (i !== bylo) { bylo = i; zdania.forEach((z, j) => z.classList.toggle('on', i === j)); if (ruszane) glosno(root); }
    if (cicho()) { kreski = []; for (let x = 8, q = 0; x < 394; x += 2) { q += .002 + e() * .3; if (q >= 1) { kreski.push(x); q -= 1; } } zapis(); } };
  // zapis płynie w lewo, a nowe kreski dochodzą po prawej z częstością, która odpowiada błędowi predykcyjnemu; pas opróżnia się w 2,6 s
  const krok = (dt) => { kreski = kreski.map((x) => x - PED * dt).filter((x) => x > 4); dlug += dt * (.1 + e() * 21) * (.75 + los() * .5); while (dlug >= 1) { dlug -= 1; kreski.push(396); } };
  const klatka = (now) => { if (!widac || cicho()) { ost = 0; biegnie = false; if (cicho()) stan(); return; } krok(Math.min(.1, (now - (ost || now)) / 1000)); ost = now; zapis(); requestAnimationFrame(klatka); };
  suw.addEventListener('input', () => { L = Number(suw.value); ruszane = true; stan(); });
  b.addEventListener('click', () => { ciete = !ciete; ruszane = true; stan(); });
  // po odcięciu dymki obszaru i predykcji mówią, że połączenia są odcięte
  const T = JSON.parse(root.dataset.dymki); dymki(root, { klucze: ['kreska', 'pole', 'szer'], teksty: (k) => T[k] && (ciete && (k === 'dalszy' || k === 'pred') ? [T[k][0], (k === 'pred' ? 'Predykcja aktywności bliżej receptorów.' : 'Obszar kory, który odbiera też bioinformację z otoczenia kółka.') + ' Teraz połączenia zwrotne są odcięte, więc predykcja nie dociera do komórki.', T[k][2]] : T[k]) });
  for (let i = 0; i < 80; i++) krok(.06); zapis(); stan();
  const rusz = () => { if (widac && !biegnie && !cicho()) { biegnie = true; requestAnimationFrame(klatka); } };
  naRuch((c) => { if (c) stan(); else rusz(); });
  new IntersectionObserver((es) => { widac = es[0].isIntersecting; rusz(); }, { threshold: .3 }).observe(root);
}
