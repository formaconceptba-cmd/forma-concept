/* ---------- Contenedor → Resumen → "4 · En qué se va la plata": proyectado contra REAL ----------
   · Cada renglón (flete, seguro, despacho…) se toca y se abre abajo con el detalle de la cuenta y las facturas cargadas.
   · Costo real: las facturas del contenedor se guardan en eco_pedidos.par.facturas = [{id,fecha,emisor,tipo,numero,archivo,tc,lineas:[{k,detalle,monto,moneda,usd}]}].
     eco-calc.js suma las líneas por concepto y, si hay real, REEMPLAZA a lo proyectado (y saca los imprevistos de esa parte).
     Eso cambia el costo puesto de cada producto → mínimo sin perder → sugerido (los precios de lista no se tocan solos).
   · "Subir factura": la IA (api/asistente.js, tipo factura_imp) la lee, la clasifica, la aplica y dice qué cambió, qué falta y qué precios quedaron flojos.
     Si la liquidación trae derecho y tasa por producto, también actualiza los aranceles de cada producto (fuente: despachante). Se puede deshacer.
   · "Ya están todas las facturas" (par.costoCerrado): saca los imprevistos que quedaban. */
(function(){
const CON=[['fob','Mercadería (FOB, fábrica)'],['flete','Flete internacional'],['seguro','Seguro de la carga'],['despacho','Despacho, puerto y terminal'],['honorarios','Honorarios del despachante'],['fiscal','Depósito fiscal'],['arancel','Aranceles (derecho + tasa de estadística)'],['comCompra','Comisión del agente de compra'],['otros','Otros gastos reales'],['imprevistos','Imprevistos']];
const KS=['flete','seguro','despacho','honorarios','fiscal','arancel','iva','percep','comCompra','otros','fob'];
const NOM=Object.fromEntries(CON.concat([['iva','IVA y percepción de IVA (se recupera)'],['percep','Percepciones de Ganancias e IIBB (se recuperan)']]));
const CLAVE=['flete','seguro','despacho','honorarios','arancel'];
const pe0=()=>ECO.ped&&ECO.ped.find(x=>x.id===ECO.sel);
const usado=(r,k)=>({fob:r.fob,flete:r.flete,seguro:r.seguro,despacho:r.despachoFijo,honorarios:r.honorarios,fiscal:r.fiscal,arancel:r.arancel,comCompra:r.comCompra,otros:r.otros,imprevistos:r.imprevistos})[k]||0;
const facts=pe=>(pe.par&&pe.par.facturas)||[];
async function guardarPar(pe){const {error}=await sb.from('eco_pedidos').update({par:pe.par}).eq('id',pe.id);if(error){toast('No se pudo guardar');return false}
  if(window.MG){MG.ok=false;try{await MG.cargar(true);if(MG.syncMinimos)MG.syncMinimos()}catch(e){}}return true}
const dl=(t,v,h)=>`<div class="rw"><span>${t}</span><span>${v==null?'':typeof v==='number'?eU(v):v}</span></div>`;

/* el detalle de cada concepto: de dónde sale lo proyectado */
function det(k,r){const p=r.p,c=r.cont||{},n=r.nCont;
  if(k==='fob')return dl('Suma de la proforma u orden: unidades × precio de fábrica (FOB) de cada producto',r.fob)+'<p class="hint">Sale de la proforma, no de una factura: se cambia en "Subir proforma u orden".</p>';
  if(k==='flete')return [c.nHQ?dl(`${c.nHQ} × contenedor 40’ HQ × ${eU(p.fleteHQ)}`,c.nHQ*p.fleteHQ):'',c.n40?dl(`${c.n40} × contenedor 40’ × ${eU(p.flete40)}`,c.n40*p.flete40):'',c.n20?dl(`${c.n20} × contenedor 20’ × ${eU(p.flete20)}`,c.n20*p.flete20):'',+p.origenUSD?dl('Gastos en origen',+p.origenUSD):'',+p.fleteInterno?dl('Flete interno en China',+p.fleteInterno):'',+p.consolidacion?dl('Consolidación',+p.consolidacion):''].join('');
  if(k==='seguro')return dl(`${eP(p.seguroPct,2)} del FOB (${eU(r.fob)})`,r.fob*p.seguroPct);
  if(k==='despacho')return dl('Despacho, fijo por contenedor',p.despachoFijo)+dl('Verificación',p.verificacion)+dl(`Terminal: ${n} × ${eU(p.terminal)}`,p.terminal*n)+(+p.depLMC?dl('Transporte puerto → depósito','<span class="hint">US$ 0: con LMC el retiro del puerto ya va en lo que cobra LMC por recibir el contenedor</span>'):dl(`Transporte puerto → depósito: ${n} × ${eU(p.transporte)}`,p.transporte*n))+(+p.descarga?dl(`Descarga: ${n} × ${eU(p.descarga)}`,p.descarga*n):'');
  if(k==='honorarios')return dl(`${eP(p.honorariosPct,2)} del FOB (${eU(r.fob)})`,r.fob*p.honorariosPct);
  if(k==='fiscal')return p.diasFiscal>0?dl(`${eN(r.cbm)} m³ × ${eU(p.almacenajeDia)} por m³ y día × ${p.diasFiscal} días`,r.cbm*p.almacenajeDia*p.diasFiscal)+dl('Resguardo',p.resguardo):'<p class="hint">No se usa depósito fiscal (0 días).</p>';
  if(k==='arancel')return `<div class="wrap"><table class="nosort"><thead><tr><th>Producto</th><th class="n">CIF</th><th class="n">Derecho + tasa</th><th>De dónde</th><th class="n">US$</th></tr></thead><tbody>${r.items.map(i=>{const a=ECO.ar['@'+i.codigo]||{};return `<tr><td>${esc(i.codigo)} <span class="hint">${esc(i.desc||'')}</span></td><td class="n">${eU(i.cifT)}</td><td class="n">${eP(i.arancelTasa,1)}</td><td class="hint">${a.fuente==='despachante'?'despachante':a.fuente==='auto'?'sugerido':a.fuente?'a mano':'% de la subcategoría'}</td><td class="n">${eU(i.arancelT)}</td></tr>`}).join('')}</tbody></table></div>
    <p class="hint">El % de cada producto se cambia a mano en <button class="lnk" data-cr="irncm">Costo de cada producto → Aranceles por producto</button>, o subiendo la respuesta o la liquidación del despachante.${r.RL.arancel!=null?' Como ya hay factura real, el total es el real y se reparte entre los productos en esta proporción.':''}</p>`;
  if(k==='comCompra')return dl(`${eP(+p.comisionCompra||0,2)} del FOB`,r.fob*(+p.comisionCompra||0));
  if(k==='imprevistos')return +p.costoCerrado?'<p class="hint">0: marcaste que ya están todas las facturas.</p>':dl(`${eP(p.imprevistos,1)} sobre lo que todavía es proyectado (${eU(r.costoFinal-r.imprevistos-r.enReal)})`,r.imprevistos)+'<p class="hint">A medida que cargás facturas reales, baja. Cuando estén todas, tildá "Ya están todas las facturas" y queda en 0.</p>';
  if(k==='otros')return '<p class="hint">Costos reales que no estaban en la proyección (inspecciones extra, gastos bancarios, fletes de más). Se reparten entre los productos según el lugar que ocupan.</p>';
  return ''}

function lineasDe(pe,k){const L=[];facts(pe).forEach(f=>(f.lineas||[]).forEach(l=>{if(l.k===k)L.push({f,l})}));return L}
function factHTML(pe,k){const L=lineasDe(pe,k);if(!L.length)return '<p class="hint" style="margin:6px 0 0">Todavía no hay factura de esto: se usa lo proyectado.</p>';
  return `<div class="wrap"><table class="nosort"><thead><tr><th>Factura</th><th>Detalle</th><th class="n">Monto</th><th class="n">US$</th><th></th></tr></thead><tbody>${L.map(({f,l})=>`<tr><td>${esc(f.emisor||'—')}<div class="hint">${esc([f.tipo,f.numero,f.fecha].filter(Boolean).join(' · '))}</div></td><td>${esc(l.detalle||'')}</td><td class="n">${l.moneda==='ARS'?ars(l.monto):eU(l.monto)}</td><td class="n"><b>${eU(l.usd)}</b></td><td><button class="lnk" data-cr="delf" data-id="${f.id}" style="color:var(--bad)">Borrar factura</button></td></tr>`).join('')}</tbody></table></div>`}

window.CR_PLATA=function(pe,r,CL){const RL=r.RL||{},PJ=r.PJ||{},F=facts(pe),cer=+(pe.par||{}).costoCerrado;
  const filas=CON.filter(([k])=>usado(r,k)>0.5||RL[k]!=null);
  const conReal=CLAVE.filter(k=>RL[k]!=null).length,faltan=CLAVE.filter(k=>RL[k]==null&&(PJ[k]||0)>0.5);
  const dif=(a,b)=>{if(a==null||b==null)return '';const d=a-b;return Math.abs(d)<0.5?'<span class="hint">igual</span>':`<span class="${d>0?'neg':'pos'}">${d>0?'+':'−'}${eU(Math.abs(d))}${b>0?` (${d>0?'+':'−'}${eP(Math.abs(d)/b,0)})`:''}</span>`};
  const row=([k,t],j)=>{const u=usado(r,k),re=RL[k]!=null,pj=k==='fob'||k==='imprevistos'||k==='otros'?null:PJ[k];
    return `<tr class="crr" data-crk="${k}"><td><i class="tdot" style="background:${CL[j%CL.length]}"></i><span class="crx">▸</span> ${t}</td><td class="n">${pj!=null?eU(pj):k==='fob'?eU(u):'—'}</td><td class="n">${re?`<b>${eU(RL[k])}</b>`:'<span class="hint">—</span>'}</td><td class="n">${re&&pj!=null?dif(RL[k],pj):''}</td><td class="n"><b>${eP(u/r.costoFinal)}</b></td><td>${k==='fob'?'<span class="dk-pill dk-ok">proforma</span>':re?'<span class="dk-pill dk-ok">real</span>':k==='imprevistos'?'':'<span class="dk-pill dk-pe">proyectado</span>'}</td></tr>
    <tr class="crd" data-crd="${k}" hidden><td colspan="6"><div class="crdb">${det(k,r)}${k==='fob'||k==='imprevistos'?'':`<h5>Facturas reales</h5>${factHTML(pe,k)}<div class="bar" style="gap:6px;margin-top:8px;flex-wrap:wrap"><span class="hint">Cargar a mano:</span><input class="num" data-crm="${k}" placeholder="monto" style="width:110px" inputmode="decimal"><select data-crmo="${k}" style="width:auto"><option value="USD">US$</option><option value="ARS">$ pesos</option></select><input data-crd2="${k}" placeholder="detalle (ej. factura 0003-1234)" style="width:220px"><button class="btn" data-cr="mano" data-k="${k}">Agregar</button></div>`}</div></td></tr>`};
  return `<div class="crbar"><button class="btn dk" data-cr="subir">Subir factura</button><span class="hint">${F.length?`${F.length} factura${F.length>1?'s':''} cargada${F.length>1?'s':''} · `:''}${conReal} de ${CLAVE.length} conceptos principales con costo real${faltan.length?` · falta: ${faltan.map(k=>NOM[k].split(' (')[0].toLowerCase()).join(', ')}`:''}</span><span class="sp"></span>
    <label style="display:flex;gap:6px;align-items:center;margin:0;font-size:13px;text-transform:none;letter-spacing:0"><input type="checkbox" data-cr="cerrar" ${cer?'checked':''} style="width:auto"> Ya están todas las facturas (sin imprevistos)</label></div>
   <p class="hint" style="margin:4px 0 8px">Tocá cada renglón para ver de dónde sale. Cuando hay factura real, reemplaza a lo proyectado y recalcula el costo de cada producto, el mínimo y el sugerido.</p>
   <div class="wrap"><table class="nosort crt"><thead><tr><th></th><th class="n">Proyectado</th><th class="n">Real</th><th class="n">Diferencia</th><th class="n">% del costo</th><th></th></tr></thead><tbody>
   ${filas.map(row).join('')}
   <tr class="sub"><td><b>= Costo final</b></td><td></td><td></td><td></td><td class="n">100%</td><td></td></tr>
   <tr><td colspan="4"><b>${eU(r.costoFinal)}</b> <span class="hint">· ${eP(r.enReal/(r.costoFinal-r.fob||1),0)} de lo que no es fábrica ya es real</span></td><td></td><td></td></tr>
   <tr><td>IVA y percepción de IVA <span class="hint">(se recupera)</span></td><td class="n">${eU(r.creditoIva)}</td><td class="n">${RL.iva!=null?'<b>real</b>':''}</td><td colspan="3"></td></tr>
   <tr><td>Percepciones de Ganancias e IIBB <span class="hint">(se recuperan)</span></td><td class="n">${eU(r.percepGanancias)}</td><td class="n">${RL.percep!=null?'<b>real</b>':''}</td><td colspan="3"></td></tr>
   <tr class="tot"><td><b>= Desembolso</b></td><td class="n"><b>${eU(r.desembolso)}</b></td><td colspan="4"></td></tr></tbody></table></div>`};

/* ---- leer una factura con IA, aplicarla y contar qué cambió ---- */
function emparejar(it,cods){const c=String(it.codigo||'').trim().toLowerCase(),d=String(it.descripcion||'').toLowerCase();
  let x=cods.find(z=>z.toLowerCase()===c)||cods.find(z=>{const m=(typeof byCod==='function'&&byCod(z))||{};return c&&String(m.cod_proveedor||'').toLowerCase()===c});
  if(!x&&d)x=cods.find(z=>{const m=(typeof byCod==='function'&&byCod(z))||{};return m.descripcion&&d.includes(String(m.descripcion).toLowerCase().slice(0,14))});return x||null}
async function aplicar(pe,D,file,out,cerrar){const tc=+D.tc||+ECO.par.tc||1,r0=ecoCalc(pe);
  const L=(D.lineas||[]).map(l=>{const k=KS.includes(l.k)?l.k:'otros',m=+l.monto||0,mo=String(l.moneda||'USD').toUpperCase()==='ARS'?'ARS':'USD';return {k,detalle:l.detalle||'',monto:m,moneda:mo,usd:Math.round((mo==='ARS'?m/tc:m)*100)/100}}).filter(l=>l.monto);
  const sinFob=L.filter(l=>l.k!=='fob'),fobs=L.filter(l=>l.k==='fob');
  if(!sinFob.length&&!(D.items||[]).length){out.innerHTML=`<p class="neg">No encontré montos de importación para cargar.</p>${(D.faltan||[]).length?`<p class="hint">Falta: ${D.faltan.map(esc).join(' · ')}</p>`:''}`;return}
  const f={id:Date.now(),fecha:D.fecha||null,emisor:D.emisor||'',cuit:D.cuit||'',tipo:D.tipo||'',numero:D.numero||'',archivo:file&&file.name||'',tc,lineas:sinFob,cargada:new Date().toISOString()};
  pe.par=Object.assign({},pe.par||{});pe.par.facturas=facts(pe).concat([f]);
  /* derecho y tasa por producto */
  const arAntes=JSON.parse(JSON.stringify(ECO.ar)),cods=[...new Set(ECO.it.filter(i=>i.pedido_id===pe.id).map(i=>i.codigo))];let nAr=0;
  (D.items||[]).forEach(it=>{const c=emparejar(it,cods),die=+it.die;if(!c||!isFinite(die)||it.die==null)return;const te=it.te!=null&&isFinite(+it.te)?+it.te:3;ECO.ar['@'+c]={ncm:it.ncm||(ECO.ar['@'+c]||{}).ncm||'',die:die/100,te:te/100,fuente:'despachante',nota:'de '+(D.tipo||'la factura')+' '+(D.numero||'')};nAr++});
  if(nAr){const {error}=await sb.from('eco_param').upsert({id:1,par:ECO.par,aranceles:ECO.ar,updated_at:new Date().toISOString()});if(error)toast('No se pudieron guardar los aranceles')}
  if(!await guardarPar(pe))return;
  const r1=ecoCalc(pe),PJ=r1.PJ,RL=r1.RL;
  const cambios=[...new Set(sinFob.map(l=>l.k))].map(k=>{if(k==='iva'||k==='percep')return `<li><b>${NOM[k]}</b>: real ${eU(RL[k])}. No cambia el costo: se recupera.</li>`;
    const pj=PJ[k],v=RL[k];return `<li><b>${NOM[k]}</b>: ${pj!=null&&k!=='otros'?`proyectado ${eU(pj)} → `:''}real <b>${eU(v)}</b>${pj>0&&k!=='otros'?` <span class="${v>pj?'neg':'pos'}">(${v>pj?'+':'−'}${eP(Math.abs(v-pj)/pj,0)})</span>`:''}</li>`}).join('');
  const faltan=CLAVE.filter(k=>RL[k]==null&&(PJ[k]||0)>0.5).map(k=>NOM[k].split(' (')[0].toLowerCase());
  /* precios: con el costo nuevo, quiénes quedan abajo del mínimo o del sugerido */
  const items=r1.items.map(i=>{const p=(typeof prods!=='undefined'?prods:[]).find(x=>x.id===i.codigo),x=window.MG&&MG.R[i.codigo],a=r0.items.find(z=>z.codigo===i.codigo),L=p&&+p.precio_lista;return {i,p,x,L,dc:a&&a.costoU?i.costoU/a.costoU-1:0}});
  const bad=items.filter(o=>o.L&&o.x&&o.L<o.x.min),bajo=items.filter(o=>o.L&&o.x&&o.L>=o.x.min&&o.L<o.x.sug);
  const und=()=>{pe.par.facturas=facts(pe).filter(z=>z.id!==f.id);ECO.ar=arAntes};
  out.innerHTML=`<div class="card pad" style="border-left:4px solid #1baf7a"><p style="margin:0 0 6px"><b>Listo, ya lo apliqué.</b> ${esc(D.emisor||'')} ${esc([D.tipo,D.numero,D.fecha].filter(Boolean).join(' · '))}${L.some(l=>l.moneda==='ARS')?` <span class="hint">· pesos pasados a dólares a $ ${tc.toLocaleString('es-AR')}${D.tc?' (el de la factura)':' (el del panel)'}</span>`:''}</p>
    <h5>Qué cambié</h5><ul class="bx-ul">${cambios}${nAr?`<li><b>Aranceles por producto</b>: actualicé derecho y tasa de ${nAr} producto${nAr>1?'s':''} con lo que dice el despachante.</li>`:''}${fobs.length?`<li class="hint">Vi ${fobs.length} línea(s) de pago al proveedor (FOB): no las uso, el FOB sale de la proforma.</li>`:''}
     <li><b>Costo final del contenedor</b>: ${eU(r0.costoFinal)} → <b>${eU(r1.costoFinal)}</b> <span class="${r1.costoFinal>r0.costoFinal?'neg':'pos'}">(${r1.costoFinal>=r0.costoFinal?'+':'−'}${eU(Math.abs(r1.costoFinal-r0.costoFinal))})</span>. El costo de cada producto, el mínimo y el sugerido ya están recalculados.</li></ul>
    <h5>Qué falta</h5><ul class="bx-ul">${faltan.length?`<li>Todavía sin factura real: ${faltan.join(', ')} (siguen proyectados).</li>`:'<li>Ya están los conceptos principales. Si no viene nada más, tildá "Ya están todas las facturas".</li>'}${(D.faltan||[]).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    <h5>Precios</h5>${bad.length||bajo.length?`<ul class="bx-ul">${bad.map(o=>`<li class="neg"><b>${esc(o.i.codigo)}</b>: con el costo real pierde plata. Precio ${ars(o.L)}, mínimo ${ars(o.x.min)}. La tienda lo oculta hasta que lo subas.</li>`).join('')}${bajo.map(o=>`<li><b>${esc(o.i.codigo)}</b>: queda abajo del sugerido (${ars(o.L)} contra ${ars(o.x.sug)}): deja menos del retorno buscado.</li>`).join('')}</ul><p class="hint">Los precios no los cambio solo: revisalos en Productos → Precios y ganancia (con "Probar").</p>`:'<p class="hint" style="margin:0">Ningún producto quedó abajo del mínimo ni del sugerido.</p>'}
    ${(D.notas||'')?`<p class="hint">${esc(D.notas)}</p>`:''}
    <div class="bar" style="justify-content:flex-end;gap:8px"><button class="btn" id="crund">Deshacer</button><button class="btn dk" id="crok">Listo</button></div></div>`;
  out.querySelector('#crok').onclick=()=>{cerrar();drawEcoPedido()};
  out.querySelector('#crund').onclick=async()=>{und();if(nAr)await sb.from('eco_param').upsert({id:1,par:ECO.par,aranceles:ECO.ar,updated_at:new Date().toISOString()});if(await guardarPar(pe))toast('Deshecho: la factura no quedó cargada');cerrar();drawEcoPedido()}}

function hook(){if(!window.IA_H)return setTimeout(hook,300);
  IA_TIT.factura_imp='Factura de la importación';
  IA_AYU.factura_imp='Subí cualquier factura o liquidación del contenedor: flete, seguro, despachante, liquidación de aduana, terminal, depósito fiscal. La IA la lee, la pone en su lugar, reemplaza lo proyectado por lo real y te dice qué cambió, qué falta y qué precios quedaron flojos.';
  IA_H.factura_imp=async(D,{out,cerrar,file,o})=>aplicar(o.pe,D,file,out,cerrar)}
setTimeout(hook,0);

/* clicks (delegados: la tabla se vuelve a dibujar seguido) */
document.addEventListener('click',async e=>{const tr=e.target.closest&&e.target.closest('tr.crr');
  if(tr&&!e.target.closest('button,input,select')){const k=tr.dataset.crk,d=tr.parentElement.querySelector(`[data-crd="${k}"]`);if(d){d.hidden=!d.hidden;tr.classList.toggle('on',!d.hidden)}return}
  const b=e.target.closest&&e.target.closest('[data-cr]');if(!b||b.tagName==='INPUT')return;const pe=pe0();if(!pe)return;const a=b.dataset.cr;
  if(a==='subir')return iaCargar('factura_imp',{pe,extra:'Contenedor '+pe.nombre+'. Productos (nuestro código | código del proveedor | descripción): '+[...new Set(ECO.it.filter(i=>i.pedido_id===pe.id).map(i=>i.codigo))].map(x=>{const m=(typeof byCod==='function'&&byCod(x))||{};return `${x} | ${m.cod_proveedor||''} | ${m.descripcion||''}`}).join(' ; ')});
  if(a==='irncm'){ECO.vista='costos';drawEcoPedido();return}
  if(a==='delf'){const f=facts(pe).find(z=>z.id===+b.dataset.id);if(!f)return;pe.par=Object.assign({},pe.par);pe.par.facturas=facts(pe).filter(z=>z.id!==f.id);if(await guardarPar(pe))toast('Factura borrada: ese concepto vuelve a lo proyectado si no tiene otra');drawEcoPedido();return}
  if(a==='mano'){const k=b.dataset.k,m=eNum(document.querySelector(`[data-crm="${k}"]`).value),mo=document.querySelector(`[data-crmo="${k}"]`).value,dt=document.querySelector(`[data-crd2="${k}"]`).value.trim();
    if(!m||!isFinite(m))return toast('Poné el monto');const tc=+ECO.par.tc||1;
    pe.par=Object.assign({},pe.par);pe.par.facturas=facts(pe).concat([{id:Date.now(),fecha:new Date().toISOString().slice(0,10),emisor:'A mano',tipo:'',numero:'',tc,lineas:[{k,detalle:dt||NOM[k],monto:m,moneda:mo,usd:Math.round((mo==='ARS'?m/tc:m)*100)/100}]}]);
    if(await guardarPar(pe))toast('Cargado: '+NOM[k]+' ahora usa el monto real');drawEcoPedido();return}});
document.addEventListener('change',async e=>{const c=e.target;if(!c.matches||!c.matches('[data-cr="cerrar"]'))return;const pe=pe0();if(!pe)return;pe.par=Object.assign({},pe.par,{costoCerrado:c.checked?1:0});if(await guardarPar(pe))toast(c.checked?'Imprevistos en 0: el costo queda con lo real':'Vuelven los imprevistos sobre lo proyectado');drawEcoPedido()});

const st=document.createElement('style');st.textContent='.crbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 4px}.crt tr.crr{cursor:pointer}.crt tr.crr:hover td{background:#fafaf8}.crx{display:inline-block;width:12px;color:#8a8985;transition:transform .15s}.crt tr.crr.on .crx{transform:rotate(90deg)}.crdb{background:#f7f7f5;border-radius:8px;padding:10px 12px;margin:2px 0 6px}.crdb h5{margin:10px 0 4px;font:600 12.5px var(--f)}.crdb .rw{font-size:13px}#iar h5{margin:12px 0 4px;font:600 13px var(--f)}';document.head.appendChild(st);
})();
