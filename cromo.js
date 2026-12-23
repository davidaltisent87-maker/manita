/* ============================================================
   CROMODUELO · demo (sin transferencias reales hasta tener servidor)
   Reglas en 3 pasos:
   1. Cada uno pone UN cromo en la mesa (uno que se pueda jugar).
   2. Jugáis una tanda. Ese cromo lanza obligatoriamente.
   3. El ganador se queda el cromo del otro. El sello del país nunca se pierde.
   Se puede jugar: repetidos, o futbolistas de un país que ya tienes sellado.
   Nunca: porteros, favoritos protegidos 🔒, ni bajar de 5 lanzadores.
   Emparejamiento: siempre contra alguien que se juega un país que te falta.
   ============================================================ */
(function(){
const CD={max:3,novato:15,dif:6};
const med=p=>{const m=window.MANITA_CARD&&MANITA_CARD.get(p.id);return m?m.media:75};
const sealedP=p=>p.nacs.some(n=>S.sellos[n]);
const flagP=p=>p.nacs.map(n=>(CO[n]||{}).f||'').join('');
const nameP=p=>p.nacs.map(n=>(CO[n]||{}).n||n).join(' / ');
let FIL='all',RES=null,SEL=null,PROT=false;
function favs(){S.cdFav=S.cdFav||[];return S.cdFav}
function myShooters(){return ownP().filter(p=>p.pos!='POR')}
function why(p){if(p.pos=='POR')return'Los porteros no se juegan';if(favs().includes(p.id))return'Protegido por ti';
 const many=S.own[p.id]>1;if(!many&&!sealedP(p))return'Único y su país aún sin sellar';
 if(!many&&myShooters().length<=5)return'Te quedarías sin 5 lanzadores';return''}
const canStake=p=>!why(p);
function stakes(){return myShooters().filter(canStake).sort((a,b)=>med(a)-med(b))}
function wk(){S.cdWeek=S.cdWeek&&S.cdWeek.k==weekKey()?S.cdWeek:{k:weekKey(),n:0};return S.cdWeek}

/* buscador simulado: rivales que se juegan un país que te falta */
function search(){const mine=stakes();const me=BY[SEL];if(!me||!canStake(me))return[];
 const need=FIELD.filter(p=>!sealedP(p)&&!S.col.includes(p.id)&&(FIL=='all'||cont(p)==FIL));
 return shuffle(need).sort((a,b)=>Math.abs(med(a)-med(me))-Math.abs(med(b)-med(me))).slice(0,6).sort(()=>Math.random()-.5).slice(0,3).map(their=>({their,mine:me,name:pick(RIVALS)}))}
const step=(n,ic,t,d)=>`<div style="display:flex;gap:12px;align-items:flex-start;margin-top:10px"><div style="flex:0 0 34px;height:34px;border-radius:50%;background:var(--gold2);color:#2a160d;font:900 17px system-ui;display:flex;align-items:center;justify-content:center">${n}</div><div><b style="font-size:16px">${ic} ${t}</b><div class="small" style="margin-top:2px;line-height:1.4">${d}</div></div></div>`;
const mini=(p,tag)=>`<button class="pc" data-cd="${p.id}">${cardImg(p)}${tag||''}<span style="font-size:11px">${esc(p.ap)}</span></button>`;

function page(){NAV='home';const W=wk(),mine=stakes(),all=myShooters();if(!SEL||!mine.find(p=>p.id==SEL))SEL=mine[0]?mine[0].id:null;
 paint(`<div class="card" style="text-align:center;border-color:#d9b26a"><div style="font:900 30px Georgia,serif;color:var(--gold2);letter-spacing:.04em">⚔️ CROMODUELO</div><div style="font:italic 700 17px Georgia,serif;margin-top:2px">Juégate los cromos, como en el patio del cole.</div>
  <div class="small" style="margin-top:8px;background:#3a2414;border-radius:8px;padding:6px 8px;color:#f0d9a8"><b>DEMO</b> · puedes probarlo entero, pero todavía <b>no se gana ni se pierde ningún cromo</b>.</div></div>
 <div class="card"><div class="k">CÓMO FUNCIONA · 3 PASOS</div>
  ${step(1,'🃏','Pones un cromo en la mesa','Tu rival también pone uno. Siempre es uno de un país que <b>te falta</b>.')}
  ${step(2,'⚽','Jugáis una tanda','Tu cromo en juego <b>tira obligatoriamente</b>. Los otros 4 y el portero, los que quieras.')}
  ${step(3,'🏆','El que gana se queda el cromo del otro','Si pierdes, el cromo se va. <b>El sello del país se queda para siempre</b> en tu pasaporte.')}
  <div class="small" style="margin-top:12px;background:#1b2a20;border-radius:10px;padding:8px 10px;line-height:1.45">🎯 <b>A tiro fijo.</b> En el intercambio de Roberto te puede volver a salir un repetido. Aquí no: el cromo que puedes ganar <b>siempre es de un país que te falta</b>.</div>
 </div>
 <div class="card coach"><img src="assets/manolo/avatar.webp" alt="Roberto"><div><div class="k">ROBERTO CAMBIAZO</div><div style="font-size:14px;line-height:1.4;margin-top:3px">«Aquí no se compra ni se vende, chaval. Aquí se ficha a balonazos. Y lo que se pierde, se recupera en la revancha… o no.»</div></div></div>
 <div class="card"><div class="k">PASO 1 · ABRE TU OFERTA: ELIGE EL CROMO QUE PONES EN LA MESA</div>
  <div class="small" style="margin-top:6px;line-height:1.5">Solo puedes poner un <b>repetido</b> o uno de un país que <b>ya tienes sellado</b>. Porteros y protegidos 🔒, nunca.</div>
  ${mine.length?`<div class="grid" style="grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px">${mine.map(p=>mini(p,p.id==SEL?'<span class="cdlock" style="background:#2f8f58">EN LA MESA</span>':(S.own[p.id]>1?`<span class="bd">×${S.own[p.id]}</span>`:`<span class="bd">${flagP(p)}✓</span>`))).join('')}</div>`
   :'<div class="small" style="margin-top:8px"><b>Todavía no tienes ninguno.</b> Consigue repetidos en la Tienda o marca goles para sellar países.</div>'}
  <button class="btn g" id="prot" style="margin-top:10px;font-size:13px">${PROT?'▲ Ocultar':'🔒 Proteger cromos favoritos'} </button>
  ${PROT?`<div class="small muted" style="margin-top:6px">Toca para proteger o desproteger. Un protegido nunca se puede jugar.</div><div class="grid" style="grid-template-columns:repeat(5,1fr);gap:6px;margin-top:6px">${all.map(p=>`<button class="pc" data-pr="${p.id}">${cardImg(p)}<span class="bd" style="${favs().includes(p.id)?'background:#000c':'background:#1d4a2c;color:#c9f5d8'}">${favs().includes(p.id)?'🔒':(why(p)?'—':'✓')}</span><span style="font-size:10px">${esc(p.ap)}</span></button>`).join('')}</div>`:''}</div>
 <div class="card"><div class="k">PASO 2 · BUSCA A QUIEN LE FALTE TU CROMO</div>
  <div class="small" style="margin-top:6px;line-height:1.5">La app junta tu oferta con la de otro jugador: <b>a él le falta tu cromo y a ti el suyo</b>. Así los dos tenéis algo que ganar.</div>
  <div class="small" style="margin-top:8px">¿Qué país buscas?</div>
  <div class="row chips" style="flex-wrap:wrap;gap:6px;margin-top:6px">${[['all','🌐 Cualquiera nuevo'],...CORD.map(k=>[k,CF[k]+' '+CN[k]])].map(([k,t])=>`<button class="btn ${FIL==k?'':'g'}" data-fil="${k}" style="width:auto;padding:7px 11px;font-size:13px">${t}</button>`).join('')}</div>
  <button class="btn big" id="srch" style="margin-top:10px" ${SEL?'':'disabled'}>🔎 BUSCAR CROMODUELO</button>
  <div class="small muted" style="margin-top:6px">Cromoduelos con fichaje esta semana: ${W.n} de ${CD.max}. ${S.col.length<CD.novato?`En la versión real se desbloquea con ${CD.novato} cromos (tienes ${S.col.length}).`:''}</div>
  <div id="res">${RES?results():''}</div></div>`);
 document.querySelectorAll('[data-fil]').forEach(b=>b.onclick=()=>{FIL=b.dataset.fil;RES=null;page()});
 document.querySelectorAll('.wrap .grid [data-cd]').forEach(b=>b.onclick=()=>{SEL=+b.dataset.cd;RES=null;page()});
 document.querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>{const id=+b.dataset.pr;const f=favs(),i=f.indexOf(id);if(i>=0)f.splice(i,1);else f.push(id);save();RES=null;page()});
 $('#prot').onclick=()=>{PROT=!PROT;page()};
 $('#srch').onclick=()=>{RES=search();page();setTimeout(()=>{const r=$('#res');if(r)r.scrollIntoView({behavior:'smooth',block:'start'})},60)};
 document.querySelectorAll('[data-duel]').forEach(b=>b.onclick=()=>pre(RES[+b.dataset.duel]))}

function results(){if(!RES.length)return`<div class="small" style="margin-top:10px">Ahora mismo no hay ofertas que encajen con ese filtro. Prueba otro continente.</div>`;
 return RES.map((o,i)=>`<div class="card" style="margin-top:10px;background:#1c1210"><div style="display:flex;justify-content:space-between;align-items:center"><b>${esc(o.name)}</b><span class="small muted">oferta simulada · media ${med(o.mine)} vs ${med(o.their)}</span></div>
  <div class="row" style="gap:10px;margin-top:8px;align-items:center"><div style="flex:1;text-align:center"><div class="small" style="color:#ff9e8f;font-weight:800">TE JUEGAS</div><div style="width:84px;margin:4px auto">${cardImg(o.mine)}</div><div class="small">${esc(o.mine.ap)}<br><span class="muted">a él le falta ${flagP(o.mine)}</span></div></div>
  <div style="font:900 22px system-ui;color:var(--gold2)">VS</div>
  <div style="flex:1;text-align:center"><div class="small" style="color:#8fe0ae;font-weight:800">PUEDES GANAR</div><div style="width:84px;margin:4px auto">${cardImg(o.their)}</div><div class="small">${esc(o.their.ap)} · ${flagP(o.their)} <b>país nuevo</b></div></div></div>
  <button class="btn" data-duel="${i}" style="margin-top:8px">Ver condiciones</button></div>`).join('')}

function pre(o){const m=modal(`<div class="k">CROMODUELO · CONDICIONES</div><h3>${esc(S.club)} vs ${esc(o.name)}</h3>
 <div class="row" style="gap:10px;margin:8px 0">${[[o.mine,'TE JUEGAS','#ff9e8f'],[o.their,'PUEDES GANAR','#8fe0ae']].map(([p,t,c])=>`<div style="flex:1;text-align:center"><div class="small" style="color:${c};font-weight:800">${t}</div><div style="width:min(130px,36vw);margin:4px auto">${cardImg(p)}</div><div class="small">${FAM[cont(p)].ic} ${FAM[cont(p)].n} · ${flagP(p)} ${esc(nameP(p))}</div></div>`).join('')}</div>
 <div class="small" style="text-align:left;line-height:1.5;background:#1b2a20;border-radius:10px;padding:8px 10px">🏆 <b>Si ganas</b>, ${esc(o.their.ap)} ficha por tu club y puedes sellar ${flagP(o.their)} ${esc(nameP(o.their))}.<br>💔 <b>Si pierdes</b>, ${esc(o.mine.ap)} se va a ${esc(o.name)}. <b>Tu sello de ${flagP(o.mine)} se queda.</b><br>⚽ ${esc(o.mine.ap)} tira obligatoriamente y no se puede cambiar.</div>
 <div class="small muted" style="margin-top:6px">Demo: se juega contra la máquina y no se mueve ningún cromo.</div>
 <button class="btn big" id="acc" style="margin-top:10px">⚔️ ACEPTAR CROMODUELO</button><button class="btn g" id="bk" style="margin-top:8px">Volver</button>`);
 m.querySelector('#bk').onclick=()=>m.remove();
 m.querySelector('#acc').onclick=()=>{m.remove();play(o)}}

function play(o){const bk={sh:S.line.sh.slice(),gk:S.line.gk};const restore=()=>{S.line.sh=bk.sh;S.line.gk=bk.gk;save()};
 if(!S.line.sh.includes(o.mine.id)){S.line.sh=S.line.sh.slice(0,4).concat(o.mine.id)}save();
 const rest=shuffle(FIELD.filter(p=>p.id!=o.their.id&&!S.line.sh.includes(p.id))).slice(0,4);
 const rv={name:o.name,title:'⚔️ CROMODUELO · '+esc(o.mine.ap)+' en juego',lock:o.mine.id,sh:shuffle([o.their,...rest]),gk:pick(GKS.filter(p=>p.id!=S.line.gk)),
  onStart:restore,onQuit:restore,onEnd:(win)=>setTimeout(()=>result(o,win),700)};
 preMatch(rv);
 // si cierra la pantalla previa sin jugar, devolvemos su alineación
 const pm=$('#pm');if(pm){const b=pm.querySelector('#bk');if(b){const f=b.onclick;b.onclick=()=>{restore();f&&f()}}}}

function result(o,win){const W=wk();if(win&&W.n<CD.max)W.n++;save();
 const p=win?o.their:o.mine;const m=modal(`<div class="cdres ${win?'w':'l'}"><div class="k">${win?'¡FICHAJE!':'CROMODUELO PERDIDO'}</div>
  <div style="width:min(190px,52vw);margin:10px auto" class="cdcard">${cardImg(p)}</div>
  ${win?`<h3>${esc(p.ap)} ficha por ${esc(S.club)}</h3><p class="small">Con él puedes sellar ${flagP(p)} ${esc(nameP(p))}. <b>Demo:</b> en la versión real ya sería tuyo.</p>`
  :`<h3>${esc(p.ap)} se iría a ${esc(o.name)}</h3><p class="small">Pero <b>tu sello de ${flagP(p)} ${esc(nameP(p))} se queda para siempre</b>. <b>Demo:</b> no has perdido nada.</p>`}
  <button class="btn big" id="ag">⚔️ Otro cromoduelo</button><button class="btn g" id="cl" style="margin-top:8px">Cerrar</button></div>`);
 if(win&&window.post)post();
 m.querySelector('#ag').onclick=()=>{m.remove();const ov=$('#match');if(ov)ov.remove();RES=null;page()};
 m.querySelector('#cl').onclick=()=>m.remove()}

/* entrada en Inicio */
const _home=home;window.home=home=function(){_home();if(NAV!='home'||S.first)return;const c=$('#comp');if(!c||$('#cduel'))return;const row=c.closest('.row');
 row.insertAdjacentHTML('afterend',`<button class="btn" id="cduel" style="margin-top:8px;background:linear-gradient(90deg,#7a1d16,#b3402a);color:#ffe9c4;border:1px solid #e3a35a">⚔️ CROMODUELO · juégate los cromos<br><small style="font-weight:500">demo · aprende cómo funciona</small></button>`);
 $('#cduel').onclick=()=>{RES=null;page()}};
window.cromoduelo=page;page.result=result;
const st=document.createElement('style');st.textContent=`.cdlock{position:absolute;top:4px;left:50%;transform:translateX(-50%);z-index:3;background:#b3402a;color:#fff;font:800 9px system-ui;border-radius:99px;padding:2px 6px;white-space:nowrap}
.cdres .cdcard{animation:cdin .7s cubic-bezier(.2,1.4,.4,1)}.cdres.l .cdcard{filter:grayscale(.6);animation:cdout 1.2s ease forwards}
@keyframes cdin{from{transform:scale(.3) rotate(-25deg);opacity:0}to{transform:none;opacity:1}}@keyframes cdout{0%{transform:none}60%{transform:translateX(0) rotate(0)}100%{transform:translateX(18%) rotate(6deg);opacity:.55}}`;document.head.appendChild(st);
})();
