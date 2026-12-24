/* ============================================================
   MANITA · Voz y reacciones en el modo amigo (prueba)
   - Voz: cada uno decide si activa su micrófono. La voz va directa de móvil a móvil (WebRTC, la misma conexión del partido).
   - Si tu amigo activa la voz, le oyes; puedes silenciarle con 🔈.
   - Reacciones rápidas: emojis grandes que le aparecen a tu amigo.
   Solo para partidos con amigos (por código). Nunca en el Cromoduelo con desconocidos.
   ============================================================ */
(function(){
const V={mic:null,out:null,inc:[],spk:true,peer:null,target:null,shown:false};
const RX=['😱','🔥','🤣','👏','😤','🙈'];
const $=s=>document.querySelector(s);
function live(){return typeof NET!=='undefined'&&NET.me&&!NET.me.left&&NET.conn&&NET.conn.open}
function remoteId(){const c=NET.conn;return c?(typeof c.peer==='string'?c.peer:c.remote):null}
function audioEl(stream){const a=document.createElement('audio');a.autoplay=true;a.setAttribute('playsinline','');a.srcObject=stream;a.muted=!V.spk;a.className='vozaud';document.body.appendChild(a);const p=a.play();if(p&&p.catch)p.catch(()=>{});return a}
function attach(peer){if(!peer||peer.__voz||typeof peer.on!=='function')return;peer.__voz=1;
 peer.on('call',call=>{try{call.answer()}catch(e){return}   // contestamos sin enviar nada: tu micro solo va si tú lo activas
  call.on('stream',st=>{const a=audioEl(st);V.inc.push({call,a});dock();toast('🔊 Tu amigo ha activado la voz. Toca 🎙️ si quieres hablar tú.')});
  call.on('close',()=>{V.inc=V.inc.filter(x=>{if(x.call===call){x.a.remove();return false}return true});dock()})})}
async function micOn(){if(!live())return toast('La voz funciona cuando tu amigo está conectado a la sala.');
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return toast('Este navegador no permite usar el micrófono.');
 try{V.mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})}
 catch(e){V.mic=null;return toast('Sin permiso de micrófono. Puedes darlo en los ajustes del navegador.')}
 callOut();dock();toast('🎙️ Voz activada: tu amigo te oye.')}
function callOut(){if(!V.mic||!live()||typeof NET.peer.call!=='function')return;const id=remoteId();if(!id)return;
 try{V.out&&V.out.close()}catch(e){}V.target=id;try{V.out=NET.peer.call(id,V.mic)}catch(e){V.out=null}}
function micOff(){try{V.out&&V.out.close()}catch(e){}V.out=null;if(V.mic){V.mic.getTracks().forEach(t=>t.stop());V.mic=null}dock()}
function stopAll(){micOff();V.inc.forEach(x=>{try{x.call.close()}catch(e){}x.a.remove()});V.inc=[];document.querySelectorAll('.vozaud').forEach(a=>a.remove())}
function react(e){if(!RX.includes(e))return;const d=document.createElement('div');d.className='vozrx';d.innerHTML=`<span>${e}</span><small>tu amigo</small>`;document.body.appendChild(d);setTimeout(()=>d.remove(),1700);try{navigator.vibrate&&navigator.vibrate(30)}catch(x){}}
function sendRx(e){if(!live())return;try{NET.conn.send({t:'rx',e})}catch(x){}const d=document.createElement('div');d.className='vozrx me';d.innerHTML=`<span>${e}</span><small>enviado</small>`;document.body.appendChild(d);setTimeout(()=>d.remove(),900)}
function dock(){let el=$('#vozdock');const show=live();
 if(!show){if(el)el.remove();V.shown=false;return}
 if(!el){el=document.createElement('div');el.id='vozdock';document.body.appendChild(el);if(!V.hint){V.hint=1;setTimeout(()=>toast('🎙️ Toca el micrófono para hablar con tu amigo durante la tanda. 😄 para reaccionar.'),600)}}
 const heard=V.inc.length>0;
 el.innerHTML=`<button class="vz ${V.mic?'on':''}" id="vzmic" aria-label="Micrófono" title="${V.mic?'Voz activada: toca para apagar':'Activar voz'}">${V.mic?'🎙️':'🎙️'}<i>${V.mic?'Voz ON':'Voz'}</i></button>
  ${heard?`<button class="vz ${V.spk?'on':''}" id="vzspk" aria-label="Altavoz">${V.spk?'🔊':'🔈'}<i>${V.spk?'Le oyes':'Silenciado'}</i></button>`:''}
  <button class="vz" id="vzrx" aria-label="Reacciones">😄<i>Reaccionar</i></button>
  <div class="vzpop" id="vzpop" hidden>${RX.map(e=>`<button data-rx="${e}">${e}</button>`).join('')}</div>`;
 el.querySelector('#vzmic').onclick=()=>{V.mic?micOff():micOn()};
 const sp=el.querySelector('#vzspk');if(sp)sp.onclick=()=>{V.spk=!V.spk;V.inc.forEach(x=>{x.a.muted=!V.spk;if(V.spk){const p=x.a.play();p&&p.catch&&p.catch(()=>{})}});dock()};
 el.querySelector('#vzrx').onclick=()=>{const p=el.querySelector('#vzpop');p.hidden=!p.hidden};
 el.querySelectorAll('[data-rx]').forEach(b=>b.onclick=()=>{sendRx(b.dataset.rx);el.querySelector('#vzpop').hidden=true});
 V.shown=true}
// iOS: el audio entrante solo suena tras un toque del usuario
document.addEventListener('touchend',()=>V.inc.forEach(x=>{if(x.a.paused){const p=x.a.play();p&&p.catch&&p.catch(()=>{})}}),{passive:true});
setInterval(()=>{if(typeof NET==='undefined')return;if(NET.peer)attach(NET.peer);
 if(!NET.me||NET.me.left){if(V.mic||V.inc.length)stopAll()}
 else if(V.mic&&live()&&remoteId()!==V.target)callOut();   // reconexión: volvemos a llamar
 const want=!!live();if(want!==V.shown||($('#vozdock')==null&&want))dock()},1000);
window.VOZ={react,stopAll};
const st=document.createElement('style');st.textContent=`#vozdock{position:fixed;right:6px;top:46%;z-index:10050;display:flex;flex-direction:column;gap:7px;align-items:flex-end}
#vozdock .vz{width:44px;height:44px;display:flex;align-items:center;justify-content:center;border:1px solid rgba(201,162,74,.6);background:rgba(20,10,8,.85);color:#f3e6c8;border-radius:50%;padding:0;font:700 20px system-ui;backdrop-filter:blur(4px);box-shadow:0 4px 12px rgba(0,0,0,.45)}
#vozdock .vz i{display:none}#vozdock .vz.on{background:#2f8f58;border-color:#8fe0ae}#vozdock .vz.on i{color:#fff}
#vozdock .vzpop{position:absolute;right:52px;top:0;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:rgba(20,10,8,.92);border:1px solid rgba(201,162,74,.55);border-radius:14px;padding:6px}
#vozdock .vzpop[hidden]{display:none}#vozdock .vzpop button{font-size:26px;background:none;border:0;padding:4px}
.vozrx{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:10060;display:flex;flex-direction:column;align-items:center;pointer-events:none;animation:vozrx 1.7s ease-out forwards}
.vozrx span{font-size:84px;filter:drop-shadow(0 6px 14px rgba(0,0,0,.6))}.vozrx small{font:800 12px system-ui;color:#ffe3a1;letter-spacing:.1em;text-transform:uppercase}
.vozrx.me{top:auto;bottom:22%;animation-duration:.9s}.vozrx.me span{font-size:44px}
@keyframes vozrx{0%{opacity:0;transform:translateX(-50%) scale(.3)}15%{opacity:1;transform:translateX(-50%) scale(1.15)}30%{transform:translateX(-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translateX(-50%) translateY(-30px)}}`;
document.head.appendChild(st);
})();
