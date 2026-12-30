// ============================================================================
//  lab3d.js – gemeinsame 3D-Laborumgebung für alle WebGL-Versuche
//  Tisch, Raumlicht, Umgebungsreflexe, Bloom-Glühen, Kamera-Steuerung und
//  wiederverwendbare Geräte: Netzgerät mit Digitalanzeige, 4-mm-Buchsen, Kabel.
//  1 Szeneneinheit = 1 Meter (realistische Größen!)
// ============================================================================
import * as bild from './bild.js';
import { VR, kannVR } from './brille.js';
let T = null;
export async function loadThree() {
  if (T) return T;
  const [K, { OrbitControls }, { UnrealBloomPass }, { RoundedBoxGeometry }] = await Promise.all([
    import('three'),
    import('three/addons/controls/OrbitControls.js'),
    import('three/addons/postprocessing/UnrealBloomPass.js'),
    import('three/addons/geometries/RoundedBoxGeometry.js')
  ]);
  bild.weicheSchatten(K);
  // Quader und Zylinder bekommen in allen Versuchen gerundete Kanten
  T = { THREE: Object.assign({}, K, bild.gerundet(K, RoundedBoxGeometry)), OrbitControls, UnrealBloomPass };
  return T;
}

export async function createLab(stage, opts = {}) {
  const { THREE, OrbitControls, UnrealBloomPass } = await loadThree();
  const o = Object.assign({ fov: 38, cam: [0.9, 0.7, 1.3], target: [0, 0.25, 0], table: [3.2, 1.6], bloom: [0.9, 0.55, 0.82], room: 1, anflug: true, mitte: [0, 0] }, opts);

  // Kantenglättung der Grafikschnittstelle braucht nur die VR-Ansicht; läuft gerade VR, wird deren Bildgeber weiterbenutzt
  const vrDa = await kannVR(), renderer = VR.renderer || new THREE.WebGLRenderer({ antialias: vrDa, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap; // weiche Schatten: bild.weicheSchatten
  stage.append(renderer.domElement);
  const ani = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const [mx, mz] = o.mitte, zimmer = await bild.raum(THREE, renderer, scene, o.mitte);

  const camera = new THREE.PerspectiveCamera(o.fov, 1, 0.02, 14);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...o.target); controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = o.minDist || 0.25; controls.maxDistance = Math.min(3.6, o.maxDist || 3.6); controls.maxPolarAngle = Math.PI * 0.495;

  // Licht: warme Lampe von vorn oben, kühler Rand von den Fenstern, Raumlicht aus dem Rundumbild
  const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x1a1410, 0.2); scene.add(hemi);
  const key = new THREE.SpotLight(0xfff1e0, 60, 9, Math.PI / 5, 0.7, 1.6);
  key.position.set(1.4, 2.2, 1.6); key.target.position.set(0, 0, 0); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.004; key.shadow.camera.near = 0.5; key.shadow.camera.far = 9; key.shadow.radius = 1;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 0.5); rim.position.set(-2.5, 1.3, -0.8); scene.add(rim);

  // Tisch: Oberkante y = 0, Raum rundherum (7,2 m × 6,4 m)
  const bank = bild.tisch(THREE, renderer, scene, [Math.min(o.table[0], 5.6), Math.min(o.table[1], 2.1)], ani); bank.gr.position.set(mx, 0, mz);
  const post = bild.bildaufbau(THREE, renderer, UnrealBloomPass, [o.bloom[0] * 0.6, o.bloom[1], Math.min(0.98, o.bloom[2] + 0.08)]);

  function resize() {
    if (VR.an) return; const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    const q = bild.stufe(), dpr = Math.min([1, 1.5, 2][q], devicePixelRatio || 1);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 1.25 ? Math.min(62, o.fov * Math.pow(1.25 / (w / h), 0.8)) : o.fov; camera.updateProjectionMatrix();
    const W = Math.round(w * dpr), H = Math.round(h * dpr); post.groesse(W, H); bank.spiegel.setSize(W >> 1, H >> 1); bank.u.slG.value.set(1 / W, 1 / H);
  }
  function setzeStufe(q) { if (VR.an) return; post.stufe(q); bank.u.slK.value = q > 1 || (q === 1 && !matchMedia('(pointer:coarse)').matches) ? 1 : 0; key.shadow.mapSize.setScalar(q ? 2048 : 1024); key.shadow.map?.dispose(); key.shadow.map = null; resize(); }
  setzeStufe(bild.stufe());
  const ro = new ResizeObserver(resize); ro.observe(stage);

  function setRoom(level) { // 0 = abgedunkelt … 1 = volles Raumlicht
    hemi.intensity = 0.05 + 0.35 * level; key.intensity = 1.4 + 25 * level; rim.intensity = 0.14 + 0.6 * level;
    scene.environmentIntensity = 0.36 + 3.5 * level; zimmer.u.hell.value = 0.2 + 1.8 * level; renderer.toneMappingExposure = 0.95 + 0.1 * level;
  }
  setRoom(o.room);

  // kurzer Anflug beim Öffnen
  const ziel = new THREE.Vector3(...o.cam), T0 = new THREE.Vector3(...o.target); let flug = o.anflug && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1;
  const setzeFlug = () => { const e = 1 - Math.pow(1 - flug, 3), r = 1 + (1 - e) * 0.35, a = (1 - e) * -0.35, d = ziel.clone().sub(T0); d.applyAxisAngle(new THREE.Vector3(0, 1, 0), a).multiplyScalar(r); camera.position.copy(T0).add(d); };
  setzeFlug(); controls.update(); const stopp = () => { flug = 1; }; renderer.domElement.addEventListener('pointerdown', stopp); renderer.domElement.addEventListener('wheel', stopp, { passive: true });

  const frameFns = new Set(); let raf = 0, last = performance.now(), visible = true, alive = true, bildNr = 0;
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(stage);
  const wacht = bild.waechter(setzeStufe), frei = new THREE.Vector3(), R = bild.RAUM;
  function loop(now) {
    if (!alive) return; raf = requestAnimationFrame(loop);
    const roh = (now - last) / 1000, dt = Math.min(0.05, roh); last = now;
    for (const f of frameFns) f(dt, now / 1000);
    if (VR.an || !visible || document.hidden) return; // in VR zeichnet vr.js
    if (flug < 1) { flug = Math.min(1, flug + dt / 1.5); setzeFlug(); }
    controls.update();
    if (bildNr < 4 || bildNr % 40 === 0) bild.veredeln(THREE, scene, ani); bildNr++;
    // Kamera bleibt im Raum
    frei.copy(camera.position); for (const [k, i, v] of [['x', 0, mx], ['y', 1, 0], ['z', 2, mz]]) camera.position[k] = Math.max(R.min[i] + v + 0.12, Math.min(R.max[i] + v - 0.12, camera.position[k]));
    if (camera.position.z < mz - 1.15) camera.position.z = mz - 1.15;
    camera.updateMatrixWorld(); bank.rendern(camera); post.rendern(scene, camera, now / 1000);
    camera.position.copy(frei); wacht(roh);
  }
  raf = requestAnimationFrame(loop);
  // Foto der Ansicht: sofort neu zeichnen und kopieren (der Bildpuffer ist danach leer)
  function foto() { flug = 1; camera.updateMatrixWorld(); bank.rendern(camera); post.rendern(scene, camera, performance.now() / 1000); const q = renderer.domElement, c = document.createElement('canvas'); c.width = q.width; c.height = q.height; c.getContext('2d').drawImage(q, 0, 0); return c; }
  // Greifpunkte für die VR-Hände (Beschreibung in vr.js) und Dinge, die nur in VR auf dem Tisch stehen
  const griffe = [], nurVR = new THREE.Group(); nurVR.visible = VR.an; scene.add(nurVR);
  const buehne = stage.closest('.stage');
  // Test-Hook (?debug): Rechenzeit je Bild in ms, mit Warten auf die Grafikkarte
  if (/[?&]debug/.test(location.search)) window.slLab = { messen(n = 20) { const gl = renderer.getContext(), px = new Uint8Array(4), z = () => { bank.rendern(camera); post.rendern(scene, camera, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; z(); const t = performance.now(); for (let i = 0; i < n; i++) z(); return { ms: (performance.now() - t) / n, tri: renderer.info.render.triangles, px: [renderer.domElement.width, renderer.domElement.height], stufe: bild.STUFE }; } };

  // In VR bleibt der Bildgeber über den Versuch hinaus bestehen, deshalb muss der Speicher von Hand frei werden
  function raeumen() { scene.traverse(x => { x.geometry?.dispose(); if (x.isLight) x.shadow?.dispose?.(); for (const m of x.material ? [].concat(x.material) : []) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); if (m.uniforms) for (const k in m.uniforms) if (m.uniforms[k]?.value?.isTexture) m.uniforms[k].value.dispose(); m.dispose(); } }); if (scene.environment) scene.environment.dispose(); }
  const lab = {
    THREE, scene, camera, renderer, controls, bloom: post.bloom, setRoom, key, griffe, nurVR, vr: o.vr || {}, bank, zimmer,
    griff(...g) { griffe.push(...g.filter(Boolean)); return g[0]; },
    onFrame: f => (frameFns.add(f), () => frameFns.delete(f)),
    neuMass() { if (renderer.domElement.parentElement !== stage) stage.prepend(renderer.domElement); setzeStufe(bild.stufe()); renderer.toneMapping = THREE.NoToneMapping; },
    dispose() { alive = false; if (buehne?.lab3d?.foto === foto) delete buehne.lab3d; VR.modul?.los(lab); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose(); post.dispose(); bank.dispose(); zimmer.dispose(); if (VR.renderer === renderer) { raeumen(); return; } renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); }
  };
  if (buehne) buehne.lab3d = { foto, camera, controls, lab };
  VR.modul?.fest(lab);
  return lab;
}
// ---------------------------------------------------------------------------
//  Gerätebausteine
// ---------------------------------------------------------------------------
export const MAT = {}; // Materialcache je THREE-Instanz
export function mats(THREE) {
  if (MAT.ok) return MAT;
  Object.assign(MAT, {
    ok: true,
    housing: new THREE.MeshStandardMaterial({ color: 0x2b3034, roughness: 0.55, metalness: 0.2 }),
    housingLight: new THREE.MeshStandardMaterial({ color: 0xc9cbc8, roughness: 0.5, metalness: 0.1 }),
    front: new THREE.MeshStandardMaterial({ color: 0x1b1e21, roughness: 0.7 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xb9bec2, roughness: 0.28, metalness: 1 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 0.12, metalness: 1 }),
    black: new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.5 }),
    knob: new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.35, metalness: 0.1 }),
    red: new THREE.MeshStandardMaterial({ color: 0xc4231b, roughness: 0.4 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x1f4fb8, roughness: 0.4 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xd8b21c, roughness: 0.4 }),
    sblack: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.4 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xb8692f, roughness: 0.32, metalness: 1 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc8a24a, roughness: 0.3, metalness: 1 })
  });
  return MAT;
}

// LCD/LED-Anzeige als CanvasTexture
export function makeDisplay(THREE, w = 256, h = 96, { color = '#ff5a3c', bg = '#160807' } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  let lastTxt = '';
  function draw(txt, unit = '') {
    const key = txt + unit; if (key === lastTxt) return; lastTxt = key;
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = color; g.shadowColor = color; g.shadowBlur = 10;
    g.font = `600 ${h * 0.62}px "IBM Plex Mono", monospace`; g.textAlign = 'right'; g.textBaseline = 'middle';
    g.fillText(txt, w - (unit ? h * 0.75 : 10), h / 2 + 2);
    if (unit) { g.font = `500 ${h * 0.3}px "IBM Plex Sans", sans-serif`; g.fillText(unit, w - 6, h * 0.68); }
    tex.needsUpdate = true;
  }
  return { tex, draw };
}

export function socket(THREE, color = 'red') {
  const M = mats(THREE);
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.008, 20), M[color === 'black' ? 'sblack' : color] || M.red);
  ring.rotation.x = Math.PI / 2; g.add(ring);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0085, 12), M.brass);
  hole.rotation.x = Math.PI / 2; g.add(hole);
  return g;
}

// Netzgerät: Gehäuse mit Rahmen, Lüftungsschlitzen, Anzeigen, Drehknöpfen mit Skala, Schalter, Buchsen
function skala(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); x.strokeStyle = '#cfc9bd'; x.lineWidth = 3;
  for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + 0.74 + i / 10 * 4.8, r = i % 5 ? 52 : 46; x.beginPath(); x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a) * 60, Math.sin(a) * 60); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.55 });
}
export function powerSupply(THREE, { w = 0.26, h = 0.15, d = 0.24, label = '', displays = 1, knobs = 1, sockets = ['red', 'black'], color = 'dark', dispColor } = {}) {
  const M = mats(THREE), g = new THREE.Group(), hell = color === 'light';
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const f0 = 0.006, H = h - f0, ym = f0 + H / 2;
  const kasten = hell ? M.housingLight : (M.kasten ||= new THREE.MeshStandardMaterial({ color: 0x46525c, roughness: 0.5, metalness: 0.15 }));
  add(new THREE.BoxGeometry(w, H, d), kasten, 0, ym, 0);
  add(new THREE.BoxGeometry(w + 0.006, H + 0.004, 0.012), hell ? (M.rahmenH ||= new THREE.MeshStandardMaterial({ color: 0x8b908f, roughness: 0.5 })) : M.housing, 0, ym, d / 2 - 0.004);
  add(new THREE.BoxGeometry(w * 0.96, H * 0.93, 0.004), M.front, 0, ym, d / 2 + 0.002);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.008, 0.009, f0 + 0.002, 20), M.black, sx * (w / 2 - 0.022), f0 / 2, sz * (d / 2 - 0.025));
  for (let i = 0; i < 8; i++) { for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.0014, H * 0.45, 0.004), M.black, sx * w / 2, ym, -d / 2 + 0.03 + i * 0.012); add(new THREE.BoxGeometry(w * 0.5, 0.0014, 0.004), M.black, 0, h, -d / 2 + 0.03 + i * 0.012); }
  const zf = d / 2 + 0.0045;
  g.displays = []; g.knobs = []; g.sockets = [];
  const dw = Math.min(0.085, (w * 0.9) / Math.max(displays, 1) - 0.012);
  const yD = label ? Math.min(h * 0.6, h * 0.94 - 0.011 - w * 0.09 - dw * 0.1875) : h * 0.6; // Anzeige immer unter der Beschriftung
  for (let i = 0; i < displays; i++) {
    const disp = makeDisplay(THREE, 256, 96, dispColor ? { color: dispColor[0], bg: dispColor[1] } : undefined), x = -w * 0.45 + dw / 2 + 0.008 + i * (dw + 0.012);
    add(new THREE.BoxGeometry(dw + 0.006, dw * 0.375 + 0.006, 0.003), M.black, x, yD, zf);
    add(new THREE.PlaneGeometry(dw, dw * 0.375), new THREE.MeshBasicMaterial({ map: disp.tex, toneMapped: false }), x, yD, zf + 0.0019); g.displays.push(disp);
  }
  const sm = M.skala ||= skala(THREE);
  for (let i = 0; i < knobs; i++) {
    const k = new THREE.Group(), x = -w * 0.45 + 0.022 + i * 0.045;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0125, 0.014, 40), M.knob); cap.rotation.x = Math.PI / 2; k.add(cap);
    const de = new THREE.Mesh(new THREE.CylinderGeometry(0.0078, 0.0078, 0.0012, 40), M.steel); de.rotation.x = Math.PI / 2; de.position.z = 0.0073; k.add(de);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.0062, 0.001), M.strich ||= new THREE.MeshStandardMaterial({ color: 0xf0ece2, roughness: 0.6 })); mark.position.set(0, 0.0072, 0.0078); k.add(mark);
    k.position.set(x, h * 0.27, zf + 0.007); g.add(k); g.knobs.push(k); add(new THREE.PlaneGeometry(0.036, 0.036), sm, x, h * 0.27, zf);
  }
  sockets.forEach((c, i) => { const s = socket(THREE, c); s.position.set(w * 0.45 - 0.014 - (sockets.length - 1 - i) * 0.022, h * 0.25, zf + 0.004); g.add(s); g.sockets.push(s); });
  const sx = -w * 0.45 + 0.022 + knobs * 0.045 - 0.004, frei = w * 0.45 - 0.014 - sockets.length * 0.022; // Netzschalter, falls Platz ist
  if (sx + 0.008 < frei) { add(new THREE.BoxGeometry(0.014, 0.02, 0.004), M.black, sx, h * 0.27, zf + 0.001); const w1 = add(new THREE.BoxGeometry(0.0105, 0.0165, 0.004), M.wippe ||= new THREE.MeshStandardMaterial({ color: 0x8a1410, roughness: 0.35, emissive: 0xff2a14, emissiveIntensity: 0.45 }), sx, h * 0.27, zf + 0.003); w1.rotation.x = -0.18; }
  if (label) {
    const c = document.createElement('canvas'); c.width = 768; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = '#d3cdc2'; x.font = '500 45px "IBM Plex Sans", sans-serif'; x.textBaseline = 'middle'; x.fillText(label, 8, 48);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    add(new THREE.PlaneGeometry(w * 0.9, w * 0.9 / 8), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.85 }), 0, h * 0.94 - w * 0.9 / 16 - 0.004, zf + 0.0005);
  }
  g.setKnob = (i, frac) => { if (g.knobs[i]) g.knobs[i].rotation.z = 2.4 - frac * 4.8; };
  g.socketWorld = i => g.sockets[i].getWorldPosition(new THREE.Vector3());
  return g;
}

// Experimentierkabel mit Stecker (Bezier-Durchhang)
export function cable(THREE, a, b, color = 0xc4231b, sag = 0.12, boden = 0.006) {
  const mid = a.clone().lerp(b, 0.5); mid.y = Math.min(a.y, b.y) - sag; if (mid.y < boden) mid.y = boden;
  const p1 = a.clone().lerp(mid, 0.5); p1.z += 0.04 * Math.sign(a.z - b.z || 1);
  const curve = new THREE.CatmullRomCurve3([a.clone().add(new THREE.Vector3(0, 0, 0.03)), p1, mid, b.clone().add(new THREE.Vector3(0, 0, 0.03))]);
  const mat = new THREE.MeshStandardMaterial({ color: color === 0x151515 ? 0x1b1c1e : color, roughness: 0.42 });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.0024, 14, false), mat)); g.curve = curve;
  const prof = [[0, 0], [0.0058, 0], [0.0062, 0.0012], [0.0062, 0.013], [0.005, 0.016], [0.0052, 0.018], [0.0052, 0.026], [0.0034, 0.033], [0.0025, 0.036]].map(([x, y]) => new THREE.Vector2(x, y));
  for (const [p, q] of [[a, curve.points[0]], [b, curve.points[3]]]) { const plug = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), mat); plug.position.copy(p); plug.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()); g.add(plug); }
  return g;
}

// ---------------------------------------------------------------------------
//  Modell-Bausteine: Pfeile, Beschriftungen, Glas, Leuchtpunkte
// ---------------------------------------------------------------------------
// Kräftiger 3D-Pfeil (Schaft + Spitze), leuchtend, wird im Bloom sichtbar
export function arrow(THREE, color = 0xffffff, { radius = 0.0025, head = 0.012 } = {}) {
  const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 0.95, depthTest: true });
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 10), mat);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.6, head, 14), mat);
  g.add(shaft, tip); g.mat = mat;
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), d = new THREE.Vector3();
  g.set = (from, vec) => {
    const L = vec.length(); g.visible = L > 1e-5; if (!g.visible) return;
    d.copy(vec).divideScalar(L); q.setFromUnitVectors(up, d);
    g.position.copy(from); g.quaternion.copy(q);
    const hl = Math.min(head, L * 0.45);
    shaft.scale.set(1, Math.max(1e-4, L - hl), 1); shaft.position.y = (L - hl) / 2;
    tip.scale.set(1, hl / head, 1); tip.position.y = L - hl / 2;
  };
  return g;
}
// Text-Sprite (immer zur Kamera gedreht); „F_L“ wird mit tiefgestelltem Index gesetzt
export function label(THREE, text, { color = '#ffffff', size = 0.03, bg = null } = {}) {
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  const F = ['600 64px "IBM Plex Sans", sans-serif', '600 42px "IBM Plex Sans", sans-serif'];
  const teile = String(text).split(/(_[A-Za-z0-9äöüÄÖÜ,]+)/).filter(Boolean).map(s => s[0] === '_' ? [s.slice(1), 1] : [s, 0]);
  let w = 24; for (const [s, i] of teile) { g.font = F[i]; w += g.measureText(s).width; } w = Math.ceil(w); c.width = w; c.height = 88;
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, 88); }
  g.fillStyle = color; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 10; let x = 12;
  for (let k = 0; k < 2; k++) { x = 12; for (const [s, i] of teile) { g.font = F[i]; g.fillText(s, x, i ? 60 : 44); x += g.measureText(s).width; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  sp.scale.set(size * w / 88, size, 1); sp.renderOrder = 50;
  return sp;
}
// Glas mit Fresnel-Rand (für Röhren, Kolben)
export function glassMaterial(THREE, tint = [0.62, 0.72, 0.8]) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { room: { value: 0.5 }, tint: { value: new THREE.Vector3(...tint) } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 w = modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float room; uniform vec3 tint; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; float f=pow(1.-abs(dot(n,vV)),3.);
        vec3 L=normalize(vec3(.5,.9,.6)); vec3 H=normalize(L+vV); float s=gl_FrontFacing?pow(max(dot(n,H),0.),600.):0.;
        vec3 rr=reflect(-vV,n); float le=smoothstep(.55,.62,rr.y)*(smoothstep(.13,.09,abs(fract(rr.x*1.4+.2)-.5)))*step(0.,rr.z+.55); float fe=smoothstep(-.62,-.68,rr.x)*smoothstep(.02,.07,rr.y)*smoothstep(.5,.45,rr.y)*smoothstep(.03,.06,abs(fract(rr.z*2.6)-.5));
        vec3 col=tint*f*(.3+.6*room)+vec3(1.)*s*(.2+.6*room)+(vec3(1.,.92,.8)*le*.55+vec3(.55,.72,1.)*fe*.5)*(.15+room)*(.35+f);
        float a=.03+.42*f+s*.8+(le+fe)*.14*(.15+room); gl_FragColor=vec4(col,a*(gl_FrontFacing?1.:.45)); }`
  });
}
// weicher Leuchtpunkt (Sprite) für Elektronen, Photonen, Lichtflecke
let GLOWTEX = null;
export function glowTexture(THREE) {
  if (GLOWTEX) return GLOWTEX;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  GLOWTEX = new THREE.CanvasTexture(c); return GLOWTEX;
}
export function glowSprite(THREE, color = 0x86dcff, size = 0.01) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  sp.scale.set(size, size, 1); return sp;
}
// Pool gleichartiger Leuchtpunkte (schnell an/aus, Position setzen)
export function glowPool(THREE, parent, n, color, size) {
  const items = Array.from({ length: n }, () => { const s = glowSprite(THREE, color, size); s.visible = false; parent.add(s); return s; });
  return { items, hideAll() { for (const s of items) s.visible = false; } };
}
