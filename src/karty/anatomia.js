// Połączenia w Atlasie łączą trzy źródła (jego słowa, 2027-01-01: *if we switched to the new modelling of the connections and it doesnt work well.. maybe some
// hybrid approach is needed?*; wcześniej każde miejsce miało tylko włókna, których koniec w nim leży):
//   1. w korze rozstrzygają włókna odtworzone ze skanu, bo tam obie ich końcówki widać,
//   2. pod korą rozstrzyga anatomia. Włókna ze skanu urywają się na bocznym brzegu wzgórza, więc jądro, w którym leży koniec, bywa przypadkowe: ze 135 tysięcy
//      włókien między wzgórzem a korą jądro przyśrodkowo-grzbietowe miało 25, a ciało kolankowate przyśrodkowe, przystanek słuchu, prowadziło do kory wzrokowej.
//      Włókno liczy się w jądrze tylko wtedy, kiedy drugi koniec leży w korze, z którą to jądro łączą badania anatomiczne (KORA),
//   3. miejsce bez takich włókien dostaje nazwaną drogę, która się w nim kończy, a kiedy i jej nie ma, jedno zdanie z podręcznika (SLOWA).
// Nazwy jak w `objetosc.json`.

// kora, z którą anatomia łączy jądro wzgórza; jądro spoza spisu, czyli poduszka, zostaje przy włóknach ze skanu
const CZUCIOWA = ['zakręt zaśrodkowy', 'płacik okołośrodkowy, część tylna'];
export const KORA = {
  'ciało kolankowate boczne': ['klinek', 'zakręt językowaty', 'biegun potyliczny'],   // [s:betts2022-optic-tract-lgn-occipital] [s:dragoi2026-optic-radiations-v1]
  'ciało kolankowate przyśrodkowe': ['zakręt skroniowy poprzeczny (Heschla)', 'zakręt skroniowy górny'],   // [s:betts2022-auditory-pathway-relays] [s:gray2026-ascending-auditory-pathway]
  'jądro brzuszne tylno-boczne wzgórza': CZUCIOWA, 'jądro brzuszne tylno-przyśrodkowe wzgórza': ['zakręt zaśrodkowy'],   // [s:dougherty2026-lemniscus-vpl-postcentral]
  'jądro brzuszne boczne wzgórza': ['zakręt przedśrodkowy', 'zakręt czołowy górny, część tylna', 'płacik okołośrodkowy, część przednia'],   // [s:alexander1986-motor-loop-through-vlo]
  'jądro brzuszne przednie wzgórza': ['zakręt czołowy górny, część tylna', 'zakręt czołowy środkowy'],   // [s:alexander1986-prefrontal-loop-through-va-md]
  'jądro boczne tylne wzgórza': ['płacik ciemieniowy górny', 'przedklinek', 'zakręt kątowy', 'zakręt nadbrzeżny'],   // [s:weber1984-area7-pulvinar-lp]
  'jądro środkowo-pośrodkowe wzgórza': [], 'jądro przypęczkowe wzgórza': [], 'jądra linii pośrodkowej wzgórza': [], 'jądro łączące wzgórza': [], 'jądro grzbietowo-boczne wzgórza': [],
  'jądra przednie wzgórza': ['zakręt obręczy, część przednia', 'zakręt obręczy, część tylna', 'cieśń zakrętu obręczy'],   // [s:metzger2013-md-prefrontal-anterior-cingulate]
  'jądro przyśrodkowo-grzbietowe wzgórza': ['zakręt czołowy górny, część przednia', 'zakręt czołowy środkowy', 'zakręt czołowy dolny, część trójkątna', 'biegun czołowy', 'zakręt czołowo-brzeżny', 'zakręt prosty', 'zakręt oczodołowy przyśrodkowy', 'zakręt oczodołowy przedni', 'zakręt oczodołowy tylny', 'zakręt oczodołowy boczny'],   // [s:metzger2013-md-prefrontal-anterior-cingulate]
  // bez zakrętu przyhipokampowego: 50 włókien pęczka obręczy, które mijają ciało migdałowate, kończyło się w nim po drodze
  'ciało migdałowate': ['zakręt okołowęchowy', 'biegun skroniowy', 'zakręt skroniowy górny', 'zakręt skroniowy środkowy', 'zakręt skroniowy dolny', 'zakręt wrzecionowaty, część skroniowa', 'płaszczyzna biegunowa', 'zakręt otaczający', 'kora gruszkowata', 'kora wyspowa bezziarnista skroniowa'],   // [s:wright2026-amygdala-pathways]
  'jądra środkowe ciała migdałowatego': [],   // ich aksony biegną pod korę, a dwa włókna do zakrętu skroniowego środkowego były przypadkowe
  'skorupa, część brzuszno-tylna': [],   // dwa włókna po prawej prowadziły do klinka i przedklinka
  // włókna, które mijają ogon hipokampa w pęczku obręczy, kończyły się w nim w drodze do płata ciemieniowego
  'hipokamp': ['zakręt przyhipokampowy, część przednia', 'zakręt przyhipokampowy, część tylna', 'zakręt okołowęchowy', 'zakręt otaczający', 'cieśń zakrętu obręczy', 'zakręt obręczy, część tylna'],   // [s:bubb2018-parahippocampal-cingulum-retrosplenial-temporal]
};

// kora, której włókna skończyły się w strukturze po drodze: płat potyliczny wysyła aksony do trzonu jądra ogoniastego [s:knierim2026-striatum-afferents]
export const NIE_STAD = { 'skorupa': 'płat potyliczny' };
// Granica z przodu, w milimetrach MNI: jądro brzuszne przednie prowadzi do tylnych okolic przedczołowych [s:alexander1986-prefrontal-loop-through-va-md], a zakręt
// czołowy środkowy sięga bieguna, więc jego przednia połowa odpada (anatom, 2027-01-01)
export const DO_PRZODU = { 'jądro brzuszne przednie wzgórza': 30 };
// drogi całego wzgórza, które dotyczą jądra; jądro spoza spisu nie wymienia żadnej. Przy stacji drogi słuchowej stała promienistość wzrokowa
export const DROGI_JADRA = {
  'ciało kolankowate boczne': ['or'], 'ciało kolankowate przyśrodkowe': [], 'jądro brzuszne tylno-boczne wzgórza': ['ml', 'trs'], 'jądro brzuszne tylno-przyśrodkowe wzgórza': ['trs'],
  'jądro brzuszne boczne wzgórza': ['drtt', 'trs'], 'jądro brzuszne przednie wzgórza': ['tra'], 'jądro przyśrodkowo-grzbietowe wzgórza': ['tra'], 'jądra przednie wzgórza': ['tra'],
};

// co z czym łączy droga, której choć jeden koniec leży poza Połączeniami: struktury na jednym i na drugim końcu. Sama lista końców nie wystarcza, bo dwa miejsca
// na tym samym końcu, piramida i nakrywka rdzenia przedłużonego, miałyby łączyć się ze sobą
const MOZDZEK_BOK = ['część boczna półkuli móżdżku', 'część przyrobakowa móżdżku'], RDZEN = ['piramida rdzenia przedłużonego', 'nakrywka rdzenia przedłużonego'];
export const LACZY = {
  fx: [['hipokamp'], ['podwzgórze']], cst: [['zakręt przedśrodkowy', 'zakręt czołowy górny, część tylna'], RDZEN], cbt: [['zakręt przedśrodkowy', 'zakręt czołowy dolny, część wieczkowa'], RDZEN],
  cptf: [['zakręt czołowy górny', 'zakręt czołowy środkowy'], ['część podstawna mostu', 'nakrywka mostu']], ml: [['nakrywka rdzenia przedłużonego'], ['wzgórze']], drtt: [['jądra głębokie móżdżku'], ['wzgórze']],
  scp: [['jądra głębokie móżdżku'], ['jądro czerwienne', 'wzgórze']], psw: [['ciało suteczkowate'], ['jądra przednie wzgórza']],
  nac: [['jądro półleżące'], ['gałka blada brzuszna', 'pole brzuszne nakrywki', 'zakręt obręczy, część przednia', 'zakręt oczodołowy przyśrodkowy', 'hipokamp', 'ciało migdałowate']],
  mcp: [['część podstawna mostu'], MOZDZEK_BOK], icp: [['nakrywka rdzenia przedłużonego'], ['robak móżdżku', 'część przyrobakowa móżdżku']],
  migd: [['ciało migdałowate'], ['podwzgórze', 'jądro łożyskowe prążka krańcowego', 'zakręt obręczy, część przednia', 'zakręt oczodołowy tylny', 'zakręt oczodołowy przyśrodkowy']],
};

// miejsca, do których traktogram nie ma ani jednego włókna, za którym stoi anatomia, a ich drogi są narysowane
export const TYLKO_DROGI = ['jądro półleżące', 'gałka blada', 'gałka blada, część zewnętrzna', 'gałka blada, część wewnętrzna'];

// jedno zdanie o miejscu, z którego Atlas nie ma czego narysować
export const SLOWA = {
  'przedmurze': 'U makaka niemal cała kora, poza pierwszorzędową korą wzrokową i polem 1 kory czuciowej, wysyła włókna do przedmurza.',   // [s:hou2026-claustrum-nearly-all-cortex]
  'ciało kolankowate przyśrodkowe': 'To stacja drogi słuchowej. Jej włókna biegną do kory słuchowej w zakręcie Heschla, ale skan ich nie pokazał.',   // [s:betts2022-auditory-pathway-relays]
  'jądro przyśrodkowo-grzbietowe wzgórza': 'Włókna między tym jądrem a korą przedczołową biegną w obie strony, ale na skanie prawie żadne się w nim nie kończy.',   // [s:metzger2013-md-prefrontal-anterior-cingulate]
  'jądra przednie wzgórza': 'Przez te jądra ciała suteczkowate łączą się z zakrętem obręczy, ale skan nie pokazał tych włókien.',   // [s:metzger2013-md-prefrontal-anterior-cingulate]
  'jądro środkowo-pośrodkowe wzgórza': 'Włókna tego jądra biegną do prążkowia, a Atlas rysuje tylko włókna do kory.',   // [s:knierim2026-striatum-afferents]
  'jądro przypęczkowe wzgórza': 'Włókna tego jądra biegną do prążkowia, a Atlas rysuje tylko włókna do kory.',   // [s:knierim2026-striatum-afferents]
  'jądro półleżące': 'To część prążkowia brzusznego, do którego biegną włókna z kory okołooczodołowej i z przedniej części zakrętu obręczy. Ze skanu Atlas nie ma tu żadnego włókna.',   // [s:haber2010-circuit-stations] [s:knutson2001-nacc-of-ventral-striatum]
  'skorupa, część brzuszno-tylna': 'Ta część skorupy jest mała i w Atlasie nie kończy się w niej żadne włókno.',
  'ogon jądra ogoniastego': 'Do ogona jądra ogoniastego biegną włókna z płata skroniowego, ale skan ich nie pokazał.',   // [s:knierim2026-striatum-afferents]
};
// małe jądra, w których po obu stronach mózgu nie kończy się żadne włókno; wiersz obiecywał przy nich włókna do kory
export const PUSTE = ['jądra linii pośrodkowej wzgórza', 'jądro łączące wzgórza', 'jądro grzbietowo-boczne wzgórza', 'pole przednie ciała migdałowatego', 'jądra środkowe ciała migdałowatego', 'jądro podstawno-przyśrodkowe ciała migdałowatego', 'jądro korowe przednie ciała migdałowatego', 'jądro korowe tylne ciała migdałowatego', 'jądro przyśrodkowe ciała migdałowatego', 'pole migdałowato-hipokampowe'];
for (const n of PUSTE) SLOWA[n] = 'W połączeniach Atlasu nie ma włókna, które się tu kończy.';
