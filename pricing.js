/* ---------- Lista de productos → "Precios y ganancia" (pricing) ----------
   Por producto: costo puesto en el depósito, mínimo sin perder, sugerido (de dónde sale), precio del contenedor,
   precio de lista actual, ganancia y margen con todos los costos, retorno sobre la plata puesta (y por año),
   y al abrirlo: cuánto deja según cómo paga (tarjeta, transferencia, cuotas) y según quién compra (público, profesional, mayorista),
   la cuenta completa y un simulador de precio. Usa MG (margen.js) = las mismas cuentas que Reglas de precio. ---------- */
let PRVIEW='lista';
(function(){
const pctTxt=v=>v==null||!isFinite(v)?'—':(v*100).toFixed(1).replace('.',',')+'%';
const pill=e=>e==='bad'?'<span class="dk-pill" style="background:#fde2df;color:#8d2219">Pierde plata</span>':e==='warn'?'<span class="dk-pill dk-pe">Flojo</span>':e==='top'?'<span class="dk-pill" style="background:#d3f0de;color:#0d5c2e;font-weight:600">Excelente</span>':'<span class="dk-pill dk-ok">Bien</span>';
/* signo de pregunta: al pasar por arriba (o tocarlo en el celular) explica de dónde sale el número */
const Q=t=>`<i class="qm" tabindex="0" data-tip="${esc(t)}">?</i>`;
const pc0=v=>Math.round((+v||0)*100)+'%';
const mixTxt=p=>{const cu=Math.max(0,1-p.mixTransf-p.mixUnPago-(+p.mixDebito||0)-(+p.mix6Cuotas||0));return `${pc0(p.mixTransf)} por transferencia (con ${pc0(p.descTransf)} de descuento)`+(p.mixUnPago?`, ${pc0(p.mixUnPago)} tarjeta en 1 pago`:'')+(+p.mixDebito?`, ${pc0(p.mixDebito)} débito`:'')+(cu?`, ${pc0(cu)} en 3 cuotas sin interés`:'')+(+p.mix6Cuotas?`, ${pc0(p.mix6Cuotas)} en 6 cuotas`:'')+', con la comisión del procesador'};
const gastosTxt=p=>`Ingresos Brutos ${pc0(p.iibb)}, marketing ${pc0(p.marketing)}, envío ${pc0(p.entrega)}, garantía ${pc0(p.garantia)}`;
function tips(p){const rm=pc0(p.retornoMinProd);return {
  costo:`Lo que cuesta una unidad ya en el depósito: fábrica + flete + seguro + aduana (arancel y tasa estadística) + despachante + ${pc0(p.imprevistos)} de imprevistos. Es el costo PROYECTADO del contenedor: cuando el despachante confirme los NCM y lleguen las facturas reales, se ajusta solo.`,
  min:`Es el precio de LISTA más bajo con el que no ganás ni perdés. Ya cuenta que nadie paga el precio de lista: descuenta lo que cuesta cobrar según cómo pagan (${mixTxt(p)}), más ${gastosTxt(p)} y el depósito mientras se vende. Sale de los costos proyectados. Si el precio de lista queda abajo de este número, la tienda oculta el producto.`,
  sug:`Mínimo sin perder + lo necesario para ganar el retorno mínimo que pediste (${rm} sobre la plata que ponés por unidad), después del impuesto a las Ganancias (${pc0(p.ganancias)}). Redondeado a $1.000. Mismos costos y mezcla de cobro que el mínimo.`,
  cont:`El precio de venta que quedó cargado en el contenedor cuando se armó (puede ser anterior a las últimas subas por el dólar).`,
  lista:`El que ve el cliente en la tienda. Lo podés cambiar acá: se guarda al toque y cambia también en Productos y en la tienda.`,
  dif:`Precio de lista contra el precio del contenedor. Verde: está más alto (lo subiste). Rojo: está más bajo (lo bajaste).`,
  vsSug:`Cuánto arriba (verde) o abajo (rojo) del sugerido está tu precio de lista.`,
  gan:`Lo que te queda limpio por cada venta, después de todos los gastos y del impuesto a las Ganancias (${pc0(p.ganancias)}). NO usa el precio de lista entero: usa lo que de verdad cobrás según la mezcla de pagos (${mixTxt(p)}). Costos proyectados.`,
  margen:`Ganancia por venta ÷ venta sin IVA. Qué parte de lo que cobrás (sin IVA) te queda limpia.`,
  ret:`Ganancia por venta ÷ plata que ponés por unidad (el costo puesto + el IVA y las percepciones que adelantás en la aduana y después recuperás). Abajo, lo mismo llevado a un año según los ${p.meses||'—'} meses que se calcula que tarda en venderse.`,
  est:`Según el retorno: Excelente = ${pc0(p.retornoMinProd*1.5)} o más. Bien = entre ${rm} (el mínimo que pediste) y ${pc0(p.retornoMinProd*1.5)}. Flojo = gana, pero menos de ${rm}. Pierde plata = precio abajo del mínimo sin perder.`}}
/* recalcula un producto con supuestos distintos (modo probar): no guarda nada */
function simular(f,precio,ov){const x=f.x,i=x.i,p={...x.p,...ov},pz=x.pz,tc=p.tc,cf=1+(+ov.costoPct||0),cU=i.costoU*cf,dU=i.desembolsoU+i.costoU*(cf-1);
  const cc=typeof costoCobro==='function'?costoCobro(p):x.cc,gv=cc.total+p.iibb+p.marketing+p.entrega+p.garantia+(+p.comisionVenta||0);
  const min=(cU+i.almacenajeU+(i.envioU||0))/(1-gv)*(1+p.iva)*tc*pz,sug=Math.ceil((p.retornoMinProd*dU/(1-p.ganancias)+cU+i.almacenajeU)/(1-gv)*(1+p.iva)*tc/1000)*1000*pz;
  if(!(precio>0))return {min,sug};const V=precio/pz/(1+p.iva)/tc,antes=V-cU-V*gv-i.almacenajeU,neto=antes-Math.max(0,antes)*p.ganancias,ret=dU>0?neto/dU:null;
  return {min,sug,neto:neto*tc*pz,margen:V>0?neto/V:null,ret,anual:ret!=null&&+p.meses>0?ret*12/p.meses:null,estado:MG.estado(neto,ret,p.retornoMinProd)}}
let STP={};
async function cargarST(){const {data}=await sb.from('settings').select('key,value');STP=Object.fromEntries((data||[]).map(x=>[x.key,+x.value]))}
const reglas=()=>({tr:STP.desc_transf??0.15,pro:STP.regla_prof??0.10,may:STP.regla_may??0.20});

function fila(p){const x=MG.R[p.id],L=+p.precio_lista||0,c=L>0?MG.cuentas(p.id,L,{medio:'mix'}):null;if(!x)return null;
  const meses=+(x.p.meses||0),anual=c&&c.ret!=null&&meses>0?c.ret*12/meses:null;
  const cont=(+x.i.precioARS||0)*x.pz;
  return {p,x,c,L,costo:x.i.costoU*x.p.tc*x.pz,min:x.min,sug:x.sug,cont,dif:L&&cont?L/cont-1:null,anual,vsSug:L&&x.sug?L/x.sug-1:null}}
const difHTML=(d,L,cont)=>d==null?'—':Math.abs(d)<0.005?'<span class="hint">igual</span>':`<span class="prd ${d>0?'up':'dn'}">${d>0?'▲ +':'▼ '}${pctTxt(d)}</span><div class="hint">${d>0?'+':'−'}${ars(Math.abs(L-cont))}</div>`;

async function vista(){const m=$('#m');m.querySelector('.prv-w')?.remove();const w=document.createElement('div');w.className='prv-w';w.innerHTML='<p class="hint">Calculando…</p>';
  const ocultar=()=>[...m.children].forEach(ch=>{if(!ch.classList.contains('prv-t')&&!ch.classList.contains('prv-w'))ch.style.display='none'});ocultar();m.appendChild(w);setTimeout(ocultar,400);setTimeout(ocultar,1500);
  await Promise.all([MG.cargar(),cargarST()]);if(PRVIEW!=='precios'||!w.isConnected)return;
  const lista=prods.filter(p=>(PRODF==='nacional')===(p.linea==='Nacional'));
  const F=lista.map(fila).filter(Boolean),sin=lista.filter(p=>!MG.R[p.id]);
  const conP=F.filter(f=>f.c),bad=conP.filter(f=>f.c.estado==='bad'),bajo=conP.filter(f=>f.L<f.sug),mg=conP.length?conP.reduce((a,f)=>a+(f.c.margen||0),0)/conP.length:null;
  const R=reglas(),T=tips(F[0]?F[0].x.p:{});
  w.innerHTML=`${UI.kpis([['Productos con precio',`${conP.length} de ${F.length}`,'','--c-ventas'],['Margen promedio',pctTxt(mg),'te queda limpio de cada venta sin IVA','--c-ventas'],['Pierden plata',bad.length,bad.length?'precio debajo del mínimo':'ninguno','--c-impuestos'],['Debajo del sugerido',bajo.length,'dejan menos del retorno buscado','--c-gastos']])}
   <section class="bx" style="--cc:var(--c-ventas)"><header class="bx-h"><i></i><h3>Precio y ganancia por producto</h3><span class="hint">con todos los costos · pasá por los <b>?</b> para ver de dónde sale cada número · tocá un producto para ver la cuenta completa</span></header>
   <div class="wrap"><table class="prv"><thead><tr><th></th><th>Producto</th><th class="n">Costo puesto ${Q(T.costo)}</th><th class="n">Mínimo sin perder ${Q(T.min)}</th><th class="n">Sugerido ${Q(T.sug)}</th><th class="n">Precio del contenedor ${Q(T.cont)}</th><th class="n">Precio de lista ${Q(T.lista)}</th><th class="n">Diferencia ${Q(T.dif)}</th><th class="n">Contra el sugerido ${Q(T.vsSug)}</th><th class="n">Ganancia por venta ${Q(T.gan)}</th><th class="n">Margen ${Q(T.margen)}</th><th class="n">Retorno ${Q(T.ret)}</th><th>Estado ${Q(T.est)}</th><th></th></tr></thead><tbody>
   ${F.map(f=>`<tr data-prv="${esc(f.p.id)}"><td><img src="${esc(src(f.p.img))}" alt=""></td><td><b>${esc(f.p.tipo+' '+f.p.nombre)}</b><div class="hint">${esc(f.x.pe)}${f.x.pz>1?` · caja de ${f.x.pz}`:''}</div></td>
    <td class="n">${ars(f.costo)}</td><td class="n">${ars(f.min)}</td><td class="n"><b>${ars(f.sug)}</b></td><td class="n">${f.cont?ars(f.cont):'—'}</td>
    <td class="n"><input class="num prl" data-prl="${esc(f.p.id)}" value="${f.L?Math.round(f.L).toLocaleString('es-AR'):''}" placeholder="sin precio" inputmode="numeric" title="Escribí el precio nuevo y tocá Enter"></td>
    <td class="n">${difHTML(f.dif,f.L,f.cont)}</td>
    <td class="n">${f.vsSug==null?'—':`<span class="${f.vsSug<0?'neg':'pos'}">${f.vsSug>=0?'+':''}${pctTxt(f.vsSug)}</span>`}</td>
    <td class="n">${f.c?`<b class="${f.c.neto<0?'neg':''}">${ars(f.c.neto)}</b>`:'—'}</td><td class="n">${f.c?pctTxt(f.c.margen):'—'}</td>
    <td class="n">${f.c&&f.c.ret!=null?`${pctTxt(f.c.ret)}${f.anual!=null?`<div class="hint">${pctTxt(f.anual)} por año</div>`:''}`:'—'}</td><td>${f.c?pill(f.c.estado):'—'}</td>
    <td><button class="btn prb" data-prb="${esc(f.p.id)}" title="Probar cambios en este producto sin guardar nada">Probar</button></td></tr>`).join('')||'<tr><td></td><td colspan="13" class="hint">No hay productos con costo cargado.</td></tr>'}
   </tbody></table></div>
   <div class="bx-b" style="border-top:1px solid #f0efeb"><ul class="bx-ul">
    <li><b>Todo sale de los costos proyectados</b> del contenedor y de los supuestos de Reglas de precio (cobro, marketing, envío, etc.). Ningún número usa el precio de lista entero: siempre se descuenta lo que cuesta cobrar (${esc(F[0]?mixTxt(F[0].x.p):'')}).</li>
    <li><b>Precio de lista</b>: lo cambiás en la columna y tocás Enter. Se guarda y cambia en Productos y en la tienda.</li>
    <li><b>Probar</b>: abre el producto para mover el precio, los gastos o la mezcla de pagos y ver en vivo cómo cambia la ganancia. No guarda nada salvo que toques "Guardar este precio".</li></ul></div></section>
   ${sin.length?`<p class="hint">Sin costo (no vienen en ningún contenedor): ${sin.map(p=>esc(p.tipo+' '+p.nombre)).join(', ')}.</p>`:''}`;
  const find=id=>F.find(f=>f.p.id===id);
  w.querySelectorAll('tr[data-prv]').forEach(tr=>tr.onclick=e=>{if(e.target.closest('img,input,button,.qm'))return;detalle(find(tr.dataset.prv))});
  w.querySelectorAll('[data-prb]').forEach(b=>b.onclick=()=>probar(find(b.dataset.prb)));
  w.querySelectorAll('[data-prl]').forEach(inp=>{inp.onkeydown=e=>{if(e.key==='Enter')inp.blur()};inp.onchange=()=>guardarPrecio(find(inp.dataset.prl),+String(inp.value).replace(/\D/g,'')||0)})}

/* guarda el precio de lista: es el mismo dato que usan Productos y la tienda */
async function guardarPrecio(f,v){if(!f)return;if(!(v>0))return toast('Poné un precio mayor a 0');if(v===Math.round(f.L))return;
  const {error}=await sb.from('products').update({precio_lista:v}).eq('id',f.p.id);if(error)return toast('No se pudo guardar el precio');
  f.p.precio_lista=v;toast(v<f.min?`Guardado, pero queda abajo del mínimo sin perder (${ars(f.min)}): la tienda lo oculta`:`Precio guardado: ${ars(v)} (también en Productos y en la tienda)`);if(PRVIEW==='precios')vista()}

/* modo probar: un producto, todo en vivo, sin guardar */
function probar(f){if(!f)return;const p0=f.x.p,L0=f.L||Math.round(f.sug);
  const S=[['precio','Precio de lista','$',L0,null],['descTransf','Descuento por transferencia','%',p0.descTransf,[0,0.3]],['mixTransf','Cuántos pagan por transferencia','%',p0.mixTransf,[0,1]],['marketing','Marketing (anuncios)','%',p0.marketing,[0,0.15]],['entrega','Envío al cliente','%',p0.entrega,[0,0.1]],['garantia','Garantía y roturas','%',p0.garantia,[0,0.06]],['costoPct','Costo del producto (si llega distinto)','%±',0,[-0.3,0.3]]];
  const d=document.createElement('dialog');d.style.maxWidth='900px';d.style.width='96vw';document.body.appendChild(d);
  d.innerHTML=`<div class="dh"><h2>Probar · ${esc(f.p.tipo+' '+f.p.nombre)}</h2><button class="btn" data-x>Cerrar</button></div><div class="db">
   <p class="hint" style="margin:0 0 12px">Mové lo que quieras y mirá cómo cambia. <b>No se guarda nada</b>: los gastos (marketing, envío…) son de todo el negocio y se cambian en Reglas de precio. Acá solo podés guardar el precio de este producto.</p>
   <div class="g2c"><div class="prs-c">${S.map(([k,t,u,v,r])=>u==='$'?`<label class="prs-r"><span>${t}</span><span>$ <input class="num" data-s="${k}" value="${Math.round(v).toLocaleString('es-AR')}" inputmode="numeric" style="width:130px"></span></label>`:
     `<label class="prs-r"><span>${t} <b data-o="${k}"></b></span><input type="range" data-s="${k}" min="${r[0]}" max="${r[1]}" step="0.005" value="${v}"></label>`).join('')}
     <button class="lnk" data-rs style="margin-top:6px">Volver a como está hoy</button></div>
   <div><div id="prout"></div></div></div></div>`;
  const cerrar=()=>{d.close();d.remove()};d.querySelector('[data-x]').onclick=cerrar;d.showModal();
  const g=k=>d.querySelector(`[data-s="${k}"]`),hoy=simular(f,L0,{});
  const fila=(t,a,b,fmt,mejor)=>{const dd=b-a,cl=Math.abs(dd)<1e-9?'':(dd>0)===(mejor!==false)?'pos':'neg';return `<tr><td>${t}</td><td class="n">${fmt(a)}</td><td class="n"><b class="${cl}">${fmt(b)}</b></td></tr>`};
  const go=()=>{const ov={},pr=+String(g('precio').value).replace(/\D/g,'')||0;S.forEach(([k,,u])=>{if(u!=='$'){ov[k]=+g(k).value;const o=d.querySelector(`[data-o="${k}"]`);o.textContent=(u==='%±'&&ov[k]>0?'+':'')+(ov[k]*100).toFixed(1).replace('.0','').replace('.',',')+'%'}});
    const s=simular(f,pr,ov),pct=v=>v==null?'—':pctTxt(v);
    d.querySelector('#prout').innerHTML=`<table class="nosort"><thead><tr><th></th><th class="n">Hoy</th><th class="n">Probando</th></tr></thead><tbody>
     ${fila('Precio de lista',L0,pr,ars)}${fila('Mínimo sin perder',hoy.min,s.min,ars,false)}${fila('Sugerido',hoy.sug,s.sug,ars,false)}
     ${fila('Te queda por venta',hoy.neto,s.neto??0,ars)}${fila('Margen',hoy.margen,s.margen,pct)}${fila('Retorno',hoy.ret,s.ret,pct)}${fila('Retorno por año',hoy.anual,s.anual,pct)}
     <tr><td>Estado</td><td class="n">${pill(hoy.estado)}</td><td class="n">${s.estado?pill(s.estado):'—'}</td></tr></tbody></table>
     ${pr&&pr<s.min?'<p class="neg" style="margin:8px 0 0">Con este precio pierde plata y la tienda lo ocultaría.</p>':''}
     ${pr&&pr!==Math.round(f.L||0)?`<div class="bar" style="margin-top:12px"><span class="hint">Solo se guarda el precio. Lo demás es una prueba.</span><span class="sp"></span><button class="btn dk" data-gp>Guardar este precio</button></div>`:''}`;
    const gp=d.querySelector('[data-gp]');if(gp)gp.onclick=async()=>{await guardarPrecio(f,pr);cerrar()}};
  d.querySelectorAll('[data-s]').forEach(i=>i.oninput=go);
  d.querySelector('[data-rs]').onclick=()=>{S.forEach(([k,,u,v])=>{g(k).value=u==='$'?Math.round(v).toLocaleString('es-AR'):v});go()};go()}

/* globito de los signos de pregunta (uno solo, flotante, para que no lo corte la tabla) */
(function(){let tip=null;const show=q=>{if(!tip){tip=document.createElement('div');tip.className='qtip';document.body.appendChild(tip)}tip.textContent=q.dataset.tip;tip.style.display='block';
  const r=q.getBoundingClientRect(),w=Math.min(340,innerWidth-24);tip.style.width=w+'px';let x=r.left+r.width/2-w/2;x=Math.max(12,Math.min(x,innerWidth-w-12));tip.style.left=x+'px';
  const h=tip.offsetHeight;tip.style.top=(r.bottom+8+h>innerHeight?r.top-h-8:r.bottom+8)+'px'},hide=()=>{if(tip)tip.style.display='none'};
  document.addEventListener('mouseover',e=>{const q=e.target.closest&&e.target.closest('.qm');q?show(q):hide()});
  document.addEventListener('click',e=>{const q=e.target.closest&&e.target.closest('.qm');if(q){e.stopPropagation();e.preventDefault();show(q)}else hide()},true);
  addEventListener('scroll',hide,true)})();

/* detalle de un producto: de dónde sale el sugerido, por medio de pago, por canal, cuenta completa y simulador */
function detalle(f){if(!f)return;const R=reglas(),L=f.L,x=f.x;
  /* ojo: con medio 'transf' la cuenta ya descuenta el % de transferencia: se le pasa el precio SIN ese descuento (base) y se muestra el que paga */
  const caso=(t,precio,o,base)=>{const b=base??precio,c=b>0?MG.cuentas(f.p.id,b,o):null;return {t,precio,c}};
  const medios=L?[caso('Tarjeta en 1 pago',L,{medio:'mp'}),caso(`Transferencia (−${Math.round(R.tr*100)}%)`,L*(1-R.tr),{medio:'transf'},L),caso('3 cuotas sin interés',L,{medio:'cuotas'}),caso('Mezcla de siempre',L,{medio:'mix'})]:[];
  const canales=L?[caso('Público',L,{medio:'mix'}),caso(`Profesional (−${Math.round(R.pro*100)}%)`,L*(1-R.pro),{medio:'mix'}),caso(`Mayorista (−${Math.round(R.may*100)}% sobre transferencia)`,L*(1-R.tr)*(1-R.may),{medio:'transf',mkt:false},L*(1-R.may))]:[];
  const tabla=(T,arr)=>`<h4 class="bx-t">${T}</h4><div class="wrap"><table class="nosort"><thead><tr><th></th><th class="n">Paga</th><th class="n">Te queda</th><th class="n">Margen</th><th class="n">Retorno</th></tr></thead><tbody>${arr.map(a=>`<tr><td>${a.t}</td><td class="n">${ars(a.precio)}</td><td class="n"><b class="${a.c&&a.c.neto<0?'neg':''}">${a.c?ars(a.c.neto):'—'}</b></td><td class="n">${a.c?pctTxt(a.c.margen):'—'}</td><td class="n">${a.c?pctTxt(a.c.ret):'—'}</td></tr>`).join('')}</tbody></table></div>`;
  const d=document.createElement('dialog');d.style.maxWidth='980px';d.style.width='96vw';document.body.appendChild(d);
  d.innerHTML=`<div class="dh"><h2>${esc(f.p.tipo+' '+f.p.nombre)} · precio</h2><button class="btn" data-x>Cerrar</button></div><div class="db">
   ${UI.kpis([['Precio de lista',L?ars(L):'sin precio','','--c-ventas'],['Sugerido',ars(f.sug),f.vsSug==null?'':`tu precio está ${f.vsSug>=0?'+':''}${pctTxt(f.vsSug)}`,'--c-ventas'],['Mínimo sin perder',ars(f.min),'','--c-impuestos'],['Precio en el contenedor',f.cont?ars(f.cont):'—',esc(x.pe),'--c-producto']])}
   <div class="g2c"><div>
     <h4 class="bx-t">De dónde sale el sugerido</h4><div class="l100">
      <div class="r100"><i style="background:var(--c-producto)"></i><span>Costo puesto en el depósito</span><b>${ars(f.costo)}</b></div>
      <div class="r100"><i style="background:#9aa3ad"></i><span>+ lo que cuesta cada venta (cobro, IIBB, marketing, envío, garantía) y el depósito</span><b>${ars(f.min/(1+x.p.iva)-f.costo)}</b></div>
      <div class="r100"><i style="background:var(--c-impuestos)"></i><span>+ IVA (${Math.round(x.p.iva*100)}%)</span><b>${ars(f.min-f.min/(1+x.p.iva))}</b></div>
      <div class="r100 tot"><i style="background:#0e0e0f"></i><span>= Mínimo sin perder</span><b>${ars(f.min)}</b></div>
      <div class="r100"><i style="background:var(--c-stock)"></i><span>+ retorno mínimo de ${pctTxt(x.p.retornoMinProd)} sobre la plata puesta (y su impuesto)</span><b>${ars(f.sug-f.min)}</b></div>
      <div class="r100 tot"><i style="background:var(--c-ventas)"></i><span>= Sugerido (redondeado)</span><b>${ars(f.sug)}</b></div></div>
     <div class="eq-sim"><label>Probá otro precio: $ <input class="num" id="prs" style="width:140px" value="${L?Math.round(L).toLocaleString('es-AR'):Math.round(f.sug).toLocaleString('es-AR')}" inputmode="numeric"></label><div id="prr" style="margin-top:8px"></div></div>
   </div><div>${L?tabla('Según cómo paga',medios)+'<div style="height:14px"></div>'+tabla('Según quién compra',canales):'<p class="hint">Ponele precio de lista para ver cuánto deja.</p>'}</div></div>
   <details class="bx-more"${L?'':' open'}><summary>Ver la cuenta completa (con el precio de lista)</summary>${MG.cuentasHTML(f.c)}</details></div>`;
  d.querySelector('[data-x]').onclick=()=>{d.close();d.remove()};d.showModal();
  const inp=d.querySelector('#prs'),out=d.querySelector('#prr'),go=()=>{const v=+String(inp.value).replace(/\D/g,'')||0,c=v?MG.cuentas(f.p.id,v,{medio:'mix'}):null;
    out.innerHTML=c?UI.kpis([['Te queda por venta',`<span class="${c.neto<0?'neg':''}">${ars(c.neto)}</span>`,'','--c-stock'],['Margen',pctTxt(c.margen),'','--c-stock'],['Retorno',pctTxt(c.ret),c.ret!=null&&+x.p.meses>0?pctTxt(c.ret*12/x.p.meses)+' por año':'','--c-stock']]).replace('class="kq"','class="kq kq3"')+(v<f.min?'<p class="neg" style="margin:6px 0 0">Abajo del mínimo: pierde plata y la tienda lo oculta.</p>':''):''};inp.oninput=go;go()}

/* la pestaña dentro de Lista de productos */
if(typeof drawProds==='function'){const _p=drawProds;drawProds=function(){const r=_p.apply(this,arguments);const m=$('#m');if(!m||!['productos','nacionales'].includes(tab))return r;
  m.insertAdjacentHTML('afterbegin',`<div class="prv-t dk-tabs" style="max-width:420px;margin:0 0 14px"><button data-prv-v="lista" class="${PRVIEW==='lista'?'on':''}">Productos</button><button data-prv-v="precios" class="${PRVIEW==='precios'?'on':''}">Precios y ganancia</button></div>`);
  m.querySelectorAll('[data-prv-v]').forEach(b=>b.onclick=()=>{PRVIEW=b.dataset.prvV;drawProds()});
  if(PRVIEW==='precios')vista();return r}}
const st=document.createElement('style');st.textContent='table.prv tbody tr{cursor:pointer}table.prv tbody tr:hover td{background:#fafaf8}'
 +'.qm{display:inline-grid;place-items:center;width:15px;height:15px;border:1.3px solid #9d9d9a;border-radius:50%;font:600 10px/1 var(--f);font-style:normal;color:#77756f;cursor:help;vertical-align:1px;margin-left:3px;text-transform:none}.qm:hover,.qm:focus{border-color:#141414;color:#141414;outline:0}'
 +'.qtip{position:fixed;z-index:9999;display:none;background:#141414;color:#fff;font:400 12.5px/1.45 var(--f);padding:10px 12px;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.2);text-transform:none;letter-spacing:0;pointer-events:none}'
 +'.prd{font-weight:600;white-space:nowrap}.prd.up{color:#0d7a3a}.prd.dn{color:#c0392b}'
 +'table.prv input.prl{width:118px;text-align:right;font-weight:600;padding:5px 8px}table.prv .prb{padding:5px 12px;white-space:nowrap}'
 +'.prs-r{display:flex;flex-direction:column;gap:4px;margin:0 0 12px;text-transform:none;letter-spacing:0;font-size:13px}.prs-r>span:first-child{display:flex;justify-content:space-between}.prs-r input[type=range]{width:100%}';document.head.appendChild(st);
})();
