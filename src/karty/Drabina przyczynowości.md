---
tytuł: Drabina przyczynowości
dyscyplina: psychologia
rodziny:
- '[[Rozumowanie i wnioskowanie]]'
sieci:
- kod: DMN
  powód: 'Wyobrażasz sobie, jak wczorajsza kłótnia mogła skończyć się lepiej. To aktywność sieci domyślnej. Van Hoeck i współpracownicy stwierdzili, że wyobrażanie sobie lepszych zakończeń przykrych zdarzeń z własnej przeszłości opiera się na sieci wspólnej także dla przypominania przeszłości i wyobrażania przyszłości, obejmującej obszary hipokampa, płatów skroniowych, linii środkowej i bocznej kory ciemieniowej (Van Hoeck i in. 2013)<!--[s:vanhoeck2013-counterfactual-shares-episodic-network]-->.'
bez_sieci: ''
ryciny:
- zraszacz.svg
materiały:
- tytuł: 'Association for Computing Machinery, Judea Pearl, 2012 ACM A.M. Turing Award Lecture "The Mechanization of Causal Inference"'
  url: https://youtu.be/iNm4nFBFmvo?t=343
  czas: 5:43–15:28 (9:45)
- tytuł: 'Lex Fridman, Judea Pearl: Causal Reasoning, Counterfactuals, and the Path to AGI'
  url: https://youtu.be/pEBI0vF45ic?t=2217
  czas: 36:57–41:46 (4:49)
- tytuł: 'Pearl 2019: The Seven Tools of Causal Inference, with Reflections on Machine Learning'
  url: https://doi.org/10.1145/3241036
- tytuł: 'Bareinboim, Correa, Ibeling i Icard 2022: On Pearl''s Hierarchy and the Foundations of Causal Inference'
  url: https://doi.org/10.1145/3501714.3501743
- tytuł: 'Van Hoeck i in. 2013: Counterfactual thinking: an fMRI study on changing the past for a better future'
  url: https://doi.org/10.1093/scan/nss031
rekordy:
- association-for-computing-machinery-acm_pearl-causal-inference_iNm4nFBFmvo
- lex-fridman_pearl-causality-counterfactuals_pEBI0vF45ic
stan: gotowa
---
Drabina przyczynowości (ang. Ladder of Causation) to hierarchia pytań o przyczynę według Judei Pearla, od widzenia przez działanie po wyobrażanie (Pearl 2019; Bareinboim i in. 2022)<!--[s:pearl2019-three-level-hierarchy]--><!--[s:bareinboim2022-ladder-of-causation-term]-->. Pierwszy szczebel to skojarzenie (ang. association), czyli widzenie, z pytaniem, co objaw mówi o chorobie. Drugi to interwencja (ang. intervention), czyli działanie, z pytaniem, czy ból głowy minie, jeśli weźmiesz aspirynę. Trzeci to [[Przestrzeń możliwości|kontrfakty]] (ang. counterfactuals), czyli wyobrażanie i patrzenie wstecz, z pytaniem, czy ból głowy minął dzięki aspirynie. Według Pearla na pytanie z danego szczebla można odpowiedzieć tylko wtedy, gdy ma się informację z tego szczebla albo wyższego. Taką informacją bywa też model, w którym zapisano, co na co wpływa. W książce Pearla i Mackenziego z 2018 roku ta hierarchia nosi nazwę drabiny, a zespół Eliasa Bareinboima udowodnił twierdzenie o hierarchii przyczynowej (ang. Causal Hierarchy Theorem), według którego dane z jednego szczebla prawie zawsze zostawiają szczeble wyższe niedookreślone (Bareinboim i in. 2022)<!--[s:bareinboim2022-cht-lower-underdetermines]-->.

Pearl ilustruje szczeble zagadką ze zraszaczem, deszczem i chodnikiem.

![[zraszacz.svg]]

U Pearla na pierwszym szczeblu pora roku jest sucha, a chodnik śliski, więc pewnie działał zraszacz. Widzisz jednak, że jest wyłączony, i deszcz staje się bardziej prawdopodobny (Pearl 2012)<!--[s:pearl2012-dry-season-slippery-pavement]-->. Na drugim to Ty włączasz zraszacz, a deszcz pozostaje tak samo prawdopodobny jak przed włączeniem, choć chodnik na pewno zmoknie. Na trzecim widzisz działający zraszacz i mokry chodnik i wyobrażasz sobie, że zraszacz był wyłączony. Chodnik byłby wtedy suchy, bo skoro zraszacz działa, pora roku jest pewnie sucha (Pearl 2012)<!--[s:pearl2012-sprinkler-seeing-doing-imagining]-->.

Badanie obserwacyjne zbiera dane pierwszego szczebla, a eksperyment kontrolowany drugiego. Pytanie, czy Twój ból głowy minął dzięki aspirynie, należy do trzeciego, bo eksperymentu nie da się powtórzyć na tych samych osobach tak, jakby leku nie dostały (Pearl 2019)<!--[s:pearl2019-no-rerun-counterfactual]-->. Według Pearla do odpowiedzi potrzebny jest model przyczynowy, zapisany równaniami tego, co od czego zależy, a systemy uczące się wyłącznie skojarzeń zostają na pierwszym szczeblu, nazywanym też „bez modelu” (ang. model-free) albo „czarną skrzynką” (ang. black-box) (Pearl 2019)<!--[s:pearl2019-counterfactuals-need-structural-models]--><!--[s:pearl2019-association-model-free-terms]-->.

Kiedy wyobrażasz sobie lepszy koniec przykrego zdarzenia z własnej przeszłości, pracuje u Ciebie sieć wspólna także dla przypominania przeszłości i [[Wyobrażanie przyszłości|wyobrażania przyszłości]] (Van Hoeck i in. 2013)<!--[s:vanhoeck2013-counterfactual-shares-episodic-network]-->.
