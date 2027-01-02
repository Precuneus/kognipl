// Całość pod korą, która ma części (wzgórze, jądra podstawy, ciało migdałowate), pokazuje je osobno: każda część ma swoją barwę, a sąsiednie nigdy tej samej (jego słowa,
// 2027-01-02: *the nuclei should be marked better on the atlas, for example thalamic nuclei*; wcześniej całe wzgórze było jedną złotą bryłą). Te same barwy biorą mózg w 3D,
// ściany cięć i przekroje.
const BARWY = ['#9fd0e0', '#e6a58c', '#b9d48c', '#c9a8e0', '#e8d8b0', '#8fd6b8', '#e8b8d0', '#d8b878'];
// obok innych miejsc całość ma jedną barwę, a jej części różnią się jasnością
const JASNOSC = [1, 0.66, 0.84, 1.16, 0.56, 0.92, 1.08, 0.75];
const OGON = / (wzgórza|podwzgórza|ciała migdałowatego|jądra ogoniastego|śródmózgowia|móżdżku)$/;
const SKROTY = { 'ciało kolankowate boczne': 'LGN', 'ciało kolankowate przyśrodkowe': 'MGN', 'jądro przyśrodkowo-grzbietowe wzgórza': 'MD', 'jądro środkowo-pośrodkowe wzgórza': 'CM', 'jądro niskowzgórzowe': 'STN',
  // Allen kładzie je we wzgórzu, ale w osobnych gałęziach: epithalamus i ventral thalamus; po polsku warstwa niepewna leży w niskowzgórzu
  'jądra uzdeczki': 'nadwzgórze', 'szyszynka': 'nadwzgórze', 'warstwa niepewna': 'niskowzgórze' };

export function czesci(O, REG, vol) {
  const { JAK, A2R, RODZAJ } = O, ZBIORY = O.ZBIORY || {}, [NX, NY, NZ] = O.wymiar, k = O.krok, pamiec = new Map();
  const wLancuchu = (a, g) => { for (let x = JAK[a], i = 0; x && i < 8; x = JAK[x], i++) if (x === g) return true; return false; };
  const wyzej = (a, g) => wLancuchu(a, g) || !!(ZBIORY[g] && ZBIORY[g].some((x) => x === a || wLancuchu(a, x)));
  const dzieci = (n) => (ZBIORY[n] ? ZBIORY[n].slice() : REG.map((_, i) => i + 1).filter((i) => JAK[i] === n)).filter((i) => !['kora', 'biala', 'komora'].includes(RODZAJ[i] || ''));
  const gleboka = (n) => RODZAJ[REG.findIndex((_, i) => (i + 1 === n || wyzej(i + 1, n)) && RODZAJ[i + 1]) + 1] === 'gleb';
  const licz = (calosc, xs) => {
    const ktora = new Int16Array(256).fill(-1); for (let a = 1; a < 256; a++) { const r = A2R[a]; if (r) ktora[a] = xs.findIndex((x) => x === r || wyzej(r, x)); }
    const f = 2 * NX * NY * NZ, ile = xs.map(() => 0), obok = xs.map(() => new Set());
    for (let y = 0; y < NY - 1; y++) for (let z = 0; z < NZ - 2; z++) for (let x = 0; x < NX - 2; x++) {
      const i = f + (y * NZ + z) * NX + x, q = ktora[vol[i]]; if (q < 0) continue; ile[q]++;
      for (const o of [1, 2, NX, 2 * NX, NX * NZ]) { const r = ktora[vol[i + o]]; if (r >= 0 && r !== q) { obok[q].add(r); obok[r].add(q); } }
    }
    const nr = new Array(xs.length).fill(-1); [...xs.keys()].sort((a, b) => ile[b] - ile[a]).forEach((q) => { const zajete = new Set([...obok[q]].map((r) => nr[r])), uzyte = BARWY.map((_, c) => nr.filter((x) => x === c).length + (zajete.has(c) ? 100 : 0)); nr[q] = uzyte.indexOf(Math.min(...uzyte)); });
    const naj = [...xs.keys()].sort((a, b) => ile[b] - ile[a]).slice(0, 6), lista = xs.map((n, q) => ({ n, nazwa: REG[n - 1][0].replace(OGON, ''), skrot: SKROTY[REG[n - 1][0]] || '', kolor: BARWY[nr[q]], jasnosc: JASNOSC[nr[q]], wazny: naj.includes(q), ile: ile[q] })).filter((x) => x.ile);
    // resztka całości, której Allen nie daje żadnej części, jest jasnoszara
    const barwy = new Map(); return { calosc, lista, barwa: (r) => { if (!barwy.has(r)) { const x = lista.find((y) => y.n === r || wyzej(r, y.n)); barwy.set(r, x ? x.kolor : '#cfc4ae'); } return barwy.get(r); } };
  };
  // dla całości jej części, dla części jej całość, a null, kiedy miejsce nie ma jednego ani drugiego
  const znane = new Map();   // pyta o nie każda klatka obrotu
  const znajdz = (n) => {
    let calosc = n, xs = gleboka(n) ? dzieci(n) : [];
    if (xs.length < 2) { calosc = JAK[n] || 0; xs = calosc && gleboka(calosc) ? dzieci(calosc) : []; }
    if (xs.length < 2) return null;
    if (!pamiec.has(calosc)) pamiec.set(calosc, licz(calosc, xs));
    return pamiec.get(calosc);
  };
  return (n) => { if (!n || !vol) return null; if (!znane.has(n)) znane.set(n, znajdz(n)); return znane.get(n); };
}
