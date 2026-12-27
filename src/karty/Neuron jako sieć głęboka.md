---
tytuł: Neuron jako sieć głęboka
dyscyplina: biologia
rodziny:
- '[[Budowa i elektryka neuronu]]'
sieci: []
bez_sieci: 'Zjawisko dotyczy pojedynczej komórki, a neurony piramidowe występują w wielu obszarach ośrodkowego układu nerwowego (Spruston 2008)<!--[s:spruston2008-pyramidal-shape-dendritic-trees]-->, także w korze wszystkich sieci.'
ryciny: []
materiały:
- tytuł: 'Artem Kirsanov, Dendrites: Why Biological Neurons Are Deep Neural Networks'
  url: https://youtu.be/hmtQPrH-gC4?t=571
  czas: 9:31–12:10 (2:39)
- tytuł: 'Artem Kirsanov, Dendrites: Why Biological Neurons Are Deep Neural Networks'
  url: https://youtu.be/hmtQPrH-gC4?t=1082
  czas: 18:02–22:14 (4:12)
- tytuł: 'Beniaguev, Segev i London 2021: pojedynczy neuron kory jako sieć głęboka'
  url: https://doi.org/10.1016/j.neuron.2021.07.002
- tytuł: 'Gidon i in. 2020: dendrytyczne potencjały wapniowe w ludzkiej korze'
  url: https://doi.org/10.1126/science.aax6239
- tytuł: 'Shapira i in. 2025: modele ludzkich neuronów piramidowych'
  url: https://doi.org/10.3389/fnins.2025.1579715
- tytuł: 'Spruston 2008: Pyramidal neurons: dendritic structure and synaptic integration'
  url: https://doi.org/10.1038/nrn2286
- tytuł: 'Polsky, Mel i Schiller 2004: Computational subunits in thin dendrites of pyramidal cells'
  url: https://doi.org/10.1038/nn1253
- tytuł: 'Nowak i in. 1984: Magnesium gates glutamate-activated channels in mouse central neurones'
  url: https://doi.org/10.1038/307462a0
- tytuł: 'Spieler i in. 2024: The Expressive Leaky Memory Neuron: an Efficient and Expressive Phenomenological Neuron Model Can Solve Long-Horizon Tasks'
  url: https://arxiv.org/abs/2306.16922
- tytuł: 'Betts i in. 2022: Anatomy and Physiology 2e (OpenStax), 12.4 The Action Potential'
  url: https://openstax.org/books/anatomy-and-physiology-2e/pages/12-4-the-action-potential
rekordy:
- artem-kirsanov_dendrites-deep-networks_hmtQPrH-gC4
stan: gotowa
---
Neuron jako sieć głęboka to wynik modelowania, w którym odpowiedzi szczegółowego modelu neuronu piramidowego z piątej warstwy kory szczura odtworzyła sztuczna sieć głęboka (Beniaguev, Segev i London 2021)<!--[s:beniaguev2021-five-to-eight-layers-nmda]--><!--[s:beniaguev2021-rat-l5pc-model]-->. Neuron piramidowy (ang. pyramidal neuron) to komórka nerwowa o ciele w kształcie piramidy, występująca w korze i w innych obszarach ośrodkowego układu nerwowego (Spruston 2008)<!--[s:spruston2008-pyramidal-shape-dendritic-trees]-->, a sieć głęboka (ang. deep neural network) to program złożony z wielu warstw sztucznych neuronów. Sztuczny neuron sumuje pobudzenia od neuronów poprzedniej warstwy, każde pomnożone przez własny współczynnik. Sumę przepuszcza przez funkcję nieliniową, na przykład krzywą w kształcie litery S. Warstwy między pierwszą a ostatnią to warstwy ukryte (ang. hidden layers). Według modeli biofizycznych cienkie gałęzie dendrytów działają jak niezależne podjednostki, które nieliniowo, po krzywej w kształcie litery S, przekształcają pobudzenia, zanim zsumuje je cała komórka (Polsky, Mel i Schiller 2004)<!--[s:polsky2004-subunits-before-global-summation]-->.

Dendryty (ang. dendrites) to rozgałęzione wypustki neuronu, na których [[Synapsa chemiczna i elektryczna|synapsy]] innych komórek wywołują [[Potencjał stopniowany|potencjały stopniowane]], zmiany napięcia błony o wielkości zależnej od bodźca. Neuron piramidowy ma dwa drzewa dendrytów, szczytowe i podstawne (Spruston 2008)<!--[s:spruston2008-pyramidal-shape-dendritic-trees]-->. Kora mózgu też ma warstwy, ale to warstwy komórek numerowane od jej powierzchni.

Receptor NMDA (od N-metylo-D-asparaginianu, cząsteczki, która go pobudza) to receptor błonowy przekaźnika glutaminianu, cząsteczki wydzielanej przez neuron. W neuronach myszy przepuszcza on pod wpływem tej samej dawki glutaminianu tym więcej jonów, im bardziej zdepolaryzowana jest błona, czyli im mniej ujemne jest wnętrze komórki względem otoczenia. Autorzy wiążą to z jonem magnezu, który przy napięciu spoczynkowym blokuje kanał tego receptora (Nowak i in. 1984)<!--[s:nowak1984-nmda-magnesium-voltage]-->. W neuronach piramidowych kory szczura Polsky, Mel i Schiller (2004)<!--[s:polsky2004-same-branch-sigmoidal]--><!--[s:polsky2004-subunits-before-global-summation]--> stwierdzili, że pobudzenia dwóch bliskich synaps na tej samej cienkiej gałęzi dendrytu sumowały się nieliniowo, według krzywej w kształcie litery S, ale pobudzenia odległe albo leżące na różnych gałęziach sumowały się liniowo. Autorzy uznali to za pierwsze doświadczalne poparcie modelu, w którym neuron piramidowy scala pobudzenia jak dwuwarstwowa sieć. Pierwszą warstwę tworzą w nim cienkie gałęzie dendrytów, a drugą sumowanie w całej komórce. W ludzkich neuronach piramidowych warstw 2 i 3 Shapira i współpracownicy (2025)<!--[s:shapira2025-nmda-voltage-nonlinearity]--> uznają w przeglądzie stromą zależność receptorów NMDA od napięcia za jedno ze źródeł nieliniowej aktywności dendrytów.

Beniaguev, Segev i London (2021)<!--[s:beniaguev2021-five-to-eight-layers-nmda]--> uczyli sztuczne sieci odtwarzać z dokładnością do milisekundy odpowiedzi szczegółowego modelu komputerowego neuronu piramidowego z piątej warstwy kory. Potrzebna była sieć głęboka o pięciu do ośmiu warstwach sztucznych neuronów. Ale po usunięciu z modelu receptorów NMDA wystarczała sieć z jedną warstwą ukrytą. Spieler i współpracownicy przekroczyli później próg trafności, który dla predykcji potencjałów czynnościowych przyjęli Beniaguev i współpracownicy, własnym modelem neuronu kory z około 50 tysiącami współczynników dopasowywanych w uczeniu. Jego wersja oparta na budowie dendrytów potrzebowała ich 8 tysięcy, a sieć Beniagueva około 10 milionów (Spieler i in. 2024)<!--[s:spieler2024-elm-crosses-threshold-fewer-parameters]-->.

Według przeglądu Shapiry i współpracowników w modelach ludzkich neuronów piramidowych warstw 2 i 3 dendryty tworzą wiele odrębnych odcinków. Każdy z nich przekształca pobudzenia nieliniowo, zanim akson (ang. axon), główna wypustka neuronu prowadząca do kolejnych komórek, scali wynik. Modele takich neuronów wymagają głębszych sieci niż modele szczurze, a liczba warstw mierzy moc obliczeniową neuronu pod warunkiem przyjęcia założeń tej metody (Shapira i in. 2025)<!--[s:shapira2025-compartmentalized-nonlinear]--><!--[s:shapira2025-depth-index]-->.

Klasyczny [[Potencjał czynnościowy|potencjał czynnościowy]] aksonu, fala przepływu jonów po błonie komórkowej, przebiega według zasady wszystko albo nic, czyli powstaje dopiero przy bodźcu progowym, najsłabszym, który go wywołuje, a przy silniejszym ma tę samą wielkość, jak podaje podręcznik anatomii i fizjologii OpenStax (Betts i in. 2022)<!--[s:betts2022-action-potential-all-or-none]-->. Gidon i współpracownicy (2020)<!--[s:gidon2020-graded-dcaap]--> znaleźli w żywej tkance ludzkiej kory, badanej poza organizmem, wapniowe potencjały czynnościowe w dendrytach neuronów piramidowych warstw 2 i 3. Nazywają je potencjałami czynnościowymi, ale ich wielkość zależy od bodźca jak w potencjale stopniowanym, tyle że odwrotnie. Największa jest przy bodźcu progowym, a przy silniejszym maleje. Autorzy pokazali na szczegółowym modelu takiego neuronu, że te potencjały wapniowe umożliwiają dendrytom pojedynczej komórki obliczenie przypisywane dotąd sieciom wielowarstwowym. Tym obliczeniem jest alternatywa wykluczająca (ang. exclusive or, XOR), do której sztuczna sieć potrzebuje co najmniej jednej warstwy ukrytej. Dendryt szczytowy odpowiada w tym modelu potencjałem wapniowym na pobudzenie jednej z dwóch grup synaps, a przy pobudzeniu obu naraz milknie (Gidon i in. 2020; Shapira i in. 2025)<!--[s:gidon2020-graded-dcaap]--><!--[s:shapira2025-xor-in-model]-->.

Porównując swój mózg ze sztuczną siecią, za jednostkę bliższą sztucznemu neuronowi możesz więc uznać gałąź dendrytu, a za małą sieć cały neuron piramidowy. Kiedy czytasz to zdanie, [[Bioinformacja|bioinformacja]] z Twoich oczu dociera w końcu do dendrytów neuronów piramidowych Twojej kory. Jeśli Twoje neurony piramidowe działają jak komórki i modele z tych badań, już pojedynczy dendryt odróżnia pobudzenie jednej grupy synaps od pobudzenia dwóch grup naraz. Z bioinformacji przekształcanej w takich dendrytach kształtują się Twoje [[Modele Mentalne|Modele Mentalne]] tego zdania, a polegasz na nich, kiedy rozumiesz je, zanim dojdziesz do kropki.
