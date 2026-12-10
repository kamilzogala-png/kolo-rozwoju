// Pytania miesięczne i roczne + list do siebie (zapieczętowany na 12 miesięcy).
import { html, getState, update, useState, val, toast, shareFile, BackLink } from './lib.js';
import { SUGGESTED } from '../domain/defaults.js';
import { todayKey, addYearsKey, formatDay } from '../domain/dates.js';
import { uid } from '../domain/schema.js';
import { icsEvent } from '../ics.js';

function addQuestion(kind, text) {
  update((st) => {
    const max = Math.max(0, ...st.questions.filter((q) => q.kind === kind).map((q) => q.order));
    st.questions.push({ id: uid('q'), text, kind, order: max + 1, active: true });
  });
}
function move(id, dir) {
  update((st) => {
    const q = st.questions.find((x) => x.id === id);
    const list = st.questions.filter((x) => x.kind === q.kind).sort((a, b) => a.order - b.order);
    const i = list.indexOf(q), j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i].order, list[j].order] = [list[j].order, list[i].order];
  });
}

async function remindLetter(letter) {
  const ics = icsEvent({ uid: letter.id + '@kolo', dateKey: letter.opensAt, hour: 9, title: 'Koło rozwoju: otwórz list do siebie',
    description: 'Rok temu zapieczętowałeś list. Otwórz go w aplikacji: Przegląd → Pytania → Roczne.' });
  await shareFile(new Blob([ics], { type: 'text/calendar' }), 'list-do-siebie.ics', 'Przypomnienie o liście');
}

function Letter() {
  const s = getState();
  const today = todayKey();
  const draft = s.letters.find((l) => !l.sealedAt);
  const sealed = s.letters.filter((l) => l.sealedAt).sort((a, b) => (a.sealedAt < b.sealedAt ? 1 : -1));
  const setText = (text) => update((st) => {
    let l = st.letters.find((x) => !x.sealedAt);
    if (!l) { l = { id: uid('l'), text: '', sealedAt: null, opensAt: null }; st.letters.push(l); }
    l.text = text;
  });
  const seal = () => {
    if (!draft || !draft.text.trim()) { toast('Najpierw napisz list.'); return; }
    update((st) => { const l = st.letters.find((x) => x.id === draft.id); l.sealedAt = today; l.opensAt = addYearsKey(today, 1); });
    toast('Zapieczętowano do ' + formatDay(addYearsKey(today, 1)) + '.');
  };
  return html`
    <div class="card dark">
      <b>List do siebie</b>
      <p class="small muted">Napisz do siebie za rok. Po zapieczętowaniu nie przeczytasz go przez 12 miesięcy.</p>
      <textarea class="input" rows="5" aria-label="Treść listu" placeholder="Drogi ja za rok…" value=${draft ? draft.text : ''} onInput=${(e) => setText(val(e))}></textarea>
      <button class="btn" style="background:#fff;color:#14213D" onClick=${seal}>Zapieczętuj na rok</button>
    </div>
    ${sealed.map((l) => l.opensAt <= today ? html`
      <div class="card"><div class="eyebrow">List z ${formatDay(l.sealedAt)} · otwarty</div><p style="white-space:pre-line">${l.text}</p></div>` : html`
      <div class="card"><div class="eyebrow">Zapieczętowany ${formatDay(l.sealedAt)}</div>
        <b>Otworzy się ${formatDay(l.opensAt)}.</b>
        <button class="btn outline" onClick=${() => remindLetter(l)}>Przypomnij w Kalendarzu</button></div>`)}`;
}

export function Pytania() {
  const s = getState();
  const [kind, setKind] = useState('monthly');
  const [text, setText] = useState('');
  const list = s.questions.filter((q) => q.kind === kind).sort((a, b) => a.order - b.order);
  const sugg = SUGGESTED[kind].filter((q) => !list.some((x) => x.text === q)).slice(0, 3);
  const add = () => { const t = text.trim(); if (!t) return; addQuestion(kind, t); setText(''); };

  return html`
    <${BackLink} to="/przeglad" label="Przegląd"/>
    <h1>Pytania</h1>
    <div class="seg" role="tablist">
      <button role="tab" aria-selected=${kind === 'monthly'} class=${'chip' + (kind === 'monthly' ? ' on' : '')} onClick=${() => setKind('monthly')}>Miesięczne</button>
      <button role="tab" aria-selected=${kind === 'yearly'} class=${'chip' + (kind === 'yearly' ? ' on' : '')} onClick=${() => setKind('yearly')}>Roczne</button>
    </div>
    <p class="muted small">${kind === 'monthly' ? 'Pojawiają się w kroku „Refleksje” każdego przeglądu.' : 'Na koniec roku: odpowiedz tutaj, w grudniu lub styczniu.'}</p>

    ${list.length === 0 && html`<div class="card muted small">Brak pytań. Dodaj własne albo wybierz z propozycji.</div>`}
    ${list.map((q, i) => html`
      <div class="card tight">
        <div class="row">
          <input class="input grow" type="text" aria-label="Treść pytania" value=${q.text}
            onInput=${(e) => { const v = val(e); update((st) => { st.questions.find((x) => x.id === q.id).text = v; }); }}/>
          <button class="icon-btn plain" aria-label="Usuń pytanie" onClick=${() => { update((st) => { st.questions = st.questions.filter((x) => x.id !== q.id); }); toast('Usunięto pytanie.', { label: 'Cofnij', run: () => update((st) => { st.questions.push(q); }) }); }}>×</button>
        </div>
        <div class="row">
          <button class="btn ghost small" style="min-height:2.75rem" disabled=${i === 0} onClick=${() => move(q.id, -1)}>↑ Wyżej</button>
          <button class="btn ghost small" style="min-height:2.75rem" disabled=${i === list.length - 1} onClick=${() => move(q.id, 1)}>↓ Niżej</button>
        </div>
        ${kind === 'yearly' && html`<textarea class="input" rows="2" aria-label=${q.text} placeholder="Twoja odpowiedź"
          value=${(s.settings.yearlyAnswers || {})[q.id + '|' + todayKey().slice(0, 4)] || ''}
          onInput=${(e) => { const v = val(e); update((st) => { st.settings.yearlyAnswers = { ...(st.settings.yearlyAnswers || {}), [q.id + '|' + todayKey().slice(0, 4)]: v }; }); }}></textarea>`}
      </div>`)}

    <div class="row">
      <input class="input grow" type="text" aria-label="Własne pytanie" placeholder="Własne pytanie" value=${text} onInput=${(e) => setText(val(e))}
        onKeyDown=${(e) => e.key === 'Enter' && add()}/>
      <button class="btn primary" onClick=${add}>Dodaj</button>
    </div>
    ${sugg.length > 0 && html`<div class="b small">Propozycje</div>
      <div class="stack">${sugg.map((q) => html`<button class="btn outline" style="justify-content:flex-start;text-align:left;border-radius:1.4rem;font-weight:600" onClick=${() => addQuestion(kind, q)}>+ ${q}</button>`)}</div>`}

    ${kind === 'yearly' && html`<${Letter}/>`}`;
}
