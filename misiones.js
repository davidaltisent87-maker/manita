/* =========================================================================
   MANITA · MISIONES DE CLUB (31-12-2026)
   - Diarias: 3 sencillas, mismo presupuesto en fichas que los antiguos retos. Ya no hay carta diaria:
     su valor pasa a la recompensa semanal, para que no haga falta entrar todos los días.
   - Semanales: 5 disponibles, adaptadas a tu colección; con 3 → 2 elecciones (1 futbolista nuevo entre 3, dos veces) + 60 fichas;
     con las 5 → +60 fichas.
   - Hazañas permanentes: nunca se borran.
   - Resumen de la semana: se guarda (últimas 12) y se puede consultar cuando quieras.
   - Arquitectura competitiva (S.comp): Ruta Mundial, Copa de las Cinco Fronteras y Cromoduelo quedan reservados para el servidor.
     Aquí no se calcula ninguna división ni clasificación, y nada jugado contra la CPU puede contar para ellas.
   Economía simulada (sim de economía, 60 partidas por perfil): el habitual completa al mismo ritmo que con la carta diaria;
   el ocasional ya no se queda atrás por no entrar a diario; el intensivo no se acelera.
   ========================================================================= */
(function(){
const MIS={wElecciones:2,w3:60,w5:60};
const dayK=()=>today();
const wkK=(d0)=>{const d=d0?new Date(d0):new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const prevWk=()=>{const d=new Date();d.setDate(d.getDate()-7);return wkK(d)};
const fmtWk=k=>{const d=new Date(k+'T12:00:00'),e=new Date(d);e.setDate(e.getDate()+6);const f=x=>x.getDate()+' '+['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][x.getMonth()];return f(d)+' – '+f(e)};
function st0(){S.mis=S.mis||{};const m=S.mis;m.haz=m.haz||{};m.wk=m.wk||{};
 S.comp=S.comp||{v:1,nota:'Reservado al servidor: Ruta Mundial, Copa de las Cinco Fronteras y Cromoduelo real. Nada jugado contra la CPU cuenta aquí.',ruta:null,copa:null,cromoduelo:null};
 return m}
const ownShooters=()=>ownP().filter(p=>p.pos!='POR'),ownKeepers=()=>ownP().filter(p=>p.pos=='POR');
const unsealedOwned=()=>ownP().filter(p=>!p.nacs.some(n=>S.sellos[n]));

/* ---------- DIARIAS (sustituyen a los retos: mismas claves de evento) ---------- */
const DPOOL=[{k:'tandas',t:'Juega 2 tandas',g:2,r:30},{k:'gold',t:'Consigue 3 dorados',g:3,r:30},{k:'saves',t:'Para 2 penaltis',g:2,r:40},{k:'wins',t:'Gana 1 tanda',g:1,r:40},
 {k:'goles',t:'Marca 4 goles',g:4,r:30},{k:'racha',t:'Marca 3 penaltis seguidos',g:3,r:40},{k:'sellos',t:'Sella 1 país nuevo',g:1,r:50,need:()=>unsealedOwned().length>0}];
window.retosHoy=function(){const d=dayK();if(!S.retos||S.retos.d!==d||!S.retos.mis){const R=hrand(+d.replace(/-/g,'')+17);const pool=DPOOL.filter(x=>!x.need||x.need());const l=[];
  while(l.length<3&&pool.length)l.push(pool.splice(Math.floor(R()*pool.length),1)[0]);
  S.retos={d,mis:1,l:l.map(x=>({k:x.k,t:x.t,g:x.g,r:x.r,p:0,done:false})),bonus:true,run:0};save()}return S.retos};
// sin carta diaria: el bonus queda siempre «recogido» para que no salte el antiguo «elige 1 de 3»
const _choose3=window.choose3;window.choose3=async function(){const R=retosHoy();R.bonus=true;save()};
try{choose3=window.choose3}catch(e){}

/* ---------- SEMANALES ---------- */
function genWeek(k){const R=hrand(+k.replace(/-/g,'')+91);const sh=ownShooters(),gk=ownKeepers();
 const techs=new Set(sh.map(p=>cont(p))).size,ctry=new Set(sh.map(p=>p.nacs[0])).size,conts=techs;
 const P=[];
 P.push({k:'tec',t:`Marca con ${Math.max(2,Math.min(5,techs))} técnicas distintas`,g:Math.max(2,Math.min(5,techs)),set:1});
 P.push({k:'pais',t:`Marca con ${Math.max(3,Math.min(8,ctry))} países distintos`,g:Math.max(3,Math.min(8,ctry)),set:1});
 if(gk.length>=2)P.push({k:'porteros',t:`Para penaltis con ${Math.min(3,gk.length)} porteros distintos`,g:Math.min(3,gk.length),set:1});else P.push({k:'paradas',t:'Para 5 penaltis',g:5});
 P.push({k:'victorias',t:'Gana 4 tandas',g:4});
 P.push({k:'dorados',t:'Consigue 10 dorados',g:10});
 if(unsealedOwned().length>=2)P.push({k:'sellos',t:'Sella 3 países nuevos',g:Math.min(3,unsealedOwned().length)});else P.push({k:'tandas',t:'Juega 6 tandas',g:6});
 if(conts>=3)P.push({k:'cont',t:`Marca con lanzadores de ${Math.min(4,conts)} continentes`,g:Math.min(4,conts),set:1});else P.push({k:'goles',t:'Marca 15 goles',g:15});
 const L=[];while(L.length<5&&P.length)L.push(P.splice(Math.floor(R()*P.length),1)[0]);
 return{k,l:L.map(x=>({...x,p:0,v:x.set?[]:undefined,done:false})),claimed:false,extra:false}}
function weekM(){const m=st0(),k=wkK();if(!m.w||m.w.k!==k){m.w=genWeek(k);save()}return m.w}
const wDone=w=>w.l.filter(x=>x.done).length;

/* ---------- ESTADÍSTICAS DE LA SEMANA (para el resumen) ---------- */
function wkStats(k){const m=st0();k=k||wkK();m.wk[k]=m.wk[k]||{t:0,w:0,l:0,g:0,sv:0,gold:0,desc:[],sel:[],sc:{},svp:{}};
 const ks=Object.keys(m.wk).sort();while(ks.length>12)delete m.wk[ks.shift()];return m.wk[k]}
const _addCard=window.addCard;
window.addCard=function(id){const p=BY[id],had=p&&ownP().some(q=>q.nacs[0]==p.nacs[0])||(p&&S.col.some(c=>BY[c]&&BY[c].nacs[0]==p.nacs[0]));const r=_addCard(id);
 try{if(p&&!had){const w=wkStats();if(!w.desc.includes(p.nacs[0]))w.desc.push(p.nacs[0])}}catch(e){}return r};
try{addCard=window.addCard}catch(e){}

/* ---------- HAZAÑAS PERMANENTES ---------- */
const CONT_KEYS=['EU','AM','AF','AS','OC'];
const countriesOf=c=>[...new Set(PL.filter(p=>cont(p)==c).map(p=>p.nacs[0]))];
const HAZ=[
 {k:'s25',ic:'🧭',t:'Explorador',d:'25 países sellados',ok:()=>Object.keys(S.sellos).length>=25},
 {k:'s50',ic:'🎒',t:'Trotamundos',d:'50 países sellados',ok:()=>Object.keys(S.sellos).length>=50},
 {k:'s100',ic:'🏳️',t:'Conquistador',d:'100 países sellados',ok:()=>Object.keys(S.sellos).length>=100},
 {k:'s198',ic:'🌍',t:'Conquistador Mundial',d:'Los 198 países sellados',ok:()=>Object.keys(S.sellos).length>=198},
 ...CONT_KEYS.map(c=>({k:'c'+c,ic:CF[c],t:'Insignia de '+CN[c],d:'Todos los países de '+CN[c]+' sellados',ok:()=>countriesOf(c).every(n=>S.sellos[n])})),
 {k:'g50',ic:'✨',t:'Toque de oro',d:'50 dorados',ok:()=>S.stats.gold>=50},{k:'g250',ic:'🌟',t:'Lluvia de oro',d:'250 dorados',ok:()=>S.stats.gold>=250},{k:'g1000',ic:'👑',t:'Rey Midas',d:'1.000 dorados',ok:()=>S.stats.gold>=1000},
 {k:'p25',ic:'🧤',t:'Manos seguras',d:'25 paradas',ok:()=>S.stats.saves>=25},{k:'p100',ic:'🧱',t:'El Muro',d:'100 paradas',ok:()=>S.stats.saves>=100},{k:'p500',ic:'🏰',t:'Fortaleza',d:'500 paradas',ok:()=>S.stats.saves>=500},
 {k:'w10',ic:'🥉',t:'Primeras victorias',d:'10 tandas ganadas',ok:()=>S.wins>=10},{k:'w50',ic:'🥈',t:'Club ganador',d:'50 tandas ganadas',ok:()=>S.wins>=50},{k:'w200',ic:'🥇',t:'Leyenda del club',d:'200 tandas ganadas',ok:()=>S.wins>=200},
 {k:'fut_cd',ic:'🎯',t:'Maestro de las Canicas',d:'Ganar 100 cromoduelos',soon:1},{k:'fut_copa',ic:'🏆',t:'Estrella de campeón',d:'Ganar una Copa de las Cinco Fronteras con pleno de victorias',soon:1}];
function checkHaz(quiet){const m=st0();const nuevas=[];HAZ.forEach(h=>{if(h.soon||m.haz[h.k])return;try{if(h.ok()){m.haz[h.k]={d:dayK()};nuevas.push(h)}}catch(e){}});
 if(nuevas.length){save();if(!quiet)nuevas.forEach((h,i)=>setTimeout(()=>toast(`🏅 Hazaña: ${h.ic} ${h.t}`),600+i*1600))}return nuevas}

/* ---------- EVENTOS: fin de cada tanda (CPU y amigo) ---------- */
window.misMatch=function(st,win,mode){try{const w=weekM(),ws=wkStats();ws.t++;win?ws.w++:ws.l++;ws.g+=st.goals||0;ws.sv+=st.saves||0;ws.gold+=st.gold||0;
 (st.newSeals||[]).forEach(n=>{if(!ws.sel.includes(n))ws.sel.push(n)});(st.sc||[]).forEach(id=>ws.sc[id]=(ws.sc[id]||0)+1);(st.sv||[]).forEach(id=>ws.svp[id]=(ws.svp[id]||0)+1);
 if(st.goals)retoAdd('goles',st.goals);
 const sc=(st.sc||[]).map(id=>BY[id]).filter(Boolean),sv=(st.sv||[]).map(id=>BY[id]).filter(Boolean);
 const msgs=[];w.l.forEach(x=>{if(x.done)return;const before=x.p;
  if(x.k=='tec')sc.forEach(p=>{const c=cont(p);if(!x.v.includes(c))x.v.push(c)});
  if(x.k=='pais')sc.forEach(p=>{if(!x.v.includes(p.nacs[0]))x.v.push(p.nacs[0])});
  if(x.k=='cont')sc.forEach(p=>{const c=cont(p);if(!x.v.includes(c))x.v.push(c)});
  if(x.k=='porteros')sv.forEach(p=>{if(!x.v.includes(p.id))x.v.push(p.id)});
  if(x.set)x.p=Math.min(x.g,x.v.length);
  if(x.k=='paradas')x.p+=st.saves||0;if(x.k=='victorias'&&win)x.p++;if(x.k=='dorados')x.p+=st.gold||0;if(x.k=='sellos')x.p+=(st.newSeals||[]).length;if(x.k=='tandas')x.p++;if(x.k=='goles')x.p+=st.goals||0;
  x.p=Math.min(x.g,x.p);if(x.p>=x.g&&!x.done){x.done=true;msgs.push(x.t)}});
 save();msgs.forEach((t,i)=>setTimeout(()=>toast('✓ Misión semanal: '+t),300+i*1500));
 checkHaz()}catch(e){console.warn('misiones',e)}};

/* ---------- RECOMPENSA SEMANAL: elegir 1 futbolista nuevo entre 3 ---------- */
async function eleccion(n,i,w){const notOwned=PL.filter(p=>!S.col.includes(p.id));if(!notOwned.length){S.fichas+=130;toast('Ya los tienes todos: +130 fichas');return}
 w.ops=w.ops||{};if(!w.ops[i]||!w.ops[i].every(id=>BY[id]&&!S.col.includes(id))){w.ops[i]=shuffle(notOwned).slice(0,3).map(p=>p.id);save()}
 const ops=w.ops[i].map(id=>BY[id]);
 const ch=await new Promise(res=>{const m=modal(`<img src="assets/manolo/trato.webp" alt="Roberto" style="width:100%;border-radius:12px;max-height:170px;object-fit:cover"><h3>Recompensa semanal · elección ${i+1} de ${n}</h3><p class="small">«Tres que no tiene. Elija uno. Esta semana se lo ha ganado.»</p><div class="grid">${ops.map(p=>`<button class="pc" data-c="${p.id}">${cardImg(p)}${esc(p.ap)}<br><span class="muted">${p.pos=='POR'?'Portero':FAM[cfg(p).fam].n}</span></button>`).join('')}</div>`);m.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{m.remove();res(BY[+b.dataset.c])})});
 w.got=(w.got||0)+1;const isNew=addCard(ch.id);save();await openAnim([{p:ch,isNew}],{key:'pasaporte',title:'Recompensa semanal',sub:'1 futbolista nuevo'})}
async function claimWeek(){const w=weekM();if(wDone(w)<3)return;
 if(!w.claimed){w.claimed=true;S.fichas+=MIS.w3;w.got=w.got||0;save()}
 for(let i=w.got||0;i<MIS.wElecciones;i++)await eleccion(MIS.wElecciones,i,w);
 if(wDone(w)==5&&!w.extra){w.extra=true;S.fichas+=MIS.w5;save();toast(`¡Las 5 misiones! +${MIS.w5} fichas`)}
 misiones()}

/* ---------- PANEL ---------- */
const bar=(p,g)=>`<div class="prog" style="margin-top:4px;height:6px"><i style="width:${Math.round(p/g*100)}%"></i></div>`;
function weekCard(full){const w=weekM(),n=wDone(w);const pend=(n>=3&&(!w.claimed||(w.got||0)<MIS.wElecciones))||(n==5&&!w.extra);
 return`<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><div class="k">MISIONES DE LA SEMANA</div><b>${n} / 3${n>3?' (+'+(n-3)+')':''}</b></div>
 <div class="small muted" style="margin:4px 0 6px">Completa 3 de las 5: <b>2 futbolistas nuevos a elegir</b> + ${MIS.w3} fichas. Con las 5, +${MIS.w5} más. Se renuevan el lunes.</div>
 ${full?w.l.map(x=>`<div style="padding:6px 0;border-top:1px solid var(--line);font-size:14px;${x.done?'color:#8fe0ae':''}"><div style="display:flex;justify-content:space-between;gap:8px"><span>${x.done?'✓ ':''}${x.t}</span><span class="muted">${x.p}/${x.g}</span></div>${x.done?'':bar(x.p,x.g)}</div>`).join(''):bar(Math.min(3,n),3)}
 ${pend?`<button class="btn" id="wclaim" style="margin-top:8px">🎁 Recoger recompensa semanal</button>`:n>=3&&w.claimed?`<div class="small" style="color:#8fe0ae;margin-top:6px">✓ Recompensa recogida${n==5&&w.extra?' · las 5 completadas':''}</div>`:''}</div>`}
function dayCard(){const R=retosHoy();return`<div class="card"><div class="k" style="margin-bottom:6px">MISIONES DE HOY</div>${R.l.map(x=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;font-size:14px;${x.done?'color:#8fe0ae':''}"><span>${x.done?'✓ ':''}${x.t}</span><span class="muted" style="white-space:nowrap">${x.p}/${x.g} · +${x.r}</span></div>`).join('')}
 <div class="small muted" style="margin-top:4px">Sin obligación: si un día no juegas, no pierdes nada de la semana.</div></div>`}
function hazCard(){const m=st0();checkHaz(true);const got=HAZ.filter(h=>m.haz[h.k]).length,tot=HAZ.filter(h=>!h.soon).length;
 return`<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><div class="k">HAZAÑAS</div><b>${got} / ${tot}</b></div><div class="small muted" style="margin:4px 0 6px">Para siempre: nunca se pierden.</div>
 <div class="hazg">${HAZ.map(h=>{const g=m.haz[h.k];return`<div class="haz ${g?'on':''}${h.soon?' soon':''}"><span class="hi">${h.soon?'🔒':h.ic}</span><b>${h.t}</b><small>${h.soon?h.d+' · llegará con el servidor':g?'Conseguida el '+g.d.split('-').reverse().join('/'):h.d}</small></div>`}).join('')}</div></div>`}
function resumenList(){const m=st0();const ks=Object.keys(m.wk).filter(k=>k!==wkK()&&m.wk[k].t>0).sort().reverse();
 return`<div class="card"><div class="k">RESUMEN DE LA SEMANA</div>${ks.length?ks.map(k=>`<button class="btn g" data-res="${k}" style="margin-top:6px;text-align:left">📊 ${fmtWk(k)} · ${m.wk[k].w} victorias · ${m.wk[k].g} goles</button>`).join(''):'<div class="small muted" style="margin-top:6px">El lunes aparecerá aquí el resumen de esta semana.</div>'}</div>`}
function misiones(){NAV='home';const m=st0();weekM();
 paint(`<div class="motto"><b>Misiones de Club</b><span>Hoy, esta semana y para siempre</span></div>${dayCard()}${weekCard(true)}${hazCard()}${resumenList()}<button class="btn g" id="mback">← Volver</button>`);
 const c=$('#wclaim');if(c)c.onclick=claimWeek;$('#mback').onclick=()=>home();app.querySelectorAll('[data-res]').forEach(b=>b.onclick=()=>resumen(b.dataset.res))}
window.misiones=misiones;

/* ---------- RESUMEN (presentación) ---------- */
function resumen(k){const m=st0(),w=m.wk[k];if(!w)return;m.resSeen=m.resSeen||{};m.resSeen[k]=1;save();
 const best=(()=>{const sc=Object.entries(w.sc||{}).map(([id,n])=>({p:BY[id],n,t:'goles'})),sv=Object.entries(w.svp||{}).map(([id,n])=>({p:BY[id],n:n*1.2,real:n,t:'paradas'}));const a=[...sc,...sv].filter(x=>x.p).sort((x,y)=>y.n-x.n)[0];return a})();
 const fl=L=>L.map(n=>(CO[n]||{}).f||'').join(' ');
 const tile=(v,t)=>`<div class="rt"><b>${v}</b><span>${t}</span></div>`;
 const ov=document.createElement('div');ov.className='lobby resumen';ov.innerHTML=`<div class="wrap" style="padding-top:max(18px,env(safe-area-inset-top))">
  <div class="k" style="text-align:center">RESUMEN DE LA SEMANA</div><h2 style="text-align:center;margin:4px 0 2px;font-family:Georgia,serif">${fmtWk(k)}</h2><div class="small muted" style="text-align:center">${esc(S.club||'Tu club')}</div>
  <div class="rgrid">${tile(w.w,'victorias')}${tile(w.l,'derrotas')}${tile(w.g,'goles')}${tile(w.sv,'paradas')}${tile(w.gold,'dorados')}${tile(w.t,'tandas')}</div>
  ${best?`<div class="card" style="display:flex;gap:12px;align-items:center"><div style="width:84px;flex:0 0 84px">${cardImg(best.p)}</div><div><div class="k">MEJOR FUTBOLISTA</div><b style="font-size:18px">${esc(best.p.ap)}</b><div class="small muted">«${esc(best.p.apodo)}» · ${best.t=='goles'?best.n+' goles':best.real+' paradas'}</div></div></div>`:''}
  <div class="card"><div class="k">PAÍSES DESCUBIERTOS · ${w.desc.length}</div><div style="font-size:22px;line-height:1.5;margin-top:4px">${w.desc.length?fl(w.desc):'<span class="small muted">Ninguno esta semana</span>'}</div></div>
  <div class="card"><div class="k">PAÍSES SELLADOS · ${w.sel.length}</div><div style="font-size:22px;line-height:1.5;margin-top:4px">${w.sel.length?fl(w.sel):'<span class="small muted">Ninguno esta semana</span>'}</div></div>
  <div class="card coach"><img src="assets/tito/avatar.webp" alt="Tito Pizarra"><div><div class="k">TITO PIZARRA</div><div style="font-size:14px;line-height:1.4;margin-top:3px">${w.w>w.l?'Semana de las buenas. No te acostumbres, que el lunes vuelve a empezar todo.':w.t?'Hemos perdido más de lo que hemos ganado. El lunes, a mi pizarra.':'Una semana sin chutar. El balón te echa de menos.'}</div></div></div>
  <button class="btn big" id="rclose">Seguir</button></div>`;
 document.body.appendChild(ov);ov.querySelector('#rclose').onclick=()=>ov.remove()}
window.resumenSemana=resumen;

/* ---------- INICIO: sustituye la tarjeta de retos por las misiones ---------- */
const css=document.createElement('style');css.textContent=`.hazg{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}.haz{border:1px solid var(--line);border-radius:10px;padding:8px;opacity:.45;display:flex;flex-direction:column;gap:2px}.haz.on{opacity:1;border-color:#d9b26a;background:rgba(217,178,106,.08)}.haz.soon{opacity:.35}.haz .hi{font-size:22px}.haz small{font-size:11.5px;color:var(--muted,#b9a98c)}
.resumen{overflow:auto}.rgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}.rt{background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:12px;padding:10px 4px;text-align:center}.rt b{display:block;font:900 28px Georgia,serif;color:var(--gold2)}.rt span{font-size:12px;opacity:.8}`;document.head.appendChild(css);
const _home=window.home;
window.home=function(){_home();try{if(NAV!=='home'||S.first)return;const cards=[...app.querySelectorAll('.card')];const rc=cards.find(c=>/RETOS DE HOY/.test(c.textContent));
  const w=weekM(),n=wDone(w),R=retosHoy(),dd=R.l.filter(x=>x.done).length;const pend=(n>=3&&(!w.claimed||(w.got||0)<MIS.wElecciones))||(n==5&&!w.extra);
  const lw=prevWk(),m=st0(),hasRes=m.wk[lw]&&m.wk[lw].t>0&&!(m.resSeen||{})[lw];
  const html=`${hasRes?`<button class="btn big" id="mres" style="background:linear-gradient(#ffd76a,#e0a92e);color:#231a05">📊 Tu resumen de la semana<br><small style="font-weight:600">${fmtWk(lw)}</small></button>`:''}
   <button class="card" id="mmis" style="width:100%;text-align:left;cursor:pointer"><div style="display:flex;justify-content:space-between;align-items:center"><div class="k">MISIONES DE CLUB</div><span class="muted">Ver ›</span></div>
   <div style="display:flex;justify-content:space-between;font-size:14px;margin-top:6px"><span>Hoy</span><b>${dd} / 3</b></div>${bar(dd,3)}
   <div style="display:flex;justify-content:space-between;font-size:14px;margin-top:8px"><span>Semana · 2 futbolistas nuevos con 3</span><b>${Math.min(n,5)} / 3</b></div>${bar(Math.min(3,n),3)}
   ${pend?'<div class="small" style="color:#ffd76a;margin-top:6px">🎁 Tienes una recompensa semanal por recoger</div>':''}</button>`;
  if(rc){rc.outerHTML=html}else{const w0=app.querySelector('.wrap');if(w0)w0.insertAdjacentHTML('beforeend',html)}
  const b=$('#mmis');if(b)b.onclick=misiones;const r=$('#mres');if(r)r.onclick=()=>resumen(lw);checkHaz(true)}catch(e){console.warn('misiones home',e)}};
try{home=window.home}catch(e){}
// el inicio ya se pintó antes de cargar este módulo: repintarlo con las misiones
try{if(typeof NAV!=='undefined'&&NAV==='home'&&!S.first&&!document.querySelector('.lobby,.modal,#match'))window.home()}catch(e){}
})();
