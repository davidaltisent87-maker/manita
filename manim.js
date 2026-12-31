/* MANIM · motor de animaciones de Manita (fichaje y sobres)
   Reutilizable: recibe los datos del futbolista y del club; no necesita vídeos por jugador.
   Todo local: Canvas 2D + CSS + Web Audio sintetizado. Se puede saltar, respeta «movimiento reducido» y el sonido del juego.
   Uso:
     MANIM.config({base:'', sound:()=>true, reduced:()=>false})
     await MANIM.fichaje({p, club:{name, crest}, roberto, tito})
     await MANIM.sobre({items:[{p,isNew,sell}], theme:{key,title,sub}})
   p = {ap, apodo, pos, pen, paises:[], flags:[], card}
   Las animaciones solo muestran: la compra o la apertura ya están guardadas antes de empezar (cerrar no pierde nada). */
(function(){
'use strict';
const CFG={base:'',sound:()=>true,reduced:()=>matchMedia('(prefers-reduced-motion: reduce)').matches};
const POSN={POR:'PORTERO',DEF:'DEFENSA',MED:'CENTROCAMPISTA',DEL:'DELANTERO',LAN:'LANZADOR'};
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,eout=t=>1-Math.pow(1-t,3);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------------- CSS ---------------- */
const CSS=`
.mx{position:fixed;inset:0;z-index:9999;background:#000;color:#f3e6c8;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;overflow:hidden;touch-action:manipulation;-webkit-user-select:none;user-select:none;opacity:0;transition:opacity .22s}
.mx.on{opacity:1}
.mx canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.mx-l{position:absolute;inset:0;pointer-events:none}
.mx-skip{position:absolute;top:max(14px,env(safe-area-inset-top));right:14px;z-index:20;pointer-events:auto;background:rgba(0,0,0,.45);color:#e8d3a2;border:1px solid rgba(201,162,74,.55);border-radius:99px;padding:8px 14px;font:700 13px system-ui;letter-spacing:.04em;backdrop-filter:blur(6px)}
.mx-sub{position:absolute;left:6%;right:6%;bottom:max(26px,env(safe-area-inset-bottom));pointer-events:none;z-index:15;text-align:center;font:500 15px/1.4 Georgia,"Times New Roman",serif;color:#f6ead0;text-shadow:0 2px 10px #000,0 0 2px #000;opacity:0;transform:translateY(8px);transition:opacity .35s,transform .35s}
.mx-sub.top{bottom:auto;top:max(58px,calc(env(safe-area-inset-top) + 48px))}.mx-sub.on{opacity:1;transform:none}.mx-sub small{display:block;font:800 10.5px system-ui;letter-spacing:.22em;color:#d9b26a;margin-bottom:4px}
.mx-bg{position:absolute;inset:-4%;background-size:cover;background-position:50% 22%;filter:sepia(.22) saturate(1.08) brightness(.72) contrast(1.05);transform:scale(1.02)}
.mx-vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 38%,transparent 35%,rgba(0,0,0,.78) 100%)}
.mx-doc{position:absolute;left:7%;right:7%;bottom:-60%;height:46%;background:linear-gradient(180deg,#f4ead6,#e7d8b9);border-radius:6px;box-shadow:0 30px 60px rgba(0,0,0,.7),inset 0 0 0 1px rgba(120,90,40,.25);color:#3b2a1b;padding:18px 18px 14px;transform:rotate(-2deg);transition:bottom .55s cubic-bezier(.2,.8,.2,1)}
.mx-doc.on{bottom:7%}
.mx-doc h4{margin:0 0 10px;font:800 11px system-ui;letter-spacing:.28em;color:#6e1f2a;text-align:center}
.mx-doc .r{font:13px/1.55 Georgia,serif}.mx-doc .r b{font-weight:700}
.mx-doc .ln{height:6px;border-radius:3px;background:rgba(80,60,30,.14);margin:7px 0}
.mx-doc .sg{position:absolute;left:18px;right:46%;bottom:16px;border-top:1px solid rgba(80,60,30,.45);font:10px system-ui;color:#7a6546;padding-top:3px}
.mx-doc svg{position:absolute;left:14px;bottom:20px;width:52%;height:46px;overflow:visible}
.mx-doc svg path{fill:none;stroke:#1d2a55;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.mx-stamp{position:absolute;right:16px;bottom:18px;width:104px;height:104px;border-radius:50%;border:3px solid #8e1f2c;color:#8e1f2c;display:grid;place-items:center;text-align:center;font:900 12px/1.1 system-ui;letter-spacing:.12em;transform:rotate(-14deg) scale(2.6);opacity:0;box-shadow:inset 0 0 0 5px rgba(142,31,44,.18)}
.mx-stamp.on{animation:mxStamp .32s cubic-bezier(.3,1.6,.5,1) forwards}
@keyframes mxStamp{0%{opacity:0;transform:rotate(-14deg) scale(2.6)}60%{opacity:.95}100%{opacity:.88;transform:rotate(-14deg) scale(1)}}
.mx-shake{animation:mxShake .28s}
@keyframes mxShake{0%,100%{transform:translate(0,0)}25%{transform:translate(-5px,3px)}50%{transform:translate(4px,-3px)}75%{transform:translate(-2px,2px)}}
.mx-flash{position:absolute;inset:0;background:#fff8ea;opacity:0;pointer-events:none;z-index:12}
.mx-flash.on{animation:mxFlash .55s ease-out}
@keyframes mxFlash{0%{opacity:0}18%{opacity:1}100%{opacity:0}}
.mx-black{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .3s;z-index:11}
.mx-black.on{opacity:1}
.mx-nat{position:absolute;left:0;right:0;top:20%;text-align:center;opacity:0;transform:translateY(14px);transition:opacity .4s,transform .5s cubic-bezier(.2,.8,.2,1);z-index:6}
.mx-nat.on{opacity:1;transform:none}
.mx-nat .cn{font:600 30px/1.1 Georgia,serif;letter-spacing:.06em;color:#fbf1da;text-shadow:0 4px 18px rgba(0,0,0,.8);margin-top:10px}
.mx-nat .k{font:800 11px system-ui;letter-spacing:.32em;color:#d9b26a}
.mx-pos{position:absolute;left:0;right:0;top:44%;text-align:center;font:900 clamp(34px,11vw,64px)/1 system-ui;letter-spacing:.14em;color:transparent;-webkit-text-stroke:1.4px rgba(231,196,120,.9);opacity:0;transform:scale(1.25);transition:opacity .25s,transform .5s cubic-bezier(.2,.8,.2,1);z-index:6}
.mx-pos.on{opacity:1;transform:none}
.mx-pos i{display:block;font:800 11px system-ui;letter-spacing:.32em;-webkit-text-stroke:0;color:#d9b26a;font-style:normal;margin-bottom:10px}
.mx-cardw{position:absolute;left:50%;top:8%;width:min(64vw,300px,40vh);aspect-ratio:2/3;transform:translateX(-50%);perspective:1100px;z-index:7}
.mx-card{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .95s cubic-bezier(.16,.9,.2,1),opacity .5s,filter .9s;opacity:0}
.mx-card .f,.mx-card .b{position:absolute;inset:0;border-radius:12px;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.mx-card .f img{width:100%;height:100%;object-fit:cover;display:block}
.mx-card .f::after{content:"";position:absolute;inset:-40%;background:linear-gradient(105deg,transparent 40%,rgba(255,240,200,.55) 50%,transparent 60%);transform:translateX(-120%);}
.mx-card.shine .f::after{animation:mxShine 1.1s .15s ease-out}
@keyframes mxShine{to{transform:translateX(120%)}}
.mx-card .b{transform:rotateY(180deg);background:radial-gradient(ellipse at 50% 40%,#7a1f2d,#3a0d15 70%,#1d0609);box-shadow:inset 0 0 0 2px #c9a24a,inset 0 0 0 7px #2a0a10,inset 0 0 0 8px rgba(201,162,74,.6);display:grid;place-items:center}
.mx-card .b img{width:52%;filter:drop-shadow(0 6px 12px rgba(0,0,0,.6))}
.mx-glow{position:absolute;inset:-18%;border-radius:50%;background:radial-gradient(circle,rgba(255,214,140,.55),rgba(201,162,74,.15) 45%,transparent 70%);opacity:0;transition:opacity .8s;z-index:-1}
.mx-info{position:absolute;left:4%;right:4%;top:calc(8% + min(64vw,300px,40vh)*1.5 + 14px);text-align:center;z-index:7;opacity:0;transform:translateY(10px);transition:opacity .45s,transform .45s}
.mx-info.on{opacity:1;transform:none}
.mx-info .n{font:700 clamp(24px,7vw,32px)/1.05 Georgia,serif;color:#fff4dc;text-shadow:0 3px 14px rgba(0,0,0,.8)}
.mx-info .a{font:italic 16px Georgia,serif;color:#e2c48a;margin-top:2px}
.mx-info .d{font:700 12px system-ui;letter-spacing:.14em;color:#cdb98f;margin-top:8px;text-transform:uppercase}
.mx-seal{display:inline-block;margin-top:12px;padding:7px 14px;border:1.5px solid #c9a24a;border-radius:99px;font:900 11px system-ui;letter-spacing:.2em;color:#f2d48f;background:rgba(122,31,45,.55);opacity:0;transform:scale(1.8)}
.mx-seal.on{animation:mxSeal .4s cubic-bezier(.3,1.6,.5,1) forwards}
@keyframes mxSeal{to{opacity:1;transform:scale(1)}}
.mx-seal.rep{border-color:#6b5a48;color:#cdbfae;background:rgba(40,32,28,.7)}
.mx-wel{position:absolute;left:0;right:0;bottom:0;padding:16px 6% max(18px,env(safe-area-inset-bottom));background:linear-gradient(180deg,transparent,rgba(0,0,0,.88) 30%);z-index:9;opacity:0;transform:translateY(20px);transition:opacity .5s,transform .5s;pointer-events:auto}
.mx-wel.on{opacity:1;transform:none}
.mx-wel .h{display:flex;align-items:center;justify-content:center;gap:10px;font:800 12px system-ui;letter-spacing:.24em;color:#e7c27a}
.mx-wel .h svg{width:46px;height:46px;filter:drop-shadow(0 0 12px rgba(231,194,122,.45))}
.mx-wel .h b{display:block;font:700 20px/1.1 Georgia,serif;letter-spacing:.02em;color:#fff3d8;text-transform:none}
.mx-tito{display:flex;gap:10px;align-items:center;margin:12px 0;font:14px/1.4 Georgia,serif;color:#f3e6c8}
.mx-tito img{width:42px;height:42px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:1.5px solid #c9a24a;flex:0 0 auto}
.mx-tito small{display:block;font:800 10px system-ui;letter-spacing:.2em;color:#d9b26a}
.mx-btn{display:block;width:100%;border:0;border-radius:14px;padding:14px;font:800 16px system-ui;color:#2a1608;background:linear-gradient(180deg,#f0d48d,#c9a24a);box-shadow:0 6px 18px rgba(201,162,74,.25);pointer-events:auto}
.mx-btn.g{background:rgba(0,0,0,.4);color:#ead5a5;border:1px solid rgba(201,162,74,.5);box-shadow:none}
.mx-row{display:flex;gap:8px}.mx-row .mx-btn{flex:1}
.mx-pack3d{position:absolute;left:50%;top:46%;width:min(62vw,290px,40vh);aspect-ratio:5/7;transform:translate(-50%,-50%);perspective:900px;z-index:5;pointer-events:auto}
.mx-pack{position:absolute;inset:0;transform-style:preserve-3d;transition:transform 1.1s cubic-bezier(.2,.8,.2,1),opacity .4s}
.mx-pk{position:absolute;inset:0;border-radius:10px;overflow:hidden;background:
 repeating-linear-gradient(135deg,rgba(231,194,122,.07) 0 2px,transparent 2px 11px),
 radial-gradient(ellipse at 50% 35%,var(--a2,#8a2433),var(--a1,#4a0f19) 62%,#1a0508);
 box-shadow:0 40px 70px rgba(0,0,0,.75),inset 0 0 0 2px #c9a24a,inset 0 0 0 9px rgba(0,0,0,.35),inset 0 0 0 10px rgba(201,162,74,.55)}
.mx-pk::after{content:"";position:absolute;inset:-50%;background:linear-gradient(115deg,transparent 42%,rgba(255,235,190,.32) 50%,transparent 58%);animation:mxSheen 3.2s ease-in-out infinite}
@keyframes mxSheen{0%{transform:translateX(-60%)}60%,100%{transform:translateX(60%)}}
.mx-pk .em{position:absolute;left:50%;top:44%;width:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 8px 16px rgba(0,0,0,.6))}
.mx-pk .wm{position:absolute;left:0;right:0;top:19%;text-align:center;font:700 22px Georgia,serif;letter-spacing:.32em;color:#efd08a;text-shadow:0 2px 0 rgba(0,0,0,.4)}
.mx-pk .lb{position:absolute;left:8%;right:8%;bottom:9%;text-align:center}
.mx-pk .lb b{display:block;font:800 12px system-ui;letter-spacing:.22em;color:#f2d48f;text-transform:uppercase}
.mx-pk .lb span{display:block;margin-top:5px;font:12px Georgia,serif;color:#e9d7b5}
.mx-pk .fl{position:absolute;left:0;right:0;top:63%;text-align:center;font-size:20px;letter-spacing:6px}
.mx-strip{position:absolute;left:0;right:0;top:0;height:13%;border-radius:10px 10px 0 0;background:linear-gradient(180deg,rgba(255,240,200,.12),transparent),var(--a1,#4a0f19);box-shadow:inset 0 2px 0 rgba(201,162,74,.7),inset 2px 0 0 rgba(201,162,74,.7),inset -2px 0 0 rgba(201,162,74,.7);border-bottom:2px dashed rgba(231,194,122,.55);transform-origin:0% 100%;transition:transform .55s cubic-bezier(.4,0,.6,1),opacity .55s;z-index:2}
.mx-strip.off{transform:translate(40%,-160%) rotate(28deg);opacity:0}
.mx-slit{position:absolute;left:4%;right:4%;top:13%;height:3px;border-radius:2px;background:#fff3d0;box-shadow:0 0 18px 6px rgba(255,220,150,.9),0 0 60px 20px rgba(255,200,120,.45);opacity:0;transition:opacity .25s;z-index:3}
.mx-slit.on{opacity:1}
.mx-hint{position:absolute;left:0;right:0;top:calc(46% - min(62vw,290px,40vh)*.7 - 38px);text-align:center;font:800 12px system-ui;letter-spacing:.22em;color:#e7c27a;opacity:0;transition:opacity .4s;z-index:6}
.mx-hint.on{opacity:1;animation:mxPulse 1.4s ease-in-out infinite}
@keyframes mxPulse{50%{opacity:.45}}
.mx-refl{position:absolute;left:50%;top:calc(46% + min(62vw,290px,40vh)*.7 + 6px);width:min(62vw,290px,40vh);height:12%;transform:translateX(-50%);background:radial-gradient(ellipse at 50% 0,rgba(201,162,74,.22),transparent 70%);filter:blur(6px);z-index:4}
.mx-ctl{position:absolute;left:6%;right:6%;bottom:max(18px,env(safe-area-inset-bottom));z-index:10;opacity:0;transition:opacity .35s;pointer-events:none}
.mx-ctl.on{opacity:1;pointer-events:auto}
.mx-grid{position:absolute;left:5%;right:5%;top:max(60px,8vh);bottom:110px;overflow:auto;display:grid;grid-template-columns:repeat(2,1fr);gap:12px;z-index:8;pointer-events:auto;opacity:0;transition:opacity .4s}
.mx-grid.on{opacity:1}
.mx-grid .c{position:relative;text-align:center;font:600 12.5px Georgia,serif;color:#f1e2c2}
.mx-grid .c img{width:100%;aspect-ratio:2/3;object-fit:cover;border-radius:9px;box-shadow:0 8px 20px rgba(0,0,0,.6);display:block;margin-bottom:6px}
.mx-grid .c i{position:absolute;top:6px;left:6px;font:900 9.5px system-ui;letter-spacing:.14em;font-style:normal;padding:4px 7px;border-radius:99px;background:#7a1f2d;color:#f2d48f;border:1px solid #c9a24a}
.mx-grid .c i.rep{background:#2b2420;color:#cdbfae;border-color:#6b5a48}
@media (prefers-reduced-motion: reduce){.mx-card,.mx-pack{transition-duration:.01s!important}}
`;

/* ---------------- Sonido (sintetizado, sin archivos) ---------------- */
const SND=(()=>{let C=null,M=null,R=null,noiseB=null;
 function ctx(){if(C)return C;const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;C=new A();M=C.createGain();M.gain.value=.9;
  const comp=C.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;M.connect(comp);comp.connect(C.destination);
  // reverberación generada (sala/túnel)
  const len=C.sampleRate*2.2,ir=C.createBuffer(2,len,C.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)}
  R=C.createConvolver();R.buffer=ir;const rg=C.createGain();rg.gain.value=.32;R.connect(rg);rg.connect(M);
  noiseB=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const nd=noiseB.getChannelData(0);let b0=0,b1=0,b2=0;for(let i=0;i<nd.length;i++){const w=Math.random()*2-1;b0=.99765*b0+w*.099;b1=.963*b1+w*.2965;b2=.57*b2+w*1.0526;nd[i]=(b0+b1+b2+w*.1848)*.22}
  return C}
 const on=()=>{try{return CFG.sound()}catch(e){return true}};
 function out(g,rev=.4){g.connect(M);if(rev){const s=C.createGain();s.gain.value=rev;g.connect(s);s.connect(R)}}
 function noise(t,dur,{type='bandpass',f=1000,q=1,f2=null,vol=.5,a=.005,rev=.3,pan=0}={}){const s=C.createBufferSource();s.buffer=noiseB;s.loop=true;const fl=C.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);fl.Q.value=q;const g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  let node=g;if(pan&&C.createStereoPanner){const p=C.createStereoPanner();p.pan.value=pan;g.connect(p);node=p}
  s.connect(fl);fl.connect(g);out(node,rev);s.start(t,Math.random()*1.5);s.stop(t+dur+.05)}
 function tone(t,f,dur,{type='sine',vol=.3,a=.01,f2=null,rev=.35,det=0}={}){const o=C.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);o.detune.value=det;const g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);out(g,rev);o.start(t);o.stop(t+dur+.05)}
 function brass(t,f,dur,vol=.16){[0,-7,7].forEach(d=>{const o=C.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=d;const lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(400,t);lp.frequency.linearRampToValueAtTime(2400,t+.06);lp.frequency.exponentialRampToValueAtTime(900,t+dur);const g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol/3,t+.03);g.gain.setValueAtTime(vol/3,t+dur*.7);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(lp);lp.connect(g);out(g,.5);o.start(t);o.stop(t+dur+.05)})}
 const T=()=>C.currentTime+.02;
 let crowd=null;
 const api={
  unlock(){if(!on())return;const c=ctx();if(c&&c.state=='suspended')c.resume()},
  step(pan=0){if(!on()||!ctx())return;const t=T();noise(t,.16,{type:'lowpass',f:520,vol:.55,a:.002,rev:.55,pan});tone(t,72,.12,{vol:.35,rev:.4,f2:48})},
  light(){if(!on()||!ctx())return;const t=T();noise(t,.05,{type:'highpass',f:2500,vol:.35,a:.001,rev:.5});tone(t,55,.35,{vol:.3,f2:40,rev:.6});tone(t+.02,110,1.1,{vol:.05,a:.2,rev:.4})},
  sign(){if(!on()||!ctx())return;const t=T();for(let i=0;i<9;i++)noise(t+i*.075+rnd(0,.02),.09,{type:'bandpass',f:rnd(3200,5200),q:2.5,vol:.18,a:.01,rev:.15})},
  stamp(){if(!on()||!ctx())return;const t=T();tone(t,95,.4,{vol:.7,f2:42,a:.003,rev:.45});noise(t,.18,{type:'lowpass',f:900,vol:.7,a:.002,rev:.5})},
  whoosh(up=true){if(!on()||!ctx())return;const t=T();noise(t,.6,{type:'bandpass',f:up?300:2400,f2:up?3200:250,q:1.4,vol:.4,a:.25,rev:.4})},
  tear(){if(!on()||!ctx())return;const t=T();noise(t,.45,{type:'bandpass',f:5200,f2:1300,q:1.2,vol:.55,a:.004,rev:.25});for(let i=0;i<10;i++)noise(t+i*.035,.03,{type:'highpass',f:3500,vol:.25,a:.001,rev:.1})},
  hit(){if(!on()||!ctx())return;const t=T();tone(t,62,.7,{vol:.55,f2:38,a:.004,rev:.7});noise(t,.35,{type:'lowpass',f:500,vol:.4,a:.002,rev:.6})},
  shimmer(){if(!on()||!ctx())return;const t=T();[1568,2093,2637,3136].forEach((f,i)=>tone(t+i*.05,f,1.1,{vol:.06,rev:.8}))},
  reveal(){if(!on()||!ctx())return;api.whoosh(true);const t=T()+.32;tone(t,98,1.4,{vol:.4,f2:80,rev:.8});[784,988,1175,1568].forEach((f,i)=>tone(t+i*.02,f,1.8,{vol:.07,rev:.9}))},
  motif(){if(!on()||!ctx())return;const t=T()+.05,N=[[587.3,.14],[784,.14],[880,.14],[987.8,.22],[1174.7,.8]];let x=t;N.forEach(([f,d])=>{brass(x,f/2,d+.25,.2);tone(x,f,d+.4,{type:'triangle',vol:.08,rev:.6});x+=d});tone(x-.8,196,1.6,{type:'triangle',vol:.14,rev:.7})},
  album(){if(!on()||!ctx())return;const t=T();[1046.5,1318.5,1568,2093,2637].forEach((f,i)=>tone(t+i*.07,f,.6,{vol:.09,rev:.7,type:'triangle'}))},
  coins(n=5){if(!on()||!ctx())return;const t=T();for(let i=0;i<n;i++){const f=rnd(2400,3400);tone(t+i*.06,f,.18,{vol:.07,rev:.3});tone(t+i*.06,f*1.5,.12,{vol:.03,rev:.3})}},
  applause(dur=2.4,vol=1){if(!on()||!ctx())return;const t=T();const n=Math.floor(dur*55);for(let i=0;i<n;i++){const tt=t+Math.random()*dur,env=Math.sin(Math.PI*clamp((tt-t)/dur,0,1));noise(tt,.05,{type:'bandpass',f:rnd(900,2600),q:1.6,vol:.12*env*vol,a:.002,rev:.5,pan:rnd(-.8,.8)})}
   noise(t,dur+.6,{type:'lowpass',f:1400,vol:.18*vol,a:.5,rev:.5})},
  crowdStart(){if(!on()||!ctx()||crowd)return;const s=C.createBufferSource();s.buffer=noiseB;s.loop=true;const fl=C.createBiquadFilter();fl.type='lowpass';fl.frequency.value=520;const g=C.createGain();g.gain.value=0;g.gain.linearRampToValueAtTime(.16,C.currentTime+1.8);s.connect(fl);fl.connect(g);out(g,.4);s.start();crowd={s,g,fl}},
  crowdUp(){if(!crowd)return;const t=C.currentTime;crowd.g.gain.cancelScheduledValues(t);crowd.g.gain.setValueAtTime(crowd.g.gain.value,t);crowd.g.gain.linearRampToValueAtTime(.34,t+.4);crowd.fl.frequency.linearRampToValueAtTime(1400,t+.4)},
  crowdStop(){if(!crowd)return;const t=C.currentTime,c=crowd;crowd=null;c.g.gain.cancelScheduledValues(t);c.g.gain.setValueAtTime(c.g.gain.value,t);c.g.gain.linearRampToValueAtTime(0,t+.8);c.s.stop(t+.9)}
 };return api})();

/* ---------------- Canvas: escenas ---------------- */
let cv=null,cx=null,W=0,H=0,DPR=1,raf=0,scene=null,parts=[],t0=0;
function sizeCv(){DPR=Math.min(1.35,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;cx.setTransform(DPR,0,0,DPR,0,0)}
function loop(ts){raf=requestAnimationFrame(loop);const t=(ts-t0)/1000;cx.clearRect(0,0,W,H);if(scene)scene(t);drawParts()}
function sparks(x,y,n,{spd=5,col='255,214,140',g=.12,life=1.2,up=0}={}){if(CFG.reduced())return;for(let i=0;i<n;i++){const a=rnd(0,Math.PI*2),v=rnd(.3,1)*spd;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-up,g,l:life*rnd(.6,1),m:life,s:rnd(.8,2.4),col})}}
function drawParts(){if(!parts.length)return;cx.save();cx.globalCompositeOperation='lighter';for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=.985;p.l-=1/60;if(p.l<=0){parts.splice(i,1);continue}const a=clamp(p.l/p.m,0,1);cx.fillStyle=`rgba(${p.col},${a})`;cx.beginPath();cx.arc(p.x,p.y,p.s*(.6+a*.6),0,7);cx.fill()}cx.restore()}

/* Túnel: perspectiva, focos que se encienden, silueta de espaldas caminando hacia la luz */
function tunnelScene(opts){const f=()=>W*.62,vx=()=>W/2,vy=()=>H*.45;const SEG=1.15,N=16,warm=opts.warm||[255,226,170];
 const start=performance.now()/1000,lightsT=[];for(let i=0;i<N;i++)lightsT.push(.15+i*.11);let lit=0,lastStep=-1;
 const P=(X,Y,Z)=>[vx()+X*f()/Z,vy()-Y*f()/Z];
 return function(){const t=performance.now()/1000-start;const cam=t*opts.speed;const zExit=13-cam*.9;
  const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#060404');g.addColorStop(1,'#0b0807');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  // salida iluminada
  const ex=Math.max(1.2,zExit),[x1,y1]=P(-2,1.5,ex),[x2,y2]=P(2,-1.6,ex);const open=clamp(t/1.6,0,1);
  const eg=cx.createRadialGradient(vx(),(y1+y2)/2,2,vx(),(y1+y2)/2,Math.max(W,H)*.6);eg.addColorStop(0,`rgba(255,250,235,${.75*open})`);eg.addColorStop(.18,`rgba(${warm},${.16*open})`);eg.addColorStop(1,'rgba(0,0,0,0)');
  cx.fillStyle=`rgba(255,248,230,${.35+.6*open})`;cx.fillRect(x1,y1,x2-x1,y2-y1);
  // segmentos de lejos a cerca
  const off=cam%SEG;
  for(let i=N;i>=0;i--){const za=i*SEG-off+.35,zb=za+SEG;if(zb>ex)continue;if(za<.3)continue;
   const light=clamp(1-(ex-zb)/9,0,1)*open;const near=clamp(1-za/10,0,1);const idx=i+Math.floor(cam/SEG);const on=t>lightsT[Math.min(N-1,i)];
   const sh=(base)=>{const v=base*(.3+.7*near)+light*26;return`rgb(${v*1.05|0},${v*.9|0},${v*.8|0})`};
   const [ax1,ay1]=P(-2,1.5,za),[bx1,by1]=P(-2,1.5,zb),[ax2,ay2]=P(2,-1.6,za),[bx2,by2]=P(2,-1.6,zb);
   const quad=(p,c)=>{cx.fillStyle=c;cx.beginPath();cx.moveTo(...p[0]);for(let k=1;k<4;k++)cx.lineTo(...p[k]);cx.closePath();cx.fill()};
   quad([[ax1,ay2],[ax2,ay2],[bx2,by2],[bx1,by2]],sh(idx%2?24:20));          // suelo
   quad([[ax1,ay1],[ax2,ay1],[bx2,by1],[bx1,by1]],sh(idx%2?11:9));          // techo
   quad([[ax1,ay1],[bx1,by1],[bx1,by2],[ax1,ay2]],sh(idx%2?27:24));          // pared izq
   quad([[ax2,ay1],[bx2,by1],[bx2,by2],[ax2,ay2]],sh(idx%2?27:24));          // pared der
   // franja granate y filo dorado
   const s1=P(-2,-.55,za),s2=P(-2,-.55,zb),s3=P(-2,-.9,zb),s4=P(-2,-.9,za);quad([s1,s2,s3,s4],`rgba(110,28,40,${.55+.4*near})`);
   const r1=P(2,-.55,za),r2=P(2,-.55,zb),r3=P(2,-.9,zb),r4=P(2,-.9,za);quad([r1,r2,r3,r4],`rgba(110,28,40,${.55+.4*near})`);
   cx.strokeStyle=`rgba(201,162,74,${.25+.5*near})`;cx.lineWidth=Math.max(.5,1.4*near);cx.beginPath();cx.moveTo(...s1);cx.lineTo(...s2);cx.moveTo(...r1);cx.lineTo(...r2);cx.stroke();
   cx.strokeStyle='rgba(0,0,0,.35)';cx.lineWidth=1;cx.strokeRect(ax1,ay1,ax2-ax1,ay2-ay1);
   // foco del techo
   const L1=P(-.5,1.48,za+.35),L2=P(.5,1.48,za+.7);
   if(on){cx.fillStyle='rgba(255,248,228,1)';const ph2=Math.max(2,Math.abs(L2[1]-L1[1])+2*near);cx.fillRect(L1[0],L1[1]-ph2/2,L2[0]-L1[0],ph2);
    cx.save();cx.globalCompositeOperation='lighter';const fp=P(0,-1.6,za+.5),rr=f()/(za+.5)*1.3;const lg=cx.createRadialGradient(fp[0],fp[1],1,fp[0],fp[1],rr);lg.addColorStop(0,`rgba(${warm},${.30*near+.06})`);lg.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=lg;cx.fillRect(fp[0]-rr,fp[1]-rr,rr*2,rr*2);
    const cg=cx.createRadialGradient((L1[0]+L2[0])/2,L1[1],1,(L1[0]+L2[0])/2,L1[1],rr*.7);cg.addColorStop(0,`rgba(${warm},.35)`);cg.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=cg;cx.fillRect(L1[0]-rr,L1[1]-rr,rr*2,rr*2);cx.restore()}
   else{cx.fillStyle='rgba(60,55,50,.6)';cx.fillRect(L1[0],L1[1],L2[0]-L1[0],2)}
  }
  const nl=lightsT.filter(x=>t>x).length;if(nl>lit){lit=nl;if(lit%3==1)SND.light()}
  // resplandor de la salida
  cx.save();cx.globalCompositeOperation='lighter';cx.fillStyle=eg;cx.fillRect(0,0,W,H);cx.restore();
  // silueta de espaldas
  const zs=2.15+t*.14,ph=t*opts.speed*2.1*Math.PI/1.15*1.0;const st=Math.floor(ph/Math.PI);if(st!==lastStep){lastStep=st;SND.step(st%2?.25:-.25)}
  drawWalker(P,zs,ph,opts.name,open);
  // grano y viñeta
  const vg=cx.createRadialGradient(W/2,H*.45,H*.2,W/2,H*.5,H*.8);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.7)');cx.fillStyle=vg;cx.fillRect(0,0,W,H);
 }}
function drawWalker(P,z,ph,name,open){const sc=W*.62/z;const [fx,fy]=P(0,-1.6,z);const bob=Math.abs(Math.sin(ph))*sc*.03;
 const u=sc/100;cx.save();cx.translate(fx,fy-bob);
 // sombra larga hacia la cámara
 cx.save();cx.globalAlpha=.55;const sg=cx.createLinearGradient(0,0,0,H-fy);sg.addColorStop(0,'rgba(0,0,0,.9)');sg.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=sg;cx.beginPath();cx.moveTo(-14*u,0);cx.lineTo(14*u,0);cx.lineTo(60*u+(H-fy)*.15,H-fy);cx.lineTo(-60*u-(H-fy)*.15,H-fy);cx.fill();cx.restore();
 const sw=Math.sin(ph)*.34,lim=(x,y,len,ang,w)=>{cx.save();cx.translate(x,y);cx.rotate(ang);cx.beginPath();cx.roundRect?cx.roundRect(-w/2,0,w,len,w/2):cx.rect(-w/2,0,w,len);cx.fill();cx.restore()};
 const body=()=>{cx.beginPath();
  // piernas y brazos (detrás del torso)
  lim(-7*u,-92*u,46*u,sw,12*u);lim(-7*u,-48*u,46*u,sw*.6+.05,10*u);lim(7*u,-92*u,46*u,-sw,12*u);lim(7*u,-48*u,46*u,-sw*.6+.05,10*u);
  lim(-21*u,-150*u,58*u,-sw*.7+.08,9*u);lim(21*u,-150*u,58*u,sw*.7-.08,9*u);
  // torso (camiseta) y pantalón
  cx.beginPath();cx.moveTo(-22*u,-152*u);cx.quadraticCurveTo(0,-160*u,22*u,-152*u);cx.lineTo(18*u,-100*u);cx.lineTo(-18*u,-100*u);cx.closePath();cx.fill();
  cx.beginPath();cx.moveTo(-18*u,-102*u);cx.lineTo(18*u,-102*u);cx.lineTo(19*u,-82*u);cx.lineTo(-19*u,-82*u);cx.closePath();cx.fill();
  // cuello y cabeza
  cx.fillRect(-5*u,-166*u,10*u,10*u);cx.beginPath();cx.ellipse(0,-176*u,10*u,12.5*u,0,0,7);cx.fill()};
 // halo (luz de contra) y cuerpo negro
 cx.save();cx.shadowColor=`rgba(255,236,200,${.5*open+.2})`;cx.shadowBlur=Math.min(22,12*u+4);cx.fillStyle='#050403';body();cx.restore();
 cx.fillStyle='#030202';body();
 // apellido en la espalda, apenas iluminado
 const sn=String(name||'').split(' ').slice(-1)[0].toUpperCase();cx.fillStyle=`rgba(231,194,122,${.35+.35*open})`;cx.font=`700 ${Math.max(6,9*u)}px Georgia,serif`;cx.textAlign='center';cx.fillText(sn,0,-136*u,34*u);
 cx.restore()}

/* Estadio: gradas con luces, torres de focos, césped, flashes */
function stadiumScene(){const start=performance.now()/1000;const dots=[];for(let i=0;i<900;i++)dots.push({x:Math.random(),y:Math.pow(Math.random(),.8),r:Math.random(),c:Math.random()<.12});
 return function(){const t=performance.now()/1000-start;const z=1+t*.02;
  const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#05050b');g.addColorStop(.55,'#120a0d');g.addColorStop(1,'#0a0606');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  cx.save();cx.translate(W/2,H*.5);cx.scale(z,z);cx.translate(-W/2,-H*.5);
  // gradas
  const top=H*.14,bot=H*.62;for(let k=0;k<4;k++){const y0=top+(bot-top)*k/4,y1=top+(bot-top)*(k+1)/4;const tg=cx.createLinearGradient(0,y0,0,y1);tg.addColorStop(0,`rgb(${22+k*6},${14+k*4},${16+k*4})`);tg.addColorStop(1,`rgb(${12+k*4},${8+k*3},${9+k*3})`);cx.fillStyle=tg;cx.beginPath();cx.moveTo(-W*.1,y0+20);cx.quadraticCurveTo(W/2,y0-18,W*1.1,y0+20);cx.lineTo(W*1.1,y1+20);cx.quadraticCurveTo(W/2,y1-18,-W*.1,y1+20);cx.fill()}
  cx.save();cx.globalCompositeOperation='lighter';for(const d of dots){const y=top+(bot-top)*d.y,tw=.3+.7*Math.abs(Math.sin(t*2+d.r*40));cx.fillStyle=d.c?`rgba(255,250,240,${.55*tw})`:`rgba(${200+55*d.r|0},${140+60*d.r|0},${120},${.18*tw})`;cx.fillRect(d.x*W,y+Math.sin(d.x*3.14)*-14,d.c?1.6:1.2,d.c?1.6:1.2)}
  // flashes de fotógrafos
  for(let i=0;i<3;i++)if(Math.random()<.18){const x=Math.random()*W,y=top+(bot-top)*Math.random();const fg=cx.createRadialGradient(x,y,0,x,y,26);fg.addColorStop(0,'rgba(255,255,255,.9)');fg.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=fg;cx.fillRect(x-26,y-26,52,52)}
  // torres de focos y haces
  [[.1,.06],[.9,.06]].forEach(([fx,fy])=>{const x=fx*W,y=fy*H;for(let i=0;i<4;i++)for(let j=0;j<3;j++){cx.fillStyle='rgba(255,252,240,.95)';cx.fillRect(x-18+i*10,y+j*7,7,4)}
   const lg=cx.createRadialGradient(x,y+8,2,x,y+8,W*.5);lg.addColorStop(0,'rgba(255,245,220,.55)');lg.addColorStop(.2,'rgba(255,230,180,.12)');lg.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=lg;cx.fillRect(x-W*.5,y-W*.5,W,W);
   const bg=cx.createLinearGradient(x,y,W/2,H*.8);bg.addColorStop(0,'rgba(255,240,210,.16)');bg.addColorStop(1,'rgba(255,240,210,0)');cx.fillStyle=bg;cx.beginPath();cx.moveTo(x-6,y);cx.lineTo(x+6,y);cx.lineTo(W/2+W*.35*(fx<.5?-.2:1),H*.85);cx.lineTo(W/2-W*.35*(fx<.5?1:-.2),H*.85);cx.fill()});
  cx.restore();
  // césped
  const py=H*.62;for(let i=0;i<9;i++){const a=i/9,b=(i+1)/9;const yA=py+(H-py)*a*a,yB=py+(H-py)*b*b;cx.fillStyle=i%2?'#14381f':'#184426';cx.fillRect(0,yA,W,yB-yA+1)}
  cx.strokeStyle='rgba(235,245,235,.45)';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(0,py+8);cx.lineTo(W,py+8);cx.stroke();
  const hz=cx.createLinearGradient(0,py-40,0,py+60);hz.addColorStop(0,'rgba(255,230,190,0)');hz.addColorStop(.5,'rgba(255,230,190,.10)');hz.addColorStop(1,'rgba(255,230,190,0)');cx.fillStyle=hz;cx.fillRect(0,py-40,W,100);
  cx.restore();
  const vg=cx.createRadialGradient(W/2,H*.4,H*.15,W/2,H*.45,H*.85);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.72)');cx.fillStyle=vg;cx.fillRect(0,0,W,H);
 }}
/* bandera ondeando (sobre la escena actual) */
function flagLayer(flags,base){const off=flags.map(fl=>{const c=document.createElement('canvas');c.width=220;c.height=170;const g=c.getContext('2d');g.font='150px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';const mi=/<img[^>]*src="([^"]+)"/.exec(fl||'');if(mi){const im=new Image();im.onload=()=>{const h=104,w=im.width*h/im.height;g.drawImage(im,110-w/2,92-h/2,w,h)};im.src=mi[1]}else g.fillText(fl,110,92);return c});
 const start=performance.now()/1000;return function(){const t=performance.now()/1000-start;const k=eout(clamp(t/.6,0,1));const n=off.length,fw=Math.min(W*.42,190)*(n>1?.82:1),fh=fw*.7,gap=18,tot=n*fw+(n-1)*gap;let x0=W/2-tot/2;const y0=H*.2+ (1-k)*30;
  off.forEach((c,i)=>{const x=x0+i*(fw+gap);cx.save();cx.globalAlpha=k;cx.strokeStyle='#c9a24a';cx.lineWidth=2;cx.beginPath();cx.moveTo(x-2,y0-10);cx.lineTo(x-2,y0+fh+30);cx.stroke();
   const sl=48;for(let s=0;s<sl;s++){const sx=s/sl*c.width,sw2=c.width/sl+1,dx=x+s/sl*fw,amp=(s/sl)*fh*.07,dy=Math.sin(s/sl*5.5-t*5.2+i)*amp;cx.drawImage(c,sx,0,sw2,c.height,dx,y0+dy,fw/sl+1,fh);const sh=Math.cos(s/sl*5.5-t*5.2+i)*(s/sl);cx.fillStyle=sh>0?`rgba(255,255,255,${sh*.10})`:`rgba(0,0,0,${-sh*.22})`;cx.fillRect(dx,y0+dy,fw/sl+1,fh)}
   cx.restore()});if(base)base();}}

/* ---------------- Overlay ---------------- */
let root=null,skipFlag=false,running=false;
function mount(){if(!document.getElementById('mx-css')){const s=document.createElement('style');s.id='mx-css';s.textContent=CSS;document.head.appendChild(s)}
 root=document.createElement('div');root.className='mx';root.innerHTML='<canvas></canvas><div class="mx-l" id="mxL"></div><div class="mx-flash"></div><div class="mx-black"></div><div class="mx-sub"></div><button class="mx-skip">Saltar ›</button>';document.body.appendChild(root);
 cv=root.querySelector('canvas');cx=cv.getContext('2d');sizeCv();addEventListener('resize',sizeCv);t0=performance.now();raf=requestAnimationFrame(loop);requestAnimationFrame(()=>root.classList.add('on'));
 skipFlag=false;root.querySelector('.mx-skip').onclick=()=>{skipFlag=true;SND.crowdStop()};return root.querySelector('#mxL')}
function unmount(){return new Promise(r=>{if(!root)return r();root.classList.remove('on');SND.crowdStop();setTimeout(()=>{cancelAnimationFrame(raf);removeEventListener('resize',sizeCv);root&&root.remove();root=null;scene=null;parts=[];running=false;r()},240)})}
const wait=ms=>new Promise(r=>{if(skipFlag)return r();const t=setTimeout(r,ms),iv=setInterval(()=>{if(skipFlag){clearTimeout(t);clearInterval(iv);r()}},40);setTimeout(()=>clearInterval(iv),ms+50)});
const el=(L,cls,html)=>{const d=document.createElement('div');d.className=cls;if(html!=null)d.innerHTML=html;L.appendChild(d);return d};
const flash=()=>{const f=root.querySelector('.mx-flash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on')};
const sub=(html,on=true,top=false)=>{const s=root.querySelector('.mx-sub');if(html!=null)s.innerHTML=html;s.classList.toggle('top',top);s.classList.toggle('on',on)};
const preload=srcs=>Promise.all(srcs.filter(Boolean).map(s=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>r();i.src=s;if(i.complete)r()})));
const A=s=>CFG.base+s;

function cardBlock(L,p,{back=false}={}){const w=el(L,'mx-cardw');w.innerHTML=`<div class="mx-glow"></div><div class="mx-card" style="transform:rotateY(${back?180:70}deg) translateZ(-220px)"><div class="f">${window.MANITA_CARD?MANITA_CARD.render(p,{src:A(p.card)}):`<img src="${A(p.card)}" alt="${esc(p.ap)}">`}</div><div class="b"><img src="${A('assets/brand/escudo.webp')}" alt=""></div></div>`;return w}
function infoBlock(L,p){const nat=(p.paises||[]).join(' · ');return el(L,'mx-info',`<div class="n">${esc(p.ap)}</div><div class="a">«${esc(p.apodo||'')}»</div><div class="d">${p.stage?esc(p.stage.d):(POSN[p.pos]||p.pos)} · ${esc(nat)}${p.pen?` · ${p.pen} % penaltis`:''}</div>`)}
async function showCard(w,info,variant){const c=w.querySelector('.mx-card'),g=w.querySelector('.mx-glow');const from=variant==1?'rotateY(-70deg) translateX(-30%)':variant==2?'rotateX(55deg) translateY(30%)':'rotateY(70deg) translateZ(-220px)';
 c.style.transition='none';c.style.transform=from;c.style.filter='blur(6px) brightness(2)';void c.offsetWidth;c.style.transition='';c.style.opacity=1;c.style.transform='none';c.style.filter='none';g.style.opacity=1;SND.reveal();
 setTimeout(()=>{c.classList.add('shine');const r=w.getBoundingClientRect();sparks(r.left+r.width/2,r.top+r.height*.45,70,{spd:6,life:1.4})},450);await wait(500);info.classList.add('on')}

/* ================= FICHAJE ================= */
async function fichaje({p,club,roberto,tito}){if(running)return;running=true;SND.unlock();
 const L=mount();const reduced=CFG.reduced();const variant=Math.floor(Math.random()*3);const warm=pick([[255,226,170],[255,236,200],[255,214,150]]);
 await preload([A('assets/manolo/trato.webp'),A(p.card),A('assets/tito/avatar.webp'),A('assets/brand/escudo.webp')]);
 const crestSVG=club&&club.crest?`<svg viewBox="-60 -60 120 120">${club.crest}</svg>`:'';
 if(!reduced){
  // 1 · despacho
  const bg=el(L,'mx-bg');bg.style.backgroundImage=`url(${A('assets/manolo/trato.webp')})`;bg.animate([{transform:'scale(1.04)'},{transform:'scale(1.14) translateY(-2%)'}],{duration:2600,easing:'ease-out',fill:'forwards'});el(L,'mx-vig');
  const doc=el(L,'mx-doc',`<h4>CONTRATO DE INCORPORACIÓN</h4><div class="r">Club: <b>${esc(club.name)}</b><br>Futbolista: <b>${esc(p.ap)}</b> «${esc(p.apodo||'')}»<br>Representante: Roberto Cambiazo</div><div class="ln" style="width:92%"></div><div class="ln" style="width:84%"></div><div class="r" style="font-size:10.5px;line-height:1.4;color:#6b5638;margin-top:8px">Cláusula 7. El representante no se hace responsable de los penaltis fallados, de los pronósticos de Tito ni de cualquier cosa que haya dicho antes de firmar.</div><div class="ln" style="width:70%"></div><svg viewBox="0 0 200 46"><path d="M4 34 C18 6 26 44 38 22 S52 8 58 30 S74 40 84 18 C90 8 96 36 104 28 S120 14 128 30 C134 40 146 20 156 24 S176 34 196 16"/></svg><div class="sg">Firma del presidente</div><div class="mx-stamp">ACUERDO<br>CERRADO<br>✦</div>`);
  await wait(250);doc.classList.add('on');sub(`<small>ROBERTO CAMBIAZO</small>«${esc(roberto)}»`,true,true);
  await wait(600);const path=doc.querySelector('path'),len=path.getTotalLength();path.style.strokeDasharray=len;path.style.strokeDashoffset=len;path.getBoundingClientRect();path.style.transition='stroke-dashoffset .7s ease-in-out';path.style.strokeDashoffset=0;SND.sign();
  await wait(780);doc.querySelector('.mx-stamp').classList.add('on');setTimeout(()=>{SND.stamp();doc.classList.add('mx-shake');const r=doc.querySelector('.mx-stamp').getBoundingClientRect();sparks(r.left+r.width/2,r.top+r.height/2,26,{spd:3,col:'200,60,70',life:.7})},120);
  await wait(650);sub(null,false);SND.whoosh(true);bg.animate([{opacity:1,transform:'scale(1.14)'},{opacity:0,transform:'scale(1.5)'}],{duration:380,fill:'forwards'});doc.animate([{opacity:1},{opacity:0,transform:'translateY(40%) rotate(-6deg)'}],{duration:320,fill:'forwards'});
  await wait(360);L.innerHTML='';
  // 2 · túnel
  if(!skipFlag){SND.crowdStart();scene=tunnelScene({speed:1.25+Math.random()*.25,warm,name:p.ap});await wait(2000)}
  // 3 · salida al estadio
  flash();SND.crowdUp();SND.applause(2.6,1);scene=stadiumScene();
  if(!skipFlag){const nat=el(L,'mx-nat',`<div style="height:${Math.min(innerWidth*.42,190)*.7+10}px"></div><div class="k">${(p.paises||[]).length>1?'NACIONALIDADES':'NACIONALIDAD'}</div><div class="cn">${esc((p.paises||[]).join(' · '))}</div>`);const st=scene;scene=flagLayer(p.flags||[],null);const fl=scene;scene=()=>{st();fl()};
   await wait(150);nat.classList.add('on');SND.hit();await wait(1050);nat.style.opacity=0;await wait(250);scene=st;nat.remove()}
 } else {scene=stadiumScene()}
 // 4 · carta
 L.innerHTML='';const w=cardBlock(L,p),info=infoBlock(L,p);
 if(skipFlag||reduced){const c=w.querySelector('.mx-card');c.style.transition='opacity .4s';c.style.transform='none';c.style.opacity=1;w.querySelector('.mx-glow').style.opacity=1;info.classList.add('on');SND.reveal()}
 else{await showCard(w,info,variant)}
 SND.motif();
 await wait(skipFlag?0:700);
 // 5 · bienvenido al club
 const wel=el(L,'mx-wel',`<div class="h">${crestSVG}<div>BIENVENIDO A<b>${esc(club.name)}</b></div></div>${tito?`<div class="mx-tito"><img src="${A('assets/tito/avatar.webp')}" alt="Tito Pizarra"><div><small>TITO PIZARRA</small>«${esc(tito)}»</div></div>`:''}<button class="mx-btn">Continuar</button>`);
 requestAnimationFrame(()=>wel.classList.add('on'));root.querySelector('.mx-skip').style.display='none';SND.crowdStop();
 await new Promise(r=>wel.querySelector('button').onclick=r);await unmount()}

/* ================= SOBRE ================= */
const THEMES={manita:{a1:'#4a0f19',a2:'#8a2433'},baltico:{a1:'#132433',a2:'#2b4f66'},porteros:{a1:'#10291d',a2:'#245a3e'},pasaporte:{a1:'#2a1838',a2:'#5a3473'},jornada:{a1:'#3a2410',a2:'#7a5222'}};
async function sobre({items,theme}){if(running)return;running=true;SND.unlock();const L=mount();const reduced=CFG.reduced();theme=theme||{};const th=THEMES[theme.key]||THEMES.manita;
 await preload(items.map(i=>A(i.p.card)).concat([A('assets/brand/escudo.webp')]));
 // escenario: foco cenital
 scene=(()=>{const st=performance.now()/1000;return()=>{const t=performance.now()/1000-st;cx.fillStyle='#030203';cx.fillRect(0,0,W,H);const g=cx.createRadialGradient(W/2,H*.42,10,W/2,H*.46,H*.6);g.addColorStop(0,'rgba(120,40,50,.35)');g.addColorStop(.5,'rgba(40,14,18,.25)');g.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  cx.save();cx.globalCompositeOperation='lighter';const c=cx.createLinearGradient(W/2,0,W/2,H*.8);c.addColorStop(0,'rgba(255,235,200,.10)');c.addColorStop(1,'rgba(255,235,200,0)');cx.fillStyle=c;cx.beginPath();cx.moveTo(W/2-30,0);cx.lineTo(W/2+30,0);cx.lineTo(W/2+W*.45,H*.82);cx.lineTo(W/2-W*.45,H*.82);cx.fill();
  for(let i=0;i<14;i++){const x=(Math.sin(i*91.7+t*.15)*.5+.5)*W,y=((i*0.137+t*.03)%1)*H;cx.fillStyle='rgba(255,220,170,.08)';cx.fillRect(x,y,1.5,1.5)}cx.restore()}})();
 const flags=[...new Set(items.flatMap(i=>i.p.flags||[]))].slice(0,4).join(' ');
 const P3=el(L,'mx-pack3d',`<div class="mx-pack" style="transform:translateY(40px) scale(.72) rotateX(10deg);--a1:${th.a1};--a2:${th.a2}"><div class="mx-pk"><div class="wm">MANITA</div><img class="em" src="${A('assets/brand/escudo.webp')}" alt=""><div class="lb"><b>${esc(theme.title||'Sobre de la Manita')}</b><span>${esc(theme.sub||items.length+(items.length>1?' futbolistas':' futbolista'))}</span></div></div><div class="mx-strip"></div><div class="mx-slit"></div></div>`);
 el(L,'mx-refl');const hint=el(L,'mx-hint','DESLIZA O TOCA PARA ABRIR');
 const pack=P3.querySelector('.mx-pack');
 if(!reduced){requestAnimationFrame(()=>{pack.style.transform='none'});SND.whoosh(true);await wait(1100);pack.animate([{transform:'translateY(0) rotateZ(0)'},{transform:'translateY(-8px) rotateZ(-.6deg)'},{transform:'translateY(0) rotateZ(0)'}],{duration:2600,iterations:Infinity,easing:'ease-in-out'})}
 else pack.style.transform='none';
 hint.classList.add('on');
 if(!skipFlag)await new Promise(res=>{let x0=null,done=false;const go=()=>{if(done)return;done=true;res()};P3.onpointerdown=e=>{x0=e.clientX};P3.onpointerup=e=>{go()};P3.onpointermove=e=>{if(x0!=null&&Math.abs(e.clientX-x0)>30)go()};const iv=setInterval(()=>{if(skipFlag){clearInterval(iv);go()}},60)});
 hint.classList.remove('on');
 // abrir
 if(!reduced&&!skipFlag){const strip=P3.querySelector('.mx-strip'),slit=P3.querySelector('.mx-slit');SND.tear();strip.classList.add('off');await wait(160);slit.classList.add('on');const r=slit.getBoundingClientRect();sparks(r.left+r.width/2,r.top,90,{spd:7,up:3,life:1.5});P3.querySelector('.mx-pk').classList.add('mx-shake');SND.shimmer();
  await wait(650);flash();SND.hit();pack.getAnimations().forEach(a=>a.cancel());pack.style.transition='transform .5s cubic-bezier(.5,0,.8,.4),opacity .5s';pack.style.transform='translateY(70%) scale(.9)';pack.style.opacity=0;await wait(450)}
 L.innerHTML='';
 // revelar uno a uno
 let all=false;
 for(let k=0;k<items.length&&!all;k++){const it=items[k],p=it.p;L.innerHTML='';
  if(!reduced&&!skipFlag){const base=scene;const nat=el(L,'mx-nat',`<div style="height:${Math.min(innerWidth*.42,190)*.7+10}px"></div><div class="k">${(p.paises||[]).length>1?'NACIONALIDADES':'NACIONALIDAD'}</div><div class="cn">${esc((p.paises||[]).join(' · '))}</div>`);const fl=flagLayer(p.flags||[],null);scene=()=>{base();fl()};
   requestAnimationFrame(()=>nat.classList.add('on'));SND.hit();await wait(950);nat.style.opacity=0;scene=base;
   const pn_=p.stage?p.stage.v:(POSN[p.pos]||p.pos);const pos=el(L,'mx-pos',`<i>${p.stage?p.stage.k:'POSICIÓN'}</i>${pn_}`);pos.style.fontSize=`min(64px,${Math.floor(88/(pn_.length*.78))}vw)`;requestAnimationFrame(()=>pos.classList.add('on'));SND.whoosh(false);await wait(750);pos.style.opacity=0;await wait(200);nat.remove();pos.remove()}
  const w=cardBlock(L,p,{back:true}),info=infoBlock(L,p);const c=w.querySelector('.mx-card');
  if(reduced||skipFlag){c.style.transition='opacity .3s';c.style.transform='none';c.style.opacity=1;info.classList.add('on')}
  else{c.style.opacity=1;c.style.transform='rotateY(180deg) scale(.85)';void c.offsetWidth;await wait(120);c.style.transform='none';w.querySelector('.mx-glow').style.opacity=1;SND.reveal();setTimeout(()=>{c.classList.add('shine');const r=w.getBoundingClientRect();sparks(r.left+r.width/2,r.top+r.height*.45,60,{spd:6,life:1.3})},420);await wait(650);info.classList.add('on')}
  const seal=document.createElement('div');seal.className='mx-seal'+(it.isNew?'':' rep');seal.textContent=it.isNew?'✦ NUEVO EN TU ÁLBUM ✦':'REPETIDO · guárdalo para un intercambio';info.appendChild(seal);if(it.quote){const q=document.createElement('div');q.className='mx-rob';q.innerHTML=`<img src="${A('assets/manolo/avatar.webp')}" alt=""><span></span>`;q.querySelector('span').textContent=it.quote;info.appendChild(q);setTimeout(()=>q.classList.add('on'),skipFlag?0:650)}
  await wait(skipFlag?0:200);seal.classList.add('on');if(it.isNew){SND.album();SND.motif()}else SND.coins(3);
  const last=k==items.length-1;const ctl=el(L,'mx-ctl',last?`<button class="mx-btn">${items.length>1?'Ver todos':'Continuar'}</button>`:`<div class="mx-row"><button class="mx-btn g" data-a="all">Revelar todos</button><button class="mx-btn" data-a="next">Siguiente · ${k+2} de ${items.length}</button></div>`);
  info.style.top='auto';info.style.bottom='calc(max(18px,env(safe-area-inset-bottom)) + 66px)';
  requestAnimationFrame(()=>ctl.classList.add('on'));
  const a=await new Promise(r=>{ctl.querySelectorAll('button').forEach(b=>b.onclick=()=>{SND.unlock();r(b.dataset.a||'end')})});
  skipFlag=false;if(a=='all')all=true;if(last&&items.length==1){await unmount();return}
 }
 // resumen
 L.innerHTML='';root.querySelector('.mx-skip').style.display='none';
 const grid=el(L,'mx-grid',items.map(it=>`<div class="c">${window.MANITA_CARD?MANITA_CARD.render(it.p,{src:A(it.p.card)}):`<img src="${A(it.p.card)}" alt="${esc(it.p.ap)}">`}${it.isNew?'<i>NUEVO</i>':'<i class="rep">REPETIDO</i>'}${esc(it.p.ap)}</div>`).join(''));
 const ctl=el(L,'mx-ctl',`<div style="text-align:center;font:700 12px system-ui;letter-spacing:.18em;color:#d9b26a;margin-bottom:10px">${items.filter(i=>i.isNew).length} NUEVOS · ${items.filter(i=>!i.isNew).length} REPETIDOS</div><button class="mx-btn">Continuar</button>`);
 requestAnimationFrame(()=>{grid.classList.add('on');ctl.classList.add('on')});SND.album();
 await new Promise(r=>ctl.querySelector('button').onclick=r);await unmount()}

window.MANIM={config(o){Object.assign(CFG,o||{})},fichaje,sobre,sound:SND,get running(){return running}};
})();
