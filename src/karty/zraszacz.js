import { glosno } from './rycina.js';
import { dymki, zamknij } from './dymki.js';
// Rycina karty Drabina przyczynowości: ten sam rysunek stu dni w trzech stanach. Deszcz nie zmienia się nigdy, bo włączenie zraszacza
// nie wpływa na pogodę. Drugie naciśnięcie tego samego przycisku przywraca wszystkie dni.
const ILE = [['40', 'ze 100', '40%'], ['11', 'z 50', '22%'], ['40', 'ze 100', '40%']];
export function zraszacz(root) {
  const zdania = [...root.querySelectorAll('.ryc-zd')], guziki = [...root.querySelectorAll('.ryc-czyn')], ile = root.querySelector('.zr-ile');
  const pory = root.querySelector('.zr-opis'), opis = pory.getAttribute('aria-label');
  const OPIS = [opis, 'Z całej setki zostają dni, w których zraszacz działa, 40 w porze suchej i 10 w deszczowej. Pozostałe są przygaszone.', 'Zraszacz działa we wszystkich stu dniach, a deszcz pada w tych samych co przedtem, w 5 dniach pory suchej i w 35 dniach deszczowej.'];
  const na = (r) => { zamknij(); root.dataset.r = r; pory.setAttribute('aria-label', OPIS[r]); zdania.forEach((e, i) => e.classList.toggle('on', i === r)); guziki.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.r) === r))); ile.innerHTML = `deszcz w <b>${ILE[r][0]}</b> ${ILE[r][1]} dni (${ILE[r][2]})`; };
  guziki.forEach((b) => b.addEventListener('click', () => { glosno(root); const r = Number(b.dataset.r); na(Number(root.dataset.r) === r ? 0 : r); })); na(0);
  // dymek mówi o tym jednym dniu albo o całej porze i zna stan ryciny
  const DNI = { 'pora sucha': [40, 5], 'pora deszczowa': [10, 35] };
  dymki(root, { teksty: (k) => { const [pora, z, d] = k.split('|'), ty = root.dataset.r === '2', [zr, de] = DNI[pora];
    if (z === undefined) return [pora, ty ? `Pięćdziesiąt dni. Zraszacz działa w każdym z nich, bo go włączasz, a deszcz pada w ${de}.` : `Pięćdziesiąt dni. Zraszacz działa w ${zr} z nich, a deszcz pada w ${de}.`];
    return ['jeden dzień', `${pora === 'pora sucha' ? 'Dzień w porze suchej.' : 'Dzień w porze deszczowej.'} ${ty ? 'Zraszacz działa, bo go włączasz' : z === '1' ? 'Zraszacz działa' : 'Zraszacz nie działa'}, a deszcz ${d === '1' ? 'pada' : 'nie pada'}.`]; } });
}
