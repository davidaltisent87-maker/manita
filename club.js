/* =========================================================================
   MANITA · Mapa mundial, Mi Club y Tienda de Roberto Cambiazo (pack integral)
   Se carga después del script principal: sustituye nav(), pass(), packs() y rob()
   sin tocar progreso, historias ni mecánicas. Precios = propuesta inicial de prueba.
   ========================================================================= */
Object.assign(ECO,{carta:130,ojeador:100,ojeadorX:5,ojeadorUno:30});
const SHOP=[
 {k:'mundial',t:'Pasaporte Mundial',c:130,n:2,pick:0,reg:0,nuevo:0,d:'2 futbolistas distintos de todo el mundo.'},
 {k:'continental',t:'Rumbo Continental',c:210,n:2,pick:0,reg:1,nuevo:0,d:'2 futbolistas distintos del continente que elijas.'},
 {k:'triple',t:'Triple Destino',c:250,n:3,pick:1,reg:0,nuevo:0,d:'Roberto te enseña 3 futbolistas del mundo y te quedas 1.'},
 {k:'horizonte',t:'Nuevo Horizonte',c:300,n:1,pick:0,reg:0,nuevo:1,d:'1 futbolista de un país que nunca has descubierto.'},
 {k:'trio',t:'Trío Continental',c:330,n:3,pick:1,reg:1,nuevo:0,d:'3 futbolistas del continente que elijas; te quedas 1.'},
 {k:'quinteto',t:'Quinteto Mundial',c:350,n:5,pick:1,reg:0,nuevo:0,d:'5 futbolistas del mundo; te quedas 1.'},
 {k:'oro',t:'Pasaporte de Oro',c:420,n:1,pick:0,reg:1,nuevo:1,d:'1 futbolista de un país nunca descubierto, en el continente que elijas.'},
 {k:'cinco',t:'Cinco Fronteras',c:460,n:5,pick:1,reg:1,nuevo:0,d:'5 futbolistas del continente que elijas; te quedas 1.'}];
const RECIPES=[{k:'r3',t:'3 repetidos → 1 futbolista mundial',dup:3,f:0,give:'mundial1'},{k:'r5',t:'5 repetidos + 75 fichas → elige 1 de 3 mundiales',dup:5,f:75,give:'elige3'},{k:'r8',t:'8 repetidos + 130 fichas → 1 país nuevo garantizado',dup:8,f:130,give:'nuevo'}];
const discoveredC=()=>new Set(S.col.map(id=>BY[id]&&BY[id].nacs[0]).filter(Boolean));   // países descubiertos alguna vez (aunque ya no tengas la carta)
function poolFor(sb,reg){let p=PL.slice();if(sb.reg)p=p.filter(x=>cont(x)==reg);if(sb.nuevo){const d=discoveredC();p=p.filter(x=>!d.has(x.nacs[0]))}return p}
const dupCount=()=>owned().reduce((a,id)=>a+Math.max(0,S.own[id]-1),0);
function takeDups(n){const L=owned().filter(id=>S.own[id]>1).sort((a,b)=>S.own[b]-S.own[a]);const out=[];while(out.length<n){const id=L.find(i=>S.own[i]>1);if(id==null)break;S.own[id]--;out.push(id);L.sort((a,b)=>S.own[b]-S.own[a])}return out}

/* ---------- navegación: Inicio · Mi Club · Tienda · Pasaporte · Competir ---------- */
function nav(){const it=[['home','⚽','Inicio'],['squad','👥','Mi Club'],['packs','🛒','Tienda'],['pass','🌍','Pasaporte'],['compNav','⚔️','Cromoduelo']];return`<div class="nav">${it.map(([k,i,n])=>`<button data-nav="${k}" class="${NAV==k||(k=='squad'&&NAV=='ident')?'on':''}"><b>${i}</b>${n}</button>`).join('')}</div>`}
function paint(h){app.innerHTML=topBar()+`<div class="wrap">${h}</div>`+nav();app.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>({home,squad,packs,pass,compNav})[b.dataset.nav]());$('#mute').onclick=()=>{S.mute=!S.mute;save();$('#mute').textContent=S.mute?'🔇':'🔊'};window.scrollTo(0,0)}
function compNav(){if(window.cromoduelo)cromoduelo();else compPreview()}
function rob(){packs('inter')}

/* ---------- MI CLUB: pestañas Plantilla | Identidad ---------- */
const clubTabs=t=>`<div class="row" style="margin-bottom:10px"><button class="btn ${t=='pl'?'':'g'}" data-ct="pl">👥 Plantilla</button><button class="btn ${t=='id'?'':'g'}" data-ct="id">🎨 Identidad</button></div>`;
const _squad=squad;
squad=function(mode){_squad(mode);const w=app.querySelector('.wrap');if(w&&!mode){w.insertAdjacentHTML('afterbegin',clubTabs('pl'));w.querySelector('[data-ct="id"]').onclick=ident}};
const KITP={clasico:'Clásico',rayas:'Rayas',diagonal:'Diagonal'},AMBS={clasico:'Clásico',tambores:'Tambores'};
function stdD(){S.std=Object.assign({banner:'',estadio:'',aficion:'',c1:'#7a1c2c',c2:'#f3e6c4',c3:'#1f3a5a',sh:'#f3e6c4',goal:'#e9e5d7',pat:'clasico',amb:'clasico'},S.std||{});return S.std}
function kitSVG(c1,c2,pat){const id='k'+Math.random().toString(36).slice(2,7);const fill=pat=='rayas'?`url(#${id})`:pat=='diagonal'?`url(#${id})`:c1;
 const defs=pat=='rayas'?`<pattern id="${id}" width="22" height="10" patternUnits="userSpaceOnUse"><rect width="22" height="10" fill="${c1}"/><rect width="9" height="10" fill="${c2}"/></pattern>`:pat=='diagonal'?`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".48" stop-color="${c1}"/><stop offset=".48" stop-color="${c2}"/><stop offset=".6" stop-color="${c2}"/><stop offset=".6" stop-color="${c1}"/></linearGradient>`:'';
 return`<svg viewBox="0 0 120 120" width="110" height="110" aria-hidden="true"><defs>${defs}</defs><path d="M38 12 L24 18 L6 38 L20 52 L30 44 L30 108 L90 108 L90 44 L100 52 L114 38 L96 18 L82 12 Q60 26 38 12Z" fill="${fill}" stroke="${c2}" stroke-width="3" stroke-linejoin="round"/><path d="M48 14 Q60 22 72 14" fill="none" stroke="${c2}" stroke-width="4"/></svg>`}
function techniquesPanel(){const pct=(n,total)=>total?Math.round(n/total*100)+' %':'—';const L=S.log||[],shots=L.flatMap(m=>m.s||[]);
 const by=f=>{const r={gold:0,green:0,red:0,n:0};shots.filter(f).forEach(x=>{r[x[1]]++;r.n++});return r};const fmt=r=>r.n?`<span class="dG">${pct(r.gold,r.n)}</span> · <span class="dV">${pct(r.green,r.n)}</span> · <span class="dR">${pct(r.red,r.n)}</span> <span class="muted">(${r.n})</span>`:'<span class="muted">sin datos</span>';
 const first=by((x,i)=>i<30),last=by((x,i)=>i>=Math.max(30,shots.length-30)),dur=L.filter(m=>m.d>20&&m.d<3600),avg=dur.length?Math.round(dur.reduce((a,m)=>a+m.d,0)/dur.length):0;
 return `<div class="card"><div class="k">PRECISIÓN POR TÉCNICA</div><div class="small muted" style="margin:5px 0">Tus tiros en tandas terminadas desde esta actualización. No incluye entrenamiento. Dorado · verde · rojo.</div>${CORD.map(k=>{const r=(S.tech||{})[k]||{red:0,green:0,gold:0},n=(r.red||0)+(r.green||0)+(r.gold||0);return `<div style="padding:6px 0;border-top:1px solid var(--line)"><div style="display:flex;justify-content:space-between"><b>${FAM[k].ic} ${FAM[k].n}</b><span class="small muted">${n} tiros</span></div><div class="small"><span class="dG">Dorado ${pct(r.gold||0,n)}</span> · <span class="dV">Verde ${pct(r.green||0,n)}</span> · <span class="dR">Rojo ${pct(r.red||0,n)}</span></div></div>`}).join('')}</div>
 <div class="card"><div class="k">TU EVOLUCIÓN</div><div class="small" style="margin-top:6px">Contra un portero que te <b>frena</b> ▼: ${fmt(by(x=>x[2]=='f'))}</div><div class="small">Emparejamiento <b>neutro</b> =: ${fmt(by(x=>x[2]=='n'))}</div><div class="small">Contra un portero que te <b>favorece</b> ▲: ${fmt(by(x=>x[2]=='d'))}</div>
  <div class="small" style="margin-top:6px">Tus primeros 30 tiros: ${fmt(first)}</div><div class="small">Tus últimos 30 tiros: ${shots.length>30?fmt(last):'<span class="muted">aún no hay 60 tiros</span>'}</div>
  <div class="small" style="margin-top:6px">Duración media de una tanda: <b>${avg?Math.floor(avg/60)+' min '+String(avg%60).padStart(2,'0')+' s':'—'}</b> (${dur.length} tandas)</div>
  <button class="btn g" id="explog" style="margin-top:8px">📋 Copiar mis estadísticas (para analizar el equilibrio)</button><div class="small muted" style="margin-top:4px">Se guardan solo en este móvil. Sin nombres ni datos personales.</div></div>`}
function ident(){NAV='ident';const d=stdD();
 paint(`${clubTabs('id')}<div class="card"><div class="k">IDENTIDAD DEL CLUB</div>
  <label class="fld">Nombre del club<input id="i_club" maxlength="24" value="${esc(S.club||'')}"></label>
  <label class="fld">Nombre del estadio<input id="i_est" maxlength="28" value="${esc(d.estadio)}" placeholder="Estadio de ${esc(S.club||'tu club')}"></label>
  <label class="fld">Nombre de la afición<input id="i_af" maxlength="24" value="${esc(d.aficion)}" placeholder="Ej.: La Grada Roja"></label>
  <label class="fld">Pancarta (máx. 24, se ve cuando juegas en casa)<input id="i_ban" maxlength="24" value="${esc(d.banner)}" placeholder="¡Aquí no pasa nadie!"></label></div>
 <div class="card"><div class="k">EQUIPACIÓN</div><div style="display:flex;gap:10px;align-items:flex-end;justify-content:center;margin:6px 0"><div style="text-align:center"><img id="kv1" alt="Equipación local" style="height:190px;width:auto"><div class="small muted">Local</div></div><div style="text-align:center"><img id="kv2" alt="Equipación visitante" style="height:190px;width:auto"><div class="small muted">Visitante</div></div></div>
  <div class="row"><label class="fld c">Camiseta<input type="color" id="i_c1" value="${d.c1}"></label><label class="fld c">Detalles<input type="color" id="i_c2" value="${d.c2}"></label><label class="fld c">Pantalón<input type="color" id="i_sh" value="${d.sh}"></label></div>
  <div class="row"><label class="fld c">2.ª equipación<input type="color" id="i_c3" value="${d.c3}"></label><label class="fld c">Portería<input type="color" id="i_goal" value="${d.goal}"></label></div>
  <img id="kv3" alt="Tu portería" style="width:100%;aspect-ratio:16/6;object-fit:cover;object-position:50% 45%;border-radius:10px;margin-top:8px;background:#0b1a24">
  <div class="row" style="margin-top:6px">${Object.entries(KITP).map(([k,t])=>`<button class="btn ${d.pat==k?'':'g'}" data-pat="${k}" style="padding:8px">${t}</button>`).join('')}</div></div>
 <div class="card"><div class="k">AMBIENTE EN TU ESTADIO</div><div class="row" style="margin-top:6px">${Object.entries(AMBS).map(([k,t])=>`<button class="btn ${d.amb==k?'':'g'}" data-amb="${k}" style="padding:8px">${t}</button>`).join('')}<button class="btn g" disabled style="padding:8px">Cánticos<br><small>próximamente</small></button></div>
  <div class="small muted" style="margin-top:6px">Solo estética: nada de esto cambia la dificultad ni el resultado de un penalti. La camiseta del lanzador, su nombre y dorsal, y el color de los postes se ven así en el estadio. El portero genérico aún no tiene capas para recolorear.</div></div>
 <div class="card"><div class="k">VITRINA</div><div class="small">Tandas jugadas: <b>${S.tandas}</b> · Victorias: <b>${S.wins}</b> · Goles: <b>${S.stats.goals}</b> · Dorados: <b>${S.stats.gold}</b> · Paradas: <b>${S.stats.saves}</b> · Países sellados: <b>${Object.keys(S.sellos).length}</b></div><div class="small muted" style="margin-top:4px">Los trofeos de ligas y Copa Manita aparecerán aquí cuando abran las competiciones.</div></div>${techniquesPanel()}`);
 app.querySelector('[data-ct="pl"]').onclick=()=>squad();const ex=$('#explog');if(ex)ex.onclick=async()=>{const t=JSON.stringify({v:1,tech:S.tech||{},log:(S.log||[]).map(m=>({m:m.m,d:m.d,w:m.w,s:m.s}))});try{await navigator.clipboard.writeText(t);toast('Estadísticas copiadas')}catch(e){modal(`<h3>Tus estadísticas</h3><textarea style="width:100%;height:160px;font-size:11px">${esc(t)}</textarea><button class="btn" onclick="this.closest('.modal').remove()">Cerrar</button>`)}};
 const up=()=>{const c=v=>/^#[0-9a-f]{6}$/i.test(v)?v:null;const nm=$('#i_club').value.replace(/[<>"'`]/g,'').trim().slice(0,24);if(nm)S.club=nm;d.estadio=$('#i_est').value.replace(/[<>"'`]/g,'').trim().slice(0,28);d.aficion=$('#i_af').value.replace(/[<>"'`]/g,'').trim().slice(0,24);
  const b=cleanBanner($('#i_ban').value);if($('#i_ban').value.trim()&&!b)toast('Esa pancarta no está permitida');d.banner=b;d.c1=c($('#i_c1').value)||d.c1;d.c2=c($('#i_c2').value)||d.c2;d.c3=c($('#i_c3').value)||d.c3;d.sh=c($('#i_sh').value)||d.sh;d.goal=c($('#i_goal').value)||d.goal;save()};
 ['#i_club','#i_est','#i_af','#i_ban'].forEach(s=>$(s).onchange=()=>{up();toast('Guardado')});['#i_c1','#i_c2','#i_c3','#i_sh','#i_goal'].forEach(s=>$(s).onchange=()=>{up();ident()});
 if(window.kitURL){const k1=kitOf(d,false),k2=Object.assign(kitOf(d,false),{primary:d.c3});$('#kv1').src='assets/arena/striker.webp';$('#kv2').src='assets/arena/striker.webp';$('#kv3').src='assets/arena/stadium.webp';kitURL('striker',k1,(S.club||'MANITA').split(' ').slice(-1)[0],10).then(u=>{if(u&&$('#kv1'))$('#kv1').src=u});kitURL('striker',k2,(S.club||'MANITA').split(' ').slice(-1)[0],10).then(u=>{if(u&&$('#kv2'))$('#kv2').src=u});if(!/^#e9e5d7$/i.test(d.goal))kitURL('stadium',{goal:d.goal}).then(u=>{if(u&&$('#kv3'))$('#kv3').src=u})}
 app.querySelectorAll('[data-pat]').forEach(b=>b.onclick=()=>{up();d.pat=b.dataset.pat;save();ident()});app.querySelectorAll('[data-amb]').forEach(b=>b.onclick=()=>{up();d.amb=b.dataset.amb;save();ident()})}

/* ---------- TIENDA DE ROBERTO: Sobres | Intercambio | Ojeador ---------- */
let shopBusy=false;
function packs(tab){NAV='packs';tab=tab||'sob';const N=PL.length,col=S.col.length,dc=discoveredC().size,nd=dupCount();
 if(S.pend&&S.pend.ops&&tab=='sob')setTimeout(resumePend,50);
 const head=`<div class="card coach"><img src="assets/manolo/avatar.webp" alt="Roberto Cambiazo"><div><div class="k">ROBERTO CAMBIAZO</div><div style="font-size:14px;margin-top:3px">${tab=='sob'?'«Pase, presi. Todo con fichas, todo a la vista: le digo qué hay dentro antes de cobrar. Lo que no le digo es lo que gano yo.»':tab=='inter'?'«¿Repetidos? Démelos y le doy algo mejor. Fichas no, que el negocio es el negocio.»':'«Para eso tengo a Paul Vistazo. Lo que vea desde la grada se queda entre ustedes dos.»'}</div></div></div>
  <div class="row" style="margin-bottom:10px"><button class="btn ${tab=='sob'?'':'g'}" data-tb="sob">🎴 Sobres</button><button class="btn ${tab=='inter'?'':'g'}" data-tb="inter">🔁 Intercambio</button><button class="btn ${tab=='oje'?'':'g'}" data-tb="oje">🕵️ Ojeador</button></div>`;
 let body='';
 if(tab=='sob')body=`<div class="card"><div style="display:flex;justify-content:space-between"><span>Futbolistas descubiertos</span><b>${col} / ${N}</b></div><div style="display:flex;justify-content:space-between"><span>Países descubiertos</span><b>${dc} / ${N}</b></div><div class="small muted" style="margin-top:4px">Probabilidad igual para cada futbolista que cumpla las condiciones del sobre. Sin rarezas.</div></div>
  ${SHOP.map(x=>{const pool=x.reg?null:poolFor(x);const ok=x.reg?CORD.some(r=>poolFor(x,r).length>=x.n):pool.length>=x.n;return`<div class="card shopi"><div class="sbx">${x.pick?'✋':x.nuevo?'🧭':'🎴'}</div><div style="flex:1"><b>${x.t}</b><div class="small muted" style="margin:3px 0 8px">${x.d}${x.nuevo?' Puede no estar en tu once, pero su país será nuevo para ti.':''}</div>${ok?`<button class="btn" data-sb="${x.k}" style="padding:10px" ${S.fichas<x.c?'disabled':''}>${S.fichas<x.c?`Te faltan 🪙 ${x.c-S.fichas}`:`Ver · 🪙 ${x.c}`}</button>`:`<div class="small" style="color:#cdb98f">🔒 No quedan futbolistas suficientes para este sobre.</div>`}</div></div>`}).join('')}`;
 if(tab=='inter')body=`<div class="card"><div style="display:flex;justify-content:space-between"><span>Repetidos disponibles</span><b>${nd}</b></div><div class="small muted" style="margin-top:4px">Solo se usan copias repetidas: nunca tu última copia ni tus sellos. Roberto ya no paga fichas por cartas.</div></div>
  ${RECIPES.map(r=>{const okP=r.give=='nuevo'?poolFor({nuevo:1}).length>0:PL.length>0;return`<div class="card shopi"><div class="sbx">🔁</div><div style="flex:1"><b>${r.t}</b><div class="small muted" style="margin:3px 0 8px">${r.give=='nuevo'?'Futbolista de un país que nunca has descubierto.':r.give=='elige3'?'Te enseña 3 y te quedas 1.':'Un futbolista al azar de todo el mundo.'}</div>${!okP?'<div class="small" style="color:#cdb98f">🔒 No quedan países nuevos.</div>':`<button class="btn" data-rc="${r.k}" style="padding:10px" ${nd<r.dup||S.fichas<r.f?'disabled':''}>${nd<r.dup?`Necesitas ${r.dup} repetidos (tienes ${nd})`:S.fichas<r.f?`Te faltan 🪙 ${r.f-S.fichas}`:'Intercambiar'}</button>`}</div></div>`}).join('')}`;
 if(tab=='oje')body=PAUL.teaser();
 paint(head+body);
 app.querySelectorAll('[data-tb]').forEach(b=>b.onclick=()=>packs(b.dataset.tb));
 app.querySelectorAll('[data-sb]').forEach(b=>b.onclick=()=>shopConfirm(SHOP.find(x=>x.k==b.dataset.sb)));
 app.querySelectorAll('[data-rc]').forEach(b=>b.onclick=()=>recipe(RECIPES.find(x=>x.k==b.dataset.rc)))}
function regionPick(sb){return new Promise(res=>{const m=modal(`<h3>¿Qué continente?</h3><div class="grid" style="grid-template-columns:1fr">${CORD.map(r=>{const n=poolFor(sb,r).length;return`<button class="btn ${n>=sb.n?'g':''}" data-r="${r}" ${n<sb.n?'disabled':''} style="text-align:left">${CF[r]} ${CN[r]} <small class="muted">· ${FAM[r].n} · ${n} posibles${n<sb.n?' (no alcanza)':''}</small></button>`}).join('')}</div><button class="btn g" id="n" style="margin-top:8px">Cancelar</button>`);m.querySelector('#n').onclick=()=>{m.remove();res(null)};m.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{m.remove();res(b.dataset.r)})})}
async function shopConfirm(sb){if(shopBusy)return;let reg=null;if(sb.reg){reg=await regionPick(sb);if(!reg)return}const pool=poolFor(sb,reg);if(pool.length<sb.n){toast('No hay futbolistas suficientes');return}
 const m=modal(`<img src="assets/manolo/oferta.webp" alt="Roberto" style="width:100px;border-radius:12px"><h3>${sb.t}</h3><div class="card" style="text-align:left;font-size:14px">
  <div style="display:flex;justify-content:space-between"><span>Contenido</span><b>${sb.pick?`te quedas 1 de ${sb.n}`:sb.n+' futbolista'+(sb.n>1?'s':'')}</b></div>
  <div style="display:flex;justify-content:space-between"><span>Alcance</span><b>${reg?CF[reg]+' '+CN[reg]:'Todo el mundo'}</b></div>
  <div style="display:flex;justify-content:space-between"><span>Candidatos posibles</span><b>${pool.length}</b></div>
  <div style="display:flex;justify-content:space-between"><span>Garantía</span><b>${sb.nuevo?'país nuevo para ti':sb.n>1?'todos distintos':'—'}</b></div>
  <div style="display:flex;justify-content:space-between"><span>¿Puede salir repetido?</span><b>${sb.nuevo?'No':'Sí'}</b></div>
  <div style="display:flex;justify-content:space-between;border-top:1px solid #2a3a2e;margin-top:6px;padding-top:6px"><span>Precio</span><b>🪙 ${sb.c}</b></div>
  <div style="display:flex;justify-content:space-between"><span>Saldo después</span><b>🪙 ${nf(S.fichas-sb.c)}</b></div></div>
  <button class="btn" id="y">Comprar · 🪙 ${sb.c}</button><button class="btn g" id="n" style="margin-top:8px">Mejor no</button>`);
 m.querySelector('#n').onclick=()=>m.remove();m.querySelector('#y').onclick=()=>{m.remove();shopBuy(sb,reg)}}
async function shopBuy(sb,reg){if(shopBusy)return;if(S.pend&&S.pend.ops){toast('Primero elige tu futbolista pendiente');return resumePend()}if(S.fichas<sb.c)return toast('No tienes fichas suficientes');const pool=poolFor(sb,reg);if(pool.length<sb.n)return toast('No hay futbolistas suficientes');shopBusy=true;try{
 const ops=shuffle(pool).slice(0,sb.n);S.fichas-=sb.c;
 if(sb.pick){S.pend={k:sb.k,t:sb.t,ops:ops.map(p=>p.id)};save();await resumePend();return}   // elección pendiente guardada: si se cierra la app, sigue aquí
 const items=ops.map(p=>({p,isNew:addCard(p.id)}));save();await openAnim(items,{key:sb.nuevo?'pasaporte':'manita',title:sb.t,sub:items.length+(items.length>1?' futbolistas':' futbolista')})}finally{shopBusy=false}packs()}
async function resumePend(){const P=S.pend;if(!P||!P.ops||$('.modal.pend'))return;const ops=P.ops.map(id=>BY[id]).filter(Boolean);
 const ch=await new Promise(res=>{const m=modal(`<img src="assets/manolo/oferta.webp" alt="Roberto" style="width:90px;border-radius:12px"><h3>${esc(P.t)}: elige uno</h3><p class="small">«Ya está pagado. Elija con calma: el que no elija se queda conmigo.»</p><div class="grid">${ops.map(p=>`<button class="pc" data-c="${p.id}">${cardImg(p)}${esc(p.ap)}<br><span class="muted">${FAM[cont(p)].ic} ${FAM[cont(p)].n} · ${S.col.includes(p.id)?'repetido':'<b style="color:#8fe0ae">nuevo</b>'}</span></button>`).join('')}</div>`);m.classList.add('pend');m.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{m.remove();res(BY[+b.dataset.c])})});
 S.pend=null;const isNew=addCard(ch.id);save();await openAnim([{p:ch,isNew}],{key:'pasaporte',title:P.t,sub:'1 futbolista'});if(NAV=='packs')packs()}
async function recipe(r){if(shopBusy||$('.modal.rcp'))return;if(S.pend&&S.pend.ops){toast('Primero elige tu futbolista pendiente');return resumePend()}const nd=dupCount();if(nd<r.dup||S.fichas<r.f)return;
 const m=modal(`<h3>¿Intercambiar?</h3><p>${esc(r.t)}</p><p class="small muted">Entregas ${r.dup} copias repetidas${r.f?` y 🪙 ${r.f}`:''}. Te quedas al menos una copia de cada futbolista y todos tus sellos.</p><button class="btn" id="y">Sí, intercambiar</button><button class="btn g" id="n" style="margin-top:8px">No</button>`);m.classList.add('rcp');
 m.querySelector('#n').onclick=()=>m.remove();m.querySelector('#y').onclick=async()=>{m.remove();if(shopBusy||S.pend&&S.pend.ops||dupCount()<r.dup||S.fichas<r.f)return;
  if(r.give=='nuevo'&&!poolFor({nuevo:1}).length)return toast('No quedan países nuevos');
  takeDups(r.dup);S.fichas-=r.f;
  if(r.give=='elige3'){S.pend={k:'r5',t:'Intercambio de Roberto',ops:shuffle(PL).slice(0,3).map(p=>p.id)};save();await resumePend();return packs('inter')}
  const p=r.give=='nuevo'?pick(poolFor({nuevo:1})):pick(PL);const isNew=addCard(p.id);save();await openAnim([{p,isNew}],{key:'jornada',title:'Intercambio de Roberto',sub:'1 futbolista'});packs('inter')}}

/* ---------- PASAPORTE: mapa mundial ---------- */
const W2=window.M2W||{sh:[],iso:{}};
const ISO_P={};PL.forEach(p=>{const c=(W2.iso[p.cid]||'').replace('GB-ENG','GB');if(c)(ISO_P[c]=ISO_P[c]||[]).push(p)});
const REGS=['África','Europa','Asia','América','Oceanía'];const BASE=new Set(Object.values(W2.base||{}).flat());
let BB=null;function bboxes(){if(BB)return BB;BB={};for(const s of W2.sh){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const nums=(s[3]||'').match(/-?\d+(\.\d+)?/g)||[];for(let i=0;i+1<nums.length;i+=2){const x=+nums[i],y=+nums[i+1];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}if(s[4]){x0=Math.min(x0,s[4][0]-4);x1=Math.max(x1,s[4][0]+4);y0=Math.min(y0,s[4][1]-4);y1=Math.max(y1,s[4][1]+4)}BB[s[0]]=[x0,y0,x1,y1]}return BB}
function cState(code){const ps=ISO_P[code];if(!ps)return'none';if(ps.some(p=>S.sellos[p.nacs[0]]))return'seal';if(ps.some(p=>S.col.includes(p.id)))return'disc';return'pub'}
const ST_TXT={seal:'Conquistado',disc:'Descubierto, sin sello',pub:'Por descubrir',none:'Sin cromo todavía'};
let PREG=null,PSEL=null,PFIL='all';
function pass(){NAV='pass';const st={seal:0,disc:0,pub:0,none:0};W2.sh.forEach(s=>{const k=cState(s[0]);if(k!='none'||BASE.has(s[0]))st[k]++});const pubN=Object.keys(ISO_P).length,base=BASE.size||W2.sh.length,pubBase=Object.keys(ISO_P).filter(c=>BASE.has(c)).length;
 const bb=bboxes();let vb=[0,0,1000,410];const fitB=(b,pad)=>{let[x0,y0,x1,y1]=b;const w=Math.max(x1-x0,60)+pad*2,h=Math.max(y1-y0,40)+pad*2,cx=(x0+x1)/2,cy=(y0+y1)/2;let W=w,H=h;if(W/H>1000/410)H=W*410/1000;else W=H*1000/410;return[cx-W/2,cy-H/2,W,H]};
 if(PSEL&&bb[PSEL])vb=fitB(bb[PSEL],40);else if(PREG){const cs=W2.sh.filter(s=>s[2]==PREG&&BASE.has(s[0])).map(s=>bb[s[0]]).filter(b=>b[0]<1e8);const cx=cs.map(b=>(b[0]+b[2])/2).sort((a,b)=>a-b),cy=cs.map(b=>(b[1]+b[3])/2).sort((a,b)=>a-b);const q=(a,f)=>a[Math.min(a.length-1,Math.max(0,Math.round(f*(a.length-1))))];vb=fitB([q(cx,.04),q(cy,.04),q(cx,.96),q(cy,.96)],22)}
 const sw=(vb[2]/1000)*.6;
 const fOK=k=>PFIL=='all'||PFIL==k;const paths=W2.sh.map(s=>{const k=cState(s[0]);const dm=fOK(k)?'':' dim';return(s[3]?`<path d="${s[3]}" class="mp ${k}${dm}${PSEL==s[0]?' sel':''}" data-c="${s[0]}" style="stroke-width:${sw}"/>`:'')+(s[4]?`<circle cx="${s[4][0]}" cy="${s[4][1]}" r="${Math.max(2.2,vb[2]/220)}" class="mp ${k}${dm}${PSEL==s[0]?' sel':''}" data-c="${s[0]}" style="stroke-width:${sw}"/>`:'')}).join('');
 const sel=PSEL&&W2.sh.find(s=>s[0]==PSEL);let selBox='';
 if(sel){const k=cState(sel[0]),ps=ISO_P[sel[0]]||[];const sl=ps.map(p=>S.sellos[p.nacs[0]]).find(Boolean);
  selBox=`<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">${ps[0]?(CO[ps[0].nacs[0]]||{}).f||'':''} ${esc(sel[1])}</b><span class="tag ${k}">${ST_TXT[k]}</span></div>
   ${ps.map(p=>`<div class="who" style="margin-top:8px">${S.col.includes(p.id)?`<img src="${p.card}" alt="">`:'<div class="unk">?</div>'}<div><b>${S.col.includes(p.id)?esc(p.ap):'Futbolista por descubrir'}</b><div class="muted small">${S.col.includes(p.id)?`${esc(p.apodo)} · ${p.pos=='POR'?'Portero':'Lanzador'} · ${FAM[cont(p)].ic} ${FAM[cont(p)].n}`:'Sale en sobres. «Nuevo Horizonte» te garantiza un país nuevo.'}</div></div></div>`).join('')||'<div class="small muted" style="margin-top:6px">Este país aún no tiene futbolista publicado. Llegará en futuras ediciones del álbum.</div>'}
   <div class="small" style="margin-top:8px">${k=='seal'&&sl?`🛂 Sellado el ${esc(sl.d)} por ${esc((BY[sl.p]||{}).ap||'')}.`:k=='disc'?'Para sellarlo: marca un gol con ese lanzador (o para un penalti con ese portero) en una tanda. Cuenta aunque pierdas.':k=='pub'?'Primero tienes que conseguir a su futbolista.':''}</div>
   <div class="row" style="margin-top:8px">${k=='disc'?'<button class="btn" id="tosq">Alinearlo</button>':''}${k=='pub'?'<button class="btn" id="toshop">Ir a la tienda</button>':''}<button class="btn g" id="unsel">Ver región</button></div></div>`}
 const lf=PFIL=='all'?'disc':PFIL;const pend=Object.keys(ISO_P).filter(c=>cState(c)==lf&&(!PREG||(W2.sh.find(s=>s[0]==c)||[])[2]==PREG)).map(c=>W2.sh.find(s=>s[0]==c)).filter(Boolean).sort((a,b)=>a[1].localeCompare(b[1],'es'));
 const sealBase=W2.sh.filter(x=>BASE.has(x[0])&&cState(x[0])=='seal').length;
 paint(`<div class="card"><div class="k">PASAPORTE MUNDIAL</div><div style="font:italic 700 17px Georgia,serif;color:#f5e6c4;margin-top:4px">Un gol, un país. Conquista el mundo a penaltis.</div><div class="small" style="margin-top:4px;color:#e2c48a">📖 Cada país que sellas desbloquea la historia completa de su futbolista.</div>
  <div class="row" style="gap:8px;margin-top:6px"><div style="flex:1"><div class="small muted">Del catálogo disponible</div><b style="font-size:24px">${Math.round(st.seal/pubN*100)} %</b><div class="small">${st.seal} de ${pubN} países con cromo</div><div class="prog" style="margin-top:4px"><i style="width:${st.seal/pubN*100}%"></i></div></div>
   <div style="flex:1"><div class="small muted">Del mundo</div><b style="font-size:24px">${Math.round(sealBase/base*100)} %</b><div class="small">${sealBase} de ${base} países</div><div class="prog" style="margin-top:4px"><i style="width:${sealBase/base*100}%"></i></div></div></div>
  <div class="small muted" style="margin-top:6px">Te faltan <b>${pubN-st.seal}</b> países con cromo. ${base-pubBase} países del mundo aún no tienen futbolista (rayados). Inglaterra cuenta como sello especial.</div></div>
 <div class="row chips" style="flex-wrap:wrap;gap:6px;margin-bottom:6px">${[['all','Todos'],['seal','🟨 Conquistados '+st.seal],['disc','🟦 Por sellar '+st.disc],['pub','⬜ Sin descubrir '+st.pub]].map(([k,t])=>`<button class="btn ${PFIL==k?'':'g'} chip2" data-fl="${k}">${t}</button>`).join('')}</div>
 <div class="row chips" style="flex-wrap:wrap;gap:6px;margin-bottom:6px"><button class="btn ${!PREG&&!PSEL?'':'g'} chip2" data-rg="">🌍 Mundo</button>${REGS.map(r=>`<button class="btn ${PREG==r&&!PSEL?'':'g'} chip2" data-rg="${r}">${r}</button>`).join('')}</div>
 <input id="psrch" placeholder="Buscar país…" style="width:100%;padding:10px;border-radius:10px;border:1px solid #3a4a3e;background:#0f1a13;color:#fff;font-size:16px;margin-bottom:6px">
 <div class="mapbox"><svg viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet"><defs><pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#26302a"/><rect width="1.4" height="4" fill="#3a463e"/></pattern></defs><rect x="-500" y="-500" width="2000" height="1500" fill="#0b1a24"/>${paths}</svg></div>
 <div class="legend2"><span><i class="seal"></i>Conquistado ${st.seal}</span><span><i class="disc"></i>Descubierto ${st.disc}</span><span><i class="pub"></i>Por descubrir ${st.pub}</span><span><i class="none"></i>Sin cromo ${st.none}</span></div>
 ${selBox}
 ${pend.length?`<div class="card"><div class="k">${{disc:'PENDIENTES DE SELLAR',seal:'CONQUISTADOS',pub:'SIN DESCUBRIR'}[lf]}${PREG?' · '+PREG.toUpperCase():''} (${pend.length})</div><div class="chips2">${pend.map(s=>`<button class="btn g" data-go="${s[0]}">${esc(s[1])}</button>`).join('')}</div></div>`:''}
 <div class="small muted" style="text-align:center;margin:6px 0 12px">Cartografía de juego (Natural Earth 1:50m), no una afirmación política.</div>`);
 app.querySelectorAll('[data-fl]').forEach(b=>b.onclick=()=>{PFIL=b.dataset.fl;pass()});
 app.querySelectorAll('[data-rg]').forEach(b=>b.onclick=()=>{PREG=b.dataset.rg||null;PSEL=null;pass()});
 app.querySelectorAll('.mapbox .mp').forEach(e=>e.addEventListener('click',()=>{PSEL=e.dataset.c;const s=W2.sh.find(x=>x[0]==PSEL);if(s)PREG=s[2];pass()}));
 app.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{PSEL=b.dataset.go;pass()});
 const q=$('#psrch');q.onchange=()=>{const t=q.value.trim().toLowerCase();if(!t)return;const s=W2.sh.find(x=>x[1].toLowerCase().startsWith(t))||W2.sh.find(x=>x[1].toLowerCase().includes(t));if(s){PSEL=s[0];PREG=s[2];pass()}else toast('No encuentro ese país')};
 const u=$('#unsel');if(u)u.onclick=()=>{PSEL=null;pass()};const ts=$('#tosq');if(ts)ts.onclick=()=>{const p=(ISO_P[PSEL]||[]).find(x=>S.col.includes(x.id)&&S.own[x.id]>0)||(ISO_P[PSEL]||[]).find(x=>S.col.includes(x.id));if(p&&S.own[p.id]>0)detail(p.id);else{toast('Ya no tienes su carta: consíguela otra vez en la Tienda');packs()}};const tp=$('#toshop');if(tp)tp.onclick=()=>packs()}

/* ---------- ambiente «Tambores» en tu estadio (solo sonido) ---------- */
let DRM=null;
function drums(on){clearInterval(DRM);DRM=null;if(!on)return;DRM=setInterval(()=>{if(!$('#match')||S.mute){clearInterval(DRM);return}try{const c=ac();if(!c)return;const t=c.currentTime;[0,.18].forEach((d,i)=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(i?110:150,t+d);o.frequency.exponentialRampToValueAtTime(50,t+d+.25);g.gain.setValueAtTime(.16,t+d);g.gain.exponentialRampToValueAtTime(.001,t+d+.28);o.connect(g);g.connect(c.destination);o.start(t+d);o.stop(t+d+.3)})}catch(e){}},1200)}
