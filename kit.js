/* MANITA: recoloración cosmética, sin resultados ni lógica de partido.
   El sprite fuente no se modifica; se pinta una nueva capa RGBA y se devuelve canvas.
   Las máscaras vectoriales coinciden únicamente con sus archivos fuente. */
(function(global){
 const clamp=(n,lo=0,hi=255)=>Math.max(lo,Math.min(hi,n));
 const cache=new Map();
 function hex(s,fallback='#702c45'){const t=/^#[0-9a-f]{6}$/i.test(s||'')?s:fallback;return [1,3,5].map(i=>parseInt(t.slice(i,i+2),16))}
 function image(src){if(!cache.has(src))cache.set(src,new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src}));return cache.get(src)}
 function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
 function mask(w,h,path){const c=canvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});if(path){ctx.fillStyle='#fff';ctx.fill(new Path2D(path))}return ctx.getImageData(0,0,w,h).data}
 function luminance(r,g,b){return .2126*r+.7152*g+.0722*b}
 function shaded(target,r,g,b,ref,amount){const y=luminance(r,g,b),delta=y-ref;const lum=luminance(...target);
   // Map lighting contrast, including white kits; keep folds and specular highlights.
   const brightness=(delta<0?delta*(.38+lum/180):delta*(.69+(255-lum)/340));
   return target.map((v,i)=>clamp(v+brightness+( [r,g,b][i]-y)*.10*amount));}
 function trimColor(r,g,b){return r>g*1.05&&g>r*.53&&g>b*1.28&&r>62}
 async function render(src,definition,settings={}){
  const original=await image(src),{width:w,height:h}=definition;
  if(original.naturalWidth!==w||original.naturalHeight!==h)throw new Error('Máscara no corresponde al recurso: '+src);
  const c=canvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(original,0,0);const im=ctx.getImageData(0,0,w,h),a=im.data;
  const primary=hex(settings.primary),secondary=hex(settings.secondary,'#e7c585'),short=hex(settings.shorts,'#e9dfc4'),goal=hex(settings.goal,'#e9e5d7');
  const mode=settings.pattern||'solid';
  const ms={};for(const k of ['goal','shirt','torso','shorts','socks'])if(definition[k])ms[k]=mask(w,h,definition[k]);
  for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;let r=a[i],g=a[i+1],b=a[i+2],x=(i/4)%w,y=Math.floor(i/4/w),m=0,target=null,ref=45,amount=1;
   if(ms.goal?.[i+3]){m=ms.goal[i+3]/255;target=goal;ref=185;amount=.5;if(settings.goal==null||settings.goal.toLowerCase()==='#e9e5d7')continue}
   else if(ms.shirt?.[i+3]){m=ms.shirt[i+3]/255;target=primary;ref=40;
    const trim=trimColor(r,g,b);if(trim){target=secondary;ref=120;}else if(ms.torso?.[i+3]&&mode!=='solid'){
      const stripe=mode==='stripes'?(Math.floor((x+w*.05)/(w*.12))%2===0):Math.abs((x-w*.5)-(y-h*.28)*.7)<w*.085;
      if(stripe)target=secondary;
    }
   } else if(ms.shorts?.[i+3]&&settings.shorts){m=ms.shorts[i+3]/255;target=short;ref=155}
   else if(ms.socks?.[i+3]){m=ms.socks[i+3]/255;target=trimColor(r,g,b)?secondary:primary;ref=trimColor(r,g,b)?120:42}
   if(!target)continue;const rgb=shaded(target,r,g,b,ref,amount);for(let z=0;z<3;z++)a[i+z]=Math.round(a[i+z]*(1-m)+rgb[z]*m)
  }
  ctx.putImageData(im,0,0);
  if(definition.dorsal&&settings.number!=null){const d=definition.dorsal,color=hex(settings.letterColor,'#f1e8d2');ctx.save();ctx.translate(d.x,d.nameY);ctx.rotate(d.angle*Math.PI/180);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='rgb('+color.join(',')+')';ctx.strokeStyle=luminance(...color)>125?'#171219bb':'#f8efdfdd';ctx.lineWidth=2;ctx.font='700 '+d.nameSize+'px sans-serif';const name=String(settings.name||'').toUpperCase().slice(0,14);if(name){ctx.strokeText(name,0,0);ctx.fillText(name,0,0)}ctx.font='900 '+d.size+'px sans-serif';ctx.lineWidth=3.3;const n=String(settings.number).replace(/[^0-9]/g,'').slice(0,2);ctx.strokeText(n,0,d.numberY-d.nameY);ctx.fillText(n,0,d.numberY-d.nameY);ctx.restore()}
  return c;
 }
 async function asBlob(src,definition,settings){const c=await render(src,definition,settings);return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('No se pudo exportar la capa')),'image/webp',.94))}
 global.ManitaKit={render,asBlob};
})(window);

/* Máscaras de ChatGPT: exactas para los WebP de assets/arena (no para otros tamaños). */
window.KITMASK={"stadium":{"width":1400,"height":1050,"goal":"M223 317 L1177 317 L1177 635 L1160 635 L1160 333 L240 333 L240 635 L223 635 Z","note":"Sólo larguero y postes delanteros; red, suelo, grada y malla intactos."},"striker":{"width":317,"height":900,"shirt":"M111 116 Q137 106 164 112 L185 121 Q223 134 253 156 Q277 168 280 200 L290 259 L243 272 L238 305 Q242 352 248 431 Q226 440 189 434 L127 426 L74 423 Q78 387 81 354 Q81 337 84 321 L95 288 L108 247 L54 244 L55 180 Q57 154 76 139 Z","torso":"M110 139 L182 122 L241 164 L240 270 L238 320 L248 433 L73 423 L85 320 L107 246 Z","shorts":"M75 421 L126 426 L189 435 L247 433 L242 554 Q220 570 159 558 L151 533 Q105 541 67 557 L63 548 Z","socks":"M82 613 Q122 604 143 626 L147 686 L119 844 L85 858 Q83 815 79 770 Q74 717 80 668 Z M193 623 Q214 616 245 631 Q276 690 285 805 L263 825 L233 810 L213 739 L187 674 Z","dorsal":{"x":163,"nameY":179,"numberY":250,"angle":-8,"size":72,"nameSize":17}},"tobias_back":{"width":322,"height":850,"shirt":"M122 116 L143 119 L163 141 L180 121 L200 115 Q238 136 277 151 Q288 161 292 189 L298 233 L246 245 L241 287 L239 310 Q237 337 242 365 L253 407 Q214 416 165 416 L72 408 L78 363 Q87 334 84 299 L81 246 L26 232 L31 187 Q38 165 59 153 L93 130 Z","torso":"M93 147 L130 126 L151 144 L179 141 L196 126 L238 149 L249 246 L238 300 L253 407 L72 408 L86 300 L79 246Z","shorts":"M72 408 L165 415 L253 407 L270 528 Q230 540 175 536 L162 492 L149 536 Q97 541 50 524 L59 467 Z","socks":"M53 599 Q75 590 108 611 L111 678 L83 798 L43 807 Q39 766 40 726 L42 662Z M210 610Q242 590 267 608 L280 668 L278 734 L291 799 L249 810 Q239 763 227 729 L209 681Z","dorsal":{"x":163,"nameY":178,"numberY":255,"angle":0,"size":83,"nameSize":18}},"tobias_celebrate":{"width":444,"height":850,"shirt":"M151 137 L199 154 L237 168 L247 154 L304 167 Q334 178 347 198 L311 241 L313 280 L313 320 L325 411 Q272 424 219 419 L122 406 L129 360 L145 305 L128 296 L105 250 L65 224 L59 206 Q69 179 101 162 L132 147Z","torso":"M144 152 L197 169 L239 176 L250 160 L305 176 L320 223 L313 290 L325 410 L122 405 L145 306 L128 256Z","shorts":"M123 406 Q219 424 325 410 L369 523 L287 559 L238 511 L220 550 L98 531 L112 467Z","socks":"M66 616 Q100 630 129 640 L103 727 L57 793 L20 785 L42 724Z M288 632 Q326 644 361 631 L366 702 L357 780 L306 786 L286 704Z"},"tobias_kick":{"width":800,"height":850,"shirt":"M190 185 Q195 161 222 141 L250 135 Q249 152 278 167 L312 123 L369 121 L389 138 Q427 144 463 157 Q488 174 499 207 L472 218 L452 259 L419 246 L407 275 Q394 305 394 328 L412 360 L416 387 Q384 419 336 431 L263 445 Q243 403 240 352 L229 307 L226 268 L234 219Z","torso":"M236 172 L275 165 L313 126 L367 121 L422 153 L454 221 L421 250 L399 281 L394 329 L416 385 L262 444 L240 351 L229 307 L226 267 L234 219Z","shorts":"M263 444 L336 431 Q384 419 416 386 L411 359 Q456 375 481 396 L487 493 L467 514 L481 523 L391 555 Q349 519 324 485 Q288 493 263 444Z","socks":"M419 602 L493 616 L492 667 L478 723 L458 796 L404 790 L405 744 L410 688 Q399 645 419 602Z M551 431 Q591 434 645 454 L716 467 L725 500 L694 520 L615 518 L534 499 L525 482Z","dorsal":{"x":326,"nameY":180,"numberY":246,"angle":-13,"size":79,"nameSize":18}}};

/* ---------- MANITA: equipaciones en el estadio (solo estética, nunca cambia un resultado) ---------- */
(function(){
 const SRC={striker:'assets/arena/striker.webp',tobias_back:'assets/arena/tobias_back.webp',tobias_kick:'assets/arena/tobias_kick.webp',tobias_celebrate:'assets/arena/tobias_celebrate.webp',stadium:'assets/arena/stadium.webp'};
 const urls=new Map();
 const PAT={clasico:'solid',rayas:'stripes',diagonal:'diagonal'};
 const rgb=h=>[1,3,5].map(i=>parseInt((h||'#000000').slice(i,i+2),16));
 const dist=(a,b)=>{const x=rgb(a),y=rgb(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
 const lum=h=>{const[r,g,b]=rgb(h);return .2126*r+.7152*g+.0722*b};
 window.kitOf=function(std,away,homeStd){std=std||{};let p=std.c1||'#7a1c2c';const s=std.c2||'#f3e6c4';if(away&&homeStd&&dist(p,homeStd.c1||'#7a1c2c')<110)p=std.c3||'#1f3a5a';
  return{primary:p,secondary:s,shorts:std.sh||s,pattern:PAT[std.pat]||'solid',goal:std.goal||null,letterColor:lum(p)>140?'#1a1418':'#f6eee3'}};
 window.dorsalOf=p=>p.dorsal||((p.id*7)%22)+2;
 window.kitURL=async function(key,kit,name,number){if(!window.ManitaKit||!KITMASK[key])return null;const k=key+'|'+JSON.stringify(kit)+'|'+(name||'')+'|'+(number??'');if(urls.has(k)){const v=urls.get(k);urls.delete(k);urls.set(k,v);return v}   // LRU: la usada pasa al final
  const pr=(async()=>{try{const b=await ManitaKit.asBlob(SRC[key],KITMASK[key],Object.assign({},kit,{name,number}));return URL.createObjectURL(b)}catch(e){console.warn('kit',key,e);return null}})();urls.set(k,pr);
  while(urls.size>36){const [ok,ov]=urls.entries().next().value;urls.delete(ok);ov.then(u=>{if(u)setTimeout(()=>URL.revokeObjectURL(u),20000)})}   // caché limitada: se liberan las equipaciones más antiguas
  return pr};
 window.kitPresets=[{c1:'#174b90',c2:'#f2de9f',sh:'#e5e3d3',pat:'clasico',goal:'#286eaf'},{c1:'#0f6b3a',c2:'#f4f1e6',sh:'#0f6b3a',pat:'rayas',goal:'#e9e5d7'},{c1:'#f2f0ea',c2:'#9b1b30',sh:'#9b1b30',pat:'diagonal',goal:'#9b1b30'},{c1:'#1d1d22',c2:'#e3b23c',sh:'#1d1d22',pat:'rayas',goal:'#e3b23c'},{c1:'#e8672a',c2:'#1b2a4a',sh:'#1b2a4a',pat:'clasico',goal:'#e9e5d7'},{c1:'#5b2a86',c2:'#f6eee3',sh:'#f6eee3',pat:'clasico',goal:'#5b2a86'}];
})();
