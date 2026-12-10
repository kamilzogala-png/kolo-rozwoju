// Schemat dokumentu, stan startowy, migracje i sprawdzanie importu.
import { DEFAULT_TYPES, MONTHLY_QUESTIONS, YEARLY_QUESTIONS, AREA_IDS } from './defaults.js';

export const SCHEMA_VERSION = 1;

let seq = 0;
export function uid(prefix) {
  seq = (seq + 1) % 1e6;
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + seq.toString(36);
}

export function emptyState(todayKey) {
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: todayKey,
    activityTypes: DEFAULT_TYPES.map((t, i) => ({ ...t, builtIn: true, archived: false, order: i + 1, hidden: !!t.hidden })),
    entries: [],
    reviews: [],
    questions: [
      ...MONTHLY_QUESTIONS.map((text, i) => ({ id: 'qm' + (i + 1), text, kind: 'monthly', order: i + 1, active: true })),
      ...YEARLY_QUESTIONS.map((text, i) => ({ id: 'qy' + (i + 1), text, kind: 'yearly', order: i + 1, active: true })),
    ],
    weeklyAnswers: [],
    goals: [],
    letters: [],
    settings: { reminderHour: 19, lastBackupAt: null, weeklySeed: 0, onboarded: false },
  };
}

// Migracje: migrations[n] przenosi dokument z wersji n do n+1.
export const migrations = {
  0: (doc) => {
    // wersja 0 = dokument bez schemaVersion (np. ręcznie przygotowany): uzupełniamy braki
    const base = emptyState(doc.createdAt || '2026-01-01');
    for (const k of Object.keys(base)) if (doc[k] == null) doc[k] = base[k];
    doc.settings = { ...base.settings, ...doc.settings };
    doc.schemaVersion = 1;
    return doc;
  },
};

export function migrate(doc) {
  let v = typeof doc.schemaVersion === 'number' ? doc.schemaVersion : 0;
  if (v > SCHEMA_VERSION) throw new Error('Plik pochodzi z nowszej wersji aplikacji (' + v + ').');
  while (v < SCHEMA_VERSION) {
    doc = migrations[v](doc);
    v = doc.schemaVersion;
  }
  return doc;
}

const isArr = Array.isArray;
const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isMonth = (s) => typeof s === 'string' && /^\d{4}-\d{2}$/.test(s);

// Zwraca { ok, errors, doc, stats }.
export function validateImport(raw) {
  const errors = [];
  let doc;
  try {
    doc = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return { ok: false, errors: ['To nie jest poprawny plik JSON.'] };
  }
  if (!doc || typeof doc !== 'object') return { ok: false, errors: ['Pusty plik.'] };
  try { doc = migrate(doc); } catch (e) { return { ok: false, errors: [e.message] }; }
  for (const k of ['activityTypes', 'entries', 'reviews', 'questions', 'weeklyAnswers', 'goals', 'letters']) {
    if (!isArr(doc[k])) errors.push('Brak listy: ' + k);
  }
  if (!errors.length) {
    doc.entries.forEach((e, i) => {
      if (!isDay(e.date) || !e.typeId || !e.snap || typeof e.snap.xp !== 'number' || !isArr(e.snap.shares)) errors.push('Błędny wpis nr ' + (i + 1));
    });
    doc.reviews.forEach((r, i) => {
      if (!isMonth(r.month) || !r.ratings || typeof r.ratings !== 'object') errors.push('Błędny przegląd nr ' + (i + 1));
      else for (const a of AREA_IDS) {
        const s = r.ratings[a]?.score;
        if (s != null && !(Number.isInteger(s) && s >= 1 && s <= 10)) errors.push('Błędna ocena w przeglądzie ' + r.month);
      }
    });
  }
  if (errors.length) return { ok: false, errors: errors.slice(0, 5) };
  return {
    ok: true, errors: [], doc,
    stats: {
      entries: doc.entries.length,
      reviews: doc.reviews.filter((r) => r.status === 'done').length,
      goals: doc.goals.length,
      weekly: doc.weeklyAnswers.length,
    },
  };
}
