/* ---------- Cargar con IA: subís un PDF, foto o Excel y la IA lo lee (api/asistente.js, modo "leer") ----------
   Tipos: deposito (cotización del depósito → tarifas LMC), gasto (factura → gasto), cotizacion (RFQ / lista del proveedor → importador del Maestro),
   proforma (PI u orden → "Revisar y aplicar" del contenedor). Siempre muestra qué va a cargar antes de guardar.
   Lo que la IA no encontró queda en "faltan": se muestra al terminar y queda en Alertas (config_tienda.ia_faltan) hasta que tocás "Ya está".
   También suma alertas de datos que faltan para LMC (m³ de productos, dirección de retiro, regla de envío). */
(function(){
const TIT={deposito:'Cotización del depósito',gasto:'Factura o comprobante de un gasto',cotizacion:'Cotización o RFQ del proveedor',proforma:'Proforma u orden del proveedor'};
const AYU={deposito:'La IA busca las tarifas (ingreso del contenedor, posición por día, preparación, envío por m³, devoluciones) y te muestra cuáles cambian.',
 gasto:'La IA lee proveedor, fecha, montos e IVA y te abre el gasto ya completo para que lo revises y guardes.',
 cotizacion:'La IA arma la lista de productos con precio, m³, piezas por caja y MOQ, y la pasa al importador del Maestro.',
 proforma:'La IA arma las líneas (código, color, cantidad, precio, m³) y las pasa a "Revisar y aplicar" del contenedor.'};
const LBL={lmcRetiroPuerto:'Retiro en puerto',lmcVacio:'Devolución del vacío',lmcDescarga:'Descarga y etiquetado',lmcPosDia:'Posición estándar por día',lmcPosLargaDia:'Posición larga por día',lmcPalletM3:'m³ por posición',lmcPrep:'Preparación por pedido',lmcEnvioM3:'Envío por m³',lmcEnvioMin:'Mínimo por entrega',lmcReingreso:'Reingreso a stock',lmcReacond:'Reacondicionamiento',lmcDescarte:'Descarte'};
const b64=f=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=ko;r.readAsDataURL(f)});
const nf=v=>v==null||v===''?'—':typeof v==='number'?v.toLocaleString('es-AR',{maximumFractionDigits:3}):esc(String(v));

async function leer(tipo,file,extra){const L={tipo,nombre:file.name,extra:extra||''};
  if(/\.(xlsx|xls|csv)$/i.test(file.name)){await loadXLSX();const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});L.texto=wb.SheetNames.slice(0,6).map(n=>'Hoja '+n+':\n'+XLSX.utils.sheet_to_csv(wb.Sheets[n])).join('\n\n')}
  else{if(file.size>3.3e6)throw new Error('El archivo pesa más de 3 MB. Probá con una foto más liviana o un PDF más chico.');L.mime=file.type||(/\.pdf$/i.test(file.name)?'application/pdf':'image/jpeg');L.base64=await b64(file)}
  const {data:{session}}=await sb.auth.getSession();
  const r=await fetch('/api/asistente',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({leer:L})});
  const x=await r.json().catch(()=>({error:'La IA tardó demasiado o no respondió. Probá de nuevo.'}));if(x.error||!x.datos)throw new Error(x.error||'No pude leerlo');return x.datos}

/* ---- lo que falta: se muestra y queda en Alertas ---- */
async function faltanLoad(){try{const {data}=await sb.from('config_tienda').select('value').eq('key','ia_faltan').maybeSingle();return JSON.parse((data&&data.value)||'[]')||[]}catch(e){return []}}
async function faltanAdd(tipo,titulo,items){if(!items||!items.length)return;const L=await faltanLoad();L.unshift({id:Date.now(),f:new Date().toISOString(),tipo,titulo,items:items.slice(0,20)});await sb.from('config_tienda').upsert({key:'ia_faltan',value:JSON.stringify(L.slice(0,30))})}
const faltanHTML=items=>items&&items.length?`<div class="card pad iwarn" style="margin-top:10px"><b>Faltan estos datos</b><ul style="margin:6px 0 0;padding-left:18px">${items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p class="hint" style="margin:6px 0 0">Quedan anotados en Alertas hasta que los completes.</p></div>`:'<p class="hint pos" style="margin-top:10px">✓ No falta ningún dato importante.</p>';

/* ---- el diálogo ---- */
window.iaCargar=function(tipo,o={}){const d=document.createElement('dialog');d.style.maxWidth='980px';d.style.width='96vw';document.body.appendChild(d);
  const cerrar=()=>{d.close();d.remove()};
  d.innerHTML=`<div class="dh"><h2>Cargar con IA · ${TIT[tipo]}</h2><button class="btn" data-x>Cerrar</button></div><div class="db">
   <p class="hint" style="margin-top:0">${AYU[tipo]} Podés subir un PDF, una foto o un Excel. Nada se guarda hasta que lo confirmes.</p>
   ${o.file?'':`<div class="bar" style="gap:8px;flex-wrap:wrap"><input type="file" id="iaf" accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.xls,.csv"><button class="btn dk" id="iago">Leer con IA</button></div>`}<div id="iar" style="margin-top:12px"></div></div>`;
  d.querySelector('[data-x]').onclick=cerrar;d.showModal();
  const out=d.querySelector('#iar');
  const correr=async f=>{out.innerHTML='<p class="hint">La IA está leyendo el archivo… puede tardar hasta un minuto.</p>';const b=d.querySelector('#iago');if(b)b.disabled=true;
    try{const datos=await leer(tipo,f,o.extra);await (H[tipo])(datos,{d,out,cerrar,file:f,o})}catch(e){out.innerHTML=`<p class="neg">${esc(e.message||String(e))}</p>`}if(b)b.disabled=false};
  if(o.file)correr(o.file);else d.querySelector('#iago').onclick=()=>{const f=d.querySelector('#iaf').files[0];if(!f)return toast('Elegí el archivo');correr(f)}};

/* ---- qué hace con lo que leyó cada tipo ---- */
const H={
 async deposito(D,{out,cerrar}){const T=D.tarifas||{},P=ECO.par||{};const L=Object.keys(LBL).filter(k=>T[k]!=null&&isFinite(+T[k]));
  out.innerHTML=`<p><b>${esc(D.empresa||'Depósito')}</b>${D.fecha?' · '+esc(D.fecha):''}</p>
   ${L.length?`<div class="wrap"><table><thead><tr><th></th><th>Tarifa (+ IVA)</th><th class="n">Hoy</th><th class="n">En la cotización</th></tr></thead><tbody>${L.map(k=>{const dif=Math.round(+P[k]*1000)!==Math.round(+T[k]*1000);return `<tr><td><input type="checkbox" data-ik="${k}" ${dif?'checked':''} style="width:auto"></td><td>${LBL[k]}</td><td class="n">${nf(+P[k])}</td><td class="n"><b class="${dif?'pos':''}">${nf(+T[k])}</b></td></tr>`}).join('')}</tbody></table></div>`:'<p class="hint">No encontré tarifas que encajen.</p>'}
   ${(D.otros||[]).length?`<p class="hint" style="margin:8px 0 0"><b>Otros conceptos:</b> ${(D.otros||[]).map(x=>`${esc(x.concepto)} ${nf(x.valor)} ${esc(x.unidad||'')}`).join(' · ')}</p>`:''}${D.notas?`<p class="hint">${esc(D.notas)}</p>`:''}
   ${faltanHTML(D.faltan)}<div class="bar" style="margin-top:12px"><span class="sp"></span><button class="btn dk" id="iaok" ${L.length?'':'disabled'}>Usar las tarifas marcadas</button></div>`;
  out.querySelector('#iaok').onclick=async()=>{const ks=[...out.querySelectorAll('[data-ik]:checked')].map(i=>i.dataset.ik);ks.forEach(k=>ECO.par[k]=+T[k]);
   const {error}=await sb.from('eco_param').upsert({id:1,par:ECO.par,aranceles:ECO.ar,updated_at:new Date().toISOString()});if(error)return toast('No se pudo guardar');if(window.MG)MG.ok=false;
   await faltanAdd('deposito','Cotización del depósito'+(D.empresa?' ('+D.empresa+')':''),D.faltan);toast(`Listo: ${ks.length} tarifa(s) actualizada(s)`);cerrar();if(tab==='envios'&&typeof drawEnvios==='function')drawEnvios()}},
 async gasto(D,{out,cerrar}){const G=window.GST;if(!G||!G.editar){out.innerHTML='<p class="neg">Abrí Gastos e impuestos y probá de nuevo.</p>';return}
  await faltanAdd('gasto','Factura'+(D.proveedor?' de '+D.proveedor:''),D.faltan);cerrar();
  G.editar({tipo:D.mensual?'fijo':'unico',descripcion:[D.concepto,D.proveedor].filter(Boolean).join(' · '),categoria:G.cats.includes(D.categoria)?D.categoria:'Otros',monto:Math.round(+D.total||0),fecha:D.fecha||undefined,desde:D.fecha&&/^\d{4}-\d{2}/.test(D.fecha)?D.fecha.slice(0,8)+'01':undefined,
   nota:[D.comprobante,D.numero,D.neto?'neto '+ars(D.neto):'',D.iva?'IVA '+ars(D.iva):'',D.percepciones?'percepciones '+ars(D.percepciones):'','leído con IA'].filter(Boolean).join(' · ')},D.mensual?'fijo':'unico');
  if(D.faltan&&D.faltan.length)toast('Revisá: faltan '+D.faltan.join(', '))},
 async cotizacion(D,{out,cerrar,file}){const P=D.productos||[];
  out.innerHTML=`<p><b>${esc(D.proveedor||'Proveedor')}</b> · ${P.length} producto(s)</p><div class="wrap" style="max-height:46vh"><table><thead><tr><th>Código</th><th>Descripción</th><th class="n">Precio ${esc(D.moneda||'USD')}</th><th>Por</th><th class="n">Piezas/caja</th><th class="n">m³/pieza</th><th class="n">MOQ</th></tr></thead><tbody>
   ${P.map(x=>`<tr><td>${nf(x.codigo)}</td><td>${nf(x.descripcion)}${x.material?`<div class="hint">${esc(x.material)}</div>`:''}</td><td class="n">${nf(x.precio)}</td><td>${nf(x.precio_por)}</td><td class="n">${nf(x.piezas_por_caja)}</td><td class="n">${nf(x.cbm_por_pieza)}</td><td class="n">${nf(x.moq)}</td></tr>`).join('')}</tbody></table></div>
   ${faltanHTML(D.faltan)}<div class="bar" style="margin-top:12px"><span class="hint">Sigue en el importador del Maestro: elegís el proveedor, confirmás las columnas y ves qué entra antes de guardar.</span><span class="sp"></span><button class="btn dk" id="iaok" ${P.length?'':'disabled'}>Pasar al importador</button></div>`;
  out.querySelector('#iaok').onclick=async()=>{await loadXLSX();const A=[['Supplier code','Description','Material','Finish','Size','Unit price','Price per','Units per box','Unit CBM','Carton size','Gross weight per carton','MOQ','Packing','Remark']]
    .concat(P.map(x=>[x.codigo||'',x.descripcion||'',x.material||'',x.terminacion||'',x.medidas||'',x.precio??'',x.precio_por||'',x.piezas_por_caja??'',x.cbm_por_pieza??'',x.medidas_caja||'',x.peso_caja_kg??'',x.moq??'',x.packing||'',x.notas||'']));
   const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(A),'IA');const f=new File([XLSX.write(wb,{type:'array',bookType:'xlsx'})],'IA - '+file.name.replace(/\.[a-z]+$/i,'')+'.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
   await faltanAdd('cotizacion','Cotización'+(D.proveedor?' de '+D.proveedor:''),D.faltan);cerrar();
   tab='maestro';MVIEW='importar';await draw();setTimeout(()=>{const i=document.getElementById('if');if(!i)return;const dt=new DataTransfer();dt.items.add(f);i.files=dt.files;toast('Elegí el proveedor y tocá "Leer el archivo"')},400)}},
 async proforma(D,{out,cerrar,o}){const P=D.productos||[];
  out.innerHTML=`<p><b>${esc(D.proveedor||'Proveedor')}</b>${D.numero?' · '+esc(D.numero):''} · ${P.length} línea(s)</p><div class="wrap" style="max-height:46vh"><table><thead><tr><th>Código</th><th>Descripción</th><th>Color</th><th class="n">Cantidad</th><th class="n">Precio USD</th><th class="n">m³/pieza</th><th class="n">Piezas/caja</th></tr></thead><tbody>
   ${P.map(x=>`<tr><td>${nf(x.codigo)}</td><td>${nf(x.descripcion)}</td><td>${nf(x.terminacion)}</td><td class="n">${nf(x.cantidad)}</td><td class="n">${nf(x.precio)}</td><td class="n">${nf(x.cbm_por_pieza)}</td><td class="n">${nf(x.piezas_por_caja)}</td></tr>`).join('')}</tbody></table></div>
   ${(D.otros_cargos||[]).length?`<p class="hint" style="margin:8px 0 0"><b>Otros cargos</b> (cargalos en Costos extra del pedido): ${(D.otros_cargos||[]).map(x=>`${esc(x.concepto)} US$ ${nf(x.valor)}`).join(' · ')}</p>`:''}
   ${faltanHTML(D.faltan)}<div class="bar" style="margin-top:12px"><span class="hint">Sigue en "Revisar y aplicar": ves qué cambia en el contenedor antes de aplicarlo.</span><span class="sp"></span><button class="btn dk" id="iaok" ${P.length&&o.pe?'':'disabled'}>Pasar a Revisar y aplicar</button></div>`;
  out.querySelector('#iaok').onclick=async()=>{await loadXLSX();const A=[['Supplier code','Description','Finish','Quantity','Unit price','Units per box','Unit CBM','Total CBM','Carton size','Remark']]
    .concat(P.map(x=>[x.codigo||'',x.descripcion||'',x.terminacion||'',x.cantidad??'',x.precio??'',x.piezas_por_caja??'',x.cbm_por_pieza??'',x.cbm_total??'',x.medidas_caja||'',x.notas||'']));
   const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(A),'IA');const blob=new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})]);
   await faltanAdd('proforma','Proforma'+(D.proveedor?' de '+D.proveedor:'')+(o.pe?' · '+o.pe.nombre:''),D.faltan);cerrar();
   if(typeof ocPreparar==='function'){await ocPreparar(o.pe,{id:o.doc.id,nombre:'IA - '+o.doc.nombre+'.xlsx'},blob);if(typeof drawEcoPedido==='function')drawEcoPedido()}}}};

/* ---- botones en cada pantalla ---- */
if(typeof drawEcoPedido==='function'){const _e=drawEcoPedido;drawEcoPedido=function(){const r=_e.apply(this,arguments);setTimeout(botonesOC,30);return r}}
function botonesOC(){const m=$('#m');if(!m||typeof OCDOCS==='undefined'||!OCDOCS)return;const pe=(ECO.ped||[]).find(p=>p.id===ECO.sel);if(!pe)return;
  m.querySelectorAll('[data-ocver]').forEach(b=>{const doc=OCDOCS.find(x=>x.id===+b.dataset.ocver);if(!doc||!/\.(pdf|jpe?g|png|webp)$/i.test(doc.nombre)||b.parentNode.querySelector('[data-ocia]'))return;
   b.insertAdjacentHTML('afterend',` · <button class="lnk" data-ocia="${doc.id}"><b>Leer con IA</b></button>`);
   b.parentNode.querySelector('[data-ocia]').onclick=async()=>{const {data,error}=await sb.storage.from('compras').download(doc.path);if(error)return toast('No se pudo abrir el archivo');
    const f=new File([data],doc.nombre,{type:/\.pdf$/i.test(doc.nombre)?'application/pdf':/\.png$/i.test(doc.nombre)?'image/png':'image/jpeg'});iaCargar('proforma',{file:f,pe,doc})}})}
if(typeof drawMaster==='function'){const _m=drawMaster;drawMaster=function(){const r=_m.apply(this,arguments);setTimeout(()=>{const b=document.getElementById('mia');if(b)b.onclick=()=>iaCargar('cotizacion')},30);return r}}
if(typeof draw==='function'){const _d=draw;draw=async function(){const r=await _d.apply(this,arguments);if(tab==='gastos'){const m=$('#m');if(m&&!m.querySelector('#gia2')){m.insertAdjacentHTML('afterbegin','<div class="bar" style="margin:0 0 10px"><span class="sp"></span><button class="btn dk" id="gia2">Cargar una factura con IA</button></div>');m.querySelector('#gia2').onclick=()=>iaCargar('gasto',{extra:'Categorías posibles: '+((window.GST&&GST.cats)||[]).join(', ')})}}return r}}

/* ---- alertas: lo que faltó en lo que leyó la IA + datos que faltan para LMC ---- */
(window.ALERTAS_EXTRA||(window.ALERTAS_EXTRA=[])).push(async()=>{const A=[],L=await faltanLoad();
  const CAT={deposito:'config',gasto:'gastos',cotizacion:'imp',proforma:'imp'};
  L.forEach(x=>A.push({c:CAT[x.tipo]||'config',g:'warn',t:`${esc(x.titulo)}: faltan ${x.items.map(esc).join(', ')}.`,h:`Lo leyó la IA el ${new Date(x.f).toLocaleDateString('es-AR')} y no encontró esos datos. Completalos donde corresponda (o pedíselos a quien mandó el documento) y tocá "Ya está".`,b:`<button class="btn" data-iaok="${x.id}">Ya está</button>`}));
  const {data:ct}=await sb.from('config_tienda').select('key,value');const C=Object.fromEntries((ct||[]).map(r=>[r.key,r.value]));
  if(!['real','zona','gratis'].includes(C.envio_regla))A.push({c:'config',g:'info',t:'Falta decidir cómo se cobra el envío con LMC.',h:'Mientras tanto la tienda sigue como antes (gratis en CABA y GBA). Se elige en Para cargar → Costos y logística → Depósito y envíos.',b:'<button class="btn" data-irt="envios">Ir a Depósito y envíos</button>'});
  if(!C.retiro_dir||/Lan[uú]s/i.test(C.retiro_dir))A.push({c:'config',g:'warn',t:'La dirección de retiro todavía no es la de LMC (Moreno).',h:'Se cambia en Depósito y envíos → Retiro en el depósito. El cliente la ve en el checkout.',b:'<button class="btn" data-irt="envios">Ir a Depósito y envíos</button>'});
  if(typeof prods!=='undefined'&&typeof byCod==='function'){let N3={};try{N3=JSON.parse(C.m3_nac||'{}')||{}}catch(e){}const sin=prods.filter(p=>p.activo&&+p.precio_lista>0&&(()=>{const m=byCod(p.id);return !(m&&+m.cbm>0)&&!(+N3[p.id]>0)})());
   if(sin.length)A.push({c:'prod',g:'warn',t:`${sin.length} producto${sin.length>1?'s':''} publicado${sin.length>1?'s':''} sin m³: con LMC su envío se calcula al mínimo.`,h:`${sin.slice(0,12).map(p=>esc(p.tipo+' '+p.nombre)).join(', ')}${sin.length>12?'…':''}. El envío se cobra por m³: sin ese dato, LMC te cobra más de lo que se le cobra al cliente. Los importados se completan en el Maestro; los nacionales, en Productos → Nacionales (columna "m³ del envío").`})}
  return A});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-iaok],[data-irt]');if(!b)return;
  if(b.dataset.irt){tab=b.dataset.irt;draw();return}
  const L=(await faltanLoad()).filter(x=>String(x.id)!==b.dataset.iaok);await sb.from('config_tienda').upsert({key:'ia_faltan',value:JSON.stringify(L)});toast('Listo');if(tab==='alertas')draw()});
window.IA_H=H;window.IA_TIT=TIT;window.IA_AYU=AYU;
})();
