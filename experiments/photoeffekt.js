// ============================================================================
//  Schlüsselexperiment: Photoeffekt – Gegenfeldmethode, Bestimmung von h
//  2D-Aufbau (SVG): Quecksilberdampflampe, Interferenzfilter, Fotozelle,
//  Gegenspannungsquelle und Messverstärker (nA) bzw. Elektrometer (Kondensatormethode).
//  Modell: I(U) = I_ph·(1 − U/U₀)² für U < U₀, dazu ein kleiner Gegenstrom aus der Anode.
// ============================================================================
import { pult, vorrat, taster, seite, dia } from '../js/lib/griffe.js';
import { viewHost } from '../js/lib/views.js';
import { beobachtungsreihe } from '../js/lib/beobachten.js';
const E = 1.602176634e-19, H = 6.62607015e-34, C0 = 299792458;
const LINES = [
  { id: 'gelb', name: 'gelb', nm: 578.0, qe: 0.30 },
  { id: 'gruen', name: 'grün', nm: 546.1, qe: 0.55 },
  { id: 'blau', name: 'blau', nm: 435.8, qe: 0.85 },
  { id: 'violett', name: 'violett', nm: 404.7, qe: 0.70 },
  { id: 'uv', name: 'UV', nm: 365.0, qe: 1.00 }
];
const W_EFF = 1.78 + (Math.random() * 0.1 - 0.05);  // effektive Austrittsarbeit inkl. Kontaktspannung, eV
const I_REV = 0.003;                                 // Gegenstrom aus der Anode, Anteil von I_ph (macht U₀ einige Prozent zu klein)
const U0of = l => Math.max(0, 1239.84 / l.nm - W_EFF);

function lineColor(id) { return { gelb: '#ffd84a', gruen: '#62e06e', blau: '#4f8dff', violett: '#9a5cff', uv: '#b98cff' }[id]; }

const svgMarkup = () => `
<svg viewBox="0 0 1000 620" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans, system-ui, sans-serif" role="img" aria-label="Quecksilberdampflampe, Filter, Fotozelle mit Kathode und Anode, Gegenspannungsquelle und Messverstärker">
<defs>
  <linearGradient id="pBench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2024"/><stop offset="1" stop-color="#121518"/></linearGradient>
  <linearGradient id="pBox" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4046"/><stop offset="1" stop-color="#23282c"/></linearGradient>
  <radialGradient id="pGlass" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#9fb4c2" stop-opacity=".18"/><stop offset=".85" stop-color="#9fb4c2" stop-opacity=".05"/><stop offset="1" stop-color="#cfe2ee" stop-opacity=".35"/></radialGradient>
  <linearGradient id="pCath" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a4a28"/><stop offset="1" stop-color="#c9a85a"/></linearGradient>
  <filter id="pGlow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="pSh" x="-10%" y="-10%" width="130%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#000" flood-opacity=".55"/></filter>
  <g id="pSock"><circle r="8" fill="currentColor" stroke="#000" stroke-opacity=".5"/><circle r="3.4" fill="#c8a24a"/></g>
</defs>
<rect width="1000" height="620" fill="url(#pBench)"/>
<!-- Lampe -->
<g filter="url(#pSh)">
  <rect x="40" y="110" width="150" height="150" rx="10" fill="url(#pBox)" stroke="#4a5157"/>
  <rect x="80" y="260" width="70" height="40" fill="#2a2f33"/><rect x="60" y="296" width="110" height="10" rx="3" fill="#3a4045"/>
</g>
<circle id="pLampGlow" cx="115" cy="185" r="34" fill="#c9d6ff" opacity=".0" filter="url(#pGlow)"/>
<rect x="104" y="150" width="22" height="70" rx="11" fill="#dfe8ff" opacity=".35"/>
<rect x="190" y="168" width="34" height="34" fill="#2a2f33" stroke="#4a5157"/>
<text x="115" y="132" fill="#c9c3ba" font-size="12" text-anchor="middle">Hg-Dampflampe</text>
<circle id="pLampLed" cx="58" cy="246" r="4" fill="#333"/>
<!-- Filter -->
<g filter="url(#pSh)"><rect x="262" y="140" width="22" height="90" rx="3" fill="#30363b" stroke="#4b5257"/></g>
<rect id="pFilter" x="266" y="160" width="14" height="50" rx="2" fill="#62e06e" opacity=".8"/>
<text x="273" y="128" fill="#c9c3ba" font-size="12" text-anchor="middle">Filter</text>
<text id="pFilterLbl" x="273" y="252" fill="#8e979d" font-size="11" text-anchor="middle">546 nm</text>
<!-- Linse/Blende -->
<path d="M340 150 Q352 185 340 220 Q328 185 340 150Z" fill="#9fc4ff" opacity=".25" stroke="#9fc4ff" stroke-opacity=".5"/>
<text x="340" y="252" fill="#8e979d" font-size="11" text-anchor="middle" id="pIntLbl">Blende 100 %</text>
<!-- Lichtbündel -->
<path id="pBeam1" d="M224 175 L262 172 L262 198 L224 195Z" fill="#dfe8ff" opacity=".35"/>
<path id="pBeam2" d="M284 172 L340 168 L655 172 L655 198 L340 202 L284 198Z" fill="#62e06e" opacity=".35"/>
<!-- Fotozelle -->
<g filter="url(#pSh)"><rect x="520" y="300" width="120" height="28" rx="4" fill="#2a2f33"/></g>
<circle cx="580" cy="185" r="112" fill="url(#pGlass)" stroke="#9fb4c2" stroke-opacity=".5" stroke-width="1.4"/>
<rect x="560" y="290" width="40" height="14" fill="#9fb4c2" opacity=".25"/>
<path d="M640 115 A88 88 0 0 1 640 255" fill="none" stroke="url(#pCath)" stroke-width="10"/>
<path d="M640 115 A88 88 0 0 1 640 255" fill="none" stroke="#e8c97a" stroke-width="2" opacity=".5"/>
<text x="700" y="110" fill="#c9c3ba" font-size="12">Kathode (Kalium)</text>
<circle cx="600" cy="185" r="18" fill="none" stroke="#c9d0d4" stroke-width="2.2"/>
<line x1="600" y1="203" x2="600" y2="300" stroke="#c9d0d4" stroke-width="2"/>
<text x="560" y="150" fill="#c9c3ba" font-size="12" text-anchor="end">Anode (Ring)</text>
<line x1="700" y1="185" x2="700" y2="300" stroke="#c9a85a" stroke-width="2"/>
<g id="pPhotons" fill="none" stroke-width="1.8" stroke-linecap="round" filter="url(#pGlow)"></g>
<g id="pElectrons" fill="#9fe6ff" filter="url(#pGlow)"></g>
<text x="580" y="58" fill="#c9c3ba" font-size="12" text-anchor="middle">Fotozelle (Vakuum)</text>
<!-- Leitungen -->
<g fill="none" stroke-width="5" stroke-linecap="round" opacity=".95">
  <path d="M600 300 V360 H430 V420" stroke="#c4231b"/>
  <path d="M700 300 V360 H780 V420" stroke="#59626a"/>
  <path d="M470 470 H720" stroke="#1f4fb8"/>
</g>
<!-- Gegenspannungsquelle -->
<g filter="url(#pSh)"><rect x="340" y="420" width="250" height="150" rx="10" fill="url(#pBox)" stroke="#4a5157"/></g>
<text x="356" y="444" fill="#c9c3ba" font-size="13">Gegenspannung 0 … 3 V</text>
<rect x="356" y="456" width="150" height="50" rx="4" fill="#170807" stroke="#3a1a17"/>
<text id="pDispU" x="496" y="493" text-anchor="end" fill="#ff6a4d" font-size="30" font-family="IBM Plex Mono, monospace" filter="url(#pGlow)">0.000</text>
<text x="512" y="500" fill="#ff6a4d" font-size="12">V</text>
<text x="356" y="536" fill="#8e979d" font-size="11">+ an der Kathode, − an der Anode</text>
<use href="#pSock" x="430" y="556" color="#c4231b"/><use href="#pSock" x="470" y="556" color="#1f4fb8"/>
<!-- Messverstärker -->
<g filter="url(#pSh)"><rect x="640" y="420" width="300" height="150" rx="10" fill="#d9dbd7" stroke="#a9aca7"/></g>
<rect x="652" y="432" width="276" height="22" rx="4" fill="#1f4fb8"/>
<text id="pAmpTitle" x="790" y="448" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="600">Messverstärker · Strom</text>
<rect x="652" y="462" width="276" height="62" rx="5" fill="#0b1410" stroke="#1d2a23"/>
<text id="pAmpLbl" x="662" y="478" fill="#7ea592" font-size="10">Fotostrom</text>
<text id="pDispI" x="916" y="512" text-anchor="end" fill="#b7ffd6" font-size="30" font-family="IBM Plex Mono, monospace" filter="url(#pGlow)">0,000 nA</text>
<use href="#pSock" x="720" y="550" color="#1f4fb8"/><use href="#pSock" x="780" y="550" color="#151515"/>
<text x="840" y="554" fill="#444" font-size="11" id="pAmpRange">Bereich 10 nA</text>
<!-- Energieskizze (Modell) -->
<g id="pModel" opacity="0"><g transform="translate(40 340)">
  <rect width="270" height="230" rx="10" fill="#101316" stroke="#262d33"/>
  <text x="14" y="24" fill="#8e979d" font-size="12">Energiebilanz eines Elektrons</text>
  <g id="pBars"></g>
</g></g>
</svg>`;

export default {
  intro: 'Licht einer Quecksilberdampflampe löst Elektronen aus der Kathode einer Fotozelle. Eine Gegenspannung bremst sie ab. Bei welcher Spannung <i>U₀</i> kein Strom mehr fließt, hängt nur von der Frequenz des Lichts ab – nicht von seiner Helligkeit. Aus <i>U₀(f)</i> bestimmt ihr das Planck’sche Wirkungsquantum <i>h</i>.',
  docs: {
    durchfuehrung: `
<h3>Aufbau</h3>
<p>Das Licht einer Quecksilberdampflampe fällt durch ein Interferenzfilter (eine Spektrallinie) und eine Irisblende auf die Kathode einer Vakuum-Fotozelle. Zwischen Kathode und Ringanode liegt eine regelbare <b>Gegenspannung</b>: Die Anode ist negativ gegenüber der Kathode. Ein empfindlicher Messverstärker misst den Fotostrom (Nanoampere).</p>
<h3>Durchführung (Gegenfeldmethode)</h3>
<ol>
<li>Lampe einschalten und einige Minuten warten, bis sie ihre volle Helligkeit erreicht (hier verkürzt).</li>
<li>Filter wählen. Bei <i>U</i> = 0 fließt der größte Fotostrom.</li>
<li>Gegenspannung langsam erhöhen, bis der Strom gerade null ist. Diese Spannung ist <i>U₀</i>. <b>U₀ übernehmen</b>.</li>
<li>Für alle fünf Linien wiederholen. Zusätzlich bei einer Linie die Blende verändern: Was passiert mit dem Strom, was mit <i>U₀</i>?</li>
<li>Optional: <b>Kennlinie aufnehmen</b> zeigt den ganzen Verlauf <i>I(U)</i>.</li>
</ol>
<h3>Variante: Kondensatormethode</h3>
<p>Ohne äußere Spannung lädt sich die Fotozelle selbst auf, bis keine Elektronen mehr die Anode erreichen. Ein Elektrometerverstärker (sehr großer Eingangswiderstand) zeigt dann direkt <i>U₀</i>. Bei schwachem Licht dauert das Aufladen länger, der Endwert bleibt gleich.</p>
<div class="callout">Sicherheit: Die Hg-Lampe sendet UV-Strahlung aus. Nicht direkt in die Lampe blicken, Gehäuse geschlossen lassen. Die heiße Lampe nicht berühren.</div>`,
    theorie: `
<h3>Einstein’sche Gleichung</h3>
<p>Licht besteht aus Photonen der Energie <i>E = h·f</i>. Ein Photon gibt seine ganze Energie an ein Elektron ab. Ein Teil wird gebraucht, um das Elektron aus dem Metall zu lösen (Austrittsarbeit <i>W<sub>A</sub></i>), der Rest ist Bewegungsenergie:</p>
<span class="formula tex">h f = W_A + E_{\\text{kin,max}}</span>
<h3>Gegenfeldmethode</h3>
<p>Die schnellsten Elektronen erreichen die Anode gerade nicht mehr, wenn ihre Bewegungsenergie gleich der Arbeit im Gegenfeld ist:</p>
<span class="formula tex">e\\, U_0 = E_{\\text{kin,max}} \\quad\\Rightarrow\\quad U_0 = \\frac{h}{e}\\, f - \\frac{W_A}{e}</span>
<p>Im <i>U₀</i>-<i>f</i>-Diagramm liegen die Messpunkte auf einer Geraden. Die <b>Steigung ist <span class="tex">\\frac{h}{e}</span></b>, der Achsenabschnitt <span class="tex">-\\frac{W_A}{e}</span>. Der Schnittpunkt mit der f-Achse ist die Grenzfrequenz <span class="tex">f_G = \\frac{W_A}{h}</span>.</p>
<h3>Was die Wellenvorstellung nicht erklärt</h3>
<ul><li><i>U₀</i> hängt nicht von der Lichtintensität ab, nur von der Frequenz.</li>
<li>Unterhalb der Grenzfrequenz werden auch bei großer Helligkeit keine Elektronen ausgelöst.</li>
<li>Der Strom setzt ohne Verzögerung ein.</li></ul>
<h3>Modellgrenzen und Fehlerquellen</h3>
<ul><li>Zwischen Kathode und Anode besteht eine Kontaktspannung. Sie verschiebt alle <i>U₀</i>-Werte gleich, verändert die Steigung also nicht. Die gemessene „Austrittsarbeit“ ist deshalb eine effektive Größe.</li>
<li>Auch aus der Anode werden einige Elektronen ausgelöst. Dieser kleine Gegenstrom lässt den Strom schon kurz vor <i>U₀</i> null werden – die Werte fallen etwas zu klein aus.</li>
<li>Der Stromverlauf vor <i>U₀</i> ist hier vereinfacht als Parabel angesetzt.</li></ul><h3>Was die Modellansicht zeigt</h3><ul><li><b>Photonen</b> als Wellenpakete mit der Farbe und (vergrößerten) Wellenlänge des Filters.</li><li>Jedes Photon kann <b>höchstens ein Elektron</b> auslösen. Mehr Licht bedeutet mehr Photonen und mehr Elektronen, aber nicht schnellere.</li><li><b>Elektronen</b> starten mit verschiedenen Energien (höchstens h·f − W<sub>A</sub>), werden im Gegenfeld abgebremst und kehren um, wenn ihre Energie nicht reicht.</li><li>Die <b>Energiebilanz</b> vergleicht h·f, W<sub>A</sub>, E<sub>kin,max</sub> und e·U.</li></ul>`,
    geraet: `
<table class="spec"><tbody>
<tr><td>Lichtquelle</td><td>Hg-Hochdrucklampe, Linien 578 · 546 · 436 · 405 · 365 nm</td></tr>
<tr><td>Filter</td><td>Interferenzfilter je Linie, Irisblende</td></tr>
<tr><td>Fotozelle</td><td>Kalium-Kathode (Kugelschicht), Ringanode, Vakuum</td></tr>
<tr><td>Gegenspannung</td><td>0 … 3 V, Auflösung 1 mV</td></tr>
<tr><td>Messverstärker</td><td>Strom 10 nA (Rauschen ≈ 5 pA) · Elektrometer Rᵢ &gt; 10¹³ Ω</td></tr>
</tbody></table>
<p class="muted" style="margin-top:12px">Literaturwert: h = 6,626·10⁻³⁴ J·s, h/e = 4,136·10⁻¹⁵ V·s. Schulmessungen liegen meist innerhalb von 5–10 %.</p>`,
    abi: `
<details class="q"><summary>Erkläre, warum U₀ nicht von der Lichtintensität abhängt. <span class="op">AFB II</span></summary><p>Höhere Intensität bedeutet mehr Photonen pro Sekunde, nicht energiereichere. Jedes Elektron erhält die Energie genau eines Photons h·f. Die maximale Bewegungsenergie und damit U₀ bleiben gleich; nur die Zahl der Elektronen (der Strom) wächst.</p></details>
<details class="q"><summary>Gemessen: U₀ = 1,62 V bei 365 nm und U₀ = 0,36 V bei 578 nm. Bestimme h und W<sub>A</sub>. <span class="op">AFB II</span></summary><p>f₁ = c/λ = 8,21·10¹⁴ Hz, f₂ = 5,19·10¹⁴ Hz. h/e = ΔU₀/Δf = 1,26 V / 3,02·10¹⁴ Hz ≈ 4,17·10⁻¹⁵ V·s ⇒ h ≈ 6,7·10⁻³⁴ J·s. W<sub>A</sub> = h·f₂ − e·U₀ ≈ 2,16 eV − 0,36 eV ≈ 1,8 eV.</p></details>
<details class="q"><summary>Berechne die Grenzwellenlänge für W<sub>A</sub> = 1,8 eV. Wird die Zelle von rotem Licht (650 nm) ausgelöst? <span class="op">AFB II</span></summary><p>λ<sub>G</sub> = h·c/W<sub>A</sub> = 1240 eV·nm / 1,8 eV ≈ 690 nm. Rotes Licht mit 650 nm hat genug Energie (1,91 eV), es fließt ein kleiner Strom; U₀ ≈ 0,1 V.</p></details>
<details class="q"><summary>Begründe, dass die Steigung der U₀-f-Geraden nicht vom Kathodenmaterial abhängt. <span class="op">AFB III</span></summary><p>Aus e·U₀ = h·f − W<sub>A</sub> folgt U₀ = (h/e)·f − W<sub>A</sub>/e. Das Material geht nur über W<sub>A</sub> in den Achsenabschnitt ein. Die Steigung h/e ist eine Naturkonstante – Geraden verschiedener Kathoden verlaufen parallel.</p></details>
<details class="q"><summary>Warum steigt der Strom bei der Kondensatormethode bei schwachem Licht langsamer an? <span class="op">AFB II</span></summary><p>Bei schwachem Licht treffen pro Sekunde weniger Elektronen auf die Anode; der Kondensator aus Kathode, Anode und Leitungen lädt sich langsamer auf. Der Endwert U₀ ist aber derselbe, weil er nur von der Energie der einzelnen Elektronen abhängt.</p></details>`
  },

  async mount({ stage, controls, messwerte, ui, Chart, csvTools, fit }) {
    const { el, group, slider, selectBox, segmented, check, button, fmt, gauss, dataTable, toast, display } = ui;

    // ---------------- Zustand und Physik ----------------
    const S = { on: false, warm: 0, line: LINES[1], ap: 1, U: 0, mode: 'gegen', Uel: 0, sweep: null, I: 0 };
    const Iph = () => 4.0e-9 * S.line.qe * S.ap * S.warm;  // A
    function current(U) {
      const U0 = U0of(S.line), ip = Iph();
      const fwd = U < U0 ? ip * (1 - U / U0) ** 2 : 0;
      return fwd - I_REV * ip * (1 - Math.exp(-Math.max(U, 0) / 0.4));
    }
    const Ubrake = () => S.mode === 'gegen' ? S.U : S.Uel; // Spannung, die die Elektronen abbremst

    // ---------------- Bedienfeld ----------------
    const gL = group('Lampe und Filter', { led: true });
    const cOn = check({ label: 'Hg-Lampe einschalten', onChange: v => { S.on = v; gL.led(v); } });
    const sF = selectBox({ label: 'Interferenzfilter', value: 'gruen', options: LINES.map(l => ({ value: l.id, label: `${l.name} – ${fmt(l.nm, 1)} nm` })), onChange: v => { S.line = LINES.find(l => l.id === v); S.Uel = 0; dF.set(`${fmt(C0 / (S.line.nm * 1e-9) / 1e14, 2)}·10¹⁴ Hz`); } });
    const sAp = slider({ label: 'Irisblende (Lichtstärke)', min: 10, max: 100, step: 5, value: 100, unit: '%', onInput: v => { S.ap = v / 100; } });
    gL.append(cOn, sF, sAp);
    const gM = group('Messmethode');
    const segM = segmented({ value: 'gegen', options: [{ value: 'gegen', label: 'Gegenfeld (I = 0)' }, { value: 'kond', label: 'Kondensator' }], onChange: v => { S.mode = v; S.Uel = 0; gU.style.display = v === 'gegen' ? '' : 'none'; } });
    gM.append(segM);
    const gU = group('Gegenspannung', { led: true }); gU.led(true); gU.querySelector('.led').classList.add('g');
    const sU = slider({ label: 'Gegenspannung U', min: 0, max: 3, step: 0.001, value: 0, unit: 'V', digits: 3, onInput: v => { S.U = v; } });
    const fine = el('div', { class: 'bar' }, ...[-0.05, -0.005, 0.005, 0.05].map(d => button((d > 0 ? '+' : '−') + fmt(Math.abs(d), 3), () => sU.set(Math.max(0, Math.min(3, +(S.U + d).toFixed(3))), true))));
    gU.append(sU, fine);
    const gR = group('Messung');
    const dI = display('Anzeige'), dF = display('Frequenz f');
    dF.set(`${fmt(C0 / (S.line.nm * 1e-9) / 1e14, 2)}·10¹⁴ Hz`);
    const bTake = button('U₀ übernehmen', () => take(), 'btn small primary');
    const bSweep = button('Kennlinie aufnehmen', () => startSweep());
    gR.append(dI, dF, el('div', { class: 'bar' }, bTake, bSweep));
    gL.append(button('Beispiel einstellen', () => { cOn.set(true); S.on = true; gL.led(true); sU.set(0.2, true); }));
    controls.append(gL, gM, gU, gR);

    // ---------------- Messwerte ----------------
    const rows = [], curves = [];
    const tbl = dataTable([
      { key: 'farbe', label: 'Linie', fmt: v => v }, { key: 'nm', label: 'λ in nm', digits: 1 },
      { key: 'f', label: 'f in 10¹⁴ Hz', fmt: v => fmt(v / 1e14, 3) }, { key: 'ap', label: 'Blende in %', fmt: v => fmt(v * 100, 0) },
      { key: 'meth', label: 'Methode', fmt: v => v }, { key: 'U0', label: 'U₀ in V', digits: 3 }
    ], { onDelete: i => { rows.splice(i, 1); redraw(); } });
    const figA = el('div', { class: 'fig' }), figB = el('div', { class: 'fig' });
    const chA = new Chart(figA, { xlabel: 'f in 10¹⁴ Hz', ylabel: 'U₀ in V', xmin: 0, xgrow: true });
    const chB = new Chart(figB, { xlabel: 'U in V', ylabel: 'I in nA' });
    const resA = el('div', { class: 'result' });
    // Zwei Kennlinien zum Vergleich, fertig aufgenommen
    function zwei(...L) {
      if (S.sweep) { S.sweep = null; bSweep.disabled = false; } cOn.set(true); S.on = true; gL.led(true); S.warm = 1; segM.set('gegen'); S.mode = 'gegen'; gU.style.display = ''; curves.length = 0; const F = ['#ffd27a', '#86dcff'];
      L.forEach(([id, ap], i) => { sF.set(id); S.line = LINES.find(l => l.id === id); sAp.set(ap * 100); S.ap = ap; const c = { name: `${S.line.name}, Blende ${Math.round(ap * 100)} %`, color: F[i], pts: [] }; for (let U = 0; U <= 2.001; U += 0.01) c.pts.push([+U.toFixed(2), +((current(U) + gauss(5e-12)) * 1e9).toFixed(4)]); curves.push(c); });
      dF.set(`${fmt(C0 / (S.line.nm * 1e-9) / 1e14, 2)}·10¹⁴ Hz`); redraw(); figB.closest('.chartbox').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    const reihe = beobachtungsreihe({
      titel: 'Helligkeit oder Farbe?', frage: 'Der Knopf nimmt zwei Kennlinien auf. Vergleicht sie im Diagramm darunter: Höhe des Stroms bei U = 0 und die Spannung U₀, bei der kein Strom mehr fließt.', knopf: 'Zwei Kennlinien aufnehmen', antworten: [{ value: 'g', label: 'wird größer' }, { value: '=', label: 'bleibt gleich' }, { value: 'k', label: 'wird kleiner' }],
      faelle: [{ id: 'I', text: 'Helleres Licht derselben Farbe: der Fotostrom', tun: () => { zwei(['blau', 0.4], ['blau', 1]); reihe.melde('I', 'g'); return false; }, warum: 'Mehr Photonen lösen mehr Elektronen aus.' }, { id: 'U', text: 'Helleres Licht derselben Farbe: die Spannung U₀', tun: () => { zwei(['blau', 0.4], ['blau', 1]); reihe.melde('U', '='); return false; }, warum: 'Das einzelne Elektron bekommt nicht mehr Energie. Nach dem Wellenmodell müsste es das.' },
        { id: 'f', text: 'Violett statt Grün: die Spannung U₀', tun: () => { zwei(['gruen', 1], ['violett', 1]); reihe.melde('f', 'g'); return false; }, warum: 'Die Frequenz ist höher, jedes Photon bringt mehr Energie mit.' }],
      regel: { text: ['Die Energie der Elektronen hängt von der ', { opt: ['Helligkeit', 'Frequenz'], ok: 1 }, ' des Lichts ab. Die Anzahl der Elektronen hängt von der ', { opt: ['Helligkeit', 'Frequenz'], ok: 0 }, ' ab. Licht gibt seine Energie also ', { opt: ['gleichmäßig verteilt', 'in Portionen der Größe h·f'], ok: 1 }, ' ab.'] }
    });
    messwerte.append(reihe.el,
      el('div', { class: 'data' },
        el('div', { class: 'chartbox' }, el('h4', {}, 'Auswertung: U₀ über f'), figA, resA,
          csvTools(() => ({ meta: ['Photoeffekt – Gegenfeldmethode'], columns: [{ key: 'farbe', label: 'Linie' }, { key: 'nm', label: 'lambda in nm' }, { key: 'f', label: 'f in Hz' }, { key: 'ap', label: 'Blende' }, { key: 'meth', label: 'Methode' }, { key: 'U0', label: 'U0 in V' }], rows }), 'photoeffekt_messreihe', { datei: false })),
        el('div', { class: 'chartbox' }, el('h4', {}, 'Kennlinien I(U)'), figB,
          el('p', { class: 'muted', style: 'font-size:13px;margin:8px 0 0' }, 'U₀ ist die Spannung, bei der die Kurve die U-Achse erreicht.'),
          csvTools(() => ({ meta: ['Photoeffekt – Kennlinien'], columns: [{ key: 'kurve', label: 'Kennlinie' }, { key: 'U', label: 'U in V' }, { key: 'I', label: 'I in nA' }], rows: curves.flatMap(c => c.pts.map(p => ({ kurve: c.name, U: p[0], I: p[1] }))) }), 'photoeffekt_kennlinien'))),
      el('div', { style: 'height:14px' }), tbl);
    function redraw() {
      tbl.render(rows);
      const pts = rows.map(r => [r.f / 1e14, r.U0]);
      const f = pts.length >= 2 ? fit.linFit(pts.map(p => p[0]), pts.map(p => p[1])) : null;
      chA.set([{ points: pts, color: '#f2ac74', mode: 'dot', name: 'Messwerte' }], f ? [{ f: f.f, color: '#ab93ff', name: 'Ausgleichsgerade' }] : []);
      if (f && new Set(rows.map(r => r.nm)).size >= 2) {
        const he = f.a / 1e14, h = he * E, W = -f.b, fg = -f.b / f.a;
        resA.innerHTML = `<div><span>Steigung h/e</span><br><b>${fmt(he / 1e-15, 3)}·10⁻¹⁵ V·s</b></div><div><span>Planck’sches Wirkungsquantum</span><br><b>h = ${fmt(h / 1e-34, 2)}·10⁻³⁴ J·s</b></div><div><span>Abweichung</span><br><b>${fmt((h / H - 1) * 100, 1)} %</b></div><div><span>Austrittsarbeit (effektiv)</span><br><b>${fmt(W, 2)} eV</b></div><div><span>Grenzfrequenz</span><br><b>${fmt(fg, 2)}·10¹⁴ Hz</b></div>`;
      } else resA.innerHTML = '<span>Mindestens zwei verschiedene Spektrallinien messen.</span>';
      chB.set(curves.map(c => ({ name: c.name, color: c.color, points: c.pts })));
    }
    redraw();
    const Ufinal = () => { let lo = 0, hi = U0of(S.line) + 0.01; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; current(m) > 0 ? lo = m : hi = m; } return lo; };
    function take() {
      if (S.warm < 0.9) { toast(S.on ? 'Die Lampe ist noch nicht warm.' : 'Erst die Lampe einschalten.'); return; }
      let U0, meth;
      if (S.mode === 'gegen') {
        if (current(S.U) > 0.05 * Iph() + 3e-12) { toast('Es fließt noch Strom. Gegenspannung weiter erhöhen, bis die Anzeige null zeigt.'); return; }
        if (S.U > U0of(S.line) + 0.15) toast('Hinweis: Die Spannung liegt schon deutlich über dem Wert, bei dem der Strom null wird.');
        U0 = S.U; meth = 'Gegenfeld';
      } else {
        if (S.Uel < 0.97 * Ufinal()) { toast('Die Spannung steigt noch. Warten, bis die Anzeige stehen bleibt.'); return; }
        U0 = S.Uel; meth = 'Kondensator';
      }
      const l = S.line;
      rows.push({ farbe: l.name, nm: l.nm, f: C0 / (l.nm * 1e-9), ap: S.ap, meth, U0: +U0.toFixed(3) }); redraw();
      toast(`Übernommen: ${l.name}, U₀ = ${fmt(U0, 3)} V`);
    }
    function startSweep() {
      if (S.warm < 0.9) { toast('Erst die Lampe einschalten und warten.'); return; }
      if (S.mode !== 'gegen') { segM.set('gegen'); S.mode = 'gegen'; gU.style.display = ''; }
      const c = { name: `${S.line.name}, ${Math.round(S.ap * 100)} %`, color: lineColor(S.line.id), pts: [] }; curves.push(c); if (curves.length > 8) curves.shift();
      S.sweep = { c, U: 0 }; bSweep.disabled = true;
    }

    // ---------------- Teilchenmodell (gemeinsam für 2D und 3D) ----------------
    // Photonen fliegen von der Linse zur Kathode (u: 0 → 1). Trifft eines auf, löst es mit der
    // Quantenausbeute ein Elektron aus: E_kin = h·f − W − (Verlust im Metall), höchstens h·f − W.
    // Elektronen laufen auf die Anode zu (s: 0 → 1) und werden von e·U gebremst.
    const photons = [], electrons = [];
    let photonAcc = 0;
    function stepParticles(dt) {
      photonAcc += dt * 12 * S.ap * S.warm;
      while (photonAcc > 1) { photonAcc -= 1; if (photons.length < 60) photons.push({ u: 0, y: Math.random() * 2 - 1, z: Math.random() * 2 - 1 }); }
      for (let i = photons.length - 1; i >= 0; i--) {
        const p = photons[i]; p.u += dt * 0.9;
        if (p.u >= 1) {
          photons.splice(i, 1);
          if (Math.random() < 0.35 + 0.6 * S.line.qe && electrons.length < 60) {
            const ek = U0of(S.line) * Math.sqrt(Math.random()); // viele Elektronen verlieren im Metall Energie
            electrons.push({ s: 0, v: Math.sqrt(ek) + 0.02, ek, y: p.y * 0.85, z: p.z * 0.85, flash: 0.25, age: 0 });
          }
        }
      }
      const Ub = Ubrake();
      for (let i = electrons.length - 1; i >= 0; i--) {
        const e = electrons[i]; e.flash -= dt; e.age += dt; if (e.age > 6) { electrons.splice(i, 1); continue; }
        // normiert: v² = ek − U·s  (Energiesatz), Laufzeit-Skalierung nur für die Darstellung
        const a = Ub / 2; e.v -= a * dt * 1.6; e.s += e.v * dt * 1.6;
        if (e.s >= 1) { electrons.splice(i, 1); continue; }          // an der Anode angekommen
        if (e.s < 0) { electrons.splice(i, 1); continue; }           // zurück zur Kathode
      }
    }

    // ---------------- Ansicht 2D ----------------
    async function view2d(box, MM) {
      box.insertAdjacentHTML('beforeend', svgMarkup());
      const svg = box.querySelector('svg'), q = id => svg.querySelector('#' + id), NS = 'http://www.w3.org/2000/svg';
      const eg = q('pElectrons'), pg = q('pPhotons');
      const CX = 586.7, AX = 600, AY = 185;
      let raf = 0, barAcc = 0;
      function energyBars() {
        const hf = 1239.84 / S.line.nm, W = W_EFF, ek = Math.max(0, hf - W), sc = 46, base = 205, x = 30;
        const bar = (x, h, y, col, txt) => `<rect x="${x}" y="${(y - h).toFixed(1)}" width="44" height="${Math.max(0, h).toFixed(1)}" rx="3" fill="${col}"/><text x="${x + 22}" y="${(y - h - 6).toFixed(1)}" fill="#c7c1b7" font-size="11" text-anchor="middle">${txt}</text>`;
        let h = bar(x, hf * sc, base, lineColor(S.line.id), `h·f = ${fmt(hf, 2)} eV`);
        h += bar(x + 80, W * sc, base, '#5b6268', `W = ${fmt(W, 2)}`) + bar(x + 80, ek * sc, base - W * sc, '#86dcff', 'E_kin,max');
        const eu = Ubrake();
        h += bar(x + 160, Math.min(eu, 3) * sc, base, eu >= ek - 1e-3 ? '#ff4b3e' : '#ff8a7a', `e·U = ${fmt(eu, 2)} eV`);
        h += `<line x1="20" y1="${base}" x2="250" y2="${base}" stroke="#4a545c"/>`;
        q('pBars').innerHTML = h;
      }
      function frame() {
        raf = requestAnimationFrame(frame);
        const col = lineColor(S.line.id), model = MM.model;
        q('pFilter').setAttribute('fill', col); q('pFilterLbl').textContent = `${Math.round(S.line.nm)} nm`;
        q('pIntLbl').textContent = `Blende ${Math.round(S.ap * 100)} %`; q('pBeam2').setAttribute('fill', col);
        q('pAmpTitle').textContent = S.mode === 'gegen' ? 'Messverstärker · Strom' : 'Elektrometerverstärker · Spannung';
        q('pAmpLbl').textContent = S.mode === 'gegen' ? 'Fotostrom' : 'Spannung an der Fotozelle';
        q('pAmpRange').textContent = S.mode === 'gegen' ? 'Bereich 10 nA' : 'Bereich 3 V';
        q('pLampGlow').setAttribute('opacity', (S.warm * 0.85).toFixed(2)); q('pLampLed').setAttribute('fill', S.on ? '#7fd6a0' : '#333');
        q('pBeam1').setAttribute('opacity', (S.warm * 0.4).toFixed(2));
        q('pBeam2').setAttribute('opacity', (S.warm * (0.12 + 0.3 * S.ap) * (model ? 0.45 : 1)).toFixed(2));
        q('pDispU').textContent = (S.mode === 'gegen' ? S.U : 0).toFixed(3);
        q('pDispI').textContent = S.mode === 'gegen' ? `${fmt(S.I * 1e9, 3)} nA` : `${fmt(S.Uel, 3)} V`;
        q('pModel').setAttribute('opacity', model ? 1 : 0);
        // Photonen als Wellenpakete
        const lamPx = S.line.nm / 42;
        let ph = '';
        if (model) for (const p of photons) {
          const x = 300 + p.u * 340, y = 185 + p.y * 14 * (1 - p.u * 0.2);
          let d = `M${(x - 18).toFixed(1)} ${y.toFixed(1)}`;
          for (let k = 1; k <= 18; k++) { const xx = x - 18 + k * 2, env = Math.sin(Math.PI * k / 18); d += ` L${xx.toFixed(1)} ${(y - Math.sin(k * 2 / lamPx * 2 * Math.PI) * 4 * env).toFixed(1)}`; }
          ph += `<path d="${d}"/>`;
        }
        pg.innerHTML = ph; pg.setAttribute('stroke', col);
        // Elektronen
        let eh = '';
        if (model) for (const e of electrons) {
          const ang = e.y * 0.85, sx = CX + 88 * Math.cos(ang) - 5, sy = 185 + 88 * Math.sin(ang);
          const f = Math.max(0, e.s); const x = sx + (AX + 14 - sx) * f, y = sy + (AY - sy) * f;
          eh += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.8"/>`;
          if (e.flash > 0) eh += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${(9 * e.flash / 0.25).toFixed(1)}" fill="none" stroke="#fff" stroke-opacity="${(e.flash * 3).toFixed(2)}"/>`;
        }
        eg.innerHTML = eh;
        barAcc += 1; if (model && barAcc % 6 === 0) energyBars();
      }
      raf = requestAnimationFrame(frame);
      return { destroy() { cancelAnimationFrame(raf); } };
    }

    // ---------------- Ansicht 3D ----------------
    async function view3d(box, MM) {
      const { createLab, mats, cable, powerSupply, socket, label, glassMaterial, glowPool } = await import('../js/lib/lab3d.js');
      const G3 = await import('../js/lib/geraete.js');
      const lab = await createLab(box, { cam: [0.1, 0.36, 0.86], target: [-0.1, 0.1, 0.04], table: [2.6, 1.4], bloom: [0.9, 0.5, 0.82], room: 0.35, minDist: 0.15, maxDist: 2.4, fov: 34 });
      const { THREE, scene } = lab; const M = mats(THREE);
      box.insertAdjacentHTML('beforeend', '<div class="hint">Drehen: ziehen · Zoom: Mausrad · Raum abgedunkelt</div>');
      const YB = 0.15; // Höhe der optischen Achse
      const stand = (x, h = YB - 0.035) => { const g = G3.stativ(THREE, h); g.position.x = x; scene.add(g); return g; };
      // Lampe
      const lamp = new THREE.Group(); lamp.position.set(-0.46, YB, 0); scene.add(lamp);
      const house = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.13), new THREE.MeshStandardMaterial({ color: 0x2c3135, roughness: 0.5, metalness: 0.4 })); house.castShadow = true; lamp.add(house);
      for (let i = 0; i < 6; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.004, 0.002), M.black); v.position.set(0, -0.05 + i * 0.02, 0.066); lamp.add(v); }
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 32), M.housing); snout.rotation.z = Math.PI / 2; snout.position.x = 0.1; lamp.add(snout);
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.024, 32), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, toneMapped: false })); bulb.position.x = 0.1305; bulb.rotation.y = Math.PI / 2; lamp.add(bulb);
      const lampLight = new THREE.PointLight(0xc9d6ff, 0, 1.2, 1.6); lampLight.position.set(0.16, 0, 0); lamp.add(lampLight);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, YB - 0.075, 0.08), M.housing); leg.position.y = -(YB - 0.075) / 2 - 0.075; lamp.add(leg);
      // Filter
      stand(-0.27);
      const filt = new THREE.Group(); filt.position.set(-0.27, YB, 0); scene.add(filt);
      const frame = G3.rahmen(THREE, 0.07, 0.05, 0.008); filt.add(frame);
      const glassF = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.05), new THREE.MeshPhysicalMaterial({ clearcoat: 1, color: 0x62e06e, emissive: 0x62e06e, emissiveIntensity: 0.12, transparent: true, opacity: 0.75, roughness: 0.1 })); filt.add(glassF);
      // Linse mit Irisblende
      stand(-0.17);
      const lens = new THREE.Group(); lens.position.set(-0.17, YB, 0); scene.add(lens);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 12, 40), M.black); ring.rotation.y = Math.PI / 2; lens.add(ring);
      const lg = new THREE.Mesh(new THREE.SphereGeometry(0.06, 32, 16, 0, Math.PI * 2, 0, 0.55), glassMaterial(THREE)); lg.rotation.z = -Math.PI / 2; lg.position.x = -0.05; lg.scale.set(1, 0.5, 1); lens.add(lg);
      const iris = new THREE.Mesh(new THREE.RingGeometry(0.01, 0.031, 40), new THREE.MeshStandardMaterial({ color: 0x15171a, side: THREE.DoubleSide, roughness: 0.6 })); iris.rotation.y = Math.PI / 2; iris.position.x = 0.008; lens.add(iris);
      // Fotozelle
      const cell = new THREE.Group(); cell.position.set(0.06, YB, 0); scene.add(cell);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.11, YB - 0.05, 0.09), M.housing); base.position.y = -(YB - 0.05) / 2 - 0.05; base.castShadow = true; cell.add(base);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.03, 24), glassMaterial(THREE)); neck.position.y = -0.052; cell.add(neck);
      const bulbG = new THREE.Mesh(new THREE.SphereGeometry(0.045, 64, 48), glassMaterial(THREE)); bulbG.renderOrder = 5; cell.add(bulbG);
      const cath = new THREE.Mesh(new THREE.SphereGeometry(0.041, 48, 32, -Math.PI / 2 + 0.25, Math.PI - 0.5, 0.35, Math.PI - 0.7), new THREE.MeshStandardMaterial({ color: 0xc9a85a, metalness: 1, roughness: 0.35, side: THREE.DoubleSide })); cell.add(cath);
      const anode = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0012, 10, 40), M.steel); anode.rotation.y = Math.PI / 2; anode.position.x = -0.006; cell.add(anode);
      const aStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.035, 8), M.steel); aStem.position.set(-0.006, -0.028, 0); cell.add(aStem);
      const sK = socket(THREE, 'red'), sA = socket(THREE, 'black'); sK.position.set(-0.02, -0.1, 0.046); sA.position.set(0.02, -0.1, 0.046); cell.add(sK, sA);
      // Lichtbündel
      const beamM1 = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const beam1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.13, 24, 1, true), beamM1); beam1.rotation.z = Math.PI / 2; beam1.position.set(-0.335, YB, 0); scene.add(beam1);
      const beamM2 = new THREE.MeshBasicMaterial({ color: 0x62e06e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      const beam2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.1, 24, 1, true), beamM2); beam2.rotation.z = Math.PI / 2; beam2.position.set(-0.22, YB, 0); scene.add(beam2);
      const beam3 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.008, 0.24, 24, 1, true), beamM2); beam3.rotation.z = Math.PI / 2; beam3.position.set(-0.05, YB, 0); scene.add(beam3);
      const spot = new THREE.Mesh(new THREE.CircleGeometry(0.03, 32), new THREE.MeshBasicMaterial({ color: 0x62e06e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
      spot.rotation.y = Math.PI / 2; spot.position.set(0.06 + 0.036, YB, 0); scene.add(spot);
      // Geräte
      const src = powerSupply(THREE, { w: 0.2, h: 0.11, d: 0.17, label: 'Gegenspannung 0 … 3 V', displays: 1, knobs: 1, sockets: ['red', 'blue'] });
      src.position.set(-0.17, 0, 0.21); src.rotation.y = 0.12; src.scale.setScalar(0.85); scene.add(src);
      const amp = powerSupply(THREE, { w: 0.22, h: 0.12, d: 0.17, label: 'Messverstärker', displays: 1, knobs: 1, sockets: ['blue', 'black'], color: 'light', dispColor: ['#b7ffd6', '#0b1410'] });
      amp.position.set(0.27, 0, 0.06); amp.rotation.y = -0.4; scene.add(amp);
      scene.updateMatrixWorld(true);
      const wp = o => o.getWorldPosition(new THREE.Vector3());
      scene.add(cable(THREE, src.socketWorld(0), wp(sK), 0xc4231b, 0.02), cable(THREE, wp(sA), amp.socketWorld(1), 0x151515, 0.02), cable(THREE, src.socketWorld(1), amp.socketWorld(0), 0x1f4fb8, 0.03));
      // ---- Modell ----
      const modelG = new THREE.Group(); scene.add(modelG);
      const phPool = glowPool(THREE, modelG, 60, 0x62e06e, 0.014), ePool = glowPool(THREE, modelG, 60, 0x9fe6ff, 0.008), flPool = glowPool(THREE, modelG, 20, 0xffffff, 0.02);
      const lPh = label(THREE, 'Photon: E = h·f', { color: '#d8ffd0', size: 0.012 }); lPh.position.set(-0.1, YB + 0.045, 0); modelG.add(lPh);
      const lE = label(THREE, 'Elektronen', { color: '#9fe6ff', size: 0.012 }); lE.position.set(0.06, YB + 0.07, 0); modelG.add(lE);
      const anodeW = new THREE.Vector3(0.054, YB, 0);
      // VR: Filter einstecken, Gegenspannung drehen, Lampe und Blende
      const FARBE = { gelb: 0xf2c21a, gruen: 0x3fae4a, blau: 0x2f5fe0, violett: 0x7a35d0, uv: 0x3a2a55 };
      vorrat(lab, { x: -0.43, z: 0.2, text: 'Interferenzfilter', an: sF, je: 5, raster: 0.052, teile: LINES.map(l => ({ v: l.id, name: `Filter ${l.name}, ${fmt(l.nm, 0)} nm`, bau: T => { const g = dia(T, l.name, { w: 0.046, h: 0.05 }), k = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.0045, 32), new T.MeshStandardMaterial({ color: FARBE[l.id], roughness: 0.2, metalness: 0.4 })); k.rotation.x = Math.PI / 2; k.position.y = 0.018; g.add(k); g.rotation.x = -0.25; return g; } })), ziel: () => new THREE.Vector3(-0.27, YB, 0), zielname: 'In den Halter stecken' });
      lab.griff({ art: 'dreh', obj: src.knobs[0], name: 'Gegenspannung U', an: sU });
      taster(lab, amp, { p: [0.05, 0.12, 0.04], dreh: [-Math.PI / 2, 0, 0], name: 'U₀ übernehmen', text: 'U₀', farbe: 0x2f7d46, an: bTake });
      pult(lab, { x: 0.2, z: 0.29, titel: 'Lampe und Messung', teile: [{ art: 'taste', name: 'Hg-Lampe', text: 'Lampe', an: cOn }, { art: 'dreh', name: 'Irisblende', text: 'Blende', an: sAp }, { art: 'wahl', name: 'Messverfahren', text: 'Verfahren', an: segM }, { art: 'taste', name: 'Kennlinie aufnehmen', text: 'Kennlinie', an: bSweep }] });
      const off = lab.onFrame(() => {
        const col = new THREE.Color(lineColor(S.line.id)), w = S.warm, model = MM.model;
        glassF.material.color.copy(col); glassF.material.emissive.copy(col);
        bulb.material.color.setRGB(0.25 + 0.75 * w, 0.27 + 0.73 * w, 0.3 + 0.7 * w); lampLight.intensity = 0.09 * w;
        beamM1.opacity = 0.22 * w; beamM2.color.copy(col); beamM2.opacity = (0.08 + 0.18 * S.ap) * w * (model ? 0.45 : 1);
        spot.material.color.copy(col); spot.material.opacity = 0.5 * S.ap * w;
        iris.geometry.dispose(); iris.geometry = new THREE.RingGeometry(0.004 + 0.022 * S.ap, 0.031, 40);
        src.displays[0].draw((S.mode === 'gegen' ? S.U : 0).toFixed(3), 'V'); src.setKnob(0, S.U / 3);
        amp.displays[0].draw(S.mode === 'gegen' ? fmt(S.I * 1e9, 3) : fmt(S.Uel, 3), S.mode === 'gegen' ? 'nA' : 'V');
        modelG.visible = model; if (!model) return;
        phPool.items.forEach((s, i) => { const p = photons[i]; s.visible = !!p; if (!p) return; s.material.color.copy(col); s.position.set(-0.16 + p.u * 0.25, YB + p.y * 0.016 * (1 - p.u * 0.5), p.z * 0.016 * (1 - p.u * 0.5)); });
        let fi = 0;
        ePool.items.forEach((s, i) => {
          const e = electrons[i]; s.visible = !!e; if (!e) return;
          const start = new THREE.Vector3(0.06 + 0.039 * Math.cos(e.y * 0.6), YB + 0.039 * Math.sin(e.y * 0.6), e.z * 0.02);
          s.position.copy(start).lerp(anodeW, Math.max(0, e.s) * 0.92);
          if (e.flash > 0 && fi < flPool.items.length) { const f = flPool.items[fi++]; f.visible = true; f.position.copy(start); f.material.opacity = e.flash * 4; }
        });
        for (; fi < flPool.items.length; fi++) flPool.items[fi].visible = false;
      });
      return { destroy() { off(); lab.dispose(); } };
    }

    const host = viewHost(stage, { id: 'photoeffekt', views: { '3d': view3d, '2d': view2d }, initial: '3d', modelInfo: 'Photonen, Elektronen und Energiebilanz' });

    // ---------------- Hauptschleife ----------------
    let raf = 0, last = performance.now();
    function loop(now) {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      S.warm += ((S.on ? 1 : 0) - S.warm) * Math.min(1, dt / (S.on ? 1.5 : 0.6));
      if (S.sweep) {
        const Uend = Math.max(2, U0of(S.line) + 0.4);
        S.sweep.U += dt * 0.6; const U = Math.min(S.sweep.U, Uend); sU.set(U); S.U = U;
        S.sweep.c.pts.push([+U.toFixed(3), +((current(U) + gauss(5e-12)) * 1e9).toFixed(4)]);
        if (U >= Uend - 1e-6) { S.sweep = null; bSweep.disabled = false; toast('Kennlinie aufgenommen.'); }
        redraw();
      }
      if (S.mode === 'kond') { const Cc = 1.0e-10; S.Uel = Math.max(0, S.Uel + current(S.Uel) / Cc * dt); }
      S.I = current(S.U) + gauss(5e-12);
      dI.set(S.mode === 'gegen' ? `${fmt(S.I * 1e9, 3)} nA` : `${fmt(S.Uel + gauss(0.001), 3)} V`);
      if (host.M.model) stepParticles(dt); else { photons.length = 0; electrons.length = 0; }
    }
    raf = requestAnimationFrame(loop);
    return { destroy() { cancelAnimationFrame(raf); host.destroy(); chA.destroy(); chB.destroy(); } };
  }
};
