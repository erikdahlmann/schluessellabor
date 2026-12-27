// ============================================================================
//  beobachten.js – Versuche, bei denen Hinsehen wichtiger ist als Messen.
//  Ablauf je Zeile: vermuten → Versuch durchführen → Beobachtung eintragen.
//  Der Versuch meldet mit melde(fall, antwort), was wirklich passiert ist.
//  Darunter ein Merksatz mit Lücken, der erst nach den Beobachtungen aufgeht.
// ============================================================================
import { el, button, toast } from './ui.js';

// faelle: [{ id, text, antworten?, tun?: () => {}, warum? }], antworten: [{ value, label }]
export function beobachtungsreihe({ titel, frage = '', faelle, antworten = [], regel = null, kopf = 'Situation', knopf = 'Einstellen' }) {
  const Z = new Map(faelle.map(f => [f.id, { v: '', b: '', ist: null }]));
  const wahl = (f, art) => {
    const s = el('select', { 'aria-label': `${art === 'v' ? 'Vermutung' : 'Beobachtung'}: ${f.kurz || f.text}` }, el('option', { value: '' }, '–'), (f.antworten || antworten).map(a => el('option', { value: a.value }, a.label)));
    s.addEventListener('change', () => { Z.get(f.id)[art] = s.value; pruefe(f.id); }); return s;
  };
  const zeilen = new Map(), tb = el('tbody');
  for (const f of faelle) {
    const v = wahl(f, 'v'), b = wahl(f, 'b'), ok = el('td', { class: 'erg' }); b.disabled = true;
    const tr = el('tr', {}, el('td', { 'data-l': kopf }, el('span', {}, f.text), f.tun ? button(f.knopf || knopf, () => { if (f.tun() === false) return; toast('Eingestellt. Jetzt den Versuch durchführen und genau hinsehen.'); document.querySelector('.buehne')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 'btn small') : null), el('td', { 'data-l': 'Vermutung' }, v), el('td', { 'data-l': 'Beobachtung' }, b), ok);
    zeilen.set(f.id, { f, v, b, ok, tr }); tb.append(tr);
  }
  const stand = el('span', { class: 'muted klein' }), regelBox = el('div', { class: 'regel' });
  const box = el('section', { class: 'chartbox reihe' }, el('h4', {}, titel, stand), frage ? el('p', { class: 'klein' }, frage) : null,
    el('table', { class: 'btab' }, el('thead', {}, el('tr', {}, el('th', {}, kopf), el('th', {}, 'Vermutung'), el('th', {}, 'Beobachtung'), el('th', {}, ''))), tb), regelBox);
  const fertig = () => faelle.filter(f => { const z = Z.get(f.id); return z.ist != null && z.b === z.ist; }).length;
  function pruefe(id) {
    const z = Z.get(id), r = zeilen.get(id); r.b.disabled = z.ist == null; r.tr.classList.toggle('gesehen', z.ist != null);
    r.ok.className = 'erg'; r.ok.textContent = z.ist == null ? 'noch nicht durchgeführt' : !z.b ? 'Was habt ihr gesehen?' : '';
    if (z.ist != null && z.b) { const gut = z.b === z.ist; r.ok.classList.add(gut ? 'gut' : 'falsch'); r.ok.append(gut ? (z.v ? (z.v === z.ist ? 'richtig, wie vermutet' : 'richtig, anders als vermutet') : 'richtig') : 'Schaut noch einmal genau hin.'); if (gut && r.f.warum) r.ok.append(el('div', { class: 'warum' }, r.f.warum)); }
    stand.textContent = `${fertig()} von ${faelle.length} beobachtet`; regelBox.classList.toggle('offen', fertig() >= Math.min(faelle.length, regel?.ab ?? faelle.length));
  }
  if (regel) {
    // regel.text: Teile als Text oder { opt: [...], ok: index }
    const lue = [], p = el('p', {}), aus = el('span', { class: 'erg' });
    for (const t of regel.text) { if (typeof t === 'string') p.append(t); else { const s = el('select', { 'aria-label': 'Lücke' }, el('option', { value: '' }, '…'), t.opt.map((o, i) => el('option', { value: i }, o))); lue.push([s, t]); p.append(s); s.addEventListener('change', () => { s.classList.remove('gut', 'falsch'); aus.textContent = ''; }); } }
    regelBox.append(el('b', {}, 'Merksatz'), el('p', { class: 'muted klein sperre' }, 'Die Lücken lassen sich ausfüllen, sobald die Beobachtungen eingetragen sind.'), p,
      el('div', { class: 'bar' }, button('Prüfen', () => { let n = 0; for (const [s, t] of lue) { const gut = s.value !== '' && +s.value === t.ok; s.classList.toggle('gut', gut); s.classList.toggle('falsch', !gut); n += gut; } aus.className = 'erg ' + (n === lue.length ? 'gut' : 'falsch'); aus.textContent = n === lue.length ? 'Alles richtig.' : `${n} von ${lue.length} Lücken stimmen.`; }, 'btn small primary'), aus));
  }
  faelle.forEach(f => pruefe(f.id));
  return {
    el: box,
    melde(id, antwort) { const z = Z.get(id); if (!z || z.ist === antwort) return; z.ist = antwort; pruefe(id); },
    get offen() { return faelle.length - fertig(); }, Z
  };
}

// Quantitativer Teil, der nicht der Kern des Versuchs ist: zugeklappt
export function vertiefung(titel, info, ...inhalt) {
  const d = el('details', { class: 'vert' }, el('summary', {}, el('b', {}, titel), info ? el('span', {}, info) : null), ...inhalt);
  d.addEventListener('toggle', () => window.dispatchEvent(new Event('resize')));
  // Kommt ein Messwert dazu, klappt der Teil von selbst auf
  let n = 0; new MutationObserver(() => { const z = d.querySelectorAll('.tbl tbody tr').length; if (z > n) d.open = true; n = z; }).observe(d, { childList: true, subtree: true });
  return d;
}

// Zuordnung mit Prüfen: je Zeile eine Auswahl. zeilen: [{ text, opt: [...], ok: index, warum }]
export function zuordnung({ titel, info = '', zeilen, opt = [] }) {
  const L = [], tb = el('tbody'), aus = el('span', { class: 'erg' });
  for (const z of zeilen) {
    const s = el('select', { 'aria-label': z.text }, el('option', { value: '' }, '–'), (z.opt || opt).map((o, i) => el('option', { value: i }, o))), e = el('td', { class: 'erg' });
    s.addEventListener('change', () => { e.textContent = ''; e.className = 'erg'; aus.textContent = ''; }); L.push([s, e, z]); tb.append(el('tr', {}, el('td', {}, z.text), el('td', {}, s), e));
  }
  return el('section', { class: 'chartbox reihe' }, el('h4', {}, titel), info ? el('p', { class: 'klein' }, info) : null, el('table', { class: 'btab zwei' }, tb),
    el('div', { class: 'bar', style: 'align-items:center;margin-top:12px' }, button('Prüfen', () => { let n = 0; for (const [s, e, z] of L) { if (s.value === '') { e.textContent = ''; continue; } const ok = typeof z.ok === 'function' ? z.ok() : z.ok, gut = +s.value === ok; n += gut; e.className = 'erg ' + (gut ? 'gut' : 'falsch'); e.textContent = gut ? 'richtig' : 'passt noch nicht'; if (gut && z.warum) e.append(el('div', { class: 'warum' }, z.warum)); } aus.className = 'erg ' + (n === L.length ? 'gut' : ''); aus.textContent = `${n} von ${L.length} richtig`; }, 'btn small primary'), aus));
}
