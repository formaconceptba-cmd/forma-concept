/* ---------- Análisis con IA (menú → Análisis con IA) + "Analizar con IA" en Anuncios, Rentabilidad y Estado de resultados ----------
   · Junta los números del momento y se los pasa a la IA (api/asistente.js, modo "analisis").
   · Arriba se prenden y apagan los datos que mira (por ejemplo, sólo lo económico y los carritos, sin visitas).
   · Precios: qué hacer con cada producto, precio nuevo, mínimo sin perder (tocándolo te lleva a la cuenta) y el por qué corto.
   · Cuotas: la cuenta la hace el panel (cuánto te deja en 3 y en 6 cuotas y cuánto cuesta dar 6); la IA sólo da su opinión.
   · Las columnas se ordenan tocando el título (diseno.js). Los (?) explican cada columna.
   · En otras pantallas: una caja para preguntarle a la IA sobre un rango de fechas. */
(function(){
const CK='fc_ia_analisis',PK='fc_ia_param',DIAS=90,D=864e5;
const ls={get(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const r0=v=>v==null||!isFinite(v)?null:Math.round(v);
const p1=v=>v==null||!isFinite(v)?null:Math.round(v*1000)/10;
const Q=t=>`<i class="qm" tabindex="0" data-tip="${esc(t)}">?</i>`;
const PAR=[['ventas','Ventas','Unidades vendidas y facturación de cada producto.'],['ganancia','Ganancia y margen','Cuánto te deja cada producto según cómo paga el cliente, y el mínimo sin perder.'],['carritos','Carritos','Cuántas veces agregaron cada producto al carrito y si llegaron a pagar.'],['visitas','Visitas','Cuántas veces vieron la ficha de cada producto.'],['stock','Stock','Unidades disponibles para vender.'],['historial','Cambios de precio','Las subas y bajas anteriores, para ver si se siguió vendiendo.'],['anuncios','Anuncios','Gasto y ventas de cada campaña.']];
const parOn=()=>({ventas:1,ganancia:1,carritos:1,visitas:0,stock:1,historial:1,anuncios:1,...ls.get(PK,{})});

async function base(){if(typeof prods!=='undefined'&&!prods.length&&typeof loadProds==='function')await loadProds();try{await MG.cargar()}catch(e){}}

/* ---------- datos para la IA ---------- */
async function juntar(P){await base();
  const desde=new Date(Date.now()-DIAS*D).toISOString(),d30=Date.now()-30*D;
  const [V,{data:ev},{data:hi},{data:G},{data:st}]=await Promise.all([ventasRent(),
    sb.from('eventos').select('tipo,producto,created_at').in('tipo',['vista_producto','agregar_carrito','inicio_checkout']).gte('created_at',desde).limit(20000),
    sb.from('precio_historial').select('ref,campo,antes,despues,fecha').order('fecha',{ascending:false}).limit(60),
    sb.from('ads_campania').select('fecha,campania,gasto').gte('fecha',desde.slice(0,10)),
    sb.from('settings').select('key,value')]);
  const S=Object.fromEntries((st||[]).map(x=>[x.key,+x.value]));
  const VV=V.filter(v=>+new Date(v.f)>=Date.now()-DIAS*D);
  const A={};const a=id=>A[id]||(A[id]={u90:0,u30:0,ing:0,vis:0,car:0,chk:0,cuotas:0,transf:0});
  VV.forEach(v=>(v.its||[]).forEach(i=>{const x=a(i.id);x.u90+=+i.q||0;if(+new Date(v.f)>=d30)x.u30+=+i.q||0;x.ing+=(+i.p||0)*(+i.q||0);if(/transf/i.test(v.mp||''))x.transf+=+i.q||0;else if((+v.cuotas||1)>1)x.cuotas+=+i.q||0}));
  (ev||[]).forEach(e=>{if(!e.producto)return;const x=a(e.producto);if(e.tipo==='vista_producto')x.vis++;else if(e.tipo==='agregar_carrito')x.car++;else x.chk++});
  const productos=prods.filter(p=>p.activo||A[p.id]).map(p=>{const L=+p.precio_lista||0,R=MG.R[p.id],x=A[p.id]||a(p.id),c=k=>L&&R?MG.cuentas(p.id,L,{medio:k}):null;
    const o={id:p.id,nombre:p.tipo+' '+p.nombre,publicado:!!p.activo,precio:L||null};
    if(P.ganancia){const mix=c('mix'),t=c('transf'),c3=c('cuotas'),c6=c('cuotasN');Object.assign(o,{minimo_sin_perder:R?r0(R.min):null,sugerido:R?r0(R.sug):null,gana_por_unidad:{mezcla:r0(mix&&mix.netoU),transferencia:r0(t&&t.netoU),cuotas_3:r0(c3&&c3.netoU),cuotas_6:r0(c6&&c6.netoU)},margen_pct:p1(mix&&mix.margen),margen_6_cuotas_pct:p1(c6&&c6.margen),estado:mix?mix.estado:'sin costo cargado'})}
    if(P.ventas)Object.assign(o,{vendidas_30d:x.u30,vendidas_90d:x.u90,pagaron_en_cuotas:x.cuotas,pagaron_transferencia:x.transf});
    if(P.carritos)Object.assign(o,{carritos_90d:x.car,checkouts_90d:x.chk});
    if(P.visitas)Object.assign(o,{visitas_90d:x.vis,conversion_pct:x.vis?p1(x.u90/x.vis):null});
    if(P.stock)o.stock=(typeof STKA!=='undefined'&&STKA[p.id])?STKA[p.id].disponible:null;
    return o});
  const PB=Object.fromEntries(prods.map(p=>[p.id,p.tipo+' '+p.nombre]));
  const out={hoy:new Date().toISOString().slice(0,10),dias_analizados:DIAS,datos_apagados:PAR.filter(([k])=>!P[k]).map(x=>x[1]),
    reglas:{cuotas_siempre:3,cuotas_promo:S.cuotas_promo_n||null,cuotas_promo_desde:S.cuotas_promo_desde||null},productos};
  const tot=VV.filter(v=>v.canal!=='may'),n=tot.length;
  if(P.ventas)out.total={ventas:n,facturado:r0(tot.reduce((s,v)=>s+(+v.total||0),0)),en_cuotas_pct:n?p1(tot.filter(v=>(+v.cuotas||1)>1).length/n):null,transferencia_pct:n?p1(tot.filter(v=>/transf/i.test(v.mp||'')).length/n):null};
  if(P.historial)out.cambios_de_precio=(hi||[]).filter(h=>PB[h.ref]&&/precio/.test(h.campo||'')&&+h.antes>1000&&+h.despues>1000).map(h=>({producto:PB[h.ref],id:h.ref,fecha:String(h.fecha).slice(0,10),antes:r0(+h.antes),despues:r0(+h.despues)}));
  if(P.anuncios){const C={};const cc=k=>C[k]||(C[k]={campania:k,gasto:0,ventas:0,venta_sin_iva:0,ganancia_antes_de_anuncios:0});
    if(typeof atribucion==='function')VV.filter(v=>v.canal!=='may').forEach(v=>{const x=cc(atribucion(v).camp);x.ventas++;x.venta_sin_iva+=v.venta;x.ganancia_antes_de_anuncios+=typeof margenNeto==='function'?margenNeto(v):v.g});
    (G||[]).forEach(g=>cc(g.campania).gasto+=+g.gasto||0);
    out.anuncios=Object.values(C).map(x=>({...x,venta_sin_iva:r0(x.venta_sin_iva),ganancia_antes_de_anuncios:r0(x.ganancia_antes_de_anuncios),roas:x.gasto?Math.round(x.venta_sin_iva/x.gasto*100)/100:null,resultado:r0(x.ganancia_antes_de_anuncios-x.gasto),roas_equilibrio:x.ganancia_antes_de_anuncios>0?Math.round(x.venta_sin_iva/x.ganancia_antes_de_anuncios*100)/100:null}));
    out.total_anuncios=r0((G||[]).reduce((s,g)=>s+(+g.gasto||0),0))}
  return out}

/* ---------- dibujo ---------- */
const COL={subir:['#d3f0de','#0d5c2e'],mantener:['#eee','#444'],bajar:['#fde2df','#8d2219'],empujar:['#fff1d6','#8a5a00'],escalar:['#d3f0de','#0d5c2e'],ajustar:['#fff1d6','#8a5a00'],apagar:['#fde2df','#8d2219'],si:['#d3f0de','#0d5c2e'],no:['#eee','#444'],top:['#d3f0de','#0d5c2e'],ok:['#e3f4e9','#1d6b3c'],warn:['#fff1d6','#8a5a00'],bad:['#fde2df','#8d2219']};
const ACC={subir:'Subir',mantener:'Mantener',bajar:'Bajar',empujar:'Promo',escalar:'Escalar',ajustar:'Ajustar',apagar:'Apagar'};
const EST={top:'Excelente',ok:'Bien',warn:'Flojo',bad:'Pierde plata'};
const pill=(t,c)=>`<span class="dk-pill" style="background:${c[0]};color:${c[1]}">${esc(t)}</span>`;
const T={
  accion:'Subir = conviene subir el precio. Mantener = dejarlo como está. Promo = bajar un poco por un tiempo para que arranque a venderse. Bajar = bajar el precio de lista.',
  pct:'Cuánto subir o bajar, en % del precio de hoy.',
  nuevo:'Cómo quedaría el precio de lista con ese cambio.',
  minimo:'Mínimo sin perder: el precio más bajo al que podés vender sin perder plata, pagando el costo puesto en el depósito, IVA, comisión de cobro, Ingresos Brutos, marketing, envío y garantía. Tocalo para ver la cuenta completa.',
  margen:'De cada $100 que vendés sin IVA, cuánto te queda limpio después de todos los costos e impuestos, con la mezcla habitual de medios de pago.',
  conf:'Qué tan segura está la IA. Alta = hay varias ventas que lo respaldan. Media = hay algo de movimiento. Baja = muy pocos datos: tomalo como una prueba, no como una certeza.',
  carritos:'Cuántas veces agregaron el producto al carrito en los últimos 90 días.',
  vendidas:'Unidades vendidas en los últimos 90 días.',
  por:'La razón en pocas palabras.',
  c3:'Lo que te queda limpio por unidad si el cliente paga en 3 cuotas sin interés (ya descontado lo que te cobra la tarjeta por financiarlas).',
  c6:'Lo que te queda limpio por unidad si paga en 6 cuotas sin interés. Las 6 cuotas le cuestan más a la tienda, por eso queda menos.',
  costo6:'Cuánto dejás de ganar por unidad si das 6 cuotas en vez de 3.',
  m6:'De cada $100 sin IVA, cuánto te queda limpio vendiendo en 6 cuotas.',
  est6:'Cómo queda el producto vendido en 6 cuotas, con la misma regla que Precios y ganancia: Excelente, Bien, Flojo (gana, pero menos de lo que pediste) o Pierde plata.',
  cuota:'Lo que paga el cliente por mes.',
  ia6:'Lo que opina la IA: si conviene ofrecer 6 cuotas en este producto o quedarse en 3.',
  adsAcc:'Escalar = poner más plata. Mantener = dejarla como está. Ajustar = cambiar el público o el anuncio. Apagar = no deja plata.'};
const tabla=(cab,filas)=>filas.length?`<div class="wrap"><table><thead><tr>${cab.map(([t,c,q])=>`<th class="${c||''}">${t}${q?' '+Q(q):''}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>`:'<p class="hint">Nada para decir por ahora.</p>';
const kpi=(t,v,s)=>`<div class="iak"><span>${t}</span><b>${v}</b>${s?`<small>${s}</small>`:''}</div>`;

function pintar(x,m){const a=x.analisis||{},f=new Date(x.t),PB=Object.fromEntries(prods.map(p=>[String(p.id),p])),dat=x.datos||{},DP=Object.fromEntries((dat.productos||[]).map(p=>[String(p.id),p]));
  const pr=(a.precios||[]).map(p=>{const P=PB[String(p.id)],L=P?+P.precio_lista:0,R=P&&MG.R[P.id],c=R&&L?MG.cuentas(P.id,L,{medio:'mix'}):null,pc=+p.pct||0,sg=p.accion==='subir'?1:p.accion==='mantener'?0:-1,nv=L&&sg?Math.round(L*(1+sg*pc/100)/100)*100:null,d=DP[String(p.id)]||{};
    return `<tr><td><b>${esc(p.nombre||(P?P.tipo+' '+P.nombre:p.id))}</b></td><td class="n">${L?ars(L):'—'}</td><td>${pill(ACC[p.accion]||p.accion,COL[p.accion]||COL.mantener)}</td><td class="n">${pc&&sg?(sg>0?'+':'−')+Math.abs(pc)+'%':'—'}</td><td class="n">${nv?ars(nv)+(R&&nv<R.min?' <span class="neg">⚠</span>':''):'—'}</td>
      <td class="n">${R?`<span class="lnk" role="link" tabindex="0" data-iamin="${esc(String(P.id))}">${ars(R.min)}</span>`:'—'}</td><td class="n">${c&&c.margen!=null?Math.round(c.margen*100)+'%':'—'}</td><td class="n">${d.carritos_90d??'—'}</td><td class="n">${d.vendidas_90d??'—'}</td><td>${esc(p.confianza||'')}</td><td style="min-width:220px">${esc(p.por_que||'')}</td></tr>`});
  const IA6=Object.fromEntries((a.cuotas||[]).map(c=>[String(c.id),c]));
  const cu=prods.filter(p=>p.activo&&+p.precio_lista>0&&MG.R[p.id]).map(p=>{const L=+p.precio_lista;return {p,L,c3:MG.cuentas(p.id,L,{medio:'cuotas'}),c6:MG.cuentas(p.id,L,{medio:'cuotasN'})}}).filter(r=>r.c3&&r.c6).sort((x,y)=>y.L-x.L)
    .map(({p,L,c3,c6})=>{const ia=IA6[String(p.id)];return `<tr><td><b>${esc(p.tipo+' '+p.nombre)}</b></td><td class="n">${ars(L)}</td><td class="n">${ars(L/3)} <span class="hint">/ ${ars(L/6)}</span></td><td class="n">${ars(c3.netoU)}</td><td class="n">${ars(c6.netoU)}</td><td class="n neg">−${ars(c3.netoU-c6.netoU)}</td><td class="n">${c6.margen!=null?Math.round(c6.margen*100)+'%':'—'}</td><td>${pill(EST[c6.estado]||c6.estado,COL[c6.estado]||COL.ok)}</td><td>${ia?pill(ia.seis==='si'?'Sí, 6':'No, 3',COL[ia.seis]||COL.no)+`<div class="hint" style="min-width:180px">${esc(ia.por_que||'')}</div>`:'<span class="hint">—</span>'}</td></tr>`});
  const t=dat.total||{},nS=(a.precios||[]).filter(p=>p.accion==='subir').length,nP=(a.precios||[]).filter(p=>p.accion==='empujar'||p.accion==='bajar').length,n6=(a.cuotas||[]).filter(c=>c.seis==='si').length;
  const regla=dat.reglas&&dat.reglas.cuotas_promo?`Hoy la tienda da 3 cuotas siempre y ${dat.reglas.cuotas_promo} desde ${ars(dat.reglas.cuotas_promo_desde)}.`:'Hoy la tienda da 3 cuotas sin interés.';
  m.querySelector('#iaR').innerHTML=`<p class="hint">Último análisis: ${f.toLocaleDateString('es-AR')} ${f.toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'})} · últimos ${DIAS} días${(dat.datos_apagados||[]).length?' · sin mirar: '+dat.datos_apagados.join(', ').toLowerCase():''}.</p>
  <div class="iaks">${kpi('Ventas',t.ventas??'—','últimos 90 días')}${kpi('Facturado',t.facturado!=null?ars(t.facturado):'—','con IVA')}${kpi('Para subir',nS,'productos')}${kpi('Para promo o bajar',nP,'productos')}${kpi('Con 6 cuotas',n6,'según la IA')}</div>
  <div class="card pad"><h4>Lo más importante</h4><ul style="margin:6px 0 0 18px">${(a.resumen||[]).map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>
  <div class="card pad" style="margin-top:14px"><h4>Precios</h4><p class="hint" style="margin:0 0 8px">Tocá el título de una columna para ordenar. Tocá el mínimo para ver de dónde sale.</p>
   ${tabla([['Producto'],['Precio hoy','n'],['Qué hacer','',T.accion],['Cuánto','n',T.pct],['Precio nuevo','n',T.nuevo],['Mínimo sin perder','n',T.minimo],['Margen hoy','n',T.margen],['Carritos','n',T.carritos],['Vendidas','n',T.vendidas],['Confianza','',T.conf],['Por qué','',T.por]],pr)}</div>
  <div class="card pad" style="margin-top:14px"><h4>3 o 6 cuotas sin interés</h4><p class="hint" style="margin:0 0 8px">${regla} La cuenta la hace el panel con tus costos; la última columna es la opinión de la IA.</p>
   ${tabla([['Producto'],['Precio','n'],['Cuota 3 / 6','n',T.cuota],['Te deja en 3','n',T.c3],['Te deja en 6','n',T.c6],['Costo de dar 6','n',T.costo6],['Margen en 6','n',T.m6],['En 6 queda','',T.est6],['¿Conviene 6?','',T.ia6]],cu)}</div>
  <div class="card pad" style="margin-top:14px"><h4>Anuncios</h4>${tabla([['Campaña'],['Qué hacer','',T.adsAcc],['Por qué','',T.por]],(a.anuncios||[]).map(p=>`<tr><td><b>${esc(p.campania)}</b></td><td>${pill(ACC[p.accion]||p.accion,COL[p.accion]||COL.mantener)}</td><td>${esc(p.por_que||'')}</td></tr>`))}</div>
  ${(a.faltan||[]).length?`<div class="card pad" style="margin-top:14px"><h4>Para que el análisis sea mejor</h4><ul style="margin:6px 0 0 18px">${a.faltan.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`:''}
  <p class="hint" style="margin-top:12px">Es una recomendación sobre estos números: revisala antes de cambiar precios. Los precios se cambian en Productos → Precios y ganancia.</p>`;
  m.querySelectorAll('[data-iamin]').forEach(b=>b.onclick=()=>irMinimo(b.dataset.iamin))}

/* el mínimo te lleva a Productos → Precios y ganancia, con la cuenta de ese producto abierta */
async function irMinimo(id){if(typeof PRVIEW!=='undefined')PRVIEW='precios';tab='productos';await draw();
  for(let i=0;i<30;i++){const tr=document.querySelector(`#m tr[data-prv="${CSS.escape(String(id))}"]`);if(tr){tr.scrollIntoView({block:'center'});tr.click();return}await new Promise(r=>setTimeout(r,200))}}

async function correr(m,btn){const out=m.querySelector('#iaR');btn.disabled=true;btn.textContent='Analizando…';
  out.insertAdjacentHTML('afterbegin','<p class="hint" id="iaW">Juntando los números y preguntándole a la IA. Tarda alrededor de un minuto…</p>');
  try{const datos=await juntar(parOn());const {data:{session}}=await sb.auth.getSession();
    const r=await fetch('/api/asistente',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({analisis:datos})});
    const x=await r.json().catch(()=>({error:'La IA tardó demasiado. Probá de nuevo.'}));
    if(x.analisis){const c={t:Date.now(),analisis:x.analisis,datos:{total:datos.total,reglas:datos.reglas,datos_apagados:datos.datos_apagados,productos:datos.productos.map(p=>({id:p.id,carritos_90d:p.carritos_90d,vendidas_90d:p.vendidas_90d}))}};ls.set(CK,c);if(tab==='ia')pintar(c,m)}
    else{const w=m.querySelector('#iaW');if(w)w.outerHTML=`<p class="hint neg">${esc(x.error||x.respuesta||'No hubo respuesta.')}</p>`}}
  catch(e){console.warn(e);const w=m.querySelector('#iaW');if(w)w.outerHTML='<p class="hint neg">No pude hacer el análisis. Probá de nuevo.</p>'}
  btn.disabled=false;btn.textContent='Analizar de nuevo'}

async function vista(){const m=$('#m'),c=ls.get(CK,null),P=parOn();await base();if(tab!=='ia')return;
  m.innerHTML=`<div class="rw" style="align-items:flex-start;gap:12px;flex-wrap:wrap"><span class="hint" style="max-width:720px">La IA mira tus números y te dice qué precios subir o bajar, en qué productos conviene dar 6 cuotas y qué hacer con cada campaña. Se actualiza sola una vez por día, o cuando tocás el botón.</span><button class="btn dk" id="iaGo">${c?'Analizar de nuevo':'Analizar ahora'}</button></div>
   <div class="iap"><b>Qué mira</b>${PAR.map(([k,t,q])=>`<label class="iasw"><input type="checkbox" data-iap="${k}"${P[k]?' checked':''}><i class="sw"></i>${t} ${Q(q)}</label>`).join('')}<span class="hint" id="iaPm"></span></div>
   <div id="iaR" style="margin-top:14px">${c?'':'<p class="hint">Todavía no hiciste ningún análisis.</p>'}</div>`;
  const b=m.querySelector('#iaGo');b.onclick=()=>correr(m,b);
  m.querySelectorAll('[data-iap]').forEach(i=>i.onchange=()=>{const n=parOn();n[i.dataset.iap]=i.checked?1:0;ls.set(PK,n);m.querySelector('#iaPm').textContent='Cambiaste qué mira: tocá "Analizar de nuevo" para que lo tenga en cuenta.'});
  if(c)pintar(c,m);
  if(!c||Date.now()-c.t>D)correr(m,b)}

/* ---------- "Analizar con IA" en otras pantallas ---------- */
const CAJA={anuncios:'Ej.: ¿qué campaña conviene apagar? ¿El ROAS de este mes está bien?',campanias:'Ej.: ¿qué campaña conviene apagar?',rentab:'Ej.: ¿por qué bajó la ganancia este mes? ¿Cuánto tengo que vender para cubrir los gastos?',resultados:'Ej.: ¿qué gasto pesa más? ¿Cómo mejoro el resultado del mes?'};
const iso=d=>d.toISOString().slice(0,10);
async function datosRango(d0,d1){const a=+new Date(d0+'T00:00'),b=+new Date(d1+'T23:59:59');
  const [V,{data:G},{data:GF}]=await Promise.all([ventasRent(),sb.from('ads_campania').select('fecha,campania,conjunto,anuncio,gasto').gte('fecha',d0).lte('fecha',d1),sb.from('gastos').select('fecha,tipo,categoria,descripcion,monto')]);
  const VV=V.filter(v=>{const t=+new Date(v.f);return t>=a&&t<=b}),Tt=TX();
  return {desde:d0,hasta:d1,parametros:{iva:Tt.IVA,iibb:Tt.IIBB,impuesto_cheque:Tt.CHQ,ganancias:Tt.GAN},
    ventas:VV.map(v=>({fecha:String(v.f).slice(0,10),canal:v.canal,total:r0(v.total),venta_sin_iva:r0(v.venta),costo_productos:r0(v.cprod),comision:r0(v.com),envio:r0(v.env),iibb:r0(v.iibb),ganancia:r0(v.g),medio:v.medio,cuotas:v.cuotas,detalle:v.det,campania:typeof atribucion==='function'&&v.canal!=='may'?atribucion(v).camp:null})),
    anuncios:(G||[]).map(g=>({fecha:g.fecha,campania:g.campania,conjunto:g.conjunto,anuncio:g.anuncio,gasto:r0(+g.gasto)})),
    gastos:(GF||[]).filter(g=>g.tipo!=='unico'||(g.fecha>=d0&&g.fecha<=d1)).map(g=>({tipo:g.tipo==='unico'?'puntual':'fijo por mes',categoria:g.categoria,que:g.descripcion,monto:r0(+g.monto),fecha:g.fecha}))}}
function caja(){if(!CAJA[tab])return;const m=$('#m');if(!m||m.querySelector('.iabox'))return;const h=new Date(),d0=new Date(h.getFullYear(),h.getMonth(),1);
  m.insertAdjacentHTML('afterbegin',`<details class="iabox"><summary>✦ Analizar con IA</summary><div class="iab-b"><div class="iab-f"><label>Desde<input type="date" id="iaD0" value="${iso(d0)}"></label><label>Hasta<input type="date" id="iaD1" value="${iso(h)}"></label></div>
   <textarea id="iaQ" rows="2" placeholder="${esc(CAJA[tab])}"></textarea><div><button class="btn dk" id="iaQb">Preguntar</button> <span class="hint">Mira las ventas, los costos, los anuncios y los gastos de esas fechas.</span></div><div id="iaQo"></div></div></details>`);
  const b=m.querySelector('#iaQb');b.onclick=async()=>{const q=m.querySelector('#iaQ').value.trim()||'Analizá estos números: qué está bien, qué está mal y qué harías, en 5 puntos cortos.',out=m.querySelector('#iaQo');b.disabled=true;out.innerHTML='<p class="hint">La IA está mirando los números…</p>';
    try{const datos=await datosRango(m.querySelector('#iaD0').value,m.querySelector('#iaD1').value);const {data:{session}}=await sb.auth.getSession();
      const r=await fetch('/api/asistente',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({q,h:[],pantalla:(document.getElementById('tnt')||{}).textContent||'',datos})});
      const x=await r.json().catch(()=>({}));out.innerHTML=`<div class="iaop"><b>Lo que ve la IA</b><div>${esc(x.respuesta||x.error||'No hubo respuesta.').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>')}</div><small class="hint">Es una opinión sobre estos números: revisala antes de decidir.</small></div>`}
    catch(e){out.innerHTML='<p class="hint">No pude conectarme. Probá de nuevo.</p>'}b.disabled=false}}

if(typeof draw==='function'){const _d=draw;draw=async function(){if(tab==='ia'){if(typeof drawNav==='function')drawNav();return vista()}const r=await _d.apply(this,arguments);try{caja()}catch(e){console.warn(e)}return r}}

document.head.insertAdjacentHTML('beforeend',`<style>
.iaks{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 14px}
.iak{background:#fff;border:1px solid var(--line,#e5e5e2);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:2px}
.iak span{font-size:12px;color:#77756f}.iak b{font-size:22px;font-weight:600}.iak small{font-size:11px;color:#9d9d9a}
.iap{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin-top:12px;padding:10px 14px;background:#fff;border:1px solid var(--line,#e5e5e2);border-radius:12px;font-size:13px}
.iasw{display:inline-flex;align-items:center;gap:6px;cursor:pointer;user-select:none}
.iasw input{display:none}.iasw .sw{width:28px;height:16px;border-radius:9px;background:#cfcfcb;position:relative;transition:.15s;font-style:normal}
.iasw .sw:after{content:"";position:absolute;left:2px;top:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:.15s}
.iasw input:checked+.sw{background:#1c1c1c}.iasw input:checked+.sw:after{left:14px}
.iabox{margin:0 0 14px;background:#fff;border:1px solid var(--line,#e5e5e2);border-radius:12px}
.iabox summary{cursor:pointer;padding:10px 14px;font-weight:600;font-size:14px}
.iab-b{padding:0 14px 14px;display:flex;flex-direction:column;gap:8px}
.iab-f{display:flex;gap:10px;flex-wrap:wrap}.iab-f label{display:flex;flex-direction:column;font-size:12px;color:#77756f;gap:2px}
.iab-b textarea{width:100%;box-sizing:border-box;font:inherit;padding:8px 10px;border:1px solid #d6d6d2;border-radius:8px}
</style>`);
})();
