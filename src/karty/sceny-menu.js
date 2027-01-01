// The scene menu of Animacje: a button naming the scene playing opens the list of scenes under it; a choice, Escape or a press outside
// closes it, and the arrows walk the list. The main page's scenes are buttons in the list, the scenes on pages of their own links.
// On the Atlas's phone layout the list is a sheet under the brain: a × in its head closes it, and a finger on the brain leaves it open.
export function menuScen(root) {
  const btn = root.querySelector('.sceny-btn'), lista = root.querySelector('.sceny'), nazwa = root.querySelector('.sceny-nazwa');
  const pozycje = () => [...lista.querySelectorAll('button:not(.at-ark-x), a')];
  const otworz = (v, fokus) => {
    lista.hidden = !v; btn.setAttribute('aria-expanded', v); root.dispatchEvent(new CustomEvent('lista-otwarta', { bubbles: true, detail: v }));
    if (v && fokus) { const c = lista.querySelector('[aria-pressed=true], [aria-current=page]') || pozycje()[0]; if (c) { const a = c.getBoundingClientRect(), b = lista.getBoundingClientRect(); c.focus({ preventScroll: true }); if (a.top < b.top || a.bottom > b.bottom) lista.scrollTop += a.top - b.top - (b.height - a.height) / 2; } }   // the list scrolls to its item, never the page
  };
  btn.addEventListener('click', () => otworz(lista.hidden, true));
  lista.addEventListener('click', (e) => { if (e.target.closest('button, a')) { otworz(false); btn.focus({ preventScroll: true }); } });   // the focus returns to the button, never to a hidden item
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !lista.hidden) { e.preventDefault(); otworz(false); btn.focus({ preventScroll: true }); return; }
    if (!lista.hidden && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); pozycje().at(e.key === 'Home' ? 0 : -1).focus(); return; }
    if (lista.hidden || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault(); const it = pozycje(), i = it.indexOf(document.activeElement), d = e.key === 'ArrowDown' ? 1 : -1;
    it[(i < 0 ? 0 : i + d + it.length) % it.length].focus();
  });
  document.addEventListener('pointerdown', (e) => { if (!lista.hidden && !root.contains(e.target) && !(root.closest('.at-tel') && e.target.closest('.at-3d'))) otworz(false); });
  // Safari gives no focus to a pressed button: it goes to the nearest ancestor that takes one, here <main>, and a list that read this as leaving
  // closed before the press counted, so no item could be chosen on an iPhone (his recording, 2027-01-01)
  root.addEventListener('focusout', (e) => { if (!lista.hidden && e.relatedTarget && !root.contains(e.relatedTarget) && !e.relatedTarget.contains(root)) otworz(false); });
  const atlas = root.closest('.at-widoki'); if (atlas) for (const z of ['at-zamknij', 'at-uklad']) atlas.addEventListener(z, () => { if (!lista.hidden && (z === 'at-uklad' || root.closest('.at-tel'))) otworz(false); });
  return { nazwij: (t) => { nazwa.textContent = t; }, zamknij: () => otworz(false) };
}
