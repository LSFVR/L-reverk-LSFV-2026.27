/* Henter lesetekst fra en kapittelside. Samme funksjon ligger i Lærerlab (LYD_TEKST) – endre begge steder. 15.12.2026 */
function opptakTekst(doc, kap, dk, lengde) {
  const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' }, SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '−': '⁻', '-': '⁻' };
  const ren = el => { const c = el.cloneNode(true); c.querySelectorAll('.papirside, script, style, button').forEach(x => x.remove());
    c.querySelectorAll('sub').forEach(x => { x.textContent = [...x.textContent].map(t => SUB[t] || t).join(''); }); c.querySelectorAll('sup').forEach(x => { x.textContent = [...x.textContent].map(t => SUP[t] || t).join(''); });
    return c.textContent.replace(/\s+/g, ' ').trim(); };
  const ord = t => t.split(/\s+/).filter(Boolean).length, setn = t => t.match(/[^.!?]+(?:[.!?](?=\d)[^.!?]*)*[.!?]+[»”"]?\s*|[^.!?]+$/g) || [t];
  const deler = [...doc.querySelectorAll('.sammendrag.kapstart .ks-del')].map(d => { const t = ren(d.querySelector('.ks-tittel')); return { nr: (t.match(/^\d+\.\d+/) || [''])[0], tittel: t, avsnitt: [...d.querySelectorAll('p:not(.ks-tittel)')].map(ren).map(a => a.replace(/\s*Eksempel:.*$/, '')).filter(Boolean) }; });
  if (!dk) {
    const t = doc.querySelector('.kapittel-tittel');
    return { tittel: `Kapittel ${kap}${t ? ': ' + ren(t) : ''}`, avsnitt: deler.map(d => lengde === 'lang' ? d.avsnitt.join(' ') : setn(d.avsnitt.join(' ')).slice(0, 2).join('').trim()).filter(Boolean) };
  }
  const D = deler.find(d => d.nr === dk), h = doc.getElementById('d' + dk.replace('.', '-')), sec = h && h.closest('section');
  const tittel = h ? ren(h) : D ? D.tittel : dk;
  if (lengde === 'lang' && sec) {
    const ut = []; let n = 0;
    for (const p of sec.children) {
      if (p.tagName !== 'P' || p.className) continue;
      const t = setn(ren(p)).filter(s => !/\b(figur|tabell)(en)?\s+\d|\b\d+\.\d+\b|:\s*$|^\s*(Endre|Klikk|Dra|Trykk|Se på)\b/i.test(s)).join('').trim(); if (!t || /[=√]/.test(t) || ord(t) < 5) continue;
      if (n > 90 && n + ord(t) > 220) break; ut.push(t); n += ord(t); if (n > 180) break;
    }
    if (n >= 60) return { tittel, avsnitt: ut };
    if (D) return { tittel, avsnitt: [...D.avsnitt, ...ut] };
  }
  return { tittel, avsnitt: D ? D.avsnitt : [] };
}
function opptakOrd(doc, kap, dk) {   // fagord med forklaring
  const rot = dk ? (doc.getElementById('d' + dk.replace('.', '-')) || doc.body).closest('section') || doc : doc;
  const sett = new Set(); return [...rot.querySelectorAll('.ordrekke .ordbrikke')].map(x => ({ o: x.textContent.trim(), f: x.dataset.forkl || '' })).filter(x => x.o && !sett.has(x.o) && sett.add(x.o));
}
