/* Cambios pedidos con el modo Notas (dic 2026). */
(function(){
const QUIETO=matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOUSE=matchMedia('(hover:hover) and (pointer:fine)').matches;
const COMPU=()=>innerWidth>720;
const lim=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const suave=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;

/* FRM Studio: al bajar, la foto se agranda hasta ocupar toda la pantalla y el texto desaparece (al subir, al revés).
   Arranca cuando el bloque está al 30% de llegar arriba. */
let base=null;
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function medir(z){z.classList.add('zr-on');const car=z.querySelector('#car'),sec=z.querySelector('#estudio');car.style.transform='none';
  const s=sec.getBoundingClientRect(),c=car.getBoundingClientRect();base={x:c.left-s.left,y:c.top-s.top,w:c.width,h:c.height,z};
  const K=[...sec.children].map(e=>e.getBoundingClientRect()),alto=Math.max(...K.map(r=>r.bottom))-Math.min(...K.map(r=>r.top));if(!z.classList.contains('zr-x'))z.classList.toggle('zr-off',alto+40>sec.clientHeight||sec.clientHeight>innerHeight+60);if(z.classList.contains('zr-off'))z.classList.remove('zr-on')}
function zoom(){const z=document.getElementById('zr');if(!z||QUIETO||IOS)return;const car=z.querySelector('#car'),sec=z.querySelector('#estudio');if(!car||!sec)return;
  if(!base||base.z!==z)medir(z);if(z.classList.contains('zr-off')){car.style.transform='';return}
  {const zt=z.getBoundingClientRect(),stt=sec.getBoundingClientRect().top;if(zt.top<-60&&zt.bottom>innerHeight+60&&Math.abs(stt)>8){z.classList.add('zr-off','zr-x');z.classList.remove('zr-on');car.style.transform='';return}}
  const r=z.getBoundingClientRect(),antes=innerHeight*.3,run=z.offsetHeight-innerHeight+antes-innerHeight*1.4,p=suave(lim((antes-r.top)/run));
  const st=sec.getBoundingClientRect().top,W=sec.clientWidth,H=innerHeight,S=Math.max(W/base.w,H/base.h)*1.002,k=1+(S-1)*p;
  const dx=(W/2-(base.x+base.w/2))*p,dy=((H/2-st)-(base.y+base.h/2))*p;
  car.style.transform=`translate(${dx}px,${dy}px) scale(${k})`;
  z.style.setProperty('--zp',p.toFixed(3));z.style.setProperty('--zk',(1/k).toFixed(4))}

/* fotos que crecen al aparecer: Acero y Laqueados (de 72% a 100%) y FORMA Nacional (de 20% a 100%, en la compu) */
function crecen(){
  document.querySelectorAll('.cl2-im').forEach(el=>{const r=el.getBoundingClientRect();if(r.top>innerHeight+50||r.bottom<-50)return;
    const p=suave(lim((innerHeight-r.top)/(innerHeight*.75)));el.style.transform=`scale(${(.72+.28*p).toFixed(4)})`});
  document.querySelectorAll('.fn3 .st2-im').forEach(el=>{const r=el.getBoundingClientRect();if(r.top>innerHeight+50||r.bottom<-50)return;
    if(!COMPU()){const p=suave(lim((innerHeight-r.top)/(innerHeight*.7)));el.style.transform=`scale(${(.6+.4*p).toFixed(4)})`;[...el.children].forEach(i=>{i.style.transform='';i.style.opacity=''});return}
    el.style.transform='';const st=el.parentElement,W=st.clientWidth,H=st.clientHeight,p=suave(lim((innerHeight*.8-r.top)/(innerHeight*.6))),e=1-p;
    const S=[[-.06,-.12,.55,-4],[0,.16,.5,3],[.06,-.1,.55,5]];
    [...el.children].forEach((im,i)=>{const s=S[i%3];im.style.transform=`translate(${(s[0]*W*e).toFixed(1)}px,${(s[1]*H*e).toFixed(1)}px) scale(${(s[2]+(1-s[2])*p).toFixed(4)}) rotate(${(s[3]*e).toFixed(2)}deg)`;im.style.opacity=(.6+.4*p).toFixed(3)});
    const cl=st.querySelector('.fn3-cl');if(cl){cl.style.opacity=Math.max(0,1-p*1.8).toFixed(3);cl.style.transform=''}});
  /* "En casas de verdad" (colecciones): las fotos llegan desordenadas y se acomodan en línea */
  document.querySelectorAll('.fg2').forEach(s=>{const r=s.getBoundingClientRect();if(r.top>innerHeight+50||r.bottom<-50)return;
    const p=suave(lim((innerHeight-r.top)/(innerHeight*.65))),e=1-p,m=COMPU()?1:.5;const D=[[-40,90,-5],[30,30,4],[-20,120,-3],[40,50,6],[-30,100,-4],[20,20,3]];
    s.querySelectorAll('.fg2-i').forEach((c,i)=>{const d=D[i%6];c.style.transform=`translate(${(d[0]*e*m).toFixed(1)}px,${(d[1]*e*m).toFixed(1)}px) rotate(${(d[2]*e*m).toFixed(2)}deg)`;c.style.opacity=(.25+.75*p).toFixed(3)})})}
/* FORMA Nacional (compu): el texto de la derecha arranca un 30% más abajo que la palabra "forma" de la izquierda */
function nacAlinear(){const k=document.querySelector(".fn3-k"),l=document.querySelector(".fn3-b .lee");if(!k||!l)return;if(!COMPU()){l.style.marginTop="";return}l.style.marginTop="0px";const d=k.getBoundingClientRect().top+k.offsetHeight*.3-l.getBoundingClientRect().top;l.style.marginTop=Math.max(0,Math.round(d))+"px"}

/* galería flotante de la tienda */
function flota(){document.querySelectorAll('.fgal').forEach(s=>{const r=s.getBoundingClientRect();if(r.bottom<-200||r.top>innerHeight+200)return;
  const p=(innerHeight-r.top)/(innerHeight+r.height);s.querySelectorAll('.fg-col').forEach(c=>{c.style.transform=`translateY(${((p-.5)*(+c.dataset.v||0)*900).toFixed(1)}px)`})})}

let raf=0;const tick=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;zoom();if(!QUIETO){crecen();flota()}})};
let nacT=0;const nac=()=>{clearTimeout(nacT);nacT=setTimeout(nacAlinear,120)};addEventListener("resize",nac);new MutationObserver(()=>{nac();setTimeout(nacAlinear,1200)}).observe(document.getElementById("app")||document.body,{childList:true});nac();
addEventListener('scroll',tick,{passive:true});
addEventListener('resize',()=>{base=null;tick()},{passive:true});
new MutationObserver(()=>{base=null;setTimeout(tick,80);setTimeout(tick,700);setTimeout(flechas,100)}).observe(document.getElementById('app')||document.body,{childList:true});
tick();

/* aviso "bajá para conocer…": se va apenas bajás */
addEventListener('scroll',()=>{const h=document.querySelector('.hs-hint');if(h&&scrollY>40&&!window.__nudge)h.classList.add('fuera')},{passive:true});

/* "También te puede gustar": flechas */
function flechas(){document.querySelectorAll('.more2:not([data-ar])').forEach(s=>{s.dataset.ar=1;const t=s.querySelector('.more-t');if(!t)return;
  const b=(c,tx,d)=>{const x=document.createElement('button');x.type='button';x.className='more-ar '+c;x.textContent=tx;x.setAttribute('aria-label',d>0?'Ver más productos':'Ver productos anteriores');x.onclick=()=>t.scrollBy({left:d*t.clientWidth*.75});s.appendChild(x);return x};
  const p=b('pv','‹',-1),n=b('nx','›',1),u=()=>{p.disabled=t.scrollLeft<4;n.disabled=t.scrollLeft+t.clientWidth>=t.scrollWidth-4};t.addEventListener('scroll',u,{passive:true});setTimeout(u,300)})}
setTimeout(flechas,800);

/* fotos de Acero y Laqueados: pasan solas (cada 2,8 s), con circulitos (pasando el mouse cambian) y con el dedo en el celu */
function cl2Ir(w,i){const im=[...w.querySelectorAll('.cl2-sl img')];if(im.length<2)return;i=(i+im.length)%im.length;im.forEach((m,j)=>m.classList.toggle('on',j===i));w.querySelectorAll('[data-cl2]').forEach((b,j)=>b.classList.toggle('on',j===i));w._t=Date.now()}
const cl2Act=w=>Math.max(0,[...w.querySelectorAll('.cl2-sl img')].findIndex(x=>x.classList.contains('on')));
setInterval(()=>{if(document.hidden)return;document.querySelectorAll('.cl2-im').forEach(w=>{const r=w.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight||Date.now()-(w._t||0)<2500)return;cl2Ir(w,cl2Act(w)+1)})},2800);
document.addEventListener('mouseover',e=>{const b=e.target.closest&&e.target.closest('[data-cl2]');if(b)cl2Ir(b.closest('.cl2-im'),+b.dataset.cl2)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cl2]');if(b){e.preventDefault();e.stopPropagation();cl2Ir(b.closest('.cl2-im'),+b.dataset.cl2)}},true);
{let x0=null,y0=null,w0=null,mov=false;
  document.addEventListener('touchstart',e=>{const w=e.target.closest&&e.target.closest('.cl2-im');if(!w)return;w0=w;x0=e.touches[0].clientX;y0=e.touches[0].clientY;mov=false},{passive:true});
  document.addEventListener('touchend',e=>{if(!w0)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){cl2Ir(w0,cl2Act(w0)+(dx<0?1:-1));mov=true}w0=null},{passive:true});
  document.addEventListener('click',e=>{if(mov&&e.target.closest&&e.target.closest('.cl2-im')){e.preventDefault();e.stopPropagation();mov=false}},true)}

/* cursor en cruz (compu): sobre fotos y videos se pone negro */
if(MOUSE&&!QUIETO){const x=document.createElement('div');x.id='xc';x.setAttribute('aria-hidden','true');document.body.appendChild(x);document.documentElement.classList.add('xc-on');
  let mx=-100,my=-100,f=0;
  addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;x.classList.add('on');const t=e.target;x.classList.toggle('foto',!!(t&&t.closest&&t.closest('img,video,picture,canvas,.hs,.car,.cl2-im,.fg-f,.ph')));
    x.classList.toggle('txt',!!(t&&t.closest&&t.closest('input,textarea,select,[contenteditable]')));if(!f)f=requestAnimationFrame(()=>{f=0;x.style.transform=`translate(${mx}px,${my}px)`})},{passive:true});
  document.addEventListener('mouseleave',()=>x.classList.remove('on'))}

/* al terminar de cargar: la palabra "forma" de la pantalla de carga sube y se acomoda arriba en el medio */
if(!QUIETO&&typeof window.ldHide==='function'){const orig=window.ldHide;let primera=true;
  window.ldHide=function(){const ld=document.getElementById('ld');if(!primera||!ld||ld.classList.contains('off'))return orig();primera=false;
    const w=ld.querySelector('.fcl'),m=document.querySelector('header .mark .fcl');if(!w||!m||!m.offsetParent)return orig();
    const a=w.getBoundingClientRect(),b=m.getBoundingClientRect();const c=w.cloneNode(true);c.className='fcl ld-fly';
    Object.assign(c.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px'});document.body.appendChild(c);
    const wb=w.querySelector('b'),cb=c.querySelector('b');if(wb&&cb){const cs=getComputedStyle(wb);['font-size','line-height','letter-spacing','font-weight','font-family'].forEach(k=>cb.style.setProperty(k,cs.getPropertyValue(k),'important'))}
    const col=getComputedStyle(m).color;m.style.opacity='0';w.style.opacity='0';orig();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{c.style.transform=`translate(${b.left-a.left+(b.width-a.width)/2}px,${b.top-a.top+(b.height-a.height)/2}px) scale(${(b.height/a.height).toFixed(3)})`;c.style.color=col}));
    setTimeout(()=>{m.style.transition='opacity .25s';m.style.opacity='';c.style.opacity='0';setTimeout(()=>{c.remove();w.style.opacity='';m.style.transition=''},300)},1250)}}
})();
/* celu: el menú se cierra solo al bajar la página, al tocar afuera o al cambiar de página */
(function(){if(matchMedia('(hover:hover) and (pointer:fine)').matches)return;const abierto=()=>document.body.classList.contains('menu-on');
  const cerrar=()=>{if(abierto()&&typeof closeMenu==='function')closeMenu()};let y0=0;
  addEventListener('scroll',()=>{if(!abierto()){y0=scrollY;return}if(Math.abs(scrollY-y0)>40)cerrar()},{passive:true});
  document.addEventListener('click',e=>{if(!abierto())return;if(e.target.closest&&(e.target.closest('#mn')||e.target.closest('#menuBtn')))return;cerrar()},true);
  addEventListener('hashchange',cerrar)})();
