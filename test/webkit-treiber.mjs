// Kleiner WebDriver-Client für WebKitGTK (gleiche Engine-Familie wie Safari).
import { spawn } from 'node:child_process'; import fs from 'node:fs';
export async function wk({ w = 393, h = 852, port = 4500 + Math.floor(Math.random() * 400), url } = {}) {
  const disp = ':' + (100 + port % 400);
  const x = spawn('Xvfb', [disp, '-screen', '0', '1000x1000x24'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 500));
  const env = { ...process.env, DISPLAY: disp, WEBKIT_DISABLE_COMPOSITING_MODE: '1', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', LIBGL_ALWAYS_SOFTWARE: '1' };
  for (const k of ['https_proxy', 'HTTPS_PROXY', 'http_proxy', 'HTTP_PROXY']) delete env[k];
  const d = spawn('WebKitWebDriver', ['--port=' + port], { env, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 700));
  const rq = async (m, p, b) => { const r = await fetch(`http://127.0.0.1:${port}${p}`, { method: m, body: b === undefined ? undefined : JSON.stringify(b), headers: { 'content-type': 'application/json' } }); const j = await r.json(); if (j.value && j.value.error) throw new Error(j.value.error + ': ' + String(j.value.message).slice(0, 200)); return j.value; };
  const s = await rq('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } });
  const b = '/session/' + s.sessionId;
  await rq('POST', b + '/window/rect', { width: w, height: h });
  const ev = (f, ...a) => rq('POST', b + '/execute/sync', { script: `return (${f}).apply(null, arguments)`, args: a });
  const nav = u => rq('POST', b + '/url', { url: u });
  const shot = async f => fs.writeFileSync(f, Buffer.from(await rq('GET', b + '/screenshot'), 'base64'));
  const tap = async sel => { const e = await rq('POST', b + '/element', { using: 'css selector', value: sel }); const id = Object.values(e)[0]; await rq('POST', b + `/element/${id}/click`, {}); return id; };
  const type = (id, text) => rq('POST', b + `/element/${id}/value`, { text });
  const close = async () => { try { await rq('DELETE', b); } catch {} d.kill(); x.kill(); };
  if (url) await nav(url);
  return { ev, nav, shot, tap, type, close, version: s.capabilities.browserVersion, wait: ms => new Promise(r => setTimeout(r, ms)) };
}
