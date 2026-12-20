/* Cambios pedidos con el modo Notas (dic 2026):
   · FRM Studio en el inicio: al bajar, las fotos de los proyectos se agrandan hasta ocupar toda la pantalla y el texto desaparece (al subir, al revés).
   · Galería flotante al final de la tienda: cada columna se mueve a distinta velocidad al bajar. */
(function(){
const QUIETO=matchMedia('(prefers-reduced-motion: reduce)').matches;
let base=null;
const suave=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
function medir(z){const car=z.querySelector('#car'),sec=z.querySelector('#estudio');car.style.transform='none';
  const s=sec.getBoundingClientRect(),c=car.getBoundingClientRect();base={x:c.left-s.left,y:c.top-s.top,w:c.width,h:c.height,z};
  /* si el bloque no entra en la pantalla (celus muy chicos) no hacemos el zoom */
  z.classList.toggle('zr-off',sec.scrollHeight>innerHeight+4)}
function zoom(){const z=document.getElementById('zr');if(!z||QUIETO)return;const car=z.querySelector('#car'),sec=z.querySelector('#estudio');if(!car||!sec)return;
  if(!base||base.z!==z)medir(z);if(z.classList.contains('zr-off')){car.style.transform='';return}
  const r=z.getBoundingClientRect(),run=z.offsetHeight-innerHeight,p=suave(run>0?Math.min(1,Math.max(0,-r.top/run)):0);
  const W=sec.clientWidth,H=sec.clientHeight,S=Math.max(W/base.w,H/base.h)*1.002,k=1+(S-1)*p;
  const dx=(W/2-(base.x+base.w/2))*p,dy=(H/2-(base.y+base.h/2))*p;
  car.style.transform=`translate(${dx}px,${dy}px) scale(${k})`;
  z.style.setProperty('--zp',p.toFixed(3));z.style.setProperty('--zk',(1/k).toFixed(4));z.classList.toggle('zr-full',p>.55)}
function flota(){if(QUIETO)return;document.querySelectorAll('.fgal').forEach(s=>{const r=s.getBoundingClientRect();if(r.bottom<-200||r.top>innerHeight+200)return;
  const p=(innerHeight-r.top)/(innerHeight+r.height);s.querySelectorAll('.fg-col').forEach(c=>{c.style.transform=`translateY(${((p-.5)*(+c.dataset.v||0)*900).toFixed(1)}px)`})})}
let raf=0;const tick=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;zoom();flota()})};
addEventListener('scroll',tick,{passive:true});
addEventListener('resize',()=>{base=null;tick()},{passive:true});
new MutationObserver(()=>{base=null;setTimeout(tick,80);setTimeout(tick,700)}).observe(document.getElementById('app')||document.body,{childList:true});
tick();
/* "También te puede gustar": flechas para correr los productos */
function flechas(){document.querySelectorAll('.more2:not([data-ar])').forEach(s=>{s.dataset.ar=1;const t=s.querySelector('.more-t');if(!t)return;
  const b=(c,tx,d)=>{const x=document.createElement('button');x.type='button';x.className='more-ar '+c;x.textContent=tx;x.setAttribute('aria-label',d>0?'Ver más productos':'Ver productos anteriores');x.onclick=()=>t.scrollBy({left:d*t.clientWidth*.75});s.appendChild(x);return x};
  const p=b('pv','‹',-1),n=b('nx','›',1),u=()=>{p.disabled=t.scrollLeft<4;n.disabled=t.scrollLeft+t.clientWidth>=t.scrollWidth-4};t.addEventListener('scroll',u,{passive:true});setTimeout(u,300)})}
new MutationObserver(()=>setTimeout(flechas,100)).observe(document.getElementById('app')||document.body,{childList:true});setTimeout(flechas,800);
/* el aviso "bajá para conocer…" se va apenas bajás */
addEventListener('scroll',()=>{const h=document.querySelector('.hs-hint');if(h&&scrollY>40)h.classList.add('fuera')},{passive:true});
})();
