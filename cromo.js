/* ============================================================
   CROMODUELO · el modo principal de MANITA
   1. Abres una OFERTA: pones en la mesa un cromo (repetido o de un país ya sellado). La oferta dura 48 h.
   2. La app busca a alguien con la oferta contraria: a él le falta tu cromo y a ti el suyo. Te avisa.
   3. Jugáis una tanda con vuestros 5 lanzadores. Los cromos en la mesa NO tiran.
   4. El ganador se queda el cromo del otro. El sello del país nunca se pierde.
   Esta versión no tiene servidor: los rivales y el emparejamiento son SIMULADOS y no se mueve ningún cromo.
   ============================================================ */
(function(){
const CD={max:3,novato:15,dif:6,maxOpen:3,inviteS:60,reconS:60,demoMatch:[15,45],hour:[21*60+30,23*60]};   // demoMatch: segundos hasta encontrar rival conectado (simulado)
const med=p=>{const m=window.MANITA_CARD&&MANITA_CARD.get(p.id);return m?m.media:75};
const sealedP=p=>p.nacs.some(n=>S.sellos[n]);
const flagP=p=>p.nacs.map(n=>(CO[n]||{}).f||'').join('');
const nameP=p=>p.nacs.map(n=>(CO[n]||{}).n||n).join(' / ');
const FILN=k=>k=='all'?'cualquier país nuevo':CF[k]+' '+CN[k];
let FIL='all',SEL=null,PROT=false,TMR=null;
const favs=()=>{S.cdFav=S.cdFav||[];return S.cdFav};
const offers=()=>{S.cdOff=S.cdOff||[];return S.cdOff};
const myShooters=()=>ownP().filter(p=>p.pos!='POR');
const onTable=id=>offers().some(o=>o.mine==id&&(o.st=='open'||o.st=='match'));
function why(p){if(p.pos=='POR')return'Los porteros no se juegan';if(favs().includes(p.id))return'Protegido por ti';if(onTable(p.id))return'Ya está en otra oferta';
 const many=S.own[p.id]>1;if(!many&&!sealedP(p))return'Único y su país aún sin sellar';
 if(!many&&myShooters().length<=5)return'Te quedarías sin 5 lanzadores';return''}
const canStake=p=>!why(p);
const stakes=()=>myShooters().filter(canStake).sort((a,b)=>med(a)-med(b));
function wk(){S.cdWeek=S.cdWeek&&S.cdWeek.k==weekKey()?S.cdWeek:{k:weekKey(),n:0};return S.cdWeek}
function hourState(){const d=new Date(),m=d.getHours()*60+d.getMinutes();const [a,b]=CD.hour;if(m>=a&&m<b)return{live:true,txt:'EN DIRECTO hasta las 23:00'};return{live:false,txt:m<a?'hoy a las 21:30':'mañana a las 21:30'}}
const avail=()=>!!S.cdAvail;
const left=ms=>{const m=Math.max(0,Math.round(ms/60000));return m>=60?Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':''):m+' min'};

/* ---------- emparejamiento simulado ---------- */
function findRival(o){const me=BY[o.mine];const need=FIELD.filter(p=>!sealedP(p)&&!S.col.includes(p.id)&&(o.fil=='all'||cont(p)==o.fil));if(!need.length)return null;
 const their=need.slice().sort((a,b)=>Math.abs(med(a)-med(me))-Math.abs(med(b)-med(me))).slice(0,6);return{name:pick(RIVALS),their:pick(their).id}}
function notify(t,b){toast('⚔️ '+t);try{if(window.Notification&&Notification.permission=='granted'&&document.hidden)new Notification('MANITA · '+t,{body:String(b||'').replace(/<img[^>]*alt="([^"]*)"[^>]*>/g,'$1').replace(/<[^>]+>/g,''),icon:'assets/tito/avatar.webp'})}catch(e){}}
let INV=null;
function tickOffers(){const now=Date.now();let ch=false;
 // una oferta deja de existir si el cromo ya no se puede jugar (protegido, vendido, etc.)
 offers().forEach(o=>{if(o.st=='open'){const p=BY[o.mine];const w=p&&(S.own[p.id]>0)&&(()=>{const f=favs().includes(p.id);const many=S.own[p.id]>1;return!f&&(many||sealedP(p))&&(many||myShooters().length>5)})();if(!w){o.st='gone';o.end=now;ch=true}}});
 if(avail()&&!INV&&!$('#match')&&!$('#lobby')&&!$('#chg')&&!$('.modal')&&!$('.mx-root')){const o=offers().find(x=>x.st=='open'&&now>=(x.mAt||0));
  if(o){const r=findRival(o);if(r){o.mAt=now+(CD.demoMatch[0]+Math.random()*(CD.demoMatch[1]-CD.demoMatch[0]))*1000;invite(o,r)}else o.mAt=now+60e3}}
 S.cdOff=offers().filter(o=>o.st=='open'||now-(o.end||0)<3*864e5).slice(-12);
 if(ch){save();badge();if($('#cdpage'))page()}}
function invite(o,r){INV=o;const th=BY[r.their],me=BY[o.mine];notify('¡Rival conectado!',`${r.name} se juega a ${th.ap} ${flagP(th)}. Tienes ${CD.inviteS} s para aceptar.`);
 const m=modal(`<div class="k" style="color:#8fe0ae">⚔️ RIVAL CONECTADO · EN DIRECTO</div><h3>${esc(r.name)} quiere jugar ya</h3>
  <div class="row" style="gap:10px;margin:8px 0;align-items:center"><div style="flex:1;text-align:center"><div class="small" style="color:#ff9e8f;font-weight:800">TE JUEGAS</div><div style="width:min(110px,30vw);margin:4px auto">${cardImg(me)}</div></div><div style="font:900 22px system-ui;color:var(--gold2)">VS</div><div style="flex:1;text-align:center"><div class="small" style="color:#8fe0ae;font-weight:800">PUEDES GANAR</div><div style="width:min(110px,30vw);margin:4px auto">${cardImg(th)}</div><div class="small">${flagP(th)} <b>país nuevo</b></div></div></div>
  <div class="cdbar"><i id="cdt"></i></div><div class="small muted" id="cds" style="margin-top:4px">${CD.inviteS} s para aceptar · si no, no pasa nada</div>
  <button class="btn big" id="acc" style="margin-top:10px">⚔️ ACEPTAR Y JUGAR</button><button class="btn g" id="no" style="margin-top:8px">Ahora no</button>`);
 const t0=Date.now();const iv=setInterval(()=>{const r2=CD.inviteS-(Date.now()-t0)/1000;const b=m.querySelector('#cdt'),c=m.querySelector('#cds');if(!document.body.contains(m)){clearInterval(iv);INV=null;return}if(b)b.style.width=Math.max(0,r2/CD.inviteS*100)+'%';if(c)c.textContent=Math.ceil(Math.max(0,r2))+' s para aceptar · si no, no pasa nada';if(r2<=0){clearInterval(iv);m.remove();INV=null;toast('Invitación caducada. Tu oferta sigue en el tablón.')}},250);
 m.querySelector('#no').onclick=()=>{clearInterval(iv);m.remove();INV=null;toast('Sin problema. Tu oferta sigue en el tablón.')};
 m.querySelector('#acc').onclick=()=>{clearInterval(iv);m.remove();INV=null;o.rv=r;play(o)}}
function badge(){const op=offers().filter(o=>o.st=='open').length;const b=$('#cduel');if(!b)return;const H=hourState();
 let x=b.querySelector('.cdbadge');if(H.live){if(!x){x=document.createElement('span');x.className='cdbadge';b.appendChild(x)}x.textContent='🔴 LA HORA';}else if(x)x.remove();
 const st=$('#cdst');if(st)st.textContent=op?(avail()?`${op} oferta${op>1?'s':''} en el tablón · buscando rival conectado…`:`${op} oferta${op>1?'s':''} en el tablón · activa «Estoy disponible»`):'Como las canicas de toda la vida, pero a penaltis'}
/* ---------- pantalla ---------- */
const step=(n,ic,t,d)=>`<div style="display:flex;gap:12px;align-items:flex-start;margin-top:10px"><div style="flex:0 0 34px;height:34px;border-radius:50%;background:var(--gold2);color:#2a160d;font:900 17px system-ui;display:flex;align-items:center;justify-content:center">${n}</div><div><b style="font-size:16px">${ic} ${t}</b><div class="small" style="margin-top:2px;line-height:1.4">${d}</div></div></div>`;
const mini=(p,tag)=>`<button class="pc" data-cd="${p.id}">${cardImg(p)}${tag||''}<span style="font-size:11px">${esc(p.ap)}</span></button>`;
const thumb=(p,w)=>`<div style="width:${w||74}px;flex:0 0 ${w||74}px">${cardImg(p)}</div>`;

function offerCard(o){const me=BY[o.mine];
 if(o.st=='open')return`<div class="card cdo" style="background:#1c1210;display:flex;gap:10px;align-items:center">${thumb(me)}<div style="flex:1"><b>${esc(me.ap)}</b> en la mesa<div class="small" style="margin-top:2px">Buscas: ${FILN(o.fil)}</div><div class="small muted" style="margin-top:4px">${avail()?'<span class="cdspin"></span> Buscando rival conectado…':'⏸ En el tablón. Activa «Estoy disponible» para jugar.'}</div><button class="btn g" data-cancel="${o.id}" style="margin-top:6px;padding:6px;font-size:12px">Retirar oferta</button></div></div>`;
 const won=o.st=='done'&&o.win,p=o.rv?BY[won?o.rv.their:o.mine]:me;
 return`<div class="card cdo" style="opacity:.75;display:flex;gap:10px;align-items:center">${thumb(p,52)}<div class="small">${o.st=='gone'?`Oferta retirada: ${esc(me.ap)} ya no se puede jugar`:won?`🏆 Ganaste a ${esc(o.rv.name)} · fichaje de ${esc(p.ap)} (prueba)`:`💔 Perdiste contra ${esc(o.rv.name)} · el sello de ${flagP(me)} se queda`}</div></div>`}

function page(){NAV='compNav';const W=wk(),mine=stakes(),all=myShooters(),L=offers();if(!SEL||!mine.find(p=>p.id==SEL))SEL=mine[0]?mine[0].id:null;
 const act=L.filter(o=>o.st=='open'),old=L.filter(o=>o.st=='gone'||o.st=='done').slice(-4).reverse(),nOpen=act.length,H=hourState();
 paint(`<div id="cdpage"></div><div class="card" style="text-align:center;border-color:#d9b26a"><div style="font:900 30px Georgia,serif;color:var(--gold2);letter-spacing:.04em">⚔️ CROMODUELO</div><div style="font:italic 700 18px Georgia,serif;margin-top:2px">Como las canicas de toda la vida, pero a penaltis.</div>
  <div class="small" style="margin-top:8px;line-height:1.5;text-align:left;background:#22140f;border-radius:10px;padding:8px 10px">🔵 ¿Te acuerdas de las <b>canicas</b>, los <b>tazos</b> o los <b>cromos</b> del patio? Te jugabas uno tuyo y, si ganabas, te quedabas uno del otro. <b>Esto es lo mismo</b>: te juegas un cromo, chutas mejor que tu rival y <b>te quedas con el suyo</b>. Y siempre es de un país que te falta.</div>
  <div class="small" style="margin-top:8px;background:#3a2414;border-radius:8px;padding:6px 8px;color:#f0d9a8"><b>VERSIÓN DE PRUEBA</b> · los rivales son simulados y todavía <b>no se gana ni se pierde ningún cromo</b>.</div></div>
 <div class="card cdhour ${H.live?'on':''}"><div class="small" style="letter-spacing:.18em;font-weight:800;color:${H.live?'#ff8a7a':'#cdb98f'}">${H.live?'🔴 ':''}TODOS LOS DÍAS · 21:30–23:00</div><div style="font:900 21px Georgia,serif;color:var(--gold2);margin-top:2px">LA HORA DEL CROMODUELO</div><div class="small" style="margin-top:4px;line-height:1.45">Los rivales están llegando. Los cromos están sobre la mesa.<br><b>Gana. Ficha. Conquista.</b></div><div class="small muted" style="margin-top:4px">${H.live?'Es ahora: es cuando más rivales hay conectados.':'Próxima: '+H.txt+'. Es cuando más rivales hay conectados.'}</div></div>
 <div class="card" style="display:flex;align-items:center;gap:12px"><div style="flex:1"><b>${avail()?'🟢 Estás disponible':'⚪ No disponible'}</b><div class="small muted" style="margin-top:2px">${avail()?'Te buscamos rival en directo mientras usas MANITA. Te avisamos y tienes '+CD.inviteS+' s para aceptar.':'Actívalo cuando te apetezca jugar. Nadie te penaliza por no estar.'}</div></div><button class="btn ${avail()?'g':''}" id="av" style="width:auto;padding:10px 14px">${avail()?'Pausar':'Estoy disponible'}</button></div>
 ${act.length?`<div class="k" style="margin:14px 2px 6px">TUS OFERTAS EN EL TABLÓN</div>${act.map(offerCard).join('')}`:''}
 <div class="card"><div class="k">CÓMO FUNCIONA</div>
  ${step(1,'🃏','Pones un cromo en la mesa','Un <b>repetido</b> o uno de un país que <b>ya tienes sellado</b>. Se queda en el tablón hasta que lo retires.')}
  ${step(2,'🔔','Te avisamos cuando haya rival conectado','Alguien a quien <b>le falta tu cromo</b> y que se juega <b>uno que te falta a ti</b>. Aceptas y jugáis <b>en directo</b>, en ese momento.')}
  ${step(3,'⚽','Jugáis una tanda en directo','Con tus 5 lanzadores y tu portero. <b>Los cromos de la mesa no tiran</b>: son el premio. Si se te corta la conexión, tienes '+CD.reconS+' s para volver.')}
  ${step(4,'🏆','El que gana se queda el cromo del otro','Si pierdes, el cromo se va, pero <b>el sello del país se queda para siempre</b>.')}
  <div class="small" style="margin-top:12px;background:#1b2a20;border-radius:10px;padding:8px 10px;line-height:1.45">🎯 <b>A tiro fijo.</b> En el intercambio de Roberto te puede salir otro repetido. Aquí el cromo que puedes ganar <b>siempre es de un país que te falta</b>.</div></div>
 <div class="card"><div class="k">ABRIR UNA OFERTA · ¿QUÉ CROMO PONES EN LA MESA?</div>
  ${mine.length?`<div class="grid" style="grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px">${mine.map(p=>mini(p,p.id==SEL?'<span class="cdlock" style="background:#2f8f58">EN LA MESA</span>':(S.own[p.id]>1?`<span class="bd">×${S.own[p.id]}</span>`:`<span class="bd">${flagP(p)}✓</span>`))).join('')}</div>`
   :'<div class="small" style="margin-top:8px"><b>Todavía no tienes ninguno.</b> Consigue repetidos en la Tienda o marca goles para sellar países.</div>'}
  <div class="small" style="margin-top:10px">¿Qué país quieres ganar?</div>
  <div class="row chips" style="flex-wrap:wrap;gap:6px;margin-top:6px">${[['all','🌐 Cualquiera nuevo'],...CORD.map(k=>[k,CF[k]+' '+CN[k]])].map(([k,t])=>`<button class="btn ${FIL==k?'':'g'}" data-fil="${k}" style="width:auto;padding:7px 11px;font-size:13px">${t}</button>`).join('')}</div>
  <button class="btn big" id="open" style="margin-top:10px" ${SEL&&nOpen<CD.maxOpen?'':'disabled'}>🃏 PONER EN EL TABLÓN</button>
  <div class="small muted" style="margin-top:6px">${nOpen>=CD.maxOpen?`Máximo ${CD.maxOpen} ofertas a la vez. `:''}Fichajes esta semana: ${W.n} de ${CD.max}. ${S.col.length<CD.novato?`En la versión final se desbloquea con ${CD.novato} cromos (tienes ${S.col.length}).`:''}</div>
  ${window.Notification&&Notification.permission=='default'?'<button class="btn g" id="ntf" style="margin-top:8px;font-size:13px">🔔 Avisarme cuando encuentre rival</button>':''}
  <button class="btn g" id="prot" style="margin-top:8px;font-size:13px">${PROT?'▲ Ocultar':'🔒 Proteger cromos favoritos'}</button>
  ${PROT?`<div class="small muted" style="margin-top:6px">Toca para proteger o desproteger. Un protegido nunca se puede poner en la mesa.</div><div class="grid" style="grid-template-columns:repeat(5,1fr);gap:6px;margin-top:6px">${all.map(p=>`<button class="pc" data-pr="${p.id}">${cardImg(p)}<span class="bd" style="${favs().includes(p.id)?'background:#000c':'background:#1d4a2c;color:#c9f5d8'}">${favs().includes(p.id)?'🔒':(why(p)?'—':'✓')}</span><span style="font-size:10px">${esc(p.ap)}</span></button>`).join('')}</div>`:''}</div>
 <div class="card coach"><img src="assets/manolo/avatar.webp" alt="Roberto"><div><div class="k">ROBERTO CAMBIAZO</div><div style="font-size:14px;line-height:1.4;margin-top:3px">«Aquí no se compra ni se vende, chaval. Aquí se ficha a balonazos. Y a tus cracks no los pongas en la mesa: esos son los que te ganan los duelos.»</div></div></div>
 ${old.length?`<div class="k" style="margin:14px 2px 6px">HISTORIAL</div>${old.map(offerCard).join('')}`:''}`);
 document.querySelectorAll('[data-fil]').forEach(b=>b.onclick=()=>{FIL=b.dataset.fil;page()});
 document.querySelectorAll('.wrap .grid [data-cd]').forEach(b=>b.onclick=()=>{SEL=+b.dataset.cd;page()});
 document.querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>{const id=+b.dataset.pr;const f=favs(),i=f.indexOf(id);if(i>=0)f.splice(i,1);else f.push(id);save();page()});
 document.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=()=>{const o=offers().find(x=>x.id==b.dataset.cancel);if(o){S.cdOff=offers().filter(x=>x!==o);save();toast('Oferta retirada');page()}});
 document.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>pre(offers().find(x=>x.id==b.dataset.play)));
 $('#prot').onclick=()=>{PROT=!PROT;page()};$('#av').onclick=()=>{S.cdAvail=!S.cdAvail;save();if(S.cdAvail)offers().forEach(o=>{if(o.st=='open')o.mAt=Date.now()+(CD.demoMatch[0]+Math.random()*(CD.demoMatch[1]-CD.demoMatch[0]))*1000});save();page()};
 const nb=$('#ntf');if(nb)nb.onclick=async()=>{try{await Notification.requestPermission()}catch(e){}page()};
 $('#open').onclick=()=>{if(!SEL)return;const now=Date.now(),[a,b]=CD.demoMatch;offers().push({id:'o'+now,mine:SEL,fil:FIL,t:now,mAt:now+(a+Math.random()*(b-a))*1000,st:'open'});save();
  const m=modal(`<div class="k">OFERTA ABIERTA</div><div style="width:110px;margin:8px auto">${cardImg(BY[SEL])}</div><h3>${esc(BY[SEL].ap)} está en la mesa</h3><p class="small">Buscamos a alguien a quien le falte ${flagP(BY[SEL])} y que se juegue ${FILN(FIL)}. Se queda en el tablón hasta que lo retires. ${avail()?'<b>Estás disponible:</b> te avisaremos en cuanto haya un rival conectado.':'Pulsa <b>«Estoy disponible»</b> cuando quieras jugar.'}</p><p class="small muted">Versión de prueba: el rival aparecerá en menos de un minuto si estás disponible.</p><button class="btn" id="ok">Entendido</button>`);
  m.querySelector('#ok').onclick=()=>{m.remove();page()}};
 badge()}

function pre(o){if(!o||o.st!='match')return;const me=BY[o.mine],th=BY[o.rv.their];
 const m=modal(`<div class="k">CROMODUELO · CONDICIONES</div><h3>${esc(S.club)} vs ${esc(o.rv.name)}</h3>
 <div class="row" style="gap:10px;margin:8px 0">${[[me,'TE JUEGAS','#ff9e8f'],[th,'PUEDES GANAR','#8fe0ae']].map(([p,t,c])=>`<div style="flex:1;text-align:center"><div class="small" style="color:${c};font-weight:800">${t}</div><div style="width:min(130px,36vw);margin:4px auto">${cardImg(p)}</div><div class="small">${FAM[cont(p)].ic} ${FAM[cont(p)].n} · ${flagP(p)} ${esc(nameP(p))}</div></div>`).join('')}</div>
 <div class="small" style="text-align:left;line-height:1.5;background:#1b2a20;border-radius:10px;padding:8px 10px">🏆 <b>Si ganas</b>, ${esc(th.ap)} ficha por tu club y puedes sellar ${flagP(th)} ${esc(nameP(th))}.<br>💔 <b>Si pierdes</b>, ${esc(me.ap)} se va a ${esc(o.rv.name)}. <b>Tu sello de ${flagP(me)} se queda.</b><br>🪑 Los dos cromos de la mesa <b>no tiran</b>: juegas con tus 5 lanzadores.</div>
 <div class="small muted" style="margin-top:6px">Versión de prueba: el rival lo maneja la máquina y no se mueve ningún cromo.</div>
 <button class="btn big" id="acc" style="margin-top:10px">⚔️ ¡A LA TANDA!</button><button class="btn g" id="bk" style="margin-top:8px">Más tarde</button>`);
 m.querySelector('#bk').onclick=()=>m.remove();m.querySelector('#acc').onclick=()=>{m.remove();play(o)}}

function play(o){const me=BY[o.mine],th=BY[o.rv.their];const bk={sh:S.line.sh.slice(),gk:S.line.gk};const restore=()=>{S.line.sh=bk.sh;S.line.gk=bk.gk;save()};
 // el cromo de la mesa no tira: si solo tienes ese ejemplar, sale de la alineación para este duelo
 if(S.own[me.id]<2&&S.line.sh.includes(me.id)){const sub=myShooters().filter(p=>p.id!=me.id&&!S.line.sh.includes(p.id)).sort((a,b)=>med(b)-med(a))[0];if(sub)S.line.sh=S.line.sh.map(x=>x==me.id?sub.id:x)}save();
 const rsh=shuffle(FIELD.filter(p=>p.id!=th.id&&!S.line.sh.includes(p.id))).slice(0,5);
 const rv={name:o.rv.name,title:'⚔️ CROMODUELO · '+esc(me.ap)+' vs '+esc(th.ap)+' en la mesa',sh:rsh,gk:pick(GKS.filter(p=>p.id!=S.line.gk)),noIn:S.own[me.id]<2?me.id:null,
  onStart:restore,onQuit:restore,onEnd:(win)=>{o.st='done';o.win=win;o.end=Date.now();const W=wk();if(win&&W.n<CD.max)W.n++;save();setTimeout(()=>result(o,win),700)}};
 preMatch(rv);
 const pm=$('#pm');if(pm){const b=pm.querySelector('#bk');if(b){const f=b.onclick;b.onclick=()=>{restore();f&&f()}}}}

function result(o,win){const p=win?BY[o.rv.their]:BY[o.mine];const m=modal(`<div class="cdres ${win?'w':'l'}"><div class="k">${win?'¡FICHAJE!':'CROMODUELO PERDIDO'}</div>
  <div style="width:min(190px,52vw);margin:10px auto" class="cdcard">${cardImg(p)}</div>
  ${win?`<h3>${esc(p.ap)} ficha por ${esc(S.club)}</h3><p class="small">Con él puedes sellar ${flagP(p)} ${esc(nameP(p))}. <b>Versión de prueba:</b> en la final ya sería tuyo.</p>`
  :`<h3>${esc(p.ap)} se iría a ${esc(o.rv.name)}</h3><p class="small">Pero <b>tu sello de ${flagP(p)} ${esc(nameP(p))} se queda para siempre</b>. <b>Versión de prueba:</b> no has perdido nada.</p>`}
  <button class="btn big" id="ag">⚔️ Ir a Cromoduelo</button><button class="btn g" id="cl" style="margin-top:8px">Cerrar</button></div>`);
 if(win&&window.post)post();
 m.querySelector('#ag').onclick=()=>{m.remove();const ov=$('#match');if(ov)ov.remove();page()};
 m.querySelector('#cl').onclick=()=>m.remove()}

/* Inicio: estado y aviso */
const _home=home;window.home=home=function(){_home();badge()};
window.cromoduelo=page;page.result=result;page.tick=tickOffers;
if(!TMR)TMR=setInterval(()=>{try{tickOffers()}catch(e){}},5000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)try{tickOffers()}catch(e){}});
const st=document.createElement('style');st.textContent=`.cdlock{position:absolute;top:4px;left:50%;transform:translateX(-50%);z-index:3;background:#b3402a;color:#fff;font:800 9px system-ui;border-radius:99px;padding:2px 6px;white-space:nowrap}
.cdbar{height:6px;background:#3a2414;border-radius:9px;overflow:hidden;margin-top:6px}.cdbar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#2f8f58,#ffc542);transition:width .25s linear}.cdhour{text-align:center;background:linear-gradient(180deg,#2a1410,#1a0f0c)}.cdhour.on{border-color:#ff8a7a;box-shadow:0 0 18px rgba(255,90,70,.25)}
.cdspin{display:inline-block;width:9px;height:9px;border-radius:50%;border:2px solid #e7c27a;border-right-color:transparent;animation:cdsp 1s linear infinite;vertical-align:-1px}@keyframes cdsp{to{transform:rotate(360deg)}}
.cdres .cdcard{animation:cdin .7s cubic-bezier(.2,1.4,.4,1)}.cdres.l .cdcard{filter:grayscale(.6);animation:cdout 1.2s ease forwards}
@keyframes cdin{from{transform:scale(.3) rotate(-25deg);opacity:0}to{transform:none;opacity:1}}@keyframes cdout{0%{transform:none}60%{transform:translateX(0) rotate(0)}100%{transform:translateX(18%) rotate(6deg);opacity:.55}}`;document.head.appendChild(st);
})();
