/* Notas sobre la web (sólo admins): tocás cualquier parte de la página, escribís qué cambiar y queda un puntito ahí.
   Se guardan en la tabla notas_web (supabase/2026-12-20_notas.sql). Claude las lee, hace los cambios y las marca como hechas. */
(function(){
if(window.__NOTAS)return;window.__NOTAS=1;
const db=()=>typeof sbInit==='function'?sbInit():null;
const H=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pag=()=>(location.hash||'#inicio').split('?')[0];
let ON=false,L=[];
const css=document.createElement('style');css.textContent=`
.nt-b{position:fixed;left:16px;bottom:16px;z-index:9990;display:flex;gap:6px;font:13px/1 "Helvetica Neue",Helvetica,Arial,sans-serif}
.nt-b button{text-transform:none!important;letter-spacing:0!important;border:0;border-radius:99px;padding:11px 16px;background:#141414;color:#fff;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.18);text-transform:none;letter-spacing:0;font:inherit}
.nt-b button.on{background:#6E1F2B}
.nt-bar{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9991;background:#6E1F2B;color:#fff;padding:9px 16px;border-radius:99px;font:13px "Helvetica Neue",Helvetica,Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.2)}
body.nt-on,body.nt-on *{cursor:crosshair!important}
.nt-p{position:absolute;z-index:9989;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:#6E1F2B;color:#fff;border:2px solid #fff;font:600 12px/22px "Helvetica Neue",Arial,sans-serif;text-align:center;cursor:pointer!important;box-shadow:0 2px 8px rgba(0,0,0,.3)}
.nt-box{position:absolute;z-index:9992;width:min(300px,86vw);background:#fff;color:#141414;border:1px solid #ddd;border-radius:12px;padding:12px;box-shadow:0 10px 30px rgba(0,0,0,.2);font:14px/1.45 "Helvetica Neue",Helvetica,Arial,sans-serif;text-transform:none;letter-spacing:0;cursor:auto!important}
.nt-box *{cursor:auto!important;text-transform:none!important;letter-spacing:0!important}
.nt-box textarea{width:100%;min-height:90px;border:1px solid #ddd;border-radius:8px;padding:8px;font:inherit;resize:vertical;box-sizing:border-box}
.nt-box .r{display:flex;gap:6px;justify-content:flex-end;margin-top:8px;flex-wrap:wrap}
.nt-box button{border:1px solid #141414;background:#fff;color:#141414;border-radius:99px;padding:6px 12px;font:13px inherit;cursor:pointer!important}
.nt-box button.k{background:#141414;color:#fff}
.nt-box small{color:#77756f;display:block;margin-top:6px}
.nt-ls{position:fixed;left:16px;bottom:64px;z-index:9992;width:min(340px,90vw);max-height:60vh;overflow:auto;background:#fff;border:1px solid #ddd;border-radius:12px;padding:12px;box-shadow:0 10px 30px rgba(0,0,0,.2);font:13.5px/1.4 "Helvetica Neue",Helvetica,Arial,sans-serif;text-transform:none;letter-spacing:0}
.nt-ls a{display:block;padding:8px 0;border-bottom:1px solid #eee;color:#141414;text-decoration:none}.nt-ls a small{color:#77756f;display:block}`;
document.head.appendChild(css);

/* dónde se tocó: un camino al elemento + la posición dentro de él (así el punto sigue en su lugar si cambia el ancho) */
function camino(el){const p=[];while(el&&el!==document.body&&p.length<12){let i=1,s=el;while((s=s.previousElementSibling))if(s.tagName===el.tagName)i++;p.unshift(el.tagName.toLowerCase()+':nth-of-type('+i+')');el=el.parentElement}return 'body>'+p.join('>')}
function donde(n){let el=null;try{el=document.querySelector(n.sel)}catch(e){}
  if(el){const r=el.getBoundingClientRect();if(r.width||r.height)return {x:r.left+scrollX+n.fx*r.width,y:r.top+scrollY+n.fy*r.height}}
  return {x:n.px*innerWidth,y:n.py}}

const bar=document.createElement('div');bar.className='nt-b';bar.innerHTML='<button type="button" data-nt="on">✎ Notas</button><button type="button" data-nt="ls">≡</button><button type="button" data-nt="vc"></button>';
const vc=()=>{let v=false;try{v=localStorage.getItem('fc_vercli')==='1'}catch(e){}bar.querySelector('[data-nt=vc]').textContent=v?'Viendo: cliente':'Viendo: PRO';return v};document.body.appendChild(bar);
const cerrarBox=()=>document.querySelectorAll('.nt-box,.nt-ls').forEach(b=>b.remove());
function modo(v){ON=v;document.body.classList.toggle('nt-on',v);bar.querySelector('[data-nt=on]').classList.toggle('on',v);bar.querySelector('[data-nt=on]').textContent=v?'✓ Listo':'✎ Notas';
  document.querySelector('.nt-bar')?.remove();if(v){const b=document.createElement('div');b.className='nt-bar';b.textContent='Tocá donde quieras dejar una nota';document.body.appendChild(b)}}
async function cargar(){const c=db();if(!c)return;const {data}=await c.from('notas_web').select('*').eq('estado','abierta').order('id');L=data||[];pintar()}
function pintar(){document.querySelectorAll('.nt-p').forEach(p=>p.remove());const ac=L.filter(n=>n.pagina===pag());
  bar.querySelector('[data-nt=ls]').textContent='≡ '+L.length;
  ac.forEach(n=>{const d=donde(n),p=document.createElement('div');p.className='nt-p';p.textContent=L.indexOf(n)+1;p.style.left=d.x+'px';p.style.top=d.y+'px';p.dataset.id=n.id;document.body.appendChild(p)})}
function caja(x,y,html){cerrarBox();const b=document.createElement('div');b.className='nt-box';b.innerHTML=html;b.style.left=Math.min(x,scrollX+innerWidth-320)+'px';b.style.top=(y+16)+'px';document.body.appendChild(b);return b}

document.addEventListener('click',async e=>{
  const t=e.target;
  if(t.closest('.nt-b')){const k=t.closest('button')?.dataset.nt;cerrarBox();
    if(k==='on')modo(!ON);
    if(k==='vc'){try{localStorage.setItem('fc_vercli',vc()?'0':'1')}catch(e){}location.reload();return}
    if(k==='ls'){const b=document.createElement('div');b.className='nt-ls';b.innerHTML=L.length?'<b>Notas abiertas</b>'+L.map((n,i)=>`<a href="${H(n.pagina)}" data-ntgo="${n.id}">${i+1}. ${H(n.texto.slice(0,90))}<small>${H(n.pagina)} · ${new Date(n.created_at).toLocaleDateString('es-AR')}</small></a>`).join(''):'No hay notas abiertas.';document.body.appendChild(b)}
    return}
  if(t.closest('.nt-ls')){if(t.closest('[data-ntgo]'))setTimeout(()=>{cerrarBox();setTimeout(pintar,900)},50);return}
  if(t.closest('.nt-box')){const b=t.closest('.nt-box'),k=t.closest('button')?.dataset.k;if(!k)return;e.preventDefault();
    if(k==='x')return cerrarBox();
    const c=db();
    if(k==='ok'){const tx=b.querySelector('textarea').value.trim();if(!tx)return;const n=JSON.parse(b.dataset.n);n.texto=tx.slice(0,2000);const {data,error}=await c.from('notas_web').insert(n).select().single();if(error){alert('No se pudo guardar: '+error.message);return}L.push(data);cerrarBox();pintar();return}
    const id=+b.dataset.id;
    if(k==='hecha'||k==='borrar'){if(k==='borrar'&&!confirm('¿Borrar esta nota?'))return;const q=k==='hecha'?c.from('notas_web').update({estado:'resuelta'}).eq('id',id):c.from('notas_web').delete().eq('id',id);const {error}=await q;if(!error){L=L.filter(n=>n.id!==id);cerrarBox();pintar()}return}
    if(k==='edit'){const n=L.find(x=>x.id===id),tx=b.querySelector('textarea').value.trim();const {error}=await c.from('notas_web').update({texto:tx}).eq('id',id);if(!error){n.texto=tx;cerrarBox()}return}
    return}
  if(t.closest('.nt-p')){e.preventDefault();e.stopPropagation();const n=L.find(x=>x.id===+t.closest('.nt-p').dataset.id);if(!n)return;
    const b=caja(e.pageX,e.pageY,`<b>Nota ${L.indexOf(n)+1}</b><textarea>${H(n.texto)}</textarea><small>${new Date(n.created_at).toLocaleString('es-AR')}</small><div class="r"><button data-k="borrar">Borrar</button><button data-k="edit">Guardar cambios</button><button data-k="hecha" class="k">Hecha ✓</button></div>`);b.dataset.id=n.id;return}
  if(!ON)return;
  e.preventDefault();e.stopPropagation();
  const el=t.closest('*'),r=el.getBoundingClientRect();
  const n={pagina:pag(),sel:camino(el),fx:r.width?(e.clientX-r.left)/r.width:0,fy:r.height?(e.clientY-r.top)/r.height:0,px:e.pageX/innerWidth,py:e.pageY,ancho:innerWidth,elemento:(el.innerText||el.alt||el.tagName).trim().slice(0,160)};
  const b=caja(e.pageX,e.pageY,`<b>Nueva nota</b><textarea placeholder="¿Qué querés cambiar acá?"></textarea><div class="r"><button data-k="x">Cancelar</button><button data-k="ok" class="k">Guardar</button></div>`);
  b.dataset.n=JSON.stringify(n);b.querySelector('textarea').focus();
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){cerrarBox();if(ON)modo(false)}});
let tm=null;const re=()=>{clearTimeout(tm);tm=setTimeout(pintar,400)};
addEventListener('hashchange',()=>{cerrarBox();setTimeout(pintar,900)});addEventListener('resize',re);
new MutationObserver(re).observe(document.getElementById('app')||document.body,{childList:true,subtree:false});
vc();cargar();
})();
