// Zufallslauf mit echten Tipps. Aufruf: node test/zufall.mjs <seed> <sekunden> <w> <h> [reduced]
import { boot } from './treiber.mjs';
let seed = +process.argv[2] || 1; const SEK = +process.argv[3] || 40, w = +process.argv[4] || 393, h = +process.argv[5] || 852;
const s0 = seed; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const a = await boot({ w, h, dpr: 1 }); const p = a.p; const spur = [], funde = [];
await a.ev(() => { window.open = () => null; window.print = () => {}; navigator.share = undefined; HTMLAnchorElement.prototype.click = new Proxy(HTMLAnchorElement.prototype.click, { apply(t, me, x) { if (me.download) return; return Reflect.apply(t, me, x); } }); });
const TABU = /Alle Daten löschen|Abmelden|resetAll|imp'\)|profile-pic|openReset/;
let saetzeVor = 0; const ende = Date.now() + SEK * 1000; let n = 0;
while (Date.now() < ende && funde.length < 6) {
  n++;
  const ziele = await a.ev(tabu => {
    const T = new RegExp(tabu), W = innerWidth, H = innerHeight, r = [];
    document.querySelectorAll('button,[onclick],input,select,textarea,summary,label.sw-toggle').forEach((e, i) => {
      const b = e.getBoundingClientRect(); if (b.width < 4 || b.height < 4 || b.top < 0 || b.bottom > H + 2 || b.left < -2 || b.right > W + 40) return;
      const x = Math.min(W - 2, b.left + b.width / 2), y = b.top + b.height / 2, o = document.elementFromPoint(x, y);
      if (!o || !(e === o || e.contains(o))) return; const oc = (e.getAttribute('onclick') || '') + ' ' + e.textContent + ' ' + (e.id || '');
      if (T.test(oc) || e.disabled || e.type === 'file') return;
      r.push({ x, y, t: e.tagName, ty: e.type || '', n: (e.getAttribute('aria-label') || e.textContent || e.id || e.className || '').trim().slice(0, 40), im: e.inputMode, sheet: !!e.closest('.mbg.show') });
    }); return r;
  }, TABU.source);
  const sheet = ziele.some(z => z.sheet);
  const u = rnd(); let was;
  try {
    if (!ziele.length || u < .1) { const d = Math.round((rnd() - .4) * 700); await p.mouse.wheel(0, d); was = 'scroll ' + d; }
    else if (u < .12 && sheet) { await a.ev(() => { const m = [...document.querySelectorAll('.mbg.show')].pop(); if (m) cm(m.id); }); was = 'zu'; }
    else if (u < .14 && !sheet) { const T = ['dash', 'plan', 'hist', 'ana', 'settings', 'wo'][Math.floor(rnd() * 6)]; await a.ev(t => { if (t !== 'wo' || D.active) tab(t); }, T); was = 'tab ' + T; }
    else if (u < .15) { await p.reload(); await p.waitForTimeout(250); was = 'neu laden'; }
    else {
      const z = ziele[Math.floor(rnd() * ziele.length)]; was = `${z.t} „${z.n.replace(/\s+/g, ' ')}“`;
      await p.touchscreen.tap(z.x, z.y);
      if ((z.t === 'INPUT' && !/checkbox|date|file/.test(z.ty)) || z.t === 'TEXTAREA') { const v = ['', '0', '7', '82,5', '12.5', '999999', '-5', 'abc <b>x</b>', "O'Neil \"q\"", '10'][Math.floor(rnd() * 10)]; await p.keyboard.press('Control+A'); await p.keyboard.type(v); if (rnd() < .5) await p.keyboard.press('Enter'); was += ` ← ${v}`; }
      if (z.t === 'INPUT' && z.ty === 'date') { await a.ev(() => document.activeElement && document.activeElement.blur()); }
    }
    await p.waitForTimeout(rnd() < .2 ? 350 : 60);
  } catch (e) { was = 'ABBRUCH ' + e.message.split('\n')[0]; }
  spur.push(was); if (spur.length > 14) spur.shift();
  const z = await a.ev(() => {
    const f = [];
    const scr = document.querySelectorAll('.screen.active'); if (scr.length !== 1) f.push('aktive Seiten: ' + scr.length);
    if (document.documentElement.scrollWidth > innerWidth + 1) f.push('Überbreite ' + (document.documentElement.scrollWidth - innerWidth));
    const tw = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let nd;
    while ((nd = tw.nextNode())) { const s = nd.textContent; if (/\bundefined\b|\bNaN\b|\[object |\bInfinity\b|\bnull\b/.test(s) && nd.parentElement && !nd.parentElement.closest('script,style,textarea') && nd.parentElement.getClientRects().length) { f.push('Text: ' + s.trim().slice(0, 60)); break; } }
    try { JSON.parse(localStorage.getItem('pb_data')); } catch { f.push('Speicher kaputt'); }
    (D.active ? D.active.exercises : []).forEach(e => { if (!Array.isArray(e.logged)) f.push('logged fehlt'); (e.logged || []).forEach(l => { if (!Number.isFinite(+l.w) || !Number.isFinite(+l.r) || +l.w < 0 || +l.r < 0 || l.w === '' || l.r === '') f.push('Satz kaputt ' + JSON.stringify(l)); }); if (!(+e.sets >= 1)) f.push('sets ' + e.sets); });
    (D.history || []).forEach(h => { if (!h || !h.date || !Array.isArray(h.sets)) f.push('Einheit kaputt'); (h.sets || []).forEach(l => { if (!Number.isFinite(+l.w) || !Number.isFinite(+l.r)) f.push('Historiensatz kaputt ' + JSON.stringify(l).slice(0, 90)); }); });
    const ids = D.history.map(h => h.id); if (new Set(ids).size !== ids.length) f.push('Einheit doppelt');
    if (D.active && scr[0] && scr[0].id === 's-wo') { const ai = activeIndex(D.active.exercises); const k = document.querySelectorAll('.wo-act').length; if (ai >= 0 && k !== 1 && !D.active.compact) f.push('aktive Karten: ' + k); if (ai < 0 && !document.querySelector('.wo-log.fin')) f.push('kein Abschluss'); }
    if (document.querySelector('img[onerror],b')&&[...document.querySelectorAll('b')].some(b=>b.textContent==='x')) f.push('HTML eingeschleust');
    return [...new Set(f)];
  }).catch(e => ['Auswertung: ' + e.message.split('\n')[0]]);
  while (a.errs.length) z.push('JS: ' + a.errs.shift());
  if (z.length) { funde.push({ z, spur: spur.slice(-7) }); await a.shot(`fuzz_${s0}_${funde.length}`); await p.reload(); await p.waitForTimeout(300); }
}
console.log(`seed ${s0} ${w}x${h}: ${n} Schritte, ${funde.length} Funde`); funde.forEach(f => console.log(JSON.stringify(f)));
await a.close();
