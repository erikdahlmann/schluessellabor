// ============================================================================
//  griffe.js – Bausteine zum Anfassen in der VR-Ansicht (Beschreibung der Griffe steht in vr.js)
//  Alles hier steht nur in VR auf dem Tisch: Taster, Schalter, kleine Steuerpulte, Ablagen.
// ============================================================================
// Ist das Bedienelement auf der Seite gerade ausgeblendet oder gesperrt?
export const zu = c => { for (let p = c; p && !p.classList?.contains('controls'); p = p.parentElement) if (p.hidden || p.style?.display === 'none') return true; const i = c.input || c.querySelector?.('input,select') || c; return !!i.disabled; };
// Knopf der Seite nach seiner Beschriftung drücken
export const seite = t => () => [...document.querySelectorAll('.lab .btn')].find(b => b.textContent.trim().startsWith(t))?.click();
export const waehle = (c, v) => { const s = c.select || c.querySelector('select'); if (s) { if (s.value === String(v)) return; s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); } else { const b = [...c.querySelectorAll('button')].find(b => b.dataset.v === String(v) || b.value === String(v)) || c.querySelectorAll('button')[v]; b?.click(); } };
export const stelle = (c, v) => { const i = c.input || c.querySelector('input[type=range]'); i.value = Math.max(+i.min, Math.min(+i.max, v)); i.dispatchEvent(new Event('input', { bubbles: true })); };
export const plus = (c, d) => { const i = c.input || c.querySelector('input[type=range]'); stelle(c, +i.value + d); };

export function schildchen(THREE, text, { h = 0.007, farbe = '#ece6dc', grund = null } = {}) { // gedrucktes Schild, höchstens zwei Zeilen
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = '600 44px "IBM Plex Sans", sans-serif', Z = String(text).split('\n'); x.font = F; const w = Math.ceil(Math.max(...Z.map(z => x.measureText(z).width)) + 24); c.width = w; c.height = 58 * Z.length; if (grund) { x.fillStyle = grund; x.fillRect(0, 0, w, c.height); } x.font = F; x.fillStyle = farbe; x.textAlign = 'center'; x.textBaseline = 'middle'; Z.forEach((z, i) => x.fillText(z, w / 2, 30 + i * 58));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(h * w / 58, h * Z.length), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: 0xb8b8b8 })); m.userData.breit = h * w / 58; return m;
}
// Druckknopf: Achse +z (zeigt zur Hand)
export function knopfbau(THREE, { farbe = 0xb3281e, r = 0.0095 } = {}) {
  const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.0035, r + 0.004, 0.004, 32), new THREE.MeshStandardMaterial({ color: 0x9a9fa2, metalness: 0.85, roughness: 0.35 })), k = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, 0.009, 32), new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.42 })); ring.rotation.x = k.rotation.x = Math.PI / 2; ring.position.z = 0.002; k.position.z = 0.0075; g.add(ring, k); g.userData.k = k; return g;
}
export function drehbau(THREE, { r = 0.013 } = {}) {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial(c), k = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r, 0.017, 40), M({ color: 0x1a1c1e, roughness: 0.5 })), d = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.66, r * 0.66, 0.0012, 40), M({ color: 0xa6abad, metalness: 0.85, roughness: 0.35 })), s = new THREE.Mesh(new THREE.BoxGeometry(0.0018, r * 0.55, 0.0012), M({ color: 0xf0ece2, roughness: 0.6 })); k.rotation.x = d.rotation.x = Math.PI / 2; k.position.z = 0.0085; d.position.z = 0.0172; s.position.set(0, r * 0.6, 0.0178); g.add(k, d, s); return g;
}
// Ein Taster an einem Gerät: obj = Gerät (Gruppe), Ort in dessen Achsen
export function taster(lab, obj, { p = [0, 0, 0], dreh = [0, 0, 0], name, text = '', farbe, r, ...rest }) {
  const T = lab.THREE, b = knopfbau(T, { farbe, r }); b.position.set(...p); b.rotation.set(...dreh); (obj || lab.nurVR).add(b); if (text) { const s = schildchen(T, text, { h: 0.0088 }); s.position.set(0, -(r || 0.0095) - 0.0125, 0.0008); b.add(s); }
  const g = lab.griff({ art: 'taste', obj: b, punkt: [0, 0, 0.012], r: (r || 0.0095) * 0.9, name, ...rest }); druck(lab, b, g); if (obj && obj !== lab.nurVR) nurInVR(lab, b); return g;
}
const druck = (lab, b, g) => lab.onFrame(() => { if (!lab.nurVR.visible) return; const an = g.halter || performance.now() < (g.tief || 0), z = an ? 0.0045 : 0.0075; const k = b.userData.k; k.position.z += (z - k.position.z) * 0.4; });
export const nurInVR = (lab, o) => { o.visible = lab.nurVR.visible; lab.onFrame(() => { o.visible = lab.nurVR.visible; }); return o; };

// Kleines Steuerpult für Einstellungen, für die es am Aufbau kein eigenes Bedienteil gibt
// teile: [{ art: 'dreh' | 'taste' | 'wahl', name, text?, an, tu, halten, wenn, farbe }]
export function pult(lab, { x = 0, z = 0.2, y = 0, ry = 0, titel = '', teile, eltern = null, platz = teile.length }) {
  const T = lab.THREE, b = 0.064, w = Math.max(0.13, platz * b + 0.02), g = new T.Group(), a = 0.5; g.position.set(x, y, z); g.rotation.y = ry; (eltern || lab.nurVR).add(g); if (eltern) nurInVR(lab, g);
  const s = new T.Shape(); s.moveTo(-0.05, 0); s.lineTo(0.05, 0); s.lineTo(0.05, 0.016); s.lineTo(-0.04, 0.016 + 0.09 * Math.tan(a)); s.lineTo(-0.05, 0.016 + 0.09 * Math.tan(a)); s.closePath();
  const k = new T.Mesh(new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2 }), new T.MeshStandardMaterial({ color: 0x252d33, roughness: 0.6, metalness: 0.1 })); k.rotation.y = -Math.PI / 2; k.position.set(w / 2, 0, 0); k.castShadow = k.receiveShadow = true; g.add(k);
  const f = new T.Group(); f.position.set(0, 0.016 + 0.045 * Math.tan(a) + 0.0024, 0.005); f.rotation.x = -(Math.PI / 2 - a); g.add(f); // Bedienfläche, z zeigt aus ihr heraus
  if (titel) { const t = schildchen(T, titel, { h: 0.0095, farbe: '#ffc79c' }); t.position.set(-w / 2 + 0.008 + t.userData.breit / 2, 0.042, 0.0008); f.add(t); }
  const L = teile.map(q => {
    const d = q.art === 'dreh', p = new T.Group(), o = d ? drehbau(T) : knopfbau(T, { farbe: q.farbe ?? (q.art === 'wahl' ? 0x3a6ea5 : 0xb3281e) }); o.position.z = 0.004; p.add(o); f.add(p);
    const t = schildchen(T, q.text || q.name, { h: 0.0098 }), m = Math.min(1, (b - 0.004) / t.userData.breit); t.scale.setScalar(m); t.position.set(0, -0.0255 - (String(q.text || q.name).includes('\n') ? 0.004 : 0), 0.0008); p.add(t);
    const { farbe, text, ...rest } = q, gr = lab.griff({ obj: o, punkt: [0, 0, 0.014], r: d ? 0.013 : 0.009, umfang: 4.8, ...rest }); void farbe; void text; if (!d) druck(lab, o, gr);
    return { p, o, q, d };
  });
  // Bedienteile, die im gewählten Modus nichts bewirken, verschwinden; der Rest rückt zusammen
  lab.onFrame(() => { if (!lab.nurVR.visible) return; const da = L.filter(e => { const an = (!e.q.wenn || e.q.wenn()) && !(e.q.an && zu(e.q.an)); e.p.visible = an; return an; }); da.forEach(({ p, o, q, d }, i) => { p.position.x = (i - (da.length - 1) / 2) * b; if (d) { const c = q.an.input || q.an.querySelector('input'); o.rotation.z = 2.4 - (+c.value - c.min) / (c.max - c.min) * 4.8; } }); });
  return g;
}
// Tablett oder Ablage aus Holz, damit Teile ordentlich liegen
export function ablage(lab, { x = 0, z = 0.2, w = 0.2, d = 0.1, text = '', ry = 0 }) {
  const T = lab.THREE, g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const m = new T.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.75 }), p = (a, b, c, X, Y, Z) => { const o = new T.Mesh(new T.BoxGeometry(a, b, c), m); o.position.set(X, Y, Z); o.receiveShadow = o.castShadow = true; g.add(o); }; p(w, 0.006, d, 0, 0.003, 0); p(w, 0.012, 0.006, 0, 0.006, d / 2); p(w, 0.012, 0.006, 0, 0.006, -d / 2); p(0.006, 0.012, d, w / 2, 0.006, 0); p(0.006, 0.012, d, -w / 2, 0.006, 0);
  if (text) { const t = schildchen(T, text, { h: 0.0098 }); t.position.set(0, 0.006, d / 2 + 0.0036); g.add(t); } lab.nurVR.add(g); return g;
}
// Vorrat an Einsätzen (Spalte, Gitter, Lampen …), die man in den Aufbau steckt. an = Auswahlfeld, teile = [{ v, text, name, bau }]
export function dia(T, text, { w = 0.05, h = 0.05, farbe = 0x46525a } = {}) { const g = new T.Group(), r = new T.Mesh(new T.BoxGeometry(w, h, 0.003), new T.MeshStandardMaterial({ color: farbe, roughness: 0.55 })), f = new T.Mesh(new T.BoxGeometry(w * 0.42, h * 0.3, 0.0034), new T.MeshStandardMaterial({ color: 0xb9c4c8, roughness: 0.25, metalness: 0.3 })), t = schildchen(T, text, { h: 0.0105 }); r.position.y = h / 2; f.position.y = h * 0.36; const m = Math.min(1, (w - 0.004) / t.userData.breit); t.scale.setScalar(m); t.position.set(0, h * 0.75, 0.0019); g.add(r, f, t); r.castShadow = true; return g; }
export function vorrat(lab, { x = 0, z = 0.2, ry = 0, text, an, teile, ziel, zielname, r = 0.09, je = 6, raster = 0.058, tiefe = 0.05, wenn, nach }) {
  const T = lab.THREE, n = Math.min(je, teile.length), R = Math.ceil(teile.length / je), g = ablage(lab, { x, z, ry, w: n * raster + 0.014, d: R * tiefe + 0.016, text });
  teile.forEach((q, i) => { const o = q.bau ? q.bau(T) : dia(T, q.text); o.position.x += (i % je - (n - 1) / 2) * raster; o.position.y += 0.006; o.position.z += (Math.floor(i / je) - (R - 1) / 2) * tiefe; if (!q.bau) o.rotation.x = -0.25; g.add(o);
    lab.griff({ art: 'nimm', obj: o, kopie: true, punkt: q.punkt || [0, 0.042, 0], r: 0.013, name: q.name || q.text, wenn, get still() { return q.still || (an.select || an.querySelector('select'))?.value === String(q.v); }, ziele: [{ p: ziel, r, name: zielname, tu: () => { waehle(an, q.v); nach?.(); } }] }); });
  return g;
}
