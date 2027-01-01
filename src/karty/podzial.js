// Zakręt czołowy górny w dwóch częściach (jego słowa, 2027-01-01: *can we draw it? do it if yes*, o tym, że atlas Allena trzyma go w jednym kawałku, więc
// ruchowe jądra wzgórza łączyły się z całym). Część tylna to kora dodatkowa ruchowa i przedruchowa, część przednia należy do kory przedczołowej. Granica leży
// 15 mm przed spoidłem przednim i jest umowna: w dziesięciu barwionych mózgach przednia kora dodatkowa ruchowa zaczyna się przy spoidle (y = 0), a jej środek
// leży 6 mm przed nim [s:ruan2018-pre-sma-borders], ale jej przedniego końca w milimetrach ta praca nie podaje. W tym miejscu, przy 15 mm, zmieniają się wzdłuż
// zakrętu sieci w parcelacji Schaefera, po stronie przyśrodkowej i bocznej. Etykiety dzieli strona po wczytaniu, więc pliki zostają takie, jakie są.
const ZCG = 67, TYL = 149, PRZOD = 150, GRANICA = 15.1;
export const czesc = (a, y) => (a === ZCG ? (y <= GRANICA ? TYL : PRZOD) : a);
// objętość jest jedna dla całej strony, więc dzieli się raz
const podzielone = new WeakSet();
export function podzielObjetosc(vol, O) {
  if (podzielone.has(vol)) return vol; podzielone.add(vol);
  const [NX, NY, NZ] = O.wymiar, f = 2 * NX * NY * NZ;
  for (let yi = 0; yi < NY; yi++) { const w = czesc(ZCG, O.poczatek[1] + yi * O.krok), a = f + yi * NZ * NX; for (let i = a; i < a + NZ * NX; i++) if (vol[i] === ZCG) vol[i] = w; }
  return vol;
}
