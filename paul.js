/* PAUL VISTAZO · personaje de MANITA
   Este módulo es sólo interfaz. No cobra fichas ni otorga permisos.
   El servidor de competiciones deberá comprobar la suscripción y devolver un
   informe autorizado de datos reales ANTES de invocar showPurchasedReport().
   No se deben generar estadísticas aleatorias para llenar un informe.
*/
window.PAUL=(()=>{
 const portrait='assets/paul/paul-vistazo.webp';
 const e=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const num=n=>Number.isSafeInteger(n)&&n>=0;
 const prices=Object.freeze({single:30,bundle:100,bundleGames:5});
 const quotes={
  intro:['Presi, no adivino el futuro. Observo lo que otros repiten.','He venido con la libreta. El rival, espero que con alguna idea.','He visto sus partidos. Usted ha pagado por el resumen, no por el sufrimiento.','El informe es suyo. La decisión también.'],
  purchase:['Buen fichaje, presi. Y sin tener que aguantarme en el vestuario.','Pagar por pensar antes de chutar. Una costumbre poco extendida.','Traigo datos. Las excusas son cosa suya.'],
  expired:['Se acabaron mis servicios. Vuelve usted a jugar por intuición. Muchísima suerte.','Hasta aquí llega mi contrato. Espero que recuerde algo de lo que le dije.','Me retiro a la grada. Puedo sufrir gratis, pero asesorar no.'],
  insufficient:['Soy ojeador, presi. Si quisiera un vidente, tendría que pagar bastante más.','Con tan pocos tiros, esto es una pista, no una tesis doctoral.','No tengo datos suficientes. Prefiero llevarle la contraria a venderle humo.'],
  balanced:['Reparte bastante los tiros. Qué manía con ponernos las cosas difíciles.','No veo un lado claro. Parece que el rival también piensa.','Tiene varios recursos. No todo el mundo facilita mi trabajo.'],
  shooter:['Tiene querencia por {lado}. Si sigue así, le van a cobrar alquiler.','Su dirección favorita es {lado}. Un hombre de costumbres, presi.','{Lado} aparece mucho en mi libreta. No significa que vaya a repetir, pero tome nota.'],
  keeper:['Su portero suele elegir {lado}. A ver si hoy estrena el resto de la portería.','El portero se inclina por {lado}. Cuanto menos se lo facilitemos, mejor.','{Lado} es su zona más repetida. Yo no le mandaría una invitación.'],
  alignment:['Buena alineación. No es la que habría hecho yo, pero buena.','Me paga para que le aconseje y después hace lo que quiere. Un negocio espectacular.','Menos mal que no cobro por victoria.']
 };
 function pickQuote(type,key=''){const a=quotes[type]||quotes.intro;let h=2166136261;for(const c of String(key)+'|'+type)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return a[h%a.length]}
 function pattern(o){
  if(!o||!num(o.left)||!num(o.center)||!num(o.right))return null;
  const total=o.left+o.center+o.right;if(!Number.isSafeInteger(total)||total<10)return null;
  const a=[['la izquierda',o.left],['el centro',o.center],['la derecha',o.right]].sort((x,y)=>y[1]-x[1]);
  if(a[0][1]/total<.5||(a[0][1]-a[1][1])/total<.15)return {total,clear:false};
  return {total,clear:true,side:a[0][0]};
 }
 function analysis(r){
  return [['shooter','Lanzador',r.shots],['keeper','Portero',r.dives]].map(([type,label,data])=>{
   const p=pattern(data),k=r.matchId+'|'+type,t=p?.clear?type:p?'balanced':'insufficient';
   const line=pickQuote(t,k).replaceAll('{lado}',p?.side||'').replaceAll('{Lado}',p?.side?p.side.charAt(0).toUpperCase()+p.side.slice(1):'');
   const advice=!p?'Sin muestra mínima (10 acciones); no sacar conclusiones.'
   :!p.clear?'No hay una preferencia clara. Varía tus decisiones.'
   :type==='shooter'?'Si no tienes otra lectura, considera cubrir '+p.side+'; no es una certeza.'
   :'Si tu técnica te permite elegir libremente, considera otro lado; el rival puede cambiar.';
   return {label,line,advice}
  });
 }
 const comment=(event,key)=>pickQuote(event,key);

 const teaser=()=>`<div class="card shopi"><div class="sbx" aria-hidden="true">🕵️</div><div style="flex:1"><b>PAUL VISTAZO · Ojeador</b><div class="small muted" style="margin:5px 0">Informe confidencial antes de alinear: última convocatoria real del rival y estadísticas de sus penaltis. Descubre sus tendencias, nunca su próxima decisión.</div><div class="row" style="margin-top:8px"><div class="card" style="flex:1;padding:9px"><b>1 partido</b><div>🪙 ${prices.single}</div></div><div class="card" style="flex:1;padding:9px"><b>5 partidos</b><div>🪙 ${prices.bundle}</div><span class="small muted">20 por partido</span></div></div><div class="small" style="color:#cdb98f;margin-top:6px">🔒 Próximamente con las competiciones online. Aún no se cobra ninguna ficha.</div></div></div>`;
 function stats(label,o){
  if(!o||!num(o.left)||!num(o.center)||!num(o.right))return `<div class="small muted">${e(label)}: sin datos suficientes.</div>`;
  const total=o.left+o.center+o.right;if(!total)return `<div class="small muted">${e(label)}: sin muestra.</div>`;
  const bar=(n,color)=>`<div style="width:${n/total*100}%;background:${color};height:8px"></div>`;
  return `<div style="margin-top:12px"><div style="display:flex;justify-content:space-between"><b>${e(label)}</b><span class="small muted">${total} acciones</span></div><div style="display:flex;border-radius:4px;overflow:hidden;margin:6px 0">${bar(o.left,'#e7c27a')}${bar(o.center,'#ac9474')}${bar(o.right,'#84564d')}</div><div style="display:flex;justify-content:space-between;gap:4px;font-size:12px"><span>Izq. ${Math.round(o.left/total*100)}%</span><span>Centro ${Math.round(o.center/total*100)}%</span><span>Der. ${Math.round(o.right/total*100)}%</span></div></div>`
 }
 function valid(r){
  return !!(r&&typeof r.rival==='string'&&r.rival.trim()&&typeof r.matchId==='string'&&r.matchId&&typeof r.asOf==='string'&&!Number.isNaN(Date.parse(r.asOf))&&num(r.remainingGames)&&r.remainingGames<=5);
 }
 function showPurchasedReport(r){
  if(!valid(r))return false;
  const prev=document.querySelector('.paul-report');if(prev)prev.remove();
  const ov=document.createElement('div');ov.className='modal paul-report';
  const date=new Date(r.asOf).toLocaleDateString('es-ES');
  const lineup=Array.isArray(r.lineup)&&r.lineup.length===6&&r.lineup.every(p=>p&&typeof p.name==='string')?`<ol style="text-align:left;padding-left:22px;margin:6px 0">${r.lineup.map((p,i)=>`<li>${e(p.name)}${i===5?' · Portero':''}</li>`).join('')}</ol>`:'<div class="small muted">No hay una convocatoria registrada.</div>';
  ov.innerHTML=`<div class="dlg" style="max-height:90svh;overflow:auto;text-align:left"><img src="${portrait}" alt="Paul Vistazo, ojeador de MANITA" style="width:100%;max-height:29svh;object-fit:cover;object-position:50% 30%;border-radius:12px"><div class="k" style="margin-top:12px">PAUL VISTAZO · CONFIDENCIAL</div><h3 style="margin:5px 0">Informe de ${e(r.rival)}</h3><div class="small muted">Actualizado: ${e(date)} · Quedan ${r.remainingGames} partidos</div><p style="font-style:italic;color:#e7c27a">«${e(pickQuote('intro',r.matchId))}»</p><div class="card"><div class="k">ÚLTIMA CONVOCATORIA REGISTRADA</div>${lineup}${stats('Lanzamientos del rival',r.shots)}${stats('Direcciones de su portero',r.dives)}</div><div class="card" style="margin-top:10px"><div class="k">EL VISTAZO DE PAUL</div>${analysis(r).map(a=>`<div style="margin-top:9px"><b>${e(a.label)}</b><p style="font-style:italic;color:#e7c27a;margin:5px 0">«${e(a.line)}»</p><div class="small muted">${e(a.advice)}</div></div>`).join('')}</div><p class="small muted">Estas son tendencias históricas, no una predicción. Nunca se muestran decisiones secretas ni cambios del partido actual.</p><button class="btn" type="button" data-paul-close>Preparar mi alineación</button></div>`;
  ov.querySelector('[data-paul-close]').onclick=()=>ov.remove();document.body.appendChild(ov);return true;
 }
 return Object.freeze({portrait,prices,teaser,showPurchasedReport,comment,analysis});
})();
