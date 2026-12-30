// ============================================================================
//  views.js – Umschalter für die Bühne: 2D-Aufbau ↔ 3D-Aufbau, Realansicht ↔ Modell
//  Jede Ansicht ist eine Funktion (container, M) → { destroy(), setModel?(on) }.
//  M ist ein gemeinsames Objekt { model: bool, kind: '2d'|'3d' }; Ansichten lesen
//  M.model in jedem Bild. Die Physik läuft im Versuch selbst weiter, egal welche
//  Ansicht gerade zu sehen ist.
// ============================================================================
import { el, segmented, toast } from './ui.js';
import { VR, BRILLE, STUFEN, inBrille, kannVR, stufeVR } from './brille.js';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* egal */ } }
};

// Großbild: Seite in den Vollbildmodus, Bühne und Bedienfeld füllen den Bildschirm.
// Ohne Vollbild-Schnittstelle (iPhone) füllt der Versuch nur das Browserfenster.
function grossbild(lab, btn) {
  const root = document.documentElement, an = !lab.classList.contains('gross');
  const setze = on => { lab.classList.toggle('gross', on); root.classList.toggle('gross-an', on); const b = lab.querySelector('.gross-btn') || btn; b.textContent = on ? 'Beenden' : 'Großbild'; b.setAttribute('aria-pressed', String(on)); window.dispatchEvent(new Event('resize')); };
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  setze(an);
  if (an) {
    try { const r = (root.requestFullscreen || root.webkitRequestFullscreen)?.call(root); r?.catch?.(() => {}); } catch { /* nur Fenster füllen */ }
    const ende = () => { setze(false); document.removeEventListener('fullscreenchange', fs); document.removeEventListener('webkitfullscreenchange', fs); document.removeEventListener('keydown', esc); window.removeEventListener('hashchange', raus); };
    const raus = () => { ende(); if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); };
    const fs = () => { if (!fsEl()) ende(); }, esc = e => { if (e.key === 'Escape') raus(); };
    document.addEventListener('fullscreenchange', fs); document.addEventListener('webkitfullscreenchange', fs); document.addEventListener('keydown', esc); window.addEventListener('hashchange', raus);
    lab.grossEnde = raus;
  } else lab.grossEnde?.();
}

export function viewHost(stage, { id, views, initial = '3d', model = false, modelInfo = '' }) {
  const kinds = Object.keys(views);
  const M = { model: store.get(`sl-${id}-model`) === '1' || (store.get(`sl-${id}-model`) == null && model), kind: null };
  let kind = store.get(`sl-${id}-view`); if (!kinds.includes(kind)) kind = kinds.includes(initial) ? initial : kinds[0];
  if (VR.an && kinds.includes('3d')) kind = '3d'; // Versuch in der Brille gewechselt
  const box = el('div', { class: 'view' });
  stage.prepend(box);
  const listeners = new Set();
  const bar = el('div', { class: 'vbar' });
  const segK = kinds.length > 1 ? segmented({ value: kind, options: kinds.map(k => ({ value: k, label: k === '3d' ? '3D-Aufbau' : '2D-Aufbau' })), onChange: v => show(v) }) : null; if (segK) bar.append(segK);
  const segM = segmented({ value: M.model ? 'm' : 'r', options: [{ value: 'r', label: 'Realansicht' }, { value: 'm', label: 'Modell' }], onChange: v => setModel(v === 'm') });
  bar.append(segM);
  const tag = el('div', { class: 'modeltag', hidden: true }, 'Modellvorstellung', modelInfo ? el('span', {}, ' · ' + modelInfo) : null);
  // Leiste über der Bühne, damit nichts vom Versuch verdeckt wird
  let buehne = stage.closest('.buehne');
  if (!buehne) { buehne = el('div', { class: 'buehne' }); stage.replaceWith(buehne); buehne.append(stage); }
  buehne.querySelector(':scope > .skopf')?.remove();
  const gross = el('button', { type: 'button', class: 'btn small gross-btn', 'aria-pressed': 'false', title: 'Versuch und Bedienfeld auf den ganzen Bildschirm (Esc beendet)' }, 'Großbild');
  gross.addEventListener('click', () => grossbild(buehne.closest('.lab'), gross));
  const foto = el('button', { type: 'button', class: 'btn small foto-btn', title: 'Diese Ansicht als Bild speichern' }, 'Foto');
  foto.addEventListener('click', async () => { foto.disabled = true; try { const f = await import('./foto.js'); await f.speichern(await f.buehnenFoto(stage), `schluessellabor_${id}_${M.kind}${M.model ? '_modell' : ''}`); } catch (e) { console.error(e); toast('Das Foto hat nicht geklappt.'); } foto.disabled = false; });
  const kopf = el('div', { class: 'skopf' }, bar, tag, foto, gross); buehne.prepend(kopf);
  // VR-Brille da? Dann Knopf zeigen und das VR-Modul schon laden (der Start muss direkt auf das Antippen folgen)
  if (kinds.includes('3d')) kannVR().then(ja => {
    if (!ja || !kopf.isConnected && !stage.isConnected) return; const modul = import('./vr.js'); modul.catch(e => console.error(e));
    const vr = el('button', { type: 'button', class: 'btn small primary vr-btn', title: `${BRILLE.name} erkannt, Grafik: ${STUFEN[stufeVR.wert].name}` }, 'In VR starten');
    vr.addEventListener('click', async () => { if (VR.an) { (await modul).beende(); return; } vr.disabled = true; try { await (await modul).starte(stage, async () => { if (kind !== '3d' || !stage.lab3d) await show('3d', false); }); vr.textContent = 'VR läuft'; } catch (e) { console.error(e); toast(e.name === 'NotAllowedError' ? 'Die Brille hat VR nicht erlaubt.' : 'VR konnte nicht starten.'); } vr.disabled = false; });
    foto.before(vr); if (inBrille) kopf.after(el('p', { class: 'vr-info' }, el('b', {}, `${BRILLE.name} erkannt.`), ` Grafik in VR: ${STUFEN[stufeVR.wert].name}. Drücke „In VR starten“, dann bedienst du den Versuch mit deinen Händen.`));
  });
  let cur = null, token = 0;

  async function show(k, merken = true) {
    const my = ++token;
    try { cur?.destroy?.(); } catch (e) { console.error(e); }
    cur = null; box.innerHTML = '<div class="loading">Ansicht wird aufgebaut …</div>';
    kind = k; M.kind = k; if (merken) store.set(`sl-${id}-view`, k); segK?.set(k);
    stage.dataset.view = k;
    try {
      const v = await views[k](box, M);
      if (my !== token) { v?.destroy?.(); return; }
      cur = v; box.querySelector(':scope > .loading')?.remove();
      cur?.setModel?.(M.model);
    } catch (e) {
      console.error(e);
      box.innerHTML = `<div class="loading">Diese Ansicht konnte nicht geladen werden.<br><span class="muted mono" style="font-size:12px">${String(e.message || e)}</span></div>`;
    }
  }
  function setModel(on) {
    M.model = on; segM.set(on ? 'm' : 'r'); store.set(`sl-${id}-model`, on ? '1' : '0');
    tag.hidden = !on; stage.classList.toggle('is-model', on);
    cur?.setModel?.(on); for (const f of listeners) f(on);
  }
  setModel(M.model);
  // für vr.js: die 2D-Ansicht als Messbild und der Rückweg zur gewohnten Ansicht
  VR.host = { id, stage, views, M, nach() { for (const b of document.querySelectorAll('.vr-btn')) b.textContent = 'In VR starten'; if (store.get(`sl-${id}-view`) === '2d' && kind === '3d') show('2d', false); } };
  const ready = show(kind, !VR.an);
  return {
    M, ready,
    get kind() { return kind; },
    onModel(f) { listeners.add(f); f(M.model); return () => listeners.delete(f); },
    refresh() { return show(kind); },
    destroy() { token++; try { cur?.destroy?.(); } catch (e) { console.error(e); } cur = null; }
  };
}
