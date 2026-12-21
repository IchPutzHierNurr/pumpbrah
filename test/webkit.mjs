// Dieselben Handgriffe in WebKit, der Technik hinter Safari. Braucht einmalig:
//   apt-get install -y webkit2gtk-driver xvfb
import { wk } from './webkit-treiber.mjs'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const hier = path.dirname(new URL(import.meta.url).pathname);
const S = (process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'pumpbrah-'))) + '/', U = 'file://' + path.resolve(hier, '../index.html');
const saat = fs.readFileSync(path.join(hier, 'bedienung.mjs'),'utf8').match(/function saat\(o\) \{[\s\S]*?\n\}\n/)[0];
const k = await wk({ url: U, w: 393, h: 900 }); await k.wait(900); let rot=0; const T=(n,ok,d)=>{ if(!ok)rot++; console.log((ok?'✓ ':'✗ ')+n+(ok?'':'  '+JSON.stringify(d))) };
await k.ev(`function(){${saat};saat({});return 1}`); await k.nav(U); await k.wait(900);
await k.ev(()=>{window.__e=[];window.addEventListener('error',e=>__e.push(e.message));window.addEventListener('unhandledrejection',e=>__e.push('P '+e.reason));startWorkout('FullBody_A');return 1}); await k.wait(500);
// Tippen, dann Abgleich, dann direkt speichern
let id=await k.tap('.wo-act .ck-f.w input'); await k.type(id,'91,25'); await k.ev(()=>{D=JSON.parse(JSON.stringify(D));D.active.exercises.unshift(D.active.exercises.splice(3,1)[0]);renderNachAbgleich();return 1});
T('Feld bleibt', await k.ev(()=>document.activeElement.tagName)==='INPUT'); const n=await k.ev(()=>document.querySelector('.wo-act .ck-id .n').textContent);
await k.tap('.wo-act .wo-log'); await k.wait(500); T('Satz an der richtigen Übung', await k.ev(n=>{const e=D.active.exercises.find(x=>exKurz(x.name)===n);return e.logged.length===1&&e.logged[0].w===91.25},n), await k.ev(()=>D.active.exercises.map(e=>e.name+e.logged.length)));
await k.ev(()=>{const e=D.active.exercises;e[2].ss=e[3].ss='A';e.slice(0,2).forEach(x=>{while(x.logged.length<x.sets)x.logged.push({w:40,r:8,rir:2,note:'',t:1})});D.active.openEx=null;renderWo();window.scrollTo(0,0);return 1}); await k.wait(300); await k.shot(S+'wkss.png');
await k.ev(()=>{resetTmr();document.querySelector('.pr-pop,.confetti')?.remove();return 1}); await k.wait(2600); await k.tap('.wo-act .ck-p:nth-child(2)'); await k.wait(700); T('Partner angetippt', await k.ev(()=>document.querySelectorAll('.wo-act .ck-p')[1].classList.contains('an')));
await k.ev(()=>{document.querySelector('.ck-tools').scrollIntoView({block:'center'});return 1}); await k.wait(400); await k.tap('.ck-tools .ck-t:last-child'); await k.wait(500); await k.shot(S+'wkmenu.png'); await k.ev(()=>{cm('m-alt');return 1}); await k.wait(300);
await k.ev(()=>{openSetEditor(0,0);return 1}); await k.wait(500); id=await k.tap('#edit-set-w'); await k.wait(150); await k.type(id,'62'); T('Satz-Fenster: Zahl ersetzt', await k.ev(()=>document.getElementById('edit-set-w').value)==='62', await k.ev(()=>document.getElementById('edit-set-w').value)); await k.ev(()=>{document.getElementById('edit-set-r').value='1';return 1}); id=await k.tap('#edit-set-r'); await k.type(id,'12'); T('sofort getippt: ersetzt', await k.ev(()=>document.getElementById('edit-set-r').value)==='12', await k.ev(()=>document.getElementById('edit-set-r').value)); await k.ev(()=>{document.getElementById('edit-set-r').value='';return 1}); await k.tap('#se-save'); await k.wait(200); T('leer: Meldung', await k.ev(()=>!document.getElementById('edit-set-r-err').hidden)); await k.ev(()=>{cm('m-setedit');return 1});
await k.nav(U); await k.wait(900); T('Neuladen: läuft weiter', await k.ev(()=>!!D.active&&document.querySelector('#s-wo.active .wo-act .wo-log')!==null));
await k.ev(()=>{window.__e2=1;endWorkout();return 1}); await k.wait(600); await k.shot(S+'wkend.png'); T('gespeichert', await k.ev(()=>!D.active));
await k.ev(()=>{cm('m-wosummary');showExHist('Bankdrücken');return 1}); await k.wait(500); await k.shot(S+'wkverl.png');
await k.close();
process.exit(rot ? 1 : 0);
