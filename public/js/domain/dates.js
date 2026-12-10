// Daty jako lokalne napisy 'RRRR-MM-DD' (dzień), 'RRRR-MM' (miesiąc).
// Nigdy nie używamy UTC: wpis z 23:30 zostaje w swoim dniu.

export const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec',
  'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
export const MONTHS_GEN = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
  'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
export const MONTHS_SHORT = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'];

const pad = (n) => String(n).padStart(2, '0');

export function toKey(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
export function todayKey(now = new Date()) { return toKey(now); }

export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d || 1, 12, 0, 0); // południe: odporne na zmianę czasu
}

export function addDays(key, n) {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

export function monthKey(dayKey) { return dayKey.slice(0, 7); }

export function weekKey(dayKey) {
  const d = parseKey(dayKey);
  const dow = (d.getDay() + 6) % 7; // pon = 0
  d.setDate(d.getDate() - dow);
  return toKey(d);
}

export function isoWeek(dayKey) {
  const d = parseKey(dayKey);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow + 3); // czwartek tego tygodnia
  const year = d.getFullYear();
  const jan4 = new Date(year, 0, 4, 12);
  const jan4dow = (jan4.getDay() + 6) % 7;
  jan4.setDate(jan4.getDate() - jan4dow + 3);
  const week = 1 + Math.round((d - jan4) / (7 * 864e5));
  return { year, week };
}

export function addMonths(mk, n) {
  const [y, m] = mk.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return Math.floor(t / 12) + '-' + pad((t % 12) + 1);
}
export const prevMonth = (mk) => addMonths(mk, -1);
export const nextMonth = (mk) => addMonths(mk, 1);

export function lastDayOfMonth(mk) {
  return addDays(nextMonth(mk) + '-01', -1);
}

export function quarterOf(dayKey) { return Math.floor((Number(dayKey.slice(5, 7)) - 1) / 3); }
export function yearOf(key) { return Number(key.slice(0, 4)); }

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function monthLabel(mk) {
  const [y, m] = mk.split('-').map(Number);
  return cap(MONTHS[m - 1]) + ' ' + y;
}
export function monthName(mk) { return MONTHS[Number(mk.slice(5, 7)) - 1]; }
export function monthShort(mk) { return MONTHS_SHORT[Number(mk.slice(5, 7)) - 1]; }
export function monthNameGen(mk) { return MONTHS_GEN[Number(mk.slice(5, 7)) - 1]; }

export function formatDay(dayKey) {
  const [y, m, d] = dayKey.split('-').map(Number);
  return d + ' ' + MONTHS_GEN[m - 1] + ' ' + y;
}

export function addYearsKey(dayKey, n) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const last = Number(lastDayOfMonth((y + n) + '-' + pad(m)).slice(8));
  return (y + n) + '-' + pad(m) + '-' + pad(Math.min(d, last));
}

export function nowStamp(now = new Date()) {
  return toKey(now) + 'T' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
}

export function daysBetween(a, b) {
  return Math.round((parseKey(b) - parseKey(a)) / 864e5);
}
