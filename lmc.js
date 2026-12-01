/* ---------- Para cargar → Costos y logística → Depósito y envíos (LMC) ----------
   · Tarifas de LMC (+ IVA): se guardan en eco_param.par (las usan contenedores, precios, Gastos y el checkout).
   · Cuánto se le cobra el envío al cliente: config_tienda.envio_regla = '' (como hoy) | 'gratis' (gratis en AMBA desde $X) | 'real' | 'zona'.
     El precio lo calcula el servidor (api/checkout.js) y la tienda lo muestra. Con 'gratis', el envío entra en el precio de cada producto (par.envioEnPrecio).
   · Simulador, zonas por código postal (tabla envio_tarifas), retiro en el depósito y lo que falta que pase LMC. */
(function(){
const n0=v=>v==null||v===''?'':String(v).replace('.',','),num=v=>{const x=typeof eNum==='function'?eNum(v):+String(v).replace(/\./g,'').replace(',','.');return x};
const F=[
 ['Ingreso del contenedor (una vez por contenedor)',[['lmcRetiroPuerto','Retiro en puerto y traslado a Moreno','$'],['lmcVacio','Devolución del vacío (antes de las 12 h)','$'],['lmcDescarga','Descarga a mano, control y etiquetado','$']]],
 ['Depósito (sólo el tiempo ocupado)',[['lmcPosDia','Posición estándar (1,00 × 1,20 × 1,50 m), por día','$'],['lmcPosLargaDia','Posición larga (cajas de más de 1,20 m), por día','$'],['lmcPalletM3','m³ útiles de una posición','m³'],['lmcOcup','Qué tan lleno va cada pallet (0,75 = 75%)','%']]],
 ['Por pedido',[['lmcPrep','Preparación con etiquetado (también en retiro)','$'],['lmcEnvioM3','Envío, por m³ (AMBA y hasta el expreso en el interior)','$'],['lmcEnvioMin','Mínimo por entrega','$']]],
 ['Devoluciones',[['lmcReingreso','Reingreso a stock, por unidad','$'],['lmcReacond','Reacondicionamiento, por unidad','$'],['lmcDescarte','Descarte, por unidad','$']]]];
let CT={},TZ=[];
const ivaR=v=>Math.ceil(v*1.21/1000)*1000;
const hoyAR=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);
/* la misma regla que usa el checkout (api/checkout.js): base (costo real × % o fija por zona) y encima gratis desde $X y promo entre fechas */
function regla(C){const r=C.envio_regla==='gratis'?'real':C.envio_regla||'';return {base:['real','zona'].includes(r)?r:'',pct:C.envio_pct!=null&&C.envio_pct!==''?+C.envio_pct:100,
  gd:+C.envio_gratis_desde||0,gdInt:C.envio_gratis_int==='1',pd:C.envio_promo_desde||'',ph:C.envio_promo_hasta||'',pmin:+C.envio_promo_min||0,pInt:C.envio_promo_int==='1',fa:+C.envio_fijo_amba||0,fi:+C.envio_fijo_int||0}}
function cobro(R,costo,sub,interior){if(!R.base)return {v:null};const pOn=R.pd&&R.ph&&hoyAR()>=R.pd&&hoyAR()<=R.ph;
  if(R.gd>0&&sub>=R.gd&&(!interior||R.gdInt))return {v:0,m:'gratis desde '+ars(R.gd)};if(pOn&&sub>=R.pmin&&(!interior||R.pInt))return {v:0,m:'promo de envío gratis'};
  return {v:R.base==='zona'?(interior?R.fi:R.fa):ivaR(costo*R.pct/100)}}
function formCobro(R,P){const v=x=>x?Math.round(x).toLocaleString('es-AR'):'',enPrecio=+P.envioEnPrecio===1,ck=(x)=>x?'checked':'',on=x=>x?' on':'';
  return `<h4 class="bx-t" style="margin-top:0">1 · La regla de siempre</h4><div class="lmc-reg">
   <label class="lmc-o${on(!R.base)}"><input type="radio" name="lb" value="" ${ck(!R.base)}><span><b>Como hasta ahora</b><small class="hint">Gratis en CABA y GBA, express y "a cotizar" en el interior. Igual, cada venta guarda cuánto te cuesta LMC.</small></span></label>
   <label class="lmc-o${on(R.base==='real')}"><input type="radio" name="lb" value="real" ${ck(R.base==='real')}><span><b>El costo de LMC, con el ajuste que quieras</b><small class="hint">Lo que cobra LMC por los m³ del pedido, con IVA, redondeado a $1.000.</small>
    <span class="lmc-x">Le cobrás el <input class="num" id="lpct" value="${R.pct}" style="width:60px" inputmode="numeric"> % del costo <span class="hint">· 100 = el costo real · 70 = absorbés el 30% · 110 = le sumás un 10%</span></span></span></label>
   <label class="lmc-o${on(R.base==='zona')}"><input type="radio" name="lb" value="zona" ${ck(R.base==='zona')}><span><b>Un precio fijo por zona</b><small class="hint">El mismo precio para cualquier pedido, chico o grande.</small>
    <span class="lmc-x">AMBA $ <input class="num" id="lfa" value="${v(R.fa)}" inputmode="numeric" style="width:100px"> · Interior $ <input class="num" id="lfi" value="${v(R.fi)}" inputmode="numeric" style="width:100px"></span></span></label></div>
   <h4 class="bx-t">2 · Envío gratis <span class="hint">· se suma a la regla de siempre; podés usar las dos opciones a la vez</span></h4><div class="lmc-reg">
   <label class="lmc-o${on(R.gd)}"><input type="checkbox" id="lgon" ${ck(R.gd)}><span><b>Gratis desde un monto de compra</b>
    <span class="lmc-x">Desde $ <input class="num" id="lgd" value="${v(R.gd)}" placeholder="2.000.000" inputmode="numeric" style="width:120px"> <label class="lmc-in"><input type="checkbox" id="lgi" ${ck(R.gdInt)}> también en el interior</label></span></span></label>
   <label class="lmc-o${on(R.pd)}"><input type="checkbox" id="lpon" ${ck(R.pd)}><span><b>Promo: envío gratis por un tiempo</b>
    <span class="lmc-x">Del <input type="date" id="lpd" value="${R.pd}" style="width:auto"> al <input type="date" id="lph" value="${R.ph}" style="width:auto"> · compra mínima $ <input class="num" id="lpm" value="${v(R.pmin)}" placeholder="sin mínimo" inputmode="numeric" style="width:110px"> <label class="lmc-in"><input type="checkbox" id="lpi" ${ck(R.pInt)}> también en el interior</label></span></span></label></div>
   <h4 class="bx-t">3 · En los precios</h4>
   <label class="lmc-o${on(enPrecio)}"><input type="checkbox" id="lenp" ${ck(enPrecio)}><span><b>Sumar el envío al precio sugerido de cada producto</b><small class="hint">Según los m³ de cada uno. Conviene si vas a regalar el envío seguido: así lo que absorbés no sale de tu margen. Si no lo marcás, la proyección reserva el ${eP(+P.entrega||0)} de cada venta para envíos (Costos de importación y venta → Entrega al cliente).</small></span></label>
   <div class="bar" style="margin-top:12px;gap:10px"><span class="hint" id="lres"></span><span class="sp"></span><button class="btn dk" id="lsave">Guardar y aplicar en la tienda</button></div>`}
/* lo proyectado (reserva de la proyección) contra lo real (ventas con costo LMC guardado) */
async function real(P){const w=$('#m').querySelector('#lreal');if(!w)return;const desde=new Date(Date.now()-90*864e5).toISOString();
  const {data}=await sb.from('orders').select('id,total,costo_envio,tracking,estado,created_at').gte('created_at',desde);if(!w.isConnected)return;
  const O=(data||[]).filter(o=>['pagado','en_camino','entregado'].includes(o.estado)&&o.tracking&&o.tracking.lmc);
  const proy=+P.envioEnPrecio===1?'el envío de cada producto va dentro de su precio sugerido':`se reserva el ${eP(+P.entrega||0)} de cada venta para envíos`;
  if(!O.length){w.innerHTML=`<p style="margin:0">En la proyección, ${proy}.</p><p class="hint" style="margin:6px 0 0">Todavía no hay ventas con LMC. Cuando empiecen, acá vas a ver cuánto costaron los envíos, cuánto cobraste y cuánto absorbiste, contra lo proyectado.</p>`;return}
  const venta=O.reduce((a,o)=>a+(+o.total-(+o.costo_envio||0))/1.21,0),costo=O.reduce((a,o)=>a+(+o.tracking.lmc.envio||0)+(+o.tracking.lmc.prep||0)+(o.tracking.lmc.nac?+o.tracking.lmc.nac.est||0:0),0),cobrado=O.reduce((a,o)=>a+(+o.costo_envio||0)/1.21,0),abs=costo-cobrado,pr=venta?abs/venta:0,pp=+P.envioEnPrecio===1?null:+P.entrega||0;
  w.innerHTML=`<div class="kq kq3">${[['Ventas con LMC',O.length+' · '+ars(venta)+' sin IVA'],['Costo de envíos LMC',ars(costo)+' + IVA'],['Cobrado a clientes',ars(cobrado)+' sin IVA'],['Absorbiste',`${ars(abs)} · ${eP(pr)} de la venta`]].map(([t,v])=>`<div><span>${t}</span><b>${v}</b></div>`).join('')}</div>
   <p class="hint" style="margin:8px 0 0">En la proyección, ${proy}.${pp!=null?` Real: ${eP(pr)} → ${pr>pp?'<b class="neg">absorbés más de lo proyectado</b>':'<b class="pos">dentro de lo proyectado</b>'}.`:''}</p>`}
function m3Cod(cod){const m=typeof byCod==='function'?byCod(cod):null;return m?(+m.cbm||0)*(+m.piezas_por_caja||1):+(window.M3NAC||{})[cod]||0}
async function guardarPar(k,v){ECO.par[k]=v;const {error}=await sb.from('eco_param').upsert({id:1,par:ECO.par,aranceles:ECO.ar,updated_at:new Date().toISOString()});if(window.MG)MG.ok=false;return !error}
const cfgSet=(k,v)=>sb.from('config_tienda').upsert({key:k,value:String(v)});

async function drawLMC(){const m=$('#m');m.innerHTML='<p class="hint">Cargando…</p>';
  if(typeof ecoLoad==='function'&&(!ECO.par||!ECO.par.lmcPosDia))await ecoLoad();if(typeof master!=='undefined'&&!master.length&&typeof loadMaster==='function')await loadMaster();if(typeof prods!=='undefined'&&!prods.length&&typeof loadProds==='function')await loadProds();
  const [{data:ct},{data:tz}]=await Promise.all([sb.from('config_tienda').select('key,value'),sb.from('envio_tarifas').select('*').order('orden')]);if(tab!=='envios')return;
  CT=Object.fromEntries((ct||[]).map(r=>[r.key,r.value]));TZ=tz||[];const P=ECO.par,tc=+P.tc||1,reg=CT.envio_regla||'';
  const ingreso=(+P.lmcRetiroPuerto||0)+(+P.lmcVacio||0)+(+P.lmcDescarga||0),m3mes=(+P.lmcPosDia||0)*30/((+P.lmcPalletM3||1.8)*(+P.lmcOcup||0.75));
  try{window.M3NAC=JSON.parse(CT.m3_nac||'{}')||{}}catch(e){window.M3NAC={}}
  const PL=(typeof prods!=='undefined'?prods:[]).filter(p=>m3Cod(p.id)>0);
  m.innerHTML=`<div class="bar"><b style="font:500 20px Outfit,sans-serif">Depósito y envíos · LMC</b><span class="sp"></span><button class="btn dk" id="lmcIA">Cargar una cotización con IA</button></div>
   <p class="hint" style="max-width:860px">LMC Logística (Moreno) reemplaza a Pailos. Cobra cada pedido según sus m³, la posición de pallet por día y el ingreso de cada contenedor. Todos los valores son <b>+ IVA</b> y se pueden cambiar cuando llegue la propuesta firmada.</p>
   <section class="bx" style="--cc:var(--c-deposito)"><header class="bx-h"><i></i><h3>Tarifas de LMC</h3><span class="hint">+ IVA · las usan contenedores, precios, Gastos y la tienda</span></header><div class="bx-b">
    <div class="lmc-g">${F.map(([g,L])=>`<div class="lmc-c"><h4>${g}</h4>${L.map(([k,t,u])=>`<label class="lmc-r"><span>${t}</span><span class="lmc-i">${u==='$'?'$ ':''}<input class="num" data-lp="${k}" value="${u==='%'?n0(P[k]):u==='m³'?n0(P[k]):P[k]!=null?Math.round(P[k]).toLocaleString('es-AR'):''}" inputmode="decimal">${u==='m³'?' m³':''}</span></label>`).join('')}</div>`).join('')}</div>
    <div class="kq kq3" style="margin-top:12px">${[['Ingreso de un contenedor',ars(ingreso)+' + IVA'],['Guardar 1 m³ un mes',`${ars(m3mes)} (${(m3mes/tc).toFixed(2).replace('.',',')} USD)`],['Antes con Pailos','14,61 USD por m³ y mes']].map(([t,v])=>`<div><span>${t}</span><b>${v}</b></div>`).join('')}</div></div></section>
   <section class="bx" style="--cc:var(--c-ventas)"><header class="bx-h"><i></i><h3>Cuánto le cobrás el envío al cliente</h3><span class="hint">armalo y tocá Guardar: recién ahí cambia la tienda</span></header><div class="bx-b">${formCobro(regla(CT),P)}</div></section>
   <section class="bx" style="--cc:var(--c-gastos)"><header class="bx-h"><i></i><h3>Lo proyectado contra lo real</h3><span class="hint">ventas con LMC de los últimos 90 días</span></header><div class="bx-b" id="lreal"><p class="hint">Calculando…</p></div></section>
   <section class="bx" style="--cc:var(--c-stock)"><header class="bx-h"><i></i><h3>Simulador</h3><span class="hint">cuánto cuesta y cuánto se cobra un envío</span></header><div class="bx-b">
    <div class="bar" style="flex-wrap:wrap;gap:8px"><select id="lsp" style="max-width:340px">${PL.map(p=>`<option value="${esc(p.id)}">${esc(p.tipo+' '+p.nombre)} · ${n0(Math.round(m3Cod(p.id)*1000)/1000)} m³</option>`).join('')||'<option value="">No hay productos con m³ cargados</option>'}</select>
     <input id="lsq" class="num" value="1" style="width:60px" inputmode="numeric"> unidades <select id="lsz"><option value="amba">AMBA</option><option value="int">Interior</option><option value="ret">Retiro en Moreno</option></select></div><div id="lsr" style="margin-top:10px"></div></div></section>
   <section class="bx" style="--cc:var(--c-config)"><header class="bx-h"><i></i><h3>AMBA o interior: cómo se decide</h3></header><div class="bx-b">
    <p style="margin:0">Con el <b>código postal</b> que pone el cliente en el checkout: del <b>1000 al 1899 es AMBA</b> (CABA y GBA) y el resto es interior. No se cobra distinto por barrio: el precio sale de los m³ del pedido.</p>
    <details class="bx-more"${TZ.length?' open':''}><summary>Cambiar las zonas (sólo si LMC pasa un listado distinto o precios distintos por zona)</summary>
    <p class="hint">Si esta tabla está vacía, vale la regla de arriba con las tarifas de LMC. Si cargás zonas, mandan ellas: por ejemplo, para sacar un partido que LMC no cubre o cobrar otro precio por m³ en una zona.</p>${TZ.length?'':'<button class="btn" id="lzs" style="margin-bottom:8px">Cargar AMBA e interior para editarlas</button>'}
    <div class="wrap"><table><thead><tr><th>Zona</th><th>Nombre</th><th class="n">CP desde</th><th class="n">CP hasta</th><th class="n">$ por m³</th><th class="n">Mínimo $</th><th>Activa</th><th></th></tr></thead><tbody>
    ${TZ.map(t=>`<tr><td><b>${esc(t.zona)}</b></td>${['nombre','desde_cp','hasta_cp','precio_m3','minimo'].map(k=>`<td class="${k==='nombre'?'':'n'}"><input data-tz="${esc(t.zona)}|${k}" class="${k==='nombre'?'':'num n'}" style="width:${k==='nombre'?'160':'90'}px" value="${t[k]??''}" placeholder="${k==='precio_m3'?n0(P.lmcEnvioM3):k==='minimo'?n0(P.lmcEnvioMin):''}"></td>`).join('')}<td><input type="checkbox" data-ta="${esc(t.zona)}" ${t.activo?'checked':''} style="width:auto"></td><td><button class="lnk" data-td="${esc(t.zona)}">Borrar</button></td></tr>`).join('')||'<tr><td colspan="8" class="hint">Sin zonas: mientras tanto, CP 1000 a 1899 es AMBA y el resto, interior. Precio y mínimo vacíos = las tarifas de LMC de arriba.</td></tr>'}</tbody></table></div>
    <div class="bar" style="margin-top:8px;gap:8px"><input id="tzn" placeholder="Código de zona (ej. AMBA)" style="width:180px"><button class="btn" id="tzadd">+ Zona</button></div></details></div></section>
   <section class="bx" style="--cc:var(--c-config)"><header class="bx-h"><i></i><h3>Retiro en el depósito</h3><span class="hint">sin envío; se cobra igual la preparación</span></header><div class="bx-b">
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px"><div><label>Dirección</label><input data-cf="retiro_dir" value="${esc(CT.retiro_dir||'')}" placeholder="Dirección de LMC en Moreno"></div><div><label>Horario</label><input data-cf="retiro_horario" value="${esc(CT.retiro_horario||'')}" placeholder="Lunes a viernes de 9 a 16, con turno"></div><div><label>Aviso</label><input data-cf="retiro_nota" value="${esc(CT.retiro_nota||'')}" placeholder="Pedí turno por WhatsApp antes de ir."></div></div>
    ${/Lan[uú]s/i.test(CT.retiro_dir||'')?'<p class="hint neg" style="margin:8px 0 0">La dirección todavía es la de Lanús: cambiala por la de LMC en Moreno.</p>':''}</div></section>
   <section class="bx" style="--cc:var(--c-gastos)"><header class="bx-h"><i></i><h3>Falta que LMC nos pase</h3></header><div class="bx-b"><ul class="bx-ul">
    <li>La propuesta firmada con estas tarifas.</li><li>El listado de partidos o códigos postales que cubren en AMBA.</li><li>La documentación de la API y los nombres de los estados del pedido (para mandar las órdenes y leer el stock solos).</li><li>Cómo manejan las mesas que vienen en 2 cajas.</li><li>Su CUIT y la dirección de retiro.</li></ul>
    <p class="hint">Mientras no esté la API, la orden a LMC sale en Excel por mail y el stock se sigue manejando desde Inventario.</p></div></section>`;
  bind(P);real(P)}

function bind(P){const m=$('#m');
  m.querySelectorAll('[data-lp]').forEach(i=>i.onchange=async()=>{const k=i.dataset.lp;let v=num(i.value);if(v==null||!isFinite(v))return toast('Número inválido');if(k==='lmcOcup'&&v>1)v=v/100;toast(await guardarPar(k,v)?'Guardado: contenedores, precios y la tienda ya lo usan':'No se pudo guardar');drawLMC()});
  /* el formulario del cobro: el resumen y el simulador se actualizan mientras lo armás; se guarda todo junto con el botón */
  const CT0={...CT},q=s=>m.querySelector(s),on=s=>!!(q(s)&&q(s).checked);
  const leerForm=()=>({base:(m.querySelector('[name=lb]:checked')||{}).value||'',pct:num(q('#lpct').value),fa:num(q('#lfa').value)||0,fi:num(q('#lfi').value)||0,gd:on('#lgon')?num(q('#lgd').value)||0:0,gdInt:on('#lgi'),
    pd:on('#lpon')?q('#lpd').value:'',ph:on('#lpon')?q('#lph').value:'',pmin:num(q('#lpm').value)||0,pInt:on('#lpi'),enp:on('#lenp')});
  const fecha=s=>s.split('-').reverse().join('/');
  const resumen=()=>{const R=leerForm(),t=[];m.querySelectorAll('.lmc-o').forEach(l=>{const i=l.querySelector(':scope > input');l.classList.toggle('on',!!(i&&i.checked))});
    if(!R.base)t.push('Como hasta ahora.');else{t.push(R.base==='real'?`Se cobra el ${R.pct}% del costo de LMC, con IVA`:`AMBA ${ars(R.fa)} · interior ${ars(R.fi)}`);if(R.gd)t.push(`gratis desde ${ars(R.gd)}${R.gdInt?' (también interior)':' en AMBA'}`);if(R.pd&&R.ph)t.push(`promo gratis del ${fecha(R.pd)} al ${fecha(R.ph)}${R.pmin?' desde '+ars(R.pmin):''}`)}
    q('#lres').textContent=t.join(' · ');
    Object.assign(CT,{envio_regla:R.base,envio_pct:R.pct,envio_gratis_desde:R.gd,envio_gratis_int:R.gdInt?'1':'0',envio_promo_desde:R.pd,envio_promo_hasta:R.ph,envio_promo_min:R.pmin,envio_promo_int:R.pInt?'1':'0',envio_fijo_amba:R.fa,envio_fijo_int:R.fi});sim()};
  m.querySelectorAll('#lpct,#lfa,#lfi,#lgd,#lpd,#lph,#lpm,[name=lb],#lgon,#lgi,#lpon,#lpi,#lenp').forEach(e=>e.oninput=e.onchange=resumen);resumen();
  q('#lsave').onclick=async()=>{const R=leerForm();
    if(R.base==='real'&&!(R.pct>=0&&R.pct<=300))return toast('El % tiene que estar entre 0 y 300');
    if(R.base==='zona'&&!(R.fa>0||R.fi>0))return toast('Poné el precio de AMBA y el del interior');
    if(on('#lgon')&&!(R.gd>0))return toast('Poné desde qué monto es gratis');
    if(on('#lpon')&&!(R.pd&&R.ph&&R.pd<=R.ph))return toast('Poné las dos fechas de la promo');
    if(!R.base&&(R.gd||R.pd))return toast('Para sumar envío gratis, elegí primero la regla de siempre (punto 1)');
    if(!confirm('La tienda va a cobrar el envío así desde ahora:\n\n'+q('#lres').textContent+'\n\n¿Seguimos?'))return;
    const rows=[['envio_regla',R.base],['envio_pct',R.pct],['envio_fijo_amba',Math.round(R.fa)],['envio_fijo_int',Math.round(R.fi)],['envio_gratis_desde',R.gd?Math.round(R.gd):''],['envio_gratis_int',R.gdInt?'1':'0'],['envio_promo_desde',R.pd],['envio_promo_hasta',R.ph],['envio_promo_min',R.pmin?Math.round(R.pmin):''],['envio_promo_int',R.pInt?'1':'0']].map(([key,value])=>({key,value:String(value)}));
    const {error}=await sb.from('config_tienda').upsert(rows);if(error){Object.assign(CT,CT0);return toast('No se pudo guardar')}await guardarPar('envioEnPrecio',R.enp?1:0);toast('Listo: la tienda ya cobra así');drawLMC()};
  const ia=m.querySelector('#lmcIA');ia.onclick=()=>window.iaCargar?iaCargar('deposito'):toast('Cargar con IA llega en el próximo paso');
  ['#lsp','#lsq','#lsz'].forEach(s=>{const e=m.querySelector(s);if(e)e.oninput=sim});sim();
  m.querySelectorAll('[data-cf]').forEach(i=>i.onchange=async()=>{const {error}=await cfgSet(i.dataset.cf,i.value.trim());toast(error?'No se pudo guardar':'Guardado')});
  m.querySelectorAll('[data-tz]').forEach(i=>i.onchange=async()=>{const [z,k]=i.dataset.tz.split('|');const v=k==='nombre'?i.value.trim():i.value.trim()===''?null:num(i.value);const {error}=await sb.from('envio_tarifas').update({[k]:v}).eq('zona',z);toast(error?'No se pudo':'Guardado')});
  m.querySelectorAll('[data-ta]').forEach(i=>i.onchange=async()=>{await sb.from('envio_tarifas').update({activo:i.checked}).eq('zona',i.dataset.ta);toast('Guardado')});
  m.querySelectorAll('[data-td]').forEach(b=>b.onclick=async()=>{if(!confirm('¿Borrar la zona '+b.dataset.td+'?'))return;await sb.from('envio_tarifas').delete().eq('zona',b.dataset.td);drawLMC()});
  const za=m.querySelector('#tzadd');za.onclick=async()=>{const z=m.querySelector('#tzn').value.trim().toUpperCase();if(!z)return;const {error}=await sb.from('envio_tarifas').insert({zona:z,nombre:z,desde_cp:1000,hasta_cp:1899,activo:true,orden:TZ.length+1});if(error)return toast('No se pudo (¿ya existe?)');drawLMC()};
  const zs=m.querySelector('#lzs');if(zs)zs.onclick=async()=>{const {error}=await sb.from('envio_tarifas').insert([{zona:'AMBA',nombre:'AMBA (CABA y GBA)',desde_cp:1000,hasta_cp:1899,activo:true,orden:1},{zona:'INTERIOR',nombre:'Interior (hasta el expreso en CABA)',desde_cp:1900,hasta_cp:9999,activo:true,orden:2}]);toast(error?'No se pudo':'Zonas cargadas: revisalas cuando LMC pase su listado');drawLMC()}}

/* simulador: mismo cálculo que el checkout (api/checkout.js) */
function sim(){const m=$('#m'),o=m.querySelector('#lsr');if(!o)return;const P=ECO.par,cod=m.querySelector('#lsp').value,q=Math.max(1,parseInt(m.querySelector('#lsq').value)||1),z=m.querySelector('#lsz').value;
  const p=(typeof prods!=='undefined'?prods:[]).find(x=>x.id===cod);if(!p){o.innerHTML='<p class="hint">Elegí un producto.</p>';return}
  const m3=m3Cod(cod)*q,prep=+P.lmcPrep||0,env=z==='ret'?0:Math.max(+P.lmcEnvioMin||0,m3*(+P.lmcEnvioM3||0)),costo=env+prep,sub=(+p.precio_lista||0)*q;
  const cb=z==='ret'?{v:0}:cobro(regla(CT),costo,sub,z==='int'),cobra=cb.v;
  const dif=cobra==null?null:cobra/1.21-costo;
  o.innerHTML=`<div class="kq kq3">${[['m³ del pedido',(Math.round(m3*1000)/1000).toString().replace('.',',')+' m³'],['Costo LMC',`${ars(costo)} + IVA = ${ars(costo*1.21)}`],['Se le cobra al cliente',cobra==null?'como hoy (sin regla)':cobra?ars(cobra):'Gratis'+(cb.m?' ('+cb.m+')':'')]].map(([t,v])=>`<div><span>${t}</span><b>${v}</b></div>`).join('')}</div>
   <p class="hint" style="margin:8px 0 0">Producto ${ars(sub)}${sub?` · el envío es el ${((costo*1.21)/sub*100).toFixed(1).replace('.',',')}% del precio`:''}${dif==null?'':` · ${dif>=0?'el envío te deja':'el envío te cuesta'} <b class="${dif<0?'neg':''}">${ars(Math.abs(dif))}</b> sin IVA`}${+ECO.par.envioEnPrecio===1&&dif<0?' (está incluido en el precio sugerido del producto)':''}.</p>`}

if(typeof drawEnvios==='function')drawEnvios=drawLMC;
if(window.AYUDA)AYUDA.envios='Tarifas de LMC, cuánto le cobrás el envío al cliente, un simulador, las zonas por código postal y el retiro en el depósito.';
document.head.insertAdjacentHTML('beforeend',`<style>
.lmc-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px}.lmc-c h4{margin:0 0 6px}.lmc-r{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:5px 0;border-bottom:1px solid #f0efeb;font-size:13.5px}.lmc-i{white-space:nowrap}.lmc-i input{width:100px}
.lmc-reg{display:grid;gap:8px}.lmc-o{display:grid;grid-template-columns:auto 1fr;gap:10px;border:1px solid #e4e3df;border-radius:12px;padding:12px;cursor:pointer}.lmc-o.on{border-color:#1baf7a;box-shadow:inset 0 0 0 1px #1baf7a}.lmc-o input[type=radio]{width:auto;margin-top:3px}.lmc-o small{display:block;margin-top:2px}.lmc-x{display:block;margin-top:6px;font-size:13px}.lmc-in{display:inline-flex;gap:6px;align-items:center;margin-left:10px;font-size:13px}.lmc-in input{width:auto}
</style>`);
})();
