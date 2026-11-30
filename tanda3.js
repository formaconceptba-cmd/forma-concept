/* ---------- Tanda 3: colores con pedido, márgenes por caja completa, pedidos (WhatsApp, devoluciones, facturas, seguimiento),
   alertas, cola de facturas, mails editables, envíos y retiro, roturas por caja ---------- */
let ENPED=new Set(),ALIAS=[],FACT=[],CFGT3={};
const costoV=m=>{if(!m)return null;const c=costo(m.fob_usd,m.cbm);return c==null?null:c*(+m.piezas_por_caja||1)};
const pzM=c=>+((typeof byCod==='function'&&byCod(c))||{}).piezas_por_caja||1;
async function loadEnPedido(){if(!CAJAS.length||!PAL.length)await loadSkus();const {data}=await sb.from('eco_ingreso').select('sku_caja,cajas').gt('cajas',0);const bx=new Set((data||[]).map(x=>x.sku_caja));
  ENPED=new Set(CAJAS.filter(k=>bx.has(k.sku_caja)||((STKC[k.sku_caja]||{}).fisico>0)).map(k=>k.sku))}
const varsDe=id=>VARS.filter(v=>v.codigo_master===id&&v.estado!=='discontinuado');
/* un producto sólo se publica si tiene al menos un color FORMA que esté en un pedido (los nacionales no aplican) */
function puedePublicar(p){if(!p||p.linea==='Nacional')return null;const V=varsDe(p.id);
  if(V.length)return V.some(v=>ENPED.has(v.sku)&&v.publicado!==false)?null:'Ningún color publicado de este producto está en un pedido: publicá al menos uno.';
  if((p.colores||[]).some(c=>c[0]==='A definir'))return 'Tiene el color "A definir": no se puede publicar.';
  return 'No tiene colores FORMA en ningún pedido (Maestro → Colores y cajas): no se puede publicar.'}

/* ---- Tienda → Productos: colores desde las variantes, y no dejar publicar lo que no está en un pedido ---- */
if(typeof drawProds==='function'){const _dp=drawProds;drawProds=function(){const r=_dp.apply(this,arguments);t3Prods();return r}}
const addColorRow=(p,nc)=>`<tr class="vrow"><td></td><td colspan="${nc-1}" style="padding:4px 0 10px"><button type="button" class="btn" data-ncol="${esc(p.id)}">+ Color</button></td></tr>`;
async function t3Prods(){await loadEnPedido();const m=$('#m');if(!m)return;
  m.querySelectorAll('tr[data-id]').forEach(tr=>{const p=prods.find(x=>x.id===tr.dataset.id);if(!p)return;const td=tr.querySelector('td.colc'),V=varsDe(p.id);
    if(td&&V.length){td.outerHTML=`<td><div class="hint">${V.length} color${V.length>1?'es':''} ↓</div></td>`;
      /* una fila por color, debajo del producto: foto, stock, fotos y publicado */
      const nc=tr.cells.length;
      tr.insertAdjacentHTML('afterend',V.map(v=>{const en=ENPED.has(v.sku),s=STKV[v.sku]||{},F=Array.isArray(v.fotos)?v.fotos:[],pub=v.publicado!==false;
        return `<tr class="vrow${pub&&en?'':' off'}"><td></td><td colspan="${nc-1}" style="padding-top:6px;padding-bottom:6px"><div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
         <img src="${esc(F[0]||src(p.img))}" alt="" style="width:46px;height:46px;object-fit:cover;background:#eee">
         <span style="display:flex;align-items:center;gap:6px;min-width:170px"><i style="width:14px;height:14px;border-radius:50%;background:${esc(colHex(v.color))};border:1px solid rgba(0,0,0,.15);display:inline-block"></i><b>${esc(p.nombre||'')} · ${esc(colNom(v.color))}</b></span>
         <span class="hint" style="min-width:150px">${en?(s.con_datos?`Stock: <b>${s.disponible}</b>`:'En pedido'):'<span class="neg">No está en ningún pedido</span>'}</span>
         <button type="button" class="lnk" data-vfot="${esc(v.sku)}">Fotos (${F.length})</button>
         <label style="margin:0 0 0 auto;display:flex;gap:6px;align-items:center;white-space:nowrap" title="${en?'Mostrar este color en la tienda':'Para publicarlo tiene que estar en un pedido'}"><input type="checkbox" data-vpub="${esc(v.sku)}" ${pub&&en?'checked':''} ${en?'':'disabled'} style="width:auto"> Publicado</label></div></td></tr>`}).join('')+addColorRow(p,nc))}    else if(td&&p.linea!=='Nacional'){td.insertAdjacentHTML('beforeend','<div class="hint neg">Sin colores FORMA</div>');if(byCod(p.id))tr.insertAdjacentHTML('afterend',addColorRow(p,tr.cells.length))}
    const ck=tr.querySelector('[data-f="activo"]');
    if(ck)tr.addEventListener('change',e=>{if(e.target!==ck||!ck.checked)return;const why=puedePublicar(p);if(why){e.stopPropagation();ck.checked=false;toast(why)}},true)});
  m.querySelectorAll('[data-vcol]').forEach(b=>b.onclick=()=>abrirVariantes(b.dataset.vcol));
  m.querySelectorAll('[data-ncol]').forEach(b=>b.onclick=()=>nuevoColor(prods.find(x=>x.id===b.dataset.ncol)));
  m.querySelectorAll('[data-vpub]').forEach(c=>c.onchange=async()=>{const v=VARS.find(x=>x.sku===c.dataset.vpub);const {error}=await sb.from('variantes').update({publicado:c.checked}).eq('sku',v.sku);if(error){c.checked=!c.checked;return toast('No se pudo guardar')}v.publicado=c.checked;c.closest('tr').classList.toggle('off',!c.checked);toast(c.checked?colNom(v.color)+' publicado en la tienda':colNom(v.color)+' sacado de la tienda')});
  m.querySelectorAll('[data-vfot]').forEach(b=>b.onclick=()=>{const v=VARS.find(x=>x.sku===b.dataset.vfot),p=prods.find(x=>x.id===v.codigo_master)||{id:v.codigo_master};const d=document.createElement('dialog');d.style.maxWidth='640px';d.innerHTML=`<div class="dh"><h2>Fotos · ${esc(p.nombre||p.id)} ${esc(colNom(v.color))}</h2><button class="btn" data-x>Listo</button></div><div class="db"><div id="vcol"></div></div>`;document.body.appendChild(d);d.querySelector('[data-x]').onclick=()=>{d.close();d.remove();drawProds()};d.showModal();pintarVCol(d,p,v.sku)});
  const mal=prods.filter(p=>p.activo&&puedePublicar(p));
  if(mal.length)m.insertAdjacentHTML('afterbegin',`<div class="card pad ibad" style="margin-bottom:12px"><b>${mal.length} producto${mal.length>1?'s':''} publicado${mal.length>1?'s':''} sin colores en un pedido</b><p class="hint" style="margin:4px 0 0">${mal.map(p=>esc(p.tipo+' '+p.nombre)+' ('+esc(p.id)+')').join(' · ')}. Cargales los colores FORMA desde Maestro → Colores y cajas, o despublicalos.</p></div>`)}

/* el selector de colores de la tienda y de profesionales ofrece sólo la paleta FORMA */
if(typeof palette==='function'){const _pal=palette;palette=function(){return PAL.length?new Map(PAL.filter(c=>c.activo).map(c=>[c.nombre,c.hex||'#cfc8bd'])):_pal()}}

/* ---- Colores FORMA: equivalencias con los nombres viejos ---- */
if(typeof drawPaleta==='function'){const _pa=drawPaleta;drawPaleta=async function(){await _pa.apply(this,arguments);await pintarAlias()}}
async function pintarAlias(){const {data}=await sb.from('colores_alias').select('*').order('nombre');ALIAS=data||[];if(!prods.length)await loadProds();
  const uso=n=>prods.filter(p=>(p.colores||[]).some(c=>c[0]===n)).map(p=>p.nombre);
  $('#m').insertAdjacentHTML('beforeend',`<div class="card pad" style="margin-top:16px"><h4>Equivalencias con los nombres viejos de la tienda</h4>
   <p class="hint" style="max-width:820px">La paleta FORMA manda: su código va en el SKU y en la caja de Pailos. Acá se traduce cada nombre viejo a un código. Las sugerencias son por cercanía de tono: revisalas y tildá <b>Confirmado</b>. "A definir" nunca se publica.</p>
   <div class="wrap"><table><thead><tr><th>Nombre viejo</th><th>Equivale a</th><th>Nota</th><th>Confirmado</th><th>Productos que lo usan</th></tr></thead><tbody>
   ${ALIAS.map(a=>`<tr><td><b>${esc(a.nombre)}</b></td><td><select data-alc="${esc(a.nombre)}"><option value="">— sin equivalente —</option>${PAL.map(c=>`<option value="${c.codigo}" ${c.codigo===a.codigo?'selected':''}>${c.codigo} · ${esc(c.nombre)}</option>`).join('')}</select></td>
    <td><input data-aln="${esc(a.nombre)}" value="${esc(a.nota||'')}" style="min-width:200px"></td><td><input type="checkbox" data-alk="${esc(a.nombre)}" ${a.confirmado?'checked':''} style="width:auto"></td><td class="hint">${uso(a.nombre).map(esc).join(', ')||'—'}</td></tr>`).join('')}</tbody></table></div>
   <div class="bar" style="margin-top:10px"><span class="hint">Aplicar reemplaza en la tienda y en el catálogo profesional los nombres viejos <b>confirmados</b> por el nombre FORMA. Los productos con colores cargados en Colores y cajas ya usan la paleta FORMA.</span><span class="sp"></span><button class="btn dk" id="alap">Aplicar equivalencias confirmadas</button></div></div>`);
  const up=async(n,k,v)=>{const {error}=await sb.from('colores_alias').update({[k]:v}).eq('nombre',n);toast(error?'No se pudo guardar':'Guardado');const a=ALIAS.find(x=>x.nombre===n);if(a)a[k]=v};
  $('#m').querySelectorAll('[data-alc]').forEach(s=>s.onchange=()=>up(s.dataset.alc,'codigo',s.value||null));
  $('#m').querySelectorAll('[data-aln]').forEach(i=>i.onchange=()=>up(i.dataset.aln,'nota',i.value.trim()||null));
  $('#m').querySelectorAll('[data-alk]').forEach(i=>i.onchange=()=>up(i.dataset.alk,'confirmado',i.checked));
  $('#alap').onclick=async()=>{const M=Object.fromEntries(ALIAS.filter(a=>a.confirmado&&a.codigo).map(a=>[a.nombre,PAL.find(c=>c.codigo===a.codigo)]));if(!Object.keys(M).length)return toast('No hay equivalencias confirmadas');
    if(!confirm(`Se reemplazan ${Object.keys(M).length} nombres viejos por su color FORMA en la tienda y en el catálogo profesional. ¿Seguimos?`))return;
    let n=0;for(const p of prods){const cs=p.colores||[];if(!cs.some(c=>M[c[0]]))continue;const nu=[];cs.forEach(c=>{const f=M[c[0]];const x=f?[f.nombre,f.hex||c[1]]:c;if(!nu.some(y=>y[0]===x[0]))nu.push(x)});const {error}=await sb.from('products').update({colores:nu}).eq('id',p.id);if(!error){p.colores=nu;n++}}
    const {data:cp}=await sb.from('catalogo_pro').select('codigo,colores');for(const c of cp||[]){if(!c.colores)continue;const ns=String(c.colores).split(',').map(s=>s.trim()).filter(Boolean);if(!ns.some(s=>M[s]))continue;const t=[...new Set(ns.map(s=>M[s]?M[s].nombre:s))].join(', ');const {error}=await sb.from('catalogo_pro').update({colores:t}).eq('codigo',c.codigo);if(!error)n++}
    toast(`Listo: ${n} productos actualizados`);drawPaleta()}}

/* ---- Pedidos: WhatsApp, seguimiento de Pailos, devolución y estado de la factura ---- */
if(typeof drawOrders==='function'){const _do=drawOrders;drawOrders=function(){const r=_do.apply(this,arguments);t3Orders();return r}}
const waNum=t=>{let d=String(t||'').replace(/\D/g,'');if(!d)return '';if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('0'))d=d.slice(1);if(d.startsWith('54'))d=d.slice(2);if(d.startsWith('9'))d=d.slice(1);d=d.replace(/^(\d{2,4})15(\d{6,8})$/,'$1$2');return '549'+d};
const WAMSG={pendiente:o=>`Hola ${o.nombre.split(' ')[0]}! Te escribimos de FORMA Concept por tu pedido #${o.id}. ¿Pudiste hacer la transferencia? Cualquier duda te ayudamos.`,pagado:o=>`Hola ${o.nombre.split(' ')[0]}! Recibimos el pago de tu pedido #${o.id}. Te escribimos para coordinar la entrega: ¿qué día y horario te queda cómodo?`,en_camino:o=>`Hola ${o.nombre.split(' ')[0]}! Tu pedido #${o.id} ya salió.${o.tracking_envio?' Seguimiento: '+o.tracking_envio:''}`,entregado:o=>`Hola ${o.nombre.split(' ')[0]}! ¿Llegó todo bien con tu pedido #${o.id}? Cualquier cosa avisanos.`,cancelado:o=>`Hola ${o.nombre.split(' ')[0]}! Te escribimos por tu pedido #${o.id} de FORMA Concept.`};
const FEST={pendiente:'pendiente de CAE',procesando:'pidiendo CAE',emitida:'emitida',error:'error',manual:'emitida a mano',anulada:'anulada'};
async function t3Orders(){const m=$('#m');if(!m||!m.querySelector('select[data-o]'))return;
  const {data}=await sb.from('facturas').select('*');FACT=data||[];
  const th=m.querySelector('table thead tr');if(th&&!th.querySelector('[data-t3]'))th.insertAdjacentHTML('beforeend','<th data-t3>Factura · acciones</th>');
  m.querySelectorAll('select[data-o]').forEach(s=>{const o=orders.find(x=>x.id===+s.dataset.o);if(!o)return;const tr=s.closest('tr');
    const fs=FACT.filter(f=>f.order_id===o.id).map(f=>`<div class="hint ${f.estado==='error'?'neg':''}">${f.tipo==='NC-B'?'Nota de crédito':'Factura B'}: ${FEST[f.estado]||f.estado}${f.numero?' · '+String(f.pto_vta||'').padStart(4,'0')+'-'+String(f.numero).padStart(8,'0'):''}</div>`).join('');
    const tel=waNum(o.telefono),msg=(WAMSG[o.estado]||WAMSG.cancelado)({...o,nombre:o.nombre||''});
    tr.insertAdjacentHTML('beforeend',`<td style="white-space:nowrap">${fs||'<div class="hint">sin factura</div>'}${o.dni?`<div class="hint">DNI ${esc(o.dni)}</div>`:''}${o.bultos?`<div class="hint">${o.bultos} bulto${o.bultos>1?'s':''}</div>`:''}${o.tracking_envio?`<div class="hint">Seguimiento: ${esc(o.tracking_envio)}</div>`:''}
      ${tel?`<a class="lnk" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(msg)}">WhatsApp</a>`:''}${['pagado','en_camino','entregado','cancelado'].includes(o.estado)?` · <button class="lnk" data-dev="${o.id}">Devolución</button>`:''}</td>`)});
  /* cambio de estado: al pasar a "en camino" pide el seguimiento de Pailos */
  m.querySelectorAll('select[data-o]').forEach(s=>s.onchange=async()=>{const id=+s.dataset.o,o=orders.find(x=>x.id===id),est=s.value;let tr_=null;
    if(est==='en_camino'){tr_=prompt('Código de seguimiento o datos del envío de Pailos (opcional):',o.tracking_envio||'');if(tr_===null){s.value=o.estado;return}}
    if(est==='cancelado'&&!confirm(`¿Cancelar el pedido #${id}?${FACT.some(f=>f.order_id===id&&f.tipo==='B'&&['emitida','manual'].includes(f.estado))?' Ya tiene factura: se genera la nota de crédito en la cola.':''}`)){s.value=o.estado;return}
    const {data:{session}}=await sb.auth.getSession();const rr=await fetch('/api/estado',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({id,estado:est,...(tr_?{tracking_envio:tr_}:{})})});const dd=await rr.json().catch(()=>({}));
    if(!rr.ok){toast(dd.error||'No se pudo cambiar el estado');s.value=o.estado;return}
    o.estado=est;if(tr_)o.tracking_envio=tr_;toast(dd.mail?'Estado actualizado y le avisamos al cliente por mail':'Estado actualizado');drawOrders()});
  m.querySelectorAll('[data-dev]').forEach(b=>b.onclick=()=>abrirDevolucion(orders.find(x=>x.id===+b.dataset.dev)))}
async function abrirDevolucion(o){const {data:prev}=await sb.from('devoluciones').select('*').eq('order_id',o.id).order('created_at');
  const d=document.createElement('dialog');d.style.maxWidth='620px';document.body.appendChild(d);
  d.innerHTML=`<div class="dh"><h2>Devolución · pedido #${o.id}</h2><button class="btn" data-x>Cerrar</button></div><div class="db">
   <p class="hint">La transferencia de vuelta la hacés vos desde el banco o Mercado Pago. Acá queda registrada. Si cancelás el pedido y ya tenía factura, la nota de crédito entra sola en la cola de facturas.</p>
   ${(prev||[]).length?`<div class="card pad" style="margin-bottom:10px"><b>Ya registradas</b>${prev.map(x=>`<div class="hint">${new Date(x.created_at).toLocaleDateString('es-AR')} · ${ars(x.monto)} · ${esc(x.motivo)}${x.transferida_at?' · transferida el '+x.transferida_at:' · falta transferir'}${x.referencia?' · '+esc(x.referencia):''}</div>`).join('')}</div>`:''}
   <label>Motivo</label><select id="dvm"><option>Arrepentimiento</option><option>Producto dañado</option><option>No llegó / demora</option><option>Error en el pedido</option><option>Sin stock</option><option>Otro</option></select>
   <label style="margin-top:8px">Monto a devolver (ARS)</label><input id="dva" class="num" value="${Math.round(o.total)}" inputmode="numeric">
   <label style="margin-top:8px">Fecha en que transferiste (vacío si todavía no)</label><input id="dvf" type="date">
   <label style="margin-top:8px">Referencia de la transferencia</label><input id="dvr" placeholder="N° de operación">
   <label style="margin-top:8px">Nota</label><input id="dvn">
   ${o.estado!=='cancelado'?`<label style="margin-top:10px;display:flex;gap:8px;align-items:center"><input type="checkbox" id="dvc" style="width:auto" checked> Cancelar el pedido (genera la nota de crédito si ya estaba facturado)</label>`:''}
   <div class="bar" style="margin-top:14px"><span class="sp"></span><button class="btn dk" id="dvok">Registrar devolución</button></div></div>`;
  d.querySelector('[data-x]').onclick=()=>{d.close();d.remove()};
  d.querySelector('#dvok').onclick=async()=>{const monto=Math.round(pnum(d.querySelector('#dva').value)||0);if(!(monto>0))return toast('Poné el monto');
    const {error}=await sb.from('devoluciones').insert({order_id:o.id,motivo:d.querySelector('#dvm').value,monto,transferida_at:d.querySelector('#dvf').value||null,referencia:d.querySelector('#dvr').value.trim()||null,nota:d.querySelector('#dvn').value.trim()||null});
    if(error)return toast('No se pudo registrar');
    const c=d.querySelector('#dvc');if(c&&c.checked){const {data:{session}}=await sb.auth.getSession();await fetch('/api/estado',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({id:o.id,estado:'cancelado'})});o.estado='cancelado'}
    apiFact({pedido:o.id}).catch(()=>{});toast('Devolución registrada');d.close();d.remove();drawOrders()};
  d.showModal()}

/* ---- Contenedor → Ingreso: roturas por caja (se descuentan del stock) ---- */
if(typeof bindIngreso==='function'){const _bi=bindIngreso;bindIngreso=function(pe,r){_bi.apply(this,arguments);if(!['recibido','cerrado'].includes(pe.estado))return;
  const tb=[...$('#m').querySelectorAll('#ebody table')].pop();if(!tb)return;const hr=tb.querySelector('thead tr');if(hr)hr.insertAdjacentHTML('beforeend','<th>Roturas</th>');
  tb.querySelectorAll('tbody tr').forEach(tr=>{const inp=tr.querySelector('[data-ing]');if(!inp){tr.insertAdjacentHTML('beforeend','<td></td>');return}tr.insertAdjacentHTML('beforeend',`<td><button class="lnk" data-rot="${esc(inp.dataset.ing)}">Cargar rotura</button></td>`)});
  tb.querySelectorAll('[data-rot]').forEach(b=>b.onclick=async()=>{const k=CAJAS.find(x=>x.sku_caja===b.dataset.rot);const n=Math.round(pnum(prompt(`¿Cuántas cajas de ${k.sku_caja} llegaron rotas?`)||'')||0);if(!(n>0))return;const nota=prompt('Detalle (opcional):')||null;
    const {error}=await sb.from('stock_mov').insert({sku_caja:k.sku_caja,piezas:-n*k.piezas,motivo:'rotura',ref:'pedido:'+pe.id,nota});toast(error?'No se pudo registrar':`Rotura registrada: −${n*k.piezas} piezas de ${k.sku_caja}`);await loadSkus()})}}

/* ---- pantallas nuevas ---- */
GRUPOS[0][2].push(['alertas','Alertas']);
GRUPOS[1][2].push(['facturas','Facturas'],['mails','Mails a clientes'],['envios','Envíos y retiro']);
const T3={alertas:()=>drawAlertas(),facturas:()=>drawFacturas(),mails:()=>drawMails(),envios:()=>drawEnvios()};
if(typeof draw==='function'){const _d=draw;draw=async function(){if(T3[tab]){drawNav();$('#m').innerHTML='<p class="hint">Cargando…</p>';return T3[tab]()}if(['pro','pprecios','productos'].includes(tab)&&!PAL.length)await loadSkus();return _d.apply(this,arguments)}}
async function loadCfgT(){const {data}=await sb.from('config_tienda').select('*');CFGT3=Object.fromEntries((data||[]).map(x=>[x.key,x.value]))}
const autH=async()=>{const {data:{session}}=await sb.auth.getSession();return {'Content-Type':'application/json',Authorization:'Bearer '+session.access_token}};

async function drawAlertas(){
  await Promise.all([loadProds(),loadCfgT(),loadEnPedido(),master.length?null:loadMaster(),typeof ecoLoad==='function'?ecoLoad():null]);
  const [{data:os},{data:fs},{data:ct}]=await Promise.all([sb.from('orders').select('id,estado,created_at,nombre,total,medio_pago,despachado_at,tracking_envio'),sb.from('facturas').select('id,order_id,tipo,estado,error'),sb.from('cobro_transf').select('horas').eq('id',1).maybeSingle()]);
  try{const e=await fetch('/api/facturar?estado=1').then(r=>r.json());CFGT3.__homo=e.entorno!=='prod'}catch(x){}try{const e=await fetch('/api/asistente').then(r=>r.json());CFGT3.__sinIA=!e.activo}catch(x){}
  const horas=(ct&&ct.horas)||48,dDesp=+CFGT3.alerta_dias_despacho||5,ahora=Date.now(),A=[];
  const venc=(os||[]).filter(o=>o.estado==='pendiente'&&ahora-new Date(o.created_at)>horas*3600e3);
  if(venc.length)A.push({c:'ventas',g:'bad',t:`${venc.length} pedido${venc.length>1?'s':''} sin pagar pasaron las ${horas} h: ${venc.map(o=>'#'+o.id).join(', ')}. Se cancelan solos todos los días a las 10; podés hacerlo ahora.`,h:'Son pedidos que el cliente empezó pero no pagó a tiempo (transferencia que no llegó). 1) Si alguno sí pagó, buscalo en Ventas → Lista de ventas y marcalo como pagado. 2) El resto se cancela solo; si querés hacerlo ya, tocá "Cancelar vencidos ahora". Al cliente le llega un mail avisando.',b:'<button class="btn" id="alvc">Cancelar vencidos ahora</button>'});
  const quieto=(os||[]).filter(o=>o.estado==='en_camino'&&o.despachado_at&&ahora-new Date(o.despachado_at)>dDesp*864e5);
  if(quieto.length)A.push({c:'ventas',g:'warn',t:`${quieto.length} pedido${quieto.length>1?'s':''} despachado${quieto.length>1?'s':''} hace más de ${dDesp} días sin pasar a entregado: ${quieto.map(o=>'#'+o.id+' ('+esc(o.nombre||'')+')').join(', ')}.`,h:'1) Preguntale a Pailos o al transporte si ya se entregaron. 2) Si llegaron, en Ventas → Lista de ventas abrí el pedido y pasalo a "entregado". 3) Si hay un problema con el envío, escribile al cliente por WhatsApp.',b:'<button class="btn" data-go="pedidos">Lista de ventas</button>'});
  const sinCae=(fs||[]).filter(f=>['pendiente','error'].includes(f.estado));
  if(sinCae.length)A.push({c:'fact',g:sinCae.some(f=>f.estado==='error')?'bad':'warn',t:`${sinCae.length} factura${sinCae.length>1?'s':''} sin CAE${sinCae.some(f=>f.estado==='error')?' (con error de ARCA)':''}: pedidos ${sinCae.map(f=>'#'+f.order_id).join(', ')}.`,h:CFGT3.__homo?'La facturación todavía está en <b>modo prueba</b>, así que las facturas esperan en la cola y no se emiten. Para que salgan: 1) Cargá la clave de prueba (ARCA_KEY_HOMO) en Vercel y probá con el botón de Facturas. 2) Cuando la prueba esté bien, cargá ARCA_KEY_PROD y ARCA_ENV = prod en Vercel y hacé Redeploy. A partir de ahí salen solas, también las que están esperando.':'1) Entrá a Facturas y mirá el error de ARCA de cada una. 2) Si es un dato del pedido (DNI, monto), corregilo y tocá "Reintentar". 3) Si ARCA está caído, no hagas nada: reintenta sola. 4) Si la hiciste a mano, usá "Cargar emitida a mano".',b:'<button class="btn" data-go="facturas">Ver facturas</button>'});
  const neg=Object.values(STKC).filter(s=>s.fisico<0);
  if(neg.length)A.push({c:'stock',g:'bad',t:`Stock negativo en ${neg.length} caja${neg.length>1?'s':''}: ${neg.map(s=>s.sku_caja+' ('+s.fisico+')').join(', ')}. Revisá contra el conteo de Pailos.`,h:'El sistema registró más salidas que entradas de esas cajas. 1) Pedile a Pailos el conteo real. 2) En Productos → Inventario (Pailos) importalo: te muestra la diferencia antes de aplicarla. 3) Si falta cargar un ingreso de contenedor, revisá "Ingreso y packing list" del contenedor.',b:'<button class="btn" data-go="stock">Stock Pailos</button>'});
  const sinStock=prods.filter(p=>p.activo&&STKA[p.id]&&STKA[p.id].disponible<=0);
  if(sinStock.length)A.push({c:'prod',g:'warn',t:`Publicado${sinStock.length>1?'s':''} sin stock: ${sinStock.map(p=>esc(p.tipo+' '+p.nombre)).join(', ')}.`,h:'Se ven en la tienda pero no hay unidades para vender. 1) Si viene más mercadería, dejalo publicado (se vende como preventa). 2) Si no, en Productos → Lista de productos despublicalo o marcá "sin stock".',b:'<button class="btn" data-go="productos">Productos</button>'});
  const sinCol=prods.filter(p=>p.activo&&puedePublicar(p));
  if(sinCol.length)A.push({c:'prod',g:'bad',t:`Publicado${sinCol.length>1?'s':''} con colores que no están en ningún pedido: ${sinCol.map(p=>esc(p.tipo+' '+p.nombre)).join(', ')}.`,h:'Se ofrece un color que no viene en ningún contenedor, así que no se podría entregar. 1) En Productos → Lista de productos sacá ese color, o 2) sumalo al contenedor (Importación → Contenedores → Ingreso y packing list).',b:'<button class="btn" data-go="productos">Productos</button>'});
  if(typeof ECO!=='undefined'&&ECO.ped)ECO.ped.forEach(pe=>{try{const r=ecoCalc(pe);if(r.sobra>0)A.push({c:'imp',g:'bad',t:`${esc(pe.nombre)} no entra en el contenedor: ${eN(r.cbm)} m³ en ${eN(r.capacidad,0)} m³ (${Math.round(r.ocupacion*100)}%). Sobran ${eN(r.sobra)} m³.`,h:'Lo cargado ocupa más que los contenedores contratados. 1) Si tenés la orden final del proveedor, aplicala primero (Orden de compra y proformas → Revisar y aplicar): a veces el m³ real es menor. 2) Si igual no entra, en Productos tocá "Lo que menos rinde por m³ primero" y bajá cantidades desde arriba. 3) O contratá otro contenedor (campo "Contenedores 40HQ contratados").',b:'<button class="btn" data-go="eco">Contenedores</button>'})}catch(e){}});
  const pk=master.filter(m=>!m.archivado&&typeof alertasM==='function'&&alertasM(m).some(a=>a.g==='bad'));
  if(pk.length)A.push({c:'imp',g:'warn',t:`${pk.length} producto${pk.length>1?'s':''} del Maestro con alertas de packing o m³.`,h:'El m³, el packing o las medidas de esos productos no cierran entre sí (por ejemplo, el m³ de una caja de 2 sillas cargado como si fuera de 1). 1) En Importación → Maestro de productos tocá el número rojo "con alertas". 2) Abrí cada uno, revisá las cajas con la proforma del proveedor y corregí. Esto cambia el flete de todo el contenedor.',b:'<button class="btn" data-go="maestro">Maestro</button>'});
  /* pendientes de configuración */
  if(!CFGT3.fact_domicilio||!CFGT3.fact_iibb||!CFGT3.fact_inicio)A.push({c:'fact',g:'warn',t:'Faltan datos que salen impresos en la factura: '+[!CFGT3.fact_domicilio&&'domicilio comercial',!CFGT3.fact_iibb&&'N° de Ingresos Brutos',!CFGT3.fact_inicio&&'fecha de inicio de actividades'].filter(Boolean).join(', ')+'.',h:'1) Pedile al contador el N° de IIBB y la fecha de inicio de actividades (también están en la constancia de ARCA). 2) Entrá a Ventas → Facturas, completalos abajo en "Datos que salen impresos en la factura" y tocá "Guardar datos".',b:'<button class="btn" data-go="facturas">Ir a Facturas</button>'});
  if(CFGT3.__homo)A.push({c:'fact',g:'warn',t:'La facturación electrónica está en modo prueba: los pedidos pagados todavía no se facturan.',h:'1) En tu compu abrí con el Bloc de notas el archivo forma-homo.key de la carpeta ARCA (C:/Users/franc/ARCA) y copiá todo. 2) En vercel.com → forma-concept → Settings → Environment Variables creá ARCA_KEY_HOMO y pegalo. 3) Deployments → ⋯ → Redeploy. 4) En Facturas tocá "Emitir factura y nota de crédito de prueba". 5) Si los PDF están bien, hacé lo mismo con forma-prod.key en ARCA_KEY_PROD y agregá ARCA_ENV = prod. Antes, hablá con el contador para sumar la actividad de venta de muebles en ARCA.',b:'<button class="btn" data-go="facturas">Ir a Facturas</button>'});
  if(CFGT3.__sinIA)A.push({c:'config',g:'info',t:'El botón "Preguntar" del panel todavía no está activo.',h:'1) Entrá a console.anthropic.com → API Keys, creá una clave y cargale saldo (poné un límite de gasto mensual). 2) En vercel.com → forma-concept → Settings → Environment Variables creá ANTHROPIC_API_KEY y pegala. 3) Deployments → ⋯ → Redeploy.'});
  /* productos que la tienda ocultó sola por un error */
  try{const {data:bl}=await sb.rpc('productos_bloqueados');if(bl&&bl.length)A.push({c:'prod',g:'bad',t:`Oculto${bl.length>1?'s':''} de la tienda automáticamente: ${bl.map(b=>{const p=prods.find(x=>x.id===b.id);return `<b>${esc(p?p.tipo+' '+p.nombre:b.id)}</b> (${esc(b.motivo)})`}).join(', ')}.`,h:'La web lo sacó sola para que nadie compre algo que no se puede entregar, y vuelve a aparecer sola cuando se corrige. Stock negativo quiere decir que salieron más piezas de esa caja de las que entraron (por ejemplo, se generó el despacho de un pedido antes de que llegara el contenedor, o un pedido de prueba). 1) Entrá a Productos → Inventario (Pailos) y buscá la caja. 2) Si fue un pedido de prueba o un error de carga, en la columna Ajuste escribí las piezas que faltan con signo + (ej. 4) y poné el motivo. 3) Si de verdad falta mercadería, pedile el conteo a Pailos e importalo con "Importar stock de Pailos". Apenas el stock deja de ser negativo, el producto vuelve a la tienda.',b:'<button class="btn" data-go="stock">Ir a Inventario</button>'})}catch(x){}
  A.push({c:'stock',g:'info',t:'Diferencias de stock contra Pailos: se calculan solas cuando esté la conexión con Pailos. Mientras tanto, importá su conteo en Stock Pailos y el panel te muestra la diferencia antes de aplicarla.'});
  if(window.ALERTAS_EXTRA)for(const f of ALERTAS_EXTRA){try{((await f())||[]).forEach(a=>A.push(a))}catch(e){console.error(e)}}
  const ALC=[['ventas','Ventas y pedidos'],['fact','Facturación'],['prod','Productos en la tienda'],['stock','Stock e inventario'],['imp','Importación'],['gastos','Gastos e impuestos'],['config','Configuración']];
  const peor=L=>L.some(a=>a.g==='bad')?'bad':L.some(a=>a.g==='warn')?'warn':L.length?'info':'ok';
  const fila=a=>`<details class="card pad al ${a.g==='bad'?'ibad':a.g==='warn'?'iwarn':''}"><summary><span>${a.t}</span><i>Qué hago</i></summary><div class="al-h">${a.h||'Es sólo un aviso: no hace falta hacer nada.'}${a.b?`<div style="margin-top:10px">${a.b}</div>`:''}</div></details>`;
  $('#m').innerHTML=`<div class="alg">${ALC.map(([k,l])=>{const CC={ventas:'--c-ventas',fact:'--c-fact',prod:'--c-producto',stock:'--c-stock',imp:'--c-importacion',config:'--c-config',gastos:'--c-gastos'};const L=A.filter(a=>(a.c||'config')===k),p=peor(L),n=L.filter(a=>a.g!=='info').length;return `<button class="card alc alc-${p}" data-alc="${k}" style="border-top:3px solid var(${CC[k]})"><span>${l}</span><b>${p==='ok'||!n?'✓':n}</b><small>${p==='ok'?'Todo en orden':p==='bad'?'Hay algo grave':p==='warn'?'Para revisar':'Solo avisos'}</small></button>`}).join('')}</div>
   ${ALC.map(([k,l])=>{const L=A.filter(a=>(a.c||'config')===k),CC={ventas:'--c-ventas',fact:'--c-fact',prod:'--c-producto',stock:'--c-stock',imp:'--c-importacion',config:'--c-config',gastos:'--c-gastos'};return L.length?`<section class="alb" id="alc-${k}" style="--cc:var(${CC[k]||'--c-config'})"><header><i></i><h3>${l}</h3><b>${L.length}</b></header>${L.map(fila).join('')}</section>`:''}).join('')}
   <style>.alg{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;margin-bottom:18px}.alc{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:14px 16px;text-align:left;cursor:pointer;border:1px solid var(--line);border-left:4px solid #c9cccf}.alc span{font-size:13px;color:#5c5f62}.alc b{font-size:24px;line-height:1.1}.alc small{font-size:12px;color:#5c5f62}.alc-bad{border-left-color:#d82c0d}.alc-bad b{color:#d82c0d}.alc-warn{border-left-color:#e1a10b}.alc-ok{border-left-color:#29845a}.alc-ok b{color:#29845a}.alh{font:600 15px var(--f);margin:18px 0 8px}</style>
   <style>.al{margin-bottom:10px;padding:0!important}.al summary{display:flex;gap:12px;align-items:center;cursor:pointer;padding:14px 16px;list-style:none}.al summary::-webkit-details-marker{display:none}.al summary span{flex:1}.al summary i{font-style:normal;font-size:12px;color:#2c6ecb;white-space:nowrap}.al[open] summary i{color:#5c5f62}.al-h{padding:0 16px 14px;font-size:13px;line-height:1.6}</style>
   <p class="hint">Plazo para avisar despachos sin movimiento: <input id="aldd" class="num" style="width:50px" value="${dDesp}"> días.</p>`;
  $('#m').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{tab=b.dataset.go;draw()});
  $('#m').querySelectorAll('[data-alc]').forEach(b=>b.onclick=()=>{const h=document.getElementById('alc-'+b.dataset.alc);if(h)h.scrollIntoView({behavior:'smooth',block:'start'});else toast('Nada pendiente en esta categoría')});
  const vc=$('#alvc');if(vc)vc.onclick=async()=>{vc.disabled=true;const r=await fetch('/api/vencidos',{method:'POST',headers:await autH()});const d=await r.json().catch(()=>({}));toast(r.ok?`Cancelados: ${d.cancelados} · mails: ${d.mails}`:(d.error||'No se pudo'));drawAlertas()};
  $('#aldd').onchange=async e=>{await sb.from('config_tienda').upsert({key:'alerta_dias_despacho',value:String(Math.max(1,Math.round(pnum(e.target.value)||5)))});toast('Guardado');drawAlertas()};
}

async function apiFact(body){const {data:{session}}=await sb.auth.getSession();const r=await fetch('/api/facturar',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify(body||{})});return r.json().catch(()=>({error:'Sin respuesta'}))}
function verPDF(b64,nombre){const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const url=URL.createObjectURL(new Blob([u],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.target='_blank';a.download=nombre;a.click()}
async function drawFacturas(){
  const [{data},{data:cf},est]=await Promise.all([sb.from('facturas').select('*,orders(nombre,dni,email,created_at)').order('created_at',{ascending:false}).limit(300),sb.from('config_tienda').select('key,value').like('key','fact_%'),fetch('/api/facturar?estado=1').then(r=>r.json()).catch(()=>({}))]);
  FACT=data||[];const C=Object.fromEntries((cf||[]).map(r=>[r.key,r.value]));
  const pend=FACT.filter(f=>['pendiente','error','procesando'].includes(f.estado)),prod=est.entorno==='prod';
  const conx=prod?(est.clave_prod?`<div class="card pad"><b style="color:#0a7d33">● Conectado con ARCA (producción).</b> Cada pedido pagado sale solo como <b>Factura B</b> (punto de venta 3) y se manda por mail con el PDF. Si ARCA falla, reintenta solo (5 min, 15 min, 1 h, 3 h y después cada 12 h) y te llega un mail con el error. Cancelar o registrar una devolución genera la <b>nota de crédito</b>.</div>`:`<div class="card pad ibad"><b>Falta la clave de producción (ARCA_KEY_PROD) en Vercel.</b> Las facturas esperan en la cola.</div>`)
    :`<div class="card pad iwarn"><b>Modo prueba (homologación).</b> Los pedidos pagados entran a esta cola pero todavía <b>no se emiten</b>: primero probamos con comprobantes de prueba, sin validez fiscal. ${est.clave_homo?'La clave de prueba está cargada.':'<b>Falta cargar ARCA_KEY_HOMO en Vercel.</b>'}
       <div class="bar" style="margin-top:10px"><button class="btn dk" id="fprb" ${est.clave_homo?'':'disabled'}>Emitir factura y nota de crédito de prueba</button><input id="fprp" placeholder="N° de pedido (opcional)" style="width:190px" inputmode="numeric"><span class="hint" id="fprr"></span></div></div>`;
  $('#m').innerHTML=`<div class="bar"><b style="font:500 20px Outfit,sans-serif">Facturas</b><span class="sp"></span>${prod?'<button class="btn" id="fcola">Procesar cola ahora</button>':''}</div>${conx}
   <div class="kps">${[['Pendientes de CAE',pend.length],['Con error',FACT.filter(f=>f.estado==='error').length],['Emitidas',FACT.filter(f=>['emitida','manual'].includes(f.estado)).length]].map(([t,v])=>`<div class="card kp"><span>${t}</span><b>${v}</b></div>`).join('')}</div>
   <div class="card wrap"><table><thead><tr><th>Pedido</th><th>Tipo</th><th>Cliente</th><th class="n">Total</th><th>Estado</th><th>Número · CAE</th><th></th></tr></thead><tbody>
   ${FACT.map(f=>`<tr><td><b>#${f.order_id}</b><div class="hint">${new Date(f.created_at).toLocaleDateString('es-AR')}</div></td><td>${f.tipo==='NC-B'?'Nota de crédito B':'Factura B'}${f.entorno==='homo'?'<div class="hint neg">prueba</div>':''}</td><td>${esc((f.orders||{}).nombre||'')}<div class="hint">DNI ${esc((f.orders||{}).dni||'—')}</div></td><td class="n">${ars(f.total)}</td>
    <td class="${f.estado==='error'?'neg':''}">${FEST[f.estado]||f.estado}${f.intentos?`<div class="hint">${f.intentos} intento${f.intentos>1?'s':''}${f.estado==='error'&&f.proximo_intento?' · reintenta '+new Date(f.proximo_intento).toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):''}</div>`:''}${f.error?`<div class="hint neg">${esc(f.error)}</div>`:''}${f.mail_at?'<div class="hint">enviada por mail</div>':''}</td>
    <td>${f.numero?`${String(f.pto_vta||'').padStart(5,'0')}-${String(f.numero).padStart(8,'0')}<div class="hint">CAE ${esc(f.cae||'')}</div>`:'—'}</td>
    <td style="white-space:nowrap">${f.pdf_url?`<button class="lnk" data-fpdf="${esc(f.pdf_url)}">PDF</button> `:''}${['pendiente','error'].includes(f.estado)?`<button class="lnk" data-fm="${f.id}">Cargar emitida a mano</button>`:''}${f.estado==='error'?` · <button class="lnk" data-fr="${f.id}">Reintentar</button>`:''}</td></tr>`).join('')||'<tr><td colspan="7" class="hint">Todavía no hay facturas. Entran solas cuando un pedido pasa a pagado.</td></tr>'}</tbody></table></div>
   <div class="card pad" style="margin-top:14px"><b>Datos que salen impresos en la factura</b><div class="hint">Razón social, CUIT 30-71294990-9 y "IVA Responsable Inscripto" ya van fijos. Completá lo que falta (lo pide ARCA en el comprobante).</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-top:10px">
     <div><label>Domicilio comercial</label><input data-fc="fact_domicilio" value="${esc(C.fact_domicilio||'')}" placeholder="Calle 123, Localidad, Provincia"></div>
     <div><label>Ingresos Brutos (N°)</label><input data-fc="fact_iibb" value="${esc(C.fact_iibb||'')}" placeholder="Si es Convenio Multilateral suele ser el CUIT"></div>
     <div><label>Fecha de inicio de actividades</label><input data-fc="fact_inicio" value="${esc(C.fact_inicio||'')}" placeholder="dd/mm/aaaa"></div>
     <div><label>Facturación automática</label><select data-fc="fact_activa"><option value="1" ${C.fact_activa!=='0'?'selected':''}>Activa</option><option value="0" ${C.fact_activa==='0'?'selected':''}>Pausada (quedan en cola)</option></select></div></div>
    <div class="bar" style="margin-top:10px"><span class="sp"></span><button class="btn dk" id="fcsave">Guardar datos</button></div></div>`;
  const m=$('#m');
  m.querySelector('#fcsave').onclick=async()=>{const rows=[...m.querySelectorAll('[data-fc]')].map(i=>({key:i.dataset.fc,value:i.value.trim()}));const {error}=await sb.from('config_tienda').upsert(rows);toast(error?'No se pudo guardar':'Datos guardados')};
  const pb=m.querySelector('#fprb');if(pb)pb.onclick=async()=>{const out=m.querySelector('#fprr');pb.disabled=true;out.textContent='Pidiendo CAE a ARCA (prueba)…';
    const r=await apiFact({prueba:true,pedido:m.querySelector('#fprp').value.replace(/\D/g,'')||null});pb.disabled=false;
    if(!r.ok){out.innerHTML=`<span class="neg">${esc(r.error||'Error')}${r.paso?' ('+esc(r.paso)+')':''}</span>`;if(r.factura&&r.factura.pdf)verPDF(r.factura.pdf,'factura-prueba.pdf');return}
    out.innerHTML=`✓ Factura B N° ${r.factura.numero} (CAE ${esc(r.factura.cae)}) y nota de crédito N° ${r.nc.numero} (CAE ${esc(r.nc.cae)}). Se descargaron los dos PDF.`;verPDF(r.factura.pdf,'factura-prueba.pdf');verPDF(r.nc.pdf,'nota-credito-prueba.pdf')};
  const pc=m.querySelector('#fcola');if(pc)pc.onclick=async()=>{pc.disabled=true;const r=await apiFact({});toast(r.error?r.error:(r.aviso||`${r.procesadas||0} procesada(s)`));drawFacturas()};
  m.querySelectorAll('[data-fpdf]').forEach(b=>b.onclick=async()=>{const {data,error}=await sb.storage.from('facturas').createSignedUrl(b.dataset.fpdf,300);if(error)return toast('No se pudo abrir el PDF');window.open(data.signedUrl,'_blank')});
  m.querySelectorAll('[data-fm]').forEach(b=>b.onclick=async()=>{const f=FACT.find(x=>x.id===+b.dataset.fm);const pv=prompt('Punto de venta:','2');if(pv===null)return;const n=prompt('Número de comprobante:');if(!n)return;const cae=prompt('CAE (opcional):')||null;
    const {error}=await sb.from('facturas').update({estado:'manual',pto_vta:+pv||null,numero:+String(n).replace(/\D/g,'')||null,cae,error:null,cbte_fch:new Date(Date.now()-3*3600e3).toISOString().slice(0,10),emitida_at:new Date().toISOString()}).eq('id',f.id);toast(error?'No se pudo guardar':'Guardada');drawFacturas()});
  m.querySelectorAll('[data-fr]').forEach(b=>b.onclick=async()=>{const f=FACT.find(x=>x.id===+b.dataset.fr);await sb.from('facturas').update({estado:'pendiente',proximo_intento:new Date().toISOString()}).eq('id',f.id);toast('Reintentando…');await apiFact({pedido:f.order_id});drawFacturas()})}

const MVARS={recibido_transf:['nombre','pedido','total','horas','datos_transferencia','detalle'],pagado:['nombre','pedido','total','detalle'],en_camino:['nombre','pedido','seguimiento'],entregado:['nombre','pedido'],vencido:['nombre','pedido','horas']};
async function drawMails(){
  const {data}=await sb.from('mail_plantillas').select('*').order('orden');const L=data||[];
  $('#m').innerHTML=`<div class="bar"><b style="font:500 20px Outfit,sans-serif">Mails a clientes</b></div>
   <p class="hint" style="max-width:820px">Se mandan solos. El primer párrafo es el título del mail; separá los párrafos con una línea en blanco. Las palabras entre llaves se completan solas, por ejemplo {nombre} o {pedido}. Si un mail está apagado, no sale. Los mails salen de hola@formaconceptba.com: el dominio ya está verificado (DKIM y DMARC configurados).</p>
   ${L.map(p=>`<div class="card pad" style="margin-bottom:12px"><div class="bar" style="margin:0 0 8px"><b>${esc(p.nombre)}</b><span class="sp"></span><label style="margin:0;white-space:nowrap"><input type="checkbox" data-ma="${p.clave}" ${p.activo?'checked':''} style="width:auto"> Se manda</label></div>
     <label>Asunto</label><input data-ms="${p.clave}" value="${esc(p.asunto)}"><label style="margin-top:8px">Texto</label><textarea data-mc="${p.clave}" rows="7" style="width:100%;font:inherit">${esc(p.cuerpo)}</textarea>
     <div class="hint">Podés usar: ${(MVARS[p.clave]||[]).map(v=>'{'+v+'}').join(' ')}</div><div class="bar" style="margin-top:8px"><span class="sp"></span><button class="btn dk" data-mg="${p.clave}">Guardar</button></div></div>`).join('')}`;
  $('#m').querySelectorAll('[data-ma]').forEach(i=>i.onchange=async()=>{const {error}=await sb.from('mail_plantillas').update({activo:i.checked,updated_at:new Date().toISOString()}).eq('clave',i.dataset.ma);toast(error?'No se pudo':'Guardado')});
  $('#m').querySelectorAll('[data-mg]').forEach(b=>b.onclick=async()=>{const k=b.dataset.mg;const as=$(`[data-ms="${k}"]`).value.trim(),cu=$(`[data-mc="${k}"]`).value.trim();if(!as||!cu)return toast('Asunto y texto no pueden quedar vacíos');
    const {error}=await sb.from('mail_plantillas').update({asunto:as,cuerpo:cu,updated_at:new Date().toISOString()}).eq('clave',k);toast(error?'No se pudo guardar':'Guardado')})}

async function drawEnvios(){
  await loadCfgT();const [{data:tf},{data:ct}]=await Promise.all([sb.from('envio_tarifas').select('*').order('orden'),sb.from('cobro_transf').select('horas').eq('id',1).maybeSingle()]);const T=tf||[];
  $('#m').innerHTML=`<div class="bar"><b style="font:500 20px Outfit,sans-serif">Envíos y retiro</b></div>
   <div class="card pad" style="margin-bottom:12px"><h4>Retiro en depósito (Lanús)</h4><p class="hint">Se muestra en el checkout como opción sin costo.</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px"><div><label>Dirección</label><input data-cf="retiro_dir" value="${esc(CFGT3.retiro_dir||'')}" placeholder="Calle 123, Lanús"></div><div><label>Horario</label><input data-cf="retiro_horario" value="${esc(CFGT3.retiro_horario||'')}" placeholder="Lunes a viernes de 9 a 16"></div><div><label>Aviso</label><input data-cf="retiro_nota" value="${esc(CFGT3.retiro_nota||'')}"></div></div></div>
   <div class="card pad" style="margin-bottom:12px"><h4>Reserva de stock</h4><p class="hint">El stock se reserva cuando el cliente confirma el checkout, y dura lo que diga "Horas para pagar" (hoy <b>${(ct&&ct.horas)||48} h</b>, se cambia en Precios y reglas). Si vence, el pedido se cancela solo todos los días y se libera. Si dos clientes reservan la última unidad al mismo tiempo, el segundo recibe un aviso y no se le cobra. El precio queda congelado en el pedido.</p></div>
   <div class="card pad"><h4>Costo de envío por volumen</h4><p class="hint" style="max-width:820px">Esperando las tarifas de Pailos. Se cotiza por m³ (la mercadería es voluminosa y liviana): m³ de las cajas del pedido × precio por m³ de la zona, con un mínimo. Mientras esté apagado, el checkout sigue como hoy (envío gratis en CABA y GBA, express y a cotizar en el interior).</p>
    <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" id="evon" ${CFGT3.envio_m3_activo==='1'?'checked':''} style="width:auto"> Cobrar el envío por volumen con estas tarifas</label>
    <div class="wrap"><table><thead><tr><th>Zona</th><th>Nombre</th><th class="n">CP desde</th><th class="n">CP hasta</th><th class="n">$ por m³</th><th class="n">Mínimo $</th><th>Activa</th><th></th></tr></thead><tbody>
    ${T.map(t=>`<tr><td><b>${esc(t.zona)}</b></td>${['nombre','desde_cp','hasta_cp','precio_m3','minimo'].map(k=>`<td class="${k==='nombre'?'':'n'}"><input data-tz="${esc(t.zona)}|${k}" class="${k==='nombre'?'':'num n'}" style="width:${k==='nombre'?'160':'90'}px" value="${t[k]??''}"></td>`).join('')}<td><input type="checkbox" data-ta="${esc(t.zona)}" ${t.activo?'checked':''} style="width:auto"></td><td><button class="lnk" data-td="${esc(t.zona)}">Borrar</button></td></tr>`).join('')||'<tr><td colspan="8" class="hint">Sin tarifas cargadas.</td></tr>'}</tbody></table></div>
    <div class="bar" style="margin-top:8px;gap:8px"><input id="tzn" placeholder="Código de zona (ej. CABA)" style="width:180px"><button class="btn" id="tzadd">+ Zona</button></div></div>`;
  $('#m').querySelectorAll('[data-cf]').forEach(i=>i.onchange=async()=>{const {error}=await sb.from('config_tienda').upsert({key:i.dataset.cf,value:i.value.trim()});toast(error?'No se pudo guardar':'Guardado')});
  $('#evon').onchange=async e=>{if(e.target.checked&&!T.some(t=>t.activo&&t.precio_m3!=null)){e.target.checked=false;return toast('Primero cargá al menos una zona con precio por m³')}if(e.target.checked&&!confirm('El checkout va a empezar a cobrar el envío con estas tarifas. ¿Seguimos?')){e.target.checked=false;return}
    const {error}=await sb.from('config_tienda').upsert({key:'envio_m3_activo',value:e.target.checked?'1':'0'});toast(error?'No se pudo':'Guardado')};
  $('#m').querySelectorAll('[data-tz]').forEach(i=>i.onchange=async()=>{const [z,k]=i.dataset.tz.split('|');const v=k==='nombre'?i.value.trim():pnum(i.value);const {error}=await sb.from('envio_tarifas').update({[k]:v}).eq('zona',z);toast(error?'No se pudo':'Guardado')});
  $('#m').querySelectorAll('[data-ta]').forEach(i=>i.onchange=async()=>{await sb.from('envio_tarifas').update({activo:i.checked}).eq('zona',i.dataset.ta);toast('Guardado')});
  $('#m').querySelectorAll('[data-td]').forEach(b=>b.onclick=async()=>{if(!confirm('¿Borrar la zona '+b.dataset.td+'?'))return;await sb.from('envio_tarifas').delete().eq('zona',b.dataset.td);drawEnvios()});
  $('#tzadd').onclick=async()=>{const z=$('#tzn').value.trim().toUpperCase();if(!z)return;const {error}=await sb.from('envio_tarifas').insert({zona:z,nombre:z,desde_cp:1000,hasta_cp:1499,orden:T.length+1});if(error)return toast('No se pudo (¿ya existe?)');drawEnvios()};
}

/* ---- Tienda → Editar producto: colores FORMA (de Colores y cajas) con su galería de fotos.
   Los colores no se escriben a mano: salen de las variantes del Maestro. La tienda muestra las fotos del color elegido. ---- */
async function pintarVCol(d,p,solo){
  const w=d.querySelector('#vcol');if(!w)return;
  if(!VARS.length||!PAL.length)await loadSkus();await loadEnPedido();
  const id=(d.querySelector('[name="id"]')||{}).value||p.id;
  const V=varsDe(id).filter(v=>!solo||v.sku===solo);
  if(!V.length){w.innerHTML=`<div class="card pad" style="margin:6px 0">Este producto todavía no tiene colores FORMA. Se crean en el Maestro, con su código de color y sus cajas.<div style="margin-top:8px"><button type="button" class="btn" data-vc0>Crear colores</button></div></div>`;
    w.querySelector('[data-vc0]').onclick=()=>{if(!byCod(id))return toast('Primero tiene que estar en el Maestro');abrirVariantes(id)};return}
  w.innerHTML=`<p class="hint" style="margin:4px 0 8px">Las fotos de cada color: la primera es la principal (la de la grilla) y la segunda aparece al pasar el mouse. Si un color no tiene fotos, se usan las de abajo. Para sumar o cambiar colores: <button type="button" class="lnk" data-vce>Colores y cajas</button>.</p>
   ${V.map(v=>{const F=Array.isArray(v.fotos)?v.fotos:[];return `<div class="card pad" style="margin-bottom:8px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><i style="width:18px;height:18px;border-radius:50%;background:${esc(colHex(v.color))};border:1px solid rgba(0,0,0,.15);display:inline-block"></i><b>${esc(colNom(v.color))}</b><span class="hint">${esc(v.sku)}</span>${ENPED.has(v.sku)?'':'<span class="hint neg">· no está en ningún pedido: no se muestra</span>'}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-start">${F.map((u,i)=>`<div style="position:relative;width:86px"><img src="${esc(u)}" alt="" style="width:86px;height:86px;object-fit:cover;background:#eee;display:block"><div style="display:flex;justify-content:space-between;font-size:12px">${i?`<button type="button" class="lnk" data-vfm="${v.sku}|${i}" title="Mover a la izquierda">←</button>`:'<span class="hint">principal</span>'}<button type="button" class="lnk" data-vfx="${v.sku}|${i}" title="Sacar" style="color:var(--bad)">×</button></div></div>`).join('')}
     <label class="btn" style="width:86px;height:86px;display:flex;align-items:center;justify-content:center;text-align:center;cursor:pointer;margin:0">+ Fotos<input type="file" accept="image/*" multiple data-vfa="${v.sku}" style="display:none"></label></div></div>`}).join('')}`;
  const guardar=async(v,F)=>{const {error}=await sb.from('variantes').update({fotos:F}).eq('sku',v.sku);if(error){toast('No se pudo guardar');return false}v.fotos=F;return true};
  w.querySelector('[data-vce]').onclick=()=>abrirVariantes(id);
  w.querySelectorAll('[data-vfa]').forEach(inp=>inp.onchange=async()=>{const v=VARS.find(x=>x.sku===inp.dataset.vfa);const fs=[...inp.files];if(!fs.length)return;toast('Subiendo '+fs.length+' foto'+(fs.length>1?'s':'')+'…');
    const F=[...(Array.isArray(v.fotos)?v.fotos:[])];for(const f of fs){try{const z=await achicar(f);const path=`${id}/${v.sku}-${Date.now()}-${Math.random().toString(36).slice(2,6)}.jpg`;const {error}=await sb.storage.from('fotos').upload(path,z,{upsert:true,contentType:'image/jpeg'});if(error)throw error;F.push(sb.storage.from('fotos').getPublicUrl(path).data.publicUrl)}catch(e){toast('No se pudo subir una foto')}}
    if(await guardar(v,F))toast('Fotos de '+colNom(v.color)+' guardadas');pintarVCol(d,p,solo)});
  w.querySelectorAll('[data-vfx]').forEach(b=>b.onclick=async()=>{const [s,i]=b.dataset.vfx.split('|');const v=VARS.find(x=>x.sku===s);const F=[...v.fotos];F.splice(+i,1);if(await guardar(v,F))pintarVCol(d,p,solo)});
  w.querySelectorAll('[data-vfm]').forEach(b=>b.onclick=async()=>{const [s,i]=b.dataset.vfm.split('|');const v=VARS.find(x=>x.sku===s);const F=[...v.fotos];const k=+i;[F[k-1],F[k]]=[F[k],F[k-1]];if(await guardar(v,F))pintarVCol(d,p,solo)});
}

/* ---- Tienda → Productos: "+ Color" en un solo paso (crea el código, copia las cajas, lo suma al contenedor y sube fotos) ---- */
async function nuevoColor(p){
  if(!VARS.length||!PAL.length)await loadSkus();
  if(!master.length||master[0].piezas_por_caja===undefined)await loadMaster();const m=byCod(p.id);if(!m)return toast('Este producto no está en el Maestro: no se le pueden crear colores');
  const V=varsDe(p.id),libres=PAL.filter(c=>c.activo&&!VARS.some(v=>v.codigo_master===p.id&&v.color===c.codigo));
  const {data:peds}=await sb.from('eco_pedidos').select('id,nombre,estado').neq('estado','cerrado').order('created_at');
  const pz=+m.piezas_por_caja||1;
  const d=document.createElement('dialog');d.style.maxWidth='560px';document.body.appendChild(d);
  d.innerHTML=`<div class="dh"><h2>Nuevo color · ${esc(p.tipo+' '+p.nombre)}</h2><button class="btn" data-x>Cerrar</button></div><div class="db" id="ncb">
   <label>Color</label><select id="ncc"><option value="">Elegí el color…</option>${libres.map(c=>`<option value="${c.codigo}">${esc(c.nombre)}</option>`).join('')}</select>
   <div class="hint" style="margin-top:4px">¿No está el color? Se agrega en Administración → Colores FORMA.</div>
   <label style="margin-top:12px">¿En qué contenedor viene?</label><select id="ncp"><option value="">Todavía no sé (no se puede publicar hasta cargarlo)</option>${(peds||[]).map(x=>`<option value="${x.id}">${esc(x.nombre)}</option>`).join('')}</select>
   <label style="margin-top:12px">¿Cuántas cajas vienen?</label><input id="ncn" class="num" inputmode="numeric" placeholder="ej. 10">
   <div class="hint" style="margin-top:4px">${pz>1?`Cada caja trae ${pz} unidades (se vende la caja completa).`:V.some(v=>CAJAS.filter(k=>k.sku===v.sku).length>1)?'Cada unidad viene en 2 cajas (tapa y base): poné cuántas unidades vienen.':'1 unidad por caja.'} Se suma al contenedor y a su packing list.</div>
   <label style="margin:14px 0 0;display:flex;gap:8px;align-items:center"><input type="checkbox" id="ncpub" checked style="width:auto"> Publicarlo en la tienda</label>
   <div class="bar" style="margin-top:14px"><span class="hint neg" id="nce"></span><span class="sp"></span><button class="btn dk" id="ncok">Crear color</button></div></div>`;
  d.querySelector('[data-x]').onclick=()=>{d.close();d.remove();drawProds()};d.showModal();
  d.querySelector('#ncok').onclick=async()=>{const c=d.querySelector('#ncc').value,pid=+d.querySelector('#ncp').value||null,n=Math.round(pnum(d.querySelector('#ncn').value)||0),e=d.querySelector('#nce');
    if(!c)return e.textContent='Elegí el color';if(pid&&!(n>0))return e.textContent='Poné cuántas cajas vienen';
    const b=d.querySelector('#ncok');b.disabled=true;b.textContent='Creando…';
    const base=V[0],KB=base?CAJAS.filter(k=>k.sku===base.sku):[];
    const {data:nv,error}=await sb.from('variantes').insert({sku:'',codigo_master:p.id,color:c,descripcion:(base&&base.descripcion)||m.descripcion||null,orden:VARS.filter(v=>v.codigo_master===p.id).length+1,publicado:d.querySelector('#ncpub').checked}).select().single();
    if(error){b.disabled=false;b.textContent='Crear color';return e.textContent='No se pudo crear: '+error.message}
    /* las cajas se copian de otro color del mismo producto (mismas medidas); si no hay, una caja completa */
    const filas=(KB.length?KB:[{parte:'COMPLETA',piezas:pz,orden:1}]).map(k=>({sku_caja:'',sku:nv.sku,parte:k.parte,piezas:k.piezas,largo_cm:k.largo_cm??null,ancho_cm:k.ancho_cm??null,alto_cm:k.alto_cm??null,peso_bruto:k.peso_bruto??null,peso_neto:k.peso_neto??null,orden:k.orden||1}));
    const {data:nk,error:ek}=await sb.from('cajas').insert(filas).select();if(ek)toast('El color se creó pero no sus cajas: revisalo en Colores y cajas');
    if(pid&&n>0&&nk){await sb.from('eco_ingreso').upsert(nk.map(k=>({pedido_id:pid,sku_caja:k.sku_caja,cajas:n})));
      /* el contenedor cuenta piezas: suma las de este color */
      const {data:it}=await sb.from('eco_items').select('id,cant').eq('pedido_id',pid).eq('codigo',p.id).maybeSingle();const piezas=n*(nk.find(k=>k.parte==='COMPLETA')||nk[0]).piezas;
      if(it)await sb.from('eco_items').update({cant:(+it.cant||0)+piezas}).eq('id',it.id);else await sb.from('eco_items').insert({pedido_id:pid,codigo:p.id,cant:piezas,orden:99});
      if(typeof ECO!=='undefined'&&ECO.ped)ECO.ped=[]}
    await loadSkus();await loadEnPedido();
    const nom=colNom(c);d.querySelector('#ncb').innerHTML=`<p class="pos" style="margin-top:0"><b>${esc(nom)} creado</b> (código ${esc(nv.sku)})${pid&&n>0?` y sumado al contenedor: ${n} caja${n>1?'s':''}.`:'. Cuando sepas en qué contenedor viene, cargá sus cajas en Contenedores → Ingreso y packing list.'}</p><h4 style="margin:12px 0 6px">Fotos de ${esc(nom)}</h4><div id="vcol"></div>`;
    pintarVCol(d,p,nv.sku)};
}
