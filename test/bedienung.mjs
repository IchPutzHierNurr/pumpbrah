/* ==========================================================================
   BEDIENUNG — prüft die App so, wie ein Daumen sie benutzt.

   Echte Tipps in Chromium im iPhone-Format, eigene Testdaten, kein Netz.
   Die Gruppen laufen gleichzeitig, der ganze Lauf dauert unter einer Minute.

     node test/bedienung.mjs            alles
     node test/bedienung.mjs karte      nur Gruppen, deren Name „karte“ enthält
   ========================================================================== */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFakeFirestore } from './fakestore.mjs';
const hier = path.dirname(fileURLToPath(import.meta.url));
let pw;
for (const p of [process.cwd() + '/x.js', '/opt/node22/lib/node_modules/playwright/package.json']) {
  try { pw = createRequire(p)('playwright'); break; } catch { /* nächster Ort */ }
}
if (!pw) { console.error('Playwright fehlt'); process.exit(2); }
const URL_APP = 'file://' + path.resolve(hier, '../index.html');
const nur = process.argv[2] || '';
const browser = await pw.chromium.launch();
let gut = 0; const rot = [];

async function app(o = {}) {
  const ctx = await browser.newContext({ viewport: { width: o.w || 393, height: o.h || 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'de-DE' });
  await ctx.route(/^https?:/, r => r.abort());
  if (o.fs) await o.fs.install(ctx, o.wer);
  const p = await ctx.newPage(); const fehler = [];
  p.on('pageerror', e => fehler.push(e.message));
  await p.goto(URL_APP);
  if (!o.frisch) { await p.evaluate(saat, { leer: o.leer, daten: o.daten, konto: o.konto }); await p.goto(URL_APP); }
  await p.waitForTimeout(350);
  const ev = (f, a) => p.evaluate(f, a);
  const tipp = async (s, ms = 120) => { await p.locator(s).first().tap({ timeout: 3000 }); await p.waitForTimeout(ms); };
  return { p, ctx, ev, tipp, fehler, warte: ms => p.waitForTimeout(ms),
    start: async (k = 'FullBody_A') => { await ev(k => { startWorkout(k); }, k); await p.waitForTimeout(250); },
    satz: (i = 0) => ev(i => D.active.exercises[i].logged.map(l => `${l.w}x${l.r}@${l.rir}`).join(' '), i),
    zahl: k => p.locator(`.wo-act .ck-f.${k} input`).inputValue() };
}
function saat(o) {
  const plan = JSON.parse(JSON.stringify(DEFAULT_PLAN)), hist = [];
  const tage = { Di: 2, Do: 4, Sa: 6 }, jetzt = new Date(); jetzt.setHours(18, 0, 0, 0);
  if (!o.leer) for (let z = 35; z >= 1; z--) {
    const d = new Date(jetzt); d.setDate(d.getDate() - z);
    for (const [k, t] of Object.entries(plan)) if (tage[t.day] === d.getDay()) hist.push({ id: 's' + z, updatedAt: +d, date: d.toLocaleDateString('de-DE'), planKey: k, duration: 95,
      sets: t.exercises.flatMap((e, x) => Array.from({ length: e.sets }, (_, i) => ({ ex: e.name, nr: i + 1, w: 40 + x * 2.5, r: e.rmin + 1, rir: 2, note: '', muscle: e.muscle, type: 'main', mode: '' }))) });
  }
  localStorage.setItem('pb_sync', o.konto || 'offline');
  localStorage.setItem('pb_data', JSON.stringify({ plan, history: hist, active: null, settings: { compound: 120, isolation: 90 }, notes: {}, bio: { height: 183, weights: [{ date: '01.12.2026', kg: 82.4 }] }, ui: { setupDone: true, name: 'Test' }, ...(o.daten || {}) }));
}
const gruppen = [];
const gruppe = (name, fn) => gruppen.push([name, fn]);
const pruef = (g, was, ok, detail) => { if (ok) gut++; else rot.push(`[${g}] ${was}${detail === undefined ? '' : '\n      ' + JSON.stringify(detail)}`); };

/* ---------------------------------------------------------------- Karte */
gruppe('karte: speichern, ändern, tippen', async t => {
  const a = await app(); await a.start();
  t('Karte öffnet mit dem Ziel aus der letzten Einheit', await a.zahl('w') === '40' && await a.zahl('r') === '8', [await a.zahl('w'), await a.zahl('r')]);
  await a.tipp('.wo-act .ck-f.w .ck-pm >> nth=1'); await a.tipp('.wo-act .ck-f.w .ck-pm >> nth=1'); await a.tipp('.wo-act .ck-f.r .ck-pm >> nth=0'); await a.tipp('.wo-act .rir-c.rir-1');
  await a.tipp('.wo-act .wo-log', 200);
  t('Plus, Minus und RIR kommen so an, wie sie auf der Karte standen', await a.satz() === '45x7@1', await a.satz());
  t('Satz 2 steht auf dem, was eben gehoben wurde, RIR wieder wie im Plan', await a.zahl('w') === '45' && await a.zahl('r') === '7' && await a.p.locator('.wo-act .rir-c.sel').textContent() === '2');
  await a.warte(700);
  await a.p.locator('.wo-act .ck-f.w input').fill('82,5');
  await a.ev(() => renderWo());
  t('Getippte 82,5 überlebt das Neuzeichnen', await a.zahl('w') === '82,5', await a.zahl('w'));
  await a.ev(() => { document.querySelector('.wo-act .wo-log').click(); document.querySelector('.wo-act .wo-log').click(); });
  t('Komma wird verstanden, ein Doppeltipp speichert nur einmal', await a.satz() === '45x7@1 82.5x7@2', await a.satz());
  await a.warte(750);
  await a.p.locator('.wo-act .ck-f.r input').fill(''); await a.tipp('.wo-act .wo-log', 80);
  t('Ohne Wiederholungen wird nichts gespeichert und gesagt, was fehlt', (await a.satz()).split(' ').length === 2 && await a.p.locator('.wo-act .ck-err').isVisible());
  t('keine Fehler', !a.fehler.length, a.fehler); await a.ctx.close();
});
gruppe('karte: halten, scrollen, kleine Gewichte', async t => {
  const a = await app(); await a.start();
  const plus = a.p.locator('.wo-act .ck-f.w .ck-pm').nth(1), b = await plus.boundingBox();
  await a.ev(([x, y]) => { const e = document.elementFromPoint(x, y).closest('button'); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }, [b.x + 20, b.y + 20]);
  await a.warte(800); await a.ev(() => window.dispatchEvent(new PointerEvent('pointerup'))); const v = parseFloat(await a.zahl('w'));
  t('Halten zählt weiter', v >= 47.5, v); await a.warte(250);
  t('Loslassen hält an', parseFloat(await a.zahl('w')) === v);
  await a.ev(() => { ckLang = false; const e = document.querySelectorAll('.wo-act .ck-f.w .ck-pm')[1]; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); window.dispatchEvent(new PointerEvent('pointercancel')); });
  await a.warte(500);
  t('Wer auf dem Plus zu scrollen beginnt, ändert nichts', parseFloat(await a.zahl('w')) === v);
  await a.ev(() => { const e = D.active.exercises[0]; ckDraft(e).w = 9; ckDraft(e).touched = true; renderWo(); });
  await a.tipp('.wo-act .ck-f.w .ck-pm >> nth=1');
  t('Unter 20 kg geht es in 1-kg-Schritten', await a.zahl('w') === '10', await a.zahl('w'));
  await a.ctx.close();
});
gruppe('karte: Notiz, Korrigieren, Scheiben', async t => {
  const a = await app(); await a.start();
  await a.tipp('.ck-t:has-text("Notiz")'); await a.p.locator('.wo-act .ck-note').fill('Griff enger'); await a.tipp('.wo-act .wo-log', 250);
  t('Notiz hängt am Satz', await a.ev(() => D.active.exercises[0].logged[0].note) === 'Griff enger');
  await a.tipp('.wo-act .ck-s.on', 350);
  t('Ein Tipp auf den Satz öffnet ihn samt Notiz', await a.p.locator('#m-setedit.show').isVisible() && await a.p.locator('#edit-set-note').inputValue() === 'Griff enger');
  await a.p.locator('#edit-set-w').fill('50'); await a.tipp('#se-save', 350);
  t('Korrektur kommt an', (await a.satz()).startsWith('50x'), await a.satz());
  await a.tipp('.wo-act .ck-s.on', 350); await a.tipp('#se-del', 350);
  t('Satz gelöscht', await a.satz() === ''); await a.tipp('#toast .ta-b', 300);
  t('Rückgängig holt ihn zurück', (await a.satz()).startsWith('50x'), await a.satz());
  await a.tipp('.ck-t:has-text("Scheiben")', 350); await a.p.locator('#plate-w').fill('62.5'); await a.tipp('#plate-back', 350);
  t('Scheibenrechner schreibt auf die Karte zurück', await a.zahl('w') === '62,5', await a.zahl('w'));
  t('keine Fehler', !a.fehler.length, a.fehler); await a.ctx.close();
});
gruppe('ablauf: vorziehen, Supersatz, Cardio, Ende', async t => {
  const a = await app(); await a.start();
  await a.ev(() => { const l = D.active.exercises; l[7].ss = 'A'; l[8].ss = 'A'; renderWo(); });
  await a.tipp('#wo-ex-5', 500);
  const lage = () => a.ev(() => { const k = document.querySelector('.wo-open .wo-log,.wo-act .wo-log').getBoundingClientRect(), o = document.querySelector('.wo-open'), kopf = document.getElementById('wo-sticky-top').getBoundingClientRect().bottom; return { oben: o ? Math.round(o.getBoundingClientRect().top - kopf) : null }; });
  t('Spätere Übung klappt direkt unter dem Kopf auf', Math.abs((await lage()).oben) <= 14, await lage());
  const name = await a.ev(() => D.active.exercises[5].name);
  await a.tipp('#wo-ex-5 .wo-log', 400);
  t('Nach dem Satz ist sie die aktuelle Übung', await a.ev(() => D.active.exercises[activeIndex(D.active.exercises)].name) === name);
  await a.ev(() => { const l = D.active.exercises; l.forEach(e => { if (!e.ss) while (e.logged.length < e.sets) e.logged.push({ w: 40, r: 8, rir: 2, note: '', t: Date.now() }); }); resetTmr(); renderWo(); window.scrollTo(0, 0); });
  t('Supersatz zeigt beide Partner', await a.p.locator('.wo-act .ck-p').count() === 2);
  const s1 = await a.ev(() => activeIndex(D.active.exercises)); await a.warte(700); await a.tipp('.wo-act .wo-log', 300);
  t('Nach dem ersten Partner: kurzer Wechsel, der zweite ist dran', await a.ev(() => timerTgt) === 25 && await a.ev(() => activeIndex(D.active.exercises)) !== s1, await a.ev(() => timerTgt));
  await a.warte(700); await a.tipp('.wo-act .wo-log', 300);
  t('Nach der Runde: volle Pause', await a.ev(() => timerTgt) >= 90, await a.ev(() => timerTgt));
  await a.ev(() => { D.active.exercises.push({ id: 77, name: 'Laufband', sets: 1, rmin: 10, rmax: 20, rir: null, type: 'main', muscle: 'legs', note: '', logged: [] }); D.active.exercises.forEach(e => { if (e.ss) while (e.logged.length < e.sets) e.logged.push({ w: 40, r: 8, rir: 2, note: '', t: Date.now() }); }); renderWo(); });
  await a.p.locator('.wo-act .ck-f.w input').fill('22'); await a.p.locator('.wo-act .ck-f.r input').fill('6'); await a.warte(700); await a.tipp('.wo-act .wo-log', 300);
  t('Cardio speichert Minuten und Stufe', JSON.stringify(await a.ev(() => { const l = D.active.exercises.at(-1).logged[0]; return [l.r, l.w, l.mode]; })) === '[22,6,"cardio"]');
  const saetze = await a.ev(() => loggedSetCount()), vor = await a.ev(() => D.history.length);
  await a.tipp('.wo-log.fin', 500);
  t('Workout steht einmal in der Historie, mit allen Sätzen', await a.ev(() => D.history.length) === vor + 1 && await a.ev(() => D.history.at(-1).sets.length) === saetze && await a.ev(() => D.active) === null);
  await a.ev(() => { cm('m-wosummary'); tab('dash'); }); await a.warte(300);
  t('Start hakt den Tag ab', await a.p.locator('.wt.heute.fertig').count() === 1);
  await a.tipp('.wt.heute.fertig', 400);
  t('Ein Tipp auf den Haken öffnet die Einheit', await a.p.locator('.hs-row[aria-expanded="true"]').isVisible());
  t('keine Fehler', !a.fehler.length, a.fehler); await a.ctx.close();
});
gruppe('pause: im Kopf, ohne Sprung', async t => {
  const a = await app(); await a.start();
  const hoehe = () => a.ev(() => Math.round(document.getElementById('wo-sticky-top').getBoundingClientRect().height));
  const h0 = await hoehe();
  t('Ohne Pause keine Pausen-Tasten', !(await a.p.locator('#wo-timer-bar').isVisible()));
  await a.tipp('.wo-act .wo-log', 250);
  t('Pause ersetzt den Titel, der Kopf bleibt gleich hoch', await a.p.locator('.rb.run').isVisible() && !(await a.p.locator('#wo-title').isVisible()) && await hoehe() === h0, [h0, await hoehe()]);
  await a.tipp('.rb-b >> nth=0'); t('+30', await a.ev(() => timerTgt) === 150);
  await a.tipp('.rb-main'); t('Tipp hält an', await a.p.locator('.rb.paused').isVisible());
  await a.tipp('.rb-main'); t('Tipp setzt fort', await a.p.locator('.rb.run').isVisible());
  await a.ev(() => { timerStartedAt -= 200000; }); await a.warte(400);
  t('Am Ende steht „Los geht’s“', /Los/.test(await a.p.locator('.rb.done').textContent()));
  await a.tipp('.rb-main'); t('Ein Tipp räumt auf', !(await a.p.locator('#wo-timer-bar').isVisible()));
  await a.tipp('#wo-more', 350); await a.tipp('.menu-row:has-text("Pause starten")', 350);
  t('Von Hand starten geht im Menü', await a.p.locator('.rb.run').isVisible());
  await a.p.reload(); await a.warte(500);
  t('Neuladen: Training und Pause laufen weiter', await a.p.locator('#s-wo.active .rb.run').isVisible() && await a.satz() !== '');
  t('keine Fehler', !a.fehler.length, a.fehler); await a.ctx.close();
});
/* ---------------------------------------------------------------- Größen */
for (const [w, h] of [[393, 852], [393, 659], [375, 667], [320, 568], [852, 393]]) gruppe(`größe ${w}×${h}`, async t => {
  const a = await app({ w, h });
  const breit = () => a.ev(() => document.documentElement.scrollWidth - innerWidth);
  const text = () => a.ev(() => { const r = { klein: [], kaputt: [], punkt: [] }; const tw = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { const s = n.textContent.trim(), e = n.parentElement; if (!s || !e || e.closest('script,style')) continue; const b = e.getBoundingClientRect(); if (!b.width || !b.height) continue; if (parseFloat(getComputedStyle(e).fontSize) < 11 && !e.closest('svg')) r.klein.push(s); if (/undefined|NaN|\[object|null/.test(s)) r.kaputt.push(s); if (/(^|[^\d.])\d+\.\d{1,2}(?![\d.])/.test(s) && !/\d\.\d\d\.|\d+\.\s/.test(s)) r.punkt.push(s); } return r; });
  for (const s of ['dash', 'plan', 'hist', 'ana', 'settings', 'wo']) {
    if (s === 'wo') await a.start(); else { await a.tipp(`.ni[data-tab=${s}]`, 200); }
    const r = await text();
    t(`${s}: nichts ragt heraus`, await breit() <= 0, await breit());
    t(`${s}: Schrift ab 11 px, keine kaputten Werte, Komma statt Punkt`, !r.klein.length && !r.kaputt.length && !r.punkt.length, r);
  }
  if (h > 400) {
    const lage = () => a.ev(() => { const k = document.querySelector('.wo-act .wo-log').getBoundingClientRect(), n = document.querySelector('.bnav-inner').getBoundingClientRect(); return Math.round(n.top - k.bottom); });
    if (h >= 659) t('Speichern-Knopf steht ohne Scrollen über der Leiste', await lage() >= 0, await lage());
    await a.tipp('.wo-act .wo-log', 700); t('auch nach dem Satz', await lage() >= 0, await lage());
    const k = await a.ev(() => [...document.querySelectorAll('.wo-act button,.rb button,.bnav button')].map(b => { const r = b.getBoundingClientRect(); return [b.className, Math.round(r.width), Math.round(r.height)]; }).filter(x => x[1] && !/ck-last/.test(x[0]) && (x[2] < 38 || x[1] < 36)));
    t('Tasten sind groß genug', !k.length, k);
  }
  t('keine Fehler', !a.fehler.length, a.fehler); await a.ctx.close();
});
/* ---------------------------------------------------------------- Rest */
gruppe('bilder: jede Katalog-Übung hat ihre Figur', async t => {
  const a = await app();
  const r = await a.ev(async () => {
    const ohne = [], kaputt = []; const alle = EXLIB.flatMap(c => c.items);
    await Promise.all(alle.map(async it => { const s = exImgSrc(it.name); if (!s) { ohne.push(it.name); return; } const i = new Image(); i.src = s; try { await i.decode(); } catch { kaputt.push(it.name); } }));
    const i = new Image(); i.src = exImgSrc('Bankdrücken'); await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
    return { n: alle.length, ohne, kaputt, ecke: x.getImageData(2, 2, 1, 1).data[3] };
  });
  t('alle da und lesbar', r.n === 246 && !r.ohne.length && !r.kaputt.length, r); t('freigestellt: die Ecke ist durchsichtig', r.ecke === 0, r.ecke);
  await a.ctx.close();
});
gruppe('start: Woche, Karte, leerer Anfang', async t => {
  const a = await app({ leer: true });
  t('sieben Tage, drei geplant', await a.p.locator('.wt').count() === 7 && await a.p.locator('.wt.geplant,.wt.verpasst').count() === 3);
  await a.tipp('.wt:has-text("B")', 350);
  t('Tipp auf B öffnet Tag B im Plan', await a.ev(() => curTab) === 'FullBody_B' && await a.p.locator('#s-plan.active').isVisible());
  await a.tipp('.ni[data-tab=dash]', 200); await a.tipp('.held .play', 500);
  t('Ein Tipp startet das Training', await a.p.locator('#s-wo.active .wo-act .wo-log').isVisible());
  t('Ohne Vorgeschichte: Untergrenze aus dem Plan, Gewicht leer', await a.zahl('w') === '' && +(await a.zahl('r')) > 0);
  for (const s of ['hist', 'ana']) { await a.tipp(`.ni[data-tab=${s}]`, 250); t(`${s} ist ohne Daten nicht leer`, await a.p.locator(`#s-${s} .leer-block`).first().isVisible()); }
  t('keine Fehler', !a.fehler.length, a.fehler); await a.ctx.close();
});
gruppe('sicher: fremde Zeichen, alte Stände', async t => {
  const boese = '"><img src=x onerror="window.__x=1">';
  const a = await app(); await a.ev(b => { D.plan.FullBody_A.exercises[0].name = b; D.plan.FullBody_A.exercises[0].note = b; D.notes[b] = b; save(); renderAll(); }, boese);
  await a.start(); await a.ev(() => { tab('dash'); tab('plan'); tab('wo'); }); await a.warte(300);
  t('Name mit HTML bleibt Text', await a.ev(() => !window.__x && !document.querySelector('img[onerror]')) && (await a.p.locator('.wo-act .ck-id .n').textContent()).includes('onerror'));
  await a.tipp('.wo-act .wo-log', 250); t('und lässt sich speichern', await a.satz() !== '' || await a.p.locator('.ck-err').isVisible()); await a.ctx.close();
  const b = await app({ daten: { active: { planKey: 'FullBody_A', startTime: Date.now() - 6e5, exercises: [{ name: 'Bankdrücken', logged: [{ w: 60, r: 8, rir: 2, t: Date.now() - 1e5 }] }, { name: 'Beinpresse', sets: 3, rmin: 8, rmax: 12, muscle: 'legs', type: 'main', logged: null }], openEx: 1, compact: true } } });
  t('Altes laufendes Training mit Lücken lädt', await b.p.locator('#s-wo.active .wo-act .wo-log').isVisible() && !b.fehler.length, b.fehler); await b.ctx.close();
});
gruppe('tausch: Bilder, Menü, Überspringen', async t => {
  const a = await app(); await a.start();
  await a.tipp('.ck-t:has-text("Tauschen")', 400);
  t('Alternativen zeigen Bilder', await a.p.locator('.alt-row .ex-img').count() > 5);
  const neu = await a.p.locator('.alt-row .alt-name').first().textContent(); await a.tipp('.alt-row', 400);
  t('Getauscht', (await a.p.locator('.wo-act .ck-id .n').textContent()) === neu, neu);
  t('mit demselben Umfang', await a.ev(() => D.active.exercises[0].sets) === 4);
  t('nur für heute', await a.ev(() => D.plan.FullBody_A.exercises[0].name) === 'Bankdrücken');
  await a.tipp('#toast .ta-b', 250);
  t('„Auch im Plan“ macht es dauerhaft', await a.ev(() => D.plan.FullBody_A.exercises[0].name) === neu, await a.ev(() => D.plan.FullBody_A.exercises[0].name));
  await a.tipp('.ck-t:has-text("Mehr")', 400); await a.tipp('.alt-item:has-text("Ein Satz weniger")', 300);
  t('Ein Satz weniger', await a.ev(() => D.active.exercises[0].sets) === 3);
  await a.tipp('.ck-s.plus'); t('Plus in der Leiste: ein Satz mehr', await a.ev(() => D.active.exercises[0].sets) === 4);
  await a.tipp('.ck-t:has-text("Mehr")', 400); await a.tipp('.alt-item:has-text("Übung überspringen")', 300);
  t('Übersprungen, nächste ist dran', await a.ev(() => activeIndex(D.active.exercises)) === 1);
  await a.tipp('#toast .ta-b', 300); t('Rückgängig', await a.ev(() => activeIndex(D.active.exercises)) === 0);
  t('keine Fehler', !a.fehler.length, a.fehler); await a.ctx.close();
});

gruppe('abgleich: stört das Tippen nicht', async t => {
  const a = await app(); await a.start();
  await a.p.locator('.wo-act .ck-f.w input').tap(); await a.p.keyboard.type('91,25');
  await a.ev(() => { window.__feld = document.activeElement; D = JSON.parse(JSON.stringify(D)); D.active.exercises[0].sets = 6; renderNachAbgleich(); });
  t('Feld behält Fokus und Eingabe', await a.ev(() => document.activeElement === window.__feld && window.__feld.value) === '91,25');
  await a.ev(() => document.activeElement.blur()); await a.warte(520);
  t('danach steht der neue Stand da, die Eingabe bleibt', await a.p.locator('.wo-act .ck-s:not(.plus)').count() === 6 && await a.zahl('w') === '91,25', await a.zahl('w'));
  await a.tipp('.wo-act .wo-log', 200); t('und wird gespeichert', (await a.satz()).startsWith('91.25x'), await a.satz());
  await a.ctx.close();
});
gruppe('cloud: zwei Geräte, ein Training', async t => {
  const fs = createFakeFirestore(), konto = 'pumpbrah/athlet1';
  const erst = await app(); const stand = await erst.ev(() => localStorage.getItem('pb_data')); await erst.ctx.close();
  await fs._set(konto, stand, 'saat');
  const A = await app({ fs, wer: 'A', konto: 'athlet1' }), B = await app({ fs, wer: 'B', konto: 'athlet1' });
  const hin = async x => { await x.ev(() => queueCloudSave(true)); await x.warte(350); await fs.flush(); await A.warte(250); };
  await A.start(); await A.tipp('.wo-act .ck-f.w .ck-pm >> nth=1'); await A.tipp('.wo-act .wo-log', 200); await hin(A);
  t('Der Satz von A steht auf B', await B.ev(() => !!D.active) && await B.satz() === await A.satz() && await A.satz() !== '', [await A.satz(), await B.ev(() => !!D.active)]);
  await B.ev(() => tab('wo')); await B.warte(750); await B.tipp('.wo-act .wo-log', 200); await hin(B);
  t('Der nächste von B steht auf A, beide sind da', (await A.satz()).split(' ').length === 2 && await A.satz() === await B.satz(), [await A.satz(), await B.satz()]);
  await A.p.locator('.wo-act .ck-f.w input').tap(); await A.p.keyboard.type('77,5');
  await B.warte(750); await B.tipp('.wo-act .wo-log', 200); await hin(B);
  t('Kommt dabei etwas an, tippt A ungestört weiter', await A.ev(() => document.activeElement.value) === '77,5' && (await A.satz()).split(' ').length === 3, [await A.ev(() => document.activeElement.value), await A.satz()]);
  await A.ev(() => { D.active.exercises.unshift(D.active.exercises.splice(3, 1)[0]); }); const nameA = await A.p.locator('.wo-act .ck-id .n').textContent();
  await A.warte(750); await A.tipp('.wo-act .wo-log', 600);
  t('Speichern in diesem Moment trifft die Übung, die auf der Karte steht, mit dem getippten Gewicht', await A.ev(n => { const e = D.active.exercises.find(x => exKurz(x.name) === n); const l = e.logged.at(-1); return e.logged.length === 4 && l.w === 77.5; }, nameA), await A.ev(() => D.active.exercises.map(e => e.name + ':' + e.logged.map(l => l.w)).filter(x => !x.endsWith(':'))));
  await A.warte(100);
  const n = await A.ev(() => D.history.length); await A.ev(() => endWorkout()); await hin(A);
  t('A speichert: einmal in der Historie, B steht auf Start', await B.ev(() => D.history.length) === n + 1 && await B.ev(() => !D.active) && await B.p.locator('#s-dash.active').isVisible(), [n, await B.ev(() => D.history.length)]);
  t('keine Fehler', !A.fehler.length && !B.fehler.length, [A.fehler, B.fehler]); await A.ctx.close(); await B.ctx.close();
});
gruppe('korrigieren: leere und falsche Eingaben', async t => {
  const a = await app(); await a.start(); await a.tipp('.wo-act .wo-log', 250); const vor = await a.satz();
  for (const v of ['', '0', '-3']) { await a.tipp('.wo-act .ck-s.on', 350); await a.p.locator('#edit-set-r').fill(v); await a.tipp('#se-save', 200);
    t(`Wiederholungen „${v}“: Meldung statt Absturz, nichts gespeichert`, await a.p.locator('#edit-set-r-err').isVisible() && await a.satz() === vor, [await a.satz(), a.fehler]); await a.ev(() => cm('m-setedit')); await a.warte(250); }
  t('keine Fehler', !a.fehler.length, a.fehler); await a.ctx.close();
});
gruppe('cardio: Stufe mit Komma, ganze Minuten', async t => {
  const a = await app(); await a.start();
  await a.ev(() => { D.active.exercises.unshift({ id: 78, name: 'Laufband', sets: 2, rmin: 10, rmax: 20, rir: null, type: 'main', muscle: 'legs', note: '', logged: [] }); renderWo(); });
  await a.p.locator('.wo-act .ck-f.w input').fill('22'); await a.p.locator('.wo-act .ck-f.r input').fill('2,5'); await a.tipp('.wo-act .wo-log', 250);
  t('22 Minuten, Stufe 2,5', JSON.stringify(await a.ev(() => { const l = D.active.exercises[0].logged[0]; return [l.r, l.w]; })) === '[22,2.5]', await a.ev(() => D.active.exercises[0].logged[0]));
  t('Meldung mit Komma', /2,5/.test(await a.p.locator('#toast').textContent())); await a.ctx.close();
});
gruppe('woche: an einem anderen Tag gemacht ist nicht verpasst', async t => {
  const a = await app({ leer: true });
  const r = await a.ev(() => {
    const echt = Date; const o = {};
    const heute = new echt(2026, 11, 24, 12); window.Date = class extends echt { constructor(...x) { super(...(x.length ? x : [+heute])); } static now() { return +heute; } };
    const nenn = () => [...document.querySelectorAll('.wt')].map(e => e.className.replace('wt ', '')).join(' ');
    D.history = []; renderDash(); o.leer = nenn();
    D.history = [{ id: 'x', date: '21.12.2026', planKey: 'FullBody_A', duration: 60, sets: [] }]; renderDash(); o.montag = nenn(); window.Date = echt; return o;
  });
  t('ohne Training: Dienstag verpasst', r.leer.split(' ')[1] === 'verpasst', r); t('A am Montag gemacht: Montag Haken, Dienstag frei', r.montag.startsWith('fertig frei'), r); await a.ctx.close();
});
gruppe('überspringen: gemachte Sätze zählen', async t => {
  const a = await app(); await a.start(); await a.tipp('.wo-act .wo-log', 750); await a.tipp('.wo-act .wo-log', 300);
  await a.tipp('.ck-t:has-text("Mehr")', 400); await a.tipp('.alt-item:has-text("Rest überspringen")', 300);
  t('nächste Übung ist dran', await a.ev(() => activeIndex(D.active.exercises)) === 1); await a.tipp('#toast .ta-b', 250);
  t('Rückgängig: wieder vier Sätze', await a.ev(() => D.active.exercises[0].sets === 4 && activeIndex(D.active.exercises) === 0));
  await a.ev(() => { skipEx(0); endWorkout(); }); await a.warte(200);
  t('beide Sätze stehen in der Historie', await a.ev(() => D.history.at(-1).sets.length) === 2); t('keine Fehler', !a.fehler.length, a.fehler); await a.ctx.close();
});
gruppe('zahl: antippen und tippen ersetzt', async t => {
  const a = await app(); await a.start(); const feld = a.p.locator('.wo-act .ck-f.w input');
  await feld.tap(); await a.p.keyboard.type('91,25'); t('sofort getippt', await feld.inputValue() === '91,25', await feld.inputValue());
  await a.ev(() => document.activeElement.blur()); await feld.tap(); await a.warte(150);
  await a.ev(() => { const e = document.activeElement; e.setSelectionRange(1, 1); }); await a.p.keyboard.type('70'); t('auch wenn das Gerät den Cursor dazwischen setzt (Safari)', await feld.inputValue() === '70', await feld.inputValue());
  await a.ev(() => document.activeElement.blur()); await feld.tap(); await a.warte(400); await feld.tap(); await a.p.keyboard.press('End'); await a.p.keyboard.type(',5'); t('zweiter Tipp setzt den Cursor, Ergänzen geht', await feld.inputValue() === '70,5', await feld.inputValue());
  for (const [steht, tippt] of [['8', '8,5'], ['8', '85'], ['1', '12'], ['102,5', '100']]) { await a.ev(() => document.activeElement.blur()); await feld.fill(steht); await a.ev(() => document.activeElement.blur()); await feld.tap(); await a.p.keyboard.type(tippt); t(`${steht} im Feld, ${tippt} getippt`, await feld.inputValue() === tippt, await feld.inputValue()); }
  await a.ev(() => document.activeElement.blur()); await feld.fill('70,5');
  await a.tipp('.wo-act .wo-log', 200); t('gespeichert wie getippt', (await a.satz()).startsWith('70.5x'), await a.satz()); t('keine Fehler', !a.fehler.length, a.fehler); await a.ctx.close();
});
gruppe('abgleich: Fenster und Rückgängig finden ihre Übung', async t => {
  const a = await app(); await a.start();
  const um = () => a.ev(() => { D = JSON.parse(JSON.stringify(D)); D.active.exercises.unshift(D.active.exercises.splice(3, 1)[0]); renderNachAbgleich(); });
  const n = i => a.ev(i => D.active.exercises[i].name, i); const alt = await n(0);
  await a.tipp('.ck-t:has-text("Tauschen")', 400); await um(); await a.tipp('.alt-row', 300);
  t('Tauschen trifft die Übung aus dem Fenster', await n(0) !== alt && (await n(1)) !== alt && !(await a.ev(x => D.active.exercises.some(e => e.name === x), alt)), await a.ev(() => D.active.exercises.map(e => e.name)));
  await a.tipp('.ck-t:has-text("Mehr")', 400); const ziel = await n(0); await um(); await a.tipp('.alt-item:has-text("Übung überspringen")', 250);
  t('Menü trifft die Übung aus dem Fenster', await a.ev(x => D.active.exercises.find(e => e.name === x).skipped, ziel) === true);
  await a.ev(() => { D = JSON.parse(JSON.stringify(D)); }); await a.tipp('#toast .ta-b', 250);
  t('Rückgängig wirkt auch nach einem Abgleich', await a.ev(x => D.active.exercises.find(e => e.name === x).skipped, ziel) === false);
  await a.tipp('.wo-act .wo-log', 250); await a.ev(() => skipEx(0)); await a.ev(() => { D = JSON.parse(JSON.stringify(D)); }); await a.tipp('#toast .ta-b', 250);
  t('ebenso bei „Rest überspringen“', await a.ev(() => D.active.exercises[0].sets) > 1);
  t('keine Fehler', !a.fehler.length, a.fehler); await a.ctx.close();
});
gruppe('abgleich: Notiz, RIR und Grenzen bleiben', async t => {
  const a = await app(); await a.start(); await a.tipp('.ck-t:has-text("Notiz")'); await a.p.locator('.wo-act .ck-note').fill('Schulter zwickt'); await a.tipp('.wo-act .rir-c.rir-0');
  await a.p.locator('.wo-act .ck-f.w input').tap(); await a.p.keyboard.type('99999');
  await a.ev(() => { D = JSON.parse(JSON.stringify(D)); D.active.exercises[0].logged.push({ w: 50, r: 8, rir: 2, note: '', t: 5 }); renderNachAbgleich(); });
  await a.tipp('.wo-act .wo-log', 600);
  t('gespeichert wie auf der Karte, Gewicht begrenzt', await a.ev(() => { const l = D.active.exercises[0].logged; return l.length === 2 && l[1].rir === 0 && l[1].note === 'Schulter zwickt' && l[1].w === 2000; }), await a.ev(() => D.active.exercises[0].logged)); await a.ctx.close();
});
gruppe('plan: Tausch behält die Satzzahl des Plans', async t => {
  const a = await app(); await a.start(); await a.ev(() => { D.active.exercises[0].sets = 2; renderWo(); });
  await a.tipp('.ck-t:has-text("Tauschen")', 400); await a.tipp('.alt-row', 300); const neu = await a.ev(() => D.active.exercises[0].name);
  await a.ev(() => hideToast()); await a.warte(400); await a.tipp('.ck-t:has-text("Mehr")', 400); await a.tipp('.alt-item:has-text("Dauerhaft im Plan")', 300);
  t('auch später übers Menü, mit 4 statt 2 Sätzen', JSON.stringify(await a.ev(() => { const e = D.plan.FullBody_A.exercises[0]; return [e.name, e.sets]; })) === JSON.stringify([neu, 4]), await a.ev(() => D.plan.FullBody_A.exercises[0]));
  await a.tipp('.ck-t:has-text("Mehr")', 400); t('danach steht es nicht mehr im Menü', await a.p.locator('.alt-item:has-text("Dauerhaft im Plan")').count() === 0);
  await a.ev(() => { cm('m-alt'); openAlternative(1); swapActiveExercise(0); window.__n = D.active.exercises[1].name; D.active.exercises[0].logged.push({ w: 40, r: 8, rir: 2, note: '', t: Date.now() }); endWorkout(); }); await a.warte(150);
  const knopf = await a.p.locator('#toast .ta-b').isVisible(); if (knopf) await a.p.evaluate(() => document.querySelector('#toast .ta-b').click());
  t('„Auch im Plan“ geht auch nach dem Trainingsende', !knopf || await a.ev(() => D.plan.FullBody_A.exercises[1].name === window.__n), await a.ev(() => [D.plan.FullBody_A.exercises[1].name, window.__n])); await a.ctx.close();
});
gruppe('wenig Zeit: gemachte Sätze zählen', async t => {
  const a = await app(); await a.start(); await a.ev(() => { const i = D.active.exercises.findIndex(e => /Seitheben/.test(e.name)); D.active.exercises[i].logged.push({ w: 9, r: 12, rir: 2, note: '', t: Date.now() }); trimWorkoutTo(10); endWorkout(); }); await a.warte(200);
  t('der eine Satz steht in der Historie', await a.ev(() => !D.active && D.history.at(-1).sets.some(s => /Seitheben/.test(s.ex)))); await a.ctx.close();
});
gruppe('karte: leeres Gewicht, viele Sätze, Figur', async t => {
  const a = await app({ leer: true, w: 375, h: 667 }); await a.start(); await a.tipp('.wo-act .wo-log', 200);
  t('ohne Gewicht wird gefragt, nicht 0 kg gespeichert', await a.satz() === '' && /Gewicht/.test(await a.p.locator('.wo-act .ck-err').textContent()));
  await a.p.locator('.wo-act .ck-f.w input').fill('0'); await a.tipp('.wo-act .wo-log', 300); t('eine getippte 0 gilt', (await a.satz()).startsWith('0x'), await a.satz());
  const b = await a.p.locator('.wo-act .ck-s.plus').boundingBox(); await a.p.touchscreen.tap(b.x + b.width / 2, b.y + 4); await a.warte(250);
  t('Plus gehört ganz der Leiste, nicht der Figur', await a.ev(() => D.active.exercises[0].sets) === 5 && await a.p.locator('.mbg.show').count() === 0, await a.ev(() => D.active.exercises[0].sets));
  await a.ev(() => { const e = D.active.exercises[0]; e.sets = 12; e.logged = Array.from({ length: 11 }, () => ({ w: 102.5, r: 10, rir: 2, note: '', t: 1 })); renderWo(); }); await a.warte(500);
  t('12 Sätze bleiben lesbar', await a.ev(() => [...document.querySelectorAll('.wo-act .ck-s')].every(e => e.getBoundingClientRect().width >= 44 && e.scrollWidth <= e.clientWidth + 1)) && await a.ev(() => document.documentElement.scrollWidth <= innerWidth));
  await a.ev(() => { D.active.exercises[0].logged.length = 1; ckDraft(D.active.exercises[0]).w = 90; ckDraft(D.active.exercises[0]).touched = true; deleteSet(0, 0); D.active.exercises[0].logged.push({ w: 60, r: 8, rir: 2, note: '', t: 9 }); renderWo(); });
  t('kein alter Entwurf nach dem Löschen', await a.zahl('w') === '60', await a.zahl('w')); await a.ctx.close();
});
gruppe('woche: Tage im Plan', async t => {
  const a = await app({ leer: true });
  const r = await a.ev(() => {
    const echt = Date, heute = new echt(2026, 11, 26, 12); window.Date = class extends echt { constructor(...x) { super(...(x.length ? x : [+heute])); } static now() { return +heute; } };
    const o = {}, ex = D.plan.FullBody_A.exercises, tag = d => ({ day: d, exercises: ex }), S = (d, k) => ({ id: d + k, date: d, planKey: k, duration: 60, sets: [] });
    const nenn = () => [...document.querySelectorAll('.wt')].map(e => e.className.replace('wt ', '').replace(' heute', '')).join(' ');
    D.plan = { A: tag('Mo, Do') }; D.history = [S('21.12.2026', 'A')]; renderDash(); o.zweimal = nenn();
    D.plan = { Push: tag('Mi'), Pull: tag('Mi') }; D.history = [S('22.12.2026', 'Push')]; renderDash(); o.doppelt = nenn();
    D.plan = { A: tag('Donnerstag') }; D.history = []; renderDash(); o.lang = nenn(); window.Date = echt; return o;
  });
  t('Mo gemacht, Do verpasst', r.zweimal === 'fertig frei frei verpasst frei frei frei', r); t('zwei Einheiten am selben Tag, eine nachgeholt: die andere fehlt', r.doppelt.split(' ')[2] === 'verpasst', r); t('ausgeschriebener Wochentag', r.lang.split(' ')[3] === 'verpasst', r);
  await a.ev(() => { dashTag = 'gestern'; document.getElementById('d-tag').textContent = 'alt'; document.dispatchEvent(new Event('visibilitychange')); }); t('neuer Tag nach dem Hintergrund', await a.p.locator('#d-tag').textContent() !== 'alt'); await a.ctx.close();
});
gruppe('meldung: „Auch im Plan“ übersteht das Pausenende', async t => {
  const a = await app(); await a.start(); await a.tipp('.wo-act .wo-log', 200); await a.ev(() => { openAlternative(1); swapActiveExercise(0); timerStartedAt -= 200000; }); await a.warte(600);
  t('Knopf ist noch da', await a.p.locator('#toast .ta-b').isVisible() && /Plan/.test(await a.p.locator('#toast .ta-b').textContent()));
  await a.ev(() => { openExNote('Bankdrücken'); document.getElementById('exn-text').value = 'Bank auf 5'; saveExNote(); }); await a.warte(150); t('Notiz steht sofort auf der Karte', /Bank auf 5/.test(await a.p.locator('.wo-act').textContent()));
  await a.ev(() => { startTmr(); endWorkout(); }); t('nach dem Ende ist der Kopf nicht leer', await a.ev(() => !document.getElementById('wo-sticky-top').classList.contains('rest'))); await a.ctx.close();
});
gruppe('supersatz: Paare bleiben Paare', async t => {
  const a = await app();
  const r = await a.ev(() => {
    const o = {}; const key = 'FullBody_A'; curTab = key; const ex = () => D.plan[key].exercises;
    const allein = l => { const n = {}; l.forEach(e => { if (e.ss) n[e.ss] = (n[e.ss] || 0) + 1; }); return Object.values(n).filter(c => c < 2).length; };
    let g = -1; for (let i = 0; i < ex().length && g < 0; i++) { toggleSuperset(i); if (ex()[i].ss) g = i; }
    o.gekoppelt = g >= 0; if (g < 0) return o;
    startWorkout(key); const l = D.active.exercises, i = l.findIndex(e => e.ss);
    openAlternative(i); swapActiveExercise(0); o.nachTausch = allein(D.active.exercises); o.nochPaar = D.active.exercises.filter(e => e.ss).length;
    D.active = null; delEx(ex().findIndex(e => e.ss)); o.nachLoeschen = allein(ex()); return o;
  });
  t('koppeln, tauschen, löschen: nie steht eine allein', r.gekoppelt && !r.nachTausch && r.nochPaar === 2 && !r.nachLoeschen, r);
  await a.ctx.close();
});

const los = gruppen.filter(([n]) => n.includes(nur));
const warteschlange = [...los];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (warteschlange.length) {
    const [n, f] = warteschlange.shift();
    try { await f((was, ok, d) => pruef(n, was, ok, d)); } catch (e) { rot.push(`[${n}] Abbruch: ${String(e.message).split('\n').slice(0, 3).join(' ')}`); }
  }
}));
await browser.close();
console.log(`${gut} bestanden, ${rot.length} fehlgeschlagen`); rot.forEach(r => console.log('  ✗ ' + r));
process.exit(rot.length ? 1 : 0);
