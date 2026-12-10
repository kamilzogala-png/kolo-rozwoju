import { DEFAULT_TYPES } from '../public/js/domain/defaults.js';
import { snapOf } from '../public/js/domain/xp.js';
let n = 0;
export const type = (id) => DEFAULT_TYPES.find((t) => t.id === id);
export function entry(typeId, date, t = type(typeId)) {
  n++;
  return { id: 'e' + String(n).padStart(5, '0'), date, createdAt: date + 'T12:00:' + String(n % 60).padStart(2, '0'), typeId, snap: snapOf(t) };
}
