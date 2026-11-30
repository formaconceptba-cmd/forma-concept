/* ---------- Dólar ----------
   · Dólar del día (oficial, mayorista, MEP, blue) desde dolarapi.com. Vos elegís cuál usar y un colchón %; la última palabra es tuya.
   · Dólar de reposición = ST.tc: con ése se calculan costos, mínimos y sugeridos. Se cambia acá (tarjeta en Costos y parámetros).
   · Dólar pagado: el promedio de los pagos cargados en cada contenedor (eco_movimientos.tc). Se muestra en Pagos y en el Resumen.
   · "Tus precios quedaron atrás": aviso en Inicio si el dólar subió desde la última actualización de precios.
   · Actualizar precios: por el dólar o por un % fijo, por categoría, con vista previa y deshacer.
   Guarda en config_tienda.dolar = {casa, colchon, precios (dólar al que están los precios), hist, ultimo (para deshacer)}. */
(function(){
const CASAS=[['oficial','Oficial (banco)'],['mayorista','Mayorista'],['bolsa','MEP'],['blue','Blue']];
let DV=null,HOY=null,HOYT=0;
const pc=v=>(v>=0?'+':'')+(v*100).toFixed(1).replace('.',',')+'%';
async function cfg(){if(!DV)try{const {data}=await sb.from('config_tienda').select('value').eq('key','dolar').maybeSingle();DV=JSON.parse((data&&data.value)||'{}')||{}}catch(e){return {casa:'oficial',colchon:0,hist:[]}}
  DV.casa=DV.casa||'oficial';DV.colchon=+DV.colchon||0;DV.hist=DV.hist||[];if(!DV.precios&&typeof ST!=='undefined'&&+ST.tc){DV.precios=+ST.tc;guardar()}return DV}
const guardar=()=>sb.from('config_tienda').upsert({key:'dolar',value:JSON.stringify(DV)});
async function hoy(){if(HOY&&Date.now()-HOYT<6e5)return HOY;try{const r=await fetch('https://dolarapi.com/v1/dolares');const a=await r.json();HOY=Object.fromEntries(a.map(x=>[x.casa,x]));HOYT=Date.now()}catch(e){}return HOY}
const ref=()=>{const x=HOY&&HOY[DV.casa];return x&&x.venta?Math.round(x.venta*(1+DV.colchon)):null};
const casaN=c=>(CASAS.find(x=>x[0]===c)||[0,c])[1];

/* cambiar el dólar de reposición */
async function setTC(v){v=Math.round(v);const ant=+ST.tc||v;if(!(v>0))return toast('Número inválido');if(v===ant)return toast('Ya está en '+ars(v));
  const L=(typeof prods!=='undefined'?prods:[]).filter(p=>p.activo&&p.precio_lista>0&&p.precio_minimo>0&&p.linea!=='Nacional');
  const bajo=L.filter(p=>p.precio_lista<p.precio_minimo*v/ant&&p.precio_lista>=p.precio_minimo);
  if(!confirm(`¿Pasar el dólar de ${ars(ant)} a ${ars(v)} (${pc(v/ant-1)})?\n\nCambian el costo, el mínimo sin perder y el sugerido de todos los productos importados. Tus precios de lista NO cambian solos.${bajo.length?`\n\nOjo: ~${bajo.length} producto${bajo.length>1?'s':''} quedaría${bajo.length>1?'n':''} abajo del mínimo y se ocultaría${bajo.length>1?'n':''} de la tienda hasta que actualices precios: ${bajo.slice(0,8).map(p=>p.tipo+' '+p.nombre).join(', ')}${bajo.length>8?'…':''}`:''}`))return false;
  const {error}=await sb.from('settings').upsert({key:'tc',value:v,nota:'Tipo de cambio ARS por USD'});if(error){toast('No se pudo guardar');return false}
  ST.tc=v;if(typeof ECO!=='undefined'&&ECO.par)ECO.par.tc=v;
  DV.hist.unshift({f:new Date().toISOString(),de:ant,a:v,casa:DV.casa,ref:ref()});DV.hist=DV.hist.slice(0,20);await guardar();
  try{if(window.MG){await MG.cargar(true);await MG.syncMinimos()}}catch(e){}
  toast('Dólar actualizado a '+ars(v));return true}

/* tarjeta del dólar (Costos y parámetros y Precios) */
async function tarjeta(host,corta){await cfg();host.innerHTML='<p class="hint">Buscando el dólar de hoy…</p>';await hoy();
  const r=ref(),tc=+ST.tc||0,dif=r&&tc?r/tc-1:null,fx=HOY&&HOY[DV.casa]&&HOY[DV.casa].fechaActualizacion;
  host.innerHTML=`<div class="dl-row">${CASAS.map(([c,n])=>{const x=HOY&&HOY[c];return `<div class="dl-c${c===DV.casa?' on':''}"><span>${n}</span><b>${x?ars(x.venta):'—'}</b><small class="hint">${x?'compra '+ars(x.compra):''}</small></div>`}).join('')}</div>
   ${HOY?`<p class="hint" style="margin:4px 0 12px">Valores de venta. Actualizado ${fx?new Date(fx).toLocaleString('es-AR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'hoy'} (fuente: dolarapi.com).</p>`:'<p class="hint" style="margin:4px 0 12px">No pude traer el dólar de hoy. Podés ponerlo a mano.</p>'}
   <div class="dl-box"><div><span class="hint">El panel calcula con</span><b class="dl-big">${ars(tc)}</b>${dif!=null&&Math.abs(dif)>=0.005?`<span class="dl-dif ${dif>0?'neg':'pos'}">el ${casaN(DV.casa).toLowerCase()}${DV.colchon?' + colchón':''} hoy da ${ars(r)} (${pc(dif)})</span>`:r?'<span class="dl-dif pos">al día ✓</span>':''}</div>
    <div class="dl-f"><label>Usar <select id="dl_casa">${CASAS.map(([c,n])=>`<option value="${c}"${c===DV.casa?' selected':''}>${n}</option>`).join('')}</select></label>
     <label>+ colchón <input id="dl_col" class="num" style="width:56px" value="${String(Math.round(DV.colchon*1000)/10).replace('.',',')}" inputmode="decimal">%</label>
     ${r&&r!==tc?`<button class="btn dk" id="dl_use">Usar ${ars(r)}</button>`:''}
     <label>o a mano $ <input id="dl_man" class="num" style="width:90px" placeholder="${tc}" inputmode="numeric"></label><button class="btn" id="dl_mok">Guardar</button></div></div>
   ${corta?'':`<ul class="bx-ul" style="margin:12px 0 0"><li><b>Dólar de reposición</b> (éste): con el que se calculan el costo, el mínimo sin perder y el sugerido de cada producto. Es el que vas a pagar para reponer.</li>
    <li><b>Colchón</b>: un % extra por si el dólar sube antes de que vuelvas a comprar. 0% = el dólar tal cual.</li>
    <li><b>Dólar pagado</b>: lo que ya pagaste de cada contenedor queda con el dólar de cada pago (Contenedores → 4. Proforma y pagos).</li>
    <li>Cambiar el dólar <b>no cambia tus precios de lista</b>: para eso está <a href="#" id="dl_act">Actualizar precios</a>.</li></ul>
    ${DV.hist.length?`<details class="bx-more" style="margin-top:8px"><summary>Últimos cambios del dólar</summary><div class="wrap"><table class="nosort"><tbody>${DV.hist.map(h=>`<tr><td>${new Date(h.f).toLocaleDateString('es-AR')}</td><td class="n">${ars(h.de)} → <b>${ars(h.a)}</b></td><td class="n">${pc(h.a/h.de-1)}</td></tr>`).join('')}</tbody></table></div></details>`:''}`}`;
  const q=s=>host.querySelector(s),rd=()=>{if(['productos','nacionales'].includes(tab)&&typeof drawProds==='function')drawProds();else tarjeta(host,corta)};
  q('#dl_casa').onchange=async e=>{DV.casa=e.target.value;await guardar();tarjeta(host,corta)};
  q('#dl_col').onchange=async e=>{const v=+String(e.target.value).replace(',','.');if(!isFinite(v)||v<0||v>50)return toast('Poné un % entre 0 y 50');DV.colchon=v/100;await guardar();tarjeta(host,corta)};
  if(q('#dl_use'))q('#dl_use').onclick=async()=>{if(await setTC(r))rd()};
  q('#dl_mok').onclick=async()=>{const v=+String(q('#dl_man').value).replace(/\D/g,'');if(!v)return toast('Poné el dólar a mano, ej. 1650');if(await setTC(v))rd()};
  if(q('#dl_act'))q('#dl_act').onclick=e=>{e.preventDefault();actualizar()}}

/* ---------- Actualizar precios ---------- */
async function actualizar(){await cfg();if(typeof prods==='undefined'||!prods.length){toast('Abrí Productos una vez y volvé a probar');return}
  try{if(window.MG)await MG.cargar()}catch(e){}
  const base=+DV.precios||+ST.tc,dolPc=base?(+ST.tc/base-1):0;
  const d=document.createElement('dialog');d.style.maxWidth='980px';d.style.width='96vw';document.body.appendChild(d);
  const cats=[...new Set(prods.map(p=>p.categoria).filter(Boolean))].sort();
  d.innerHTML=`<div class="dh"><h2>Actualizar precios</h2><button class="btn" data-x>Cerrar</button></div><div class="db">
   <div class="dl-modo"><label class="dl-op"><input type="radio" name="dl_m" value="dolar" ${Math.abs(dolPc)>=0.001?'checked':''}><b>Por el dólar</b><small class="hint">Tus precios están armados con un dólar de ${ars(base)}; hoy calculás con ${ars(ST.tc)}: ${pc(dolPc)}.</small></label>
    <label class="dl-op"><input type="radio" name="dl_m" value="fijo" ${Math.abs(dolPc)<0.001?'checked':''}><b>Un % fijo</b><small class="hint"><input id="dl_pc" class="num" style="width:64px" placeholder="5" inputmode="decimal">% (negativo para bajar)</small></label></div>
   <div class="bar" style="flex-wrap:wrap;gap:8px;margin:10px 0"><label>Qué productos <select id="dl_lin"><option value="imp">Importados</option><option value="nac">Nacionales</option><option value="all">Todos</option></select></label>
    <label>Categoría <select id="dl_cat"><option value="">Todas</option>${cats.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><span class="hint">Redondeado a $1.000.</span></div>
   <div id="dl_prev"></div>
   <div class="bar" style="margin-top:12px;gap:8px"><button class="btn dk" id="dl_ok">Aplicar</button>${DV.ultimo?`<button class="btn" id="dl_undo">Deshacer el último cambio (${new Date(DV.ultimo.f).toLocaleDateString('es-AR')}, ${DV.ultimo.c.length} productos)</button>`:''}<span class="sp"></span></div></div>`;
  const q=s=>d.querySelector(s);let P=[],pct=0;
  const calc=()=>{const modo=d.querySelector('[name=dl_m]:checked').value,lin=q('#dl_lin').value,cat=q('#dl_cat').value;
    pct=modo==='dolar'?dolPc:(+String(q('#dl_pc').value).replace(',','.')||0)/100;
    P=prods.filter(p=>p.precio_lista>0&&(lin==='all'||(lin==='nac')===(p.linea==='Nacional'))&&(!cat||p.categoria===cat)).map(p=>{const n=Math.round(p.precio_lista*(1+pct)/1000)*1000;
      const c=window.MG&&MG.R&&MG.R[p.id]?MG.cuentas(p.id,n,{medio:'mix'}):null,c0=window.MG&&MG.R&&MG.R[p.id]?MG.cuentas(p.id,p.precio_lista,{medio:'mix'}):null;return {p,n,c,c0,min:+p.precio_minimo||(MG.R&&MG.R[p.id]?MG.R[p.id].min:0)}});
    const bajo=P.filter(x=>x.min&&x.n<x.min),cambian=P.filter(x=>x.n!==x.p.precio_lista);
    q('#dl_ok').textContent=cambian.length?`Aplicar ${pc(pct)} a ${cambian.length} producto${cambian.length>1?'s':''}`:'Aplicar';q('#dl_ok').disabled=!cambian.length;
    q('#dl_prev').innerHTML=`${modo==='dolar'&&lin==='nac'?'<p class="hint neg">Ojo: los nacionales no se compran en dólares. Para ellos usá un % fijo.</p>':''}
     ${bajo.length?`<p class="neg" style="margin:0 0 8px">${bajo.length} quedaría${bajo.length>1?'n':''} igual abajo del mínimo sin perder (se ocultan de la tienda).</p>`:''}
     <div class="wrap" style="max-height:52vh"><table class="nosort"><thead><tr><th>Producto</th><th class="n">Hoy</th><th class="n">Nuevo</th><th class="n">Mínimo sin perder</th><th class="n">Margen hoy</th><th class="n">Margen nuevo</th></tr></thead><tbody>
     ${P.map(x=>`<tr><td>${esc(x.p.tipo+' '+x.p.nombre)}${x.p.categoria?`<div class="hint">${esc(x.p.categoria)}</div>`:''}</td><td class="n">${ars(x.p.precio_lista)}</td><td class="n"><b class="${x.min&&x.n<x.min?'neg':''}">${ars(x.n)}</b></td><td class="n hint">${x.min?ars(x.min):'—'}</td><td class="n">${x.c0&&x.c0.margen!=null?pc(x.c0.margen).replace('+',''):'—'}</td><td class="n"><b>${x.c&&x.c.margen!=null?pc(x.c.margen).replace('+',''):'—'}</b></td></tr>`).join('')||'<tr><td colspan="6" class="hint">No hay productos con precio en esta selección.</td></tr>'}</tbody></table></div>
     <p class="hint">El margen es con todos los costos y el dólar de hoy (${ars(ST.tc)}), con la mezcla de pagos de siempre. Cada cambio queda en el historial de precios.</p>`};
  d.querySelectorAll('[name=dl_m],#dl_lin,#dl_cat').forEach(e=>e.onchange=calc);q('#dl_pc').oninput=()=>{d.querySelector('[value=fijo]').checked=true;calc()};
  q('#dl_ok').onclick=async()=>{const C=P.filter(x=>x.n!==x.p.precio_lista);if(!C.length)return;
    if(!confirm(`¿Cambiar el precio de lista de ${C.length} producto${C.length>1?'s':''} (${pc(pct)})? Se ve en la tienda al toque. Después lo podés deshacer.`))return;
    q('#dl_ok').disabled=true;const hechos=[];for(const x of C){const antes=x.p.precio_lista;const {error}=await sb.from('products').update({precio_lista:x.n}).eq('id',x.p.id);if(!error){hechos.push([x.p.id,antes,x.n]);x.p.precio_lista=x.n}}
    DV.ultimo={f:new Date().toISOString(),c:hechos,precios:DV.precios};
    const lin=q('#dl_lin').value,cat=q('#dl_cat').value;if(lin!=='nac'&&!cat)DV.precios=d.querySelector('[name=dl_m]:checked').value==='dolar'?+ST.tc:Math.round((+DV.precios||+ST.tc)*(1+pct));
    await guardar();toast(`Precio cambiado en ${hechos.length}${hechos.length<C.length?` · ${C.length-hechos.length} no se pudieron`:''}`);d.close();d.remove();redrawTab()};
  if(q('#dl_undo'))q('#dl_undo').onclick=async()=>{const U=DV.ultimo;if(!confirm(`¿Volver ${U.c.length} producto${U.c.length>1?'s':''} al precio que tenían antes del ${new Date(U.f).toLocaleDateString('es-AR')}?`))return;
    let ok=0;for(const [id,antes] of U.c){const {error}=await sb.from('products').update({precio_lista:antes}).eq('id',id);if(!error){ok++;const p=prods.find(x=>x.id===id);if(p)p.precio_lista=antes}}
    if(U.precios)DV.precios=U.precios;DV.ultimo=null;await guardar();toast('Volvieron '+ok+' precios');d.close();d.remove();redrawTab()};
  q('[data-x]').onclick=()=>{d.close();d.remove()};calc();d.showModal()}
function redrawTab(){if(tab==='inicio'&&typeof drawInicio==='function')drawInicio(true);else if(['productos','nacionales'].includes(tab)&&typeof drawProds==='function')drawProds();else if(typeof draw==='function')draw()}
window.actualizarPrecios=actualizar;

/* ---------- Dólar pagado de un contenedor ---------- */
function pagado(pe){const MV=(typeof ECO!=='undefined'&&ECO.mov||[]).filter(m=>m.pedido_id===pe.id&&+m.monto_usd&&+m.tc>0);if(!MV.length)return null;
  const usd=MV.reduce((a,m)=>a+Math.abs(+m.monto_usd),0),arsT=MV.reduce((a,m)=>a+Math.abs(+m.monto_usd)*(+m.tc),0);return {usd,ars:arsT,tc:arsT/usd,n:MV.length}}
function pagadoHTML(pe){const x=pagado(pe),tc=+ST.tc||0;if(!x||!tc)return '';const rep=x.usd*tc,dif=rep-x.ars;
  return `<div class="card pad dl-pag"><div><span class="hint">Dólar pagado (promedio de ${x.n} pago${x.n>1?'s':''})</span><b>${ars(Math.round(x.tc))}</b></div><div><span class="hint">Dólar de hoy (reposición)</span><b>${ars(tc)}</b></div>
   <div><span class="hint">Lo que pusiste en pesos</span><b>${ars(x.ars)}</b></div><div><span class="hint">Reponer lo mismo hoy costaría</span><b>${ars(rep)}</b></div>
   <p class="hint" style="grid-column:1/-1;margin:4px 0 0">${Math.abs(dif)<1?'El dólar no se movió desde que pagaste.':dif>0?`El dólar subió ${pc(tc/x.tc-1)} desde que pagaste: reponer esta mercadería hoy cuesta <b>${ars(dif)} más</b>. Esa diferencia no es ganancia para gastar: la vas a necesitar para el próximo contenedor. Por eso los precios se calculan con el dólar de hoy.`:`El dólar bajó ${pc(tc/x.tc-1)} desde que pagaste: reponer hoy cuesta ${ars(-dif)} menos.`}</p></div>`}
if(typeof ecoCaja==='function'){const _c=ecoCaja;ecoCaja=function(pe,r){return pagadoHTML(pe)+_c.apply(this,arguments)}}
if(typeof ecoTablero==='function'){const _t=ecoTablero;ecoTablero=function(pe,r){const h=_t.apply(this,arguments),p=pagadoHTML(pe);if(!p)return h;const i=h.indexOf('<div class="kps">');return i>=0?h.slice(0,i)+p+h.slice(i):h+p}}

/* ---------- Costos y parámetros: la tarjeta reemplaza al renglón del tipo de cambio ---------- */
if(typeof drawEcoPar==='function'){const _p=drawEcoPar;drawEcoPar=async function(){const o=await _p.apply(this,arguments);const m=$('#m');const i=m.querySelector('[data-pk="tc"]');if(i)i.closest('.rw').remove();
  if(!m.querySelector('#dl_card')){const bar=m.querySelector('.bar');const s=document.createElement('section');s.className='bx';s.style.cssText='--cc:var(--c-ventas);margin-bottom:12px';
    s.innerHTML='<header class="bx-h"><i></i><h3>Dólar</h3><span class="hint">vale para todos los contenedores y productos</span></header><div class="bx-b" id="dl_card"></div>';const h=m.querySelector('.bar + p.hint')||bar;h?h.after(s):m.prepend(s);tarjeta(s.querySelector('#dl_card'))}return o}}

/* ---------- Precios y ganancia: dólar + botón Actualizar precios ---------- */
function enPrecios(){if(typeof PRVIEW==='undefined'||PRVIEW!=='precios'||!['productos','nacionales'].includes(tab))return;const m=$('#m'),w=m.querySelector('.prv-w');if(!w||m.querySelector('#dl_pr'))return;
  const s=document.createElement('section');s.className='bx prv-t';s.id='dl_pr';s.style.cssText='--cc:var(--c-ventas);margin-bottom:12px';
  s.innerHTML='<header class="bx-h"><i></i><h3>Dólar y precios</h3><span class="sp"></span><button class="btn dk" id="dl_ap">Actualizar precios</button></header><div class="bx-b" id="dl_pc_h"></div>';w.before(s);
  s.querySelector('#dl_ap').onclick=actualizar;tarjeta(s.querySelector('#dl_pc_h'),true)}
if(typeof drawProds==='function'){const _d=drawProds;drawProds=function(){const r=_d.apply(this,arguments);setTimeout(enPrecios,50);return r}}

/* ---------- Inicio: avisos del dólar ---------- */
async function avisoInicio(){if(tab!=='inicio')return;await cfg();await hoy();const m=$('#m');if(tab!=='inicio'||!m||m.querySelector('#dl_ini'))return;
  const tc=+ST.tc||0,r=ref(),A=[];
  if(r&&tc&&Math.abs(r/tc-1)>=0.02)A.push(`<div class="dl-av"><span>El dólar ${casaN(DV.casa).replace(/ \(.*/,'').toLowerCase()} hoy está <b>${ars(r)}</b>${DV.colchon?' (con colchón)':''}. El panel calcula con <b>${ars(tc)}</b> (${pc(r/tc-1)}).</span><button class="btn dk" data-dl="use">Usar ${ars(r)}</button><button class="btn" data-dl="ver">Ver</button></div>`);
  const b=+DV.precios||0;if(b&&tc&&tc/b-1>=0.02){const L=(typeof prods!=='undefined'?prods:[]).filter(p=>p.activo&&p.precio_lista>0&&p.precio_minimo>0&&p.precio_lista<p.precio_minimo);
    A.push(`<div class="dl-av"><span>Tus precios están armados con un dólar de <b>${ars(b)}</b> y hoy calculás con <b>${ars(tc)}</b>: para mantener el margen, subilos <b>${pc(tc/b-1)}</b>.${L.length?` ${L.length} ya están abajo del mínimo sin perder.`:''}</span><button class="btn dk" data-dl="act">Actualizar precios</button></div>`)}
  if(!A.length)return;m.insertAdjacentHTML('afterbegin',`<div id="dl_ini">${A.join('')}</div>`);
  m.querySelectorAll('[data-dl]').forEach(x=>x.onclick=async()=>{const k=x.dataset.dl;if(k==='act')return actualizar();if(k==='ver'){tab='ecopar';return draw()}if(await setTC(r))drawInicio(true)})}
if(typeof drawInicio==='function'){const _i=drawInicio;drawInicio=async function(){const o=await _i.apply(this,arguments);avisoInicio().catch(()=>{});return o}}

document.head.insertAdjacentHTML('beforeend',`<style>
.dl-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.dl-c{border:1px solid #e4e3df;border-radius:12px;padding:10px 12px;display:grid;gap:2px}.dl-c b{font:500 18px Outfit,sans-serif}.dl-c.on{border-color:#1baf7a;box-shadow:inset 0 0 0 1px #1baf7a}
.dl-box{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center;justify-content:space-between;background:#fafaf8;border-radius:12px;padding:12px 14px}.dl-box>div:first-child{display:grid;gap:2px}.dl-big{font:500 26px Outfit,sans-serif}.dl-dif{font-size:13px}
.dl-f{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.dl-f label{display:flex;gap:6px;align-items:center;font-size:13px}
.dl-modo{display:grid;grid-template-columns:1fr 1fr;gap:10px}.dl-op{border:1px solid #e4e3df;border-radius:12px;padding:12px;display:grid;grid-template-columns:auto 1fr;gap:4px 8px;cursor:pointer}.dl-op input[type=radio]{width:auto}.dl-op small{grid-column:2}
.dl-pag{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px;border-left:4px solid #2f6fdf}.dl-pag>div{display:grid;gap:2px}.tcd .dl-pag{box-shadow:none;background:#fafaf8;border:0;border-left:4px solid #2f6fdf}.dl-pag b{font:500 18px Outfit,sans-serif}
.dl-av{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;background:rgba(214,137,16,.09);border:1px solid #e9c27a;border-left:4px solid #d68910;border-radius:12px;padding:10px 14px;margin:0 0 10px}.dl-av span{flex:1;min-width:240px;font-size:14px}
@media(max-width:700px){.dl-row,.dl-pag{grid-template-columns:1fr 1fr}.dl-modo{grid-template-columns:1fr}}
</style>`);
})();
