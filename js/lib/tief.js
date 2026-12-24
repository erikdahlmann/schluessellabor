// ============================================================================
//  tief.js – macht aus U_A, P_ein, F_L … überall echte tiefgestellte Zeichen,
//  auch in SVG-Texten und in Anzeigen, die sich laufend ändern.
// ============================================================================
const RE = /([A-Za-zΑ-Ωα-ωϑ])_([A-Za-zÄÖÜäöü0-9,]*[A-Za-zÄÖÜäöü0-9])/;
const AUS = 'option,select,textarea,input,style,script,title,code,.katex,.tex,sub';
const NS = 'http://www.w3.org/2000/svg';

function knoten(n) {
  const t = n.nodeValue; if (!t || t.indexOf('_') < 0 || !RE.test(t)) return;
  const p = n.parentElement; if (!p || p.closest(AUS)) return;
  const svg = p.namespaceURI === NS; if (svg && !/^(text|tspan)$/.test(p.localName)) return;
  const f = document.createDocumentFragment(); let rest = t, m, hoch = false;
  const normal = s => { if (!s) return; if (svg && hoch) { const e = document.createElementNS(NS, 'tspan'); e.setAttribute('dy', '-0.2em'); e.textContent = s; f.append(e); hoch = false; } else f.append(s); };
  while ((m = RE.exec(rest))) {
    normal(rest.slice(0, m.index) + m[1]);
    const e = svg ? document.createElementNS(NS, 'tspan') : document.createElement('sub'); e.textContent = m[2];
    if (svg) { e.setAttribute('dy', '0.28em'); e.setAttribute('font-size', '72%'); e.style.fontSize = '.72em'; hoch = true; }
    f.append(e); rest = rest.slice(m.index + m[0].length);
  }
  normal(rest); n.replaceWith(f);
}
function baum(n) {
  if (n.nodeType === 3) return knoten(n);
  if (n.nodeType !== 1 || n.textContent.indexOf('_') < 0) return;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) L.push(w.currentNode); L.forEach(knoten);
}
export function tiefstellen(wurzel) {
  baum(wurzel);
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') knoten(m.target); else m.addedNodes.forEach(baum); } })
    .observe(wurzel, { childList: true, characterData: true, subtree: true });
}
