// ============================================================================
//  vr-tafel.js – Bedientafel für die VR-Ansicht
//  Zeichnet Teile der Webseite (Regler, Umschalter, Knöpfe, Anzeigen, Tabellen, Diagramme, Text) auf eine Tafel im Raum
//  und gibt Zielstrahl oder Fingerspitze an die echten Bedienelemente weiter. Jeder Versuch hat damit in VR dieselbe
//  Bedienung wie auf der Seite, ohne eigenen Code.
// ============================================================================
const F = { grund: '#15191c', karte: '#1d2327', karte2: '#2a3238', rand: '#3a444b', text: '#ece6dc', leise: '#a9b0b4', kupfer: '#d47f45', dunkel: '#140c06', gruen: '#b7ffd6', gruenG: '#0b1410', rot: '#ffb4a8' };
const SANS = '"IBM Plex Sans", system-ui, sans-serif', MONO = '"IBM Plex Mono", monospace';
const W = 960, RND = 30, NICHT = /^Bild$|PDF|CSV|Drucken|speichern|herunterladen/i; // Dateien gibt es in der Brille nicht

const zu = (e, wurzel) => { for (let p = e; p && p !== wurzel; p = p.parentElement) if (p.hidden || p.style?.display === 'none') return true; return false; };
// Text eines Elements als Läufe mit Tief-/Hochstellung
function laeufe(e, aus = [], art = 0, fett = false) {
  for (const n of e.childNodes) {
    if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, ' '); if (t) aus.push([t, art, fett]); } else if (n.nodeType === 1 && !n.hidden) {
      const T = n.tagName; if (/^(SELECT|INPUT|BUTTON|TEXTAREA|CANVAS|SVG|svg|STYLE)$/.test(T) || n.classList?.contains('led')) continue;
      if (n.classList?.contains('tex') || n.classList?.contains('katex')) { const a = n.querySelector('annotation'); aus.push([' ' + formel(a ? a.textContent : n.textContent) + ' ', 0, fett]); continue; }
      if (n.classList?.contains('muted') && aus.length) aus.push(['   ', 0, false]);
      if (T === 'BR') { aus.push(['\n', 0, false]); continue; }
      laeufe(n, aus, T === 'SUB' ? 1 : T === 'SUP' ? 2 : art, fett || T === 'B' || T === 'STRONG' || T === 'H3' || T === 'H4');
    }
  } return aus;
}
const formel = s => s.replace(/\\d?frac\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}/g, '($1) : ($2)').replace(/\\(lambda|varphi|alpha|Delta|cdot|sqrt|pi|omega|Phi|theta|Rightarrow|approx|,|;|quad|left|right|mathrm|text)/g, (_, k) => ({ lambda: 'λ', varphi: 'φ', alpha: 'α', Delta: 'Δ', cdot: '·', sqrt: '√', pi: 'π', omega: 'ω', Phi: 'Φ', theta: 'θ', Rightarrow: '⇒', approx: '≈', quad: '  ' })[k] ?? '').replace(/[{}\\_^]/g, '');

const svgCache = new Map();
function svgBild(e, neu) {
  const s = new XMLSerializer().serializeToString(e), b = e.viewBox.baseVal; let x = svgCache.get(e); if (!x) svgCache.set(e, x = { img: null, s: '', laed: false });
  if (x.s !== s && !x.laed) { x.laed = true; const i = new Image(), w = b?.width || 300, h = b?.height || 150; i.width = w * 3; i.height = h * 3; i.onload = () => { x.img = i; x.s = s; x.laed = false; x.nr = (x.nr || 0) + 1; neu(); }; i.onerror = () => { x.laed = false; x.s = s; };
    let q = s.replace(/<svg([^>]*)>/, (m, a) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, '')} width="${w * 3}" height="${h * 3}" font-family="IBM Plex Sans, system-ui, sans-serif">`); if (!/xmlns=/.test(q)) q = q.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(q); }
  return { ...x, a: b?.width ? b.height / b.width : 0.5 };
}

export class Tafel {
  // seiten: [{ name, inhalt: () => Element|Element[]|null }]; fuss: () => [Element…] (immer sichtbare Knöpfe)
  constructor(THREE, { breite = 0.5, hoehe = 0.62, seiten, fuss = null, titel = () => '', schaerfe = 1 }) {
    Object.assign(this, { THREE, seiten, fuss, titel, k: schaerfe, seite: 0, rolle: 0, ops: [], treffer: [], sig: '', neu: true, breite, hoehe });
    this.H = Math.round(W * hoehe / breite); this.cv = document.createElement('canvas'); this.cv.width = Math.round(W * schaerfe); this.cv.height = Math.round(this.H * schaerfe); this.c = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; this.tex.anisotropy = 4;
    this.g = new THREE.Group(); this.flaeche = new THREE.Mesh(new THREE.PlaneGeometry(breite, hoehe), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }));
    const rand = new THREE.Mesh(new THREE.BoxGeometry(breite + 0.022, hoehe + 0.022, 0.012), new THREE.MeshStandardMaterial({ color: 0x2b3034, roughness: 0.5, metalness: 0.3 })); rand.position.z = -0.0075;
    this.griff = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.12, 6, 16), new THREE.MeshStandardMaterial({ color: 0xd47f45, roughness: 0.45 })); this.griff.rotation.z = Math.PI / 2; this.griff.position.set(0, -hoehe / 2 - 0.03, 0);
    this.marke = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.13, depthWrite: false, toneMapped: false })); this.marke.position.z = 0.0012; this.marke.visible = false;
    this.g.add(this.flaeche, rand, this.griff, this.marke);
  }
  weg() { this.tex.dispose(); this.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); }

  // ---------- Aufbau: Elemente in Zeichenbefehle umsetzen ----------
  text(L, x, y, b, { gr = RND, farbe = F.text, dick = 400, mitte = false } = {}) {
    const c = this.c, zeilen = [[]]; let w = 0; const mass = (t, a, f) => { c.font = `${f ? 600 : dick} ${a ? gr * 0.7 : gr}px ${SANS}`; return c.measureText(t).width; };
    for (const [t, a, f] of L) for (const wort of t.split(/(\n| )/)) { if (!wort) continue; if (wort === '\n') { zeilen.push([]); w = 0; continue; } const m = mass(wort, a, f); if (w + m > b && w > 0 && wort !== ' ' && !a) { zeilen.push([]); w = 0; } if (wort === ' ' && !w) continue; zeilen.at(-1).push([wort, a, f, m]); w += m; }
    const lh = gr * 1.32; let yy = y;
    for (const z of zeilen) { if (!z.length) { yy += lh * 0.5; continue; } let xx = x; if (mitte) xx += (b - z.reduce((s, q) => s + q[3], 0)) / 2; for (const [t, a, f, m] of z) { this.ops.push(['t', t, xx, yy + lh / 2 + (a === 1 ? gr * 0.22 : a === 2 ? -gr * 0.3 : 0), `${f ? 600 : dick} ${a ? gr * 0.7 : gr}px ${SANS}`, farbe, 'left']); xx += m; } yy += lh; }
    return yy - y;
  }
  breiteVon(t, gr = RND, dick = 400) { this.c.font = `${dick} ${gr}px ${SANS}`; return this.c.measureText(t).width; }
  kasten(x, y, w, h, r, f, rand) { this.ops.push(['r', x, y, w, h, r, f, rand]); }
  taste(x, y, w, h, L, { an = false, aus = false, haupt = false, tu, gr = 28 }) {
    const f = an ? F.kupfer : haupt ? '#8f5229' : F.karte2; this.kasten(x, y, w, h, 12, aus ? F.karte : f, an ? null : F.rand); const lh = this.hoeheVon(L, w - 16, gr);
    this.text(L, x + 8, y + (h - lh) / 2, w - 16, { gr, farbe: aus ? '#6b7378' : an ? F.dunkel : F.text, dick: an || haupt ? 600 : 400, mitte: true }); if (tu && !aus) this.treffer.push({ x, y, w, h, tu });
  }
  hoeheVon(L, b, gr) { const n = this.ops.length, h = this.text(L, 0, 0, b, { gr }); this.ops.length = n; return h; }
  reihe(x, y, b, dinge, hoch = 62) { // Knöpfe nebeneinander, mit Umbruch
    if (!dinge.length) return 0; let xx = x, yy = y; const Z = [[]]; for (const d of dinge) { const w = Math.min(b, Math.max(70, laengste(d.L, t => this.breiteVon(t, 28, 600)) + 44)); if (xx + w > x + b && xx > x) { Z.push([]); xx = x; } Z.at(-1).push([d, w]); xx += w + 10; }
    for (const z of Z) { const s = z.reduce((q, [, w]) => q + w, 0) + (z.length - 1) * 10, plus = dinge.fuellen ? (b - s) / z.length : 0; xx = x; const hh = Math.max(hoch, ...z.map(([d, w]) => this.hoeheVon(d.L, w + plus - 16, 28) + 18)); for (const [d, w] of z) { this.taste(xx, yy, w + plus, hh, d.L, d); xx += w + plus + 10; } yy += hh + 10; }
    return yy - y;
  }
  knopf(b) { return { L: laeufe(b).some(q => q[0].trim()) ? laeufe(b) : [[b.getAttribute('aria-label') || b.title || '•', 0, false]], an: b.classList.contains('on') || (b.getAttribute('aria-pressed') === 'true'), haupt: b.classList.contains('primary'), aus: b.disabled, el: b, tu: { druck: () => { b.dispatchEvent(new Event('pointerdown')); }, klick: () => b.click(), los: () => b.dispatchEvent(new Event('pointerup')) } }; }
  baue(e, x, y, b) {
    if (e?.tagName === 'BUTTON' && NICHT.test(e.textContent)) return 0;
    if (!e || e.hidden || e.style?.display === 'none' || e.classList?.contains('nurdruck')) return 0;
    const T = e.tagName, C = e.classList; let h = 0; const kinder = (L = e.children, ab = 0) => { for (const k of L) { const q = this.baue(k, x, y + h, b); h += q + (q ? ab : 0); } return h; };
    if (Array.isArray(e)) return e.reduce((s, k) => s + this.baue(k, x, y + s, b), 0);
    if (T === 'SVG' || T === 'svg') { const s = svgBild(e, () => { this.neu = true; }); if (s.img) { const w = Math.min(b, 760), hh = w * s.a; this.ops.push(['i', s.img, x + (b - w) / 2, y, w, hh, 's' + s.nr]); return hh + 8; } return 40; }
    if (T === 'CANVAS') { if (!e.width || !e.height || e.offsetParent === null && !e.slV) return 0; const a = e.height / e.width, w = Math.min(b, e.slZeiger ? b : 860), hh = w * a; if (e.slZeiger) this.treffer.push({ x: x + (b - w) / 2, y, w, h: hh, zeiger: e.slZeiger }); this.kasten(x, y, b, hh, 10, '#0e1113'); this.ops.push(['i', e, x + (b - w) / 2, y, w, hh, 'c' + (e.slV || 0)]); return hh + 12; }
    if (T === 'IMG') { if (!e.complete || !e.naturalWidth) return 0; const w = Math.min(b, 420), hh = w * e.naturalHeight / e.naturalWidth; this.ops.push(['i', e, x, y, w, hh, e.src.slice(-24)]); return hh + 10; }
    if (/^(STYLE|SCRIPT|TEXTAREA|SUMMARY)$/.test(T)) { if (T === 'SUMMARY') { const d = e.parentElement; const hh = Math.max(56, this.hoeheVon(laeufe(e), b - 60, 28) + 18); this.taste(x, y, b, hh, [[d.open ? '▾  ' : '▸  ', 0, true], ...laeufe(e)], { tu: { klick: () => { d.open = !d.open; } } }); return hh + 10; } return 0; }
    if (T === 'DETAILS' && !e.open) return this.baue(e.querySelector('summary'), x, y, b);
    if (C.contains('grp') || C.contains('chartbox')) { const n = this.ops.length; this.ops.push(null); const r = 18; let hh = 14; for (const k of e.children) hh += this.baue(k, x + r, y + hh, b - 2 * r); this.ops[n] = ['r', x, y, b, hh + 8, 16, F.karte, F.rand]; return hh + 22; }
    if (/^H[1-5]$/.test(T)) { let hh = this.text(laeufe(e), x, y, b, { gr: T === 'H4' || T === 'H5' ? 29 : 34, dick: 600, farbe: '#e9b48c' }); const led = e.querySelector('.led'); if (led) { this.ops.push(['r', x + b - 26, y + 10, 18, 18, 9, led.classList.contains('on') ? '#ff5a3c' : '#333c42']); } for (const k of e.querySelectorAll('.seg')) hh += this.baue(k, x, y + hh + 6, b); return hh + 8; }
    if (C.contains('ctl')) {
      const r = e.querySelector('input[type=range]'), s = e.querySelector('select');
      if (r) {
        const l = e.querySelector('label'), o = e.querySelector('output'), wO = this.breiteVon(o?.textContent || '', 32, 600), hh = this.text(laeufe(l), x, y, b - wO - 24, { gr: 28, farbe: F.leise }); if (o) this.ops.push(['t', o.textContent, x + b, y + 20, `600 32px ${SANS}`, F.text, 'right']);
        const yb = y + hh + 6, kn = 62, xb = x + kn + 26, wb = b - 2 * kn - 52, min = +r.min, max = +r.max, a = (+r.value - min) / (max - min || 1);
        const setz = v => { const st = +r.step || 1, n = Math.max(min, Math.min(max, Math.round((v - min) / st) * st + min)); r.value = n; r.dispatchEvent(new Event('input', { bubbles: true })); };
        const gross = Math.max(+r.step || 1, 0), schritt = d => ({ klick: () => setz(+r.value + d * gross), halten: n => setz(+r.value + d * gross * (n > 14 ? Math.max(1, Math.round((max - min) / gross / 60)) : 1)) });
        this.taste(x, yb, kn, kn, [['−', 0, true]], { gr: 40, tu: schritt(-1) }); this.taste(x + b - kn, yb, kn, kn, [['+', 0, true]], { gr: 40, tu: schritt(1) });
        this.kasten(xb, yb + kn / 2 - 5, wb, 10, 5, '#0a0d0f', F.rand); this.kasten(xb, yb + kn / 2 - 5, Math.max(10, wb * a), 10, 5, F.kupfer); this.ops.push(['r', xb + wb * a - 15, yb + kn / 2 - 15, 30, 30, 15, '#f0ece2']);
        this.treffer.push({ x: xb - 14, y: yb, w: wb + 28, h: kn, zieh: px => setz(min + Math.max(0, Math.min(1, (px - xb) / wb)) * (max - min)) }); return hh + 6 + kn + 16;
      }
      if (s) { const l = e.querySelector('label'), hh = l ? this.text(laeufe(l), x, y, b, { gr: 28, farbe: F.leise }) + 4 : 0; return hh + this.auswahl(s, x, y + hh, b) + 6; }
      return kinder(e.children, 2);
    }
    if (T === 'SELECT') return this.auswahl(e, x, y, b);
    if (C.contains('seg')) { const L = [...e.children].filter(k => !k.hidden).map(k => this.knopf(k)); L.fuellen = true; return this.reihe(x, y, b, L); }
    if (C.contains('chk')) { const i = e.querySelector('input'), L = laeufe(e), hh = Math.max(50, this.text(L, x + 62, y + 8, b - 62, { gr: 28 }) + 14); this.kasten(x + 4, y + 6, 40, 40, 9, i.checked ? F.kupfer : '#0e1113', F.rand); if (i.checked) this.ops.push(['t', '✓', x + 24, y + 28, `700 32px ${SANS}`, F.dunkel, 'center']); this.treffer.push({ x, y, w: b, h: hh, tu: { klick: () => i.click() } }); return hh + 8; }
    if (C.contains('dig')) { const s = e.querySelector('span'), v = e.querySelector('b'), rot = C.contains('red'); this.kasten(x, y, b, 58, 10, rot ? '#170c0b' : F.gruenG, rot ? '#3a1a17' : '#1d2a23'); this.text(laeufe(s), x + 14, y + 11, b * 0.6, { gr: 26, farbe: rot ? '#c98e86' : '#7ea592' }); const L = laeufe(v), n = this.ops.length, h0 = this.text(L, 0, y + 8, b, { gr: 32, farbe: rot ? F.rot : F.gruen, dick: 500 }); let r = 0; for (const o of this.ops.slice(n)) { this.c.font = o[4]; r = Math.max(r, o[2] + this.c.measureText(o[1]).width); } for (const o of this.ops.slice(n)) o[2] += x + b - 14 - r; void h0; return 68; }
    if (T === 'BUTTON') return this.reihe(x, y, b, [this.knopf(e)]);
    if (C.contains('bar') || C.contains('btns') || C.contains('toolbar')) { const L = [...e.children]; if (L.every(k => k.tagName === 'BUTTON' || k.hidden)) return this.reihe(x, y, b, L.filter(k => !k.hidden && !NICHT.test(k.textContent)).map(k => this.knopf(k))) + 2; return kinder(); }
    if (T === 'TABLE') return this.tabelle(e, x, y, b);
    if (T === 'LI') { this.ops.push(['t', e.parentElement.tagName === 'OL' ? [...e.parentElement.children].indexOf(e) + 1 + '.' : '•', x, y + 20, `600 28px ${SANS}`, F.kupfer, 'left']); return this.text(laeufe(e), x + 44, y, b - 44, { gr: 29 }) + 10; }
    if (e.querySelector?.('button,select,input,canvas,table,svg,ol,ul,p,h3,h4,h5,.dig,.grp,.tblwrap')) return kinder();
    const L = laeufe(e); if (!L.length || !L.some(q => q[0].trim())) return 0; return this.text(L, x, y, b, { gr: C.contains('muted') || C.contains('klein') ? 26 : 28, farbe: C.contains('muted') || C.contains('klein') ? F.leise : F.text }) + 10;
  }
  auswahl(s, x, y, b) {
    const o = s.options[s.selectedIndex], w = d => ({ klick: () => { let i = s.selectedIndex; do i = (i + d + s.options.length) % s.options.length; while (s.options[i].disabled); s.selectedIndex = i; s.dispatchEvent(new Event('change', { bubbles: true })); } }), aus = s.disabled, L = [[o?.textContent || '–', 0, false]], hh = Math.max(62, this.hoeheVon(L, b - 160, 28) + 18);
    this.taste(x, y, 62, hh, [['‹', 0, true]], { gr: 40, tu: w(-1), aus }); this.kasten(x + 70, y, b - 140, hh, 12, '#0e1113', F.rand); this.text(L, x + 80, y + (hh - this.hoeheVon(L, b - 160, 28)) / 2, b - 160, { gr: 28, mitte: true, farbe: aus ? '#6b7378' : s.classList.contains('gut') ? '#7fd6a0' : s.classList.contains('falsch') ? '#ff9a7a' : F.text }); this.taste(x + b - 62, y, 62, hh, [['›', 0, true]], { gr: 40, tu: w(1), aus });
    if (!aus) this.treffer.push({ x: x + 70, y, w: b - 140, h: hh, tu: w(1) }); return hh + 10;
  }
  tabelle(t, x, y, b) {
    let h = 0; if (t.querySelector('select,button:not(.del)')) { for (const r of t.querySelectorAll('tbody tr')) { if (r.hidden) continue; const kopf = t.tHead?.rows[0]?.children || []; [...r.children].forEach((z, i) => { const n = kopf[i]?.textContent.trim(); if (n && i && z.querySelector('select')) h += this.text([[n, 0, false]], x, y + h, b, { gr: 24, farbe: F.leise }) + 2; h += this.baue(z, x, y + h, b); }); this.kasten(x, y + h, b, 2, 0, F.rand); h += 12; } return h; }
    const R = [...t.querySelectorAll('tr')], n = Math.max(...R.map(r => r.children.length), 1), zeig = R.length > 13 ? [R[0], ...R.slice(-12)] : R, bs = Array.from({ length: n }, (_, i) => Math.max(...zeig.map(r => r.children[i] ? laengste(laeufe(r.children[i]), q => this.breiteVon(q, 25)) + 20 : 0))), s = bs.reduce((q, w) => q + w, 0) || 1, k = Math.min(1.6, b / s), gr = Math.min(25, 25 * k);
    for (const r of zeig) { let xx = x; [...r.children].forEach((z, i) => { const del = z.querySelector('.del'); if (del) this.taste(xx + 4, y + h + 2, Math.min(44, bs[i] * k), 38, [['×', 0, true]], { gr: 26, tu: { klick: () => del.click() } }); else this.text(laeufe(z), xx, y + h + 4, 9999, { gr, farbe: z.tagName === 'TH' ? F.leise : F.text }); xx += bs[i] * k; }); h += 44; this.kasten(x, y + h - 2, b, 1, 0, F.rand); }
    return h + 10;
  }

  // ---------- Zeichnen ----------
  male(zwang = false) {
    this.ops = []; this.treffer = []; const S = this.seiten.filter(s => s.inhalt()); if (this.seite >= S.length) this.seite = 0; const akt = S[this.seite]; this.aktiv = akt?.name;
    // Kopf: Titel und Reiter
    let y = 16; const kopfOps = []; this.text([[this.titel(), 0, true]], 24, y, W - 48, { gr: 32 }); y += 50; const bT = (W - 48 - (S.length - 1) * 10) / S.length; if (S.length > 1) { S.forEach((s, i) => this.taste(24 + i * (bT + 10), y, bT, 60, [[s.name, 0, false]], { an: i === this.seite, tu: { klick: () => { this.seite = i; this.rolle = 0; } } })); y += 72; } else y += 4;
    kopfOps.push(...this.ops); const kopfT = this.treffer; this.ops = []; this.treffer = []; const oben = y;
    let unten = this.H - 12; const fuss = this.fuss?.() || []; if (fuss.length) { const L = fuss.map(k => this.knopf(k)); L.fuellen = true; const h = this.reihe(24, 0, W - 48, L); unten = this.H - h - 8; for (const o of this.ops) verschiebe(o, unten + 4); for (const t of this.treffer) t.y += unten + 4; kopfOps.push(['r', 0, unten, W, 2, 0, F.rand], ...this.ops); kopfT.push(...this.treffer); this.ops = []; this.treffer = []; }
    // Inhalt mit Rollen
    let e = akt?.inhalt(); if (e && e.hidden) e = [...e.children]; // Reiter der Seite dürfen zu sein
    const hoch = this.baue(e, 24, 0, W - 84), sicht = unten - oben - 8, max = Math.max(0, hoch - sicht); this.rolle = Math.max(0, Math.min(max, this.rolle)); this.max = max; const dy = oben + 4 - this.rolle;
    for (const o of this.ops) if (o) verschiebe(o, dy); for (const t of this.treffer) { t.y += dy; const z = t.zieh; void z; } const inh = this.ops.filter(o => o && !(o.y1 < oben - 4 || o.y0 > unten + 4)); this.treffer = this.treffer.filter(t => t.y + t.h > oben && t.y < unten).concat(kopfT);
    if (max > 0) { const bh = sicht - 140, gh = Math.max(50, bh * sicht / hoch), x = W - 50, sk = d => ({ klick: () => { this.rolle += d * sicht * 0.6; } }); const n = this.treffer.length; this.ops = kopfOps; this.taste(x, oben, 40, 60, [['▲', 0, false]], { gr: 22, tu: sk(-1), aus: this.rolle <= 0 }); this.taste(x, unten - 68, 40, 60, [['▼', 0, false]], { gr: 22, tu: sk(1), aus: this.rolle >= max }); this.kasten(x + 12, oben + 68, 16, bh, 8, '#0e1113'); this.kasten(x + 12, oben + 68 + (bh - gh) * this.rolle / max, 16, gh, 8, F.rand); this.treffer.push({ x, y: oben + 66, w: 40, h: bh, zieh: (_, py) => { this.rolle = max * Math.max(0, Math.min(1, (py - oben - 68 - gh / 2) / (bh - gh))); } }); void n; }
    const sig = JSON.stringify([kopfOps, inh], (k, v) => v instanceof Element ? 0 : typeof v === 'number' ? Math.round(v * 10) / 10 : v); if (sig === this.sig && !zwang) return false; this.sig = sig;
    const c = this.c; c.setTransform(this.k, 0, 0, this.k, 0, 0); c.fillStyle = F.grund; c.fillRect(0, 0, W, this.H); c.save(); c.beginPath(); c.rect(0, oben, W, unten - oben); c.clip(); for (const o of inh) this.zeichne(o); c.restore(); for (const o of kopfOps) this.zeichne(o); this.tex.needsUpdate = true; return true;
  }
  zeichne(o) {
    const c = this.c; if (o[0] === 't') { c.font = o[4]; c.fillStyle = o[5]; c.textAlign = o[6]; c.textBaseline = 'middle'; c.fillText(o[1], o[2], o[3]); }
    else if (o[0] === 'r') { c.beginPath(); c.roundRect(o[1], o[2], o[3], o[4], Math.min(o[5], o[3] / 2, o[4] / 2)); if (o[6]) { c.fillStyle = o[6]; c.fill(); } if (o[7]) { c.strokeStyle = o[7]; c.lineWidth = 2; c.stroke(); } }
    else if (o[0] === 'i') { try { c.drawImage(o[1], o[2], o[3], o[4], o[5]); } catch { /* Bild noch nicht fertig */ } }
  }

  // ---------- Eingabe: uv der Tafelfläche ----------
  bei(uv) { const x = uv.x * W, y = (1 - uv.y) * this.H; let r = null; for (const t of this.treffer) if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) r = t; return { x, y, t: r }; }
  zeige(uv) { const { t } = uv ? this.bei(uv) : { t: null }; this.marke.visible = !!t && !t.zeiger; if (t) { const s = this.breite / W; this.marke.scale.set(t.w * s, t.h * s, 1); this.marke.position.set((t.x + t.w / 2) * s - this.breite / 2, this.hoehe / 2 - (t.y + t.h / 2) * s, 0.0012); } return t; }
  druck(uv) { const { x, y, t } = this.bei(uv); if (!t) return null; if (t.zeiger) t.zeiger('pointerdown', (x - t.x) / t.w, (y - t.y) / t.h); else if (t.zieh) t.zieh(x, y); else { t.tu.druck?.(); t.tu.klick?.(); } this.neu = true; return { t, n: 0 }; }
  halte(z, uv) { if (!z) return; if (z.t.zeiger && uv) { z.t.zeiger('pointermove', (uv.x * W - z.t.x) / z.t.w, ((1 - uv.y) * this.H - z.t.y) / z.t.h); return; } if (z.t.zieh && uv) { z.t.zieh(uv.x * W, (1 - uv.y) * this.H); this.neu = true; } }
  tick(z) { if (z?.t.tu?.halten && ++z.n > 5) { z.t.tu.halten(z.n); this.neu = true; } }
  los(z) { z?.t.zeiger?.('pointerup'); z?.t.tu?.los?.(); this.neu = true; }
}
function verschiebe(o, dy) { if (o[0] === 't') { o[3] += dy; o.y0 = o[3] - 30; o.y1 = o[3] + 30; } else if (o[0] === 'r') { o[2] += dy; o.y0 = o[2]; o.y1 = o[2] + o[4]; } else { o[3] += dy; o.y0 = o[3]; o.y1 = o[3] + o[5]; } }
const laengste = (L, m) => m(L.map(q => q[0]).join('').trim());
