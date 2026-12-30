// ============================================================================
//  app.js – Startseite, Routing (#<experiment-id>) und Versuchs-Rahmen
// ============================================================================
import './lib/takt.js'; // muss vor allen Versuchen geladen sein
import { BRILLE, STUFEN, inBrille, stufeVR } from './lib/brille.js';
import { tiefstellen } from './lib/tief.js';
import { FIELDS, THEMEN, EXPERIMENTS, byId, fieldOf } from './registry.js';
import * as ui from './lib/ui.js';
import { Chart, druckfarben } from './lib/chart.js';
import { csvTools } from './lib/csv.js';
import * as fit from './lib/fit.js';
import { KERN, ARTEN } from './kern.js';

const app = document.getElementById('app');
tiefstellen(document.body); // U_A, P_ein … überall als echte Indizes
let cleanup = null;
const ready = THEMEN.flatMap(t => t.ids).map(byId).filter(e => e.status === 'bereit');
// Bild-URL absolut machen: url() in einer CSS-Variablen wird sonst relativ zur CSS-Datei aufgelöst
const imgUrl = id => new URL(`bilder/${id}.webp`, location.href.split('#')[0]).href;

const labor = n => `bilder/labor/${n}.webp`;
const KOPF = [['linienspektren', 'Linienspektren'], ['fadenstrahlrohr', 'Fadenstrahlrohr'], ['gitter', 'Optisches Gitter']];

// Kachel: Foto aus dem 3D-Labor, beim Zeigen (oder in der Bildschirmmitte) blendet die Modellansicht ein
const kachel = e => `<a class="kachel" href="#${e.id}" data-art="${KERN[e.id].art}">
  <span class="kbild"><img src="${labor(e.id)}" alt="" width="960" height="600" loading="lazy" decoding="async"><img class="modell" data-src="${labor(e.id + '-modell')}" alt="" width="960" height="600" decoding="async"></span>
  <span class="ktext"><b>${e.title.length > 26 && e.short || e.title}</b><span>${KERN[e.id].frage}</span><i data-art="${KERN[e.id].art}">${ARTEN[KERN[e.id].art].kurz}</i></span></a>`;

function renderHome(scrollTo) {
  document.title = 'Schlüssellabor Physik – Grundkurs NRW';
  const zahl = a => EXPERIMENTS.filter(e => KERN[e.id].art === a).length;
  app.innerHTML = `
  <section class="hero">
    <div class="kopfbilder" aria-hidden="true">${KOPF.map(([k], i) => `<img ${i ? 'data-' : ''}src="${labor('kopf-' + k)}" alt="" class="${i ? '' : 'an'}">`).join('')}</div>
    <div class="wrap">
      <h1>Schlüssellabor Physik</h1>
      <p class="lead">Alle 24 Schlüsselexperimente des Grundkurses in NRW, aufgebaut in einem 3D-Labor. Ihr könnt jeden Versuch selbst durchführen, beobachten und auswerten.</p>
      <div class="btns"><a class="btn primary" href="#feld-wellen-felder">Zu den Versuchen</a><a class="btn" id="kopflink" href="#${KOPF[0][0]}">Im Bild: ${KOPF[0][1]}</a></div>
    </div>
  </section>
  ${inBrille ? `<div class="wrap"><p class="vr-hinweis"><b>${BRILLE.name} erkannt.</b> <span>Öffne einen Versuch und drücke „In VR starten“. Grafik in VR: ${STUFEN[stufeVR.wert].name}.</span></p></div>` : ''}
  <div class="filter"><div class="wrap" role="group" aria-label="Versuche filtern">
    <button type="button" data-f="" aria-pressed="true">Alle ${EXPERIMENTS.length}</button>${Object.entries(ARTEN).map(([k, a]) => `<button type="button" data-f="${k}" aria-pressed="false"><i data-art="${k}"></i>${a.kurz} <small>${zahl(k)}</small></button>`).join('')}
  </div></div>
  ${FIELDS.map(f => `
  <section class="field" id="feld-${f.id}">
    <div class="wrap">
      <div class="field-head"><h2>${f.title}</h2><p>${f.intro}</p></div>
      <div class="themen">${THEMEN.filter(t => t.field === f.id).map(t => `
        <section class="thema n${t.ids.length}"><h3>${t.title}</h3><div class="kacheln">${t.ids.map(i => kachel(byId(i))).join('')}</div></section>`).join('')}
      </div>
    </div>
  </section>`).join('')}
  <section class="how"><div class="wrap">
    <h2>So arbeitet ihr mit dem Labor</h2>
    <div class="steps">
      <div class="step"><b>Aufbau ansehen</b><p>Dreht den Aufbau, zoomt heran und verfolgt die Kabel. Die Modellansicht zeigt Felder, Kräfte und Teilchen.</p></div>
      <div class="step"><b>Durchführen</b><p>Stellt die Geräte ein und schaut genau hin. Messwerte streuen wie im echten Versuch.</p></div>
      <div class="step"><b>Auswerten</b><p>Je nach Versuch notiert ihr Beobachtungen, vergleicht Bilder oder nehmt eine Messreihe auf. Das Protokoll lässt sich als PDF speichern.</p></div>
      <div class="step"><b>Für das Abitur üben</b><p>Zu jedem Versuch gibt es Prüfungsfragen mit Lösungsskizzen zum Aufklappen.</p></div>
    </div>
  </div></section>`;
  // Kopfbild wechselt langsam, der Link nennt den gezeigten Versuch
  const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, B = [...app.querySelectorAll('.kopfbilder img')], link = app.querySelector('#kopflink'); let n = 0, uhr = 0;
  if (!ruhig) uhr = setInterval(async () => { const k = (n + 1) % B.length, b = B[k]; if (b.dataset.src) { b.src = b.dataset.src; delete b.dataset.src; } try { await b.decode(); } catch { return; } B[n].classList.remove('an'); b.classList.add('an'); n = k; link.href = '#' + KOPF[k][0]; link.textContent = 'Im Bild: ' + KOPF[k][1]; }, 7000);
  // Modellbild erst laden, wenn es gebraucht wird
  const K = [...app.querySelectorAll('.kachel')], zeig = (k, an) => { const m = k.querySelector('.modell'); if (an && m.dataset.src) { m.src = m.dataset.src; delete m.dataset.src; } if (an) m.decode().then(() => k.classList.toggle('zeigt', k.matches(':hover,:focus-visible,.mitte'))).catch(() => {}); else k.classList.remove('zeigt'); };
  for (const k of K) { k.addEventListener('pointerenter', e => e.pointerType === 'mouse' && zeig(k, true)); k.addEventListener('pointerleave', () => zeig(k, false)); k.addEventListener('focus', () => zeig(k, true)); k.addEventListener('blur', () => zeig(k, false)); }
  let io = null; if (!ruhig && matchMedia('(hover:none)').matches) { io = new IntersectionObserver(L => { for (const e of L) { e.target.classList.toggle('mitte', e.isIntersecting); zeig(e.target, e.isIntersecting); } }, { rootMargin: '-42% 0px -42% 0px' }); K.forEach(k => io.observe(k)); }
  // Filterleiste klebt direkt unter der Kopfzeile
  const kopfH = () => app.style.setProperty('--top', document.querySelector('.top').offsetHeight + 'px'); kopfH(); window.addEventListener('resize', kopfH);
  // Filter nach Arbeitsweise
  const F = [...app.querySelectorAll('.filter button')];
  F.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.f; F.forEach(o => o.setAttribute('aria-pressed', String(o === b))); K.forEach(k => { k.hidden = !!f && k.dataset.art !== f; });
    for (const t of app.querySelectorAll('.thema')) t.hidden = !t.querySelector('.kachel:not([hidden])'); for (const s of app.querySelectorAll('.field')) s.hidden = !s.querySelector('.kachel:not([hidden])');
    app.classList.toggle('gefiltert', !!f);
  }));
  cleanup = () => { clearInterval(uhr); window.removeEventListener('resize', kopfH); io?.disconnect(); app.classList.remove('gefiltert'); };
  if (scrollTo) requestAnimationFrame(() => document.getElementById(scrollTo)?.scrollIntoView());
  else scrollTo0();
}

function scrollTo0() { window.scrollTo({ top: 0 }); }

async function renderExperiment(meta) {
  const f = fieldOf(meta);
  const idx = ready.indexOf(meta), prev = ready[(idx - 1 + ready.length) % ready.length], next = ready[(idx + 1) % ready.length];
  document.title = `${meta.title} – Schlüssellabor Physik`;
  app.innerHTML = `
  <div class="wrap">
    <header class="xhead has-img" style="--img:url(${imgUrl(meta.id)})">
      <div class="crumb"><a href="#start">Übersicht</a><span>›</span><a href="#feld-${f.id}">${f.short}</a><span>›</span><span>${meta.title}</span></div>
      <div class="row"><h1 style="font-size:clamp(30px,4vw,48px)">${meta.title}</h1>
        <div class="bar"><a class="btn small" href="#${prev.id}">‹ ${prev.short || prev.title}</a><a class="btn small" href="#${next.id}">${next.short || next.title} ›</a></div></div>
      <p class="x-intro">${meta.teaser}</p>
    </header>
    <div class="lab"><div class="stage ratio"><div class="loading">Versuchsaufbau wird geladen …</div></div><aside class="controls" aria-label="Bedienfeld"></aside></div>
    <div class="tabs">
      <div class="tablist" role="tablist">
        ${[['messwerte', ARTEN[KERN[meta.id].art].tab], ['durchfuehrung', 'Durchführung'], ['theorie', 'Physik dahinter'], ['geraet', 'Apparatur'], ['abi', 'Abi-Check']]
          .map(([k, l], i) => `<button role="tab" id="tab-${k}" aria-controls="pn-${k}" aria-selected="${!i}">${l}</button>`).join('')}
      </div>
      ${['messwerte', 'durchfuehrung', 'theorie', 'geraet', 'abi'].map((k, i) => `<div class="tabpanel" role="tabpanel" id="pn-${k}" aria-labelledby="tab-${k}" ${i ? 'hidden' : ''}></div>`).join('')}
    </div>
  </div>`;
  scrollTo0();
  const tl = app.querySelector('.tablist');
  tl.addEventListener('click', e => {
    const b = e.target.closest('[role=tab]'); if (!b) return;
    for (const t of tl.children) { const on = t === b; t.setAttribute('aria-selected', on); document.getElementById(t.getAttribute('aria-controls')).hidden = !on; }
    window.dispatchEvent(new Event('resize'));
  });
  const stage = app.querySelector('.stage'), controls = app.querySelector('.controls');
  const panel = k => app.querySelector('#pn-' + k);
  let mod, inst;
  try {
    mod = (await import(`../experiments/${meta.id}.js`)).default;
    const d = mod.docs || {};
    for (const k of ['durchfuehrung', 'theorie', 'geraet', 'abi']) panel(k).innerHTML = `<div class="prose">${d[k] || '<p class="muted">Folgt.</p>'}</div>`;
    renderTex(app);
    if (mod.intro) app.querySelector('.x-intro').innerHTML = mod.intro;
    inst = await mod.mount({ stage, controls, messwerte: panel('messwerte'), meta, ui, Chart, csvTools, fit });
    stage.querySelector(':scope > .loading')?.remove();
    rahmen(panel('messwerte'), meta);
    renderTex(app);
  } catch (err) {
    console.error(err);
    const ld = stage.querySelector(':scope > .loading') || stage.appendChild(Object.assign(document.createElement('div'), { className: 'loading' }));
    ld.innerHTML = `Der Versuch konnte nicht geladen werden.<br><span class="muted mono" style="font-size:12px">${String(err.message || err)}</span>`;
  }
  cleanup = () => inst?.destroy?.();
}

// Tab „Auswertung“: oben der Kern des Versuchs, unten eigene Notizen, dazu das Protokoll als PDF
function rahmen(p, meta) {
  const { el, button } = ui, feld = el('textarea', { placeholder: 'Eigene Beobachtungen und Deutung in ganzen Sätzen', 'aria-label': 'Beobachtung und Deutung' });
  p.prepend(el('div', { class: 'nurdruck' }, el('h1', { style: 'font-size:24pt' }, meta.title), el('p', {}, 'Versuchsprotokoll · Name: ______________________   Datum: ' + new Date().toLocaleDateString('de-DE'))),
    el('div', { class: 'kern' }, el('p', {}, KERN[meta.id].kern), button('Protokoll als PDF', () => drucke(p, feld), 'btn')));
  p.append(el('section', { class: 'chartbox notizen' }, el('h4', {}, 'Beobachtung und Deutung'), feld));
}
// Drucken: helle Diagramme, leere Teile weglassen, Notizfelder in voller Höhe
function drucke(p, feld) {
  const leer = [];
  for (const b of p.querySelectorAll('.tblwrap,.albumbox')) if (b.querySelector('.empty')) leer.push(b);
  for (const d of p.querySelectorAll('details.vert:not([open])')) leer.push(d);
  if (!feld.value.trim()) leer.push(feld.closest('section'));
  leer.forEach(b => b.classList.add('leer-druck')); druckfarben(true);
  for (const t of p.querySelectorAll('textarea')) { t.dataset.h = t.style.height; t.style.height = Math.max(24, t.scrollHeight) + 'px'; }
  const ende = () => { druckfarben(false); leer.forEach(b => b.classList.remove('leer-druck')); for (const t of p.querySelectorAll('textarea')) t.style.height = t.dataset.h || ''; };
  window.addEventListener('afterprint', ende, { once: true });
  setTimeout(() => window.print(), 60);
}

function route() {
  cleanup?.(); cleanup = null;
  const h = decodeURIComponent(location.hash.slice(1));
  const e = byId(h);
  if (e && e.status === 'bereit') renderExperiment(e);
  else renderHome(h.startsWith('feld-') ? h : null);
}
window.addEventListener('hashchange', route);
route();

// Formeln in den Texten mit KaTeX setzen (Blockformeln: .formula.tex, im Text: .tex)
function renderTex(root) {
  const go = () => { for (const e of root.querySelectorAll('.tex:not([data-done])')) { try { window.katex.render(e.textContent, e, { displayMode: e.classList.contains('formula'), throwOnError: false, strict: 'ignore' }); e.dataset.done = '1'; } catch (err) { console.error(err); } } };
  if (window.katex) go(); else window.addEventListener('load', go, { once: true });
}
