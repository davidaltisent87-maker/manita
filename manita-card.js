/* Capa HTML para conservar la imagen original. Usar dentro de tarjetas y sobres. */
(function(global){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const regions={'Europa':'EUR','América':'AME','África':'AFR','Asia':'ASI','Oceanía':'OCE'};
 const get=id=>global.MANITA_STATS[id]||null;
 function render(p,opts={}){
  const m=get(p.id),src=opts.src||((opts.basePath||'')+(p.card||m?.cartaOriginal||'')); 
  if(!m)return '<img loading="lazy" src="'+esc(src)+'" alt="'+esc(p.ap||p.nombre||'')+'">';
  const keeper=m.rol==='portero',a=m.atributos;
  const stats=keeper?[['PAR',m.paradonPct.toLocaleString('es-ES')+'%','Probabilidad propuesta de paradón al acertar el lado de un tiro dorado'],['FRE',regions[m.frena],'Frena a '+m.frena],['SUF',regions[m.sufre],'Sufre contra '+m.sufre]]:[['PRE',a.PRE,'Precisión: amplitud válida'],['TEM',a.TEM,'Temple: ventana dorada'],['CON',a.CON,'Control: tiempo de recorrido']];
  return '<span class="mc-rated" role="group" aria-label="'+esc(m.nombre+', media '+m.media)+'"><img loading="lazy" decoding="async" src="'+esc(src)+'" alt="'+esc(m.nombre)+'"><span class="mc-rating">'+m.media+'</span><span class="mc-attrs">'+stats.map(s=>'<span class="mc-stat" title="'+esc(s[2])+'"><b>'+esc(s[1])+'</b><small>'+esc(s[0])+'</small></span>').join('')+'</span></span>';
 }
 global.MANITA_CARD={render,get};
})(window);
