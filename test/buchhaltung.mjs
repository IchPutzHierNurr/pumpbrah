// node test/buchhaltung.mjs [seed] [aktionen]
// Buchhaltung: zufällige Aktionen direkt über die Funktionen der Knöpfe, jeder Satz wird mitgezählt.
import { boot } from './treiber.mjs';
const seed = +process.argv[2] || 1, N = +process.argv[3] || 1500;
const a = await boot({ dpr: 1, reduced: true });
const r = await a.ev(({ seed, N }) => {
  let s = seed; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, z = n => Math.floor(rnd() * n), aus = l => l[z(l.length)];
  const funde = [], spur = [], stat = {}; window.confirm = () => true;
  const zaehl = () => D.active ? D.active.exercises.map(e => e.logged.map(key).sort()) : [];
  const flach = () => zaehl().flat().sort().join('|'); let buch = [];
  const key = l => [l.w, l.r, l.rir, l.note || '', (l.t % 1).toFixed(3)].join('/');
  /* Tippen heißt: ins sichtbare Feld. */
  const tippe = (ei, k, v) => { const f = document.querySelector(`.ck-in[data-ei="${ei}"] .ck-f.${k} input`); if (!f) { funde.push('kein Feld auf der Karte'); return; } f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); };
  const A = {
    start() { if (!D.active) { startWorkout(aus(Object.keys(D.plan))); buch = []; } },
    satz() { if (!D.active) return; const offen = D.active.exercises.map((e, i) => i).filter(i => { const e = D.active.exercises[i]; return !e.skipped && e.logged.length < e.sets; }); if (!offen.length) return; const ei = rnd() < .6 ? activeIndex(D.active.exercises) : aus(offen); if (ei < 0) return;
      if (ei !== activeIndex(D.active.exercises) || !document.querySelector(`.ck-in[data-ei="${ei}"]`)) { D.active.openEx = ei; renderWo(); }
      const ex = D.active.exercises[ei], card = isCardioExercise(ex);
      for (let i = 0; i < z(4); i++) ckStep(ei, aus(['w', 'r']), aus([1, -1])); if (rnd() < .4) { const v = aus(['82,5', '60', '7,25', '0', '100']); tippe(ei, 'w', v); } if (rnd() < .3) tippe(ei, 'r', aus(['8', '12', '1', '5'])); if (rnd() < .4) ckRir(ei, z(6)); if (rnd() < .15) { ckDraft(ex).notiz = true; ckNotizText(ei, 'N' + z(99)); }
      if (rnd() < .3) renderWo();
      const d = { ...ckDraft(ex) }, vorher = ex.logged.length; ckSavedAt = 0; ckSave(ei);
      const ok = card ? d.w >= 1 : d.r >= 1 && (d.w !== null || ohneHantel(ex)); const l = ex.logged.at(-1);
      if (ok) { if (ex.logged.length !== vorher + 1) funde.push('nicht gespeichert'); else { const soll = card ? [d.r || 0, Math.round(d.w), d.rir] : [d.w || 0, d.r, d.rir]; if (JSON.stringify([l.w, l.r, l.rir]) !== JSON.stringify(soll)) funde.push('anders gespeichert ' + JSON.stringify([soll, l])); l.t = l.t + Math.round(rnd() * 1e6) / 1e6; save(); buch.push(key(l)); } } else if (ex.logged.length !== vorher) funde.push('ohne Wiederholungen gespeichert'); },
    aendern() { const l = D.active && D.active.exercises.map((e, i) => i).filter(i => D.active.exercises[i].logged.length); if (!l || !l.length) return; const ei = aus(l), e = D.active.exercises[ei], si = z(e.logged.length), alt = key(e.logged[si]); openSetEditor(ei, si); document.getElementById('edit-set-w').value = aus([50, 62.5, 80]); document.getElementById('edit-set-r').value = aus(['9', '11', '', '0']); document.getElementById('se-save').click(); cm('m-setedit'); buch[buch.indexOf(alt)] = key(e.logged[si]); },
    loeschen() { const l = D.active && D.active.exercises.map((e, i) => i).filter(i => D.active.exercises[i].logged.length); if (!l || !l.length) return; const ei = aus(l), e = D.active.exercises[ei], si = z(e.logged.length), alt = key(e.logged[si]); deleteSet(ei, si); if (rnd() < .5) { const b = document.querySelector('#toast .ta-b'); if (b) b.click(); } else buch.splice(buch.indexOf(alt), 1); },
    skip() { if (D.active) skipEx(z(D.active.exercises.length)); if (rnd() < .4) document.querySelector('#toast .ta-b')?.click(); }, unskip() { if (D.active) unskipEx(z(D.active.exercises.length)); },
    mehr() { if (D.active) adjustActiveSets(z(D.active.exercises.length), aus([1, -1])); },
    schieben() { if (D.active) moveActiveExercise(z(D.active.exercises.length), aus([1, -1])); },
    tausch() { if (!D.active) return; const ei = z(D.active.exercises.length); openAlternative(ei); if (altState.list.length) swapActiveExercise(z(altState.list.length)); if (rnd() < .3) document.querySelector('#toast .ta-b')?.click(); cm('m-alt'); },
    super() { if (!D.active) return; const l = D.active.exercises, i = z(l.length - 1); if (!l[i].ss && !l[i + 1].ss) { l[i].ss = l[i + 1].ss = 'S' + z(9999); renderWo(); } },
    auf() { if (D.active) toggleWoRow(z(D.active.exercises.length)); }, dicht() { if (D.active) toggleWorkoutCompact(); }, erledigt() { if (D.active) toggleWoDone(); },
    laden() { const v = flach(); D = JSON.parse(localStorage.getItem('pb_data')); normalizeData(); renderAll(); if (flach() !== v) { funde.push('nach Neuladen anders'); buch = zaehl().flat(); } },
    abgleich() { const v = flach(); D = mergeSyncedData(JSON.parse(JSON.stringify(D))); normalizeData(); renderNachAbgleich(); if (flach() !== v) funde.push('nach Abgleich mit sich selbst anders'); },
    seite() { tab(aus(['dash', 'plan', 'hist', 'ana', 'settings'])); if (D.active && rnd() < .8) tab('wo'); },
    ende() { if (!D.active || !buch.length || rnd() < .7) return; const n = D.history.length, soll = buch.length; window.__ue = D.active.exercises.filter(e => e.skipped).reduce((a, e) => a + e.logged.length, 0); endWorkout(); if (D.active) return; const h = D.history.at(-1); if (D.history.length !== n + 1) funde.push('Historie +' + (D.history.length - n)); else if (h.sets.length !== soll) funde.push(`Historie ${h.sets.length} statt ${soll} Sätze, übersprungen mit Sätzen: ${window.__ue}`); buch = []; cm('m-wosummary'); }
  };
  const G = [...Array(14).fill('satz'), 'start', 'start', 'start', 'aendern', 'aendern', 'loeschen', 'skip', 'unskip', 'unskip', 'mehr', 'mehr', 'schieben', 'tausch', 'super', 'auf', 'auf', 'dicht', 'erledigt', 'laden', 'abgleich', 'seite', 'ende'];
  for (let i = 0; i < N && funde.length < 5; i++) { const w = aus(G); stat[w] = (stat[w] || 0) + 1; spur.push(w); const f0 = funde.length;
    try { A[w](); } catch (e) { funde.push(w + ': ' + e.message + ' ' + String(e.stack).split('\n')[1]); }
    if (D.active) { if (flach() !== [...buch].sort().join('|')) { funde.push(`${w}: ${flach().split('|').length} Sätze, Buch ${buch.length}`); buch = zaehl().flat(); }
      const ids = D.active.exercises.map(e => e.id); if (new Set(ids).size !== ids.length) funde.push(w + ': doppelte Übungs-id');
      const n = {}; D.active.exercises.forEach(e => e.ss && (n[e.ss] = (n[e.ss] || 0) + 1)); if (document.querySelector('#s-wo.active')) { const ai = activeIndex(D.active.exercises); const oe = D.active.openEx, fertigerPartner = oe != null && groupMembers(D.active.exercises, ai).includes(oe) && D.active.exercises[oe].logged.length >= D.active.exercises[oe].sets; if (ai >= 0 && !fertigerPartner && !document.querySelector('.wo-act .wo-log')) funde.push(w + ': keine Karte zum Speichern'); } }
    if (funde.length > f0) funde[funde.length - 1] += '   ← ' + spur.slice(-5).join(' → '); }
  return { funde, stat };
}, { seed, N });
console.log('seed', seed, 'Aktionen', Object.values(r.stat).reduce((a, b) => a + b, 0), 'Sätze', r.stat.satz, 'Enden', r.stat.ende, 'Funde', r.funde.length); r.funde.forEach(f => console.log('  ', f)); if (a.errs.length) console.log('JS', [...new Set(a.errs)].slice(0, 4)); await a.close();
