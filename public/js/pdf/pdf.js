// Generowanie PDF (jsPDF ładowany na żądanie). Osadzony font Manrope: polskie znaki.
import { AREAS, CARD } from '../domain/defaults.js';

let ready = null;
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Nie udało się wczytać ' + src));
    document.head.appendChild(s);
  });
}
async function fontB64(url) {
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return btoa(bin);
}
async function init() {
  if (!ready) ready = (async () => {
    if (!window.jspdf) await loadScript(new URL('../../vendor/jspdf.umd.min.js', import.meta.url).href);
    const [m, b] = await Promise.all([fontB64(new URL('../../fonts/Manrope-Medium.ttf', import.meta.url).href), fontB64(new URL('../../fonts/Manrope-ExtraBold.ttf', import.meta.url).href)]);
    return { m, b };
  })();
  return ready;
}
async function newDoc() {
  const fonts = await init();
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a5', orientation: 'portrait', compress: true });
  doc.addFileToVFS('Manrope-Medium.ttf', fonts.m);
  doc.addFont('Manrope-Medium.ttf', 'Manrope', 'normal');
  doc.addFileToVFS('Manrope-ExtraBold.ttf', fonts.b);
  doc.addFont('Manrope-ExtraBold.ttf', 'Manrope', 'bold');
  doc.setFont('Manrope', 'normal');
  return doc;
}

const W = 148, H = 210, M = 10;
function txt(doc, s, x, y, { size = 10, bold = false, color = '#FFFFFF', align = 'left', maxW } = {}) {
  doc.setFont('Manrope', bold ? 'bold' : 'normal');
  doc.setFontSize(size);
  doc.setTextColor(color);
  doc.text(maxW ? doc.splitTextToSize(s, maxW) : s, x, y, { align, baseline: 'alphabetic' });
}

// data: { monthLabel, avg, level, xp, monthXp, scores{area:n}, reflections[], line, badge, number }
export function drawCard(doc, d) {
  doc.setFillColor(CARD.bg); doc.rect(0, 0, W, H, 'F');
  txt(doc, 'KOŁO ROZWOJU · KARTA ' + d.number, M, 14, { size: 8, color: '#C9C2F0' });
  txt(doc, d.monthLabel, M, 25, { size: 22, bold: true });

  // odznaka
  doc.setFont('Manrope', 'bold'); doc.setFontSize(9);
  const bw = doc.getTextWidth(d.badge) + 8;
  doc.setFillColor(CARD.badge); doc.roundedRect(M, 30, bw, 8, 3, 3, 'F');
  txt(doc, d.badge, M + 4, 35.6, { size: 9, bold: true, color: CARD.badgeText });

  // kafelki
  const tw = (W - 2 * M - 8) / 3;
  [[d.avg, 'średnia', CARD.avg], [String(d.level), 'poziom', CARD.level], [String(d.xp), 'XP łącznie', CARD.xp]].forEach(([v, l, c], i) => {
    const x = M + i * (tw + 4);
    doc.setFillColor(c); doc.roundedRect(x, 43, tw, 20, 3, 3, 'F');
    txt(doc, v, x + tw / 2, 54, { size: 16, bold: true, align: 'center' });
    txt(doc, l, x + tw / 2, 60, { size: 7.5, align: 'center' });
  });
  if (d.monthXp) txt(doc, '+' + d.monthXp + ' XP w tym miesiącu', W - M, 68.5, { size: 7.5, color: '#C9C2F0', align: 'right' });

  // oceny
  let y = 74;
  AREAS.forEach((a) => {
    const v = d.scores[a.id] || 0;
    txt(doc, a.name, M, y + 3.3, { size: 8.5, bold: true });
    const bx = M + 24, bwid = W - 2 * M - 24 - 8;
    doc.setFillColor(CARD.track); doc.roundedRect(bx, y, bwid, 4.2, 2, 2, 'F');
    if (v) { doc.setFillColor(a.color); doc.roundedRect(bx, y, Math.max(4.2, (bwid * v) / 10), 4.2, 2, 2, 'F'); }
    txt(doc, String(v || '–'), W - M, y + 3.4, { size: 8.5, bold: true, align: 'right' });
    y += 7;
  });

  // refleksje
  y += 2;
  const boxH = d.line ? 44 : 52;
  doc.setFillColor('#FFFFFF'); doc.roundedRect(M, y, W - 2 * M, boxH, 3, 3, 'F');
  txt(doc, 'Z Twoich refleksji', M + 4, y + 7, { size: 9, bold: true, color: '#14213D' });
  doc.setFont('Manrope', 'normal'); doc.setFontSize(8);
  const lines = doc.splitTextToSize(d.reflections.length ? d.reflections.join('\n') : 'Bez notatek w tym miesiącu.', W - 2 * M - 8);
  const maxLines = Math.floor((boxH - 12) / 3.6);
  const shown = lines.length > maxLines ? [...lines.slice(0, maxLines - 1), lines[maxLines - 1].replace(/\s*\S*$/, '') + '…'] : lines;
  doc.setTextColor('#14213D'); doc.text(shown, M + 4, y + 13, { lineHeightFactor: 1.25 });
  y += boxH + 8;

  if (d.line) {
    txt(doc, '„' + d.line + '”', M, y, { size: 11, bold: true, maxW: W - 2 * M });
  }
  txt(doc, d.focus ? 'Fokus na kolejny miesiąc: ' + d.focus : '', M, H - 8, { size: 7.5, color: '#C9C2F0', maxW: W - 2 * M });
}

export async function cardPdf(d) {
  const doc = await newDoc();
  drawCard(doc, d);
  return doc.output('blob');
}

// book: { title, range, avgStart, avgEnd, level, xp, bestGain, strongest, weakest, cards[] }
export async function bookPdf(b) {
  const doc = await newDoc();
  doc.setFillColor('#14213D'); doc.rect(0, 0, W, H, 'F');
  txt(doc, 'KOŁO ROZWOJU', M, 30, { size: 10, color: '#C3CAE0' });
  txt(doc, 'Księga roku', M, 48, { size: 30, bold: true });
  txt(doc, b.range, M, 60, { size: 13 });
  const colors = ['#BE185D', '#C2410C', '#0F766E', '#3446C8', '#6D28D9', '#15803D'];
  b.cards.forEach((c, i) => {
    const x = M + (i % 6) * 21.5, yy = 80 + Math.floor(i / 6) * 28;
    doc.setFillColor(colors[i % 6]); doc.roundedRect(x, yy, 19, 25, 2, 2, 'F');
    txt(doc, c.short, x + 9.5, yy + 11, { size: 8, bold: true, align: 'center' });
    txt(doc, c.avg, x + 9.5, yy + 18, { size: 8, align: 'center' });
  });
  let y = 142;
  [['Średnia: początek → koniec', b.avgStart + ' → ' + b.avgEnd], ['Poziom', String(b.level) + ' · ' + b.xp + ' XP'],
    ['Największy wzrost', b.bestGain], ['Najmocniejszy obszar', b.strongest], ['Do pracy', b.weakest]].forEach(([k, v]) => {
    txt(doc, k, M, y, { size: 7.5, color: '#C3CAE0' });
    doc.setFont('Manrope', 'bold'); doc.setFontSize(9.5);
    const lines = doc.splitTextToSize(v, W - 2 * M).slice(0, 2);
    doc.setTextColor('#FFFFFF'); doc.text(lines, M, y + 4.6);
    y += 6 + lines.length * 4.4;
  });
  b.cards.forEach((c) => { doc.addPage('a5', 'portrait'); drawCard(doc, c); });
  return doc.output('blob');
}
