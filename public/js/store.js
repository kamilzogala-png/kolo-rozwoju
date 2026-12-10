// Magazyn danych: jeden dokument w IndexedDB, autozapis 300 ms po zmianie
// i od razu przy przejściu aplikacji w tło.
import { emptyState, migrate } from './domain/schema.js';
import { todayKey } from './domain/dates.js';

const DB = 'kolo-rozwoju', STORE = 'kolo', KEY = 'state';
let state = null;
let listeners = new Set();
let timer = null;
let dirty = false;
let onError = () => {};

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbGet() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const r = tx.objectStore(STORE).get(KEY);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function idbPut(value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function load() {
  let doc = null;
  try { doc = await idbGet(); } catch (e) { console.warn('IndexedDB niedostępne', e); }
  if (!doc) {
    try { const ls = localStorage.getItem('kolo-state'); if (ls) doc = JSON.parse(ls); } catch {}
  }
  state = doc ? migrate(doc) : emptyState(todayKey());
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch {}
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);
  return state;
}

export const getState = () => state;
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function setErrorHandler(fn) { onError = fn; }

// mutator zmienia stan w miejscu; potem odświeżamy widok i planujemy zapis.
export function update(mutator) {
  mutator(state);
  dirty = true;
  listeners.forEach((fn) => fn());
  clearTimeout(timer);
  timer = setTimeout(flush, 300);
}

export async function flush() {
  if (!dirty) return;
  dirty = false;
  clearTimeout(timer);
  const snapshot = JSON.parse(JSON.stringify(state));
  try {
    await idbPut(snapshot);
  } catch (e) {
    try { localStorage.setItem('kolo-state', JSON.stringify(snapshot)); }
    catch { onError('Nie udało się zapisać danych. Zrób eksport w Ustawieniach.'); }
  }
}

export async function replaceAll(doc) {
  state = doc;
  dirty = true;
  await flush();
  listeners.forEach((fn) => fn());
}

export function exportJson() {
  return JSON.stringify(state, null, 1);
}
