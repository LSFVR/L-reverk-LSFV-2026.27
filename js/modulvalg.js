/* Modulvalg: Alt / Modul 3 / Modul 4 (15.12.2026). Valget huskes i nettleseren. */
(function () {
  var bar = document.createElement('div');
  bar.className = 'modulvalg';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Velg modul');
  bar.innerHTML = '<span>Vis:</span><button type="button" data-m="alle">Alt</button>' +
    '<button type="button" data-m="mod3">Modul 3</button><button type="button" data-m="mod4">Modul 4</button>';
  document.body.insertBefore(bar, document.body.firstChild);

  /* Fordypning og «Modul 4: utdypende tekster» hører til modul 4 → skjules i modul 3 (også i menyen) */
  document.querySelectorAll('h2[id^="d"]').forEach(function (h) {
    if (!/Fordypning|Modul 4/.test(h.textContent)) return;
    var sec = h.closest('section') || h;
    sec.classList.add('skjul-m3');
    document.querySelectorAll('a[href$="#' + h.id + '"]').forEach(function (a) {
      (a.closest('li') || a).classList.add('skjul-m3');
    });
  });
  /* Delkapitler som har egne modul 4-oppgaver (klassen m4-ver) */
  document.querySelectorAll('.oppgavebolk.m4-ver').forEach(function (b) {
    var s = b.closest('section'); if (s) s.classList.add('har-m4');
  });

  function sett(m) {
    document.body.classList.remove('mod3', 'mod4');
    if (m !== 'alle') document.body.classList.add(m);
    bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.m === m)); });
    try { localStorage.setItem('modulvalg', m); } catch (e) {}
  }
  bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) sett(b.dataset.m); });
  var m = 'alle';
  try { m = localStorage.getItem('modulvalg') || 'alle'; } catch (e) {}
  if (['alle', 'mod3', 'mod4'].indexOf(m) < 0) m = 'alle';
  sett(m);
})();
