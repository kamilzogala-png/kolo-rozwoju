// Wspólne narzędzia UI: htm + Preact, nawigacja, komunikaty, udostępnianie plików.
import { h, render, Fragment } from '../../vendor/preact.mjs';
import { useState, useEffect, useRef, useMemo } from '../../vendor/hooks.mjs';
import htm from '../../vendor/htm.mjs';
import { getState, update } from '../store.js';
import { computeEntries, totals } from '../domain/xp.js';

export const html = htm.bind(h);
export { h, render, Fragment, useState, useEffect, useRef, useMemo, getState, update };

export function go(path) { location.hash = '#' + path; }

// Komunikat na dole ekranu z opcjonalną akcją (np. Cofnij).
let toastFn = () => {};
export function setToastFn(fn) { toastFn = fn; }
export function toast(text, action, ms = 5000) { toastFn({ text, action, ms, id: Math.random() }); }

// XP liczone raz na wersję stanu.
let cache = { len: -1, ref: null, data: null, ver: -1 };
let version = 0;
export function bumpVersion() { version++; }
export function xpData(state = getState()) {
  if (cache.ver === version && cache.ref === state) return cache.data;
  const computed = computeEntries(state.entries);
  cache = { ver: version, ref: state, data: { computed, totals: totals(computed) } };
  return cache.data;
}

export const isStandalone = () =>
  (window.navigator.standalone === true) || window.matchMedia('(display-mode: standalone)').matches;

// Udostępnianie pliku: arkusz systemowy, a gdy niedostępny — pobranie.
export async function shareFile(blob, filename, title) {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return 'downloaded';
}

export const val = (e) => e.currentTarget.value;
export const plural = (n, one, few, many) => {
  if (n === 1) return one;
  const d = n % 10, t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
};

export function Icon({ name }) {
  const p = {
    kolo: html`<circle cx="12" cy="12" r="9"/><path d="M12 3v9l7 5"/>`,
    przeglad: html`<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4M16 3v4M8.5 14l2.5 2.5 4.5-5"/>`,
    cele: html`<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>`,
    historia: html`<path d="M4 20V11M10 20V4M16 20v-7M22 20H2"/>`,
    gear: html`<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>`,
    back: html`<path d="M15 18l-6-6 6-6"/>`,
  }[name];
  return html`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

export function BackLink({ to, label }) {
  return html`<a class="btn ghost" style="align-self:flex-start;padding-left:0" href=${'#' + to}><${Icon} name="back"/>${label}</a>`;
}
