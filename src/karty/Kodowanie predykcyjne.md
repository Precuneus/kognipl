---
tytuł: Kodowanie predykcyjne
dyscyplina: biologia
rodziny:
- '[[Predykcja i aktualizacja]]'
sieci: []
bez_sieci: 'Predykcja, czyli gotowość na to, co nadejdzie, zachodzi w każdej żywej komórce, więc dotyczy wszystkich sieci naraz. Rao i Ballard opisali swój model dla kory wzrokowej (Rao i Ballard 1999)<!--[s:rao1999-feedback-predictions-feedforward-errors]-->.'
ryciny:
- kreska.svg
materiały:
- tytuł: 'Rao i Ballard 1999: model kodowania predykcyjnego kory wzrokowej'
  url: https://doi.org/10.1038/4580
- tytuł: 'Bastos i in. 2012: warstwy kory w kodowaniu predykcyjnym'
  url: https://doi.org/10.1016/j.neuron.2012.10.038
- tytuł: 'Friston 2010: zasada swobodnej energii'
  url: https://doi.org/10.1038/nrn2787
- tytuł: 'Srinivasan, Laughlin i Dubs 1982: Predictive coding: a fresh view of inhibition in the retina'
  url: https://doi.org/10.1098/rspb.1982.0085
- tytuł: 'van Kerkoerle i in. 2014: Alpha and gamma oscillations characterize feedback and feedforward processing in monkey visual cortex'
  url: https://doi.org/10.1073/pnas.1402773111
- tytuł: 'Kanai i in. 2015: Cerebral hierarchies: predictive processing, precision and the pulvinar'
  url: https://doi.org/10.1098/rstb.2014.0169
- tytuł: 'Hewitt i in. 2025: Stroboscopically induced visual hallucinations: historical, phenomenological, and neurobiological perspectives'
  url: https://doi.org/10.1093/nc/niaf020
- tytuł: 'Walsh i in. 2020: Evaluating the neurophysiological evidence for predictive processing as a model of perception'
  url: https://doi.org/10.1111/nyas.14321
rekordy:
- rao_1999
- bastos_2012
- kanai_2015
stan: gotowa
---
Kodowanie predykcyjne (ang. predictive coding) to ujęcie, w którym układ nerwowy porównuje predykcję z tym, co dociera, a różnica, czyli błąd predykcyjny, aktualizuje predykcję. W tym ujęciu jedne obszary kory wysyłają predykcje, a drugie odsyłają różnicę między predykcją a własną aktywnością. Kodowanie predykcyjne w siatkówce zaproponowali już Srinivasan, Laughlin i Dubs, według których otoczenie pola recepcyjnego daje predykcję sygnału w jego środku, a predykcja jest odejmowana od rzeczywistego sygnału (Srinivasan, Laughlin i Dubs 1982)<!--[s:srinivasan1982-surround-predicts-centre]-->. Rao i Ballard opisali je jako model kory wzrokowej i sprawdzili w symulacji (Rao i Ballard 1999)<!--[s:rao1999-feedback-predictions-feedforward-errors]-->. W ich modelu obszar dalszy od [[Odległość od receptorów|receptorów]] wysyła [[Połączenia wstępujące i zwrotne|połączeniami zwrotnymi]] (ang. feedback) [[Predykcja|predykcję]] (ang. prediction) aktywności obszaru bliższego receptorom, a połączenia wstępujące (ang. feedforward) odsyłają [[Zaskoczenie|błąd predykcyjny]] (ang. prediction error), czyli różnicę między predykcją a rzeczywistą aktywnością.

Rao i Ballard proponują swoim modelem wyjaśnienie paradoksu kory wzrokowej. Część jej komórek u kota i małpy, odpowiadających najsilniej na odcinki linii o określonej długości i szczególnie licznych w warstwach 2 i 3, ma własność nazwaną hamowaniem na końcach (ang. endstopping). Komórki te odpowiadają silnie na krótki odcinek o właściwym nachyleniu i słabną albo milkną, kiedy ta sama linia wydłuża się poza ich pole recepcyjne (ang. receptive field), czyli fragment pola widzenia, na który komórka odpowiada (Rao i Ballard 1999)<!--[s:rao1999-endstopping-defined]--><!--[s:rao1999-long-bar-predicted-from-context]-->. Więcej bodźca daje tu mniej aktywności.

![[kreska.svg]]

Według Rao i Ballarda na zdjęciach przyrody, na których uczył się model, krótka kreska zwykle należy do dłuższej, więc predykcja obejmuje dzięki otoczeniu także kreskę, która ciągnie się poza pole recepcyjne, a błąd predykcyjny jest bliski zera. Po odcięciu połączeń zwrotnych hamowanie na końcach zostało w 5 z 28 modelowych komórek, które je wcześniej miały, więc w modelu słabnięcie komórki wynika z predykcji wysyłanych połączeniami zwrotnymi.

Według Olgierda Borowieckiego predykcja, czyli gotowość na to, co nadejdzie, zachodzi w każdej żywej komórce, a błąd predykcyjny powstaje wszędzie tam, gdzie docierająca [[Bioinformacja|bioinformacja]] różni się od predykcji. W modelu Rao i Ballarda do obszarów dalszych od receptorów wysyłany jest sam błąd. Według Borowieckiego błąd zostaje tam, gdzie powstał, a dalej dociera bioinformacja. Predykcje i błędy predykcyjne, które opisuje model Rao i Ballarda, to aktywność Twoich komórek, jeśli Twoja kora działa tak jak ten model. Od środka ta sama aktywność to Twoje doświadczanie.

Z równań kodowania predykcyjnego Bastos i współpracownicy wyprowadzają, że błędy predykcyjne powinny mieć wyższe częstotliwości niż predykcje (Bastos i in. 2012)<!--[s:bastos2012-errors-higher-frequencies]-->. W korze wzrokowej makaka szybki [[Rytmy alfa i gamma|rytm gamma]] (ang. gamma rhythm) rozchodzi się wzdłuż połączeń wstępujących, a wolny rytm alfa (ang. alpha rhythm) wzdłuż zwrotnych (van Kerkoerle i in. 2014)<!--[s:vankerkoerle2014-gamma-ff-alpha-fb]-->, ale związek tych rytmów z błędami predykcyjnymi i predykcjami pozostaje hipotezą.

Karl Friston rozszerza to ujęcie na cały mózg w zasadzie swobodnej energii (ang. free-energy principle). Swobodna energia to w niej wielkość zawsze co najmniej tak duża jak niespodziewaność wrażeń (ang. surprise), czyli miara tego, jak mało prawdopodobne są one według modelu, więc organizm, który zmniejsza swobodną energię, zmniejsza pośrednio niespodziewaność (Friston 2010)<!--[s:friston2010-free-energy-bounds-surprise]--><!--[s:friston2010-surprise-improbability]--><!--[s:friston2010-laplace-free-energy-prediction-error]-->. Według Fristona przy założeniu Laplace'a (ang. Laplace assumption) swobodna energia to różnica między predykcjami modelu a wrażeniami, których te predykcje dotyczą, a jej zmniejszanie to zmniejszanie błędu predykcyjnego, czyli kodowanie predykcyjne. Niespodziewaność u Fristona to co innego niż [[Zaskoczenie|zaskoczenie]] rozumiane jako wielkość błędu predykcyjnego. Tak szeroko rozumianemu kodowaniu predykcyjnemu krytycy zarzucają brak podstaw w danych (Walsh i in. 2020)<!--[s:walsh2020-lacks-empirical-foundation]-->.

Według Kanaia i współpracowników siła, z jaką błąd predykcyjny aktualizuje predykcję, zależy od [[Wzmocnienie błędu predykcyjnego|wzmocnienia]] (ang. gain), czyli czułości komórek, które przekazują go obszarom dalszym od receptorów (Kanai i in. 2015)<!--[s:kanai2015-gain-of-prediction-errors]-->.

Kiedy patrzysz na stół, krawędź ciągnąca się przez całe pole widzenia wywołuje w pierwszorzędowej korze wzrokowej (ang. primary visual cortex, V1) mniejszy błąd predykcyjny niż jej urwany kawałek, jeśli Twoja kora działa tak jak model Rao i Ballarda. Ciągłą krawędź obejmuje wtedy predykcja z Twoich [[Modele Mentalne|Modeli Mentalnych]] stołu, a urwany kawałek je aktualizuje. Twoje widzenie stołu to wtedy [[Kontrolowane halucynacje|kontrolowana halucynacja]] w ujęciu Anila Setha i współpracowników, czyli najlepsze przypuszczenie z połączenia predykcji z docierającą [[Bioinformacja|bioinformacją]] (Hewitt i in. 2025)<!--[s:hewitt2025-controlled-hallucination]-->.
