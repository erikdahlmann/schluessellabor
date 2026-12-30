// ============================================================================
//  vr.js – VR-Ansicht der 3D-Versuche (WebXR). Wird nur geladen, wenn eine Brille da ist.
//  · zwei Hände mit Arm, die an echte Bedienteile greifen (Controller oder bloße Hände)
//  · Bedientafel links und Auswertung rechts neben der Person, nie vor dem Versuch
//  · Grafik nach Leistung der Brille (Stufen in brille.js), im Betrieb nachgestellt
//  · Versuch wechseln, ohne die Brille abzusetzen: der Bildgeber bleibt, nur die Szene wird getauscht
//
//  Greifpunkte: lab.griff({ art, obj, name, … }) in den Versuchen
//    art 'dreh'   Drehknopf:   an = Schieberegler, achse = lokale Achse (z), umfang = Drehwinkel für den ganzen Bereich
//    art 'schieb' verschieben: an = Schieberegler, achse = Richtung im Raum, jeM = Wertänderung je Meter
//    art 'taste'  antippen:    an = Knopf/Häkchen oder tu = () => {}, halten = an => {} für Taster
//    art 'wahl'   weiterschalten: an = Umschalter oder Auswahlfeld
//    art 'frei'   anfassen und bewegen: start(e), zug(e), los(e) mit e = { p, d, v, dt }
//    art 'nimm'   in die Hand nehmen: ziele = [{ p: () => Ort, r, name, tu }], kopie = true für Vorräte
//    dazu: wenn = () => bool, r = Greifradius, punkt = [x, y, z] lokal, hand = Haltung
// ============================================================================
import { VR, BRILLE, STUFEN, stufeVR } from './brille.js';
import { takt } from './takt.js';
import * as bild from './bild.js';
import { Tafel } from './vr-tafel.js';
import { baueHand, ausGelenken, HALTUNG } from './vr-hand.js';
import { loadThree } from './lab3d.js';
import { svgBild } from './foto.js';
import { el, button, segmented, selectBox, check, fmt } from './ui.js';
import { THEMEN, byId } from '../registry.js';
import { zu } from './griffe.js';

let Z = null, THREE = null;
const LAUF = 250; // ms zwischen zwei Tafel-Prüfungen, falls die Stufe nichts anderes sagt
const $ = s => document.querySelector(s), klemm = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- Bedienelemente der Seite ansprechen
const regler = c => { const i = c.input || c.querySelector('input[type=range]'); return { i, min: +i.min, max: +i.max, st: +i.step || 1, get: () => +i.value, set(v) { const n = klemm(Math.round((v - this.min) / this.st) * this.st + this.min, this.min, this.max), alt = +i.value; i.value = n; if (+i.value === alt) return false; i.dispatchEvent(new Event('input', { bubbles: true })); return true; } }; };
const schalter = c => c.matches?.('input,button') ? c : c.querySelector('input[type=checkbox],button');
const istRegler = c => !!(c.input || c.querySelector?.('input[type=range]'));
function stufe(c, d) { // Rastschalter: eine Stellung weiter, am Anschlag ist Schluss
  const s = c.select || c.querySelector('select'); if (s) { const n = s.selectedIndex + d; if (n < 0 || n >= s.options.length) return false; s.selectedIndex = n; s.dispatchEvent(new Event('change', { bubbles: true })); return true; }
  const B = [...c.querySelectorAll('button')], i = B.findIndex(b => b.classList.contains('on')) + d; if (i < 0 || i >= B.length) return false; B[i].click(); return true;
}
function wahl(c, d = 1) {
  const s = c.select || c.querySelector('select'); if (s) { if (!s.options.length) return; s.selectedIndex = (s.selectedIndex + d + s.options.length) % s.options.length; s.dispatchEvent(new Event('change', { bubbles: true })); return; }
  const B = [...c.querySelectorAll('button')].filter(b => !b.hidden && !b.disabled), i = B.findIndex(b => b.classList.contains('on')); B[(i + d + B.length) % B.length]?.click();
}
const wert = g => { const c = g.an; if (g.text) return g.text(); if (!c) return ''; if ((g.art === 'dreh' || g.art === 'schieb') && istRegler(c)) return c.querySelector?.('output')?.textContent || ''; if (g.art === 'wahl' || g.art === 'dreh') { const s = c.select || c.querySelector('select'); return s ? s.options[s.selectedIndex]?.textContent || '' : c.querySelector('button.on')?.textContent || ''; } const i = schalter(c); return i?.type === 'checkbox' ? (i.checked ? 'an' : 'aus') : ''; };

// ---------------------------------------------------------------- Start und Ende
export function meldung(t, ms = 3200) { if (Z?.zettel) { Z.zettel.zeige(t); Z.zettel.bis = performance.now() + Math.max(2600, ms); } }

export async function starte(buehne, zeig3d) {
  if (VR.an || Z) return; const st = STUFEN[stufeVR.wert];
  const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking', 'layers'] });
  try {
    ({ THREE } = await loadThree()); await zeig3d(); const lab = buehne.lab3d?.lab; if (!lab) throw new Error('Die 3D-Ansicht fehlt.');
    const R = lab.renderer; Z = { session, R, stufe: stufeVR.wert, start: performance.now(), n: 0, buehne, markieren: true, uhr: { n: 0, s: 0, warm: 0 } };
    Object.assign(VR, { an: true, renderer: R, modul: { fest, los, meldung } });
    Z.kamera = new THREE.PerspectiveCamera(60, 1, 0.03, 16); Z.rig = new THREE.Group(); Z.rig.add(Z.kamera); Z.welt = new THREE.Group(); Z.welt.userData.vrTeil = true; // Hände, Tafeln, Strahlen in Weltkoordinaten
    Z.leer = new THREE.Scene(); Z.leer.background = new THREE.Color(0x101416); Z.leer.add(new THREE.HemisphereLight(0xffffff, 0x443322, 2)); { const b = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.MeshBasicMaterial({ color: 0x1b2125 })); b.rotation.x = -Math.PI / 2; b.position.y = -0.9; Z.leer.add(b); }
    R.xr.enabled = true; R.xr.setReferenceSpaceType('local-floor'); R.xr.setFramebufferScaleFactor(st.bild); R.toneMapping = THREE.ACESFilmicToneMapping;
    const [re, li] = await Promise.all([baueHand(THREE, false, Z.stufe), baueHand(THREE, true, Z.stufe)]); Z.modelle = { right: re, left: li };
    ton(); baueZettel(); baueTafeln(); baueHaende(); fest(lab);
    R.xr.addEventListener('sessionend', ende); await R.xr.setSession(session); R.xr.setFoveation(st.fov);
    if (session.supportedFrameRates && session.updateTargetFrameRate) { const L = [...session.supportedFrameRates], z = L.filter(f => f <= st.hz).sort((a, b) => b - a)[0]; if (z) session.updateTargetFrameRate(z).catch(() => {}); }
    if (/[?&]debug/.test(location.search)) window.slVR = Z;
    R.setAnimationLoop(bildschritt);
  } catch (e) { console.error(e); try { await session.end(); } catch { /* schon zu Ende */ } if (Z) ende(); throw e; }
}
export const beende = () => Z?.session.end().catch(() => {});

function ende() {
  if (!Z) return; messWeg(); const z = Z, R = z.R; R.setAnimationLoop(null); R.xr.removeEventListener('sessionend', ende);
  for (const h of z.haende || []) lasse(h, true); if (z.lab) loesen(z.lab);
  z.tafeln?.forEach(t => t.weg()); z.modelle?.right.weg(); z.modelle?.left.weg();
  R.xr.enabled = false; Object.assign(VR, { an: false, renderer: null, modul: null }); Z = null;
  z.lab?.neuMass(); R.shadowMap.autoUpdate = true; VR.host?.nach();
}

// ---------------------------------------------------------------- Versuch einsetzen und herausnehmen
function fest(lab) {
  if (!Z) return; Z.lab = lab; Z.neu = 5; Z.uhr = { n: 0, s: 0, warm: 0 }; lab.nurVR.visible = true; lab.controls.enabled = false; lab.bank.u.slK.value = 0; if (Z.kopf) Z.kopf.t = -1;
  const p = Z.R; p.toneMapping = THREE.ACESFilmicToneMapping; schatten(); if (Z.menue) Z.menue.auswahl.set(aktId());
}
function loesen(lab) {
  lab.nurVR.visible = false; lab.controls.enabled = true; const g = lab.bank.gr; if (g.userData.alt) { g.position.copy(g.userData.alt.p); g.scale.copy(g.userData.alt.s); } if (Z.fluegel) { Z.fluegel.removeFromParent(); Z.fluegel = null; }
  bild.vrStoffe(THREE, lab.scene, false); Z.rig.removeFromParent(); Z.welt.removeFromParent();
}
function los(lab) { if (!Z || Z.lab !== lab) return; messWeg(); for (const h of Z.haende) { lasse(h, true); h.nah = h.fernziel = null; } Z.rig.removeFromParent(); Z.welt.removeFromParent(); Z.fluegel = null; Z.lab = null; Z.leer.add(Z.rig, Z.welt); }
const aktId = () => decodeURIComponent(location.hash.slice(1));

function schatten() { const s = STUFEN[Z.stufe], L = Z.lab; L.scene.traverse(o => { if (!o.isLight || !o.shadow) return; const m = Math.min(s.schatten, o === L.key ? 4096 : 1024); if (o.shadow.mapSize.x !== m) { o.shadow.mapSize.setScalar(m); o.shadow.map?.dispose(); o.shadow.map = null; } }); Z.R.shadowMap.autoUpdate = false; Z.R.shadowMap.needsUpdate = true; }

const box = () => new THREE.Box3();
function vermesse(lab) { // Ausdehnung des Aufbaus ohne Raum, Tisch und VR-Teile
  const B = box(), b = box(), aus = new Set([lab.bank.gr, lab.zimmer.mesh, Z.welt, Z.rig]);
  const geh = o => { if (aus.has(o) || !o.visible || o.isLight) return; if (o.isMesh && o.geometry?.attributes.position && !o.material.transparent) { o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (isFinite(b.min.x) && b.max.y > -0.02) B.union(b); } for (const k of o.children) geh(k); };
  lab.scene.updateMatrixWorld(true); geh(lab.scene); return B.isEmpty() ? new THREE.Box3(new THREE.Vector3(-0.3, 0, -0.2), new THREE.Vector3(0.3, 0.3, 0.2)) : B;
}
// Tisch so schieben, dass der Aufbau in Armreichweite steht; Person davor, Tafeln daneben
function aufstellen() {
  const lab = Z.lab, B = Z.mass = vermesse(lab), V = lab.vr, g = lab.bank.gr, d = lab.bank.d, vorn = Z.vorn = V.vorn ?? klemm(B.max.z + 0.05, 0.16, 0.6);
  if (!g.userData.alt) g.userData.alt = { p: g.position.clone(), s: g.scale.clone() };
  const tief = Math.min(d, vorn + 1.8); g.scale.z = g.userData.alt.s.z * tief / d; g.position.z = vorn - tief / 2;
  if (V.fluegel && !Z.fluegel) { const [x0, x1, z1] = V.fluegel, f = Z.fluegel = g.clone(); f.scale.set((x1 - x0) / lab.bank.w, 1, (z1 - vorn + 0.001) / d); f.position.set((x0 + x1) / 2, -0.0004, (vorn + z1) / 2); lab.scene.add(f); }
  Z.stand = { x: V.x ?? klemm((B.min.x + B.max.x) / 2, g.position.x - lab.bank.w / 2 + 0.3, g.position.x + lab.bank.w / 2 - 0.3), z: vorn + 0.17 };
  hinstellen(true);
}
function hinstellen(hoehe) {
  const kopf = V3().setFromMatrixPosition(Z.kamera.matrixWorld), eig = kopf.y - Z.rig.position.y; // Augenhöhe über dem echten Boden
  if (hoehe) { if (Z.tisch == null || Z.tischAuto) { Z.tischAuto = true; Z.tisch = klemm((eig > 0.5 ? eig : 1.6) - 0.68, 0.5, 0.95); } Z.rig.position.y = -Z.tisch; }
  const vorn = V3(0, 0, -1).transformDirection(Z.kamera.matrixWorld), gier = Math.atan2(-vorn.x, -vorn.z); drehe(kopf, -gier); Z.rig.position.x += Z.stand.x - kopf.x; Z.rig.position.z += Z.stand.z - kopf.z; Z.rig.updateMatrixWorld(true); tafelnStellen();
}
function drehe(um, a) { Z.rig.position.sub(um).applyAxisAngle(OBEN(), a).add(um); Z.rig.rotation.y += a; }
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); let _o = null; const OBEN = () => _o ||= V3(0, 1, 0);

// ---------------------------------------------------------------- Tafeln
function baueTafeln() {
  const k = Z.stufe > 0 ? 1 : 0.75, T = [];
  Z.menue = menue(); const doc = q => { const p = $(q); return p && p.childElementCount ? p : null; };
  const zwei = () => VR.host?.views['2d'] ? [messbild().cv, ...[...document.querySelectorAll('.lab .controls .grp')].filter(g => !g.closest('[hidden]') && [...g.querySelectorAll('.btn')].some(b => /übernehmen|aufnehmen|merken/.test(b.textContent)))] : null;
  const modell = () => { const L = [...document.querySelectorAll('.stage > .ov, .stage .view > .ov')].filter(o => !o.hidden && o.style.display !== 'none'); return L.length ? L : null; };
  T.push(new Tafel(THREE, { seiten: [{ name: 'Bedienen', inhalt: () => $('.lab .controls') }, { name: 'VR und Versuche', inhalt: () => Z.menue }], fuss: () => [...document.querySelectorAll('.vbar .seg:last-of-type button')], titel: () => $('.xhead h1')?.textContent || 'Versuch', schaerfe: k }));
  T.push(new Tafel(THREE, { seiten: [{ name: 'Auswertung', inhalt: () => doc('#pn-messwerte') }, { name: 'Messbild', inhalt: zwei }, { name: 'Anleitung', inhalt: () => doc('#pn-durchfuehrung') }, { name: 'Modellbild', inhalt: modell }], titel: () => 'Auswertung und Hilfe', schaerfe: k }));
  for (const t of T) { t.g.rotation.order = 'YXZ'; Z.welt.add(t.g); } Z.tafeln = T;
}
// links und rechts neben der Person, vor der Tischkante: der Versuch bleibt frei
function tafelnStellen() {
  const kopf = V3().setFromMatrixPosition(Z.kamera.matrixWorld), g = V3(0, 0, -1).transformDirection(Z.kamera.matrixWorld), gier = Math.atan2(-g.x, -g.z);
  const B = Z.mass;
  // breiter Aufbau: Tafel weiter zur Seite drehen, damit sie nicht über dem Tisch steht
  Z.tafeln.forEach((t, i) => { if (t.gehalten) return; const ext = B ? (i ? B.max.x - Z.stand.x : Z.stand.x - B.min.x) : 0, a = gier + (i ? -1 : 1) * (1.16 + 0.46 * klemm((ext - 0.36) / 0.12, 0, 1)), r = 0.66; t.g.position.set(kopf.x - Math.sin(a) * r, kopf.y - 0.33, kopf.z - Math.cos(a) * r); t.g.rotation.set(-0.36, a, 0); t.g.updateMatrixWorld(true); });
}
// 2D-Ansicht als Messbild: Sie läuft unsichtbar mit, ihr Bild steht auf der rechten Tafel, und Zeigen auf der Tafel
// wird als Zeigerereignis an sie weitergegeben. So lassen sich Marker und Cursor auch in VR ziehen.
function messbild() {
  if (Z.mess?.host === VR.host) return Z.mess; messWeg(); const host = VR.host, cv = document.createElement('canvas'); cv.width = 960; cv.height = 560; cv.slV = 1;
  const m = Z.mess = { host, cv, box: null, v: null, svg: null, zuletzt: 0, eilig: false, ziel: null, malt: false };
  const ohneFang = f => { const P = Element.prototype, a = P.setPointerCapture, b = P.releasePointerCapture; P.setPointerCapture = P.releasePointerCapture = () => {}; try { f(); } finally { P.setPointerCapture = a; P.releasePointerCapture = b; } };
  cv.slZeiger = (art, u, v) => {
    if (!m.svg) return; const r = m.svg.getBoundingClientRect(); if (u != null) { m.x = r.left + klemm(u, 0, 1) * r.width; m.y = r.top + klemm(v, 0, 1) * r.height; }
    if (art === 'pointerdown') m.ziel = document.elementsFromPoint(m.x, m.y).find(x => m.svg.contains(x)) || m.svg; if (!m.ziel) return;
    const q = { bubbles: true, cancelable: true, clientX: m.x, clientY: m.y, pointerId: 77, pointerType: 'touch', isPrimary: true, button: 0, buttons: art === 'pointerup' ? 0 : 1 };
    ohneFang(() => { m.ziel.dispatchEvent(new PointerEvent(art, q)); if (art === 'pointerup') { m.ziel.dispatchEvent(new MouseEvent('click', q)); m.ziel = null; } }); m.eilig = true;
  };
  m.tick = t => {
    if (!m.box) { m.box = el('div', { class: 'view vr-mess' }); host.stage.append(m.box); Promise.resolve(host.views['2d'](m.box, host.M)).then(v => { if (Z?.mess !== m) { v?.destroy?.(); return; } m.v = v; m.svg = m.box.querySelector('svg'); const w = m.svg?.viewBox.baseVal; if (w?.width) { cv.height = Math.round(cv.width * w.height / w.width); const b = Math.min(innerWidth, innerHeight * w.width / w.height, 1100); m.box.style.width = b + 'px'; m.box.style.height = b * w.height / w.width + 'px'; } v?.setModel?.(host.M.model); }).catch(e => console.error(e)); return; }
    if (!m.svg || m.malt || t - m.zuletzt < (m.eilig ? 160 : 700) * (Z.stufe ? 1 : 1.8)) return; m.zuletzt = t; m.eilig = !!m.ziel; m.malt = true; if (m.mod !== host.M.model) { m.mod = host.M.model; m.v?.setModel?.(m.mod); }
    svgBild(m.svg, cv.width).then(c => { const g = cv.getContext('2d'); g.fillStyle = '#0d1012'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(c, 0, 0, cv.width, cv.height); cv.slV++; if (Z) Z.tafeln[1].neu = true; }).catch(() => {}).finally(() => { m.malt = false; });
  };
  return m;
}
function messWeg() { const m = Z?.mess; if (!m) return; Z.mess = null; try { m.v?.destroy?.(); } catch (e) { console.error(e); } m.box?.remove(); }
function menue() {
  const V = THEMEN.flatMap(t => t.ids).map(byId).filter(e => e?.status === 'bereit'), weiter = d => { const i = V.findIndex(e => e.id === aktId()); location.hash = V[(i + d + V.length) % V.length].id; };
  const sel = selectBox({ label: 'Versuch', value: aktId(), options: V.map(e => ({ value: e.id, label: e.title })), onChange: () => {} }), info = el('p', { class: 'muted' }), n = d => { Z.tischAuto = false; Z.tisch = klemm(Z.tisch + d, 0.4, 1.2); Z.rig.position.y = -Z.tisch; Z.rig.updateMatrixWorld(true); tafelnStellen(); };
  const seg = segmented({ value: Z.stufe, options: STUFEN.map((s, i) => ({ value: i, label: s.name })), onChange: v => { setzeStufe(v); stufeVR.merke(v); meldung('Gemerkt. Die Bildschärfe ändert sich beim nächsten VR-Start.'); } });
  const m = el('div', {}, el('div', { class: 'grp' }, el('h4', {}, 'Anderer Versuch'), sel, el('div', { class: 'bar' }, button('Diesen Versuch öffnen', () => { if (sel.get() !== aktId()) location.hash = sel.get(); }, 'btn small primary')), el('div', { class: 'bar' }, button('‹ Voriger', () => weiter(-1)), button('Nächster ›', () => weiter(1)))),
    el('div', { class: 'grp' }, el('h4', {}, 'Platz am Tisch'), el('div', { class: 'bar' }, button('Neu davorstellen', () => { Z.tischAuto = true; hinstellen(true); }, 'btn small primary')), el('div', { class: 'bar' }, button('Tisch höher', () => n(0.04)), button('Tisch tiefer', () => n(-0.04))), check({ label: 'Griffstellen zeigen', checked: true, onChange: v => { Z.markieren = v; } })),
    el('div', { class: 'grp' }, el('h4', {}, 'Grafik'), info, seg),
    el('div', { class: 'grp' }, el('h4', {}, 'So geht es'), el('ul', {}, ['Mit der Hand an ein Bedienteil gehen, bis ein Ring erscheint. Zeigefingertaste oder Greiftaste halten: festhalten.', 'Drehknopf: festhalten und die Hand drehen. Mit dem Stick geht es fein.', 'Schalter und Taster: mit dem Zeigefinger antippen.', 'Weit weg: mit dem Strahl zielen und die Zeigefingertaste drücken.', 'Linker Stick: gehen. Rechter Stick: drehen.', 'Marker und Cursor: auf der rechten Tafel die Seite „Messbild“ öffnen und dort ziehen.', 'Tafel verschieben: am orangen Griff unten festhalten.', 'Taste A oder X: neu davorstellen. Taste B oder Y: Modell ein und aus.'].map(t => el('li', {}, t)))),
    el('div', { class: 'bar' }, button('VR beenden', () => beende())));
  m.auswahl = sel; m.zeig = () => { seg.set(Z.stufe); info.textContent = `Erkannt: ${BRILLE.name}. ${Z.hz ? 'Zurzeit ' + Math.round(Z.hz) + ' Bilder je Sekunde.' : ''}`; }; m.zeig(); return m;
}

// kurze Meldung im Blickfeld, unterhalb der Mitte
function baueZettel() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 200; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.098), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); m.renderOrder = 90; m.visible = false; Z.welt.add(m);
  Z.zettel = { m, bis: 0, zeige(s) { g.clearRect(0, 0, 1024, 200); g.fillStyle = 'rgba(16,20,22,.93)'; g.strokeStyle = '#d47f45'; g.lineWidth = 3; g.beginPath(); g.roundRect(3, 3, 1018, 194, 22); g.fill(); g.stroke(); g.fillStyle = '#ece6dc'; g.font = '500 34px "IBM Plex Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = []; let z = ''; for (const w of String(s).split(' ')) { if (g.measureText(z + w).width > 950 && z) { L.push(z.trim()); z = ''; } z += w + ' '; } L.push(z.trim()); const l = L.slice(0, 4); l.forEach((q, i) => g.fillText(q, 512, 100 + (i - (l.length - 1) / 2) * 43)); t.needsUpdate = true; m.visible = true;
    const K = Z.kamera.matrixWorld, p = V3().setFromMatrixPosition(K), d = V3(0, 0, -1).transformDirection(K); d.y = 0; d.normalize(); m.position.copy(p).addScaledVector(d, 0.75); m.position.y = p.y - 0.02; m.lookAt(p); } };
}

// ---------------------------------------------------------------- Töne
let ac = null; const ton = () => { try { ac ||= new AudioContext(); ac.resume(); } catch { /* ohne Ton */ } };
function klick(f = 1900, l = 0.05, d = 0.018) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + d); g.gain.setValueAtTime(l, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.01); }
function puls(h, st, ms) { try { const a = h.src?.gamepad?.hapticActuators?.[0]; if (a?.pulse) a.pulse(st, ms); else h.src?.gamepad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: st, weakMagnitude: st }); } catch { /* ohne Vibration */ } }

// ---------------------------------------------------------------- Hände
function baueHaende() {
  const lg = new THREE.CylinderGeometry(0.0011, 0.0011, 1, 6); lg.rotateX(Math.PI / 2); lg.translate(0, 0, -0.5);
  Z.haende = [0, 1].map(i => {
    const c = Z.R.xr.getController(i), gr = Z.R.xr.getControllerGrip(i), xh = Z.R.xr.getHand(i); Z.rig.add(c, gr, xh);
    const strahl = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: 0xffc79c, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false })), punkt = new THREE.Mesh(new THREE.SphereGeometry(0.004, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); strahl.visible = punkt.visible = false; strahl.renderOrder = 60; Z.welt.add(strahl, punkt);
    const h = { i, c, gr, xh, strahl, punkt, src: null, m: null, p: V3(), q: new THREE.Quaternion(), pAlt: V3(), v: V3(), g: null, nah: null, fernziel: null, snap: 0, tz: null, tipp: null, sperre: 0, gelenk: [...HALTUNG.locker], tick: 0 };
    const an = e => { h.src = e.data; const seite = e.data.handedness === 'left' ? 'left' : e.data.handedness === 'right' ? 'right' : i ? 'left' : 'right'; if (e.data.targetRayMode !== 'transient-pointer' && e.data.targetRayMode !== 'gaze') { h.m = Z.modelle[seite]; Z.welt.add(h.m.g, h.m.arm); } h.seite = seite; };
    const aus = () => { lasse(h); h.m?.g.removeFromParent(); h.m?.arm.removeFromParent(); h.m = h.src = h.nah = h.fernziel = null; strahl.visible = punkt.visible = false; };
    c.addEventListener('connected', an); c.addEventListener('disconnected', aus);
    c.addEventListener('selectstart', () => druecke(h, 'zeig')); c.addEventListener('selectend', () => loslassen(h, 'zeig')); c.addEventListener('squeezestart', () => druecke(h, 'greif')); c.addEventListener('squeezeend', () => loslassen(h, 'greif')); return h;
  });
  // Ringe an den Griffstellen und Schild über dem Ziel
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(32, 32, 26, 0, 7); x.stroke(); const t = new THREE.CanvasTexture(c);
  Z.ringe = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: 0xffa566, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.visible = false; s.renderOrder = 55; Z.welt.add(s); return s; });
  const sc = document.createElement('canvas'); sc.width = 768; sc.height = 96; const sg = sc.getContext('2d'), st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); sp.scale.set(0.24, 0.03, 1); sp.visible = false; sp.renderOrder = 56; Z.welt.add(sp);
  Z.schild = { s: sp, t: '', setze(txt) { if (txt === this.t) return; this.t = txt; sg.clearRect(0, 0, 768, 96); let gr = 46; do { sg.font = `600 ${gr}px "IBM Plex Sans", sans-serif`; gr -= 2; } while (sg.measureText(txt).width > 720); const w = sg.measureText(txt).width + 40; sg.fillStyle = 'rgba(16,20,22,.88)'; sg.beginPath(); sg.roundRect(384 - w / 2, 8, w, 80, 18); sg.fill(); sg.fillStyle = '#ece6dc'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText(txt, 384, 50); st.needsUpdate = true; } };
}
const _a = {}, tmp = n => _a[n] ||= V3();
function ort(g, aus) { aus.set(...(g.punkt || [0, 0, 0])); return g.obj ? aus.applyMatrix4(g.obj.matrixWorld) : aus; }
const sichtbar = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const bereit = g => (g.wenn ? g.wenn() : true) && (!g.obj || g.immer || sichtbar(g.obj)) && !(g.an && !g.auch && zu(g.an));

function handpose(h, dt) {
  const M = h.m; if (!M) return; h.pAlt.copy(h.p);
  if (h.src.hand) { // bloße Hände: Lage aus Handgelenk und Knöcheln, Beugung geschätzt
    const j = h.xh.joints, w = j['wrist'], mi = j['middle-finger-phalanx-proximal'], ze = j['index-finger-phalanx-proximal'], kl = j['pinky-finger-phalanx-proximal']; h.da = !!(w?.visible && mi && ze && kl); if (!h.da) { M.g.visible = M.arm.visible = false; return; }
    const W = tmp('w').copy(w.position), f = tmp('f').copy(mi.position).sub(W).normalize(), t = tmp('t').copy(ze.position).sub(kl.position); t.addScaledVector(f, -t.dot(f)).normalize(); const li = h.seite === 'left', x = tmp('x').crossVectors(f, t), m = new THREE.Matrix4(); // x: Handrücken der rechten, Handfläche der linken Hand
    m.makeBasis(x, tmp('y').copy(f).negate(), tmp('z').copy(t).negate()); h.q.setFromRotationMatrix(m); h.p.copy(W).addScaledVector(f, 0.078).addScaledVector(x, li ? 0.026 : -0.026); h.p.applyMatrix4(Z.rig.matrixWorld); h.q.premultiply(Z.rig.quaternion); ausGelenken(THREE, j, h.gelenk);
  } else { h.da = h.gr.visible !== false; h.gr.matrixWorld.decompose(h.p, h.q, tmp('s')); }
  M.g.visible = M.arm.visible = h.da; h.v.lerp(tmp('dv').copy(h.p).sub(h.pAlt).divideScalar(Math.max(dt, 0.004)), 0.4);
}
const taste = (h, i) => h.src?.gamepad?.buttons?.[i]?.value ?? 0;

function handschritt(h, dt) {
  const M = h.m, G = Z.lab ? Z.lab.griffe : []; handpose(h, dt); h.nah = null; h.fernziel = null; h.tafel = null;
  h.c.updateMatrixWorld(); const O = tmp('O' + h.i).setFromMatrixPosition(h.c.matrixWorld), D = tmp('D' + h.i).set(0, 0, -1).transformDirection(h.c.matrixWorld), strahlDa = h.src && (h.src.targetRayMode === 'tracked-pointer' || h.c.visible);
  // Tafeln: Zielstrahl oder Fingerspitze
  let weit = 9; const spitze = tmp('sp' + h.i); if (M && h.da) { spitze.copy(M.punkte.zeig).applyQuaternion(h.q).add(h.p); if (h.src.hand) { const s = h.xh.joints['index-finger-tip']; if (s?.visible) spitze.setFromMatrixPosition(s.matrixWorld); } }
  for (const t of Z.tafeln) { const l = tmp('l').copy(O), r = tmp('r').copy(O).add(D); t.g.worldToLocal(l); t.g.worldToLocal(r).sub(l);
    if (strahlDa && !h.g && r.z < -1e-3 && l.z > 0) { const s = -l.z / r.z, x = l.x + r.x * s, y = l.y + r.y * s; if (Math.abs(x) <= t.breite / 2 && Math.abs(y) <= t.hoehe / 2 && s < weit) { weit = s; h.tafel = { t, uv: { x: x / t.breite + 0.5, y: y / t.hoehe + 0.5 }, s }; } }
    if (M && h.da && !h.g) { const f = tmp('fi').copy(spitze); t.g.worldToLocal(f); const drin = Math.abs(f.x) < t.breite / 2 && Math.abs(f.y) < t.hoehe / 2 && f.z < 0.07 && f.z > -0.05; if (drin) { h.finger = { t, uv: { x: f.x / t.breite + 0.5, y: f.y / t.hoehe + 0.5 }, z: f.z }; h.tafel = { ...h.finger, s: 0, nah: true }; } else if (h.finger?.t === t) h.finger = null; } }
  if (h.finger) { if (!h.fingerZu && h.finger.z < 0.004) { h.fingerZu = h.finger.t.druck(h.finger.uv); h.fingerT = h.finger.t; if (h.fingerZu) { puls(h, 0.5, 18); klick(); } h.fingerDrin = true; } else if (h.fingerZu) h.finger.t.halte(h.fingerZu, h.finger.uv); if (h.finger.z > 0.014 && h.fingerDrin) { h.fingerT.los(h.fingerZu); h.fingerZu = null; h.fingerDrin = false; } } else if (h.fingerDrin) { h.fingerT.los(h.fingerZu); h.fingerZu = null; h.fingerDrin = false; }
  if (h.tz && h.tafel?.t === h.tz.t) h.tz.t.halte(h.tz.z, h.tafel.uv);
  if (h.haelt) { return bewegeTafel(h); }
  // Griff in der Nähe
  if (!h.g && M && h.da && !h.finger) {
    const zw = tmp('zw').copy(M.punkte.zwick).applyQuaternion(h.q).add(h.p); let best = 0.045; for (const g of G) { if (!bereit(g) || g.halter) continue; const p = ort(g, tmp('gp')), d = Math.min(p.distanceTo(zw), p.distanceTo(spitze), p.distanceTo(h.p) - 0.015) - (g.r || 0.012); if (d < best) { best = d; h.nah = g; h.nahD = d; } }
    for (const t of Z.tafeln) { const p = tmp('gp').setFromMatrixPosition(t.griff.matrixWorld); if (Math.min(p.distanceTo(zw), p.distanceTo(h.p)) < 0.07) h.nahTafel = t; else if (h.nahTafel === t) h.nahTafel = null; }
    // Antippen mit der Fingerspitze
    const g = h.nah; if (g && (g.art === 'taste' || g.art === 'wahl')) { const d = ort(g, tmp('gp')).distanceTo(spitze) - (g.r || 0.012); if (!h.tipp && d < 0.005 && performance.now() > h.sperre) { h.tipp = g; ausloesen(h, g); g.halten?.(true); } }
    if (h.tipp) { const d = ort(h.tipp, tmp('gp')).distanceTo(spitze) - (h.tipp.r || 0.012); if (d > 0.016) { h.tipp.halten?.(false); h.tipp = null; h.sperre = performance.now() + 220; } }
    if (h.nah !== h.nahAlt) { h.nahAlt = h.nah; if (h.nah) puls(h, 0.18, 14); }
  }
  // Fernbedienung mit dem Strahl
  if (!h.g && !h.nah && !h.tafel && strahlDa) { let b = 1; for (const g of G) { if (!bereit(g) || g.halter || g.nurNah) continue; const p = ort(g, tmp('gp')).sub(O), s = p.dot(D); if (s < 0.1 || s > 4) continue; const w = Math.sqrt(Math.max(0, p.lengthSq() - s * s)) - (g.r || 0.012) * 0.6, m = w / (0.012 + 0.016 * s); if (m < b) { b = m; h.fernziel = g; weit = s; } } }
  if (h.g) halteGriff(h, dt);
  // Strahl zeichnen
  const zielt = h.tafel && !h.tafel.nah || h.fernziel || h.g && h.fern, zeig = strahlDa && !h.nah && !(h.g && !h.fern) && !h.finger; h.strahl.visible = !!zeig; if (zeig) { const L = h.g && h.fern ? ort(h.g, tmp('gp')).distanceTo(O) : zielt ? Math.min(weit, 5) : 0.35; h.strahl.position.copy(O); h.c.getWorldQuaternion(h.strahl.quaternion); h.strahl.scale.set(1, 1, L); h.strahl.material.opacity = zielt ? 0.6 : 0.16; } h.punkt.visible = !!(zeig && zielt); if (h.punkt.visible) h.punkt.position.copy(O).addScaledVector(D, h.strahl.scale.z);
  if (!M || !h.da) return;
  // Haltung und Lage des Handmodells
  const g = h.g && !h.fern ? h.g : null, n = h.nah, art = g || n; let halt;
  if (g) halt = g.hand || ({ dreh: 'zwick', schieb: 'zwick', frei: 'faust', nimm: 'zwick' })[g.art] || 'zeig'; else if (h.finger || h.tipp || (n && (n.art === 'taste' || n.art === 'wahl'))) halt = 'zeig'; else if (n || h.nahTafel) halt = 'halb';
  if (h.src.hand && !g) M.haltung(h.gelenk); else if (halt) M.haltung(halt); else { const t = taste(h, 0), s = taste(h, 1), L = HALTUNG.locker, F = HALTUNG.faust; M.haltung([L[0] + (F[0] - L[0]) * Math.max(s, t * 0.5), L[1] + (F[1] - L[1]) * Math.max(s, t * 0.5), L[2] + (F[2] - L[2]) * t, ...[3, 4, 5, 6].map(i => L[i] + (F[i] - L[i]) * s)]); } void art;
  M.schritt(dt); const an = g && g.art !== 'nimm' && g.art !== 'taste' && g.art !== 'wahl'; h.snap += ((an ? 1 : 0) - h.snap) * (1 - Math.exp(-dt * 18)); M.g.quaternion.copy(h.q); M.g.position.copy(h.p);
  if (h.snap > 0.01) { if (an) { h.snapP ||= V3(); h.snapP.copy(ort(g, tmp('gp'))).sub(tmp('ko').copy(M.punkte[halt] || M.punkte.zwick).applyQuaternion(h.q)); h.snapD = h.snapP.clone().sub(h.p); } if (h.snapD) M.g.position.addScaledVector(h.snapD, h.snap); }
  const K = Z.kamera.matrixWorld, li = h.seite === 'left', ko = tmp('ko2').setFromMatrixPosition(K), re = tmp('re').set(1, 0, 0).applyAxisAngle(OBEN(), Z.koerper || 0), sch = tmp('sch').copy(ko).addScaledVector(re, li ? -0.19 : 0.19); sch.y -= 0.24; sch.addScaledVector(tmp('hi').set(0, 0, 1).applyAxisAngle(OBEN(), Z.koerper || 0), 0.06); M.armZu(sch, re.multiplyScalar(li ? -1 : 1));
}

// ---------------------------------------------------------------- Greifen
function ausloesen(h, g) {
  g.tief = performance.now() + 160;  puls(h, 0.7, 28); klick(1300, 0.09, 0.03); if (g.tu) g.tu(); else if (g.art === 'wahl') wahl(g.an); else if (g.an) schalter(g.an)?.click(); Z.tafeln.forEach(t => { t.neu = true; });
}
function kontakt(h, aus) { if (!h.m || h.fern) { h.gr.getWorldPosition(aus); if (!h.m || h.src?.targetRayMode !== 'tracked-pointer') h.c.getWorldPosition(aus); return aus; } return aus.copy(h.m.punkte[h.g?.art === 'frei' && (h.g.hand || 'faust') === 'faust' ? 'faust' : 'zwick']).applyQuaternion(h.q).add(h.p); }
function druecke(h, womit) {
  ton(); if (!Z?.lab || h.g || h.haelt) return; if (!h.m) handschritt(h, 0.014); // Blick und Fingertipp (Vision Pro): Strahl gibt es erst jetzt
  if (h.nahTafel || (womit === 'greif' && h.tafel && !h.tafel.nah)) { const t = h.nahTafel || h.tafel.t; h.haelt = t; t.gehalten = true; const M = tmp4(h); h.rel = M.invert().multiply(t.g.matrixWorld); h.womit = womit; puls(h, 0.5, 25); return; }
  if (h.nah) return greife(h, h.nah, false, womit);
  if (h.tafel && womit === 'zeig') { const z = h.tafel.t.druck(h.tafel.uv); if (z) { h.tz = { t: h.tafel.t, z }; puls(h, 0.5, 18); klick(); } return; }
  if (h.fernziel) greife(h, h.fernziel, true, womit);
}
const tmp4 = h => { const m = new THREE.Matrix4(); return h.m ? m.compose(h.p, h.q, V3(1, 1, 1)) : m.copy(h.c.matrixWorld); };
function bewegeTafel(h) { const t = h.haelt, m = tmp4(h).multiply(h.rel); m.decompose(t.g.position, t.g.quaternion, tmp('s')); if (h.m && h.da) { h.m.g.position.copy(h.p); h.m.g.quaternion.copy(h.q); h.m.haltung('faust'); h.m.schritt(0.014); } h.strahl.visible = h.punkt.visible = false; }
function loslassen(h, womit) {
  if (h.haelt && h.womit === womit) { h.haelt.gehalten = false; h.haelt = null; return; } if (h.tz && womit === 'zeig') { h.tz.t.los(h.tz.z); h.tz = null; return; } if (h.g && h.womit === womit) lasse(h);
}
function greife(h, g, fern, womit) {
  h.fern = fern; h.womit = womit;
  if (g.art === 'taste' || g.art === 'wahl') { if (performance.now() < h.sperre) return; h.g = g; g.halter = h; ausloesen(h, g); g.halten?.(true); h.sperre = performance.now() + 200; return; }
  h.g = g; g.halter = h; h.dq = quat(h).clone(); h.w = 0; h.k0 = kontakt(h, V3()); h.fein = 0; puls(h, 0.5, 25); klick(700, 0.05, 0.03);
  const e = { p: h.k0.clone(), d: V3(), v: V3(), dt: 0, fern };
  if (g.art === 'nimm') { const o = g.obj; o.updateMatrixWorld(true); h.ding = g.kopie ? kopiere(g.muster || o, o) : o; h.heim = { p: o.position.clone(), q: o.quaternion.clone() }; h.rel = new THREE.Matrix4().copy(halter4(h)).invert().multiply(o.matrixWorld); const q0 = V3(), qq = new THREE.Quaternion(), qs = V3(); h.rel.decompose(q0, qq, qs); h.rq = qq; h.rs = qs; h.rp = q0; if (g.punkt) h.rp0 = V3(...g.punkt).multiply(qs).applyQuaternion(qq).negate(); else h.rp0 = V3(); h.t = 0; }
  g.start?.(e); if (g.an && istRegler(g.an)) h.v0 = regler(g.an).get(); h.rast = 0; h.r0 = g.obj?.rotation.z; // erst jetzt: start() darf den Modus wechseln
}
const quat = h => h.m && !h.fern ? h.q : h.gr.matrixWorld && h.m ? h.q : h.c.getWorldQuaternion(new THREE.Quaternion());
const halter4 = h => { const m = new THREE.Matrix4(); return m.compose(kontakt(h, V3()), quat(h), V3(1, 1, 1)); };
function kopiere(m, o) { const k = m.clone(true); k.visible = true; o.matrixWorld.decompose(k.position, k.quaternion, k.scale); k.traverse(x => { x.userData = { ...x.userData, slSchatten: true }; }); Z.welt.add(k); return k; }

function halteGriff(h, dt) {
  const g = h.g; if (!bereit(g) && g.art !== 'nimm') return lasse(h); const k = kontakt(h, tmp('ko3')), d = tmp('d3').copy(k).sub(h.k0), q = quat(h);
  if (g.art === 'taste' || g.art === 'wahl') return;
  if (g.art === 'dreh' && !istRegler(g.an)) { // Rastschalter
    const a = tmp('ax').set(...(g.achse || [0, 0, 1])).transformDirection(g.obj.parent.matrixWorld), r = new THREE.Quaternion().copy(q).multiply(h.dq.clone().invert()); let w = 2 * Math.atan2(r.x * a.x + r.y * a.y + r.z * a.z, r.w); if (w > Math.PI) w -= 2 * Math.PI; if (w < -Math.PI) w += 2 * Math.PI; h.w += w; h.dq.copy(q); g.obj.rotation.z = h.r0 + h.w * 1.5;
    const n = Math.trunc(-h.w * (g.sinn || 1) / 0.3); if (n !== h.rast) { if (stufe(g.an, Math.sign(n - h.rast))) { puls(h, 0.7, 22); klick(1500, 0.08, 0.025); } h.rast += Math.sign(n - h.rast); Z.tafeln[0].neu = true; }
  } else if (g.an && (g.art === 'dreh' || g.art === 'schieb')) {
    const R = regler(g.an), sp = R.max - R.min; let v;
    const st = h.src?.gamepad?.axes, y = st ? (Math.abs(st[3] ?? 0) > Math.abs(st[2] ?? 0) ? -(st[3] ?? 0) : (st[2] ?? 0)) : 0; if (Math.abs(y) > 0.25) { h.feinZ = (h.feinZ || 0) + dt * (Math.abs(y) > 0.9 ? 24 : 7) * Math.sign(y); const n = Math.trunc(h.feinZ); h.feinZ -= n; h.fein += n * R.st; }
    if (g.art === 'dreh') { const a = tmp('ax').set(...(g.achse || [0, 0, 1])).transformDirection(g.obj.matrixWorld), r = new THREE.Quaternion().copy(q).multiply(h.dq.clone().invert()); let w = 2 * Math.atan2(r.x * a.x + r.y * a.y + r.z * a.z, r.w); if (w > Math.PI) w -= 2 * Math.PI; if (w < -Math.PI) w += 2 * Math.PI; h.w += w; h.dq.copy(q); v = h.v0 - h.w * (g.sinn || 1) * (g.kraft || 1.7) / (g.umfang || 4.8) * sp + h.fein; }
    else { const a = tmp('ax').set(...(typeof g.achse === 'function' ? g.achse() : g.achse || [1, 0, 0])); v = h.v0 + d.dot(a) * (g.jeM || sp / 0.3) + h.fein; }
    const ueber = klemm(v, R.min, R.max); if (ueber !== v) { h.v0 += ueber - v; } if (R.set(v)) { const n = performance.now(); if (n - h.tick > 28) { h.tick = n; puls(h, 0.28, 10); if (sp / R.st < 80 || n - (h.kl || 0) > 70) { h.kl = n; klick(2300, 0.025, 0.012); } } Z.tafeln[0].neu = true; }
  } else if (g.art === 'frei') g.zug?.({ p: k, d, v: h.v, dt, q, fern: h.fern });
  else if (g.art === 'nimm') {
    h.t = Math.min(1, h.t + dt * 7); const o = h.ding, wq = q.clone().multiply(h.rq), wp = k.clone().add(tmp('a1').copy(h.rp).lerp(h.rp0, h.t).applyQuaternion(q)); if (g.lage) { const z = g.lage(q); wq.slerp(z, h.t); wp.copy(k); if (g.punkt) wp.sub(V3(...g.punkt).applyQuaternion(wq)); }
    const m = new THREE.Matrix4().compose(wp, wq, V3(1, 1, 1)); if (o.parent) m.premultiply(tmp5().copy(o.parent.matrixWorld).invert()); m.decompose(o.position, o.quaternion, tmp('s')); o.updateMatrixWorld(true); const s = V3(...(g.spitze || g.punkt || [0, 0, 0])).applyMatrix4(o.matrixWorld); h.zielP = s; if (g.bei?.(s, h.fern)) { puls(h, 0.7, 35); klick(1100, 0.06, 0.03); }
  }
  if (!h.fern && g.art !== 'nimm' && h.m && ort(g, tmp('gp')).distanceTo(k) > 0.38) lasse(h);
}
const tmp5 = () => new THREE.Matrix4();
function zielBei(g, p) { let b = null, bd = 1; for (const z of g.ziele || []) { if (z.wenn && !z.wenn()) continue; const d = z.p().distanceTo(p) / (z.r || 0.06); if (d < bd) { bd = d; b = z; } } return b; }
function lasse(h, hart = false) {
  if (h.tipp) { h.tipp.halten?.(false); h.tipp = null; } const g = h.g; if (!g) return; h.g = null; g.halter = null; g.halten?.(false);
  if (g.art === 'nimm') { const z = hart ? null : zielBei(g, h.zielP || V3(9, 9, 9)), o = h.ding; if (z) { z.tu(); puls(h, 0.8, 40); klick(900, 0.1, 0.05); } else if (!hart && h.zielP) g.daneben?.(h.zielP); if (g.kopie) { Z.welt.remove(o); } else if (!g.ohneHeim) { Z.heim ||= []; if (hart) { o.position.copy(h.heim.p); o.quaternion.copy(h.heim.q); } else Z.heim.push({ o, a: o.position.clone(), qa: o.quaternion.clone(), ...h.heim, t: 0 }); } g.fertig?.(); }
  if (!hart) puls(h, 0.2, 14); g.los?.({ p: kontakt(h, V3()), v: h.v.clone(), fern: h.fern }); Z.tafeln?.forEach(t => { t.neu = true; });
}

// Ringe an allen Griffstellen in der Nähe der Hände, Schild am nächsten Ziel
function markiere() {
  const G = Z.lab.griffe, P = Z.haende.filter(h => h.m && h.da).map(h => h.p), L = []; let ziel = null;
  for (const h of Z.haende) if (h.g || h.nah || h.fernziel) ziel = h.g && h.g.art !== 'nimm' ? h.g : h.g ? ziel : h.nah || h.fernziel || ziel;
  for (const h of Z.haende) if (h.g?.art === 'nimm') { const zb = zielBei(h.g, h.zielP || V3(9, 9, 9)); for (const z of h.g.ziele || []) if (!z.wenn || z.wenn()) L.push({ p: z.p(), r: Math.min(0.05, z.r || 0.05), a: 0.9, f: z === zb ? 0x7fff9c : 0x86dcff }); if (zb || !ziel) { const z = zb || h.g.ziele?.find(z => !z.wenn || z.wenn()); if (z) Z.schild.pos = [zb ? z.text || `${z.name || 'Hier'}: loslassen` : `Hierhin: ${z.name || ''}`, z.p()]; } }
  if (Z.markieren) for (const g of G) { if (!bereit(g) || g.halter) continue; const p = ort(g, V3()); let d = 9; for (const q of P) d = Math.min(d, p.distanceTo(q)); const a = g === ziel ? 1 : klemm((0.42 - d) / 0.25, 0, 0.55); if (a > 0.02) L.push({ p, r: Math.max(0.012, (g.r || 0.012) * 1.25), a, f: g === ziel ? 0xffffff : 0xffa566 }); }
  L.sort((a, b) => b.a - a.a); Z.ringe.forEach((s, i) => { const x = L[i]; s.visible = !!x; if (x) { s.position.copy(x.p); s.scale.setScalar(x.r * 2.4); s.material.opacity = x.a * 0.8; s.material.color.set(x.f); } });
  const S = Z.schild; if (ziel) { const w = wert(ziel); S.setze(ziel.name + (w ? ': ' + w : '')); S.pos = null; S.s.visible = true; ort(ziel, S.s.position); S.s.position.y += Math.max(0.035, (ziel.r || 0.012) + 0.03); } else if (S.pos) { S.setze(S.pos[0]); S.s.visible = true; S.s.position.copy(S.pos[1]); S.s.position.y += 0.075; S.pos = null; } else S.s.visible = false;
}

// ---------------------------------------------------------------- Gehen und Drehen (Sticks)
function bewegen(dt) {
  for (const h of Z.haende) { const gp = h.src?.gamepad, ax = gp?.axes; if (!gp) continue;
    const a = gp.buttons[4]?.pressed, b = gp.buttons[5]?.pressed; if (a && !h.aWar) { Z.tischAuto = true; hinstellen(true); puls(h, 0.4, 20); } if (b && !h.bWar) { const B = [...document.querySelectorAll('.vbar .seg:last-of-type button')]; B.find(x => !x.classList.contains('on'))?.click(); Z.tafeln.forEach(t => { t.neu = true; }); puls(h, 0.4, 20); } h.aWar = a; h.bWar = b;
    if (!ax || h.g && !h.fern && h.g.an) continue; const x = ax[2] || 0, y = ax[3] || 0;
    if (h.tafel && Math.abs(y) > 0.2) { h.tafel.t.rolle += y * dt * 900; h.tafel.t.neu = true; continue; } if (h.g) continue;
    if (h.seite === 'left') { if (Math.hypot(x, y) > 0.2) { const f = V3(0, 0, -1).transformDirection(Z.kamera.matrixWorld); f.y = 0; f.normalize(); const r = V3(-f.z, 0, f.x), kopf = V3().setFromMatrixPosition(Z.kamera.matrixWorld), n = kopf.clone().addScaledVector(f, -y * dt * 0.8).addScaledVector(r, x * dt * 0.8); platz(n); Z.rig.position.x += n.x - kopf.x; Z.rig.position.z += n.z - kopf.z; Z.lief = true; } else if (Z.lief) { Z.lief = false; Z.rig.updateMatrixWorld(true); tafelnStellen(); } }
    else { if (Math.abs(x) > 0.7 && !h.gedreht) { h.gedreht = true; const k = V3().setFromMatrixPosition(Z.kamera.matrixWorld); drehe(k, -Math.sign(x) * Math.PI / 6); Z.rig.updateMatrixWorld(true); } else if (Math.abs(x) < 0.4) h.gedreht = false; }
  }
}
function platz(p) { const [mx, , mz] = Z.lab.zimmer.mesh.position.toArray(), R = bild.RAUM, sx = (R.max[0] - R.min[0]) / 2 - 0.3, sz = (R.max[2] - R.min[2]) / 2 - 0.3; p.x = klemm(p.x, mx - sx, mx + sx); p.z = klemm(p.z, mz - sz, mz + sz); const g = Z.lab.bank, hw = g.w * g.gr.scale.x / 2; let v = Z.vorn; if (Z.lab.vr.fluegel) { const [a, b, z1] = Z.lab.vr.fluegel; if (p.x > a && p.x < b) v = z1; } if (Math.abs(p.x - g.gr.position.x) < hw && p.z < v + 0.04 && p.z > v - 1.9) p.z = v + 0.04; }

// ---------------------------------------------------------------- Stufe
function setzeStufe(s) { Z.stufe = s; const S = STUFEN[s]; Z.R.xr.setFoveation(S.fov); if (Z.lab) schatten(); Z.menue?.zeig(); }
function wache(dt) { const U = Z.uhr; if (dt > 0.25 || U.warm++ < 200) return; U.s += dt; if (++U.n < 120) return; const m = U.s / U.n, soll = Z.session.frameRate || 60; Z.hz = 1 / m; U.n = U.s = 0; if (stufeVR.fest) return; if (m > 1.22 / soll) { U.schlecht = (U.schlecht || 0) + 1; if (U.schlecht >= 2 && Z.stufe > 0) { setzeStufe(Z.stufe - 1); stufeVR.merke(Z.stufe); U.schlecht = 0; U.warm = 0; } } else U.schlecht = 0; Z.menue.zeig(); }

// ---------------------------------------------------------------- Bildschleife
let alt = 0;
function bildschritt() {
  if (!Z) return; const t = performance.now(), roh = (t - alt) / 1000, dt = Math.min(0.05, roh); alt = t; Z.n++;
  takt.alle(t); if (!Z) return; const L = Z.lab, R = Z.R;
  if (Z.heim?.length) { for (const x of Z.heim) { x.t = Math.min(1, x.t + dt * 4); const e = 1 - (1 - x.t) ** 3; x.o.position.lerpVectors(x.a, x.p, e); x.o.quaternion.slerpQuaternions(x.qa, x.q, e); } Z.heim = Z.heim.filter(x => x.t < 1); }
  if (!L || Z.neu > 0) { if (L && --Z.neu === 0) { L.scene.add(Z.rig, Z.welt); bild.veredeln(THREE, L.scene, 4); bild.vrStoffe(THREE, L.scene, true, Z.welt); aufstellen(); Z.tafeln.forEach(t => { t.neu = true; t.seite = 0; t.rolle = 0; }); Z.menue.auswahl.set(aktId()); } else { if (Z.rig.parent !== Z.leer) Z.leer.add(Z.rig, Z.welt); R.render(Z.leer, Z.kamera); return; } }
  Z.rig.updateMatrixWorld(true); { const f = tmp('kf').set(0, 0, -1).transformDirection(Z.kamera.matrixWorld), w = Math.atan2(-f.x, -f.z); let d = w - (Z.koerper ?? w); d = Math.atan2(Math.sin(d), Math.cos(d)); Z.koerper = (Z.koerper ?? w) + d * (1 - Math.exp(-dt * 3)); }
  L.camera.position.setFromMatrixPosition(Z.kamera.matrixWorld); // Versuche richten manches zur Kamera aus
  for (const h of Z.haende) if (h.src) handschritt(h, dt); if (!Z || Z.lab !== L) return; bewegen(dt); markiere();
  if (Z.tafeln[1].aktiv === 'Messbild') Z.mess?.tick(t);
  const S = STUFEN[Z.stufe]; Z.tafeln.forEach((T, i) => { const h = Z.haende.find(h => h.tafel?.t === T); T.zeige(h?.tafel.uv); if (Z.n % 5 === i) for (const q of Z.haende) if (q.tz?.t === T) T.tick(q.tz.z); if ((T.neu && t - (T.zuletzt || 0) > 70) || t - (T.zuletzt || 0) > (S.tafel || LAUF) * (i ? 2 : 1)) { if (T.neu || (Z.n + i) % 2) { T.zuletzt = t; T.neu = false; T.male(); } } });
  if (Z.zettel.m.visible && t > Z.zettel.bis) Z.zettel.m.visible = false;
  if (Z.n % 30 === 0) { bild.veredeln(THREE, L.scene, 4); bild.vrStoffe(THREE, L.scene, true, Z.welt); }
  if (Z.n % S.takt === 0) R.shadowMap.needsUpdate = true; R.render(L.scene, Z.kamera); wache(roh);
}
