---
tytuł: Reguła Hebba
dyscyplina: biologia
rodziny:
- '[[Plastyczność i połączenia]]'
sieci: []
bez_sieci: 'Reguła Hebba opisuje parę neuronów, poniżej skali sieci mózgu, a przykłady plastyczności zależnej od kolejności pobudzeń pochodzą tu z synaps hipokampa szczura i myszy.'
ryciny: []
materiały:
- tytuł: 'Artem Kirsanov, Dendrites: Why Biological Neurons Are Deep Neural Networks'
  url: https://youtu.be/hmtQPrH-gC4?t=571
  czas: 9:31–10:46 (1:15)
- tytuł: 'Artem Kirsanov, A Brain-Inspired Algorithm For Memory'
  url: https://youtu.be/1WPJdAW-sFo?t=1261
  czas: 21:01–22:22 (1:21)
- tytuł: 'Bliss i Lømo 1973: Long-lasting potentiation of synaptic transmission in the dentate area of the anaesthetized rabbit following stimulation of the perforant path'
  url: https://doi.org/10.1113/jphysiol.1973.sp010273
- tytuł: 'Bi i Poo 1998: Synaptic modifications in cultured hippocampal neurons: dependence on spike timing, synaptic strength, and postsynaptic cell type'
  url: https://doi.org/10.1523/JNEUROSCI.18-24-10464.1998
- tytuł: 'Martínez-Gallego, Coatl-Cuaya i Rodriguez-Moreno 2024: Astrocytes mediate two forms of spike timing-dependent depression at entorhinal cortex-hippocampal synapses'
  url: https://doi.org/10.7554/eLife.98031
- tytuł: 'Inglebert, Aljadeff, Brunel i Debanne 2020: Synaptic plasticity rules with physiological calcium levels'
  url: https://doi.org/10.1073/pnas.2013663117
- tytuł: 'Brown, Bligh i Garden 2021: The Hebb Synapse Before Hebb: Theories of Synaptic Function in Learning and Memory Before Hebb (1949), With a Discussion of the Long-Lost Synaptic Theory of William McDougall'
  url: https://doi.org/10.3389/fnbeh.2021.732195
- tytuł: 'Nowak i in. 1984: Magnesium gates glutamate-activated channels in mouse central neurones'
  url: https://doi.org/10.1038/307462a0
rekordy:
- artem-kirsanov_dendrites-deep-networks_hmtQPrH-gC4
- artem-kirsanov_hopfield-networks_1WPJdAW-sFo
- martinez-gallego_et_al_2024
stan: gotowa
---
Reguła Hebba (ang. Hebbian rule) to postulat, według którego połączenie komórki A z komórką B wzmacnia się, gdy A wielokrotnie albo trwale bierze udział w pobudzaniu B (Hebb 1949, za: Brown, Bligh i Garden 2021)<!--[s:brown2021-hebb-postulate-1949]-->. Donald Hebb zaproponował w 1949 roku, że gdy akson komórki A leży dość blisko komórki B, by ją pobudzać, a A wielokrotnie albo trwale bierze udział w jej pobudzaniu, w jednej z nich lub w obu zachodzi wzrost albo zmiana metaboliczna, która zwiększa skuteczność A. Reguła ma więc kierunek od A do B.

W artykule z 1973 roku Timothy Bliss i Terje Lømo opisali, jak drażnili u królików w znieczuleniu uretanem włókna drogi przeszywającej (ang. perforant path), biegnące do zakrętu zębatego [[Hipokamp|hipokampa]]. Po jednej lub kilku seriach szybkich bodźców odpowiedź komórek ziarnistych na pojedynczy bodziec pozostawała wzmocniona, czyli większa albo szybsza, przez 30 minut do 10 godzin, u 15 z 18 królików (Bliss i Lømo 1973)<!--[s:bliss1973-ltp-perforant-path-rabbit]-->. Zjawisko nosi dziś nazwę długotrwałego wzmocnienia synaptycznego (ang. long-term potentiation, LTP).

Guo-qiang Bi i Mu-ming Poo zmierzyli w hodowli neuronów hipokampa szczura okno czasowe, w którym zmiana siły synapsy zależy od kolejności pobudzeń. Samą zależność pokazali wcześniej w skrawkach mózgu między innymi Markram i współpracownicy. Gdy neuron postsynaptyczny (B, odbierający przekaźnik) odpowiadał [[Potencjał czynnościowy|potencjałem czynnościowym]] w ciągu 20 milisekund po pobudzeniu presynaptycznego (A, wydzielającego przekaźnik), synapsa trwale się wzmacniała, a gdy potencjał czynnościowy B wyprzedzał pobudzenie A o mniej niż 20 milisekund, słabła (Bi i Poo 1998)<!--[s:bi1998-spike-timing-window]--><!--[s:bi1998-window-after-slice-studies]-->. Obie zmiany wymagały receptorów N-metylo-D-asparaginianu (NMDA), a wzmocnienie pojawiało się tylko w synapsach o stosunkowo małej sile początkowej.

Przy potencjale spoczynkowym jon magnezu blokuje kanał receptora NMDA, a blokada słabnie stromo, gdy komórka się depolaryzuje (Nowak i in. 1984)<!--[s:nowak1984-nmda-magnesium-voltage]-->. Kanał przepuszcza więc jony, gdy w tej samej chwili receptor wiąże glutaminian z neuronu presynaptycznego, a błona neuronu postsynaptycznego jest zdepolaryzowana, choćby przez jego własny potencjał czynnościowy, który cofa się z aksonu w [[Neuron jako sieć głęboka|dendryty]]. Tylko przy takiej zbieżności, której wymaga też reguła Hebba, otwiera się kanał receptora NMDA.

Reguła Hebba mówi o parze neuronów, a w skrawkach hipokampa młodych myszy osłabienie synapsy przy odwrotnej kolejności pobudzeń wymagało trzeciej komórki, astrocytu, czyli komórki [[Neuron i glej|glejowej]]. Po stu parach pobudzeń, w których neuron postsynaptyczny wyprzedzał presynaptyczny o 18 milisekund, synapsy drogi przeszywającej słabły do 59–63% siły wyjściowej, a spadek wymagał aktywności astrocytów i uwalnianego przez nie glutaminianu (Martínez-Gallego, Coatl-Cuaya i Rodriguez-Moreno 2024)<!--[s:martinezgallego2024-astrocyte-tltd]-->.

Yanis Inglebert, Johnatan Aljadeff, Nicolas Brunel i Dominique Debanne powtórzyli łączenie pobudzeń w pary w skrawkach hipokampa młodych szczurów przy stężeniach wapnia bliskich tym w żywym mózgu (Inglebert i in. 2020)<!--[s:inglebert2020-single-pairs-no-stdp-physiological-calcium]-->. Według nich większość badań zależności od kolejności pobudzeń w skrawkach i hodowlach, jeśli nie wszystkie, prowadzono przy stężeniu wapnia poza komórkami od 2 do 3 milimoli na litr (mM). W hipokampie gryzoni wynosi ono zwykle około 1,3 mM i pozostaje poniżej 1,8 mM. Przy 3 mM pary pojedynczych pobudzeń neuronu presynaptycznego i postsynaptycznego w synapsach między polami CA3 i CA1 rogu Amona (łac. cornu Ammonis) wzmacniały je albo osłabiały zależnie od kolejności. Przy 1,3 i 1,5 mM nie zmieniały ich siły, a przy 1,8 mM osłabiały je przy każdej kolejności. Według autorów plastyczność wraca przy stężeniach takich jak w żywym mózgu dopiero wtedy, gdy neuron postsynaptyczny odpowiada seriami potencjałów czynnościowych albo gdy neurony pobudzają się dostatecznie często, a wtedy może wrócić też klasyczny profil reguły. Jeśli Twoje synapsy hipokampa działają jak szczurze, połączenia od komórek pobudzających się wcześniej mogą się w nich wzmacniać, a od komórek spóźnionych słabnąć tylko przy takiej aktywności.
