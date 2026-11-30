/* ---------- Pedido nuevo → productos del Maestro → orden de compra al proveedor (PDF) ----------
   · "+ Nuevo pedido" pregunta cómo armarlo: eligiendo del Maestro o subiendo la orden/cotización (Excel con códigos del Maestro).
   · "Elegir del Maestro": lista con buscador, proveedor, MOQ, FOB y m³; se tilda y se pone la cantidad.
   · "Orden de compra al proveedor": una por proveedor, con el formato de la FC-01-RUD (Rudi, 27/10/2026).
     Lo de los productos sale del pedido y del Maestro; lo demás (comprador, pago, entrega, rótulos, documentos) es un texto estándar
     que se edita: "Guardar como estándar" lo deja para todas las órdenes, o se cambia sólo para esta.
   · Maestro: menú "Opciones" por producto, "Sumar a un pedido" y la ventana de alertas para corregir. */
(function(){
const css=document.createElement('style');css.textContent=`
.mopt{position:relative;display:inline-block}.mopt>summary{list-style:none;font-size:12.5px;padding:5px 10px;white-space:nowrap}.mopt>summary::-webkit-details-marker{display:none}
.mopt>div{position:fixed;z-index:50;width:220px;background:#fff;border:1px solid #e4e3df;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.12);padding:6px;display:grid}
.mopt>div button{border:0;background:none;text-align:left;padding:8px 10px;border-radius:8px;font:13px var(--f,system-ui);color:inherit;cursor:pointer}.mopt>div button:hover{background:#f3f2ee}
button.mal{padding:0;border:0;background:none;cursor:pointer}button.mal .tag{cursor:pointer}
.npo{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}@media(max-width:640px){.npo{grid-template-columns:1fr}}
.npo button{border:1px solid #e4e3df;background:#fff;border-radius:14px;padding:18px;text-align:left;cursor:pointer;font:14px var(--f,system-ui);color:inherit}.npo button:hover{border-color:#141414}.npo b{display:block;font-size:15.5px;margin-bottom:6px}
.elg td{vertical-align:middle}.elg img{width:44px;height:44px;object-fit:cover;border-radius:6px;background:#eee}.elg tr.on{background:#f4f8ff}
.pof label{display:block;font-size:12px;color:#77756f;margin:10px 0 3px}.pof textarea{width:100%;min-height:86px;font:13px/1.45 var(--f,system-ui)}.pof input{width:100%}
.pof .g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:640px){.pof .g2{grid-template-columns:1fr}}
.epasos{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:0 0 10px}@media(max-width:1000px){.epasos{grid-template-columns:repeat(3,1fr)}}@media(max-width:520px){.epasos{grid-template-columns:1fr 1fr}}
.epasos button{border:1px solid #e4e3df;background:#fff;border-radius:12px;padding:10px 12px;text-align:left;cursor:pointer;font:13px var(--f,system-ui);color:inherit;display:grid;gap:2px}.epasos button:hover{border-color:#141414}.epasos button span{font-size:11.5px;color:#8a8f94}.epasos button.on{background:#141414;color:#fff;border-color:#141414}.epasos button.on span{color:#cfcfcf}
.esub{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.esub button{border:0;background:#ecebe6;border-radius:20px;padding:6px 13px;font:12.5px var(--f,system-ui);cursor:pointer;color:inherit}.esub button.on{background:#2f6fdf;color:#fff}
.mtop>div{width:300px}.mtop>div button small{font-weight:400}
.aloff{opacity:.55}.aloff b::after{content:' · silenciada';font-weight:400;font-size:12px}
.pasos{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.pasos span{font-size:12.5px;padding:5px 10px;border-radius:20px;background:#f3f2ee;color:#5d5d5a}.pasos span.on{background:#141414;color:#fff}`;
document.head.appendChild(css);

const dlg=(html,w=720)=>{const d=document.createElement('dialog');d.style.maxWidth=w+'px';d.style.width='calc(100% - 24px)';d.innerHTML=html;document.body.appendChild(d);d.showModal();d.addEventListener('close',()=>d.remove());const x=d.querySelector('[data-x]');if(x)x.onclick=()=>d.close();return d};
const nroPed=pe=>((String(pe.nombre||'').match(/\d+/)||[])[0]||String(pe.id)).padStart(2,'0');
const sufProv=cods=>{const s=cods.map(c=>String(c).split('-').pop()).filter(Boolean);return (s[0]||'SUP').toUpperCase().slice(0,3)};
async function asegurarEco(){if(typeof ECO==='undefined'||!ECO.ped||!ECO.ped.length)await ecoLoad();if(!master.length)await loadMaster()}

/* ===== Maestro: alertas que se pueden corregir o silenciar =====
   Silenciar = "está bien así" para ESE producto y ESE tipo de alerta (ej. viene desarmado y el m³ es correcto). Queda en config_tienda alertas_off. */
let AOFF=null;
async function aoffLoad(){if(AOFF)return AOFF;try{const {data}=await sb.from('config_tienda').select('value').eq('key','alertas_off').maybeSingle();AOFF=JSON.parse((data&&data.value)||'{}')||{}}catch(e){AOFF={}}return AOFF}
const aoffSave=()=>sb.from('config_tienda').upsert({key:'alertas_off',value:JSON.stringify(AOFF)});
if(typeof alertasM==='function'&&!window.alertasTodas){const _am=alertasM;window.alertasTodas=_am;alertasM=function(m){const A=_am(m),off=(AOFF||{})[m&&m.codigo]||[];return off.length?A.filter(a=>!off.includes(a.v)):A}}
aoffLoad().then(()=>{if(typeof tab!=='undefined'&&tab==='maestro'&&typeof drawMaster==='function')drawMaster()});
const VTXT={Packing:'Packing: cómo viene embalado',V1:'El m³ no coincide con las cajas',V2:'El m³ no coincide con las medidas',V4:'Faltan o están mal las medidas'};
window.alertasDlg=function(cod){const m=byCod(cod);if(!m)return;const off=(AOFF||{})[cod]||[],A=(window.alertasTodas||alertasM)(m);
  const d=dlg(`<div class="dh"><h2>Alertas de ${esc(m.descripcion||cod)}</h2><button class="btn" data-x>Cerrar</button></div><div class="db">
   <p class="hint" style="margin-top:0">${esc(cod)} · ${esc(m.proveedor||'')}. El m³ y el packing definen cuánto entra en el contenedor y el flete de todo el pedido.</p>
   ${A.map(a=>{const sil=off.includes(a.v);return `<div class="card pad${sil?' aloff':''}" style="margin-bottom:8px;border-left:4px solid ${a.g==='bad'?'#d4453a':'#e0a100'}"><b>${VTXT[a.v]||a.v}</b><div style="margin-top:4px">${a.t}</div><div class="bar" style="margin:8px 0 0;gap:6px">${a.fix!=null&&!sil?`<button class="btn dk" data-fixcbm="${a.fix}">Usar ${String(a.fix).replace('.',',')} m³ por pieza</button>`:''}${sil?`<button class="btn" data-aon="${a.v}">Volver a avisar</button>`:`<button class="btn" data-aoff="${a.v}" title="Por ejemplo: viene desarmado o apilado y el m³ está bien">Está bien así, no avisar más</button>`}</div></div>`}).join('')||'<p>Ya no tiene alertas.</p>'}
   ${A.length?'<p class="hint">Si el producto viene desarmado o apilado y el m³ es correcto, tocá <b>Está bien así</b>: la alerta se apaga sólo para este producto.</p>':''}
   <h4 style="margin:14px 0 4px">Corregir acá</h4>
   <div class="g2d" style="gap:10px"><div><label>Medidas (mm, ancho × prof. × alto)</label><input id="al_med" value="${esc(m.medidas||'')}" placeholder="ej. 590*460*845"></div><div><label>m³ por pieza</label><input id="al_cbm" class="num" value="${m.cbm??''}" inputmode="decimal"></div>
    <div><label>Piezas por caja</label><input id="al_pc" class="num" value="${m.piezas_por_caja??''}" inputmode="numeric"></div><div><label>Cajas por producto</label><input id="al_cu" class="num" value="${m.cajas_por_unidad??''}" inputmode="numeric"></div></div>
   <div class="bar" style="margin-top:14px"><button class="btn" id="al_pack">Abrir la ficha de packing completa</button><span class="sp"></span><button class="btn dk" id="al_ok">Guardar</button></div></div>`,560);
  const save=async row=>{const {error}=await sb.from('master_productos').update(row).eq('codigo',cod);if(error)return toast('No se pudo: '+error.message);Object.assign(m,row);toast('Guardado');d.close();drawMaster();if(alertasM(m).length)alertasDlg(cod)};
  d.querySelectorAll('[data-fixcbm]').forEach(b=>b.onclick=()=>save({cbm:+b.dataset.fixcbm}));
  const sil=async(v,on)=>{AOFF=AOFF||{};const s=new Set(AOFF[cod]||[]);on?s.delete(v):s.add(v);if(s.size)AOFF[cod]=[...s];else delete AOFF[cod];const {error}=await aoffSave();if(error)return toast('No se pudo guardar');toast(on?'La alerta vuelve a avisar':'Listo, no avisa más para este producto');d.close();drawMaster();alertasDlg(cod)};
  d.querySelectorAll('[data-aoff]').forEach(b=>b.onclick=()=>sil(b.dataset.aoff,false));d.querySelectorAll('[data-aon]').forEach(b=>b.onclick=()=>sil(b.dataset.aon,true));
  d.querySelector('#al_pack').onclick=()=>{d.close();abrirPacking(cod)};
  d.querySelector('#al_ok').onclick=()=>{const q=s=>d.querySelector(s).value.trim(),n=v=>v===''?null:pnum(v);save({medidas:q('#al_med')||null,cbm:n(q('#al_cbm')),piezas_por_caja:n(q('#al_pc')),cajas_por_unidad:n(q('#al_cu'))})}};

/* ===== Maestro: sumar productos a un pedido ===== */
window.sumarAPedido=async function(cods){await asegurarEco();const P=ECO.ped.filter(p=>!['recibido','cerrado'].includes(p.estado));
  const d=dlg(`<div class="dh"><h2>Sumar a un pedido</h2><button class="btn" data-x>Cerrar</button></div><div class="db"><p class="hint" style="margin-top:0">${cods.length} producto${cods.length>1?'s':''}, con la cantidad mínima (MOQ). Después la cambiás en el pedido.</p>
   <div style="display:grid;gap:8px">${P.map(p=>`<button class="btn" style="text-align:left;padding:12px" data-sp="${p.id}"><b>${esc(p.nombre)}</b> <span class="hint">· ${esc(ESTP[p.estado]||p.estado||'')} · ${ECO.it.filter(i=>i.pedido_id===p.id).length} productos</span></button>`).join('')}
   <button class="btn dk" data-sp="nuevo">+ Pedido nuevo</button></div></div>`,480);
  d.querySelectorAll('[data-sp]').forEach(b=>b.onclick=async()=>{let pe;if(b.dataset.sp==='nuevo'){pe=await crearPedido();if(!pe)return}else pe=ECO.ped.find(p=>p.id===+b.dataset.sp);
    const n=await sumarItems(pe,cods.map(c=>({codigo:c,cant:+(byCod(c)||{}).moq||1})));d.close();
    toast(`${n} sumado${n===1?'':'s'} a ${pe.nombre}`);if(confirm(`Listo: ${n} producto(s) en ${pe.nombre}. ¿Ir al pedido?`)){tab='eco';ECO.sel=pe.id;ECO.vista='productos';draw()}})};
async function crearPedido(nombre){const {data,error}=await sb.from('eco_pedidos').insert({nombre:nombre||'CONCEPT '+String(ECO.ped.length+1).padStart(2,'0')}).select().single();if(error){toast('No se pudo crear');return null}ECO.ped.push(data);return data}
async function sumarItems(pe,L){const ya=new Set(ECO.it.filter(i=>i.pedido_id===pe.id).map(i=>i.codigo));let o=ECO.it.filter(i=>i.pedido_id===pe.id).length;
  const rows=L.filter(x=>!ya.has(x.codigo)).map(x=>({pedido_id:pe.id,codigo:x.codigo,cant:Math.max(1,Math.round(x.cant)),orden:++o}));if(!rows.length)return 0;
  const {data,error}=await sb.from('eco_items').insert(rows).select();if(error){toast('No se pudo sumar: '+error.message);return 0}ECO.it.push(...(data||[]));return rows.length}

/* ===== Contenedores: pedido nuevo con dos caminos ===== */
function nuevoPedido(){const d=dlg(`<div class="dh"><h2>Pedido nuevo</h2><button class="btn" data-x>Cerrar</button></div><div class="db">
  <label>Nombre</label><input id="np_n" value="CONCEPT ${String(ECO.ped.length+1).padStart(2,'0')}">
  <div class="npo"><button data-np="maestro"><b>Armar desde el Maestro</b>Elegís los productos y las cantidades de la lista. Después ves precios y costos y armás la orden de compra para el proveedor.</button>
   <button data-np="oc"><b>Subir una orden o cotización (Excel)</b>Si ya la tenés armada. <span class="hint">Los productos tienen que estar en el Maestro con su código FORMA: si alguno no está, primero importalo en Maestro → Importar cotización.</span></button></div></div>`,640);
  d.querySelectorAll('[data-np]').forEach(b=>b.onclick=async()=>{const pe=await crearPedido(d.querySelector('#np_n').value.trim());if(!pe)return;d.close();ECO.sel=pe.id;
    if(b.dataset.np==='oc'){ECO.vista='oc';drawEco()}else{ECO.vista='productos';await drawEco();elegirDelMaestro(pe)}})}
let EQ={q:'',prov:''};
function elegirDelMaestro(pe){const ya=new Set(ECO.it.filter(i=>i.pedido_id===pe.id).map(i=>i.codigo)),SEL={};
  const provs=[...new Set(master.filter(m=>!m.archivado).map(m=>m.proveedor).filter(Boolean))].sort();
  const d=dlg(`<div class="dh"><h2>Elegir del Maestro · ${esc(pe.nombre)}</h2><button class="btn" data-x>Cerrar</button></div><div class="db">
   <div class="bar" style="margin-top:0"><input id="eq_q" placeholder="Buscar código, nombre, material…" value="${esc(EQ.q)}" style="flex:1"><select id="eq_p"><option value="">Todos los proveedores</option>${provs.map(p=>`<option ${EQ.prov===p?'selected':''}>${esc(p)}</option>`).join('')}</select></div>
   <div class="wrap" style="max-height:56vh;overflow:auto"><table class="elg"><thead><tr><th></th><th></th><th>Producto</th><th>Proveedor</th><th class="n">MOQ</th><th class="n">FOB US$</th><th class="n">m³</th><th class="n">Cantidad</th></tr></thead><tbody id="eq_b"></tbody></table></div>
   <div class="bar" style="margin-top:12px"><span id="eq_t" class="hint"></span><span class="sp"></span><button class="btn dk" id="eq_ok" disabled>Sumar al pedido</button></div></div>`,980);
  const body=d.querySelector('#eq_b'),tot=d.querySelector('#eq_t'),ok=d.querySelector('#eq_ok');
  const resumen=()=>{const L=Object.entries(SEL),f=L.reduce((a,[c,q])=>a+(+(byCod(c)||{}).fob_usd||0)*q,0),cb=L.reduce((a,[c,q])=>a+(+(byCod(c)||{}).cbm||0)*q,0);
    tot.innerHTML=L.length?`<b>${L.length}</b> producto${L.length>1?'s':''} · FOB ${usd(f)} · ${cb.toFixed(2).replace('.',',')} m³`:'Tildá los productos que querés pedir.';ok.disabled=!L.length;ok.textContent=L.length?`Sumar ${L.length} al pedido`:'Sumar al pedido'};
  const pintar=()=>{const q=EQ.q.toLowerCase(),L=master.filter(m=>!m.archivado&&(!EQ.prov||m.proveedor===EQ.prov)&&(!q||[m.codigo,m.descripcion,m.cod_proveedor,m.material,m.subcategoria].join(' ').toLowerCase().includes(q))).slice(0,300);
    body.innerHTML=L.map(m=>{const en=ya.has(m.codigo),on=SEL[m.codigo]!=null;return `<tr class="${on?'on':''}"><td>${en?'<span class="hint">ya está</span>':`<input type="checkbox" data-ck="${esc(m.codigo)}"${on?' checked':''} style="width:auto">`}</td><td>${m.foto_url?`<img src="${esc(m.foto_url)}" alt="" loading="lazy">`:''}</td><td><b>${esc(m.descripcion||'')}</b><div class="hint">${esc(m.codigo)}${m.medidas?' · '+esc(m.medidas):''}</div></td><td class="hint">${esc(m.proveedor||'')}</td><td class="n">${m.moq??'—'}</td><td class="n">${m.fob_usd??'—'}</td><td class="n">${m.cbm??'—'}</td><td class="n">${en?'':`<input class="num" style="width:70px" data-cq="${esc(m.codigo)}" value="${on?SEL[m.codigo]:(m.moq||1)}" inputmode="numeric">`}</td></tr>`}).join('')||'<tr><td colspan="8" class="hint">No hay productos con ese filtro.</td></tr>';
    body.querySelectorAll('[data-ck]').forEach(c=>c.onchange=()=>{const k=c.dataset.ck,i=body.querySelector(`[data-cq="${CSS.escape(k)}"]`);if(c.checked)SEL[k]=Math.max(1,Math.round(pnum(i.value)||1));else delete SEL[k];c.closest('tr').classList.toggle('on',c.checked);resumen()});
    body.querySelectorAll('[data-cq]').forEach(i=>i.oninput=()=>{const k=i.dataset.cq,v=Math.max(1,Math.round(pnum(i.value)||1)),c=body.querySelector(`[data-ck="${CSS.escape(k)}"]`);SEL[k]=v;if(c){c.checked=true;c.closest('tr').classList.add('on')}resumen()});resumen()};
  d.querySelector('#eq_q').oninput=e=>{EQ.q=e.target.value;pintar()};d.querySelector('#eq_p').onchange=e=>{EQ.prov=e.target.value;pintar()};pintar();
  ok.onclick=async()=>{ok.disabled=true;const n=await sumarItems(pe,Object.entries(SEL).map(([codigo,cant])=>({codigo,cant})));d.close();toast(`${n} producto${n===1?'':'s'} sumado${n===1?'':'s'}`);ECO.vista='productos';drawEco()}}

/* ===== Orden de compra al proveedor ===== */
const STD={buyer:'Del Gruppo S.R.L. · CUIT 30-71294990-9',buyer_addr:'Av. Santa María de Tigre 6385, Dpto. 3, M. 34, Barrio Santa María de Tigre, Rincón de Milberg (1624), Buenos Aires, Argentina',contact:'Franco Scasso, attorney-in-fact · [TO COMPLETE: email, phone]',signer:'Franco Scasso, attorney-in-fact',brand:'FORMA Concept',currency:'USD',
  intro:'Prices are the FOB unit prices from your quotations. We may adjust quantities by up to 10% after the loading plan, before signing the PI.',
  colors_intro:'Production starts only after we approve every color and fabric in writing, and the lead time counts from that approval. Please send:',
  colors:'Your standard powder-coat color chart.\nFabric and finish options for each item at the quoted price, and the price of any upgrade.\nThe minimum quantity per color, in case we split a model in two colors.\nPhysical swatches by courier to: [TO COMPLETE: address in Buenos Aires].',
  delivery_intro:'This order ships in one 40HQ together with another supplier\'s goods, consolidated in Shenzhen.',
  delivery:'Please quote both: (a) your quoted term ({INCOTERM}), and (b) delivered and export-cleared to our forwarder\'s warehouse in Shenzhen (address to follow).\nIn option (b), all costs up to delivery at the warehouse (inland transport, export clearance, documents) are for your account.\nExport customs declaration in your name, with your own commercial invoice.\nPlease confirm the delivery date to the warehouse and the transit days from your factory.\nOur forwarder will contact you to book: [TO COMPLETE: forwarder name and contact].',
  payment:'30% deposit after we sign the PI and approve all colors and fabrics.\n70% balance against shipment: after we approve photos and video of the finished, packed goods, and before delivery to the warehouse. We may send a third-party inspector.\nLead time: {LEAD} days from deposit and color approval, as quoted.\nQuality: goods must match the approved specs, colors and photos. Defective or badly packed pieces found on arrival will be replaced in our next order or credited.\nBank transfer in USD from the buyer\'s account to the bank details stated in your PI.',
  packing_intro:'The goods will be loaded with another supplier\'s cartons, so every carton must be clearly marked.',
  packing:'Export cartons with corner protectors; foam or film on painted and chrome surfaces.\nKD items: hardware bag and assembly sheet inside each carton.',
  marks:'FORMA CONCEPT · PO {PO}\nItem: your code + our code\nPcs per carton · Carton n of N · G.W. kg\nMADE IN CHINA',
  docs:'Proforma invoice (PI)\nCommercial invoice and packing list: cartons per item, carton size in cm, G.W. and N.W. per carton, HS code per item\nCertificate of origin, if our customs broker requests it',
  before:'Packing list per item: pcs per carton, carton size and G.W. We need it for the 40HQ loading plan.\n{MOQ}\nColor chart, fabric options and minimum per color.\nPrice option (b), delivered to our warehouse in Shenzhen.\nConfirmation that the quoted prices are still valid.\nLead time confirmation.'};
const CAMPOS=[['buyer','Comprador'],['buyer_addr','Dirección del comprador'],['contact','Contacto del comprador'],['signer','Firma (nombre)'],['brand','Marca'],['currency','Moneda']];
const TEXTOS=[['intro','Texto arriba de los productos'],['colors_intro','Colores: introducción'],['colors','Colores: qué pedimos (una línea por punto)'],['delivery_intro','Entrega: introducción'],['delivery','Entrega: puntos'],['payment','Pago y plazo'],['packing_intro','Packing: introducción'],['packing','Packing'],['marks','Rótulos de las cajas'],['docs','Documentos'],['before','Antes de firmar la PI']];
let STDG=null;
async function stdLoad(){if(STDG)return STDG;const {data}=await sb.from('config_tienda').select('value').eq('key','oc_plantilla').maybeSingle();let o={};try{o=JSON.parse((data&&data.value)||'{}')||{}}catch(e){}STDG=Object.assign({},STD,o);return STDG}
const ASM=v=>/desarm|kd|knock/i.test(v||'')?'KD':/arm|assem/i.test(v||'')?'Assembled':(v||'');
function grupos(pe){const r=ecoCalc(pe),G={};r.items.forEach(i=>{const m=byCod(i.codigo)||{},k=m.proveedor||pe.proveedor||'Proveedor';(G[k]=G[k]||[]).push({i,m})});return G}

async function ordenCompra(pe,host){await stdLoad();const G=grupos(pe),provs=Object.keys(G);if(!provs.length){if(host)host.innerHTML='<div class="card pad"><p class="hint" style="margin:0">Todavía no hay productos. Sumalos en el paso <b>1. Elegir productos</b> y la orden se arma sola.</p></div>';return host?null:toast('Primero sumá productos al pedido')}
  let pv=provs[0];const par=()=>(((pe.par||{}).po)||{})[pv]||{};
  let d;if(host){host.innerHTML='<div class="card pad pof" id="po_b"></div>';d=host}else d=dlg(`<div class="dh"><h2>Orden de compra al proveedor</h2><button class="btn" data-x>Cerrar</button></div><div class="db pof" id="po_b"></div>`,860);
  const pintar=()=>{const L=G[pv],P=par(),cods=L.map(x=>x.i.codigo),po=P.po||`FC-${nroPed(pe)}-${sufProv(cods)}`,V=k=>P[k]!=null?P[k]:STDG[k];
    d.querySelector('#po_b').innerHTML=`${provs.length>1?`<div class="bar" style="margin-top:0;gap:6px">${provs.map(p=>`<button class="btn ${p===pv?'dk':''}" data-pv="${esc(p)}">${esc(p)} (${G[p].length})</button>`).join('')}</div><p class="hint">Una orden por proveedor.</p>`:''}
     <div class="g2"><div><label>N° de orden</label><input data-f="po" value="${esc(po)}"></div><div><label>Proveedor</label><input data-f="supplier" value="${esc(P.supplier||pv)}"></div>
      <div><label>Dirección del proveedor</label><input data-f="supplier_addr" value="${esc(P.supplier_addr||'')}" placeholder="[TO COMPLETE: factory address]"></div><div><label>Atención (nombre y mail)</label><input data-f="attn" value="${esc(P.attn||'')}" placeholder="ej. Melissa — sales17@…"></div>
      <div><label>Sus cotizaciones (números)</label><input data-f="quotes" value="${esc(P.quotes||'')}" placeholder="ej. Q26082501, Q26082601"></div><div><label>Embarque</label><input data-f="shipment" value="${esc(P.shipment||pe.nombre)}"></div></div>
     <h4 style="margin:16px 0 4px">Productos (${L.length})</h4><p class="hint" style="margin:0 0 6px">Salen del pedido: cantidad, FOB y m³. El nombre, la terminación y el <b>color</b> se escriben acá para esta orden (si no sabés el color exacto, poné lo que tengas, ej. "negro 60 / natural 40").</p>
     <div class="wrap"><table><thead><tr><th>Su código</th><th>Nuestro código</th><th>Item (inglés)</th><th>Terminación</th><th>Color</th><th class="n">Cant.</th><th class="n">US$ u.</th><th class="n">m³</th></tr></thead><tbody>
     ${L.map(({i,m})=>{const it=(P.items||{})[i.codigo]||{};return `<tr><td class="hint">${esc(m.cod_proveedor||'')}</td><td class="hint">${esc(i.codigo)}</td><td><input data-it="${esc(i.codigo)}.item" value="${esc(it.item||m.descripcion_en||m.descripcion||'')}"></td><td><input data-it="${esc(i.codigo)}.finish" value="${esc(it.finish||m.terminacion||'')}" style="width:130px"></td><td><input data-it="${esc(i.codigo)}.color" value="${esc(it.color||'')}" placeholder="a confirmar" style="width:150px"></td><td class="n">${i.cant}${m.moq&&i.cant<m.moq?' <b class="neg">*</b>':''}</td><td class="n">${eN(i.fobU)}</td><td class="n">${eN(i.cbmT)}</td></tr>`}).join('')}</tbody></table></div>
     <details class="bx-more" style="margin-top:12px"><summary>Datos del comprador y textos estándar (pago, entrega, rótulos, documentos)</summary>
      <p class="hint">Son iguales para todas las órdenes. Si los cambiás acá, cambian sólo en esta; con "Guardar como estándar" quedan para las próximas. {PO}, {LEAD}, {INCOTERM} y {MOQ} se completan solos.</p>
      <div class="g2">${CAMPOS.map(([k,t])=>`<div><label>${t}</label><input data-f="${k}" value="${esc(V(k))}"></div>`).join('')}</div>
      ${TEXTOS.map(([k,t])=>`<label>${t}</label><textarea data-f="${k}">${esc(V(k))}</textarea>`).join('')}
      <div class="bar" style="margin-top:10px"><button class="btn" id="po_std">Guardar como estándar</button><button class="btn" id="po_rst">Volver al estándar</button></div></details>
     <div class="bar" style="margin-top:16px"><span class="hint">${P.emitida?'Última vez generada: '+new Date(P.emitida).toLocaleDateString('es-AR'):''}</span><span class="sp"></span><button class="btn" id="po_mail">Escribir mail al proveedor</button><button class="btn dk" id="po_pdf">Ver y descargar PDF</button></div>`;
    const b=d.querySelector('#po_b');
    b.querySelectorAll('[data-pv]').forEach(x=>x.onclick=()=>{pv=x.dataset.pv;pintar()});
    b.querySelectorAll('[data-f]').forEach(x=>x.onchange=()=>guardar({[x.dataset.f]:x.value}));
    b.querySelectorAll('[data-it]').forEach(x=>x.onchange=()=>{const [c,f]=x.dataset.it.split('.'),it=Object.assign({},par().items||{});it[c]=Object.assign({},it[c],{[f]:x.value});guardar({items:it})});
    b.querySelector('#po_std').onclick=async()=>{const o={};[...CAMPOS,...TEXTOS].forEach(([k])=>o[k]=b.querySelector(`[data-f="${k}"]`).value);const {error}=await sb.from('config_tienda').upsert({key:'oc_plantilla',value:JSON.stringify(o)});if(error)return toast('No se pudo');STDG=Object.assign({},STD,o);const p=Object.assign({},par());[...CAMPOS,...TEXTOS].forEach(([k])=>delete p[k]);await guardar(p,true);toast('Guardado como estándar para todas las órdenes')};
    b.querySelector('#po_rst').onclick=async()=>{const p=Object.assign({},par());[...CAMPOS,...TEXTOS].forEach(([k])=>delete p[k]);await guardar(p,true);pintar()};
    b.querySelector('#po_pdf').onclick=async()=>{await guardar({emitida:new Date().toISOString(),po:b.querySelector('[data-f="po"]').value});pdf(pe,pv,G[pv],par())};
    b.querySelector('#po_mail').onclick=()=>{const P=par(),po=P.po||`FC-${nroPed(pe)}-${sufProv(L.map(x=>x.i.codigo))}`,to=((P.attn||'').match(/[\w.+-]+@[\w.-]+/)||[''])[0];
      location.href=`mailto:${to}?subject=${encodeURIComponent('Purchase Order '+po+' — '+(STDG.brand||'FORMA Concept'))}&body=${encodeURIComponent(`Dear ${(P.attn||'').split(/[—-]/)[0].trim()||'Sir/Madam'},\n\nPlease find attached our Purchase Order ${po} for shipment ${P.shipment||pe.nombre}.\nPlease review it and send us the PI for signature, together with the items listed under "What we need before signing the PI".\n\nBest regards,\n${(STDG.signer||'').split(',')[0]}\n${STDG.brand||''}`)}`;toast('Acordate de adjuntar el PDF')}};
  const guardar=async(o,reemplazar)=>{const po=Object.assign({},(pe.par||{}).po||{});po[pv]=reemplazar?o:Object.assign({},po[pv]||{},o);pe.par=Object.assign({},pe.par||{},{po});const {error}=await sb.from('eco_pedidos').update({par:pe.par}).eq('id',pe.id);if(error)toast('No se pudo guardar')};
  pintar()}

function pdf(pe,pv,L,P){const V=k=>P[k]!=null?P[k]:STDG[k],e=s=>esc(String(s??'')),cods=L.map(x=>x.i.codigo),po=P.po||`FC-${nroPed(pe)}-${sufProv(cods)}`;
  const n=L.reduce((a,x)=>a+x.i.cant,0),fob=L.reduce((a,x)=>a+x.i.fobT,0),cbm=L.reduce((a,x)=>a+x.i.cbmT,0),f2=v=>(+v||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const bajo=L.filter(x=>x.m.moq&&x.i.cant<x.m.moq),lead=Math.max(0,...L.map(x=>+x.m.lead_dias||0))||'[TO CONFIRM]',inc=[...new Set(L.map(x=>x.m.incoterm).filter(Boolean))].join(' / ')||'FOB';
  const sup=P.supplier||pv,rep=t=>String(t).replace(/\{PO\}/g,po).replace(/\{LEAD\}/g,lead).replace(/\{INCOTERM\}/g,inc).replace(/\{MOQ\}/g,bajo.length?`MOQ confirmation for ${bajo.map(x=>x.m.cod_proveedor||x.i.codigo).join(' and ')} at the quantities ordered.`:'');
  const ul=t=>`<ul>${rep(t).split('\n').map(s=>s.trim()).filter(Boolean).map(s=>`<li>${e(s)}</li>`).join('')}</ul>`,ol=t=>`<ol>${rep(t).split('\n').map(s=>s.trim()).filter(Boolean).map(s=>`<li>${e(s)}</li>`).join('')}</ol>`;
  const hoy=new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Purchase Order ${e(po)} — ${e(sup)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,500&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <style>@page{size:A4;margin:18mm 16mm}body{font:12.5px/1.5 Inter,Helvetica,Arial,sans-serif;color:#1c1c1a;max-width:760px;margin:30px auto;padding:0 20px}h1,h2{font-family:'Source Serif 4',Georgia,serif;font-weight:400;letter-spacing:-.01em}h1{font-size:30px;margin:0 0 10px}h2{font-size:21px;margin:26px 0 8px}
  .chips span{display:inline-block;background:#f1f0ec;border-radius:6px;padding:2px 8px;font-size:12px;margin-right:6px}table{border-collapse:collapse;width:100%;margin:10px 0}td,th{border:1px solid #e3e1da;padding:6px 8px;vertical-align:top;text-align:left}th{background:#f6f5f1;font-weight:400;color:#5d5c57;font-size:11.5px}
  table.kv{width:78%}table.kv td:first-child{width:150px}table.it td,table.it th{font-size:11px}td.n,th.n{text-align:right;white-space:nowrap}tfoot td{font-weight:600}ul,ol{padding-left:20px;margin:6px 0}li{margin:3px 0}h4{margin:14px 0 2px;font-size:12.5px}.f{color:#77756f;font-size:10px;margin-top:30px}
  .sig td{height:26px}button{margin:24px 0;padding:10px 18px;font:500 13px Inter,sans-serif;background:#141414;color:#fff;border:0;border-radius:8px;cursor:pointer}@media print{button{display:none}body{margin:0;padding:0}h2{break-after:avoid}table{break-inside:auto}tr{break-inside:avoid}}</style></head><body>
  <button onclick="print()">Guardar como PDF / imprimir</button>
  <h1>Purchase Order ${e(po)}</h1><div class="chips"><span>${hoy}</span><span>${e(V('signer').split(',')[0])}</span></div>
  <h2>Order details</h2><p>${e(V('brand'))} orders ${n} pcs from ${e(sup)} for shipment ${e(P.shipment||pe.nombre)}: FOB value USD ${f2(fob)}, ${f2(cbm)} CBM.</p>
  <table class="kv"><tbody><tr><td>PO number</td><td>${e(po)} (shipment ${e(P.shipment||pe.nombre)})</td></tr><tr><td>Buyer</td><td>${e(V('buyer'))}</td></tr><tr><td>Buyer address</td><td>${e(V('buyer_addr'))}</td></tr><tr><td>Buyer contact</td><td>${e(V('contact'))}</td></tr><tr><td>Brand</td><td>${e(V('brand'))}</td></tr>
   <tr><td>Supplier</td><td>${e(sup)}</td></tr><tr><td>Supplier address</td><td>${e(P.supplier_addr||'[TO COMPLETE: factory address]')}</td></tr><tr><td>Attn.</td><td>${e(P.attn||'[TO COMPLETE]')}</td></tr>${P.quotes?`<tr><td>Your quotations</td><td>${e(P.quotes)}</td></tr>`:''}<tr><td>Currency</td><td>${e(V('currency'))}</td></tr></tbody></table>
  <h2>Items</h2><p>${e(rep(V('intro')))}</p>
  <table class="it"><thead><tr><th>Your code</th><th>Our code</th><th>Item</th><th>Finish</th><th>Color</th><th>Size W×D×H mm</th><th>Assembly</th><th class="n">Qty pcs</th><th class="n">Unit USD</th><th class="n">Amount USD</th><th class="n">CBM</th></tr></thead><tbody>
  ${L.map(({i,m})=>{const it=(P.items||{})[i.codigo]||{};return `<tr><td>${e(m.cod_proveedor||'')}</td><td>${e(i.codigo)}</td><td>${e(it.item||m.descripcion_en||m.descripcion||'')}</td><td>${e(it.finish||m.terminacion||'')}</td><td>${e(it.color||'To confirm')}</td><td>${e(String(m.medidas||'').replace(/\s*[*xX]\s*/g,'×'))}</td><td>${e(ASM(m.armado))}</td><td class="n">${i.cant}${m.moq&&i.cant<m.moq?' (*)':''}</td><td class="n">${f2(i.fobU)}</td><td class="n">${f2(i.fobT)}</td><td class="n">${f2(i.cbmT)}</td></tr>`}).join('')}
  </tbody><tfoot><tr><td>Total</td><td colspan="6"></td><td class="n">${n}</td><td></td><td class="n">${f2(fob)}</td><td class="n">${f2(cbm)}</td></tr></tfoot></table>
  ${bajo.length?`<p>(*) Below your MOQ${[...new Set(bajo.map(x=>x.m.moq))].length===1?' of '+bajo[0].m.moq+' pcs':''}. Please confirm you accept the quantity ordered, or quote the surcharge.</p>`:''}
  <h2>Colors and fabrics — to confirm</h2><p>${e(rep(V('colors_intro')))}</p>${ul(V('colors'))}
  <h2>Delivery</h2><p>${e(rep(V('delivery_intro')))}</p>${ul(V('delivery'))}
  <h2>Payment and lead time</h2>${ul(V('payment'))}
  <h2>Packing, marks and documents</h2><p>${e(rep(V('packing_intro')))}</p><h4>Packing</h4>${ul(V('packing'))}<h4>Shipping marks <span style="font-weight:400">(on two sides of every carton)</span></h4>${ul(V('marks'))}<h4>Documents <span style="font-weight:400">(all in the buyer's name)</span></h4>${ul(V('docs'))}
  <h2>What we need before signing the PI</h2>${ol(V('before'))}<p>Then please send the PI for our signature.</p>
  <h2>Acceptance</h2><table class="sig"><thead><tr><th></th><th>Buyer</th><th>Supplier</th></tr></thead><tbody><tr><td>Company</td><td>${e(V('buyer').split('·')[0].trim())}</td><td>${e(sup)}</td></tr><tr><td>Name</td><td>${e(V('signer'))}</td><td></td></tr><tr><td>Signature</td><td></td><td></td></tr><tr><td>Date</td><td></td><td></td></tr></tbody></table>
  <div class="f">Purchase Order ${e(po)} — ${e(sup)}</div></body></html>`;
  const w=window.open('','_blank');if(!w)return toast('Habilitá las ventanas emergentes para ver la orden');w.document.write(html);w.document.close()}

/* ===== enganches en Contenedores ===== */
window.ordenCompra=ordenCompra;
if(typeof drawEco==='function'){const _de=drawEco;drawEco=async function(){const r=await _de.apply(this,arguments);const b=document.getElementById('enew');if(b)b.onclick=nuevoPedido;return r}}
if(typeof drawEcoPedido==='function'){const _dp=drawEcoPedido;drawEcoPedido=function(){const r=_dp.apply(this,arguments);const pe=ECO.ped.find(p=>p.id===ECO.sel);if(!pe)return r;const m=$('#m');
  const add=m.querySelector('#eadd');if(add&&!m.querySelector('#eelg')){add.insertAdjacentHTML('beforebegin','<button class="btn dk" id="eelg">+ Elegir del Maestro</button>');m.querySelector('#eelg').onclick=()=>elegirDelMaestro(pe)}
  return r}}
})();
