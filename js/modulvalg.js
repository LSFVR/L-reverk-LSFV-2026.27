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
  /* Delkapitler som har egne modul 4-oppgaver (klassen m4-ver): i modul 4-visning skjules modul 3-oppgavene der */
  document.querySelectorAll('.oppgavebolk.m4-ver').forEach(function (b) {
    var s = b.closest('section'); if (s) s.classList.add('har-m4');
  });
  var KAN_Oppgaver = !!document.querySelector('.aktliste');   // Øv-sidene bygges av skript og må lastes på nytt

  function tittelAv(nr) {
    var a = document.querySelector('.sidemeny a[href$="#d' + nr.replace('.', '-') + '"]');
    return a ? a.textContent.trim() : nr;
  }
  function rydd() {
    document.querySelectorAll('.modulbro').forEach(function (e) { e.remove(); });
  }
  function bruk(m) {
    rydd();
    var skjult = [], synlige = 0;
    Object.keys(DK).forEach(function (nr) {
      var ok = !V || V.synlig(nr, m);
      DK[nr].els.forEach(function (e) { e.classList.toggle('modul-skjult', !ok); });
      if (ok) synlige++; else skjult.push(nr);
    });
    if (!skjult.length || m === 'alle') return;
    skjult.sort(function (a, b) { var x = a.split('.'), y = b.split('.'); return (x[0] - y[0]) || (x[1] - y[1]); });
    var andre = m === 'mod4' ? 'modul 3' : 'modul 4';
    var boks = document.createElement('div'); boks.className = 'modulbro';
    var p = document.createElement('p');
    p.innerHTML = '<strong>' + (m === 'mod4' ? 'Modul 4' : 'Modul 3') + '-visning.</strong> ' +
      (synlige ? 'Disse delkapitlene hører til ' + andre + ' etter Udirs mål og er skjult: ' : 'Dette kapitlet hører til ' + andre + '. Skjult: ') +
      skjult.map(function (nr) { return tittelAv(nr); }).join('; ') +
      '. Vil du lese eller øve på dem, velg «Alt» eller «' + (m === 'mod4' ? 'Modul 3' : 'Modul 4') + '» øverst.';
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
