/* Modulvalg: Alt / Modul 3 / Modul 4 (15.12.2026). Valget huskes i nettleseren og gjelder alle kapittelsider, Øv og ordtrening.
   Hva som hører til hvilken modul, står i js/modulkart.js. */
(function () {
  var V = window.MODULVIS;
  var bar = document.createElement('div');
  bar.className = 'modulvalg';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Velg modul');
  bar.innerHTML = '<span>Vis:</span><button type="button" data-m="alle">Alt</button>' +
    '<button type="button" data-m="mod3">Modul 3</button><button type="button" data-m="mod4">Modul 4</button>';
  document.body.insertBefore(bar, document.body.firstChild);

  var DK = {};                       // nr -> {els: [...], sek: <section> eller null}
  function reg(nr, el, sek) {
    var d = DK[nr] || (DK[nr] = { els: [], sek: null });
    if (d.els.indexOf(el) < 0) d.els.push(el);
    if (sek) d.sek = el;
  }
  if (V && V.kap) {
    document.querySelectorAll('h2[id^="d"]').forEach(function (h) {
      var m = h.textContent.trim().match(/^(\d+\.\d+)\b/); if (!m) return;
      reg(m[1], h.closest('section') || h, true);
    });
    document.querySelectorAll('.sidemeny a[href*="#d"]').forEach(function (a) {
      var m = (a.getAttribute('href') || '').match(/#d(\d+)-(\d+)$/); if (m) reg(m[1] + '.' + m[2], a.closest('li') || a);
    });
    document.querySelectorAll('ol.delkapitler li').forEach(function (li) {
      var s = li.querySelector('.dknr'); var t = s ? s.textContent.trim() : '';
      if (/^\d+\.\d+$/.test(t)) reg(t, li);
    });
    document.querySelectorAll('.sammendrag .ks-del').forEach(function (d) {
      var t = d.querySelector('.ks-tittel'); var m = t && t.textContent.trim().match(/^(\d+\.\d+)\b/); if (m) reg(m[1], d);
    });
    document.querySelectorAll('table.sjekktabell tbody').forEach(function (tb) {
      var cur = null;
      tb.querySelectorAll('tr').forEach(function (tr) {
        if (tr.classList.contains('dkrad')) { var m = tr.textContent.trim().match(/^(\d+\.\d+)/); cur = m ? m[1] : null; }
        if (cur) reg(cur, tr);
      });
    });
    document.querySelectorAll('.fasitseksjon').forEach(function (s) {
      var h = s.querySelector('h3'); var m = h && h.textContent.trim().match(/^(\d+\.\d+)\b/);
      if (m) reg(m[1], s);
    });
  }
  merk();
  /* Delkapitler som har egne modul 4-oppgaver (klassen m4-ver): i modul 4-visning skjules modul 3-oppgavene der */
  document.querySelectorAll('.oppgavebolk.m4-ver').forEach(function (b) {
    var s = b.closest('section'); if (s && !s.classList.contains('bare-m4')) s.classList.add('har-m4');
  });
  /* Oppgavene i «Øv til kapittelprøve» og «Blandede oppgaver» hører til hvert sitt delkapittel (se OPPG i modulkart.js).
     Numrene låses, så de er like boka selv om noen oppgaver er skjult. */
  var OPPGLI = [];
  if (V && V.kap && V.oppgaver) {
    var bl = null; document.querySelectorAll('h2[id^="d"]').forEach(function (h) { if (/Blandede oppgaver/.test(h.textContent)) bl = h.closest('section'); });
    [['P', document.getElementById('kprove')], ['B', bl]].forEach(function (x) {
      if (!x[1]) return; var merker = V.oppgaver(x[0]), li = [];
      x[1].querySelectorAll('ol.oppgaver').forEach(function (ol) {
        if (ol.closest('.m4-ver')) return; var n = parseInt(ol.getAttribute('start') || '1', 10) || 1;
        Array.prototype.forEach.call(ol.children, function (e) { if (e.tagName === 'LI') { e.setAttribute('data-fnr', n++); li.push(e); } });
      });
      if (li.length !== merker.length) return;   // lista stemmer ikke med siden: vis alt
      li.forEach(function (e, i) { OPPGLI.push([e, merker[i]]); });
    });
  }
  var KAN_Oppgaver = !!document.querySelector('.aktliste');   // Øv-sidene bygges av skript og må lastes på nytt

  /* Merker som i boka: hvert delkapittel får «Modul 3», «Modul 4» eller «Modul 3 og 4», og oppgaveboksene følger delkapitlet.
     I et rent modul 3-delkapittel er de vanskeligste oppgavene «Ekstra». I et rent modul 4-delkapittel er alle oppgavene modul 4. */
  function merk() {
    if (!V || !V.kap) return;
    Object.keys(DK).forEach(function (nr) {
      var t = V.type(nr);
      DK[nr].els.forEach(function (e) {
        if (e.matches('ol.delkapitler li')) e.classList.add('mmk', 'mm' + t);
        if (e.matches('.fasitseksjon') && t === '3') e.querySelectorAll('.fasit-m4').forEach(function (x) { x.classList.add('vis-m3'); var h = x.querySelector('h4'); if (h) h.textContent = 'Ekstra oppgaver'; });
      });
      var s = DK[nr].sek; if (!s) return; var h = s.matches('section') ? s.querySelector('h2') : s; if (h) h.classList.add('mmk', 'mm' + t);
      if (t !== 'f') s.classList.add(t === '3' ? 'bare-m3' : 'bare-m4');
      var harM4 = !!s.querySelector('.oppgavebolk.m4-ver');
      s.querySelectorAll('.oppgavebolk').forEach(function (b) {
        var n = b.querySelector('.nivaa'), m4 = b.classList.contains('m4-ver') || b.classList.contains('bolk-m4'); if (!n) return;
        var niv = (n.textContent.match(/nivå \d$/i) || [''])[0].toLowerCase();
        if (t === '3' && m4) { b.classList.add('vis-m3'); n.textContent = niv ? 'Ekstra · ' + niv : 'Ekstra'; var f = b.querySelector('.hode span'); if (f) f.textContent = f.textContent.replace(/^M4\b/, 'Ekstra'); }
        else if (t === '4' && !m4 && niv) n.textContent = 'Modul 4 · ' + niv;
        else if (t === 'f' && !m4 && niv && harM4) n.textContent = 'Modul 3 · ' + niv;
      });
    });
    // «Hører til 2.1» i modul 4-delen: skjules sammen med delkapitlet
    var TOM = {}; document.querySelectorAll('.m4del').forEach(function (d) { var m = d.textContent.trim().match(/^Hører til (\d+\.\d+)\b/), i = (d.closest('section') || {}).id; if (m && V.type(m[1]) !== '3') TOM[i] = 1; });
    document.querySelectorAll('.m4del').forEach(function (d) { if (!TOM[(d.closest('section') || {}).id]) return; var m = d.textContent.trim().match(/^Hører til (\d+\.\d+)\b/); if (m) reg(m[1], d); });
  }

  function tittelAv(nr) {
    var a = document.querySelector('.sidemeny a[href$="#d' + nr.replace('.', '-') + '"]');
    return a ? a.textContent.trim() : nr;
  }
  function rydd(m) {
    document.querySelectorAll('.ovbanner .under, .ovdklenke a').forEach(function (e) {   // tallet gjelder bare når alt vises
      Array.prototype.forEach.call(e.childNodes, function (x) { if (x.nodeType !== 3) return; if (x._hel === undefined) x._hel = x.nodeValue; x.nodeValue = m === 'alle' ? x._hel : x._hel.replace(/\b\d+ oppgaver/, 'oppgaver'); });
    });
    document.querySelectorAll('.modulbro, .modulbro-ing').forEach(function (e) { e.remove(); });
  }
  function bruk(m) {
    rydd(m);
    var skjult = [], synlige = 0;
    Object.keys(DK).forEach(function (nr) {
      var ok = !V || V.synlig(nr, m);
      DK[nr].els.forEach(function (e) { e.classList.toggle('modul-skjult', !ok); });
      if (ok) synlige++; else skjult.push(nr);
    });
    OPPGLI.forEach(function (x) { x[0].classList.toggle('modul-skjult', !V.synligMerke(x[1], m)); });
    OPPGLI.forEach(function (x) { var b = x[0].closest('.oppgavebolk'); if (b) b.classList.toggle('modul-skjult', !b.querySelector('ol.oppgaver > li:not(.modul-skjult)')); });
    var ing = document.querySelector('.kapittelapning p.ingress'), ny = V && V.innledning ? V.innledning(m) : '';
    if (ing) {
      ing.classList.toggle('modul-skjult', !!ny);
      if (ny) { var ip = document.createElement('p'); ip.className = 'ingress modulbro-ing'; ip.textContent = ny; ing.insertAdjacentElement('afterend', ip); }
    }
    if (!skjult.length || m === 'alle') return;
    skjult.sort(function (a, b) { var x = a.split('.'), y = b.split('.'); return (x[0] - y[0]) || (x[1] - y[1]); });
    var andre = m === 'mod4' ? 'modul 3' : 'modul 4';
    var boks = document.createElement('div'); boks.className = 'modulbro';
    var p = document.createElement('p');
    p.innerHTML = '<strong>' + (m === 'mod4' ? 'Modul 4' : 'Modul 3') + '.</strong> ' +
      (synlige ? 'Du ser bare det som hører til ' + (m === 'mod4' ? 'modul 4' : 'modul 3') + '. Skjult: ' + skjult.join(', ') + '.'
               : 'Dette kapitlet hører til ' + andre + '.') +
      ' Vil du lese det også, trykk «Alt» øverst.';
    boks.appendChild(p);
    var ka = document.querySelector('.kapittelapning');
    if (ka) ka.insertAdjacentElement('afterend', boks);
    else { var mal = document.querySelector('.innhold') || document.body; mal.insertBefore(boks, mal.firstChild); }
    // «husk fra modul 3» / kort oppfriskning over første synlige delkapittel etter skjult stoff
    var rekke = Object.keys(DK).filter(function (nr) { return DK[nr].sek; });
    rekke.sort(function (a, b) { var x = a.split('.'), y = b.split('.'); return (x[0] - y[0]) || (x[1] - y[1]); });
    var hoppet = [];
    rekke.forEach(function (nr) {
      var sek = DK[nr].sek;
      if (sek.classList.contains('modul-skjult')) { hoppet.push(nr); return; }
      var tekst = (m === 'mod4' && V && V.bro(nr)) || '';
      if (tekst) {
        var b = document.createElement('p'); b.className = 'modulbro dkbro'; b.textContent = tekst;
        var h = sek.querySelector('h2'); if (h) h.insertAdjacentElement('afterend', b);
      }
      hoppet = [];
    });
  }
  function sett(m, bruker) {
    document.body.classList.remove('mod3', 'mod4');
    if (m !== 'alle') document.body.classList.add(m);
    bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.m === m)); });
    try { localStorage.setItem('modulvalg', m); } catch (e) {}
    if (bruker && KAN_Oppgaver) { location.reload(); return; }
    bruk(m);
    document.dispatchEvent(new CustomEvent('modulvalg', { detail: m }));
  }
  bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) sett(b.dataset.m, true); });
  var m = V ? V.valg() : 'alle';
  sett(m, false);
})();
