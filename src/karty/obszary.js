// Obszary Atlasu: atlas Allena przyjęty w całości (jego słowa, 2026-11-11: *We adopt allen atlas fully*). Lista to 141 struktur Allen
// Human Reference Atlas 3D 2020 w kolejności objętości, siedem jąder pod korą z CIT168 (2026-11-15, `podkorowe.py`), a za nimi grupy, które Allen nazywa w swojej ontologii (formacja hipokampa,
// zakręt obręczy, wyspa i inne), oraz kora okołooczodołowa, czyli cztery zakręty oczodołowe Allena razem, bo tak ją nazywa jej karta.
// Grupa, która sama jest strukturą (wzgórze, podwzgórze, ciało migdałowate), nie dostaje drugiego wpisu. JAK wskazuje grupę struktury,
// więc zaznaczenie grupy zapala jej części, a zaznaczenie części jej grupę na rysunkach, w przekrojach i w mózgu w 3D.
import O from './objetosc.json';

const NAZWY = O.obszary.map((r) => r[1]);
// [nazwa, płat, rodzaj] każdego wpisu, numer wpisu = pozycja + 1; struktura Allena ma numer swojej wartości w objętości
export const OBSZARY = O.obszary.map(([, pl, rodzaj, , plat]) => ({ nazwa: pl, plat, rodzaj }));
const grupy = [];
for (const [, , , g, plat] of O.obszary) if (g && !NAZWY.includes(g) && !grupy.some((x) => x.nazwa === g)) grupy.push({ nazwa: g, plat, rodzaj: 'grupa' });
OBSZARY.push(...grupy);
// Zbiór: całość, którą nazywa karta, złożona ze struktur różnych grup Allena, więc jej części zostają też w swoich grupach (istota czarna
// w śródmózgowiu). Jądra podstawy (audyt 2026-12-26: student nie mógł zaznaczyć ich razem): prążkowie z jądrem półleżącym, gałka blada,
// jądro niskowzgórzowe i istota czarna, jak na karcie Drogi jąder podstawy; przedmurze nie należy do żadnej z tych dróg
const ZBIORY_ = { 'jądra podstawy': ['jądro ogoniaste', 'skorupa', 'skorupa, część brzuszno-tylna', 'jądro półleżące', 'gałka blada', 'gałka blada brzuszna', 'jądro niskowzgórzowe', 'istota czarna'],
  // pień jako całość (jego słowa, 2027-01-02: *why the pien doesnt just show the pathways?*): do tej pory był tylko nagłówkiem listy
  'pień mózgu': ['śródmózgowie', 'część podstawna mostu', 'nakrywka mostu', 'piramida rdzenia przedłużonego', 'nakrywka rdzenia przedłużonego', 'jądro dolne oliwki'],
  // komory jako jedna przestrzeń, całość działu Komory (jego słowa, 2027-01-02: *make komory a separate section, not in obszary*)
  'układ komorowy': ['komora boczna', 'komora trzecia', 'wodociąg mózgu', 'komora czwarta', 'kanał środkowy rdzenia przedłużonego'] };
Object.keys(ZBIORY_).forEach((n) => OBSZARY.push({ nazwa: n, plat: '', rodzaj: 'grupa' }));
const numer = (n) => OBSZARY.findIndex((o) => o.nazwa === n) + 1;
export const JAK = [0].concat(OBSZARY.map((o, i) => (i < O.obszary.length && O.obszary[i][3] ? numer(O.obszary[i][3]) : 0)));
// część leży w grupie, kiedy grupa stoi gdziekolwiek wyżej w łańcuchu JAK: części istoty czarnej z CIT168 leżą w istocie czarnej, a ta
// w śródmózgowiu, ciało suteczkowate w okolicy suteczkowatej, a ta w podwzgórzu (2026-11-15)
const wLancuchu = (J, a, g) => { for (let x = J[a], i = 0; x && i < 8; x = J[x], i++) if (x === g) return true; return false; };
// numer zbioru → numery jego części, także dla skryptów Atlasu
export const ZBIORY = Object.fromEntries(Object.entries(ZBIORY_).map(([n, xs]) => [numer(n), xs.map((x) => { if (!numer(x)) throw new Error('Zbiór ' + n + ': nieznany obszar ' + x); return numer(x); })]));
export const wGrupie = (J, a, g) => wLancuchu(J, a, g) || !!(ZBIORY[g] && ZBIORY[g].some((x) => x === a || wLancuchu(J, a, x)));
export const NAZWA_BIALEJ = 'istota biała przodomózgowia';
export { numer as numerObszaru };
