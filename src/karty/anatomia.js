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

// miejsca, do których traktogram nie ma ani jednego włókna, za którym stoi anatomia
export const TYLKO_DROGI = ['jądro półleżące', 'gałka blada', 'gałka blada, część zewnętrzna', 'gałka blada, część wewnętrzna'];

// jedno zdanie o miejscu, z którego Atlas nie ma czego narysować
export const SLOWA = {
  'przedmurze': 'U makaka niemal cała kora wysyła włókna do przedmurza.',   // [s:hou2026-claustrum-nearly-all-cortex]
  'ciało kolankowate boczne': 'Włókna z siatkówki oka dochodzą tu pasmem wzrokowym.',   // [s:dragoi2026-retina-optic-nerve-lgn]
  'ciało suteczkowate': 'Sklepienie biegnie do tego ciała, ale na skanie jego włókna urywają się kilka milimetrów wcześniej.',   // [s:wright2026-postcommissural-fornix-mammillary]
  'okolica suteczkowata podwzgórza': 'Sklepienie biegnie do tej okolicy, ale na skanie jego włókna urywają się kilka milimetrów wcześniej.',   // [s:wright2026-postcommissural-fornix-mammillary]
  'ciało kolankowate przyśrodkowe': 'To stacja drogi słuchowej. Jej włókna biegną do kory słuchowej w zakręcie Heschla, ale skan ich nie pokazał.',   // [s:betts2022-auditory-pathway-relays]
  'jądro przyśrodkowo-grzbietowe wzgórza': 'Włókna między tym jądrem a korą przedczołową biegną w obie strony, ale na skanie prawie żadne się w nim nie kończy.',   // [s:metzger2013-md-prefrontal-anterior-cingulate]
  'jądra przednie wzgórza': 'Przez te jądra ciała suteczkowate łączą się z zakrętem obręczy, ale skan nie pokazał tych włókien.',   // [s:metzger2013-md-prefrontal-anterior-cingulate]
  'jądro środkowo-pośrodkowe wzgórza': 'Włókna tego jądra biegną do prążkowia, a Atlas rysuje tylko włókna do kory.',   // [s:knierim2026-striatum-afferents]
  'jądro przypęczkowe wzgórza': 'Włókna tego jądra biegną do prążkowia, a Atlas rysuje tylko włókna do kory.',   // [s:knierim2026-striatum-afferents]
  'jądro półleżące': 'To część prążkowia brzusznego, do którego biegną włókna z kory okołooczodołowej i z przedniej części zakrętu obręczy. Współczesne atlasy włókien nie są jeszcze w stanie wiarygodnie ich pokazać.',   // [s:haber2010-circuit-stations] [s:knutson2001-nacc-of-ventral-striatum]
  'skorupa, część brzuszno-tylna': 'Ta część skorupy jest mała i w Atlasie nie kończy się w niej żadne włókno.',
  'ogon jądra ogoniastego': 'Do ogona jądra ogoniastego biegną włókna z płata skroniowego, ale skan ich nie pokazał.',   // [s:knierim2026-striatum-afferents]
};
// małe jądra, w których po obu stronach mózgu nie kończy się żadne włókno; wiersz obiecywał przy nich włókna do kory
export const PUSTE = ['jądra linii pośrodkowej wzgórza', 'jądro łączące wzgórza', 'jądro grzbietowo-boczne wzgórza', 'pole przednie ciała migdałowatego', 'jądra środkowe ciała migdałowatego', 'jądro podstawno-przyśrodkowe ciała migdałowatego', 'jądro korowe przednie ciała migdałowatego', 'jądro korowe tylne ciała migdałowatego', 'jądro przyśrodkowe ciała migdałowatego', 'pole migdałowato-hipokampowe'];
for (const n of PUSTE) SLOWA[n] = 'W połączeniach Atlasu nie ma włókna, które się tu kończy.';

// Nazwane drogi, które biegną przez miejsce albo się w nim kończą (jego słowa, 2027-01-02: *why the pien doesnt just show the pathways?*). Miejsce na liście Obszarów pokazuje
// ich włókna u siebie; wcześniej liczyły się tylko włókna, które się w nim kończą, więc pień był pusty, a Atlas odsyłał do Dróg. Źródła jak w `drogi.py`
// [s:betts2022-corticospinal-corticobulbar-origin-target] [s:knierim2026-corticostriate-corticopontine] [s:dougherty2026-lemniscus-vpl-postcentral]
// [s:knierim2026-peduncles-in-and-out] [s:knierim2026-superior-peduncle-output] [s:dragoi2026-retina-optic-nerve-lgn] [s:dragoi2026-optic-radiations-v1]
const ZSTEPUJACE = ['cst', 'cbt', 'cptf'];
export const PRZEBIEG = {
  'pień mózgu': [...ZSTEPUJACE, 'ml', 'drtt', 'scp', 'mcp', 'icp'],
  'śródmózgowie': [...ZSTEPUJACE, 'ml', 'drtt', 'scp'], 'nakrywka śródmózgowia': ['ml', 'drtt', 'scp'], 'jądro czerwienne': ['drtt', 'scp'],
  'część podstawna mostu': [...ZSTEPUJACE, 'mcp'], 'nakrywka mostu': ['ml', 'drtt', 'scp'],
  'piramida rdzenia przedłużonego': ['cst'], 'nakrywka rdzenia przedłużonego': ['ml', 'cbt', 'icp'],
  'móżdżek': ['mcp', 'icp', 'scp', 'drtt'], 'jądra głębokie móżdżku': ['scp', 'drtt'], 'robak móżdżku': ['icp'], 'część przyrobakowa móżdżku': ['icp', 'mcp'], 'część boczna półkuli móżdżku': ['mcp'],
  'hipokamp': ['fx'], 'podwzgórze': ['fx'], 'okolica guzowa podwzgórza': ['fx'], 'okolica suteczkowata podwzgórza': ['fx'], 'ciało suteczkowate': ['fx'],
  'wzgórze': ['ml', 'drtt', 'scp'], 'jądro brzuszne tylno-boczne wzgórza': ['ml'], 'ciało kolankowate boczne': ['pw', 'or'],
};
// Drogi, które schodzą z kory do pnia: zakręt, w którym się zaczynają, pokazuje je u siebie. Traktogram łączy korę tylko z korą, wzgórzem i prążkowiem, więc kora ruchowa
// nie miała drogi do rdzenia, a spis wymieniał ją samą nazwą (anatom, 2027-01-02)
export const Z_KORY = ZSTEPUJACE;
// miejsca, z których Atlas nie ma włókien, policzone na gotowej stronie: przycisk szarzał dopiero po naciśnięciu, bo wcześniej strona nie ma jeszcze danych (student, 2027-01-02)
export const BEZ_WLOKIEN = ['podstawa przodomózgowia', 'jądra przegrody', 'jądro łożyskowe prążka krańcowego', 'rozszerzone ciało migdałowate', 'gałka blada', 'gałka blada, część zewnętrzna', 'gałka blada, część wewnętrzna', 'jądro półleżące', 'jądro niskowzgórzowe', 'gałka blada brzuszna', 'jądra uzdeczki', 'szyszynka', 'warstwa niepewna', 'okolica przedwzrokowa podwzgórza', 'okolica nadwzrokowa podwzgórza', 'istota czarna', 'istota czarna, część zbita', 'istota czarna, część siatkowata', 'wzgórek górny', 'pole brzuszne nakrywki', 'okolica przedpokrywowa', 'wzgórek dolny', 'jądro przyramienne barwnikowe', 'jądro dolne oliwki', 'opuszka węchowa', 'kora wyspowa bezziarnista czołowa'];
// Droga, która zaczyna się w miejscu, a jej włókna ze skanu urywają się obok: promienistość wzrokowa wychodzi z ciała kolankowatego bocznego, a jej początki leżą w poduszce
// wzgórza, kilka milimetrów dalej. Liczy się cała, po swojej stronie mózgu [s:dragoi2026-optic-radiations-v1]
// Tak samo sklepienie: jego włókna urywają się 7 mm przed ciałem suteczkowatym, do którego biegną [s:wright2026-postcommissural-fornix-mammillary]
export const CALA = { 'ciało kolankowate boczne': ['or'], 'ciało suteczkowate': ['fx'], 'okolica suteczkowata podwzgórza': ['fx'] };
// miejsca w linii środkowej: otwierają się z obiema połowami
export const OBIE_POLOWY = ['pień mózgu', 'śródmózgowie', 'nakrywka śródmózgowia', 'część podstawna mostu', 'nakrywka mostu', 'piramida rdzenia przedłużonego', 'nakrywka rdzenia przedłużonego', 'móżdżek', 'robak móżdżku', 'część przyrobakowa móżdżku', 'część boczna półkuli móżdżku', 'jądra głębokie móżdżku', 'podwzgórze'];
// barwa drogi w miejscu, przez które biegnie ich kilka; ta sama kropka stoi przy jej nazwie pod mózgiem
// włókno z kory, którego drugi koniec leży pod korą; do 2027-01-02 miało tę samą kremową biel, co sieć skroniowo-ciemieniowa
export const BARWA_POD_KORA = '#a5dcea';
// drogi, które schodzą z zakrętu do pnia: ich złoto i pomarańcz zlewały się tam z wybranym miejscem i z siecią kontroli (2027-01-02)
export const BARWA_Z_KORY = '#86d96b';
export const BARWA_DROGI = { cst: '#f2c14e', cbt: '#f08a4b', cptf: '#d95d6a', ml: '#5fa8e6', drtt: '#7bc86c', scp: '#3fb6a8', mcp: '#b58be0', icp: '#e58fc0', fx: '#e8d6ae', or: '#e0736e', pw: '#8fd0e8' };
