/* Les inn og podcast – 15.12.2026. Lyden blir bare i nettleseren til eleven lagrer fila. Ingenting sendes fra denne siden. */
(() => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FAG = { naturfag: ['Naturfag', 8], samfunnsfag: ['Samfunnsfag', 7], matematikk: ['Matematikk', 11] }, P = new URLSearchParams(location.search), app = $('#app');
  const V = { type: P.get('type') === 'podcast' ? 'podcast' : 'les', fag: FAG[P.get('fag')] ? P.get('fag') : 'naturfag', kap: 1, dk: '', lengde: P.get('tekst') === 'lang' ? 'lang' : 'kort' };
  V.kap = Math.min(FAG[V.fag][1], Math.max(1, Number(P.get('kap')) || 1)); if (/^\d+\.\d+$/.test(P.get('dk') || '') && P.get('dk').split('.')[0] === String(V.kap)) V.dk = P.get('dk');
  const laast = P.get('oppgave') === '1', dokCache = {}; let skala = 1, doc = null, klipp = {}, opptak = null, ulagret = false, samlet = null, ctx = null;
  const HZ = 22050, MAKS = { les: 480, podcast: 180 };
  const tid = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const hentDok = async () => { const u = `../${V.fag}/kapittel-${V.kap}.html`; if (!dokCache[u]) { const r = await fetch(u); if (!r.ok) throw new Error('Fant ikke kapitlet.'); dokCache[u] = new DOMParser().parseFromString(await r.text(), 'text/html'); } return dokCache[u]; };
  const lyd = () => ctx || (ctx = new (window.AudioContext || window.webkitAudioContext)());

  // ---- opptak
  const start = async (id, boks) => {
    if (opptak) return; const feil = $('.ofeil', boks); feil.textContent = '';
    if (klipp[id] && !confirm('Vil du ta opp på nytt? Det gamle opptaket blir borte.')) return;
    if (!navigator.mediaDevices || !window.MediaRecorder) { feil.textContent = 'Denne nettleseren kan ikke ta opp lyd. Bruk Chrome på Chromebook.'; return; }
    let str; opptak = { venter: true };
    try { str = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { opptak = null; feil.textContent = e.name === 'NotFoundError' ? 'Fant ingen mikrofon på maskinen.' : 'Siden får ikke bruke mikrofonen. Trykk på tegnet til venstre for nettadressen, og tillat mikrofon. Virker det ikke, si fra til læreren.'; return; }
    if (klipp[id]) { URL.revokeObjectURL(klipp[id].url); delete klipp[id]; } nullSamlet();
    const mr = new MediaRecorder(str), biter = [], an = lyd().createAnalyser(), kilde = lyd().createMediaStreamSource(str); lyd().resume(); an.fftSize = 512; kilde.connect(an); const buf = new Uint8Array(an.fftSize);
    opptak = { id, mr, sek: 0, sist: performance.now(), topp: 0 }; tegnKnapper();
    mr.ondataavailable = e => { if (e.data.size) biter.push(e.data); };
    const iv = setInterval(() => { const na = performance.now(); if (mr.state === 'recording') opptak.sek += (na - opptak.sist) / 1000; opptak.sist = na; an.getByteTimeDomainData(buf); const n = Math.max(...buf.map(x => Math.abs(x - 128))) / 128; opptak.topp = Math.max(opptak.topp, n);
      const i = $('.onivaa i', boks), t = $('.otid', boks); if (i) i.style.width = Math.min(100, n * 160) + '%'; if (t) t.textContent = '● ' + tid(opptak.sek); if (opptak.sek >= MAKS[V.type] && mr.state !== 'inactive') mr.stop(); }, 100);
    mr.onstop = async () => {
      clearInterval(iv); str.getTracks().forEach(t => t.stop()); kilde.disconnect(); const stille = opptak.topp < .02; opptak = { behandler: true }; tegnKnapper();
      try { const ab = await new Blob(biter, { type: mr.mimeType }).arrayBuffer(), d = await lyd().decodeAudioData(ab), p = await tilMono(d); const b = wav([p]); klipp[id] = { pcm: p, sek: p.length / HZ, url: URL.createObjectURL(b), blob: b }; ulagret = true; if (stille) feil.textContent = 'Opptaket er nesten helt stille. Sjekk mikrofonen, og prøv igjen.'; }
      catch (e) { feil.textContent = 'Noe gikk galt med opptaket. Prøv en gang til.'; }
      opptak = null; tegnKnapper();
    };
    mr.start(1000);
  };
  const tilMono = async d => { const o = new OfflineAudioContext(1, Math.max(1, Math.ceil(d.duration * HZ)), HZ), s = o.createBufferSource(); s.buffer = d; s.connect(o.destination); s.start(); const p = (await o.startRendering()).getChannelData(0); let m = 0; for (const x of p) { const a = Math.abs(x); if (a > m) m = a; } const g = m > .01 ? Math.min(5, .9 / m) : 1; for (let i = 0; i < p.length; i++) p[i] *= g; return p; };
  const wav = deler => { const n = deler.reduce((a, d) => a + d.length, 0), b = new ArrayBuffer(44 + n * 2), v = new DataView(b), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, HZ, true); v.setUint32(28, HZ * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
    let o = 44; for (const d of deler) for (let i = 0; i < d.length; i++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, d[i])) * 32767, true); return new Blob([b], { type: 'audio/wav' }); };
  const klang = toner => { const ut = new Float32Array(Math.round(HZ * (.18 * toner.length + .7))); toner.forEach((f, k) => { for (let i = Math.round(k * .18 * HZ), j = 0; i < ut.length; i++, j++) ut[i] += .18 * Math.sin(2 * Math.PI * f * j / HZ) * Math.exp(-j / HZ * 5) * Math.min(1, j / 200); }); return ut; };
  const boksHTML = () => `<div class="oknapper"><button class="okn rod" data-o="start">● Start opptak</button><button class="okn" data-o="pause" hidden>Pause</button><button class="okn bla" data-o="stopp" hidden>■ Stopp</button><span class="otid" aria-live="off"></span><div class="onivaa" hidden><i></i></div></div><div class="ofeil" role="alert"></div><audio controls hidden></audio>`;
  const nullSamlet = () => { if (samlet) { URL.revokeObjectURL(samlet.url); samlet = null; } };
  const tegnKnapper = () => {
    $$('[data-opptak]').forEach(b => {
      const id = b.dataset.opptak, her = opptak && opptak.id === id, k = klipp[id], q = o => $(`[data-o=${o}]`, b), a = $('audio', b);
      q('start').hidden = !!her; q('start').disabled = !!opptak; q('start').textContent = k ? '↻ Ta opp på nytt' : '● Start opptak'; q('start').classList.toggle('rod', !k); q('pause').hidden = q('stopp').hidden = $('.onivaa', b).hidden = !her; if (her) q('pause').textContent = opptak.mr.state === 'paused' ? 'Fortsett' : 'Pause';
      const t = $('.otid', b); t.classList.toggle('opptar', !!her); if (!her) t.textContent = k ? tid(k.sek) : ''; a.hidden = !k; if (k && a.src !== k.url) a.src = k.url; if (!k) a.removeAttribute('src'); b.closest('.odel')?.classList.toggle('ferdig', !!k);
    });
    $$('#valg select, .otype button').forEach(x => x.disabled = !!opptak); ferdigKort();
  };
  const navnDel = t => String(t).trim().toLowerCase().replace(/\s+/g, '').replace(/[^a-zæøå0-9]/g, '').slice(0, 12);
  const filnavn = () => { const k = ($('#kode')?.value || '').split(/[,+&]| og /).map(navnDel).filter(Boolean).slice(0, 3).join('-'); return `${k ? k + '_' : ''}${V.type === 'les' ? 'lesing' : 'podcast'}_${V.fag}_${V.dk ? V.dk.replace('.', '-') : 'kap' + V.kap}${V.type === 'les' ? '_' + V.lengde : ''}.wav`; };
  const ferdigKort = () => {
    const f = $('#ferdig'); if (!f) return; const ant = DELER.filter(d => klipp[d.id]).length, klar = V.type === 'les' ? !!klipp.les : ant === DELER.length; 
    if (V.type === 'podcast') { $('#podStatus').textContent = klar ? 'Alle delene er ferdige.' : `${ant} av ${DELER.length} deler er ferdige.`; $('#sett').disabled = !ant || !!opptak; $('#samlet').hidden = !samlet; if (samlet) { const a = $('#samlet audio'); if (a.src !== samlet.url) a.src = samlet.url; $('#podLengde').textContent = tid(samlet.sek); } }
    f.hidden = V.type === 'les' ? !klar : !samlet; $('#filnavn').textContent = filnavn();
  };
  const lagre = () => { const k = V.type === 'les' ? klipp.les : samlet; if (!k) return; const a = document.createElement('a'); a.href = k.url; a.download = filnavn(); document.body.appendChild(a); a.click(); a.remove(); ulagret = false; $('#lagret').hidden = false; $('#lagret').scrollIntoView({ block: 'center' }); };

  // ---- podcast
  let DELER = []; const uten = o => o.replace(/^(en|et|ei|å)\s+/i, '');
  const lagDeler = (tema, ord) => { const o1 = ord[0] ? `Hva betyr «${uten(ord[0].o)}»?` : 'Hva er det viktigste vi må vite?', o2 = ord[1] ? `Kan du forklare «${uten(ord[1].o)}»?` : 'Kan du forklare litt mer?';
    return [{ id: 'p1', t: '1. Velkommen', h: 'Programlederen snakker. Ikke si navnene deres i opptaket.', m: `Hei, og velkommen til podcasten vår! Temaet i dag er «${tema}».\nI studio er det en programleder og …` },
      { id: 'p2', t: '2. Første spørsmål', h: 'Én spør, og én svarer.', m: `Spørsmål: ${o1}\nSvar: ` }, { id: 'p3', t: '3. Andre spørsmål', h: 'Bytt gjerne på hvem som spør.', m: `Spørsmål: ${o2}\nSvar: ` },
      { id: 'p4', t: '4. Tredje spørsmål', h: 'Gi et eksempel fra hverdagen.', m: 'Spørsmål: Hvorfor er dette viktig i hverdagen?\nSvar: For eksempel …' }, { id: 'p5', t: '5. Avslutning', h: 'Si det viktigste en gang til.', m: 'Det viktigste vi har lært i dag, er …\nTakk for at du hørte på!' }]; };

  const dkListe = () => [...doc.querySelectorAll('.sammendrag.kapstart .ks-tittel')].map(x => { const c = x.cloneNode(true); c.querySelectorAll('a').forEach(a => a.remove()); return c.textContent.trim(); }).filter(t => /^\d+\.\d+/.test(t));
  async function vis() {
    klipp = {}; nullSamlet(); ulagret = false;
    try { doc = await hentDok(); } catch (e) { app.innerHTML = `<h1>Les inn og podcast</h1><p class="ofeil">Fikk ikke hentet teksten. Sjekk nettet, og last siden på nytt.</p>`; return; }
    const dkl = dkListe(); if (V.dk && !dkl.some(t => t.split(' ')[0] === V.dk)) V.dk = '';
    const T = opptakTekst(doc, V.kap, V.dk, V.lengde), ord = opptakOrd(doc, V.kap, V.dk).slice(0, 12), les = V.type === 'les', antOrd = T.avsnitt.join(' ').split(/\s+/).length, tema = T.tittel.replace(/^(\d+\.\d+|Kapittel \d+:)\s*/, '');
    const opt = (l, v) => l.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('');
    DELER = les ? [] : lagDeler(tema, ord);
    app.innerHTML = `<h1>${les ? 'Les inn en tekst' : 'Lag en podcast'}</h1>
      ${laast ? '' : `<div class="otype"><button data-type="les" aria-pressed="${les}">🎙 Les inn en tekst<small>Les høyt, og hør på deg selv.</small></button><button data-type="podcast" aria-pressed="${!les}">🎧 Lag en podcast<small>To eller tre sammen. 2–4 minutter.</small></button></div>
      <div class="okort ovalg" id="valg"><label>Fag<select data-v="fag">${opt(Object.entries(FAG).map(([k, v]) => [k, v[0]]), V.fag)}</select></label><label>Kapittel<select data-v="kap">${opt(Array.from({ length: FAG[V.fag][1] }, (_, i) => [i + 1, 'Kapittel ' + (i + 1)]), V.kap)}</select></label><label>Delkapittel<select data-v="dk"><option value="">Hele kapitlet</option>${opt(dkl.map(t => [t.split(' ')[0], t]), V.dk)}</select></label>${les ? `<label>Tekst<select data-v="lengde">${opt([['kort', 'Kort tekst'], ['lang', 'Lang tekst']], V.lengde)}</select></label>` : ''}</div>`}
      ${les ? `<div class="okort"><div class="oknapper" style="margin:0 0 .8rem;justify-content:space-between"><span class="hint">${antOrd} ord. Les gjennom teksten én gang før du tar opp.</span><span><button class="okn liten" data-skala="-.1" aria-label="Mindre tekst">A−</button> <button class="okn liten" data-skala=".1" aria-label="Større tekst">A+</button></span></div>
        <div class="lesetekst" style="--s:${skala}"><h3>${esc(T.tittel)}</h3>${T.avsnitt.map(a => `<p>${esc(a)}</p>`).join('') || '<p>Det finnes ingen tekst her. Velg et annet delkapittel.</p>'}</div></div>
        <div class="okort ofast" data-opptak="les">${boksHTML()}</div>`
      : `<div class="okort"><h2>${esc(T.tittel)}</h2><ol class="osteg"><li>Bestem hvem som er programleder, og hvem som er gjest.</li><li>Skriv stikkord i hver del. Du kan endre spørsmålene.</li><li>Ta opp én del om gangen. Ta den på nytt hvis dere ikke er fornøyde.</li><li>Sett delene sammen nederst.</li></ol><p><a href="../${V.fag}/kapittel-${V.kap}.html${V.dk ? '#d' + V.dk.replace('.', '-') : ''}" target="_blank" rel="noopener">Les om temaet i læreverket</a></p></div>
        ${ord.length ? `<div class="okort"><h2>Fagord</h2><p class="hint">Bruk minst tre av ordene. Kryss av når dere har sagt dem.</p><div class="ofagord">${ord.map(o => `<label title="${esc(o.f)}"><input type="checkbox">${esc(o.o)}</label>`).join('')}</div></div>` : ''}
        ${DELER.map(d => `<div class="okort odel" data-opptak="${d.id}"><h2>${d.t}</h2><p class="hjelp">${d.h}</p><textarea aria-label="Stikkord til ${esc(d.t)}" spellcheck="true">${esc(d.m)}</textarea>${boksHTML()}</div>`).join('')}
        <div class="okort"><h2>Sett sammen podcasten</h2><p id="podStatus"></p><label style="display:flex;gap:.5rem;align-items:center"><input type="checkbox" id="klang" checked style="width:20px;height:20px"> Kort lyd i starten og mellom delene</label><div class="oknapper"><button class="okn bla" id="sett">Sett sammen delene</button></div><div id="samlet" hidden><p>Lengde: <b id="podLengde"></b></p><audio controls></audio></div></div>`}
      <div class="okort" id="ferdig" hidden><h2>Lagre og lever</h2><p>Hør på opptaket først. Er du fornøyd?</p><label style="display:block"><b>${les ? 'Elevkode' : 'Elevkoder'}</b> (hvis læreren har gitt ${les ? 'deg en' : 'dere koder'}). Ikke skriv navn.<input type="text" id="kode" autocomplete="off" placeholder="${les ? 'for eksempel elev7' : 'for eksempel elev7, elev12'}"></label>
        <p class="hint">Fila får navnet <b id="filnavn"></b></p><div class="oknapper"><button class="okn bla" id="lagre">⬇ Lagre lydfila</button></div>
        <div id="lagret" hidden><p><b>Fila ligger nå i «Nedlastinger» på maskinen.</b> Slik leverer ${les ? 'du' : 'dere'}:</p><ol class="osteg"><li>Åpne oppgaven i Google Classroom.</li><li>Trykk «Legg til eller opprett», og velg «Fil».</li><li>Velg lydfila fra «Nedlastinger».</li><li>Trykk «Lever inn».</li></ol></div></div>
      <p class="hint" style="margin-top:1rem">Lyden blir bare på denne maskinen til ${les ? 'du' : 'dere'} leverer fila. Lukker du siden før du har lagret, blir opptaket borte.</p>`;
    tegnKnapper();
  }
  app.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.type) { if (b.dataset.type !== V.type && trygt()) { V.type = b.dataset.type; vis(); } }
    else if (b.dataset.skala) { skala = Math.max(.7, Math.min(1.8, skala + Number(b.dataset.skala))); $('.lesetekst').style.setProperty('--s', skala); }
    else if (b.dataset.o) { const boks = b.closest('[data-opptak]'); $$('audio').forEach(a => a.pause()); if (b.dataset.o === 'start') start(boks.dataset.opptak, boks); else if (opptak && opptak.mr) { if (b.dataset.o === 'stopp') opptak.mr.stop(); else { opptak.mr.state === 'paused' ? opptak.mr.resume() : opptak.mr.pause(); tegnKnapper(); } } }
    else if (b.id === 'sett') { nullSamlet(); const k = $('#klang').checked, st = new Float32Array(HZ * .4), ut = k ? [klang([523, 659, 784]), st] : []; DELER.filter(d => klipp[d.id]).forEach((d, i) => { if (i) ut.push(st, ...(k ? [klang([784, 659]), st] : [])); ut.push(klipp[d.id].pcm); }); if (k) ut.push(st, klang([784, 659, 523])); const bl = wav(ut); samlet = { url: URL.createObjectURL(bl), sek: ut.reduce((a, x) => a + x.length, 0) / HZ, blob: bl }; ferdigKort(); }
    else if (b.id === 'lagre') lagre();
  });
  const trygt = () => !opptak && (!ulagret || confirm('Du har et opptak som ikke er lagret. Vil du gå videre likevel?'));
  app.addEventListener('change', e => { const v = e.target.dataset.v; if (!v) return; if (!trygt()) { e.target.value = V[v]; return; } V[v] = v === 'kap' ? Number(e.target.value) : e.target.value; if (v === 'fag') { V.kap = 1; V.dk = ''; } if (v === 'kap') V.dk = ''; vis(); });
  app.addEventListener('input', e => { if (e.target.id === 'kode') $('#filnavn').textContent = filnavn(); });
  addEventListener('beforeunload', e => { if (ulagret || opptak) e.preventDefault(); });
  vis();
})();
