---
tytuł: EEG
dyscyplina: fizyka
rodziny:
- '[[Sygnał elektryczny]]'
- '[[Rozdzielczość pomiaru]]'
sieci: []
bez_sieci: 'Elektrody EEG na skórze głowy odbierają zmiany potencjału kory, więc pomiar obejmuje wszystkie sieci, obszary głębokie słabiej.'
ryciny:
- eeg.svg
materiały:
- tytuł: 'Freethink, How one streamer learned to play video games with only her mind: Perrikaryal, Emotiv EPOC X'
  url: https://www.freethink.com/consumer-tech/how-one-streamer-plays-video-games-using-only-her-mind
- tytuł: 'WirtualTV, I Played Trackmania with Mind Control: Trackmania z Perrikaryal'
  url: https://www.youtube.com/watch?v=NFABWmvkUzY
- tytuł: 'Buzsáki, Anastassiou i Koch 2012: The origin of extracellular fields and currents: EEG, ECoG, LFP and spikes'
  url: https://doi.org/10.1038/nrn3241
- tytuł: 'Shibasaki i Hallett 2006: What is the Bereitschaftspotential?'
  url: https://doi.org/10.1016/j.clinph.2006.04.025
- tytuł: 'Goncharova i in. 2003: EMG contamination of EEG: spectral and topographical characteristics'
  url: https://doi.org/10.1016/S1388-2457(03)00093-2
- tytuł: 'Glover 2011: Overview of functional magnetic resonance imaging'
  url: https://doi.org/10.1016/j.nec.2010.11.001
- tytuł: 'Kalmijn 1971: The electric sense of sharks and rays'
  url: https://doi.org/10.1242/jeb.55.2.371
- tytuł: 'Buzsáki i Draguhn 2004: Neuronal oscillations in cortical networks'
  url: https://doi.org/10.1126/science.1099745
- tytuł: 'Libet i in. 1983: Time of conscious intention to act in relation to onset of cerebral activity (readiness-potential)'
  url: https://doi.org/10.1093/brain/106.3.623
- tytuł: 'Schurger, Sitt i Dehaene 2012: An accumulator model for spontaneous neural activity prior to self-initiated movement'
  url: https://doi.org/10.1073/pnas.1210467109
- tytuł: 'Adams, Shipp i Friston 2013: Predictions not commands: active inference in the motor system'
  url: https://doi.org/10.1007/s00429-012-0475-5
rekordy:
- 2026-10-13_pomiar-sport-inni
- 2026-10-13_zajecia-gry-sprawczosc
stan: gotowa
---
Elektroencefalografia (ang. electroencephalography, EEG) to zapis aktywności mózgu jako zmian napięcia, mierzonych elektrodami położonymi na skórze głowy. Zapis z jednej elektrody to wygładzony w czasie i przestrzeni potencjał pola elektrycznego (ang. local field potential) zebrany z obszaru kory o powierzchni 10 centymetrów kwadratowych (cm²) albo większej (Buzsáki, Anastassiou i Koch 2012)<!--[s:buzsaki2012-eeg-smoothed-10cm2]-->. To rzut aktywności sieci na jedną wielkość fizyczną, napięcie, a [[Skaner MRI|skaner rezonansu magnetycznego]] (ang. magnetic resonance imaging, MRI) rzutuje tę samą aktywność na inną. Tę samą wielkość fizyczną, napięcie wytwarzane przez pole elektryczne, odbierają elektroreceptory rekinka psiego, a pole bioelektryczne ofiary należy do jego [[Umwelt]] (Kalmijn 1971)<!--[s:kalmijn1971-flatfish-bioelectric-field]-->.

Najwięcej do tego zapisu wnoszą przepływy jonów przez błonę w synapsach, przede wszystkim te, z których powstają pobudzające i hamujące potencjały postsynaptyczne (ang. postsynaptic potentials) (Buzsáki, Anastassiou i Koch 2012)<!--[s:buzsaki2012-synaptic-currents-main-source]--><!--[s:buzsaki2012-pyramidal-parallel-dipoles]-->. To [[Potencjał stopniowany|potencjały stopniowane]] w dendrytach neuronu, do którego na [[Synapsa chemiczna i elektryczna|synapsie chemicznej]] dociera przekaźnik, cząsteczka wydzielana przez poprzednią komórkę. Jak piszą Buzsáki, Anastassiou i Koch, komórki piramidowe (ang. pyramidal cells), główne neurony kory, wnoszą do pola elektrycznego dużo, a ich dendryty szczytowe (ang. apical dendrites) leżą w korze równolegle do siebie. Taki układ sprzyja sumowaniu się zsynchronizowanej aktywności ogromnej liczby komórek, dlatego potencjał pola jest największy właśnie w korze.

![[eeg.svg]]

Tkanki między korą a elektrodą zniekształcają i osłabiają zapis, więc w większości warunków mówi on niewiele o [[Potencjał czynnościowy|potencjałach czynnościowych]], falach przepływu jonów po błonie komórkowej pojedynczych neuronów (Buzsáki, Anastassiou i Koch 2012)<!--[s:buzsaki2012-eeg-smoothed-10cm2]-->. EEG śledzi za to przebieg napięcia z dokładnością do milisekund (Glover 2011)<!--[s:glover2011-bold-temporal-resolution]-->. Pierwszym wzorcem opisanym w ludzkim EEG był rytm od 8 do 12 herców, fale alfa (ang. alpha waves) opisane przez Hansa Bergera (Buzsáki i Draguhn 2004)<!--[s:buzsaki2004-berger-alpha-8-12]-->. To jeden z [[Rytmy alfa i gamma|rytmów]] (ang. rhythms), regularnych wahań aktywności wielu neuronów naraz.

Potencjał gotowości (ang. readiness potential), powolne ujemne narastanie napięcia przed ruchem wykonanym z własnej woli, zaczyna się około 2 sekund przed ruchem, a około 400 milisekund (ms) przed nim stromieje (Shibasaki i Hallett 2006)<!--[s:shibasaki2006-early-late-bp-sources]-->. W [[Eksperyment Libeta|eksperymencie Libeta]] pięć osób badanych po każdym ruchu wskazywało na tarczy przypominającej zegar moment, w którym poczuły chęć ruchu. W seriach bez planowania zawczasu początek narastania wyprzedzał ten moment średnio o około 350 ms (Libet i in. 1983)<!--[s:libet1983-rp-precedes-w]-->. Schurger, Sitt i Dehaene wyjaśniają to narastanie inaczej, jako uśrednione samorzutne wahania aktywności neuronów, które, gdy nic nie ponagla do ruchu, wyznaczają chwilę przekroczenia progu decyzji (Schurger, Sitt i Dehaene 2012)<!--[s:schurger2012-fluctuations-average-buildup]-->. Olgierd Borowiecki proponuje odczytywać to narastanie jako [[Propriocepcja|predykcje proprioceptywne]], które w ujęciu Adamsa, Shippa i Fristona schodzą z kory do rdzenia kręgowego, gdzie spełnia je łuk odruchowy (Adams, Shipp i Friston 2013)<!--[s:adams2013-proprioceptive-predictions-reflex-arc]-->.

Perrikaryal, streamerka z magisterium z psychologii, gra przez opaskę EEG firmy Emotiv. Każde polecenie ćwiczy w kilku ośmiosekundowych nagraniach jednego wyobrażenia, na przykład talerza wirującego na kiju, aż program nauczy się rozpoznawać jego wzorzec, a potem przypisuje ten wzorzec przyciskowi wirtualnego pada. W jednej grze wirujący talerz to unik jej postaci, a widokiem Perrikaryal kieruje oczami, które śledzi czujnik. W innej steruje krzyżakiem pada, wyobrażając sobie pchanie głazu, wirujący talerz, skaczącego konika polnego i złość. Pierwszą grą, w którą grała poleceniami wyobraźni, był Minecraft, a później ścigała się nimi w Trackmanii (Dickinson 2024)<!--[s:freethink2024-perrikaryal-emotiv-training]-->. Różne wyobrażenia to różne aktywności sieci, a program rozróżnia ich rzuty w EEG. Ale przy złości zapis może obejmować także aktywność elektryczną mięśni twarzy. Nawet słaby skurcz mięśnia czołowego albo skroniowego może dać na całej skórze głowy zapis, który zasłania albo naśladuje rytmy alfa i beta (Goncharova i in. 2003)<!--[s:goncharova2003-facial-emg-mimics-eeg]-->. Zwykły pad odczytuje ruch palca, a kontroler EEG rzut aktywności sieci na skórę głowy.

Kiedy wyobrażasz sobie wirujący talerz, to wyobrażenie to aktywność Twoich sieci, a elektroda na skórze głowy zapisuje z niej sumę zsynchronizowanych potencjałów postsynaptycznych z co najmniej 10 cm² kory. Gdy ćwiczysz to samo wyobrażenie wiele razy, kształtują się Twoje [[Modele Mentalne|Modele Mentalne]] talerza i polegasz na nich za każdym razem, więc wyobrażenie staje się prawdopodobnie na tyle powtarzalne, że program rozpoznaje jego rzut w EEG.
