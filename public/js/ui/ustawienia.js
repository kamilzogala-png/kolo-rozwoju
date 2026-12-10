// Ustawienia: przypomnienie (Kalendarz), kopia zapasowa, aktualizacja, usunięcie danych.
import { html, getState, update, useState, shareFile, toast, BackLink } from './lib.js';
import { exportJson, replaceAll, flush } from '../store.js';
import { validateImport, emptyState } from '../domain/schema.js';
import { todayKey, nowStamp, formatDay, daysBetween } from '../domain/dates.js';
import { APP_VERSION } from '../version.js';

export const HOURS = [18, 19, 20, 21];

export function ReminderCard() {
  const s = getState();
  const h = s.settings.reminderHour || 19;
  return html`
    <div class="card">
      <b>Przypomnienie w niedzielę</b>
      <div class="seg" role="radiogroup" aria-label="Godzina przypomnienia">
        ${HOURS.map((x) => html`<button role="radio" aria-checked=${x === h} class=${'chip soft' + (x === h ? ' on' : '')}
          onClick=${() => update((st) => { st.settings.reminderHour = x; })}>${x}:00</button>`)}
      </div>
      <a class="btn primary" href=${'/ics/niedziela-' + h + '.ics'} target="_blank" rel="noopener"
        onClick=${() => update((st) => { st.settings.reminderAddedAt = todayKey(); })}>Dodaj do Kalendarza</a>
      <p class="muted small">Otworzy się okno Kalendarza. Stuknij „Dodaj wszystko”. Wydarzenie powtarza się co niedzielę i ma alarm.
        ${s.settings.reminderAddedAt ? ' Ostatnio dodane ' + formatDay(s.settings.reminderAddedAt) + '.' : ''}</p>
    </div>`;
}

export async function exportBackup() {
  await flush();
  const blob = new Blob([exportJson()], { type: 'application/json' });
  const res = await shareFile(blob, 'kolo-rozwoju-' + todayKey() + '.json', 'Kopia: Koło rozwoju');
  if (res !== 'cancelled') {
    update((st) => { st.settings.lastBackupAt = nowStamp(); });
    toast('Kopia gotowa. Zapisz ją w Plikach (iCloud Drive).');
  }
}

export function backupDue(s, days = 25) {
  const last = s.settings.lastBackupAt;
  return !last || daysBetween(last.slice(0, 10), todayKey()) >= days;
}

export function Ustawienia() {
  const s = getState();
  const [preview, setPreview] = useState(null);
  const [errors, setErrors] = useState(null);
  const [confirmDel, setConfirmDel] = useState(0);

  const onFile = async (e) => {
    const f = e.currentTarget.files[0];
    e.currentTarget.value = '';
    if (!f) return;
    const r = validateImport(await f.text());
    if (r.ok) { setPreview(r); setErrors(null); } else { setErrors(r.errors); setPreview(null); }
  };
  const doImport = async () => {
    await replaceAll(preview.doc);
    setPreview(null);
    toast('Dane zaimportowane.');
    location.hash = '#/kolo';
  };
  const checkUpdate = async () => {
    const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
    if (reg) { await reg.update(); toast(reg.waiting || reg.installing ? 'Pobieram nową wersję…' : 'Masz najnowszą wersję.'); }
    else toast('Aktualizacje działają po dodaniu do ekranu początkowego.');
  };
  const wipe = async () => {
    if (confirmDel < 2) { setConfirmDel(confirmDel + 1); return; }
    await replaceAll(emptyState(todayKey()));
    location.hash = '#/start';
  };

  return html`
    <${BackLink} to="/kolo" label="Koło"/>
    <h1>Ustawienia</h1>
    <${ReminderCard}/>

    <div class="card">
      <b>Kopia zapasowa</b>
      <p class="muted small">${s.settings.lastBackupAt ? 'Ostatnia kopia: ' + formatDay(s.settings.lastBackupAt.slice(0, 10)) + '. ' : 'Nie masz jeszcze kopii. '}
        Zapisz plik w Plikach, najlepiej w iCloud Drive.</p>
      <button class="btn primary" onClick=${exportBackup}>Eksportuj (JSON)</button>
      <label class="btn outline">Importuj z pliku
        <input type="file" accept="application/json,.json" class="sr-only" onChange=${onFile}/></label>
      ${errors && html`<div class="card warn"><b>Nie można zaimportować</b>${errors.map((x) => html`<p class="small">${x}</p>`)}</div>`}
      ${preview && html`
        <div class="card warn">
          <b>Podgląd importu</b>
          <p class="small">${preview.stats.entries} wpisów, ${preview.stats.reviews} przeglądów, ${preview.stats.goals} celów, ${preview.stats.weekly} odpowiedzi tygodniowych.</p>
          <p class="small">Import zastąpi wszystkie obecne dane w aplikacji.</p>
          <div class="row"><button class="btn primary grow" onClick=${doImport}>Zastąp dane</button><button class="btn grow" onClick=${() => setPreview(null)}>Anuluj</button></div>
        </div>`}
    </div>

    <div class="card">
      <b>Aplikacja</b>
      <p class="muted small">Wersja ${APP_VERSION}. Działa offline. Dane: tylko ten telefon.</p>
      <button class="btn" onClick=${checkUpdate}>Sprawdź aktualizację</button>
    </div>

    <div class="card">
      <b>Usuń wszystkie dane</b>
      <p class="muted small">Tego nie da się cofnąć. Najpierw zrób eksport.</p>
      <button class="btn danger" onClick=${wipe}>${['Usuń wszystkie dane', 'Na pewno? Stuknij jeszcze raz', 'Ostatnie potwierdzenie: usuń'][confirmDel]}</button>
    </div>`;
}
