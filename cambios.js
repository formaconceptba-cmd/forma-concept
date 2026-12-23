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
  /* FORMA Nacional: las 3 fotos, una al lado de la otra, arrancan al 70% y crecen hasta su tamaño cuando el bloque llega abajo de todo de la pantalla */
  document.querySelectorAll('.fn3 .st2-im').forEach(el=>{const st=el.parentElement,r=st.getBoundingClientRect();if(r.top>innerHeight+50||r.bottom<-50)return;
    el.style.transform='';[...el.children].forEach(i=>{i.style.transform='';i.style.opacity=''})}); /* tanda 18: sin animación */
  /* "En casas de verdad": las fotos crecen hasta su tamaño al aparecer */
  document.querySelectorAll('.fg3').forEach(s=>{const t=s.querySelector('.fg3-t');if(!t)return;const r=t.getBoundingClientRect();if(r.top>innerHeight+50||r.bottom<-50)return;
    const p=suave(lim((innerHeight-r.top)/(innerHeight*.7)));t.style.transform=`scale(${(.82+.18*p).toFixed(4)})`;t.style.opacity=(.4+.6*p).toFixed(3)})}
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
  addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;x.classList.add('on');const t=e.target;
    x.classList.toggle('txt',!!(t&&t.closest&&t.closest('input,textarea,select,[contenteditable]')));if(!f)f=requestAnimationFrame(()=>{f=0;x.style.transform=`translate(${mx}px,${my}px)`})},{passive:true});
  document.addEventListener('mouseleave',()=>x.classList.remove('on'))}

/* al terminar de cargar: la palabra "forma" de la pantalla de carga sube y se acomoda arriba en el medio */
if(!QUIETO&&typeof window.ldHide==='function'){const orig=window.ldHide;let vuela=false;
  window.ldHide=function(){const ld=document.getElementById('ld');if(vuela||!ld||ld.classList.contains('off'))return orig();vuela=true;setTimeout(()=>{vuela=false},1700);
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

/* ---- tanda 9 (21/12/2026) ---- */
(function(){
const TOQUE=!matchMedia('(hover:hover) and (pointer:fine)').matches;
/* celu: al bajar se esconde el encabezado (FORMA); al subir vuelve */
{let y0=scrollY;addEventListener('scroll',()=>{if(innerWidth>720){document.body.classList.remove('hdr-fuera');return}const y=scrollY,d=y-y0;if(Math.abs(d)<6)return;
  document.body.classList.toggle('hdr-fuera',d>0&&y>90&&!document.body.classList.contains('menu-on'));y0=y},{passive:true})}

/* "Registrate en la comunidad y accedé a tu regalo": abre el cartel de la comunidad */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-nlp]');if(!a||typeof nlpAbrir!=='function')return;e.preventDefault();
  if(typeof closeCart==='function')closeCart();if(typeof closeMenu==='function'&&document.body.classList.contains('menu-on'))closeMenu();setTimeout(()=>nlpAbrir(true),250)},true);

/* "En casas de verdad": puntitos que siguen a la foto, y se pasan tocándolos */
document.addEventListener('scroll',e=>{const t=e.target;if(!t.classList||!t.classList.contains('fg3-t'))return;const it=[...t.children];if(!it.length)return;
  const c=t.scrollLeft+t.clientWidth/2;let k=0,b=1e9;it.forEach((x,i)=>{const d=Math.abs(x.offsetLeft+x.offsetWidth/2-c);if(d<b){b=d;k=i}});
  t.parentElement.querySelectorAll('[data-fg3]').forEach((x,i)=>x.classList.toggle('on',i===k))},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fg3]');if(!b)return;const t=b.closest('.fg3').querySelector('.fg3-t'),x=t.children[+b.dataset.fg3];
  if(x)t.scrollTo({left:x.offsetLeft-(t.clientWidth-x.offsetWidth)/2,behavior:'smooth'})});
/* compu: arrastrar con el mouse */
{let d=null;document.addEventListener('mousedown',e=>{const t=e.target.closest&&e.target.closest('.fg3-t');if(!t)return;d={t,x:e.clientX,s:t.scrollLeft,m:0};t.style.scrollSnapType='none';e.preventDefault()});
  addEventListener('mousemove',e=>{if(!d)return;d.m=e.clientX-d.x;d.t.scrollLeft=d.s-d.m});
  addEventListener('mouseup',()=>{if(!d)return;const t=d.t,it=[...t.children],c=t.scrollLeft+t.clientWidth/2;let k=0,b=1e9;it.forEach((x,i)=>{const q=Math.abs(x.offsetLeft+x.offsetWidth/2-c);if(q<b){b=q;k=i}});
    if(Math.abs(d.m)>40)k=Math.max(0,Math.min(it.length-1,k+(d.m<0&&it[k].offsetLeft+it[k].offsetWidth/2<c+5?0:0)));t.scrollTo({left:it[k].offsetLeft-(t.clientWidth-it[k].offsetWidth)/2,behavior:'smooth'});setTimeout(()=>t.style.scrollSnapType='',500);d=null})}

/* celu: tocar la foto del producto la abre en grande; con dos dedos se hace zoom y con uno se mueve */
let mov=0;document.addEventListener('touchstart',e=>{mov=0},{passive:true});document.addEventListener('touchmove',()=>{mov++},{passive:true});
document.addEventListener('click',e=>{const sl=e.target.closest&&e.target.closest('.psw-s, #pmain'),im=sl&&sl.querySelector('img');if(!im||mov>3||(!TOQUE&&innerWidth>720))return;
  const L=[...document.querySelectorAll('.psw-s img')].map(i=>i.currentSrc||i.src);const ini=Math.max(0,L.indexOf(im.currentSrc||im.src));if(!L.length)return;abrir(L.length?L:[im.src],ini)});
function abrir(L,ini){document.getElementById('lbx')?.remove();const d=document.createElement('div');d.id='lbx';d.className='lbx';d.setAttribute('role','dialog');d.setAttribute('aria-label','Foto en grande');
  d.innerHTML=`<button type="button" class="lbx-x" aria-label="Cerrar">×</button><div class="lbx-t">${L.map(u=>`<div class="lbx-s"><img src="${u}" alt="" draggable="false"></div>`).join('')}</div>${L.length>1?`<div class="lbx-d">${L.map((u,i)=>`<i class="${i===ini?'on':''}"></i>`).join('')}</div>`:''}`;
  document.body.appendChild(d);document.documentElement.classList.add('lbx-on');const t=d.querySelector('.lbx-t');requestAnimationFrame(()=>{t.scrollLeft=t.clientWidth*ini;d.classList.add('on')});
  const cerrar=()=>{d.classList.remove('on');document.documentElement.classList.remove('lbx-on');setTimeout(()=>d.remove(),250)};d.querySelector('.lbx-x').onclick=cerrar;
  t.addEventListener('scroll',()=>{const i=Math.round(t.scrollLeft/t.clientWidth);d.querySelectorAll('.lbx-d i').forEach((x,j)=>x.classList.toggle('on',j===i))},{passive:true});
  d.querySelectorAll('.lbx-s').forEach(s=>{const img=s.querySelector('img');let k=1,x=0,y=0,g=null,ult=0;
    const pon=()=>{const W=s.clientWidth,H=s.clientHeight;k=Math.min(5,Math.max(1,k));if(k===1){x=0;y=0}else{const mx=W*(k-1),my=H*(k-1);x=Math.min(0,Math.max(-mx,x));y=Math.min(0,Math.max(-my,y))}
      img.style.transform=`translate(${x}px,${y}px) scale(${k})`;s.classList.toggle('zoom',k>1);t.classList.toggle('quieto',k>1)};
    const rel=p=>{const r=s.getBoundingClientRect();return {x:p.clientX-r.left,y:p.clientY-r.top}};
    s.addEventListener('touchstart',e=>{const T=e.touches;if(T.length===2){const a=rel(T[0]),b=rel(T[1]);g={tipo:2,d:Math.hypot(a.x-b.x,a.y-b.y),c:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},k0:k,x0:x,y0:y}}
      else if(T.length===1){const a=rel(T[0]);g={tipo:1,p:a,x0:x,y0:y};const ahora=Date.now();if(ahora-ult<280){if(k>1){k=1}else{k=2.5;x=a.x-(a.x)*2.5;y=a.y-(a.y)*2.5}img.style.transition='transform .25s';pon();setTimeout(()=>img.style.transition='',260);g=null}ult=ahora}},{passive:true});
    s.addEventListener('touchmove',e=>{if(!g)return;const T=e.touches;
      if(g.tipo===2&&T.length===2){e.preventDefault();const a=rel(T[0]),b=rel(T[1]),dd=Math.hypot(a.x-b.x,a.y-b.y),c={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
        const nk=Math.min(5,Math.max(1,g.k0*dd/g.d)),f=nk/g.k0;k=nk;x=c.x-(g.c.x-g.x0)*f;y=c.y-(g.c.y-g.y0)*f;pon()}
      else if(g.tipo===1&&T.length===1&&k>1){e.preventDefault();const a=rel(T[0]);x=g.x0+a.x-g.p.x;y=g.y0+a.y-g.p.y;pon()}},{passive:false});
    s.addEventListener('touchend',e=>{if(e.touches.length===0)g=null;else if(e.touches.length===1&&k>1){const a=rel(e.touches[0]);g={tipo:1,p:a,x0:x,y0:y}}},{passive:true})})}

/* admin: cambiar el zoom de cada foto de categoría (Sillas, Sillones, Mesas…) desde la misma web */
function zoomAdmin(){if(typeof ISADM==='undefined'||!ISADM)return;document.querySelectorAll('.cs a[data-cz]:not(.dup):not([data-czo])').forEach(a=>{a.dataset.czo=1;const n=a.dataset.cz;
  const z=()=>Math.round((parseFloat(getComputedStyle(a).getPropertyValue('--z'))||1.9)*100);
  const b=document.createElement('span');b.className='cz-ad';b.innerHTML=`<button type="button" data-czd="-10" aria-label="Menos zoom">−</button><em>${z()}%</em><button type="button" data-czd="10" aria-label="Más zoom">+</button>`;a.appendChild(b);
  b.addEventListener('click',async e=>{e.preventDefault();e.stopPropagation();const k=e.target.closest('[data-czd]');if(!k)return;const v=Math.max(50,Math.min(400,z()+ +k.dataset.czd));
    document.querySelectorAll(`.cs a[data-cz="${CSS.escape(n)}"]`).forEach(x=>x.style.setProperty('--z',v/100));b.querySelector('em').textContent=v+'%';if(typeof CFGT!=='undefined')CFGT['cat_zoom_'+n]=String(v);
    clearTimeout(b._t);b._t=setTimeout(async()=>{try{const {error}=await sbInit().from('config_tienda').upsert({key:'cat_zoom_'+n,value:String(v)});if(typeof toast==='function')toast(error?'No se pudo guardar el zoom':'Zoom de '+n+' guardado: '+v+'%')}catch(_){}},700)},true)})}
new MutationObserver(()=>setTimeout(zoomAdmin,300)).observe(document.getElementById('app')||document.body,{childList:true});setTimeout(zoomAdmin,1500);setTimeout(zoomAdmin,4000);
})();

/* ---- tanda 10 (21/12/2026) ---- */
(function(){
const lim=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),suave=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2,QUIETO=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pag=()=>(location.hash||'#inicio').slice(1).split('?')[0];
/* cada vez que volvés al inicio, la palabra "forma" aparece en grande y sube al encabezado */
addEventListener('hashchange',()=>{const h=pag();if(QUIETO||!(h===''||h==='inicio'))return;const ld=document.getElementById('ld');if(!ld||typeof ldShow!=='function')return;
  scrollTo(0,0);ldShow();setTimeout(()=>{if(typeof ldHide==='function')ldHide()},900)});

/* en las páginas con foto de portada (colecciones, Nacional, Studio, Profesionales, Comunidad) el encabezado va sin fondo, sobre la foto */

function sobre(){const h=pag(),a=document.getElementById('app'),f=a&&a.firstElementChild,c=f?f.className:'',b=document.body.classList;
  const osc=/\bcolx\b/.test(c)||/\bfs\b/.test(c)||/\bnacl\b/.test(c),cla=/\bprj\b/.test(c)||/\bcm\b/.test(c)||/\bctg\b/.test(c);
  b.toggle('sobre',osc||cla);b.toggle('sobre-osc',osc);b.toggle('pg-pro',h==='proyectos');b.toggle('lnd',/\bcolx\b/.test(c));sol()}
/* el fondo blanco del encabezado aparece recién cuando pasaste la primera foto entera (y al subir se va de nuevo) */
function sol(){const b=document.body.classList;if(!b.contains('sobre'))return b.remove('sol');const f=document.getElementById('app').firstElementChild;if(!f)return;
  const hero=/\bprj\b/.test(f.className)?f:(f.firstElementChild||f),hh=(document.querySelector('header')||{}).offsetHeight||52;b.toggle('sol',scrollY>hero.offsetHeight-hh)}
new MutationObserver(()=>{sobre();const g=document.getElementById('gftBar');if(g&&typeof animBar==='function')setTimeout(()=>animBar(g,300),50)}).observe(document.getElementById('app'),{childList:true});
addEventListener('hashchange',()=>setTimeout(sobre,50));addEventListener('scroll',sol,{passive:true});addEventListener('resize',sol);sobre();

/* menús de arriba (Comunidad, Studio, Profesionales): al hacer clic no quedan abiertos cuando el mouse sale */
document.addEventListener('click',e=>{const d=e.target.closest&&e.target.closest('.dd');if(d)setTimeout(()=>{if(document.activeElement&&d.contains(document.activeElement))document.activeElement.blur()},0)});

/* carrito: "accedé a tu regalo" cierra el carrito y lleva a sumarse a la comunidad */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.csum-rg')&&typeof closeCart==='function')closeCart()},true);

/* Clientes / En casas de verdad: 6 fotos verticales al 60%, desparramadas; al llegar a la mitad de las fotos crecen y quedan una al lado de la otra;
   después pasan solas despacio (y con el dedo) */
const J=[[0,-30,-3],[0,40,2],[0,-10,4],[0,55,-2],[0,-40,3],[0,20,-4]];
function fg4(){document.querySelectorAll('.fg4').forEach(s=>{const v=s.querySelector('.fg4-v'),t=s.querySelector('.fg4-t');if(!v||!t)return;const r=v.getBoundingClientRect();if(r.top>innerHeight+60||r.bottom<-60)return;
  const it=[...t.children],n=it.length/2,W=v.clientWidth,w=it[0].offsetWidth,g=parseFloat(getComputedStyle(t).columnGap)||14;
  const p=1,e=0;s._p=p; /* tanda 17: sin animación, las fotos quedan quietas en su lugar */
  it.forEach((c,i)=>{const k=i%n,x=k*(w+g)-v.scrollLeft,x0=W*(Math.min(k,5)+.5)/6-w/2,j=J[k%6],vis=k<6&&i<n;
    c.style.transform=e>.001?`translate(${((x0-x)*e).toFixed(1)}px,${(j[1]*e).toFixed(1)}px) scale(${(.6+.4*p).toFixed(4)}) rotate(${(j[2]*e).toFixed(2)}deg)`:'';
    c.style.opacity=vis?1:p.toFixed(3);const cap=c.querySelector('figcaption');if(cap)cap.style.opacity=p.toFixed(3)});
  v.classList.toggle('listo',p>.999)})}
let raf=0;const tick=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;fg4()})};addEventListener('scroll',tick,{passive:true});addEventListener('resize',tick);
new MutationObserver(()=>{setTimeout(tick,100);setTimeout(tick,800)}).observe(document.getElementById('app'),{childList:true});
/* pasan solas: se corren de a poco y vuelven a empezar sin que se note (las fotos están dos veces) */
let quieto=0;['touchstart','mousedown','wheel'].forEach(ev=>addEventListener(ev,e=>{if(e.target.closest&&e.target.closest('.fg4-v'))quieto=Date.now()},{passive:true}));
(function anda(){document.querySelectorAll('.fg4-v.listo.anda').forEach(v=>{if(v.matches(':hover')||Date.now()-quieto<2500)return;const r=v.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
  const h=v.scrollWidth/2;v.scrollLeft+=.5;if(v.scrollLeft>=h)v.scrollLeft-=h});requestAnimationFrame(anda)})();
document.addEventListener('scroll',e=>{const v=e.target;if(v.classList&&v.classList.contains('anda')){const h=v.scrollWidth/2;if(v.scrollLeft>=h)v.scrollLeft-=h}},true);
})();

/* ---- tanda 17 (22/12/2026) ---- */
(function(){
/* menú del celu: Colecciones, Tienda y FORMA se abren de a uno; lo demás queda borroso */
document.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('[data-mng]');if(!h)return;e.stopPropagation();e.preventDefault();
  const g=h.closest('.mn-g'),mn=document.getElementById('mn'),ab=!g.classList.contains('ab');
  mn.querySelectorAll('.mn-g').forEach(x=>{x.classList.toggle('ab',x===g&&ab);const b=x.querySelector('[data-mng]');if(b)b.setAttribute('aria-expanded',x===g&&ab)});
  mn.classList.toggle('foco',ab)},true);
/* al cerrar el menú, vuelve todo cerrado */
new MutationObserver(()=>{if(!document.body.classList.contains('menu-on')){const mn=document.getElementById('mn');if(!mn)return;mn.classList.remove('foco');mn.querySelectorAll('.mn-g.ab').forEach(x=>x.classList.remove('ab'))}}).observe(document.body,{attributes:true,attributeFilter:['class']});
/* renglones del final (comunidad, diseño, gift card): en el celu se abren con el + */
document.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('[data-cta3]');if(!x)return;e.stopPropagation();const i=x.closest('.cta3-i'),ab=!i.classList.contains('ab');i.classList.toggle('ab',ab);x.setAttribute('aria-expanded',ab)},true);
/* selector de colecciones en el celu: se corre con el dedo y queda elegida la del medio */
const MOB=()=>innerWidth<=720;
function cswMid(n){if(!MOB())return;const c=n.getBoundingClientRect(),m=c.left+c.width/2;let best=null,d=1e9;
  n.querySelectorAll('[data-csw]').forEach(b=>{const r=b.getBoundingClientRect(),x=Math.abs(r.left+r.width/2-m);if(x<d){d=x;best=b}});
  if(best&&!best.classList.contains('on')&&typeof cswSel==='function'){n._mov=1;cswSel(best);n._mov=0}}
document.addEventListener('scroll',e=>{const n=e.target;if(!n.classList||!n.classList.contains('csw-n'))return;clearTimeout(n._t);n._t=setTimeout(()=>cswMid(n),140)},true);
function cswCentro(){if(!MOB())return;document.querySelectorAll('.csw-n:not([data-c])').forEach(n=>{const b=n.querySelector('button.on');if(!b)return;n.dataset.c=1;n._mov=1;n.scrollLeft=b.offsetLeft+b.offsetWidth/2-n.clientWidth/2;setTimeout(()=>{n._mov=0},300)})}
new MutationObserver(()=>setTimeout(cswCentro,60)).observe(document.getElementById('app'),{childList:true});setTimeout(cswCentro,600);
/* renglones del final, en la compu: al tocar el título va a la página */
})();
/* tanda 19: si el celular muestra la página guardada en memoria (al volver a la pestaña), se recarga para que arranque siempre con el video y los datos al día */
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
/* tanda 21: el llenado de las promos usa el color elegido del producto (aclarado) */
(()=>{const upd=()=>{const w=document.querySelector('.pfx');if(!w)return;const b=document.querySelector('.chips.sw button.on'),c=b&&b.style.getPropertyValue('--c').trim();const v=c||'';w.querySelectorAll('button').forEach(bt=>{if(!bt.querySelector('.pfx-w')){const k=bt.querySelector('.pfx-i').cloneNode(true);k.classList.add('pfx-w');k.setAttribute('aria-hidden','true');bt.insertBefore(k,bt.querySelector('.pfx-tip'))}});const m=/^#?([0-9a-f]{6})$/i.exec(v),lu=m?(()=>{const n=parseInt(m[1],16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255})():1;w.classList.toggle('osc',lu<.6);{const pd=document.querySelector('.pdp');if(pd){if(v){pd.style.setProperty('--pcol',v);pd.style.setProperty('--pcolt',lu<.6?'#fff':'#141414')}else{pd.style.removeProperty('--pcol');pd.style.removeProperty('--pcolt')}}}if(w.dataset.pfc===v)return;w.dataset.pfc=v;if(v)w.style.setProperty('--pfbg',v);else w.style.removeProperty('--pfbg')};
  new MutationObserver(upd).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});document.addEventListener('click',()=>setTimeout(upd,0))})();
