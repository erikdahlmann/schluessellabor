// takt.js – Bildtakt der Seite. Solange eine VR-Brille läuft, ruft der Browser window.requestAnimationFrame
// nicht mehr auf. Die Versuche rechnen aber genau damit. Deshalb merkt sich diese Datei alle wartenden Aufrufe,
// und die VR-Schleife ruft sie über takt.alle() auf. Muss vor allen anderen Skripten geladen sein.
const echt = window.requestAnimationFrame.bind(window), weg = window.cancelAnimationFrame.bind(window), offen = new Map();
let nr = 0;
const eigen = window.requestAnimationFrame;
export const takt = {
  drin: false,
  // Wer zuerst kommt, ruft auf: der normale Bildtakt oder die Brille. Jeder Aufruf läuft genau einmal.
  alle(t) { if (this.drin) return; this.drin = true; try { for (const id of [...offen.keys()]) lauf(id, t); } finally { this.drin = false; } }
};
function lauf(id, t) { const e = offen.get(id); if (!e) return; offen.delete(id); if (e.n) weg(e.n); try { e.f(t); } catch (x) { console.error(x); } }
if (eigen && !window.slTakt) {
  window.slTakt = takt;
  window.requestAnimationFrame = f => { const id = ++nr, e = { f, n: 0 }; offen.set(id, e); e.n = echt(t => lauf(id, t)); return id; };
  window.cancelAnimationFrame = id => { const e = offen.get(id); if (e) { if (e.n) weg(e.n); offen.delete(id); } };
}
