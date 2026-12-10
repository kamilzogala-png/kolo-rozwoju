// Start aplikacji: wczytanie danych, router (#/...), dolne menu, komunikaty, aktualizacje.
import { html, render, useState, useEffect, setToastFn, bumpVersion, isStandalone, Icon, getState } from './ui/lib.js';
import { load, subscribe, setErrorHandler } from './store.js';
import { Kolo } from './ui/kolo.js';
import { Onboarding, InstallHint } from './ui/onboarding.js';
import { Ustawienia } from './ui/ustawienia.js';
import { Aktywnosci } from './ui/aktywnosci.js';
import { Przeglad } from './ui/przeglad.js';
import { Pytania } from './ui/pytania.js';
import { Cele } from './ui/cele.js';
import { Historia } from './ui/historia.js';
import { Karta } from './ui/karta.js';

const ROUTES = {
  kolo: { C: Kolo, tab: 'kolo' },
  aktywnosci: { C: Aktywnosci, tab: 'kolo' },
  ustawienia: { C: Ustawienia, tab: 'kolo' },
  start: { C: Onboarding, tab: null },
  przeglad: { C: Przeglad, tab: 'przeglad' },
  pytania: { C: Pytania, tab: 'przeglad' },
  cele: { C: Cele, tab: 'cele' },
  historia: { C: Historia, tab: 'historia' },
  karta: { C: Karta, tab: 'historia' },
};
const TABS = [['kolo', 'Koło'], ['przeglad', 'Przegląd'], ['cele', 'Cele'], ['historia', 'Historia']];

function parseHash() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  return { name: parts[0] || 'kolo', param: parts[1] || null };
}

function Toast() {
  const [t, setT] = useState(null);
  useEffect(() => { setToastFn(setT); }, []);
  useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), t.ms); return () => clearTimeout(id); }, [t]);
  if (!t) return null;
  return html`<div class="toast" role="status" aria-live="polite"><span>${t.text}</span>
    ${t.action && html`<button onClick=${() => { t.action.run(); setT(null); }}>${t.action.label}</button>`}</div>`;
}

function UpdateBanner() {
  const [waiting, setWaiting] = useState(null);
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js').then((reg) => {
      const check = () => { if (reg.waiting && navigator.serviceWorker.controller) setWaiting(reg.waiting); };
      check();
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw && nw.addEventListener('statechange', () => { if (nw.state === 'installed') check(); });
      });
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
    // przeładuj tylko przy aktualizacji (nie przy pierwszej instalacji)
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
  }, []);
  if (!waiting) return null;
  return html`<button class="banner" style="border:0;width:100%" onClick=${() => waiting.postMessage('skipWaiting')}>
    <span>Dostępna nowa wersja</span><span>Odśwież →</span></button>`;
}

function App() {
  const [route, setRoute] = useState(parseHash());
  const [, setV] = useState(0);
  const [browserOk, setBrowserOk] = useState(isStandalone() || sessionStorage.getItem('kolo-browser') === '1');
  useEffect(() => {
    const onHash = () => { setRoute(parseHash()); document.querySelector('.main')?.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    const un = subscribe(() => { bumpVersion(); setV((v) => v + 1); });
    return () => { window.removeEventListener('hashchange', onHash); un(); };
  }, []);

  const s = getState();
  let name = route.name;
  if (!ROUTES[name]) name = 'kolo';
  const needsStart = !s.settings.onboarded;
  if (needsStart && name !== 'ustawienia') name = 'start';
  const { C, tab } = ROUTES[name];

  if (!browserOk) return html`<div class="app"><main class="main"><${InstallHint} onContinue=${() => { sessionStorage.setItem('kolo-browser', '1'); setBrowserOk(true); }}/></main></div>`;

  return html`<div class=${'app'}>
    <main class="main" id="main">
      <${UpdateBanner}/>
      <${C} key=${name + (route.param || '')} param=${route.param}/>
    </main>
    ${tab && html`<nav class="nav" aria-label="Menu główne">
      ${TABS.map(([id, label]) => html`<a href=${'#/' + id} aria-current=${tab === id ? 'page' : undefined}><${Icon} name=${id}/><span>${label}</span></a>`)}
    </nav>`}
    <${Toast}/>
  </div>`;
}

function applyBigType() {
  const px = parseFloat(getComputedStyle(document.documentElement).fontSize);
  document.documentElement.classList.toggle('big-type', px >= 24);
}

(async () => {
  setErrorHandler((msg) => alert(msg));
  await load();
  applyBigType();
  window.addEventListener('resize', applyBigType);
  render(html`<${App}/>`, document.getElementById('app'));
})();
