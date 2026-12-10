// Generuje statyczne pliki public/ics/niedziela-HH.ics (uruchom: node scripts/gen-ics.mjs)
import { writeFileSync } from 'node:fs';
import { icsEvent } from '../public/js/ics.js';
for (const h of [18, 19, 20, 21]) {
  writeFileSync(new URL('../public/ics/niedziela-' + h + '.ics', import.meta.url), icsEvent({
    uid: 'kolo-rozwoju-niedziela-' + h + '@kolo',
    dateKey: '2026-12-13', hour: h, rrule: 'FREQ=WEEKLY;BYDAY=SU',
    title: 'Koło rozwoju: chwila dla siebie',
    description: 'Odpowiedz na pytanie tygodnia i dopisz aktywności z tygodnia. Pod koniec miesiąca: przegląd.',
  }));
}
console.log('ok');
