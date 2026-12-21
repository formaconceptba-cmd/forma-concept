/* ---------- Para cargar → Precios y promociones → Reglas de precio y cuotas: arriba "Cobros y cuotas" ----------
   Un solo lugar para todo lo que cuesta cobrar (Nave, con Mercado Pago de respaldo):
   · las comisiones (editables, se guardan en eco_param.par, las usa el contenedor, el margen de cada producto y los tableros);
   · las cuotas sin interés (3 siempre; 6 desde un monto) y el Plan Simple;
   · cómo te pagan los clientes (mezcla), que define el costo promedio de cobrar;
   · el impacto en el contenedor: costo de cobrar y resultado con estas tarifas contra Mercado Pago.
   Además, las reglas de precio (profesional y mayorista) explicadas con un ejemplo real. ---------- */
(function(){
const NAVE={comDebito:0.008,comChk:0.018,com3Cuotas:0.0576,com6Cuotas:0.099,diasAcredTarjeta:10};
const MPV={comDebito:0.0156,comChk:0.0156,com3Cuotas:0.1049,com6Cuotas:0.1869,diasAcredTarjeta:35};
const p2=v=>v==null||!isFinite(v)?'—':(v*100).toFixed(2).replace('.',',').replace(/,?0+$/,'')+'%';
const num=s=>{const t=String(s??'').trim();if(!t)return null;const v=+t.replace('%','').replace(/\./g,'').replace(',','.');return isFinite(v)?v:null};
async function guardarPar(o){Object.assign(ECO.par,o);const {error}=await sb.from('eco_param').upsert({id:1,par:ECO.par,aranceles:ECO.ar,updated_at:new Date().toISOString()});if(typeof MG!=='undefined')MG.ok=false;return !error}
async function setS(k,v,n){ST[k]=v;const {error}=await sb.from('settings').upsert({key:k,value:v,nota:n});return !error}
async function ctS(k,v){const {error}=await sb.from('config_tienda').upsert({key:k,value:String(v??'')});return !error}

function html(CT){const P=ECO.par,cc=costoCobro(P),f=1+(P.iva||0.21),six=+ST.cuotas_promo_desde>0&&+ST.cuotas_promo_n>=6,proc=CT.pago_proc||'mp';
  const pe=(ECO.ped||[]).filter(x=>x.estado!=='cerrado').sort((a,b)=>b.id-a.id)[0];
  let imp='';if(pe){try{const a=ecoCalc(pe,{...pick(P)}),b=ecoCalc(pe,{...MPV});imp=`<div class="cb-imp"><b>${esc(pe.nombre)}</b> · costo de cobrar <b>${eU(-a.g.cobro)}</b> <span class="hint">(con Mercado Pago ${eU(-b.g.cobro)})</span> · resultado <b>${eU(a.resultado)}</b> <span class="hint">(con Mercado Pago ${eU(b.resultado)})</span> · <b class="pos">${eU(a.resultado-b.resultado)} más</b></div>`}catch(e){console.warn(e)}}
  const fila=(k,t,sub,dias,extra)=>`<tr><td><b>${t}</b><div class="hint">${sub}</div></td><td class="n"><input class="num" data-cb="${k}" value="${P[k]!=null?String(+(P[k]*100).toFixed(2)).replace('.',','):''}" style="width:64px" inputmode="decimal"> %</td><td class="n">${extra?p2(P.comChk+(+P[k]||0)):p2(+P[k]||0)}</td><td class="n hint">${extra?p2(MPV.comChk+(+MPV[k])):p2(MPV[k])}</td><td class="hint">${dias}</td></tr>`;
  const mx=(k,t)=>`<label class="cb-mx">${t} <input class="num" data-mx="${k}" value="${Math.round((+P[k]||0)*100)}" style="width:52px" inputmode="numeric"> %</label>`;
  return `<div class="card pad" id="cbx" style="margin-bottom:14px">
  <div class="bar" style="margin:0 0 6px"><div><h4 style="margin:0">Cobros y cuotas</h4><p class="hint" style="margin:4px 0 0;max-width:760px">Lo que te cuesta cobrar cada venta. Estos números los usan el contenedor, el margen de cada producto, el precio sugerido y los tableros. Todos son % sobre lo que paga el cliente, <b>más IVA</b> (el IVA de la comisión es crédito fiscal: no es costo).</p></div><span class="sp"></span>
   <button class="btn" id="cbnave">Usar las tarifas de Nave (1/12/2026)</button></div>
  <div class="rw"><span><b>Con quién cobrás</b><div class="hint">${proc==='nave'?'Nave (Banco Galicia). Si Nave falla, cobra Mercado Pago.':'Hoy cobra Mercado Pago. Pasá a Nave cuando tengas la cuenta del Galicia y las claves cargadas (Configuración → Conexiones).'}</div></span>
   <span><select id="cbproc"><option value="mp" ${proc!=='nave'?'selected':''}>Mercado Pago</option><option value="nave" ${proc==='nave'?'selected':''}>Nave (Galicia)</option></select></span></div>
  <div class="wrap" style="margin-top:6px"><table class="nosort"><thead><tr><th>Medio</th><th class="n">Comisión</th><th class="n">Total que te cobran</th><th class="n">Mercado Pago</th><th>Te acreditan</th></tr></thead><tbody>
   ${fila('comDebito','Débito y dinero en cuenta','QR, MODO, billeteras, apps de bancos','al instante o en 1 día hábil')}
   ${fila('comChk','Tarjeta de crédito en 1 pago','','8 días hábiles (hasta 18 según la categoría en ARCA)')}
   ${fila('com3Cuotas','3 cuotas sin interés','costo extra que pagás vos, encima del 1 pago','7 días hábiles',1)}
   ${fila('com6Cuotas','6 cuotas sin interés','costo extra; solo en compras grandes','7 días hábiles',1)}
   <tr><td><b>Naranja X y AMEX</b><div class="hint">siempre al instante</div></td><td class="n hint">5,8 %</td><td class="n hint">5,8%</td><td></td><td class="hint">al instante</td></tr>
   <tr><td><b>Tarjetas del exterior</b></td><td class="n hint">3,8 %</td><td class="n hint">3,8%</td><td></td><td></td></tr>
  </tbody></table></div>
  <h4 class="bx-t" style="margin-top:14px">Cuotas sin interés</h4>
  <div class="rw"><span><b>3 cuotas sin interés</b><div class="hint">En todas las compras. Cuestan ${p2(cc.cuotas/f)} de lo que paga el cliente.</div></span><span><input type="checkbox" id="cb3" ${+(ST.cuotas_sin_interes??3)>=3?'checked':''} style="width:auto"></span></div>
  <div class="rw"><span><b>6 cuotas sin interés en compras grandes</b><div class="hint">Desde el monto del carrito (con IVA). Cuestan ${p2(cc.cuotas6/f)}. Ojo: Nave no deja limitar las cuotas por compra desde la web; hay que pedirles que lo configuren así.</div></span>
   <span style="white-space:nowrap"><input type="checkbox" id="cb6" ${six?'checked':''} style="width:auto"> desde $ <input class="num" id="cb6d" style="width:110px" value="${ST.cuotas_promo_desde?Math.round(ST.cuotas_promo_desde).toLocaleString('es-AR'):'2.000.000'}" inputmode="numeric"></span></div>
  <div class="rw"><span><b>12 cuotas sin interés en compras grandes</b><div class="hint">Desde el monto del carrito (con IVA). Costo extra estimado ${p2(+P.com12Cuotas||0.18)} + IVA (editable abajo). Hay que pedirle a Nave que lo active.</div></span>
   <span style="white-space:nowrap"><input type="checkbox" id="cb12" ${+ST.cuotas_promo2_ok===1&&+ST.cuotas_promo2_n>=12?'checked':''} style="width:auto"> desde $ <input class="num" id="cb12d" style="width:110px" value="${ST.cuotas_promo2_desde?Math.round(ST.cuotas_promo2_desde).toLocaleString('es-AR'):'3.000.000'}" inputmode="numeric"></span></div>
  <div class="rw"><span><b>Cuotas con interés (Plan Simple)</b><div class="hint">El interés lo paga el cliente y vos solo el 1,8%. Necesita el certificado MiPyME: queda apagado hasta tenerlo.</div></span><span><input type="checkbox" disabled style="width:auto"> <span class="hint">apagado</span></span></div>
  <div class="rw"><span><b>Transferencia</b><div class="hint">${CT.tr_on==='1'?`Escalonada: ${CT.tr1_pct}% desde ${ars(+CT.tr1_desde)} y ${CT.tr2_pct}% desde ${ars(+CT.tr2_desde)}.`:`${p2(ST.desc_transf??0.15)} fijo.`} Se cambia en Promociones y códigos.</div></span><span></span></div>
  <h4 class="bx-t" style="margin-top:14px">Cómo te pagan los clientes</h4>
  <p class="hint" style="margin:0 0 6px">Tu estimación de qué parte de las ventas entra por cada medio. Con esto sale el costo promedio de cobrar que usan el contenedor y el precio sugerido. Lo que falta para 100% se cuenta en 3 cuotas.</p>
  <div class="bar" style="flex-wrap:wrap;gap:8px 16px">${mx('mixTransf','Transferencia')}${mx('mixDebito','Débito / dinero en cuenta')}${mx('mixUnPago','Tarjeta 1 pago')}${mx('mix6Cuotas','6 cuotas')}<span class="hint">3 cuotas: <b>${Math.round(cc.mixCuotas*100)}%</b></span>
   <label class="cb-mx">Descuento promedio por transferencia <input class="num" id="cbdt" value="${String(+((+P.descTransf||0)*100).toFixed(1)).replace('.',',')}" style="width:52px" inputmode="decimal"> %</label></div>
  <p class="hint" style="margin:4px 0 0">Con el escalonado (10% y 15%), poné el promedio que esperás según el tamaño de las compras. Ej.: la mitad de las transferencias con 10% y la otra mitad con 15% = 12,5%.</p>
  <div class="l100" style="margin-top:12px">
   ${[['Transferencia (el descuento)',cc.transf],['Débito / dinero en cuenta',cc.debito],['Tarjeta 1 pago',cc.unPago],['3 cuotas sin interés',cc.cuotas],['6 cuotas sin interés',cc.cuotas6]].map(([t,v])=>`<div class="r100"><i style="background:#9aa3ad"></i><span>${t}</span><b>$${(v*100).toFixed(2).replace('.',',')}</b></div>`).join('')}
   <div class="r100 tot"><i style="background:#0e0e0f"></i><span>Promedio con tu mezcla: de cada $100 vendidos (sin IVA), cobrar te cuesta</span><b>$${(cc.total*100).toFixed(2).replace('.',',')}</b></div></div>
  ${imp}${tabla12(P)}</div>`}
/* ¿qué productos aguantan 12 cuotas sin interés? Lo que te queda limpio de cada uno cobrando en 3, 6 y 12 cuotas (con todos los costos) */
function tabla12(P){if(typeof MG==='undefined'||typeof prods==='undefined')return '';const c6=+P.com6Cuotas||0.099,c12=+P.com12Cuotas||0.18;
  const L=prods.filter(p=>p.activo!==false&&+p.precio_lista>0).map(p=>{const pr=+p.precio_lista,a=MG.cuentas(p.id,pr,{medio:'cuotas'}),b=MG.cuentas(p.id,pr,{medio:'cuotasN',cuotasCosto:c6}),d=MG.cuentas(p.id,pr,{medio:'cuotasN',cuotasCosto:c12});return {p,pr,a,b,d}});
  const con=L.filter(x=>x.d).sort((x,y)=>(y.d.margen||0)-(x.d.margen||0)),sin=L.filter(x=>!x.d),ok=con.filter(x=>x.d.estado==='ok'||x.d.estado==='top').length;
  const ce=v=>v?`<span class="${v.neto<0?'neg':''}">${ars(v.neto)}</span>`:'—';
  return `<h4 class="bx-t" style="margin-top:18px">¿Qué productos aguantan 12 cuotas sin interés?</h4>
   <p class="hint" style="margin:0 0 8px;max-width:820px">Lo que te queda limpio por unidad (después de producto, cobro, impuestos, envío y Ganancias) si el cliente paga en 3, 6 o 12 cuotas, al precio de lista. Costo extra de 12 cuotas: <input class="num" data-cb="com12Cuotas" value="${String(+(c12*100).toFixed(2)).replace('.',',')}" style="width:60px" inputmode="decimal"> % + IVA <span class="hint">(estimado: pedile a Nave la tarifa real y cargala acá)</span>.
   Hoy <b>${ok} de ${con.length}</b> productos con costo cargado siguen bien en 12 cuotas.</p>
   <div class="wrap"><table class="nosort"><thead><tr><th>Producto</th><th class="n">Precio</th><th class="n">3 cuotas</th><th class="n">6 cuotas</th><th class="n">12 cuotas</th><th class="n">Margen 12</th><th>¿Lo aguanta?</th></tr></thead><tbody>
   ${con.map(({p,pr,a,b,d})=>`<tr><td>${esc((p.tipo||'')+' '+(p.nombre||p.id))}</td><td class="n">${ars(pr)}</td><td class="n">${ce(a)}</td><td class="n">${ce(b)}</td><td class="n">${ce(d)}</td><td class="n">${d.margen!=null?Math.round(d.margen*100)+'%':'—'}</td><td>${MG.estadoHTML(d.estado)}</td></tr>`).join('')}
   </tbody></table></div>${sin.length?`<p class="hint" style="margin:6px 0 0">Sin costo cargado (no se puede calcular): ${sin.map(x=>esc((x.p.tipo||'')+' '+(x.p.nombre||x.p.id))).join(', ')}.</p>`:''}`}
const pick=P=>({comDebito:P.comDebito,comChk:P.comChk,com3Cuotas:P.com3Cuotas,com6Cuotas:P.com6Cuotas,diasAcredTarjeta:P.diasAcredTarjeta});

/* reglas de precio, explicadas con un producto real */
function reglas(){const pr=prods.filter(p=>p.activo&&+p.precio_lista>0).sort((a,b)=>b.precio_lista-a.precio_lista)[Math.floor(prods.length/3)]||prods.find(p=>+p.precio_lista>0);
  const rp=ST.regla_prof??0.10,rm=ST.regla_may??0.20,tr=ST.desc_transf??0.15,L=pr?+pr.precio_lista:1000000;
  const pin=(id,v)=>`<input id="${id}" class="num" style="width:56px" value="${Math.round(v*100)}" inputmode="decimal"> %`;
  return `<div class="card pad" id="cbr" style="margin-bottom:14px"><h4 style="margin-top:0">Reglas de precio</h4>
   <p class="hint" style="margin:0 0 8px;max-width:760px">Cada producto tiene <b>un solo precio cargado a mano: el de lista</b> (Contenedores → Precios, o Productos para los nacionales). Estos % arman los demás precios solos, y cada venta guarda el precio y la regla de ese día.</p>
   <div class="rw"><span><b>Profesional</b> (arquitectos y decoradores aprobados)<div class="hint">Descuento sobre el precio público. Ej. ${esc(pr?pr.tipo+' '+pr.nombre:'un producto')}: ${ars(L)} → <b>${ars(L*(1-rp))}</b></div></span><span>${pin('cbrp',rp)}</span></div>
   <div class="rw"><span><b>Mayorista</b><div class="hint">Descuento sobre el precio público con transferencia (${p2(tr)} off). Ej.: ${ars(L)} → ${ars(L*(1-tr))} con transferencia → <b>${ars(L*(1-tr)*(1-rm))}</b></div></span><span>${pin('cbrm',rm)}</span></div>
   <p class="hint" style="margin:6px 0 0">Si un precio queda debajo del mínimo sin perder, la tabla de abajo lo marca en rojo.</p></div>`}

async function pintar(){const m=$('#m');if(tab!=='rent'||!m||m.querySelector('#cbx'))return;
  const old=[...m.querySelectorAll('.card.pad')].find(c=>/^Reglas/.test((c.querySelector('h4')||{}).textContent||''));const host=old?old.closest('.g2d')||old:m.querySelector('.bar');
  try{await ecoLoad()}catch(e){}try{if(typeof MG!=='undefined')await MG.cargar()}catch(e){}const {data}=await sb.from('config_tienda').select('key,value').in('key',['pago_proc','tr_on','tr1_desde','tr1_pct','tr2_desde','tr2_pct']);const CT=Object.fromEntries((data||[]).map(x=>[x.key,x.value]));
  if(tab!=='rent'||m.querySelector('#cbx'))return;
  const w=document.createElement('div');w.innerHTML=html(CT)+reglas();if(old){(old.closest('.g2d')||old).replaceWith(w)}else host.after(w);
  const re=()=>{w.remove();pintar()};
  w.querySelector('#cbnave').onclick=async()=>{if(!confirm('¿Poner las comisiones de Nave? 1 pago 1,8% · 3 cuotas +5,76% · 6 cuotas +9,90% · débito y dinero en cuenta 0,8% (todo + IVA).'))return;toast(await guardarPar({...NAVE})?'Listo: todo el panel ya calcula con Nave':'No se pudo guardar');re()};
  w.querySelectorAll('[data-cb]').forEach(i=>i.onchange=async()=>{const v=num(i.value);if(v==null||v<0||v>40)return toast('Poné el % (ej. 1,8)');toast(await guardarPar({[i.dataset.cb]:v/100})?'Guardado: se recalculó todo':'No se pudo guardar');re()});
  w.querySelectorAll('[data-mx]').forEach(i=>i.onchange=async()=>{const v=num(i.value);if(v==null||v<0||v>100)return toast('Poné un % entre 0 y 100');const o={...ECO.par,[i.dataset.mx]:v/100};if((+o.mixTransf||0)+(+o.mixDebito||0)+(+o.mixUnPago||0)+(+o.mix6Cuotas||0)>1.0001)return toast('La suma pasa de 100%');toast(await guardarPar({[i.dataset.mx]:v/100})?'Guardado':'No se pudo guardar');re()});
  w.querySelector('#cbdt').onchange=async e=>{const v=num(e.target.value);if(v==null||v<0||v>50)return toast('Poné el %');toast(await guardarPar({descTransf:v/100})?'Guardado':'No se pudo guardar');re()};
  w.querySelector('#cbproc').onchange=async e=>{const v=e.target.value;if(v==='nave'&&!confirm('¿Cobrar con Nave? Solo funciona si ya están cargadas las claves de Nave en Vercel. Si algo falla, cobra Mercado Pago.'))return re();toast(await ctS('pago_proc',v)?'Guardado':'No se pudo guardar');re()};
  w.querySelector('#cb3').onchange=async e=>{const v=e.target.checked?3:1;await setS('cuotas_sin_interes',v,'Cuotas sin interés');await ctS('cuotas_si',v);toast('Guardado');re()};
  const g6=async()=>{const on=w.querySelector('#cb6').checked,d=num(w.querySelector('#cb6d').value)||2000000;await setS('cuotas_promo_n',on?6:0,'Cuotas promo: cantidad sin interés');await setS('cuotas_promo_desde',d,'Cuotas promo: desde este monto');await setS('cuotas_promo_ok',on?1:0,'6 cuotas activadas');await setS('cuotas_promo_costo',+ECO.par.com6Cuotas||0.099,'Costo extra de 6 cuotas');
    await ctS('cuotas_promo_n',on?6:0);await ctS('cuotas_promo_desde',d);await ctS('cuotas_promo_ok',on?1:0);toast('Guardado: la tienda ya lo muestra');re()};
  w.querySelector('#cb6').onchange=g6;w.querySelector('#cb6d').onchange=g6;
  const g12=async()=>{const on=w.querySelector('#cb12').checked,d=num(w.querySelector('#cb12d').value)||3000000;if(on&&!confirm('¿Mostrar 12 cuotas sin interés desde '+ars(d)+' en la tienda? Antes confirmá que Nave lo tenga activado.'))return re();
    await setS('cuotas_promo2_n',on?12:0,'Cuotas promo 2: cantidad');await setS('cuotas_promo2_desde',d,'Cuotas promo 2: desde');await setS('cuotas_promo2_ok',on?1:0,'12 cuotas activadas');
    await ctS('cuotas_promo2_n',on?12:0);await ctS('cuotas_promo2_desde',d);await ctS('cuotas_promo2_ok',on?1:0);toast('Guardado: la tienda ya lo muestra');re()};
  w.querySelector('#cb12').onchange=g12;w.querySelector('#cb12d').onchange=g12;
  w.querySelector('#cbrp').onchange=async e=>{const v=num(e.target.value);if(v==null)return;toast(await setS('regla_prof',v/100,'Profesional: descuento sobre el precio público vigente')?'Guardado: los precios profesionales ya cambiaron':'No se pudo guardar');re()};
  w.querySelector('#cbrm').onchange=async e=>{const v=num(e.target.value);if(v==null)return;toast(await setS('regla_may',v/100,'Mayorista: descuento sobre el precio público con transferencia')?'Guardado: los precios mayoristas ya cambiaron':'No se pudo guardar');re()}}
if(typeof drawRent==='function'){const _r=drawRent;drawRent=async function(){const o=await _r.apply(this,arguments);try{await pintar()}catch(e){console.warn('cobros',e)}return o}}
const st=document.createElement('style');st.textContent='.cb-mx{display:inline-flex;gap:6px;align-items:center;margin:0;font-weight:400}.cb-imp{margin-top:12px;padding:12px 14px;border-radius:10px;background:#f3f7f4;font-size:13.5px;line-height:1.6}';document.head.appendChild(st);
})();
