// ============================================================================
//  vr-hand.js – Hand mit Arm für die VR-Ansicht (Netz aus MakeHuman/MPFB, CC0, gebaut mit _planung/vr/hand.py)
//  Achsen wie der Griffraum der Brille (rechte Hand): +X Handrücken, −Y Finger, −Z Daumen, Ursprung Faustmitte.
//  Haltungen sind Beugewerte je Finger (0 gestreckt … 1 ganz gebeugt); die linke Hand ist gespiegelt.
// ============================================================================
const ORT = new URL('../../raum/', import.meta.url).href;
let DATEN = null;
const roh = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export function lade() { return DATEN ||= fetch(ORT + 'hand.json').then(r => { if (!r.ok) throw new Error('Handmodell fehlt'); return r.json(); }).catch(e => { DATEN = null; throw e; }); }

const FINGER = ['thumb', 'index', 'middle', 'ring', 'pinky'];
// [Daumen heran, Daumen beugen, Zeige-, Mittel-, Ring-, kleiner Finger], dazu Spreizung
export const HALTUNG = {
  locker: [0.1, 0.1, 0.06, 0.11, 0.16, 0.2, 0.35], offen: [-0.1, 0, 0.02, 0.02, 0.04, 0.06, 1],
  zwick: [0.05, 0.42, 0.44, 0.42, 0.36, 0.38, 0.1], faust: [0.7, 0.6, 0.78, 0.8, 0.82, 0.84, 0],
  zeig: [0.65, 0.65, -0.04, 0.8, 0.86, 0.88, 0], halb: [0.3, 0.2, 0.38, 0.4, 0.42, 0.45, 0.4]
};
const MAX = [[1.15, 1.6, 0.95], [1.2, 1.65, 1.0], [1.2, 1.65, 1.0], [1.2, 1.6, 1.0]]; // Grund-, Mittel-, Endgelenk

export async function baueHand(THREE, links, stufe = 1) {
  const D = await lade(), V = a => new THREE.Vector3(...a), K = Object.fromEntries(D.knochen.map(k => [k.n, k]));
  const g = new THREE.Group(), innen = new THREE.Group(); g.add(innen); if (links) innen.scale.x = -1; // innen: rechte Hand, links gespiegelt
  const bones = {}, liste = [], inv = [];
  for (const k of D.knochen) { const b = new THREE.Bone(); b.name = k.n; bones[k.n] = b; liste.push(b); const o = V(k.n === 'lowerarm' ? K.hand.p : k.p); b.userData.o = o; inv.push(new THREE.Matrix4().makeTranslation(-o.x, -o.y, -o.z)); }
  for (const k of D.knochen) { const e = k.n === 'hand' ? null : k.n === 'lowerarm' ? 'hand' : k.e, b = bones[k.n]; b.position.copy(b.userData.o); if (e) { b.position.sub(bones[e].userData.o); bones[e].add(b); } else innen.add(b); }
  const geo = new THREE.BufferGeometry(), p16 = roh(D.pos, Int16Array), pos = Float32Array.from(p16, v => v / 1e5);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(roh(D.nor, Int8Array), 3, true)); geo.setAttribute('uv', new THREE.BufferAttribute(roh(D.uv, Uint16Array), 2, true));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(roh(D.si, Uint8Array), 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(roh(D.sw, Uint8Array), 4, true)); geo.setIndex(new THREE.BufferAttribute(roh(D.tri, Uint16Array), 1));
  const tex = await new THREE.TextureLoader().loadAsync(ORT + 'hand.webp'); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const haut = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, color: 0xf1e2da });
  const mesh = new THREE.SkinnedMesh(geo, haut); mesh.frustumCulled = false; mesh.userData.slSchatten = true; mesh.castShadow = stufe > 0; mesh.receiveShadow = true;
  innen.add(mesh); innen.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(liste, inv), new THREE.Matrix4());

  // Beugeachsen: Finger beugen sich zur Handfläche (−X), der Daumen wandert zusätzlich zum kleinen Finger hin
  const X = new THREE.Vector3(-1, 0, 0), ach = {};
  for (const f of FINGER.slice(1)) { const d = V(K[f + '_03'].q).sub(V(K[f + '_01'].p)).normalize(); ach[f] = d.clone().cross(X).normalize(); }
  const dD = V(K.thumb_03.q).sub(V(K.thumb_01.p)).normalize(), aHer = dD.clone().cross(new THREE.Vector3(-0.75, -0.25, 0.9).normalize()).normalize(), aBeug = dD.clone().cross(new THREE.Vector3(-0.1, 0.35, 1).normalize()).normalize();
  const q = new THREE.Quaternion(), qs = new THREE.Quaternion(), spreiz = { index: -0.1, middle: 0, ring: 0.09, pinky: 0.17 };
  const ist = [...HALTUNG.locker]; let ziel = HALTUNG.locker;
  function setze(w) {
    bones.thumb_01.quaternion.setFromAxisAngle(aHer, w[0] * 0.95).multiply(q.setFromAxisAngle(aBeug, w[1] * 0.25)); bones.thumb_02.quaternion.setFromAxisAngle(aBeug, w[1] * 0.75); bones.thumb_03.quaternion.setFromAxisAngle(aBeug, w[1] * 1.15);
    FINGER.slice(1).forEach((f, i) => { const c = w[i + 2]; for (let j = 0; j < 3; j++) { const b = bones[`${f}_0${j + 1}`]; b.quaternion.setFromAxisAngle(ach[f], c * MAX[i][j]); if (!j) b.quaternion.premultiply(qs.setFromAxisAngle(X, spreiz[f] * w[6] * (links ? 1 : 1))); } });
  }
  setze(ist);
  // Berührpunkte je Haltung im Handraum (rechte Hand gerechnet, links gespiegelt)
  const spitze = (f, ab = 0) => { const k = K[f + '_03'], p = V(k.q).sub(V(k.p)); p.multiplyScalar(1 + ab); return bones[f + '_03'].localToWorld(p); };
  const punkte = {}; { const m = new THREE.Matrix4(); for (const n of Object.keys(HALTUNG)) { setze(HALTUNG[n]); g.updateMatrixWorld(true); m.copy(g.matrixWorld).invert(); const a = spitze('thumb', 0.1).applyMatrix4(m), b = spitze('index', 0.1).applyMatrix4(m); punkte[n] = n === 'zeig' ? b : n === 'faust' ? new THREE.Vector3(links ? 0.006 : -0.006, -0.012, 0) : a.clone().add(b).multiplyScalar(0.5); punkte[n].weite = a.distanceTo(b); } setze(ist); }

  // Ärmel: Laborkittel, Unterarm am Handgelenk, Oberarm bis zur Schulter
  const stoff = new THREE.MeshStandardMaterial({ color: 0xa9aeb0, roughness: 0.95, side: THREE.DoubleSide }), arm = new THREE.Group(); arm.userData.arm = true;
  const rohr = (L, r0, r1, falten, stulpe) => { const nr = 26, nl = 30, P = [], I = []; for (let j = 0; j <= nl; j++) { const u = j / nl, y = u * L; for (let i = 0; i <= nr; i++) { const a = i / nr * Math.PI * 2; let r = r0 + (r1 - r0) * Math.pow(u, 0.8); r += falten * (Math.sin(y * 190 + Math.sin(a * 2 + 1) * 1.6) * 0.5 + Math.sin(y * 83 + a * 3) * 0.6) * Math.min(1, u * 5); if (stulpe) { if (u < 0.03) r -= 0.0012; else if (u < 0.13) r += 0.0012; } P.push(Math.cos(a) * r * 1.06, y, Math.sin(a) * r * 0.94); } } for (let j = 0; j < nl; j++) for (let i = 0; i < nr; i++) { const a = j * (nr + 1) + i, b = a + nr + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setIndex(I); o.computeVertexNormals(); return o; };
  const LU = 0.245, LO = 0.28, unter = new THREE.Mesh(rohr(LU - 0.012, 0.0325, 0.044, 0.0014, true), stoff), ober = new THREE.Mesh(rohr(LO, 0.044, 0.054, 0.0018, false), stoff), knick = new THREE.Mesh(new THREE.SphereGeometry(0.0445, 24, 16), stoff);
  for (const m of [unter, ober, knick]) { m.frustumCulled = false; m.userData.slSchatten = true; m.castShadow = false; // der Ärmelschatten würde quer über den Aufbau fallen
     m.receiveShadow = true; arm.add(m); }

  const K_hand = V(K.hand.p), R0 = V(K.lowerarm.p).sub(K_hand).normalize(), EINS = new THREE.Quaternion();
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), vP = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), mI = new THREE.Matrix4(), qA = new THREE.Quaternion();
  return {
    g, arm, bones, punkte, haut, ist,
    haltung(n) { ziel = Array.isArray(n) ? n : HALTUNG[n] || HALTUNG.locker; },
    schritt(dt) { const k = 1 - Math.exp(-dt * 16); let d = 0; for (let i = 0; i < 7; i++) { const x = (ziel[i] - ist[i]) * k; ist[i] += x; d += Math.abs(x); } if (d > 1e-5) setze(ist); },
    // Arm vom Handgelenk zur Schulter (Weltkoordinaten): Ellbogen fällt nach unten außen
    armZu(schulter, aussen) {
      g.updateMatrixWorld(); const hg = vA.copy(K_hand).setX(links ? -K_hand.x : K_hand.x).applyMatrix4(g.matrixWorld), d = vB.copy(schulter).sub(hg); let L = d.length(); const s = Math.max(1, L / (LU + LO) * 1.002), a = LU * s, b = LO * s; L = Math.max(Math.abs(a - b) + 0.002, L); d.normalize();
      const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)); vP.set(0, -1, 0).addScaledVector(aussen, 0.45); vP.addScaledVector(d, -vP.dot(d)).normalize(); const ell = vC.copy(hg).addScaledVector(d, x).addScaledVector(vP, h);
      const richt = vB.copy(ell).sub(hg).normalize();
      unter.position.copy(hg).addScaledVector(richt, 0.012); unter.quaternion.setFromUnitVectors(up, richt); unter.scale.set(1, s, 1); knick.position.copy(ell); ober.position.copy(ell); ober.quaternion.setFromUnitVectors(up, vP.copy(schulter).sub(ell).normalize()); ober.scale.set(1, s, 1);
      // Unterarmknochen mitdrehen, damit das Handgelenk in den Ärmel läuft
      mI.copy(innen.matrixWorld).invert(); const r = richt.transformDirection(mI); qA.setFromUnitVectors(R0, r); const w = 2 * Math.acos(Math.min(1, Math.abs(qA.w))); if (w > 1.2) qA.slerp(EINS, 1 - 1.2 / w); bones.lowerarm.quaternion.copy(qA);
    },
    weg() { geo.dispose(); haut.dispose(); tex.dispose(); stoff.dispose(); for (const m of [unter, ober, knick]) m.geometry.dispose(); }
  };
}

// Beugewerte aus den Gelenken der Handerkennung (XRHand) schätzen
export function ausGelenken(THREE, j, aus) {
  const p = n => j[n]?.visible !== false && j[n] ? j[n].position : null, a = new THREE.Vector3(), b = new THREE.Vector3(); let ok = true;
  const w = (n, i, max) => { const m = p(n + '-metacarpal'), x = p(n + '-phalanx-proximal'), y = p(n + '-phalanx-distal'), z = p(n + '-tip'); if (!m || !x || !y || !z) { ok = false; return; } a.copy(x).sub(m).normalize(); b.copy(z).sub(y).normalize(); aus[i] = Math.max(-0.05, Math.min(1, (a.angleTo(b) - 0.35) / max)); };
  w('index-finger', 2, 3.2); w('middle-finger', 3, 3.2); w('ring-finger', 4, 3.2); w('pinky-finger', 5, 3.2);
  const t = p('thumb-tip'), i = p('index-finger-tip'); if (t && i) { const d = t.distanceTo(i); aus[0] = Math.max(0, Math.min(0.75, 0.75 - d * 6)); aus[1] = 0.35; } aus[6] = 0.3; return ok;
}
