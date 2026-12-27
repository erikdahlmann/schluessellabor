// ============================================================================
//  foto.js – Bilder aus dem Versuch: Foto der Bühne (2D und 3D), Bildsammlung
//  mit Beschriftung und Notiz, Bildbogen zum Speichern.
//  Jede Aufnahme ist ein gewöhnliches Canvas, Speichern läuft als PNG.
// ============================================================================
import { el, toast, button } from './ui.js';

const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };

// PNG speichern: auf iPad und Handy über „Teilen“ (in Fotos oder Notizen sichern), sonst als Datei
export async function speichern(canvas, name) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); if (!blob) { toast('Das Bild konnte nicht erzeugt werden.'); return; }
  const datei = new File([blob], name + '.png', { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [datei] })) { try { await navigator.share({ files: [datei] }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  const a = el('a', { href: URL.createObjectURL(blob), download: datei.name }); document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); toast('Bild gespeichert: ' + datei.name);
}

// SVG-Aufbau in ein Bild umwandeln. Eingebettete Canvas-Flächen werden zu Bildern,
// Formatierungen aus dem Stylesheet wandern als Attribute in die Kopie.
const EIG = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'opacity', 'fill-opacity', 'stroke-opacity', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'display', 'visibility', 'mix-blend-mode', 'filter'];
export async function svgBild(svg, breite = 1600) {
  const vb = svg.viewBox.baseVal, W = vb.width || svg.clientWidth, H = vb.height || svg.clientHeight, k = svg.cloneNode(true);
  const a = [svg, ...svg.querySelectorAll('*')], b = [k, ...k.querySelectorAll('*')], weg = [];
  a.forEach((n, i) => {
    const z = b[i]; if (!z) return;
    if (n instanceof SVGElement && !(n.closest('defs'))) { const s = getComputedStyle(n); for (const e of EIG) { const v = s.getPropertyValue(e); if (v && v !== 'none' && v !== 'normal' || (v === 'none' && (e === 'fill' || e === 'display' || e === 'stroke'))) z.style.setProperty(e, v); } if (n.tagName === 'text' || n.tagName === 'tspan') z.style.fontFamily = 'Helvetica, Arial, sans-serif'; }
    if (n.tagName === 'foreignObject') {
      const c = n.querySelector('canvas'); const im = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      if (c && c.width) { for (const q of ['x', 'y', 'width', 'height', 'transform', 'clip-path', 'opacity']) if (n.hasAttribute(q)) im.setAttribute(q, n.getAttribute(q)); im.setAttribute('preserveAspectRatio', 'none'); im.setAttribute('href', c.toDataURL('image/png')); weg.push([z, im]); } else weg.push([z, null]);
    }
  });
  for (const [z, im] of weg) im ? z.replaceWith(im) : z.remove();
  k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); k.setAttribute('width', breite); k.setAttribute('height', breite * H / W);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(k)], { type: 'image/svg+xml' }));
  try { const im = new Image(); im.src = url; await im.decode(); const c = leinwand(breite, breite * H / W), g = c.getContext('2d'); g.fillStyle = '#0a0c0e'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(url); }
}

// Foto der Bühne, wie sie gerade zu sehen ist
export async function buehnenFoto(stage) {
  if (stage.dataset.view === '3d' && stage.lab3d) return stage.lab3d.foto();
  const svg = stage.querySelector('.view > svg'); if (svg) return svgBild(svg);
  throw new Error('keine Ansicht');
}

// Bild mit weißem Rand und Beschriftung (für Heft und Protokoll)
function mitText(q, titel, daten, notiz, breite = q.width) {
  const s = breite / 1200, h = q.height * breite / q.width, g0 = leinwand(10, 10).getContext('2d'), z = [];
  const um = (txt, font, max) => { g0.font = font; const o = []; for (const abs of String(txt).split('\n')) { let l = ''; for (const w of abs.split(' ')) { if (l && g0.measureText(l + ' ' + w).width > max) { o.push(l); l = w; } else l = l ? l + ' ' + w : w; } o.push(l); } return o; };
  const F = (w, p) => `${w} ${p * s}px "IBM Plex Sans", Helvetica, Arial, sans-serif`;
  if (titel) for (const l of um(titel, F(700, 30), breite)) z.push([l, F(700, 30), 40, '#14181c']);
  if (daten) for (const l of um(daten, F(400, 24), breite)) z.push([l, F(400, 24), 33, '#3a434a']);
  if (notiz) for (const l of um(notiz, F('italic 400', 24), breite)) z.push([l, F('italic 400', 24), 33, '#14181c']);
  const th = z.reduce((a, l) => a + l[2] * s, 0) + 26 * s, c = leinwand(breite, h + th), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(q, 0, 0, breite, h); let y = h + 12 * s; g.textBaseline = 'top';
  for (const [t, f, lh, col] of z) { g.font = f; g.fillStyle = col; g.fillText(t, 0, y); y += lh * s; }
  return c;
}

// Bildsammlung. aufnehmen() → { bild: canvas, titel, daten } (oder null: dann wurde schon gemeldet)
//  spalten: Bilder nebeneinander; streifen = true: schmale Bilder untereinander (Spektren, Schirmbilder)
export function bildsammlung({ name, titel = 'Bildsammlung', info = '', knopf = 'Bild aufnehmen', aufnehmen, streifen = false, max = 24, leer = 'Noch keine Bilder. Stelle den Versuch ein und nimm ein Bild auf.' }) {
  const liste = [], gitter = el('div', { class: 'album' + (streifen ? ' streifen' : '') });
  const bogenK = button('Alle Bilder auf einem Bogen speichern', () => bogen(), 'btn small');
  const box = el('section', { class: 'chartbox albumbox' }, el('h4', {}, titel), info ? el('p', { class: 'muted klein' }, info) : null,
    el('div', { class: 'toolbar' }, button(knopf, () => nimm(), 'btn small primary'), bogenK), gitter);
  function zeige() {
    gitter.innerHTML = ''; bogenK.disabled = liste.length < 2;
    if (!liste.length) { gitter.append(el('div', { class: 'empty' }, leer)); return; }
    liste.forEach((b, i) => {
      const ta = el('textarea', { rows: 2, placeholder: 'Notiz: Was ist hier zu sehen?', 'aria-label': `Notiz zu Bild ${i + 1}` }); ta.value = b.notiz || ''; ta.addEventListener('input', () => { b.notiz = ta.value; });
      gitter.append(el('figure', {}, b.bild, el('figcaption', {}, el('b', {}, `Bild ${i + 1}: ${b.titel}`), b.daten ? el('span', {}, b.daten) : null, ta,
        el('div', { class: 'bar' }, button('Bild speichern', () => speichern(mitText(b.bild, `Bild ${i + 1}: ${b.titel}`, b.daten, b.notiz), `${name}_bild${i + 1}`)), button('Entfernen', () => { liste.splice(i, 1); zeige(); })))));
    });
  }
  async function nimm(vorgabe) {
    if (liste.length >= max) { toast(`Mehr als ${max} Bilder passen nicht in die Sammlung. Erst eins entfernen.`); return null; }
    let b; try { b = vorgabe || await aufnehmen(); } catch (e) { console.error(e); toast('Das Bild konnte nicht aufgenommen werden.'); return null; }
    if (!b) return null; b.bild.setAttribute('role', 'img'); b.bild.setAttribute('aria-label', b.titel);
    liste.push(b); zeige(); toast(`Bild ${liste.length} liegt unten im Tab „Auswertung“.`); return b;
  }
  function bogen() {
    const sp = streifen ? 1 : 2, bw = streifen ? 1800 : 1000, r = 50, ks = liste.map((b, i) => mitText(b.bild, `Bild ${i + 1}: ${b.titel}`, b.daten, b.notiz, bw)), zeilen = [];
    for (let i = 0; i < ks.length; i += sp) zeilen.push(ks.slice(i, i + sp));
    const H = zeilen.reduce((a, z) => a + Math.max(...z.map(c => c.height)) + r, r), c = leinwand(sp * bw + (sp + 1) * r, H), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, H);
    let y = r; for (const z of zeilen) { z.forEach((k, j) => g.drawImage(k, r + j * (bw + r), y)); y += Math.max(...z.map(k => k.height)) + r; }
    speichern(c, `${name}_bilder`);
  }
  zeige();
  return { el: box, liste, nimm, zeige };
}

// Hilfen zum Zeichnen eigener Aufnahmen
export { leinwand, mitText };
export function kopie(quelle, breite = quelle.width) { const c = leinwand(breite, breite * quelle.height / quelle.width); c.getContext('2d').drawImage(quelle, 0, 0, c.width, c.height); return c; }
// Lineal am unteren Rand: von x0 bis x1 (in der Einheit), Teilung alle `teil`
export function lineal(g, x, y, w, x0, x1, teil, einheit, { farbe = '#ece6dc', hoehe = 14, schrift = 20 } = {}) {
  g.save(); g.strokeStyle = g.fillStyle = farbe; g.lineWidth = Math.max(1.5, schrift / 12); g.font = `500 ${schrift}px "IBM Plex Sans", Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); const n0 = Math.ceil(x0 / teil * 5 - 1e-6), n1 = Math.floor(x1 / teil * 5 + 1e-6);
  for (let n = n0; n <= n1; n++) { const v = n * teil / 5, px = x + (v - x0) / (x1 - x0) * w, gross = n % 5 === 0; g.moveTo(px, y); g.lineTo(px, y + (gross ? hoehe : hoehe * 0.55)); if (gross && px > x + schrift && px < x + w - schrift * 2.4) g.fillText(String(+v.toFixed(4)).replace('.', ','), px, y + hoehe + 3); }
  g.stroke(); g.textAlign = 'right'; g.fillText(einheit, x + w - 4, y + hoehe + 3); g.restore();
}

// Oszilloskop-Schirmbild: 10 × 8 Kästchen, linien: [{ farbe, punkte: [[x 0…10, y −4…4]] }]
export function schirm(linien) {
  const K = 100, c = leinwand(10 * K + 40, 8 * K + 40), g = c.getContext('2d'); g.fillStyle = '#0a1511'; g.fillRect(0, 0, c.width, c.height); g.translate(20, 20);
  for (let i = 0; i <= 10; i++) { g.strokeStyle = i === 5 ? '#3f7d64' : '#234a3b'; g.lineWidth = i === 5 ? 2.5 : 1.5; g.beginPath(); g.moveTo(i * K, 0); g.lineTo(i * K, 8 * K); g.stroke(); }
  for (let i = 0; i <= 8; i++) { g.strokeStyle = i === 4 ? '#3f7d64' : '#234a3b'; g.lineWidth = i === 4 ? 2.5 : 1.5; g.beginPath(); g.moveTo(0, i * K); g.lineTo(10 * K, i * K); g.stroke(); }
  g.strokeStyle = '#3f7d64'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 50; i++) { g.moveTo(i * K / 5, 4 * K - 6); g.lineTo(i * K / 5, 4 * K + 6); } for (let i = 0; i <= 40; i++) { g.moveTo(5 * K - 6, i * K / 5); g.lineTo(5 * K + 6, i * K / 5); } g.stroke();
  g.beginPath(); g.rect(0, 0, 10 * K, 8 * K); g.clip(); g.lineJoin = 'round';
  for (const { farbe, punkte } of linien) { g.strokeStyle = farbe; g.lineWidth = 4.5; g.beginPath(); punkte.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * K, 4 * K - y * K)); g.stroke(); }
  return c;
}
