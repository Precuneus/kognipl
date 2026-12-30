// The scene menu of Animacje: a button naming the scene playing opens the list of scenes under it; a choice, Escape or a press outside
// closes it, and the arrows walk the list. The main page's scenes are buttons in the list, the scenes on pages of their own links.
export function menuScen(root) {
  const btn = root.querySelector('.sceny-btn'), lista = root.querySelector('.sceny'), nazwa = root.querySelector('.sceny-nazwa');
  const pozycje = () => [...lista.querySelectorAll('button, a')];
  const otworz = (v, fokus) => {
    lista.hidden = !v; btn.setAttribute('aria-expanded', v);
    if (v && fokus) { const c = lista.querySelector('[aria-pressed=true], [aria-current=page]') || pozycje()[0]; if (c) c.focus(); }
  };
  btn.addEventListener('click', () => otworz(lista.hidden, true));
  lista.addEventListener('click', (e) => { if (e.target.closest('button, a')) { otworz(false); btn.focus({ preventScroll: true }); } });   // the focus returns to the button, never to a hidden item
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !lista.hidden) { e.preventDefault(); otworz(false); btn.focus(); return; }
    if (!lista.hidden && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); pozycje().at(e.key === 'Home' ? 0 : -1).focus(); return; }
    if (lista.hidden || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault(); const it = pozycje(), i = it.indexOf(document.activeElement), d = e.key === 'ArrowDown' ? 1 : -1;
    it[(i < 0 ? 0 : i + d + it.length) % it.length].focus();
  });
  document.addEventListener('pointerdown', (e) => { if (!lista.hidden && !root.contains(e.target)) otworz(false); });
  root.addEventListener('focusout', (e) => { if (!lista.hidden && e.relatedTarget && !root.contains(e.relatedTarget)) otworz(false); });
  return { nazwij: (t) => { nazwa.textContent = t; }, zamknij: () => otworz(false) };
}
