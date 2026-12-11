/* ---------- Tienda: efectos al bajar, encabezado que se esconde, pie del celu ----------
   · .ap2 aparece cuando entra en pantalla.
   · .lee: el texto se va "leyendo" (las palabras se ponen negras a medida que bajás).
   · El encabezado se esconde al bajar (en el inicio, después de Destacados) y vuelve al subir.
   · Pie en el celu: Ayuda y Legales se abren y cierran. */
(function(){
const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15,rootMargin:'0px 0px -6% 0px'}):null;
function partir(el){if(el.dataset.lw)return;el.dataset.lw=1;const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),T=[];while(w.nextNode())T.push(w.currentNode);
  T.forEach(t=>{if(!t.textContent.trim())return;const f=document.createDocumentFragment();t.textContent.split(/(\s+)/).forEach(s=>{if(!s)return;if(/^\s+$/.test(s))f.appendChild(document.createTextNode(s));else{const sp=document.createElement('span');sp.className='w';sp.textContent=s;f.appendChild(sp)}});t.parentNode.replaceChild(f,t)})}
/* palabra que cae: cada letra en su cajita */
function cae(el){if(el.dataset.ch)return;el.dataset.ch=1;let n=0;const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),T=[];while(w.nextNode())T.push(w.currentNode);
  T.forEach(t=>{const f=document.createDocumentFragment();[...t.textContent].forEach(c=>{if(/\s/.test(c)){f.appendChild(document.createTextNode(c));return}const s=document.createElement('span');s.className='ch';s.style.setProperty('--i',n++);s.textContent=c;f.appendChild(s)});t.parentNode.replaceChild(f,t)})}
function preparar(){document.querySelectorAll('.cae').forEach(cae);document.querySelectorAll('.ap2:not(.in),.cae:not(.in),.obs:not(.in)').forEach(e=>{if(io)io.observe(e);else e.classList.add('in')});document.querySelectorAll('.lee').forEach(partir);leer()}
function leer(){const vh=innerHeight;document.querySelectorAll('.lee').forEach(el=>{const r=el.getBoundingClientRect();if(r.bottom<-200||r.top>vh+200)return;
  /* empieza cuando el texto entra por abajo (85%) y termina cuando su final llega a la mitad de la pantalla */
  const p=Math.max(0,Math.min(1,(vh*0.85-r.top)/Math.max(1,(vh*0.85-vh*0.45)+r.height))),W=el.querySelectorAll('.w'),n=Math.round(p*W.length);
  W.forEach((s,i)=>s.classList.toggle('on',i<n))})}
/* encabezado */
let y0=scrollY;function hdr(){const y=scrollY,b=document.body,home=b.classList.contains('home'),dest=home&&document.querySelector('#app .hs');
  const lim=home?(dest?dest.getBoundingClientRect().bottom+y:innerHeight):300,abajo=y>y0+4,arriba=y<y0-4;
  if(b.classList.contains('menu-on')||b.classList.contains('fopen')||y<lim){b.classList.remove('hdr-off')}else if(abajo)b.classList.add('hdr-off');else if(arriba)b.classList.remove('hdr-off');
  if(Math.abs(y-y0)>4)y0=y}
let raf=0;addEventListener('scroll',()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;leer();hdr()})},{passive:true});
addEventListener('resize',leer,{passive:true});
/* cada vez que la tienda dibuja una pantalla */
new MutationObserver(()=>{clearTimeout(window.__t2);window.__t2=setTimeout(preparar,60)}).observe(document.getElementById('app')||document.body,{childList:true});
addEventListener('hashchange',()=>document.body.classList.remove('hdr-off'));
/* pie del celu: Ayuda y Legales se despliegan */
document.addEventListener('click',e=>{const k=e.target.closest&&e.target.closest('.ftr .f-acc .k');if(!k||innerWidth>720)return;k.parentElement.classList.toggle('open')});
/* fotos de las colecciones del inicio: van pasando solas */
setInterval(()=>{if(document.hidden)return;document.querySelectorAll('.cl2-sl').forEach(w=>{const im=[...w.querySelectorAll('img')];if(im.length<2)return;const r=w.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const i=Math.max(0,im.findIndex(x=>x.classList.contains('on')));im[i].classList.remove('on');im[(i+1)%im.length].classList.add('on')})},4200);
/* FRM Studio: arrastrando el dedo (o el mouse apretado) por los puntitos se van viendo los proyectos */
{let on=false;const pick=e=>{const el=document.elementFromPoint(e.clientX,e.clientY),b=el&&el.closest&&el.closest('[data-scrub] [data-car]');if(b&&typeof carGo==='function'){carGo(+b.dataset.car);if(typeof carStart==='function')carStart()}};
  document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('[data-scrub]')){on=true;pick(e)}},true);
  document.addEventListener('pointermove',e=>{if(on)pick(e)},{passive:true});
  ['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{on=false},true));}
if(document.readyState!=='loading')preparar();else document.addEventListener('DOMContentLoaded',preparar);
})();
/* categorías: giran solas muy despacio en la compu (se frenan con el mouse encima) */
{let last=0,acc=0;const run=t=>{const tr=document.getElementById('cst');if(tr&&innerWidth>720&&!document.hidden&&!tr.matches(':hover')&&last){acc+=(t-last)*0.018;if(acc>=1){const k=Math.floor(acc);acc-=k;const d=tr.querySelector('.dup'),half=d?d.offsetLeft-tr.firstElementChild.offsetLeft:0;tr.scrollLeft+=k;if(half>0&&tr.scrollLeft>=half)tr.scrollLeft-=half}}last=t;requestAnimationFrame(run)};requestAnimationFrame(run)}
