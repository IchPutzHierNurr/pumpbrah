// Bedient die echte App in Chromium wie ein iPhone. Ändert nichts im Repo.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const require = createRequire('/opt/node22/lib/node_modules/playwright/package.json');
const pw = require('playwright');
const HIER = path.dirname(new URL(import.meta.url).pathname);
export const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'pumpbrah-'));
export const URL_APP = 'file://' + (process.env.APP || path.resolve(HIER, '../index.html'));

export async function boot(o = {}) {
  const { w = 393, h = 852, fresh = false, seed = 'voll', reduced = false, video = false, dpr = 2 } = o;
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true,
    reducedMotion: reduced ? 'reduce' : 'no-preference', locale: 'de-DE',
    ...(video ? { recordVideo: { dir: SHOTS, size: { width: w, height: h } } } : {}) });
  await ctx.route(/^https?:/, r => r.abort());
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => { errs.push(e.message); console.error('PAGEERROR', e.message); });
  p.on('dialog', d => { console.error('DIALOG', d.message()); d.accept(); });
  await p.goto(URL_APP);
  if (!fresh) {
    await p.evaluate(seedFn, seed);
    await p.goto(URL_APP);
  }
  await p.waitForTimeout(700);
  const shot = (n, opt = {}) => p.screenshot({ path: `${SHOTS}/${n}.png`, ...opt });
  const tap = async (sel, wait = 450) => {
    const l = typeof sel === 'string' ? p.locator(sel).first() : sel;
    await l.tap({ timeout: 4000 }); await p.waitForTimeout(wait);
  };
  const ev = (f, a) => p.evaluate(f, a);
  const wait = ms => p.waitForTimeout(ms);
  return { b, ctx, p, errs, shot, tap, ev, wait, close: () => b.close() };
}

// Läuft im Seitenkontext: neun Wochen Di/Do/Sa mit steigenden Gewichten.
function seedFn(kind) {
  const D0 = JSON.parse(JSON.stringify(DEFAULT_PLAN));
  const start = { 'Bankdrücken': 67.5, 'Maschinenrudern eng neutral': 55, 'Klimmzüge weit': 0, 'Beinpresse': 140, 'Beinbeuger sitzend': 45, 'KH Seitheben': 9, 'Face Pulls': 22.5, 'Slantboard Calf Raise': 40, 'Wadenheben sitzend': 45, 'Trizepsdrücken Seil': 25, 'Kabelcrunches': 45, 'Schrägbankdrücken Kurzhantel': 24, 'Latziehen breit Obergriff': 57.5, 'Rumänisches Kreuzheben': 80, 'Leg Extension': 50, 'Beinbeuger stehend': 25, 'Schulterdrücken Maschine': 40, 'Kurzhantel Reverse Butterfly': 8, 'Wadenheben stehend': 70, 'Schrägbank-Kurzhantelcurl': 12, 'Hängendes Beinheben': 0, 'Dips an der Maschine': 60, 'Kabelzug-Fliegende': 15, 'Kabelrudern sitzend eng': 55, 'Überzüge am Kabel': 27.5, 'Hackenschmidt-Kniebeuge': 80, 'Pendelkniebeuge': 60, 'Beinbeuger liegend': 40, 'Seitheben Kabel': 7.5, 'Reverse Butterfly Maschine': 35, 'Wadenpresse an der Beinpresse': 100, 'Katana Extensions Kabel': 15, 'Hammercurls Kabel': 27.5 };
  const wd = { So: 0, Mo: 1, Di: 2, Mi: 3, Do: 4, Fr: 5, Sa: 6 };
  const hist = []; const now = new Date(); now.setHours(18, 0, 0, 0);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let back = 63; back >= 1; back--) {
    const d = new Date(now); d.setDate(d.getDate() - back);
    const wk = Math.floor((63 - back) / 7);
    for (const [k, t] of Object.entries(D0)) {
      if (wd[t.day] !== d.getDay()) continue;
      if (wk === 4 && k === 'FullBody_C') continue;
      const sets = [];
      t.exercises.forEach(e => {
        const base = start[e.name] || 20; const inc = base >= 60 ? 2.5 : base >= 20 ? 1.25 : 0.5;
        const w0 = base ? Math.round((base + Math.floor(wk / 2) * inc) * 4) / 4 : 0;
        for (let i = 0; i < e.sets; i++) sets.push({ ex: e.name, nr: i + 1, w: w0, r: Math.max(e.rmin, Math.min(e.rmax, e.rmin + (wk % 2) * 2 + 1 - Math.floor(i / 2))), rir: i === e.sets - 1 ? 1 : 2, note: '', muscle: e.muscle, type: 'main', mode: '' });
      });
      hist.push({ id: 's' + back, updatedAt: +d, date: d.toLocaleDateString('de-DE'), planKey: k, duration: 88 + Math.round(rnd() * 24), sets });
    }
  }
  const weights = [];
  for (let back = 60; back >= 2; back -= 4) { const d = new Date(now); d.setDate(d.getDate() - back); weights.push({ date: d.toLocaleDateString('de-DE'), kg: Math.round((84.6 - (60 - back) * 0.035 + (rnd() - .5) * .5) * 10) / 10 }); }
  const data = { plan: D0, history: kind === 'neu' ? [] : hist, active: null, settings: { compound: 120, isolation: 90 }, notes: { 'Beinpresse': 'Sitz auf 4, Füße hoch' }, health: { sick: false }, bio: { height: 183, birth: '1991-05-14', weights: kind === 'neu' ? [] : weights }, profile: { name: 'Chris', days: 3 }, ui: { setupDone: true, name: 'Chris' } };
  localStorage.setItem('pb_sync', 'offline'); localStorage.setItem('pb_data', JSON.stringify(data));
}
