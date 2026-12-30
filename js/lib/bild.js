// ============================================================================
//  bild.js – Bildkern aller 3D-Ansichten
//  · Physikraum als Rundumbild (mit Cycles vorgerechnet), auf die Raumwände projiziert
//  · Tischplatte mit echter Spiegelung, weiche Schatten je nach Abstand
//  · Kantenglättung (MSAA), Verdunklung in Ecken (SSAO), Leuchten (Bloom), Filmtonung
//  · gerundete Kanten für alle Quader und Zylinder, feine Oberflächenstruktur
//  · drei Stufen: 2 voll, 1 mittel, 0 sparsam – die Stufe sinkt von selbst, wenn das Bild ruckelt
// ============================================================================
import { BRILLE, inBrille } from './brille.js';
const basis = new URL('../../raum/', import.meta.url).href;
export const RAUM = { min: [-3.6, -0.9, -1.9], max: [3.6, 2.3, 4.5], auge: [0, 0.35, 0] };

const arg = new URLSearchParams(location.search).get('qualitaet');
const klein = matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
// im Browser einer VR-Brille richtet sich schon das flache Bild nach dem Gerät
let STUFE = arg != null ? Math.max(0, Math.min(2, +arg)) : inBrille ? (BRILLE.stufe > 1 ? 1 : 0) : klein ? 1 : 2;
export const stufe = () => STUFE;

// ---------------------------------------------------------------- Kanten
export function gerundet(THREE, RoundedBoxGeometry) {
  class Quader extends THREE.BoxGeometry {
    constructor(w = 1, h = 1, d = 1, ...seg) {
      super(w, h, d, ...seg);
      const m = Math.min(w, h, d);
      if (seg.some(s => s > 1) || m < 0.0012 || Math.max(w, h, d) > 4) return;
      const r = Math.min(0.0045, m * 0.16), g = new RoundedBoxGeometry(w, h, d, 2, r);
      this.setIndex(g.index); for (const k of ['position', 'normal', 'uv']) this.setAttribute(k, g.attributes[k]);
      this.groups = g.groups.map(x => ({ ...x }));
    }
  }
  class Zylinder extends THREE.CylinderGeometry {
    constructor(rt = 1, rb = 1, h = 1, seg = 32, hs = 1, open = false, t0 = 0, tl = Math.PI * 2) {
      const n = seg >= 10 ? Math.max(seg, Math.max(rt, rb) < 0.004 ? 16 : 56) : seg;
      super(rt, rb, h, n, hs, open, t0, tl);
      const b = Math.min(0.0025, h * 0.14, Math.min(rt, rb) * 0.14);
      if (open || hs > 1 || tl < 6.28 || Math.min(rt, rb) < 0.0025 || b < 0.0001) return;
      // Profil von unten nach oben: Deckel – Fase – Mantel – Fase – Deckel
      const P = [], N = [], U = [], I = []; const gr = [];
      const ring = (r, y, nr, ny, v, kappe) => { const o = P.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); P.push(r * s, y, r * c); N.push(nr * s, ny, nr * c); kappe ? U.push(c * .5 * kappe + .5, s * .5 * (ny > 0 ? 1 : -1) * kappe + .5) : U.push(i / n, v); } return o; };
      const band = (a, b2) => { for (let i = 0; i < n; i++) I.push(a + i, a + i + 1, b2 + i, a + i + 1, b2 + i + 1, b2 + i); };
      const s2 = Math.SQRT1_2, k = b * .3; let st;
      const a0 = ring(rb - b, -h / 2, 0.15, -.99, 0), a1 = ring(rb - k, -h / 2 + k, s2, -s2, .01), a2 = ring(rb, -h / 2 + b, 1, 0, .02), a3 = ring(rt, h / 2 - b, 1, 0, .98), a4 = ring(rt - k, h / 2 - k, s2, s2, .99), a5 = ring(rt - b, h / 2, 0.15, .99, 1);
      band(a0, a1); band(a1, a2); band(a2, a3); band(a3, a4); band(a4, a5); gr.push([0, I.length, 0]);
      for (const [r, y, ny, m] of [[rt - b, h / 2, 1, 1], [rb - b, -h / 2, -1, 2]]) {
        st = I.length; const o = ring(r, y, 0, ny, 0, r / (r + b)), c = P.length / 3; P.push(0, y, 0); N.push(0, ny, 0); U.push(.5, .5);
        for (let i = 0; i < n; i++) ny > 0 ? I.push(c, o + i, o + i + 1) : I.push(c, o + i + 1, o + i);
        gr.push([st, I.length - st, m]);
      }
      this.setIndex(I); this.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); this.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      this.clearGroups(); for (const g of gr) this.addGroup(...g);
    }
  }
  return { BoxGeometry: Quader, CylinderGeometry: Zylinder };
}

// ---------------------------------------------------------------- weiche Schatten
export function weicheSchatten(THREE) {
  const C = THREE.ShaderChunk; if (C.slSchatten) return; C.slSchatten = '1';
  const f = `
	float slIGN(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
	float slWeich(sampler2D m, vec2 uv, float z, vec2 size, float rad){
	#ifdef SL_VR
		// VR: festes Muster ohne Rauschen (sonst flimmert es, weil jedes Auge ein anderes Korn sieht)
		vec2 p=uv*size-.5, f=fract(p), b0=(floor(p)+.5)/size, t1=1./size; float s=0.;
		for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ float wx=x==-1?1.-f.x:x==2?f.x:1., wy=y==-1?1.-f.y:y==2?f.y:1.; s+=wx*wy*texture2DCompare(m,b0+vec2(float(x),float(y))*t1,z); }
		return s/9.;
	#else
		float a=slIGN(gl_FragCoord.xy)*6.2831853, bl=0., n=0.; vec2 q=vec2(rad*.0055);
		for(int i=0;i<8;i++){ float r=sqrt((float(i)+.5)/8.), t=a+float(i)*2.3999632; float d=unpackRGBAToDepth(texture2D(m,uv+vec2(cos(t),sin(t))*r*q)); if(d<z){ bl+=d; n+=1.; } }
		if(n<.5) return 1.; bl/=n; float w=clamp(((1.-bl+.059)/(1.-z+.059)-1.)*.085*rad,1.2/size.x,.012), s=0.;
		for(int i=0;i<18;i++){ float r=sqrt((float(i)+.5)/18.), t=a+float(i)*2.3999632; s+=texture2DCompare(m,uv+vec2(cos(t),sin(t))*r*w,z); }
		return s/18.;
	#endif
	}
	float getShadow(`;
  let s = C.shadowmap_pars_fragment.replace(/\n?\s*float getShadow\(/, f);
  const i = s.lastIndexOf('#else', s.indexOf('return mix( 1.0, shadow, shadowIntensity )')), j = s.indexOf('#endif', i);
  s = s.slice(0, i) + '#else\n\t\t\tshadow = slWeich(shadowMap, shadowCoord.xy, shadowCoord.z, shadowMapSize, shadowRadius);\n\t\t' + s.slice(j);
  C.shadowmap_pars_fragment = s;
}

// ---------------------------------------------------------------- Oberflächen: feine Körnung, Wischspuren, Bürstung
const RAUSCH = `
	float slH(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
	float slN(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(slH(i),slH(i+vec3(1,0,0)),f.x),mix(slH(i+vec3(0,1,0)),slH(i+vec3(1,1,0)),f.x),f.y),mix(mix(slH(i+vec3(0,0,1)),slH(i+vec3(1,0,1)),f.x),mix(slH(i+vec3(0,1,1)),slH(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
function feinschliff(sh) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 slP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nslP=position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 slP;' + RAUSCH)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      #ifndef SL_VR
      { float gross=slN(slP*38.)*.6+slN(slP*95.)*.4; roughnessFactor=clamp(roughnessFactor*mix(.9,1.12,gross),.05,1.); }
      #endif`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifndef SL_VR
      { float px=length(fwidth(slP)); float k=(1.-metalness*.75)*smoothstep(.0011,.0002,px)*.11; if(k>.001){ vec3 q=slP*1500.; float n0=slN(q); vec3 gr=vec3(slN(q+vec3(.6,0,0))-n0,slN(q+vec3(0,.6,0))-n0,slN(q+vec3(0,0,.6))-n0); normal=normalize(normal+k*gr); } }
      #endif`);
}
export function veredeln(THREE, scene, maxAni) {
  scene.traverse(o => {
    if (!o.isMesh && !o.isSprite) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || m.userData.slOk) continue; m.userData.slOk = true;
      if (m.map && !m.map.isVideoTexture && m.map.anisotropy < maxAni) { m.map.anisotropy = maxAni; m.map.needsUpdate = !!m.map.image; }
      if (o.isSprite) { m.depthWrite = false; continue; }
      if (m.isMeshStandardMaterial && !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') && !m.transparent) { m.onBeforeCompile = feinschliff; m.customProgramCacheKey = () => 'slFein'; m.needsUpdate = true; }
    }
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (o.isMesh && !o.userData.slSchatten) { o.userData.slSchatten = true; if (m?.isMeshStandardMaterial && !m.transparent && !o.userData.ohneSchatten && (m.emissiveIntensity === 1 && m.emissive.getHex() === 0)) o.castShadow = o.receiveShadow = true; }
  });
}

// ---------------------------------------------------------------- VR: ohne den mehrstufigen Bildaufbau direkt in die Brille zeichnen
// Filmtonung und Farbraum rechnet dann jedes Material selbst. Leuchtendes (addierend gemischt) wird dabei gedämpft,
// weil die Brille im fertigen Farbraum mischt und sonst alles überstrahlt. Außerhalb von VR sind die Zusätze wirkungslos.
const AUS = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', DAMPF = '\n{ if(linearToOutputTexel(vec4(.5)).r>.6) gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(1.45)); }\n';
export function vrStoffe(THREE, scene, an, ausser) {
  scene.traverse(o => {
    if (!o.material) return; for (let p = o; p; p = p.parent) if (p === ausser) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (an && !m.userData.slAus) { m.userData.slAus = true; const add = m.blending === THREE.AdditiveBlending;
        if (m.isShaderMaterial) { if (!/colorspace_fragment/.test(m.fragmentShader)) { const i = m.fragmentShader.lastIndexOf('}'); m.fragmentShader = m.fragmentShader.slice(0, i) + AUS + (add ? DAMPF : '') + '}'; m.needsUpdate = true; } }
        else if (add && !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>' + DAMPF); }; m.customProgramCacheKey = () => 'slDampf'; } }
      if (!!m.userData.slVR === an) continue; m.userData.slVR = an;
      if (an) { m.userData.slTon = m.toneMapped; m.toneMapped = true; m.defines = Object.assign(m.defines || {}, { SL_VR: 1 }); } else { m.toneMapped = m.userData.slTon; if (m.defines) delete m.defines.SL_VR; }
      m.needsUpdate = true;
    }
  });
}

// ---------------------------------------------------------------- Raum
let ROH = null;
function rohbild() { // Werte stehen als (c/(.5+c))^(1/2.2)
  return ROH ||= new Promise((ok, nein) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => nein(new Error('Raumbild fehlt')); i.src = basis + 'pano.webp'; });
}
export async function raum(THREE, renderer, scene, [mx, mz] = [0, 0]) {
  const img = await rohbild();
  const c = document.createElement('canvas'), W = c.width = 1024, H = c.height = 512, g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, h = new Uint16Array(W * H * 4), lut = new Uint16Array(256), eins = THREE.DataUtils.toHalfFloat(1);
  for (let i = 0; i < 256; i++) { const x = Math.min(.97, Math.pow(i / 255, 2.2)); lut[i] = THREE.DataUtils.toHalfFloat(.5 * x / (1 - x)); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y * W + x) * 4, p = ((H - 1 - y) * W + x) * 4; h[p] = lut[d[q]]; h[p + 1] = lut[d[q + 1]]; h[p + 2] = lut[d[q + 2]]; h[p + 3] = eins; }
  const eq = new THREE.DataTexture(h, W, H, THREE.RGBAFormat, THREE.HalfFloatType); eq.mapping = THREE.EquirectangularReflectionMapping; eq.minFilter = eq.magFilter = THREE.LinearFilter; eq.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(eq); eq.dispose(); pm.dispose();
  const t = new THREE.Texture(img); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  const [a, b] = [new THREE.Vector3(...RAUM.min), new THREE.Vector3(...RAUM.max)], s = b.clone().sub(a);
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: true, uniforms: { t: { value: t }, auge: { value: new THREE.Vector3(RAUM.auge[0] + mx, RAUM.auge[1], RAUM.auge[2] + mz) }, hell: { value: 1 }, weich: { value: 2.0 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `uniform sampler2D t; uniform vec3 auge; uniform float hell,weich; varying vec3 w;
      vec3 hol(vec2 u,float l){ vec3 c=pow(textureLod(t,u,l).rgb,vec3(2.2)); c=min(c,vec3(.985)); return .5*c/(1.-c); }
      void main(){ vec3 d=normalize(w-auge); vec2 u=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5); vec2 e=vec2(.0011,.0022)*weich*.5; vec3 c=vec3(0.);
        #ifdef SL_VR
        c=hol(u,weich*.5)*8.;
        #else
        for(int i=0;i<8;i++){ float a=float(i)*2.3999632, r=sqrt((float(i)+.5)/8.); c+=hol(u+vec2(cos(a),sin(a))*r*e,weich*.6); }
        #endif
        gl_FragColor=vec4(c/8.*hell,1.); }` });
  const m = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), mat); m.position.copy(a).add(b).multiplyScalar(.5); m.position.x += mx; m.position.z += mz; m.userData.slSchatten = true; m.renderOrder = -10; scene.add(m);
  scene.environment = env.texture; scene.background = new THREE.Color(0x07090a);
  return { mesh: m, u: mat.uniforms, dispose() { env.dispose(); t.dispose(); m.geometry.dispose(); mat.dispose(); } };
}

// ---------------------------------------------------------------- Tisch mit Spiegelung
export function tisch(THREE, renderer, scene, [w, d], ani) {
  const lader = new THREE.TextureLoader(), hol = (n, srgb) => { const t = lader.load(basis + n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 1.1, d / 1.1); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ani; return t; };
  const col = hol('tisch.webp', true), nr = hol('tisch_nr.webp');
  const spiegel = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const u = { slT: { value: spiegel.texture }, slG: { value: new THREE.Vector2(1, 1) }, slK: { value: 1 }, slNR: { value: nr } };
  const mat = new THREE.MeshStandardMaterial({ map: col, roughness: .62, metalness: 0, color: 0xdfe3e6 });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D slT,slNR; uniform vec2 slG; uniform float slK;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nvec3 slq=texture2D(slNR,vMapUv).rgb; roughnessFactor=clamp(slq.b*1.45,.3,.9);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec2 slb=(slq.xy-.5)*vec2(1.,-1.)*.35; if(faceDirection>0.) normal=normalize(normal+(viewMatrix*vec4(slb.x,0.,slb.y,0.)).xyz);')
      .replace('#include <opaque_fragment>', `if(slK>0.){ float c=clamp(dot(normalize(vViewPosition),normal),0.,1.); float F=.045+.6*pow(1.-c,4.); vec2 uv=gl_FragCoord.xy*slG; uv.x=1.-uv.x; vec2 j=slb*.10; float l=1.2+roughnessFactor*2.6;
        vec3 r=vec3(0.); for(int i=0;i<6;i++){ float a=float(i)*2.3999632+slq.b*40., q=sqrt((float(i)+.5)/6.)*.011; r+=min(textureLod(slT,uv+j+vec2(cos(a),sin(a)*1.7)*q,l).rgb,vec3(6.)); }
        outgoingLight=outgoingLight*(1.-F)+r/6.*F*slK*1.5; }\n#include <opaque_fragment>`);
  };
  mat.userData.slOk = true;
  const gr = new THREE.Group(), pl = new THREE.Mesh(new THREE.BoxGeometry(w, .03, d), mat); pl.position.y = -.015; pl.receiveShadow = true; pl.userData.slSchatten = true; gr.add(pl);
  const holz = new THREE.MeshStandardMaterial({ color: 0xb98d5f, roughness: .5 }), stahl = new THREE.MeshStandardMaterial({ color: 0x70767b, roughness: .4, metalness: .75 });
  const kante = (a, b, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, .03, b), holz); m.position.set(x, -.0152, z); gr.add(m); };
  kante(w + .03, .015, 0, d / 2 + .0075); kante(w + .03, .015, 0, -d / 2 - .0075); kante(.015, d, w / 2 + .0075, 0); kante(.015, d, -w / 2 - .0075, 0);
  for (const sx of [-1, 1]) { for (const sz of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.05, .87, .05), stahl); b.position.set(sx * (w / 2 - .12), -.465, sz * (d / 2 - .1)); gr.add(b); } const q = new THREE.Mesh(new THREE.BoxGeometry(.04, .05, d - .25), stahl); q.position.set(sx * (w / 2 - .12), -.056, 0); gr.add(q); }
  for (const sz of [-1, 1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(w - .28, .05, .04), stahl); q.position.set(0, -.056, sz * (d / 2 - .1)); gr.add(q); }
  scene.add(gr);
  // gespiegelte Kamera (Ebene y = 0); ihr Bild ist seitenverkehrt, deshalb liest der Shader 1 − x
  const vk = new THREE.PerspectiveCamera(), p = new THREE.Vector3(), z = new THREE.Vector3(), up = new THREE.Vector3();
  function rendern(cam) {
    if (!u.slK.value || cam.position.y <= 0.004) return;
    p.setFromMatrixPosition(cam.matrixWorld); z.set(0, 0, -1).transformDirection(cam.matrixWorld).add(p); up.set(0, 1, 0).transformDirection(cam.matrixWorld);
    vk.position.set(p.x, -p.y, p.z); vk.up.set(up.x, -up.y, up.z); vk.lookAt(z.x, -z.y, z.z); vk.updateMatrixWorld();
    vk.projectionMatrix.copy(cam.projectionMatrix); vk.projectionMatrixInverse.copy(cam.projectionMatrixInverse); vk.near = cam.near; vk.far = cam.far;
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; gr.visible = false;
    renderer.setRenderTarget(spiegel); renderer.clear(); renderer.render(scene, vk); renderer.setRenderTarget(null);
    gr.visible = true; renderer.shadowMap.autoUpdate = auto;
  }
  return { gr, w, d, mat, u, spiegel, rendern, dispose() { spiegel.dispose(); col.dispose(); nr.dispose(); } };
}

// ---------------------------------------------------------------- Bildaufbau
const VOLL = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function bildaufbau(THREE, renderer, UnrealBloomPass, [staerke, radius, schwelle]) {
  const HF = THREE.HalfFloatType;
  const haupt = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: 4 }); haupt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const misch = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false }), ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), staerke, radius, schwelle); bloom.renderToScreen = false;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sz = new THREE.Scene(), ka = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); g.frustumCulled = false; sz.add(g);
  const M = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VOLL, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
  const TIEFE = 'uniform sampler2D tz; uniform vec2 nf; float ab(vec2 u){ float z=texture2D(tz,u).x; return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }';
  const nf = { value: new THREE.Vector2() }, tz = { value: haupt.depthTexture };
  const mAO = M({ tz, nf, k: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } }, TIEFE + `
    uniform vec2 k,px;
    // immer die Mitte eines Bildpunkts nehmen: Tiefe und Ort passen sonst nicht zusammen, und auf flachen Flächen entstehen dunkle Streifen
    vec3 ort(vec2 u){ u=(floor(clamp(u,vec2(0.),1.-px*.5)/px)+.5)*px; float d=ab(u); return vec3((u*2.-1.)*k*d,-d); }
    float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    void main(){ vec2 v=(floor(gl_FragCoord.xy)*2.+.5)*px; vec3 p=ort(v); float d=-p.z; if(d>3.2){ gl_FragColor=vec4(1.); return; }
      vec3 r=ort(v+vec2(px.x,0.)),l=ort(v-vec2(px.x,0.)),o=ort(v+vec2(0.,px.y)),w=ort(v-vec2(0.,px.y));
      vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l, dy=abs(o.z-p.z)<abs(p.z-w.z)?o-p:p-w; vec3 n=normalize(cross(dx,dy));
      float R=clamp(d*.075,.012,.09), a=ign(gl_FragCoord.xy)*6.2831853, s=0.; vec2 q=R/(d*k)*.5;
      for(int i=0;i<14;i++){ float f=(float(i)+.5)/14., t=a+float(i)*2.3999632; vec3 h=ort(v+vec2(cos(t),sin(t))*q*f)-p; float L=length(h)+1e-5; s+=max(dot(h,n)/L-.09,0.)*smoothstep(R*1.6,R*.3,L); }
      gl_FragColor=vec4(clamp(1.-s/14.*2.7,0.,1.)); }`);
  const mMi = M({ tz, nf, t: { value: haupt.texture }, a: { value: ao.texture }, px: { value: new THREE.Vector2() }, an: { value: 1 } }, TIEFE + `
    uniform sampler2D t,a; uniform vec2 px; uniform float an; varying vec2 v;
    void main(){ vec3 c=texture2D(t,v).rgb; float s=1.; if(an>.5){ float d=ab(v),w=0.; s=0.; for(int x=-2;x<2;x++) for(int y=-2;y<2;y++){ vec2 u=v+(vec2(x,y)+.5)*px; float g=exp(-abs(ab(u)-d)/(d*.02)); s+=texture2D(a,u).r*g; w+=g; } s=w>.001?s/w:1.; float l=max(c.r,max(c.g,c.b)); s=mix(s,1.,smoothstep(.5,1.6,l)); }
      gl_FragColor=vec4(min(c*s,vec3(60.)),1.); }`);
  const mEnd = M({ t: { value: misch.texture }, e: { value: 1 }, zeit: { value: 0 }, sp: { value: 1 } }, `
    uniform sampler2D t; uniform float e,zeit,sp; varying vec2 v;
    vec3 aces(vec3 c){ mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=A*(c*e/.6); c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(B*c,0.,1.); }
    void main(){ vec3 c=aces(max(texture2D(t,v).rgb,0.)); vec2 q=v-.5; c*=1.-dot(q,q)*.42; c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
      float n=fract(sin(dot(gl_FragCoord.xy+zeit*61.,vec2(12.9898,78.233)))*43758.5453)-.5; gl_FragColor=vec4(c+n*.012*sp,1.); }`);
  const pass = (m, ziel) => { g.material = m; renderer.setRenderTarget(ziel); renderer.render(sz, ka); };
  let mitAO = true, mitBloom = true;
  return {
    bloom,
    stufe(q) { mitAO = q > 0; haupt.samples = q > 0 ? 4 : 2; haupt.dispose(); },
    groesse(w, h) { haupt.setSize(w, h); misch.setSize(w, h); ao.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); bloom.setSize(w, h); mAO.uniforms.px.value.set(1 / w, 1 / h); mMi.uniforms.px.value.set(2 / w, 2 / h); },
    rendern(scene, cam, zeit) {
      const auto = renderer.shadowMap.autoUpdate; renderer.setRenderTarget(haupt); renderer.clear(); renderer.render(scene, cam); renderer.shadowMap.autoUpdate = false;
      nf.value.set(cam.near, cam.far); const e = cam.projectionMatrix.elements; mAO.uniforms.k.value.set(1 / e[0], 1 / e[5]);
      if (mitAO) pass(mAO, ao); mMi.uniforms.an.value = mitAO ? 1 : 0; pass(mMi, misch);
      if (mitBloom) bloom.render(renderer, null, misch, 0, false);
      mEnd.uniforms.e.value = renderer.toneMappingExposure; mEnd.uniforms.zeit.value = zeit % 1; pass(mEnd, null); renderer.shadowMap.autoUpdate = auto;
    },
    dispose() { haupt.depthTexture.dispose(); for (const r of [haupt, misch, ao]) r.dispose(); bloom.dispose(); g.geometry.dispose(); for (const m of [mAO, mMi, mEnd]) m.dispose(); }
  };
}

// Bildrate beobachten; ruckelt es, sinkt die Stufe (gilt dann für alle weiteren Versuche)
export function waechter(neu) {
  if (arg != null) return () => {};
  let n = 0, s = 0, warm = 0;
  return dt => { if (dt > .25) return; if (warm++ < 50) return; s += dt; if (++n < 60) return; const m = s / n; n = s = 0; if (m > 1 / 27 && STUFE > 0) { STUFE--; warm = 0; neu(STUFE); } };
}
