// ============================================================================
//  geraete.js – detaillierte Laborgeräte für die 3D-Ansichten (Maße in Metern)
//  Jede Funktion gibt eine THREE.Group zurück; Ursprung steht im Kommentar.
// ============================================================================
import { mats } from './lab3d.js';

const V = (T, l) => l.map(([x, y]) => new T.Vector2(x, y));
const netz = (T, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
const lack = (T, color, roughness = 0.45, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });

export function schrift(THREE, text, { w = 0.05, h = 0.012, farbe = '#e8e4da', bg = null, dick = 600, gr = 0.62 } = {}) { // bedrucktes Schild
  const H = 96, c = document.createElement('canvas'); c.height = H; c.width = Math.round(H * w / h); const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, H); }
  let s = H * gr; g.fillStyle = farbe; g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = `${dick} ${s}px "IBM Plex Sans", sans-serif`; s -= 3; } while (g.measureText(text).width > c.width * 0.94 && s > 10);
  g.fillText(text, c.width / 2, H / 2 + 3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: !bg, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
}

// Rundfuß mit Stange, Ursprung auf dem Tisch
export function stativ(THREE, h, { r = 0.038, stange = 0.005 } = {}) {
  const M = mats(THREE), g = new THREE.Group();
  g.add(netz(THREE, new THREE.LatheGeometry(V(THREE, [[0, 0], [r, 0], [r, .004], [r * .94, .008], [r * .45, .014], [r * .32, .02], [.0085, .024], [.0085, .034], [0, .034]]), 56), lack(THREE, 0x24282b, .42, .35)));
  g.add(netz(THREE, new THREE.CylinderGeometry(stange, stange, h - .012, 24), M.steel, 0, (h + .012) / 2, 0));
  const k = netz(THREE, new THREE.CylinderGeometry(.0035, .0035, .012, 16), M.brass, .013, .029, 0); k.rotation.z = Math.PI / 2; g.add(k);
  const kn = netz(THREE, new THREE.CylinderGeometry(.006, .006, .006, 20), M.knob, .02, .029, 0); kn.rotation.z = Math.PI / 2; g.add(kn);
  return g;
}

// Optische Bank: Trapezprofil mit cm-Skala, Ursprung: Mitte, Oberkante bei y = 0.03
export function bank(THREE, L, { null0 = -L / 2 } = {}) {
  const M = mats(THREE), g = new THREE.Group();
  const s = new THREE.Shape([[-.036, .009], [.036, .009], [.036, .014], [.022, .023], [.022, .03], [.013, .03], [.013, .025], [-.013, .025], [-.013, .03], [-.022, .03], [-.022, .023], [-.036, .014]].map(p => new THREE.Vector2(...p)));
  const p = netz(THREE, new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }), lack(THREE, 0x8f969b, .33, .92)); p.rotation.y = Math.PI / 2; p.position.x = -L / 2; g.add(p);
  for (const x of [-L / 2 + .1, L / 2 - .1]) for (const z of [-.042, .042]) { g.add(netz(THREE, new THREE.CylinderGeometry(.011, .013, .008, 24), M.black, x, .004, z)); g.add(netz(THREE, new THREE.CylinderGeometry(.004, .004, .014, 16), M.steel, x, .013, z)); }
  for (const x of [-L / 2 + .1, L / 2 - .1]) g.add(netz(THREE, new THREE.BoxGeometry(.022, .006, .1), M.housing, x, .012, 0));
  const c = document.createElement('canvas'); c.width = Math.min(4096, Math.round(L * 2000)); c.height = 24; const q = c.getContext('2d'), px = c.width / L; q.fillStyle = '#e6e2d6'; q.fillRect(0, 0, c.width, 24); q.fillStyle = '#1b1b1b'; q.font = '600 11px "IBM Plex Sans"';
  for (let i = 0; i <= Math.round(L * 100); i++) { q.fillRect(i / 100 * px, 0, Math.max(1, px * .0009), i % 10 ? (i % 5 ? 6 : 10) : 13); if (i % 10 === 0 && i) q.fillText(String(i), i / 100 * px - 6, 22); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sk = netz(THREE, new THREE.PlaneGeometry(L, .0125), new THREE.MeshStandardMaterial({ map: t, roughness: .6 }), 0, .0186, .0292); sk.rotation.x = -.995; g.add(sk);
  return g;
}
// Reiter auf der Bank; Ursprung Tisch, Stange bis Höhe h
export function reiter(THREE, x, h) {
  const M = mats(THREE), g = new THREE.Group(); g.position.x = x;
  g.add(netz(THREE, new THREE.BoxGeometry(.05, .02, .062), lack(THREE, 0x2a2e32, .4, .4), 0, .041, 0));
  for (const s of [-1, 1]) g.add(netz(THREE, new THREE.BoxGeometry(.05, .02, .008), lack(THREE, 0x2a2e32, .4, .4), 0, .026, s * .028));
  const k = netz(THREE, new THREE.CylinderGeometry(.007, .007, .012, 24), M.knob, 0, .03, .04); k.rotation.x = Math.PI / 2; g.add(k);
  g.add(netz(THREE, new THREE.LatheGeometry(V(THREE, [[0, .05], [.0125, .05], [.0125, .056], [.0095, .06], [.0095, .078], [0, .078]]), 40), M.steel));
  if (h > .078) g.add(netz(THREE, new THREE.CylinderGeometry(.005, .005, h - .07, 24), M.steel, 0, (h + .07) / 2, 0));
  return g;
}
// Glas, das den Raum spiegelt
export function glas(THREE, color = 0xe8f4fa, opacity = 0.16) { return new THREE.MeshPhysicalMaterial({ color, roughness: .03, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide }); }
// Sammellinse in Fassung; optische Achse = x, Ursprung Mitte
export function linse(THREE, r = .03) {
  const M = mats(THREE), g = new THREE.Group(), p = [], n = 14, d = r * .22; for (let i = 0; i <= n; i++) { const a = i / n; p.push([r * a, d * (1 - a * a) + .0008]); } for (let i = n; i >= 0; i--) { const a = i / n; p.push([r * a, -d * (1 - a * a) - .0008]); }
  const l = netz(THREE, new THREE.LatheGeometry(V(THREE, p), 56), glas(THREE, 0xcfe9f5, .22)); l.rotation.z = Math.PI / 2; g.add(l);
  const f = netz(THREE, new THREE.LatheGeometry(V(THREE, [[r - .001, -.005], [r + .005, -.005], [r + .006, -.003], [r + .006, .003], [r + .005, .005], [r - .001, .005], [r - .001, -.005]]), 64), lack(THREE, 0x15181a, .35, .5)); f.rotation.z = Math.PI / 2; g.add(f);
  g.add(netz(THREE, new THREE.CylinderGeometry(.005, .005, .02, 20), M.steel, 0, -r - .014, 0)); return g;
}
// Rahmenhalter (Platte mit Öffnung); Achse = x
export function rahmen(THREE, a = .07, innen = .036, dicke = .006, mat) {
  const M = mats(THREE), g = new THREE.Group(), s = new THREE.Shape(), r = .006, b = a / 2; s.moveTo(-b + r, -b); s.lineTo(b - r, -b); s.quadraticCurveTo(b, -b, b, -b + r); s.lineTo(b, b - r); s.quadraticCurveTo(b, b, b - r, b); s.lineTo(-b + r, b); s.quadraticCurveTo(-b, b, -b, b - r); s.lineTo(-b, -b + r); s.quadraticCurveTo(-b, -b, -b + r, -b);
  if (innen) { const i = innen / 2, h = new THREE.Path(); h.moveTo(-i, -i); h.lineTo(-i, i); h.lineTo(i, i); h.lineTo(i, -i); h.lineTo(-i, -i); s.holes.push(h); }
  const m = netz(THREE, new THREE.ExtrudeGeometry(s, { depth: dicke - .0016, bevelEnabled: true, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 2 }), mat || lack(THREE, 0x191c1f, .42, .25)); m.rotation.y = Math.PI / 2; m.position.x = -dicke / 2 + .0008; g.add(m);
  for (const y of [-1, 1]) for (const z of [-1, 1]) { const q = netz(THREE, new THREE.CylinderGeometry(.0022, .0022, .001, 14), M.steel, -dicke / 2 - .0004, y * (b - .006), z * (b - .006)); q.rotation.z = Math.PI / 2; g.add(q); }
  return g;
}
// Laser: gerippter Zylinder, Achse = x, Austritt bei x = +L/2
export function laserkopf(THREE, L = .15, r = .018) {
  const M = mats(THREE), g = new THREE.Group(), p = [[0, -L / 2], [r * .86, -L / 2], [r, -L / 2 + .003]]; for (let i = 0; i < 9; i++) { const y = -L / 2 + .012 + i * .006; p.push([r, y], [r * .86, y + .0008], [r * .86, y + .003], [r, y + .0038]); } p.push([r, L / 2 - .014], [r * .8, L / 2 - .008], [r * .42, L / 2 - .006], [r * .42, L / 2], [.0045, L / 2], [.0045, L / 2 - .004], [0, L / 2 - .004]);
  const m = netz(THREE, new THREE.LatheGeometry(V(THREE, p), 56), lack(THREE, 0x3a4046, .34, .85)); m.rotation.z = -Math.PI / 2; g.add(m);
  const s = schrift(THREE, 'LASER  KLASSE 2', { w: .045, h: .012, farbe: '#111', bg: '#f0c419' }); s.position.set(.012, 0, r + .0006); g.add(s); return g;
}
// Spule mit sichtbaren Windungen; Achse = y, Ursprung Mitte
export function spule(THREE, { L = .09, r = .036, ri = .021, draht = .0022, text = '', farbe = 0xc0713a, flansch = .006, buchsen = true, eckig = true, hohl = true } = {}) {
  const M = mats(THREE), g = new THREE.Group(), l = L - 2 * flansch, n = Math.max(6, Math.round(l / draht)), p = [[ri + .002, -l / 2]], q = l / n;
  for (let i = 0; i < n; i++) for (const [f, k] of [[.06, .1], [.25, .8], [.5, 1], [.75, .8]]) p.push([r - draht * .5 * (1 - k), -l / 2 + (i + f) * q]); p.push([ri + .002, l / 2]);
  const w = netz(THREE, new THREE.LatheGeometry(V(THREE, p), 72), new THREE.MeshStandardMaterial({ color: farbe, metalness: .88, roughness: .3 })); g.add(w); g.wicklung = w;
  const kunst = lack(THREE, 0x1d2124, .5), R = r + .007;
  for (const s of [-1, 1]) { const sh = new THREE.Shape(); if (eckig) { const e = .006; sh.moveTo(-R + e, -R); sh.lineTo(R - e, -R); sh.quadraticCurveTo(R, -R, R, -R + e); sh.lineTo(R, R - e); sh.quadraticCurveTo(R, R, R - e, R); sh.lineTo(-R + e, R); sh.quadraticCurveTo(-R, R, -R, R - e); sh.lineTo(-R, -R + e); sh.quadraticCurveTo(-R, -R, -R + e, -R); } else sh.absarc(0, 0, R, 0, Math.PI * 2);
    if (hohl) { const h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); sh.holes.push(h); }
    const f = netz(THREE, new THREE.ExtrudeGeometry(sh, { depth: flansch - .0016, bevelEnabled: true, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 2, curveSegments: 40 }), kunst); f.rotation.x = -Math.PI / 2; f.position.y = s * (L / 2 - flansch / 2) - flansch / 2 + .0008; g.add(f); }
  if (hohl) { const i = netz(THREE, new THREE.CylinderGeometry(ri + .002, ri + .002, l, 56, 1, true), kunst); g.add(i); const i2 = netz(THREE, new THREE.CylinderGeometry(ri, ri, L, 56, 1, true), new THREE.MeshStandardMaterial({ color: 0x1d2124, roughness: .5, side: THREE.BackSide })); g.add(i2); }
  g.buchsen = []; if (buchsen) for (const s of [-1, 1]) { const b = new THREE.Group(); const a = netz(THREE, new THREE.CylinderGeometry(.0052, .0052, .009, 24), s < 0 ? M.red : M.sblack); a.rotation.x = Math.PI / 2; const k = netz(THREE, new THREE.CylinderGeometry(.002, .002, .0094, 14), M.brass); k.rotation.x = Math.PI / 2; b.add(a, k); b.position.set(s * R * .55, -L / 2 + flansch / 2, R + .004); g.add(b); g.buchsen.push(b); }
  if (text) { const t = schrift(THREE, text, { w: .036, h: .011, farbe: '#1a1a1a', bg: '#ece8dc' }); t.position.set(0, 0, r + .0008); g.add(t); g.schild = t; }
  return g;
}
// Tisch-Multimeter; Ursprung unten Mitte, Front = +z, Anzeigen in g.anzeigen (Canvas-Displays)
export function multimeter(THREE, makeDisplay, { n = 2, farbe = 0xd9ae1c, disp = {}, titel = '' } = {}) {
  const M = mats(THREE), g = new THREE.Group(), w = .092, h = .155, d = .036; g.anzeigen = [];
  g.add(netz(THREE, new THREE.BoxGeometry(w, h, d), lack(THREE, farbe, .55), 0, h / 2, 0), netz(THREE, new THREE.BoxGeometry(w - .014, h - .014, .004), lack(THREE, 0x24282c, .55), 0, h / 2, d / 2 + .001));
  for (let i = 0; i < n; i++) { const a = makeDisplay(THREE, 256, 96, disp), y = h - .028 - i * .034; g.add(netz(THREE, new THREE.BoxGeometry(.078, .031, .002), M.black, 0, y, d / 2 + .0036)); g.add(netz(THREE, new THREE.PlaneGeometry(.072, .027), new THREE.MeshBasicMaterial({ map: a.tex, toneMapped: false }), 0, y, d / 2 + .0049)); g.anzeigen.push(a); }
  const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.translate(128, 128); q.fillStyle = '#d9d5ca'; q.font = '600 20px "IBM Plex Sans"'; q.textAlign = 'center'; q.textBaseline = 'middle'; ['OFF', 'V~', 'V⎓', 'mV', 'Ω', 'µA', 'mA', '10 A'].forEach((t, i) => { const a = i / 8 * 6.283 - 1.57; q.fillText(t, Math.cos(a) * 104, Math.sin(a) * 108); q.fillRect(Math.cos(a) * 80 - 2, Math.sin(a) * 80 - 2, 4, 4); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const yk = h - .028 - n * .034 - .014; g.add(netz(THREE, new THREE.PlaneGeometry(.056, .056), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .6 }), 0, yk, d / 2 + .0036));
  const k = netz(THREE, new THREE.CylinderGeometry(.014, .0155, .009, 40), M.knob, 0, yk, d / 2 + .0075); k.rotation.x = Math.PI / 2; g.add(k, netz(THREE, new THREE.BoxGeometry(.003, .024, .004), lack(THREE, 0xd8d4c8), 0, yk, d / 2 + .013));
  g.buchsen = [['red', -.022], ['black', 0], ['yellow', .022]].map(([f, x]) => { const b = new THREE.Group(), a = netz(THREE, new THREE.CylinderGeometry(.0055, .0055, .007, 24), f === 'black' ? M.sblack : M[f]); a.rotation.x = Math.PI / 2; const i = netz(THREE, new THREE.CylinderGeometry(.0021, .0021, .0074, 12), M.brass); i.rotation.x = Math.PI / 2; b.add(a, i); b.position.set(x, .014, d / 2 + .004); g.add(b); return b; });
  if (titel) { const s = schrift(THREE, titel, { w: .07, h: .009 }); s.position.set(0, h - .0075, d / 2 + .0036); g.add(s); }
  g.rotation.x = 0; return g;
}
// Oszilloskop; Ursprung unten Mitte, Front = +z; tex = Bildschirm-Textur
export function oszilloskop(THREE, tex, { w = .27, h = .15, d = .2, titel = 'Zweikanal-Oszilloskop', sw = .135, sh = .1 } = {}) {
  const M = mats(THREE), g = new THREE.Group(), zf = d / 2; g.add(netz(THREE, new THREE.BoxGeometry(w, h, d), lack(THREE, 0xb9bcb8, .5), 0, h / 2 + .008, 0));
  g.add(netz(THREE, new THREE.BoxGeometry(w + .008, h + .008, .014), lack(THREE, 0x33393e, .5), 0, h / 2 + .008, zf), netz(THREE, new THREE.BoxGeometry(w - .008, h - .008, .004), lack(THREE, 0xd2d2cb, .55), 0, h / 2 + .008, zf + .0068));
  const bx = -w / 2 + sw / 2 + .012, by = h / 2 + .012; g.add(netz(THREE, new THREE.BoxGeometry(sw + .012, sh + .012, .007), M.black, bx, by, zf + .009));
  const s = netz(THREE, new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), bx, by, zf + .0128); g.add(s); g.schirm = s;
  g.add(netz(THREE, new THREE.PlaneGeometry(sw, sh), new THREE.MeshPhysicalMaterial({ color: 0x0a1512, transparent: true, opacity: .12, roughness: .06, clearcoat: 1, depthWrite: false }), bx, by, zf + .0135));
  const x0 = bx + sw / 2 + .014, br = w / 2 - x0 - .006; g.knoepfe = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const x = x0 + br * (c + .5) / 3, y = by + sh / 2 - .006 - r * .026, R = r === 0 ? .0085 : .0062, k = new THREE.Group(); const a = netz(THREE, new THREE.CylinderGeometry(R * .88, R, .011, 32), r === 0 ? lack(THREE, 0x3b4248, .4) : M.knob); a.rotation.x = Math.PI / 2; k.add(a, netz(THREE, new THREE.BoxGeometry(.0012, R * .8, .001), new THREE.MeshBasicMaterial({ color: 0xf2efe6 }), 0, R * .42, .006)); k.position.set(x, y, zf + .0142); k.rotation.z = (r * 1.3 + c * .8) % 2.4 - 1.2; g.add(k); g.knoepfe.push(k); }
  g.bnc = [0, 1, 2].map(i => { const b = new THREE.Group(), a = netz(THREE, new THREE.CylinderGeometry(.0055, .0055, .012, 28), M.steel), k = netz(THREE, new THREE.CylinderGeometry(.007, .007, .003, 6), M.steel, 0, -.004, 0), o = netz(THREE, new THREE.CylinderGeometry(.0035, .0035, .0124, 20), M.black); b.add(a, k, o); b.rotation.x = Math.PI / 2; b.position.set(x0 + br * (i + .5) / 3, by - sh / 2 + .01, zf + .014); g.add(b); const t = schrift(THREE, ['CH1', 'CH2', 'EXT'][i], { w: .016, h: .006, farbe: '#22272b' }); t.position.set(b.position.x, b.position.y - .0115, zf + .0092); g.add(t); return b; });
  const t = schrift(THREE, titel, { w: sw, h: .008, farbe: '#2a3035' }); t.position.set(bx, h + .001, zf + .0092); if (by + sh / 2 + .006 < h - .003) g.add(t);
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(netz(THREE, new THREE.CylinderGeometry(.009, .01, .009, 20), M.black, x * (w / 2 - .02), .0045, z * (d / 2 - .02)));
  for (let i = 0; i < 9; i++) for (const x of [-1, 1]) g.add(netz(THREE, new THREE.BoxGeometry(.0014, h * .5, .004), M.black, x * w / 2, h / 2 + .008, -d / 2 + .03 + i * .011));
  return g;
}
// Stabmagnet/Polklotz mit aufgedrucktem Buchstaben auf Vorder- und Oberseite
export function pol(THREE, w, h, d, nord, { rund = true, buchstabe = Math.min(w, h, .05) * .8 } = {}) {
  const g = new THREE.Group(); g.add(netz(THREE, new THREE.BoxGeometry(w, h, d), lack(THREE, nord ? 0xb3201a : 0x1f7a38, .38, .05)));
  const s = () => schrift(THREE, nord ? 'N' : 'S', { w: buchstabe, h: buchstabe, farbe: '#f4f1e8', dick: 700, gr: .9 }); const a = s(); a.position.z = d / 2 + .0006; g.add(a); const b = s(); b.rotation.y = Math.PI; b.position.z = -d / 2 - .0006; g.add(b); return g;
}
// Geblätterter Eisenkern-Quader (Bleche sichtbar)
export function bleche(THREE) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < 256; i += 4) { const v = 104 + Math.random() * 26 | 0; g.fillStyle = `rgb(${v},${v + 4},${v + 9})`; g.fillRect(0, i, 16, 3); g.fillStyle = '#33383d'; g.fillRect(0, i + 3, 16, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, metalness: .8, roughness: .42 });
}

// ---------------------------------------------------------------------------
//  Flamme: räumlich berechnet (Strahl läuft durch eine flackernde Gaswolke)
//  Ursprung = Brennermund. set({farbe:[r,g,b], anteil:0…1}) färbt den Außenmantel
// ---------------------------------------------------------------------------
export function flamme(THREE, { h = .14, r = .02 } = {}) {
  const u = { t: { value: 0 }, f: { value: new THREE.Vector3(1, .75, .1) }, a: { value: 1 }, hell: { value: 1 }, auge: { value: new THREE.Vector3() }, inv: { value: new THREE.Matrix4() } };
  const m = new THREE.Mesh(new THREE.BoxGeometry(4, 1.15, 4, 2, 2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.BackSide,
    vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t,a,hell; uniform vec3 f,auge; varying vec3 p;
      float H(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float N(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(H(i),H(i+vec3(1,0,0)),f.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),f.x),f.y),mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),f.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 d=normalize(p-auge); vec3 A=(vec3(-2.,-.575,-2.)-auge)/d,B=(vec3(2.,.575,2.)-auge)/d,l=min(A,B),k=max(A,B); float n=max(max(l.x,l.y),max(l.z,0.)),e=min(k.x,min(k.y,k.z)); if(e<=n) discard;
        float s=(e-n)/36.,o=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec3 c=vec3(0.);
        for(int i=0;i<36;i++){ vec3 q=auge+d*(n+s*(float(i)+o)); float y=q.y+.575; if(y>1.13) continue; float z=y*y; vec2 w=(vec2(N(vec3(q.x*.9,y*3.2-t*4.2,q.z*.9+7.)),N(vec3(q.x*.9+9.,y*3.2-t*4.4,q.z*.9)))-.5)*(.15+1.25*z); float ra=length(q.xz+w);
          float hf=.93+.14*(N(vec3(t*3.1,0.,2.))-.5); float R=(.42+.62*smoothstep(0.,.22,y))*(1.-smoothstep(.22,1.05*hf,y)*.985); float fl=N(vec3(q.xz*2.6,y*5.-t*6.));
          float man=smoothstep(R,R*.35,ra)*smoothstep(1.06*hf,.5,y)*(.62+.75*fl), rand=smoothstep(.34,0.,abs(ra-R*.86))*smoothstep(1.,.3,y);
          float Ri=.4*(1.-y/.36), kern=y<.36?smoothstep(.13,0.,abs(ra-Ri)):0.;
          c+=(f*(man*1.15+rand*.25)*a+vec3(.10,.24,.95)*(man*.10+rand*.30)+vec3(.18,.62,1.)*kern*1.15)*s; }
        gl_FragColor=vec4(c*hell*.58,1.); }` }));
  m.scale.set(r, h, r); m.position.y = .575 * h; m.userData.slSchatten = true; m.renderOrder = 8; const g = new THREE.Group(); g.add(m); const kam = new THREE.Vector3();
  m.onBeforeRender = (_, __, cam) => { u.auge.value.copy(m.worldToLocal(kam.setFromMatrixPosition(cam.matrixWorld))); m.material.uniformsNeedUpdate = true; };
  g.set = ({ farbe, anteil, hell }) => { if (farbe) u.f.value.set(...farbe.map(x => Math.pow(Math.max(0, x), 2.2))); if (anteil != null) u.a.value = anteil; if (hell != null) u.hell.value = hell; }; g.zeit = t => { u.t.value = t % 1000; }; g.netz = m; return g;
}
// Bunsenbrenner (Teclu/Bunsen); Ursprung Tisch, Mund bei y = h
export function brenner(THREE, h = .145) {
  const M = mats(THREE), g = new THREE.Group(), guss = lack(THREE, 0x2f4d5c, .4, .3), stahl = lack(THREE, 0xaeb2b4, .28, .95);
  g.add(netz(THREE, new THREE.LatheGeometry(V(THREE, [[0, 0], [.044, 0], [.045, .003], [.042, .007], [.022, .012], [.014, .018], [.011, .026], [0, .026]]), 72), guss));
  g.add(netz(THREE, new THREE.LatheGeometry(V(THREE, [[.0085, .026], [.0115, .026], [.0115, .036], [.0095, .038], [.0095, .043]]), 48), M.brass));
  const s = netz(THREE, new THREE.CylinderGeometry(.0045, .0035, .035, 24), M.brass, -.026, .031, 0); s.rotation.z = Math.PI / 2; g.add(s); for (let i = 0; i < 4; i++) { const q = netz(THREE, new THREE.TorusGeometry(.0042, .0008, 8, 24), M.brass, -.03 - i * .0035, .031, 0); q.rotation.y = Math.PI / 2; g.add(q); }
  g.add(netz(THREE, new THREE.LatheGeometry(V(THREE, [[.0088, .043], [.0112, .043], [.0112, .064], [.0088, .064]]), 48), M.brass)); for (const a of [0, 1.57, 3.14, 4.71]) { const l = netz(THREE, new THREE.CylinderGeometry(.0036, .0036, .002, 24), M.black, Math.sin(a) * .0108, .054, Math.cos(a) * .0108); l.rotation.set(Math.PI / 2, 0, -a, 'YXZ'); l.lookAt(Math.sin(a), .054, Math.cos(a)); l.rotateX(Math.PI / 2); g.add(l); }
  g.add(netz(THREE, new THREE.LatheGeometry(V(THREE, [[.0083, .064], [.0083, h - .006], [.0094, h - .004], [.0094, h], [.0068, h], [.0068, h - .03]]), 56), new THREE.MeshStandardMaterial({ color: 0xaeb2b4, roughness: .28, metalness: .95, side: THREE.DoubleSide })));
  const v = netz(THREE, new THREE.CylinderGeometry(.0065, .0065, .006, 28), M.knob, .02, .031, 0); v.rotation.z = Math.PI / 2; g.add(v, (() => { const q = netz(THREE, new THREE.CylinderGeometry(.002, .002, .014, 14), M.brass, .013, .031, 0); q.rotation.z = Math.PI / 2; return q; })());
  const sch = new THREE.CatmullRomCurve3([[-.04, .031, 0], [-.07, .028, 0], [-.11, .008, -.02], [-.17, .0065, -.09], [-.24, .0065, -.2], [-.26, .0065, -.42]].map(p => new THREE.Vector3(...p))); g.add(netz(THREE, new THREE.TubeGeometry(sch, 60, .0062, 16), lack(THREE, 0xb5532f, .6)));
  return g;
}
// Schirm auf Stativfuß: weiße Platte in Rahmen, Achse = x, Ursprung Plattenmitte
export function schirmplatte(THREE, bz, hy, yb) {
  const M = mats(THREE), g = new THREE.Group(); g.add(netz(THREE, new THREE.BoxGeometry(.008, hy + .012, bz + .012), lack(THREE, 0x2b2f33, .5, .2), .005, 0, 0)); for (const s of [-1, 1]) if (bz > .7 || s > 0) { const f = stativ(THREE, yb - hy / 2, { r: .045, stange: .006 }); f.position.set(.006, -yb, bz > .7 ? s * bz * .4 : 0); g.add(f); } return g;
}
