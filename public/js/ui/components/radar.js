// Wykres radarowy 9 obszarów (oceny 1–10). Ostatni przegląd: wypełniony, poprzedni: przerywany.
import { html } from '../lib.js';
import { AREAS } from '../../domain/defaults.js';

const CX = 180, CY = 160, R = 110;
const pt = (i, r) => {
  const a = ((-90 + i * 40) * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
};
const poly = (vals) => vals.map((v, i) => pt(i, (R * (v || 0)) / 10).map((n) => n.toFixed(1)).join(',')).join(' ');

export function Radar({ now, prev, label }) {
  const rings = [1 / 3, 2 / 3, 1].map((f) => AREAS.map((_, i) => pt(i, R * f).map((n) => n.toFixed(1)).join(',')).join(' '));
  return html`
    <svg class="radar" viewBox="0 0 360 300" role="img" aria-label=${label}>
      ${rings.map((p) => html`<polygon points=${p} fill="none" stroke="var(--grid)" stroke-width="1"/>`)}
      ${AREAS.map((_, i) => { const [x, y] = pt(i, R); return html`<line x1=${CX} y1=${CY} x2=${x} y2=${y} stroke="var(--grid)"/>`; })}
      ${AREAS.map((a, i) => {
        const [x, y] = pt(i, R + 20);
        const anchor = Math.abs(x - CX) < 20 ? 'middle' : x > CX ? 'start' : 'end';
        return html`<text class="lbl" x=${x.toFixed(1)} y=${(y + 4).toFixed(1)} text-anchor=${anchor} font-size="12">${a.name}</text>`;
      })}
      ${prev && html`<polygon points=${poly(prev)} fill="none" stroke="var(--prev)" stroke-width="1.5" stroke-dasharray="4 4"/>`}
      ${now && html`<polygon points=${poly(now)} fill="var(--accent)" fill-opacity="0.2" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>`}
    </svg>`;
}
