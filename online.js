/* =========================================================================
   MANITA · Online — partidos reales entre dos móviles con código de sala
   Base de datos compartida del artefacto (tiempo real) + identidad del usuario.
   Cada club escribe SOLO su propio documento pl/<su id> (regla {self}).
   Juego limpio sin servidor de cálculo: compromiso-revelación.
     1) cada uno guarda su decisión en privado y publica solo su huella SHA-256
     2) cuando las DOS huellas están publicadas, cada uno revela su decisión
     3) los dos móviles comprueban la huella del otro y resuelven igual
   Así nadie puede ver la decisión del rival antes de fijar la suya, ni
   cambiarla después. Límite honesto: la precisión del minijuego la mide el
   propio móvil del lanzador; un cliente manipulado podría declarar dorados.
   ========================================================================= */
const NET={db:null,uid:null,on:false,tried:false,me:null,opp:null,oppId:null,uOpp:null,uQ:null,waiters:[],w:Promise.resolve(),hb:null,lastMsg:0,seenMsg:0,view:null};
const ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MSGS=['A la izquierda','Te estoy leyendo','Buena parada','Sin pistas','¡Vamos!','Uff…'];
const BAD=/(puta|puto|put[oa]s|mierda|cabr[oó]n|maric|hijo ?de|zorra|subnormal|retrasad|negr[oa]t|sudaca|moro|polla|co[ñn]o|joder|gilipoll|imb[eé]cil|nazi|fuck|shit|bitch|\d{6,}|@|https?:)/i;
const cleanBanner=t=>{t=String(t||'').replace(/[<>"'`]/g,'').replace(/\s+/g,' ').trim().slice(0,24);return BAD.test(t)?'':t};
const sha=async s=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')};
const mkSalt=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
const clone=o=>JSON.parse(JSON.stringify(o));
const fresh=(code,role)=>({code,role,opp:null,n:0,club:S.club||'Mi club',banner:(S.std&&S.std.banner)||'',seals:Object.keys(S.sellos).length,est:(S.std&&S.std.estadio)||'',kit:(({c1,c2,c3,sh,pat,goal})=>({c1,c2,c3,sh,pat,goal}))(S.std||{}),at:Date.now(),pref:'r',lc:null,lr:null,cc:null,cr:null,c:{},r:{},msg:null,rv:0,left:0,done:0});

/* ---------- conexión directa entre móviles (PeerJS, sin cuentas) ----------
   El servicio público de PeerJS solo presenta a los dos móviles; las jugadas
   viajan directamente entre ellos (WebRTC). Cada móvil envía SU documento
   completo al otro cada vez que cambia; el motor del partido es el mismo. */
const PFX='manita-penaltis-';
const NETKEY='manita2.net'+(window.__KEYSFX||'');
NET.peer=null;NET.conn=null;NET.lastRx=0;NET.retry=null;
function netInit(){
 try{NET.uid=localStorage.getItem('manita2.uid'+(window.__KEYSFX||''))}catch(e){}
 if(!NET.uid){NET.uid='u'+mkSalt().slice(0,16);try{localStorage.setItem('manita2.uid'+(window.__KEYSFX||''),NET.uid)}catch(e){}}
 try{const m=JSON.parse(localStorage.getItem(NETKEY));if(m&&m.code)NET.me=m}catch(e){}
 const ready=()=>{NET.on=typeof Peer!=='undefined';NET.tried=true;if(NAV=='home'&&!$('#match')&&!$('#lobby')&&!S.first)home()};
 if(typeof Peer!=='undefined')return ready();
 const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';s.onload=ready;s.onerror=()=>{NET.tried=true};document.head.appendChild(s)}
function cloudSave(){return Promise.resolve()}
async function cloudLoad(){}
function netSave(){NET.me.at=Date.now();try{localStorage.setItem(NETKEY,JSON.stringify(NET.me))}catch(e){}send();return Promise.resolve()}
function send(){if(NET.conn&&NET.conn.open){try{NET.conn.send({t:'doc',d:clone(NET.me)})}catch(e){}}}
function hbStart(){clearInterval(NET.hb);NET.hb=setInterval(()=>{if(NET.me&&NET.me.code&&!NET.me.left)send()},5000)}
function hbStop(){clearInterval(NET.hb)}
const oppAlive=()=>NET.opp&&Date.now()-NET.lastRx<20000;
// pending=true (anfitrión): la conexión nueva NO sustituye a la activa hasta demostrar que es el rival legítimo.
function wire(conn,pending){if(!pending){if(NET.conn&&NET.conn!==conn){try{NET.conn.close()}catch(e){}}NET.conn=conn}
 conn.on('open',()=>{if(NET.conn===conn){send();NET.view&&NET.view()}else if(pending){try{conn.send({t:'hello',code:NET.me&&NET.me.code})}catch(e){}}});
 conn.on('data',m=>{if(!NET.me||!m)return;
  if(m.t==='full'){if(NET.me.role=='g'&&!NET.me.opp){NET.full=true}try{conn.close()}catch(e){}return}
  if(m.t==='rx'){if(conn===NET.conn&&window.VOZ)VOZ.react(m.e);return}
  if(m.t!=='doc'||!m.d)return;const d=m.d;if(d.code!==NET.me.code||typeof d.uid!=='string'||d.role===NET.me.role)return;
  if(NET.me.role=='h'){if(d.role!=='g')return;
   if(NET.me.opp&&d.uid!==NET.me.opp){try{conn.send({t:'full'})}catch(e){}setTimeout(()=>{try{conn.close()}catch(e){}},300);return}   // tercer participante: fuera
   if(NET.conn!==conn){if(NET.conn){try{NET.conn.close()}catch(e){}}NET.conn=conn;setTimeout(send,0)}   // es el rival legítimo (o el primero): ahora sí sustituye
   if(!NET.me.opp){NET.me.opp=d.uid;netSave()}}
  else{if(d.role!=='h'||(NET.me.opp&&d.uid!==NET.me.opp)||NET.conn!==conn)return}
  NET.lastRx=Date.now();NET.opp=d;onOpp()});
 conn.on('close',()=>{if(NET.conn===conn)NET.conn=null;NET.view&&NET.view();if(NET.me&&NET.me.role=='g'&&!NET.me.left&&!NET.full)reconnectSoon()});
 conn.on('error',()=>{})}
function reconnectSoon(){clearTimeout(NET.retry);NET.retry=setTimeout(()=>{if(!NET.me||NET.me.left||(NET.conn&&NET.conn.open))return;guestConnect().catch(()=>reconnectSoon())},3000)}
function newPeer(id){return new Promise((res,rej)=>{let p;try{p=id?new Peer(id,{debug:0}):new Peer({debug:0})}catch(e){return rej(e)}
 const to=setTimeout(()=>rej('timeout'),15000);
 p.on('open',()=>{clearTimeout(to);res(p)});p.on('error',e=>{clearTimeout(to);rej(e&&e.type||e)});
 p.on('disconnected',()=>{try{if(!p.destroyed)p.reconnect()}catch(e){}})})}
async function hostOpen(code,tries=1){for(let k=0;k<tries;k++){try{const p=await newPeer(PFX+code);NET.peer&&NET.peer!==p&&NET.peer.destroy();NET.peer=p;p.on('connection',c=>{wire(c,true)});return true}catch(e){if(e!=='unavailable-id'||k==tries-1)throw e;await wait(4000)}}}
async function guestConnect(){if(!NET.peer||NET.peer.destroyed){NET.peer=await newPeer()}
 const session=NET.me;return new Promise((res,rej)=>{const c=NET.peer.connect(PFX+session.code,{reliable:true});let stopped=false,iv,to;
 const finish=(err)=>{if(stopped)return;stopped=true;clearTimeout(to);clearInterval(iv);if(err){try{c.close()}catch(e){}rej(err)}else res()};
 const chk=()=>{if(NET.me!==session)return finish('cancel');if(NET.full)return finish('full');if(c.open&&NET.opp&&NET.opp.code===session.code&&Date.now()-NET.lastRx<12000)finish()};
 // Un canal abierto no basta: aún tenemos que recibir el documento del anfitrión.
 to=setTimeout(()=>finish('nohost'),12000);iv=setInterval(chk,200);wire(c);chk()})}
function watchOpp(){}function hostListen(){}
function netStopWatch(){NET.waiters=[];NET.view=null;NET.opp=null;clearTimeout(NET.retry)}
const homeRole=()=>{const h=NET.me.role=='h'?NET.me:NET.opp;const p=h?h.pref:'r';if(p=='h'||p=='g')return p;let x=0;for(const ch of NET.me.code)x+=ch.charCodeAt(0);return x%2?'h':'g'};
const iAmHome=()=>homeRole()==NET.me.role;
function onOpp(){const o=NET.opp;if(!o)return;
 if(o.msg&&o.msg.t>NET.seenMsg){NET.seenMsg=o.msg.t;if(!S.hideMsg&&MSGS[o.msg.k])bubble(MSGS[o.msg.k])}
 NET.waiters.slice().forEach(f=>f());NET.view&&NET.view()}
function waitOpp(pred){return new Promise(res=>{const chk=()=>{const o=NET.opp;if(o&&NET.me&&o.code==NET.me.code&&pred(o)){NET.waiters=NET.waiters.filter(f=>f!==chk);res(o);return true}return false};if(!chk())NET.waiters.push(chk)})}
// Espera acotada para cada penalti. No se inventan victoria ni recompensa por un corte.
function waitShot(pred,limit=90000){const session=NET.me;return new Promise(resolve=>{
 let timer;const check=()=>{const o=NET.opp;if(NET.me!==session||!session||session.left)return finish('cancel');
 if(o&&o.code===session.code&&o.n===session.n){if(pred(o))return finish('ok');if(o.left)return finish('left')}};
 const finish=status=>{clearTimeout(timer);NET.waiters=NET.waiters.filter(f=>f!==check);resolve(status)};
 NET.waiters.push(check);timer=setTimeout(()=>finish('timeout'),limit);check()
})}

// Espera de fase con límite: si el rival no responde, se pregunta al jugador (seguir esperando o salir). Nunca se inventa un resultado.
async function phaseWait(pred,ms,txt){for(;;){const st=await waitShot(pred,ms);if(st==='ok')return true;if(st==='cancel')return false;
  if(st==='left'){toast('El rival ha salido de la sala.');await roomLeave();return false}
  const go=await new Promise(r=>{const m=modal(`<h3>El rival no responde</h3><p class="small">${txt||'Puede que haya perdido la conexión.'}</p><button class="btn" id="w">Seguir esperando</button><button class="btn g" id="x" style="margin-top:8px">Salir de la sala</button>`);m.classList.add('netm');m.querySelector('#w').onclick=()=>{m.remove();r(true)};m.querySelector('#x').onclick=()=>{m.remove();r(false)}});
  if(!go){await roomLeave();return false}}}
// Comprobaciones idénticas al empezar y al reanudar: alineación sellada y cambio sellado del rival.
async function verifyLine(o,n){return validLine(o.lr)&&await sha('L|'+NET.me.code+'|'+n+'|'+JSON.stringify([o.lr.sh,o.lr.gk])+'|'+o.lr.s)===o.lc}
async function verifyChange(o,n){return !!o.cr&&validChange({sh:o.lr.sh,gk:o.lr.gk},o.cr.ch)&&await sha('C|'+NET.me.code+'|'+n+'|'+JSON.stringify(o.cr.ch)+'|'+o.cr.s)===o.cc}
function annul(t){const m=modal(`<h3>Partido anulado</h3><p>${t}</p><button class="btn" onclick="this.closest('.modal').remove()">Vale</button>`);m.classList.add('netm2');return roomLeave()}

/* ---------- salas ---------- */
async function roomCreate(pref){let code,ok=false;netStopWatch();
 for(let t=0;t<5&&!ok;t++){code=Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>ALPH[x%32]).join('');try{await hostOpen(code);ok=true}catch(e){if(e!=='unavailable-id')throw e}}
 if(!ok)throw'sin sala';NET.me=fresh(code,'h');NET.me.uid=NET.uid;NET.me.pref=pref;await netSave();return code}
async function roomJoin(code){code=code.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!=6)throw'El código tiene 6 caracteres.';
 netStopWatch();NET.full=false;NET.me=fresh(code,'g');NET.me.uid=NET.uid;
 try{await guestConnect()}catch(e){NET.me=null;try{localStorage.removeItem(NETKEY)}catch(x){}throw e==='full'?'Esa sala ya tiene rival.':e==='nohost'||e==='peer-unavailable'?'No encuentro esa sala. ¿Tu rival la tiene abierta en pantalla?':'No se pudo conectar. Revisa la conexión y prueba otra vez.'}
 if(NET.opp.opp&&NET.opp.opp!==NET.uid){NET.me=null;try{NET.conn&&NET.conn.close()}catch(e){}throw'Esa sala ya tiene rival.'}
 NET.me.opp=NET.opp.uid;await netSave()}
async function roomLeave(){if(NET.me&&NET.me.code){NET.me.left=1;await netSave();await wait(300)}hbStop();clearInterval(NET.tm);clearTimeout(NET.retry);
 const code=NET.me&&NET.me.code;NET.waiters.slice().forEach(f=>{try{f()}catch(e){}});   // despierta las esperas pendientes para que se cancelen
 netStopWatch();try{NET.conn&&NET.conn.close();NET.peer&&NET.peer.destroy()}catch(e){}NET.conn=NET.peer=null;NET.me=null;NET.full=false;started=false;
 if(code&&S.sec){Object.keys(S.sec).forEach(k=>{if(k.includes(code))delete S.sec[k]});save()}
 try{localStorage.removeItem(NETKEY)}catch(e){}['#lobby','#chg','#match'].forEach(x=>$(x)&&$(x).remove());document.querySelectorAll('.modal.netm').forEach(m=>m.remove());crowd(false);if(window.drums)drums(false);home()}

/* ---------- menú «Jugar contra un amigo» ---------- */
function friendMenu(){ac();
 if(!NET.on){modal(`<h3>Jugar contra un amigo</h3><p style="font-size:14.5px">${NET.tried?'No se pudo cargar el sistema de conexión. Revisa que tienes internet y recarga la página.':'Preparando la conexión… prueba en un segundo.'}</p><button class="btn g" onclick="this.closest('.modal').remove()">Vale</button>`);return}
 autoLine();if(!lineOk()){toast('Necesitas 5 lanzadores y un portero');return squad()}
 const m=modal(`<div class="k">PARTIDO REAL · DOS MÓVILES</div><h3>Jugar contra un amigo</h3>
  <p class="small muted" style="margin-top:-4px">Crea una sala y envíale el código, o escribe el código que te han pasado.</p>
  <div class="k" style="text-align:left;margin:12px 0 6px">CREAR SALA · ¿QUIÉN JUEGA EN CASA?</div>
  <div class="row"><button class="btn" data-c="h">🏟 Yo</button><button class="btn g" data-c="g">El rival</button><button class="btn g" data-c="r">🎲 Sorteo</button></div>
  <div class="k" style="text-align:left;margin:16px 0 6px">UNIRME CON CÓDIGO</div>
  <input id="cj" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="ABC123" style="width:100%;font:800 24px ui-monospace,monospace;letter-spacing:6px;text-align:center;padding:10px;border-radius:12px;border:1px solid #3a4a3e;background:#0f1a13;color:#fff;text-transform:uppercase">
  <button class="btn" id="jn" style="margin-top:8px">Unirme</button><div class="small" id="er" style="color:#ff8a7a;min-height:18px;margin-top:6px"></div>
  <button class="btn g" id="cx" style="margin-top:4px">Cancelar</button>`);
 m.querySelector('#cx').onclick=()=>m.remove();
 m.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await roomCreate(b.dataset.c);m.remove();lobby()}catch(e){m.querySelector('#er').textContent='No se pudo crear la sala. Prueba otra vez.';b.disabled=false;console.warn(e)}});
 m.querySelector('#jn').onclick=async()=>{const jb=m.querySelector('#jn');if(jb.disabled)return;jb.disabled=true;const er=m.querySelector('#er');er.textContent='Buscando sala…';try{await roomJoin(m.querySelector('#cj').value);m.remove();lobby()}catch(e){er.textContent=typeof e=='string'?e:'No se pudo conectar. Prueba otra vez.';console.warn(e)}finally{jb.disabled=false}}}

async function roomResume(){const me=NET.me;if(!me||!me.code)return;hbStart();toast('Reconectando…');
 try{if(me.role=='h'){if(!NET.peer||NET.peer.destroyed||NET.peer.id!==PFX+me.code)await hostOpen(me.code,15);else if(NET.peer.disconnected)NET.peer.reconnect()}else if(!NET.conn||!NET.conn.open){await guestConnect()}}catch(e){toast('No se pudo reconectar todavía. Prueba otra vez en unos segundos.');return}
 if(me.role=='h'&&me.opp)await Promise.race([waitOpp(()=>true),wait(30000)]);
 const o=NET.opp;if(me.lr&&o&&o.lr&&o.n===me.n&&!me.done){if(!await verifyLine(o,me.n))return annul('La convocatoria del rival no coincide con la que confirmó.');
  if(me.cr&&o.cr){if(!await verifyChange(o,me.n))return annul('El cambio revelado por el rival no coincide con el que selló.');return onlineMatch(true)}return changePhase()}
 if(me.done){toast('Ese partido ya terminó.');return roomLeave()}lobby()}

/* ---------- sala de espera / alineación ---------- */
function lobby(){$('#lobby')&&$('#lobby').remove();hbStart();const ov=document.createElement('div');ov.id='lobby';ov.className='lobby';document.body.appendChild(ov);
 if(!S.std)S.std={banner:''};
 const draw=()=>{if(!document.body.contains(ov))return;const me=NET.me,o=NET.opp&&NET.opp.code==me.code?NET.opp:null;
  const hm=o?iAmHome():me.role=='h'?(me.pref=='h'?true:me.pref=='g'?false:null):null;
  const sh=S.line.sh.map(id=>BY[id]),gk=BY[S.line.gk];const locked=!!me.lc;
  ov.innerHTML=`<div class="wrap" style="padding-top:max(14px,env(safe-area-inset-top))">
  <div class="row" style="align-items:center"><button class="btn g" id="lv" style="width:auto;padding:8px 12px">✕ Salir</button><div class="k" style="margin-left:auto">PARTIDO CONTRA UN AMIGO</div></div>
  <div class="card" style="text-align:center"><div class="k">CÓDIGO DE SALA</div><div style="font:900 38px ui-monospace,monospace;letter-spacing:8px;color:var(--gold2);margin:4px 0">${esc(me.code)}</div>
   ${o?'':`<button class="btn g" id="sh" style="width:auto;padding:8px 16px;margin:0 auto">📤 Enviar código</button><div class="small muted" style="margin-top:6px">Tu rival abre el enlace de MANITA → Jugar contra un amigo → escribe el código. Deja esta pantalla abierta.</div>`}</div>
  <div class="card"><div style="display:flex;align-items:center;gap:10px;justify-content:space-between">
   <div style="flex:1;text-align:center"><div class="k">${hm===true?'🏟 EN CASA':hm===false?'FUERA':'TÚ'}</div><b>${esc(S.club||'Tu club')}</b></div><div style="font:900 20px Georgia,serif">vs</div>
   <div style="flex:1;text-align:center"><div class="k">${o?(hm?'FUERA':'🏟 EN CASA'):'RIVAL'}</div><b>${o?esc(o.club||'Rival'):'<span class="muted">Esperando…</span>'}</b>${o?`<div class="small muted">${o.seals|0} sellos · ${oppAlive()?'🟢 conectado':'⚪ sin señal'}</div>`:''}</div></div>
   ${hm===null&&!o?'<div class="small muted" style="text-align:center;margin-top:6px">Casa y fuera se sortean al entrar el rival.</div>':''}</div>
  <div class="card"><div class="k" style="margin-bottom:6px">TU CONVOCATORIA ${locked?'· CONFIRMADA 🔒':'· toca para cambiar'}</div>
   <div class="grid" style="grid-template-columns:repeat(6,1fr);gap:5px">${sh.map((p,k)=>`<button class="pc" data-sl="${k}" ${locked?'disabled':''}>${cardImg(p)}<span class="fm">${FAM[cfg(p).fam].ic}</span></button>`).join('')}<button class="pc" data-sl="gk" ${locked?'disabled':''}>${cardImg(gk)}<span class="fm">🧤</span></button></div>
   <div class="small muted" style="margin-top:6px">El rival no verá tu convocatoria hasta que los dos confirméis. <a href="#" class="rgl" style="color:var(--gold2)">Ver reglamento</a></div></div>
  ${hm!==false?`<div class="card"><div class="k">PANCARTA DE TU AFICIÓN (si juegas en casa)</div><input id="bn" maxlength="24" value="${esc(S.std.banner||'')}" ${locked?'disabled':''} placeholder="Ej.: ¡Aquí no pasa nadie!" style="width:100%;margin-top:6px;padding:10px;border-radius:10px;border:1px solid #3a4a3e;background:#0f1a13;color:#fff;font-size:16px"><div class="small muted" style="margin-top:4px">Máx. 24 caracteres. Sin insultos ni datos personales.</div></div>`:''}
  <button class="btn big" id="ok" ${!o||locked?'disabled':''}>${locked?(o&&o.lc?'Abriendo el estadio…':'Esperando a que el rival confirme…'):o?'✅ CONFIRMAR ALINEACIÓN':'Esperando al rival…'}</button></div>`;
  ov.querySelector('#lv').onclick=()=>{const m=modal(`<h3>¿Salir de la sala?</h3><p>${me.lc?'Si sales ahora el partido no se jugará.':'Podrás crear otra cuando quieras.'}</p><button class="btn" id="y">Salir</button><button class="btn g" id="n" style="margin-top:8px">Quedarme</button>`);m.querySelector('#n').onclick=()=>m.remove();m.querySelector('#y').onclick=()=>{m.remove();roomLeave()}};
  const shb=ov.querySelector('#sh');if(shb)shb.onclick=async()=>{const t=`⚽ MANITA · Un gol, un país. ¡Te reto a una tanda de penaltis! Abre ${location.href.split('#')[0]} → «Jugar contra un amigo» → código ${me.code}`;try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);toast('Código copiado')}}catch(e){}};
  const bn=ov.querySelector('#bn');if(bn)bn.onchange=()=>{const c=cleanBanner(bn.value);if(bn.value.trim()&&!c)toast('Esa pancarta no está permitida');S.std.banner=c;bn.value=c;save()};
  ov.querySelectorAll('[data-sl]').forEach(b=>b.onclick=()=>pickSlot(b.dataset.sl,draw));
  ov.querySelectorAll('.rgl').forEach(a=>a.onclick=e=>{e.preventDefault();guide()});ov.querySelector('#ok').onclick=lockLineup};
 NET.view=draw;draw();
 if(NET.me.lc&&!NET.me.lr)waitOpp(o=>!!o.lc).then(reveal);
 if(NET.me.lr)waitOpp(o=>!!o.lr).then(startIfReady)}
function pickSlot(sl,redraw){const isG=sl=='gk';const pool=ownP().filter(p=>isG?p.pos=='POR':p.pos!='POR'&&!S.line.sh.includes(p.id));if(!pool.length){toast(isG?'No tienes más porteros':'No tienes más lanzadores');return}
 const m=modal(`<h3>${isG?'Elige portero':'¿Quién entra?'}</h3><div class="grid">${pool.map(p=>`<button class="pc" data-in="${p.id}">${cardImg(p)}${esc(p.ap)}<span class="fm">${isG?'🧤':FAM[cfg(p).fam].ic}</span></button>`).join('')}</div><button class="btn g" id="n" style="margin-top:8px">Cancelar</button>`);
 m.querySelector('#n').onclick=()=>m.remove();m.querySelectorAll('[data-in]').forEach(x=>x.onclick=()=>{const id=+x.dataset.in;if(isG)S.line.gk=id;else S.line.sh[+sl]=id;save();m.remove();redraw()})}
async function lockLineup(){const me=NET.me;if(!me||me.lc||!NET.opp||NET.locking)return;NET.locking=true;setTimeout(()=>NET.locking=false,3000);autoLine();if(!lineOk())return toast('Necesitas 5 lanzadores y un portero');
 const L={sh:S.line.sh.slice(),gk:S.line.gk,s:mkSalt()};S.sec=S.sec||{};S.sec['L'+me.code+me.n]=L;save();await cloudSave(true);
 me.banner=iAmHome()?(S.std&&S.std.banner)||'':'';me.club=S.club;me.est=(S.std&&S.std.estadio)||'';me.lc=await sha('L|'+me.code+'|'+me.n+'|'+JSON.stringify([L.sh,L.gk])+'|'+L.s);await netSave();NET.view&&NET.view();
 if(!await phaseWait(o=>!!o.lc&&o.n===me.n,180000,'Aún no ha confirmado su alineación.'))return;await reveal()}
async function reveal(){const me=NET.me;if(!me)return;if(!me.lr){const L=(S.sec||{})['L'+me.code+me.n];if(!L){toast('No encuentro tu alineación guardada');return roomLeave()}me.lr=L;await netSave()}if(!await phaseWait(o=>!!o.lr&&o.n===me.n,60000,'Está destapando su alineación.'))return;startIfReady()}
let started=false;
async function startIfReady(){if(started||$('#match')||$('#chg'))return;const o=NET.opp,me=NET.me;if(!me||!o||!o.lr||!me.lr||o.n!==me.n)return;
 if(!await verifyLine(o,me.n))return annul('La convocatoria del rival no coincide con la que confirmó.');
 started=true;$('#lobby')&&$('#lobby').remove();await changePhase();started=false}
/* ---------- ventana de cambios: 1 cambio cada uno, a la vez y en secreto ---------- */
function finalLine(d){const L={sh:d.lr.sh.slice(),gk:d.lr.gk};const ch=d.cr&&d.cr.ch;if(ch){if(ch.o==L.gk)L.gk=ch.i;else L.sh=L.sh.map(x=>x==ch.o?ch.i:x)}return L}
function validChange(L,ch){if(ch==null)return true;if(!ch||!Number.isInteger(ch.o)||!Number.isInteger(ch.i)||!BY[ch.o]||!BY[ch.i])return false;const inL=[...L.sh,L.gk];if(!inL.includes(ch.o)||inL.includes(ch.i))return false;return ch.o==L.gk?BY[ch.i].pos=='POR':BY[ch.i].pos!='POR'}
async function changePhase(){const me=NET.me,n=me.n,K='C'+me.code+n;$('#chg')&&$('#chg').remove();
 const ov=document.createElement('div');ov.id='chg';ov.className='lobby';document.body.appendChild(ov);
 const myL={sh:me.lr.sh.slice(),gk:me.lr.gk},o=NET.opp,opL={sh:o.lr.sh.slice(),gk:o.lr.gk};let ch=null,sent=!!me.cc;
 const fin=async()=>{if(sent)return;sent=true;clearInterval(tm);const sec={ch,s:mkSalt()};S.sec=S.sec||{};S.sec[K]=sec;save();await cloudSave(true);me.cc=await sha('C|'+me.code+'|'+n+'|'+JSON.stringify(sec.ch)+'|'+sec.s);await netSave();draw()};
 const draw=()=>{if(!document.body.contains(ov))return;const L=ch?(ch.o==myL.gk?{sh:myL.sh,gk:ch.i}:{sh:myL.sh.map(x=>x==ch.o?ch.i:x),gk:myL.gk}):myL;const oG=BY[opL.gk],mG=BY[L.gk];
  ov.innerHTML=`<div class="wrap" style="padding-top:max(14px,env(safe-area-inset-top))"><div class="k">VENTANA DE CAMBIOS</div><h3 style="margin:4px 0">Ya veis las dos alineaciones</h3>
  <div class="small" style="background:#1b2a20;border-radius:10px;padding:8px 10px">📋 Cada uno puede hacer <b>1 cambio</b> (un lanzador o el portero) a la vez y en secreto. El rival no verá el tuyo hasta que los dos confirméis. <a href="#" class="rgl" style="color:var(--gold2)">Reglamento</a></div>
  <div class="card"><div class="k">SU PORTERO</div><div class="who"><img src="${oG.face||oG.card}" alt=""><div><b>${esc(oG.ap)}</b><div class="muted small">${gkLine(oG)}</div></div></div>
   <div class="k" style="margin-top:8px">SUS LANZADORES CONTRA TU PORTERO</div><div class="grid" style="grid-template-columns:repeat(5,1fr);gap:5px">${opL.sh.map(id=>`<div class="pc">${cardImg(BY[id])}<span class="fm">${FAM[cont(BY[id])].ic}</span><span style="font-size:10px">${ARW(vsGK(cont(mG),cont(BY[id])))}</span></div>`).join('')}</div></div>
  <div class="card"><div class="k">TUS LANZADORES CONTRA SU PORTERO ${sent?'· 🔒':ch?'· cambio elegido ✓':'· toca uno para cambiarlo'}</div><div class="grid" style="grid-template-columns:repeat(5,1fr);gap:5px">${L.sh.map(id=>`<button class="pc" data-s="${id}" ${sent||ch?'disabled':''}>${cardImg(BY[id])}<span class="fm">${FAM[cont(BY[id])].ic}</span><span style="font-size:10px">${ARW(vsGK(cont(oG),cont(BY[id])))}</span></button>`).join('')}</div>
   <div class="who" style="margin-top:8px"><img src="${mG.face||mG.card}" alt=""><div><b>Tu portero: ${esc(mG.ap)}</b><div class="muted small">${gkLine(mG)}</div></div></div>
   ${sent||ch?'':'<button class="btn g" id="cg" style="margin-top:8px">🧤 Cambiar el portero</button>'}</div>
  ${sent?`<button class="btn big" disabled><span class="spin"></span> ${NET.opp&&NET.opp.cc?'Destapando cambios…':'Esperando el cambio del rival…'}</button>`:`<button class="btn big" id="ok">${ch?'✅ CONFIRMAR CAMBIO':'✅ SIN CAMBIOS, A JUGAR'}</button>${ch?'<button class="btn g" id="un" style="margin-top:8px">Deshacer cambio</button>':''}`}
  <div class="timer" id="tmr"><i></i><span></span></div></div>`;
  ov.querySelectorAll('.rgl').forEach(a=>a.onclick=e=>{e.preventDefault();guide()});const ok=ov.querySelector('#ok');if(ok)ok.onclick=fin;const un=ov.querySelector('#un');if(un)un.onclick=()=>{ch=null;draw()};
  const cg=ov.querySelector('#cg');if(cg)cg.onclick=()=>{const pool=ownP().filter(p=>p.pos=='POR'&&p.id!=myL.gk);if(!pool.length)return toast('No tienes más porteros');pickFrom(pool,true,id=>{ch={o:myL.gk,i:id};draw()})};
  ov.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const out=+b.dataset.s;const pool=ownP().filter(p=>p.pos!='POR'&&!myL.sh.includes(p.id));if(!pool.length)return toast('No tienes más lanzadores');pickFrom(pool,false,id=>{ch={o:out,i:id};draw()},oG)});
  tk()};
 const end=performance.now()+25000;const tk=()=>{const t=ov.querySelector('#tmr');if(!t)return;const left=Math.max(0,Math.ceil((end-performance.now())/1000));t.style.display=sent?'none':'';t.querySelector('i').style.width=Math.max(0,(end-performance.now())/250)+'%';t.querySelector('span').textContent=`${left} s · si no confirmas, se juega con lo elegido`;if(left<=0&&!sent)fin()};
 const tm=setInterval(tk,250);NET.view=draw;draw();
 NET.tm=tm;
 if(!me.cc)await new Promise(r=>{const w=setInterval(()=>{if(me.cc||NET.me!==me){clearInterval(w);r()}},200)});if(NET.me!==me)return;
 if(!await phaseWait(x=>x.n===n&&!!x.cc,90000,'Aún no ha confirmado su cambio.'))return;
 if(!me.cr){const sec=(S.sec||{})[K];if(!sec){ov.remove();modal(`<h3>No se puede continuar</h3><p>Este móvil no tiene guardado tu cambio secreto. Partido anulado.</p><button class="btn" onclick="this.closest('.modal').remove()">Vale</button>`);return roomLeave()}me.cr=sec;await netSave()}
 if(!await phaseWait(x=>x.n===n&&!!x.cr,60000,'Está destapando su cambio.'))return;const R=NET.opp.cr;
 const okH=await verifyChange(NET.opp,n);
 clearInterval(tm);ov.remove();
 if(!okH)return annul('El cambio revelado por el rival no coincide con el que selló.');
 if(R.ch){const m=modal(`<div class="k">EL RIVAL HA HECHO UN CAMBIO</div><h3>Sale ${esc(BY[R.ch.o].ap)} · entra ${esc(BY[R.ch.i].ap)}</h3><p class="small">${BY[R.ch.i].pos=='POR'?gkLine(BY[R.ch.i]):FAM[cont(BY[R.ch.i])].ic+' '+FAM[cont(BY[R.ch.i])].n+' de '+CN[cont(BY[R.ch.i])]}</p><button class="btn" id="go">A jugar</button>`);await new Promise(r=>m.querySelector('#go').onclick=()=>{m.remove();r()})}
 else toast('El rival no ha hecho cambios');
 await onlineMatch(false)}
function pickFrom(pool,isG,cb,oG){const m=modal(`<h3>${isG?'¿Qué portero entra?':'¿Quién entra?'}</h3><div class="grid">${pool.map(p=>`<button class="pc" data-in="${p.id}">${cardImg(p)}${esc(p.ap)}<span class="fm">${isG?'🧤':FAM[cont(p)].ic}</span>${!isG&&oG?`<span style="font-size:10px">${ARW(vsGK(cont(oG),cont(p)))}</span>`:''}</button>`).join('')}</div><button class="btn g" id="n" style="margin-top:8px">Cancelar</button>`);
 m.querySelector('#n').onclick=()=>m.remove();m.querySelectorAll('[data-in]').forEach(x=>x.onclick=()=>{m.remove();cb(+x.dataset.in)})}
function validLine(L){return L&&Array.isArray(L.sh)&&L.sh.length==5&&new Set(L.sh).size==5&&L.sh.every(id=>Number.isInteger(id)&&BY[id]&&BY[id].pos!='POR')&&Number.isInteger(L.gk)&&BY[L.gk]&&BY[L.gk].pos=='POR'}

/* ---------- burbuja de mensajes del rival ---------- */
function bubble(t){const b=document.createElement('div');b.className='bubble';b.textContent='Rival: «'+t+'»';document.body.appendChild(b);setTimeout(()=>b.remove(),3200)}

/* ---------- ambiente sonoro (sintetizado; pendiente de muestras con licencia) ---------- */
let CRW=null;
function crowd(on,level=.035){const c=ac();if(!c)return;if(!on){if(CRW){CRW.g.gain.setTargetAtTime(0,c.currentTime,.3);const x=CRW;setTimeout(()=>{try{x.s.stop()}catch(e){}},1500);CRW=null}return}
 if(S.mute)return;if(CRW){CRW.g.gain.setTargetAtTime(level,c.currentTime,.4);return}
 const len=c.sampleRate*3,b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);let last=0;for(let i=0;i<len;i++){last=(last+.02*(Math.random()*2-1))/1.02;d[i]=last*3.5}
 const s=c.createBufferSource();s.buffer=b;s.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=520;f.Q.value=.6;const g=c.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(c.destination);s.start();g.gain.setTargetAtTime(level,c.currentTime,.6);CRW={s,g}}
function crowdLevel(v,ms){const c=ac();if(!c||!CRW||S.mute)return;CRW.g.gain.setTargetAtTime(v,c.currentTime,.08);if(ms)setTimeout(()=>CRW&&CRW.g.gain.setTargetAtTime(.035,c.currentTime+ms/1000,.6),ms)}
function boo(){const c=ac();if(!c||S.mute)return;const t=c.currentTime;for(let k=0;k<6;k++){const o=c.createOscillator(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();const st=t+k*.12+Math.random()*.2;o.frequency.value=2300+Math.random()*900;l.frequency.value=6+Math.random()*4;lg.gain.value=60;l.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.018,st+.08);g.gain.linearRampToValueAtTime(0,st+.9);o.connect(g);g.connect(c.destination);o.start(st);l.start(st);o.stop(st+1);l.stop(st+1)}}

/* ---------- partido online ---------- */
async function onlineMatch(resume){const me=NET.me,o0=NET.opp,n=me.n;hbStart();
 const FO=finalLine(o0),FM=finalLine(me);const oppSh=FO.sh.map(id=>BY[id]),oppGK=BY[FO.gk],mySh=FM.sh.map(id=>BY[id]),myGK=BY[FM.gk];
 const isHome=iAmHome(),hostBanner=cleanBanner((isHome?me:o0).banner);
 const ov=document.createElement('div');ov.id='match';document.body.appendChild(ov);
 const A={res:[]},B={res:[]};const tally=a=>a.filter(x=>x=='gol').length;const st={gold:0,saves:0,goals:0,shots:0,newSeals:[],pend:{},run:0,best:0,t0:Date.now()};
 ov.innerHTML=`<div class="sb"><button class="quit" id="quit" aria-label="Salir del partido">✕</button><div class="tm">${esc(S.club)}${isHome?' 🏟':''}</div><div style="text-align:center"><div class="sc" id="sc">0 – 0</div><div class="dots" id="d1"></div><div class="dots" id="d2"></div></div><div class="tm" style="text-align:right">${esc(o0.club||'Rival')}${isHome?'':' 🏟'}</div></div>
 ${arenaHTML().slice(0,-6)}
  <button class="msgb" id="mb" aria-label="Mensajes">💬</button><div class="msgs" id="ms" hidden>${MSGS.map((t,k)=>`<button data-m="${k}">${t}</button>`).join('')}<button data-m="x">${S.hideMsg?'Mostrar los del rival':'Ocultar los del rival'}</button></div></div>
 <div class="panel" id="pn"></div>`;
 const AR=mkArena(ov),scene=AR.scene;const fit=()=>{};const okK=window.kitOf&&true,KMY=okK?kitOf(S.std,!isHome,isHome?null:o0.kit):null,KOP=okK?kitOf(o0.kit,isHome,isHome?S.std:null):null;AR.stadium(isHome?(S.std||{}).goal:(o0.kit||{}).goal);AR.banner(hostBanner&&!(S.hideBan&&!isHome)?hostBanner:('¡Vamos '+((isHome?S.club:o0.club)||'equipo')+'!'));
 const pn=ov.querySelector('#pn');ov.querySelector('#quit').onclick=()=>{const m=modal(`<h3>¿Abandonar el partido?</h3><p class="small">Tu rival verá que te has ido. No cobras fichas de tanda.</p><button class="btn" id="y">Abandonar</button><button class="btn g" id="n" style="margin-top:8px">Seguir jugando</button>`);m.querySelector('#n').onclick=()=>m.remove();m.querySelector('#y').onclick=()=>{m.remove();roomLeave()}};
 const ms=ov.querySelector('#ms');ov.querySelector('#mb').onclick=()=>{ms.hidden=!ms.hidden};
 ms.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{ms.hidden=true;if(b.dataset.m=='x'){S.hideMsg=!S.hideMsg;save();b.textContent=S.hideMsg?'Mostrar los del rival':'Ocultar los del rival';return}if(Date.now()-NET.lastMsg<3000)return toast('Espera un momento');NET.lastMsg=Date.now();NET.me.msg={t:Date.now(),k:+b.dataset.m};netSave();toast('Enviado: «'+MSGS[+b.dataset.m]+'»')});
 const dots=()=>{const row=(a,el)=>{const arr=a.length<=5?a:a.slice(-5);ov.querySelector(el).innerHTML=Array.from({length:5},(_,i)=>`<i class="${arr[i]=='gol'?'g':arr[i]?'f':''}"></i>`).join('')};row(A.res,'#d1');row(B.res,'#d2');ov.querySelector('#sc').textContent=`${tally(A.res)} – ${tally(B.res)}`};dots();
 const over=()=>{const a=A.res,b=B.res,x=tally(a),y=tally(b);if(a.length<5||b.length<5)return false;return a.length==b.length&&x!=y};
 async function anim(sd,sq,kd,out,mineShot){whistle();await wait(450);kick();await AR.play(sd,sq,kd,out);const homeScored=out=='gol'&&(mineShot==isHome);
  if(out=='parada'){SND.hit&&SND.hit();if(mineShot!=isHome)crowdLevel(.12,1500)}else if(out=='fuera'){post();if(mineShot!=isHome)crowdLevel(.1,1200)}else{if(homeScored){crowdLevel(.2,2200);SND.applause&&SND.applause(1.6,sq=='gold'?1.2:.8)}else crowdLevel(.01,1800)}
  await wait(1300);AR.reset()}
 const colorTxt=q=>q=='gold'?'<span class="dG">DORADO</span>':q=='green'?'<span class="dV">VERDE</span>':'<span class="dR">ROJO</span>';
 const dirPick=(limit,what)=>new Promise(res=>{let done=false,tmo=null;const go=d=>{if(done)return;done=true;clearTimeout(tmo);ov.querySelectorAll('.atg').forEach(t=>{t.classList.remove('on');t.onclick=null});scene.onpointerdown=scene.onpointerup=null;AR.mark(d);res(d)};
  pn.insertAdjacentHTML('beforeend',`<div class="dirs">${['⬅ Izquierda','⬆ Centro','Derecha ➡'].map((t,k)=>`<button data-d="${k}">${t}</button>`).join('')}</div>`);
  ov.querySelectorAll('.atg').forEach(t=>{t.classList.add('on');t.onclick=()=>go(+t.dataset.t)});pn.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>go(+b.dataset.d));
  let sx=0,sy=0;scene.onpointerdown=e=>{sx=e.clientX;sy=e.clientY};scene.onpointerup=e=>{if(sy-e.clientY<30)return;go(AR.pickX(e.clientX))};
  const cd=document.createElement('div');cd.className='timer';pn.appendChild(cd);const end=performance.now()+limit;const tk=()=>{if(done)return;const left=Math.max(0,Math.ceil((end-performance.now())/1000));cd.innerHTML=`<i style="width:${Math.max(0,(end-performance.now())/limit*100)}%"></i><span>${left} s · si no eliges, ${what} al centro</span>`;if(left<=0){toast('Sin elegir: centro');go(1)}else tmo=setTimeout(tk,250)};tk()});
 const waitBox=t=>{pn.innerHTML=`<div class="res" style="font-size:16px"><span class="spin"></span> ${t}</div><div class="small muted" id="cn" style="text-align:center"></div>`;const up=()=>{const c=pn.querySelector('#cn');if(c)c.textContent=oppAlive()?'Rival conectado':'El rival no responde… esperando a que vuelva (puede reconectarse).'};up();return setInterval(up,3000)};
 // Los sellos quedan PENDIENTES hasta que el partido termina de forma válida (un partido anulado no sella nada).
 const seal=p=>{(p.pos=='POR'?(st.sv=st.sv||[]):(st.sc=st.sc||[])).push(p.id);p.nacs.forEach(c=>{if(!S.sellos[c]&&!st.pend[c]){st.pend[c]=p.id;st.newSeals.push(c);if(!replay&&window.stampFx)stampFx(c)}})};
 const applySeals=()=>{Object.entries(st.pend).forEach(([c,id])=>{if(!S.sellos[c])S.sellos[c]={p:id,d:today()}})};
 const live=()=>document.body.contains(ov)&&NET.me===me;
 let replay=!!resume,aborted=false;
 // Si el rival abandona mientras eliges o chutas, se cierra en el acto (sin esperar a tu cuenta atrás). Los países ya sellados con tiros válidos se quedan.
 let finished=false;NET.view=()=>{if(finished||!live()||!NET.opp||!NET.opp.left||NET.opp.n!==n)return;finished=true;const key=me.code+':'+n;S.done=S.done||{};if(!S.done[key]){applySeals();S.done[key]=Date.now();save()}crowd(false);if(window.drums)drums(false);ov.remove();toast('El rival salió antes de terminar. Sin premio de tanda; los países que sellaste se quedan.');roomLeave()};if(!resume)await exteriorIntro((isHome?S.club:o0.club)||'Local',(isHome?o0.club:S.club)||'Visitante',isHome?(S.std||{}).estadio:o0.est);crowd(true);if(isHome&&window.drums)drums((S.std||{}).amb=='tambores');
 for(let i=0;live()&&!over()&&!aborted;i++){
  const iShoot=(i%2==0)==isHome,t=Math.floor(i/2),shP=iShoot?mySh[t%5]:oppSh[t%5],K='s'+me.code+n+'_'+i;
  if(replay&&!(NET.me.r[i]&&NET.opp.r&&NET.opp.r[i]))replay=false;
  AR.pair(shP,iShoot?oppGK:myGK,iShoot?KMY:KOP);
  let mine=NET.me.c[i]?(S.sec||{})[K]:null;
  if(NET.me.c[i]&&!mine){modal(`<h3>No se puede continuar</h3><p>Este móvil no tiene guardada tu jugada secreta de este penalti. Partido anulado sin resultado.</p><button class="btn" onclick="this.closest('.modal').remove()">Vale</button>`);aborted=true;break}
  if(!NET.me.c[i]){
   if(iShoot){if(!isHome)boo();
    pn.innerHTML=`<div class="who"><img src="${shP.face||shP.card}" alt=""><div><b>Tira ${esc(shP.ap)}</b><div class="muted">${FAM[cfg(shP).fam].ic} ${FAM[cfg(shP).fam].n} · contra ${esc(oppGK.ap)} (${{fuerte:'▼ te complica',debil:'▲ te favorece',neutro:'= neutro'}[vsGK(cont(oppGK),cont(shP))]})</div></div></div><div class="k" style="text-align:center">1 · ¿DÓNDE TIRAS? (en secreto)</div>`;
    const sd=await dirPick(20000,'tiras');if(!live())return;pn.innerHTML=`<div class="who"><img src="${shP.face||shP.card}" alt=""><div><b>${esc(shP.ap)}</b><div class="muted">Tiras ${['a la izquierda','al centro','a la derecha'][sd]} · dirección bloqueada 🔒</div></div></div><div id="mg"></div>`;
    ov.classList.add('mgon');setTimeout(fit,260);const sq=await runMechanic(pn.querySelector('#mg'),shP,sd,oppGK);if(!live())return;ov.classList.remove('mgon');setTimeout(fit,260);mine={d:sd,q:sq,s:mkSalt()};
   }else{if(isHome)boo();
    pn.innerHTML=`<div class="who"><img src="${shP.face||shP.card}" alt=""><div><b>Tira ${esc(shP.ap)}</b><div class="muted">Paras con ${esc(myGK.ap)} · ${{fuerte:'▼ le complicas la técnica',debil:'▲ le favoreces',neutro:'= neutro'}[vsGK(cont(myGK),cont(shP))]}</div></div></div><div class="k" style="text-align:center">¿A QUÉ LADO TE TIRAS? (en secreto)</div>`;
    const kd=await dirPick(15000,'te quedas');if(!live())return;mine={d:kd,s:mkSalt()}}
   S.sec=S.sec||{};S.sec[K]=mine;save();await cloudSave(true);NET.me.c[i]=await sha(i+'|'+mine.d+'|'+(mine.q||'')+'|'+mine.s);await netSave()}
  let iv=null;if(!(NET.opp.c&&NET.opp.c[i]))iv=waitBox(iShoot?'Tu tiro está sellado. El portero rival está decidiendo…':'Tu lado está sellado. El rival está lanzando…');
  let status=await waitShot(o=>o.c&&!!o.c[i]);
  if(status==='ok'){if(!NET.me.r[i]){NET.me.r[i]=mine;await netSave()}
    status=await waitShot(o=>o.r&&!!o.r[i])}
  clearInterval(iv);
  if(!live())return;if(status!=='ok'){aborted=status;break}
  const R=NET.opp.r[i];const okH=await sha(i+'|'+R.d+'|'+(R.q||'')+'|'+R.s)===NET.opp.c[i];const okV=[0,1,2].includes(R.d)&&(iShoot||['gold','green','red'].includes(R.q));
  if(!okH||!okV){modal(`<h3>Jugada no válida</h3><p>La decisión revelada por el rival no coincide con la que selló. Partido anulado.</p><button class="btn" onclick="this.closest('.modal').remove()">Vale</button>`);aborted=true;break}
  const sd=iShoot?mine.d:R.d,sq=iShoot?mine.q:R.q,kd=iShoot?R.d:mine.d,out=resolve(sd,sq,kd,iShoot?oppGK:myGK,hroll(i+'|'+[mine.s,R.s].sort().join('|')));if(out=='parada'&&sq=='gold'&&!replay)toast('🧤 ¡PARADÓN de '+(iShoot?oppGK:myGK).ap+'!');
  if(!replay){pn.innerHTML=iShoot?`<div class="res">Tu tiro: ${colorTxt(sq)}</div><div class="small muted" style="text-align:center">${esc(oppGK.ap)} se tira ${['a la izquierda','al centro','a la derecha'][kd]}</div>`:`<div class="res">${kd===sd?'¡Acertaste el lado!':'Te tiraste '+['a la izquierda','al centro','a la derecha'][kd]}</div><div class="small muted" style="text-align:center">${esc(shP.ap)} tira ${['a la izquierda','al centro','a la derecha'][sd]}: ${colorTxt(sq)}</div>`;await anim(sd,sq,kd,out,iShoot)}
  if(iShoot){A.res.push(out);st.shots++;recordTechnique(st,shP,sq,oppGK);if(sq=='gold')st.gold++;if(out=='gol'){st.goals++;seal(shP);st.run++;st.best=Math.max(st.best,st.run)}else st.run=0}
  else{B.res.push(out);if(out=='parada'){st.saves++;seal(myGK)}}
  dots();
  if(!live())return;if(!replay&&NET.opp&&NET.opp.left&&!over()){aborted='left';break}}
 crowd(false);if(window.drums)drums(false);
 if(!live())return;
 if(aborted===true||aborted==='cancel'||aborted==='left'||aborted==='timeout'){
  ov.remove();NET.view=null;save();
  if(aborted==='timeout'){toast('Conexión interrumpida. Puedes volver al partido desde Inicio.');home();return}
  if(aborted==='left'){const key=me.code+':'+n;S.done=S.done||{};if(!S.done[key]){applySeals();S.done[key]=Date.now();save()}toast('El rival salió antes de terminar. Sin premio de tanda; los países que sellaste se quedan.')}
  return roomLeave()
 }
 finished=true;
 // ---- final (recompensa una sola vez por partido)
 const key=me.code+':'+n,win=aborted=='left'?true:tally(A.res)>tally(B.res);S.done=S.done||{};let pay=0;
 if(!S.done[key]){S.done[key]=Date.now();S.tandas++;if(win)S.wins++;S.stats.gold+=st.gold;S.stats.saves+=st.saves;S.stats.goals+=st.goals;saveTechniques(st);
  const TP=tandaPay(win,st,'amigo');pay=TP.pay;S.lastTP=TP;
  S.hist=S.hist||[];S.hist.unshift({t:Date.now(),m:'amigo',r:NET.opp.club||'Rival',a:tally(A.res),b:tally(B.res),s:st.newSeals,w:win});S.hist=S.hist.slice(0,30);
  const ks=Object.keys(S.done);if(ks.length>60)ks.sort((a,b)=>S.done[a]-S.done[b]).slice(0,ks.length-60).forEach(k=>delete S.done[k]);
  applySeals();if(window.logMatch)logMatch(st,'amigo',win);save();retoAdd('tandas');if(win)retoAdd('wins');if(st.gold)retoAdd('gold',st.gold);if(st.saves)retoAdd('saves',st.saves);if(st.best)retoAdd('racha',st.best,true);if(st.newSeals.length)retoAdd('sellos',st.newSeals.length);if(window.misMatch)misMatch(st,win,'amigo');cloudSave(true)}
 NET.me.done=1;await netSave();try{win?(SND.motif&&SND.motif()):0}catch(e){}
 const endView=()=>{const o=NET.opp||{};const wantRv=NET.me.rv===n+1,oppRv=o.rv===n+1||o.n===n+1;
  ov.innerHTML=`<div class="panel" style="justify-content:center;text-align:center;padding-top:max(24px,env(safe-area-inset-top))"><img src="assets/tito/${win?'victoria':'derrota'}.webp" alt="Tito Pizarra" style="width:100%;max-height:28svh;object-fit:cover;object-position:50% 20%;border-radius:16px">
  <div style="font:900 32px Georgia,serif;color:${win?'var(--gold2)':'#e7d3c0'}">${aborted=='left'?'EL RIVAL ABANDONÓ':win?'¡VICTORIA!':'DERROTA'}</div><div style="font:700 22px Georgia,serif">${esc(S.club)} ${tally(A.res)} – ${tally(B.res)} ${esc(o.club||'Rival')}</div>
  <div class="card" style="margin-top:8px;text-align:left;font-size:14px"><div style="display:flex;justify-content:space-between"><span>Goles / tiros</span><b>${st.goals} / ${st.shots}</b></div><div style="display:flex;justify-content:space-between"><span>Dorados</span><b>${st.gold}</b></div><div style="display:flex;justify-content:space-between"><span>Paradas</span><b>${st.saves}</b></div><div style="display:flex;justify-content:space-between;border-top:1px solid #2a3a2e;margin-top:6px;padding-top:6px"><span>Fichas</span><b>${pay?'+'+pay:'ya cobradas'}</b></div>${pay?`<div class="small muted">Contra un amigo: +30 %${S.lastTP&&S.lastTP.first?` · 🎁 primera tanda del día +${S.lastTP.first}`:''}</div>`:''}</div>
  ${st.newSeals.length?`<div class="k" style="margin-top:8px">NUEVOS SELLOS</div><div>${st.newSeals.map(c=>`<span class="stamp"><b>${(CO[c]||{}).f||''}</b>${esc((CO[c]||{}).n||c)}</span>`).join('')}</div><div class="small" style="margin-top:4px;color:#e2c48a">📖 ${st.newSeals.length==1?'Historia desbloqueada':st.newSeals.length+' historias desbloqueadas'} (llegan muy pronto)</div>`:''}
  ${aborted=='left'||o.left?'<div class="small muted" style="margin:8px 0">El rival ha salido de la sala.</div>':`<button class="btn big" id="rv" ${wantRv?'disabled':''}>${wantRv?(oppRv?'Preparando revancha…':'Esperando a que el rival acepte…'):oppRv?'🔁 ¡El rival quiere revancha! Aceptar':'🔁 REVANCHA'}</button>`}
  <button class="btn g" id="out">Salir al inicio</button></div>`;
  const rv=ov.querySelector('#rv');if(rv)rv.onclick=async()=>{if(rv.disabled)return;rv.disabled=true;NET.me.rv=n+1;await netSave();endView();tryRematch()};ov.querySelector('#out').onclick=()=>{ov.remove();roomLeave()}};
 const tryRematch=async()=>{const o=NET.opp;if(!o||NET.me.rv!==n+1||!(o.rv===n+1||o.n===n+1))return;NET.view=null;
  const keep={code:me.code,role:me.role,opp:me.opp,pref:me.pref,uid:NET.uid};NET.me=Object.assign(fresh(keep.code,keep.role),keep,{n:n+1});await netSave();ov.remove();lobby()};
 NET.view=()=>{if(document.body.contains(ov)&&NET.me.n===n){endView();tryRematch()}};endView()}

netInit();
