/* ---------- Lista de productos → "Precios y ganancia" (pricing) ----------
   Por producto: costo puesto en el depósito, mínimo sin perder, sugerido (de dónde sale), precio del contenedor,
   precio de lista actual, ganancia y margen con todos los costos, retorno sobre la plata puesta (y por año),
   y al abrirlo: cuánto deja según cómo paga (tarjeta, transferencia, cuotas) y según quién compra (público, profesional, mayorista),
   la cuenta completa y un simulador de precio. Usa MG (margen.js) = las mismas cuentas que Reglas de precio. ---------- */
let PRVIEW='lista';
(function(){
const pctTxt=v=>v==null||!isFinite(v)?'—':(v*100).toFixed(1).replace('.',',')+'%';
const pill=e=>e==='bad'?'<span class="dk-pill" style="background:#fde2df;color:#8d2219">Pierde plata</span>':e==='warn'?'<span class="dk-pill dk-pe">Deja poco</span>':'<span class="dk-pill dk-ok">Bien</span>';
let STP={};
async function cargarST(){const {data}=await sb.from('settings').select('key,value');STP=Object.fromEntries((data||[]).map(x=>[x.key,+x.value]))}
const reglas=()=>({tr:STP.desc_transf??0.15,pro:STP.regla_prof??0.10,may:STP.regla_may??0.20});

function fila(p){const x=MG.R[p.id],L=+p.precio_lista||0,c=L>0?MG.cuentas(p.id,L,{medio:'mix'}):null;if(!x)return null;
  const meses=+(x.p.meses||0),anual=c&&c.ret!=null&&meses>0?c.ret*12/meses:null;
  return {p,x,c,L,costo:x.i.costoU*x.p.tc*x.pz,min:x.min,sug:x.sug,cont:(+x.i.precioARS||0)*x.pz,anual,vsSug:L&&x.sug?L/x.sug-1:null}}

async function vista(){const m=$('#m');m.querySelector('.prv-w')?.remove();const w=document.createElement('div');w.className='prv-w';w.innerHTML='<p class="hint">Calculando…</p>';
  const ocultar=()=>[...m.children].forEach(ch=>{if(!ch.classList.contains('prv-t')&&!ch.classList.contains('prv-w'))ch.style.display='none'});ocultar();m.appendChild(w);setTimeout(ocultar,400);setTimeout(ocultar,1500);
  await Promise.all([MG.cargar(),cargarST()]);if(PRVIEW!=='precios'||!w.isConnected)return;
  const lista=prods.filter(p=>(PRODF==='nacional')===(p.linea==='Nacional'));
  const F=lista.map(fila).filter(Boolean),sin=lista.filter(p=>!MG.R[p.id]);
  const conP=F.filter(f=>f.c),bad=conP.filter(f=>f.c.estado==='bad'),bajo=conP.filter(f=>f.L<f.sug),mg=conP.length?conP.reduce((a,f)=>a+(f.c.margen||0),0)/conP.length:null;
  const R=reglas();
  w.innerHTML=`${UI.kpis([['Productos con precio',`${conP.length} de ${F.length}`,'','--c-ventas'],['Margen promedio',pctTxt(mg),'te queda limpio de cada venta sin IVA','--c-ventas'],['Pierden plata',bad.length,bad.length?'precio debajo del mínimo':'ninguno','--c-impuestos'],['Debajo del sugerido',bajo.length,'dejan menos del retorno buscado','--c-gastos']])}
   <section class="bx" style="--cc:var(--c-ventas)"><header class="bx-h"><i></i><h3>Precio y ganancia por producto</h3><span class="hint">con todos los costos · tocá un producto para ver la cuenta completa</span></header>
   <div class="wrap"><table class="prv"><thead><tr><th></th><th>Producto</th><th class="n">Costo puesto</th><th class="n">Mínimo sin perder</th><th class="n">Sugerido</th><th class="n">Precio del contenedor</th><th class="n">Precio de lista</th><th class="n">Contra el sugerido</th><th class="n">Ganancia por venta</th><th class="n">Margen</th><th class="n">Retorno</th><th>Estado</th></tr></thead><tbody>
   ${F.map(f=>`<tr data-prv="${esc(f.p.id)}"><td><img src="${esc(src(f.p.img))}" alt=""></td><td><b>${esc(f.p.tipo+' '+f.p.nombre)}</b><div class="hint">${esc(f.x.pe)}${f.x.pz>1?` · caja de ${f.x.pz}`:''}</div></td>
    <td class="n">${ars(f.costo)}</td><td class="n">${ars(f.min)}</td><td class="n"><b>${ars(f.sug)}</b></td><td class="n">${f.cont?ars(f.cont):'—'}</td><td class="n"><b>${f.L?ars(f.L):'sin precio'}</b></td>
    <td class="n">${f.vsSug==null?'—':`<span class="${f.vsSug<0?'neg':'pos'}">${f.vsSug>=0?'+':''}${pctTxt(f.vsSug)}</span>`}</td>
    <td class="n">${f.c?`<b class="${f.c.neto<0?'neg':''}">${ars(f.c.neto)}</b>`:'—'}</td><td class="n">${f.c?pctTxt(f.c.margen):'—'}</td>
    <td class="n">${f.c&&f.c.ret!=null?`${pctTxt(f.c.ret)}${f.anual!=null?`<div class="hint">${pctTxt(f.anual)} por año</div>`:''}`:'—'}</td><td>${f.c?pill(f.c.estado):'—'}</td></tr>`).join('')||'<tr><td></td><td colspan="11" class="hint">No hay productos con costo cargado.</td></tr>'}
   </tbody></table></div>
   <div class="bx-b" style="border-top:1px solid #f0efeb"><ul class="bx-ul">
    <li><b>Costo puesto</b>: fábrica + flete + seguro + aduana + impuestos de importación, ya en el depósito.</li>
    <li><b>Mínimo sin perder</b>: el precio con el que no ganás ni perdés, pagando todo (cobro, Ingresos Brutos, marketing, envío, garantía, depósito).</li>
    <li><b>Sugerido</b>: el que además deja el retorno mínimo que pediste sobre la plata puesta (${pctTxt(conP[0]?.x.p.retornoMinProd??F[0]?.x.p.retornoMinProd)} por producto).</li>
    <li><b>Ganancia y margen</b>: con la mezcla de pagos de siempre (transferencia ${Math.round(R.tr*100)}% off, tarjeta y cuotas), después de Ganancias.</li></ul></div></section>
   ${sin.length?`<p class="hint">Sin costo (no vienen en ningún contenedor): ${sin.map(p=>esc(p.tipo+' '+p.nombre)).join(', ')}.</p>`:''}`;
  w.querySelectorAll('tr[data-prv]').forEach(tr=>tr.onclick=e=>{if(e.target.closest('img'))return;detalle(F.find(f=>f.p.id===tr.dataset.prv))})}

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
const st=document.createElement('style');st.textContent='table.prv tbody tr{cursor:pointer}table.prv tbody tr:hover td{background:#fafaf8}';document.head.appendChild(st);
})();
