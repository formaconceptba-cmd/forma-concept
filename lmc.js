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
const REG=[['','Todavía sin decidir','La tienda sigue como hoy: gratis en CABA y GBA, express y "a cotizar" en el interior. Igual, cada venta guarda cuánto te cuesta LMC.'],
 ['gratis','Gratis en AMBA desde un monto (recomendado)','Desde ese monto no paga envío; debajo, y en el interior, paga el costo real de LMC con IVA. El envío se suma al precio sugerido de cada producto según sus m³, así lo gratis no sale de tu margen.'],
 ['real','Siempre el costo real','El cliente paga lo que cobra LMC por los m³ de su pedido, con IVA, redondeado a $1.000.'],
 ['zona','Tarifa fija por zona','Un precio fijo para AMBA y otro para el interior, sin importar el tamaño del pedido.']];
let CT={},TZ=[];
const ivaR=v=>Math.ceil(v*1.21/1000)*1000;
function m3Cod(cod){const m=typeof byCod==='function'?byCod(cod):null;return m?(+m.cbm||0)*(+m.piezas_por_caja||1):0}
async function guardarPar(k,v){ECO.par[k]=v;const {error}=await sb.from('eco_param').upsert({id:1,par:ECO.par,aranceles:ECO.ar,updated_at:new Date().toISOString()});if(window.MG)MG.ok=false;return !error}
const cfgSet=(k,v)=>sb.from('config_tienda').upsert({key:k,value:String(v)});

async function drawLMC(){const m=$('#m');m.innerHTML='<p class="hint">Cargando…</p>';
  if(typeof ecoLoad==='function'&&(!ECO.par||!ECO.par.lmcPosDia))await ecoLoad();if(typeof master!=='undefined'&&!master.length&&typeof loadMaster==='function')await loadMaster();if(typeof prods!=='undefined'&&!prods.length&&typeof loadProds==='function')await loadProds();
  const [{data:ct},{data:tz}]=await Promise.all([sb.from('config_tienda').select('key,value'),sb.from('envio_tarifas').select('*').order('orden')]);if(tab!=='envios')return;
  CT=Object.fromEntries((ct||[]).map(r=>[r.key,r.value]));TZ=tz||[];const P=ECO.par,tc=+P.tc||1,reg=CT.envio_regla||'';
  const ingreso=(+P.lmcRetiroPuerto||0)+(+P.lmcVacio||0)+(+P.lmcDescarga||0),m3mes=(+P.lmcPosDia||0)*30/((+P.lmcPalletM3||1.8)*(+P.lmcOcup||0.75));
  const PL=(typeof prods!=='undefined'?prods:[]).filter(p=>p.linea!=='Nacional'&&m3Cod(p.id)>0);
  m.innerHTML=`<div class="bar"><b style="font:500 20px Outfit,sans-serif">Depósito y envíos · LMC</b><span class="sp"></span><button class="btn dk" id="lmcIA">Cargar una cotización con IA</button></div>
   <p class="hint" style="max-width:860px">LMC Logística (Moreno) reemplaza a Pailos. Cobra cada pedido según sus m³, la posición de pallet por día y el ingreso de cada contenedor. Todos los valores son <b>+ IVA</b> y se pueden cambiar cuando llegue la propuesta firmada.</p>
   <section class="bx" style="--cc:var(--c-deposito)"><header class="bx-h"><i></i><h3>Tarifas de LMC</h3><span class="hint">+ IVA · las usan contenedores, precios, Gastos y la tienda</span></header><div class="bx-b">
    <div class="lmc-g">${F.map(([g,L])=>`<div class="lmc-c"><h4>${g}</h4>${L.map(([k,t,u])=>`<label class="lmc-r"><span>${t}</span><span class="lmc-i">${u==='$'?'$ ':''}<input class="num" data-lp="${k}" value="${u==='%'?n0(P[k]):u==='m³'?n0(P[k]):P[k]!=null?Math.round(P[k]).toLocaleString('es-AR'):''}" inputmode="decimal">${u==='m³'?' m³':''}</span></label>`).join('')}</div>`).join('')}</div>
    <div class="kq kq3" style="margin-top:12px">${[['Ingreso de un contenedor',ars(ingreso)+' + IVA'],['Guardar 1 m³ un mes',`${ars(m3mes)} (${(m3mes/tc).toFixed(2).replace('.',',')} USD)`],['Antes con Pailos','14,61 USD por m³ y mes']].map(([t,v])=>`<div><span>${t}</span><b>${v}</b></div>`).join('')}</div></div></section>
   <section class="bx" style="--cc:var(--c-ventas)"><header class="bx-h"><i></i><h3>Cuánto le cobrás el envío al cliente</h3></header><div class="bx-b">
    <div class="lmc-reg">${REG.map(([k,t,d])=>`<label class="lmc-o${reg===k?' on':''}"><input type="radio" name="lreg" value="${k}" ${reg===k?'checked':''}><span><b>${t}</b><small class="hint">${d}</small>
     ${k==='gratis'?`<span class="lmc-x">Gratis desde $ <input class="num" id="lgd" value="${CT.envio_gratis_desde?(+CT.envio_gratis_desde).toLocaleString('es-AR'):''}" placeholder="500.000" inputmode="numeric" style="width:110px"></span>`:''}
     ${k==='zona'?`<span class="lmc-x">AMBA $ <input class="num" id="lfa" value="${CT.envio_fijo_amba||''}" inputmode="numeric" style="width:90px"> · Interior $ <input class="num" id="lfi" value="${CT.envio_fijo_int||''}" inputmode="numeric" style="width:90px"></span>`:''}</span></label>`).join('')}</div></div></section>
   <section class="bx" style="--cc:var(--c-stock)"><header class="bx-h"><i></i><h3>Simulador</h3><span class="hint">cuánto cuesta y cuánto se cobra un envío</span></header><div class="bx-b">
    <div class="bar" style="flex-wrap:wrap;gap:8px"><select id="lsp" style="max-width:340px">${PL.map(p=>`<option value="${esc(p.id)}">${esc(p.tipo+' '+p.nombre)} · ${n0(Math.round(m3Cod(p.id)*1000)/1000)} m³</option>`).join('')||'<option value="">No hay productos con m³ cargados</option>'}</select>
     <input id="lsq" class="num" value="1" style="width:60px" inputmode="numeric"> unidades <select id="lsz"><option value="amba">AMBA</option><option value="int">Interior</option><option value="ret">Retiro en Moreno</option></select></div><div id="lsr" style="margin-top:10px"></div></div></section>
   <section class="bx" style="--cc:var(--c-config)"><header class="bx-h"><i></i><h3>Zonas por código postal</h3><span class="hint">AMBA o interior · falta el listado exacto de LMC</span><span class="sp"></span>${TZ.length?'':'<button class="btn" id="lzs">Cargar zonas sugeridas</button>'}</header><div class="bx-b">
    <div class="wrap"><table><thead><tr><th>Zona</th><th>Nombre</th><th class="n">CP desde</th><th class="n">CP hasta</th><th class="n">$ por m³</th><th class="n">Mínimo $</th><th>Activa</th><th></th></tr></thead><tbody>
    ${TZ.map(t=>`<tr><td><b>${esc(t.zona)}</b></td>${['nombre','desde_cp','hasta_cp','precio_m3','minimo'].map(k=>`<td class="${k==='nombre'?'':'n'}"><input data-tz="${esc(t.zona)}|${k}" class="${k==='nombre'?'':'num n'}" style="width:${k==='nombre'?'160':'90'}px" value="${t[k]??''}" placeholder="${k==='precio_m3'?n0(P.lmcEnvioM3):k==='minimo'?n0(P.lmcEnvioMin):''}"></td>`).join('')}<td><input type="checkbox" data-ta="${esc(t.zona)}" ${t.activo?'checked':''} style="width:auto"></td><td><button class="lnk" data-td="${esc(t.zona)}">Borrar</button></td></tr>`).join('')||'<tr><td colspan="8" class="hint">Sin zonas: mientras tanto, CP 1000 a 1899 es AMBA y el resto, interior. Precio y mínimo vacíos = las tarifas de LMC de arriba.</td></tr>'}</tbody></table></div>
    <div class="bar" style="margin-top:8px;gap:8px"><input id="tzn" placeholder="Código de zona (ej. AMBA)" style="width:180px"><button class="btn" id="tzadd">+ Zona</button></div></div></section>
   <section class="bx" style="--cc:var(--c-config)"><header class="bx-h"><i></i><h3>Retiro en el depósito</h3><span class="hint">sin envío; se cobra igual la preparación</span></header><div class="bx-b">
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px"><div><label>Dirección</label><input data-cf="retiro_dir" value="${esc(CT.retiro_dir||'')}" placeholder="Dirección de LMC en Moreno"></div><div><label>Horario</label><input data-cf="retiro_horario" value="${esc(CT.retiro_horario||'')}" placeholder="Lunes a viernes de 9 a 16, con turno"></div><div><label>Aviso</label><input data-cf="retiro_nota" value="${esc(CT.retiro_nota||'')}" placeholder="Pedí turno por WhatsApp antes de ir."></div></div>
    ${/Lan[uú]s/i.test(CT.retiro_dir||'')?'<p class="hint neg" style="margin:8px 0 0">La dirección todavía es la de Lanús: cambiala por la de LMC en Moreno.</p>':''}</div></section>
   <section class="bx" style="--cc:var(--c-gastos)"><header class="bx-h"><i></i><h3>Falta que LMC nos pase</h3></header><div class="bx-b"><ul class="bx-ul">
    <li>La propuesta firmada con estas tarifas.</li><li>El listado de partidos o códigos postales que cubren en AMBA.</li><li>La documentación de la API y los nombres de los estados del pedido (para mandar las órdenes y leer el stock solos).</li><li>Cómo manejan las mesas que vienen en 2 cajas.</li><li>Su CUIT y la dirección de retiro.</li></ul>
    <p class="hint">Mientras no esté la API, la orden a LMC sale en Excel por mail y el stock se sigue manejando desde Inventario.</p></div></section>`;
  bind(P)}

function bind(P){const m=$('#m');
  m.querySelectorAll('[data-lp]').forEach(i=>i.onchange=async()=>{const k=i.dataset.lp;let v=num(i.value);if(v==null||!isFinite(v))return toast('Número inválido');if(k==='lmcOcup'&&v>1)v=v/100;toast(await guardarPar(k,v)?'Guardado: contenedores, precios y la tienda ya lo usan':'No se pudo guardar');drawLMC()});
  m.querySelectorAll('[name=lreg]').forEach(r=>r.onchange=async()=>{const v=r.value;
    if(v==='gratis'&&!(num(m.querySelector('#lgd').value)>0)){toast('Poné desde qué monto es gratis');drawLMC();return}
    if(v==='zona'&&!(num(m.querySelector('#lfa').value)>=0&&m.querySelector('#lfa').value)){toast('Poné la tarifa de AMBA y la del interior');drawLMC();return}
    if(!confirm(v?'La tienda va a empezar a cobrar el envío de esta forma, desde ahora. ¿Seguimos?':'La tienda vuelve a cobrar el envío como antes (gratis en CABA y GBA). ¿Seguimos?')){drawLMC();return}
    await cfgSet('envio_regla',v);await guardarPar('envioEnPrecio',v==='gratis'?1:0);toast('Listo: la tienda ya cobra así');drawLMC()});
  const gd=m.querySelector('#lgd');if(gd)gd.onchange=async()=>{const v=num(gd.value);if(!(v>0))return toast('Monto inválido');await cfgSet('envio_gratis_desde',Math.round(v));toast('Guardado');sim()};
  [['#lfa','envio_fijo_amba'],['#lfi','envio_fijo_int']].forEach(([s,k])=>{const i=m.querySelector(s);if(i)i.onchange=async()=>{const v=num(i.value);if(!(v>=0))return toast('Monto inválido');await cfgSet(k,Math.round(v));toast('Guardado');sim()}});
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
  const m3=m3Cod(cod)*q,prep=+P.lmcPrep||0,env=z==='ret'?0:Math.max(+P.lmcEnvioMin||0,m3*(+P.lmcEnvioM3||0)),costo=env+prep,sub=(+p.precio_lista||0)*q,reg=CT.envio_regla||'';
  const cobra=z==='ret'?0:reg==='real'?ivaR(costo):reg==='zona'?+CT[z==='int'?'envio_fijo_int':'envio_fijo_amba']||0:reg==='gratis'?(z==='amba'&&+CT.envio_gratis_desde>0&&sub>=+CT.envio_gratis_desde?0:ivaR(costo)):null;
  const dif=cobra==null?null:cobra/1.21-costo;
  o.innerHTML=`<div class="kq kq3">${[['m³ del pedido',(Math.round(m3*1000)/1000).toString().replace('.',',')+' m³'],['Costo LMC',`${ars(costo)} + IVA = ${ars(costo*1.21)}`],['Se le cobra al cliente',cobra==null?'como hoy (sin regla)':cobra?ars(cobra):'Gratis']].map(([t,v])=>`<div><span>${t}</span><b>${v}</b></div>`).join('')}</div>
   <p class="hint" style="margin:8px 0 0">Producto ${ars(sub)}${sub?` · el envío es el ${((costo*1.21)/sub*100).toFixed(1).replace('.',',')}% del precio`:''}${dif==null?'':` · ${dif>=0?'el envío te deja':'el envío te cuesta'} <b class="${dif<0?'neg':''}">${ars(Math.abs(dif))}</b> sin IVA`}${reg==='gratis'&&dif<0?' (ya está incluido en el precio sugerido del producto)':''}.</p>`}

if(typeof drawEnvios==='function')drawEnvios=drawLMC;
if(window.AYUDA)AYUDA.envios='Tarifas de LMC, cuánto le cobrás el envío al cliente, un simulador, las zonas por código postal y el retiro en el depósito.';
document.head.insertAdjacentHTML('beforeend',`<style>
.lmc-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px}.lmc-c h4{margin:0 0 6px}.lmc-r{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:5px 0;border-bottom:1px solid #f0efeb;font-size:13.5px}.lmc-i{white-space:nowrap}.lmc-i input{width:100px}
.lmc-reg{display:grid;gap:8px}.lmc-o{display:grid;grid-template-columns:auto 1fr;gap:10px;border:1px solid #e4e3df;border-radius:12px;padding:12px;cursor:pointer}.lmc-o.on{border-color:#1baf7a;box-shadow:inset 0 0 0 1px #1baf7a}.lmc-o input[type=radio]{width:auto;margin-top:3px}.lmc-o small{display:block;margin-top:2px}.lmc-x{display:block;margin-top:6px;font-size:13px}
</style>`);
})();
