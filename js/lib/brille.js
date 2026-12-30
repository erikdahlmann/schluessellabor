// ============================================================================
//  brille.js – merkt, ob die Seite in einer VR-Brille läuft, welche es ist und was sie schafft
//  Grundlage: Kennung des Browsers, Name des Grafikchips, WebXR-Schnittstelle. Zusätzlich misst vr.js im Betrieb
//  die Bildzeit und stellt nach; die gefundene Stufe gilt dann auch beim nächsten Start (localStorage).
// ============================================================================
const ua = navigator.userAgent, frage = new URLSearchParams(location.search);
export const VR = { an: false, renderer: null, modul: null }; // Zustand der laufenden VR-Sitzung (gefüllt von vr.js)

// Stufen für die VR-Ansicht. bild = Auflösung je Auge (1 = Vorgabe der Brille), fov = Randunschärfe (0 … 1)
export const STUFEN = [
  { name: 'sparsam', bild: 0.8, fov: 1, schatten: 512, takt: 6, proben: 1, tafel: 600, hz: 72 },
  { name: 'mittel', bild: 1, fov: 0.7, schatten: 1024, takt: 3, proben: 1, tafel: 400, hz: 72 },
  { name: 'hoch', bild: 1.2, fov: 0.35, schatten: 1536, takt: 2, proben: 1, tafel: 250, hz: 72 },
  { name: 'sehr hoch', bild: 1.2, fov: 0, schatten: 2048, takt: 1, proben: 2, tafel: 200, hz: 90 }
];

function grafikchip() {
  try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'), e = g?.getExtension('WEBGL_debug_renderer_info'), n = g ? String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : ''; g?.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; }
}
export function geraet(u = ua, chip = null, safariXR = !!navigator.xr && /Macintosh/.test(u) && /Version\/\d+.*Safari/.test(u) && navigator.maxTouchPoints > 0) {
  const g = (name, stufe, eigen = true) => ({ name, stufe, eigen });
  if (/Quest 3/.test(u)) return g('Meta Quest 3 / 3S', 2);
  if (/Quest Pro/.test(u)) return g('Meta Quest Pro', 1);
  if (/Quest 2/.test(u)) return g('Meta Quest 2', 1);
  if (/Quest|OculusBrowser/.test(u)) { const a = +((chip ?? grafikchip()).match(/Adreno.*?(\d{3})/)?.[1] || 0); return a >= 730 ? g('Meta Quest', 2) : a >= 650 ? g('Meta Quest', 1) : g('Meta Quest (1. Generation)', 0); }
  if (safariXR) return g('Apple Vision Pro', 2);
  if (/Pico|A7H10|A7Q10|A8110|A8E50|A9210/i.test(u)) return /A9210|Pico 4 Ultra/i.test(u) ? g('Pico 4 Ultra', 2) : /Neo 2/i.test(u) ? g('Pico Neo 2', 0) : g('Pico', 1);
  if (/VIVE|Focus/i.test(u)) return g('HTC Vive', 1);
  if (/Wolvic|Mobile VR|\bVR\b/.test(u) || (/Android/.test(u) && /\bXR\b/.test(u))) { const a = +((chip ?? grafikchip()).match(/Adreno.*?(\d{3})/)?.[1] || 0); return g('VR-Brille', a >= 730 ? 2 : a >= 640 ? 1 : 0); }
  return g('VR-Brille', /Android/.test(u) ? 1 : 3, false); // Handy mit Brille oder Brille am Rechner
}
export const BRILLE = geraet();
// Browser läuft in der Brille selbst (nicht: Brille am Rechner)
export const inBrille = BRILLE.eigen;

let ok = null;
export function kannVR() { // Promise<boolean>; antwortet spätestens nach 1,5 s
  return ok ||= !navigator.xr?.isSessionSupported ? Promise.resolve(false) : Promise.race([navigator.xr.isSessionSupported('immersive-vr').catch(() => false), new Promise(r => setTimeout(() => r(false), 1500))]);
}
export const stufeVR = {
  get wert() { const f = frage.get('vrstufe'); if (f != null) return Math.max(0, Math.min(3, +f)); try { const m = JSON.parse(localStorage.getItem('sl-vr-stufe') || 'null'); if (m && m.g === BRILLE.name) return m.s; } catch { /* egal */ } return BRILLE.stufe; },
  merke(s) { try { localStorage.setItem('sl-vr-stufe', JSON.stringify({ g: BRILLE.name, s })); } catch { /* egal */ } },
  vergiss() { try { localStorage.removeItem('sl-vr-stufe'); } catch { /* egal */ } },
  get fest() { return frage.get('vrstufe') != null; }
};
