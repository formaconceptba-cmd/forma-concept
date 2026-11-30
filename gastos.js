/* ---------- 6. Gastos: todos los gastos reales del negocio en un solo lugar ----------
   · Gastos fijos (cada mes: sueldos, alquiler, contador, programas…) y puntuales (una vez: una sesión de fotos, un flete…).
   · Depósito Pailos, real y automático con las tarifas de Configuración → Costos y parámetros (las mismas que usa la proyección):
     almacenamiento = m³ en depósito al cierre de cada mes × USD por m³ (el mes en curso: m³ de hoy);
     recepción = $ por contenedor que entra; salida = m³ de las cajas despachadas × $ por m³; canon de la API por mes.
     m³ en depósito = stock real de cada caja × m³ de esa caja (sale de los movimientos de stock).
   · Costo de la mercadería por contenedor y punto de equilibrio (cuánto hay que vender por mes para cubrir los fijos).
   Inicio usa esto para la ganancia real: fijos + depósito (por mes, proporcional al período) + puntuales del período. */
(function(){
const CATS=['Sueldos y honorarios','Alquiler y oficina','Contador y estudio','Programas y suscripciones','Servicios (luz, internet, teléfono)','Marketing (fuera de los anuncios)','Fotos y contenido','Envíos y fletes','Depósito (extras)','Bancos y comisiones','Impuestos fijos','Otros'];
let G=[],DEP=null,P={};
const hoyISO=()=>new Date().toISOString().slice(0,10);
const mesTxt=d=>new Date(d+'T12:00').toLocaleDateString('es-AR',{month:'long',year:'numeric'});
const activoEn=(g,d)=>g.tipo==='fijo'&&(!g.desde||g.desde<=d)&&(!g.hasta||g.hasta>=d);
const fijosMes=d=>G.filter(g=>activoEn(g,d)).reduce((a,g)=>a+(+g.monto),0);
const TARS=[['galponMes','Almacenamiento, por m³ por mes','USD'],['recepcionARS','Recepción, por contenedor','$'],['movimientoARS','Salida de cajas, por m³ despachado','$'],['prepPedidos','Preparación, por pedido','$'],['devolucionARS','Devolución: ingreso, por pedido','$'],['apiCanonMes','Integración API, canon por mes','$'],['apiImplARS','Integración API, implementación (una vez)','$']];

/* stock en m³ por día, salidas y recepciones, a partir de los movimientos de stock */
async function deposito(){if(!CAJAS.length)await loadSkus();if(typeof master!=='undefined'&&!master.length)await loadMaster();
  const {data:M}=await sb.from('stock_mov').select('sku_caja,piezas,fecha,motivo,ref').order('fecha').limit(50000);
  const K=Object.fromEntries(CAJAS.map(k=>{const v=VARS.find(x=>x.sku===k.sku),m=v&&typeof byCod==='function'?byCod(v.codigo_master):null;
    const cb=+k.cbm||(m&&+m.cbm?(+m.cbm)*(+k.piezas||1)/Math.max(1,CAJAS.filter(z=>z.sku===k.sku).length):0);return [k.sku_caja,{cbm:cb,pz:+k.piezas||1}]}));
  const dia=s=>String(s).slice(0,10),porDia={},salDia={},rec={},sinMedida=new Set();
  (M||[]).forEach(x=>{const k=K[x.sku_caja];if(!k)return;if(!k.cbm)sinMedida.add(x.sku_caja);const d=dia(x.fecha),m3=(x.piezas/k.pz)*k.cbm;porDia[d]=(porDia[d]||0)+m3;
    if(x.motivo==='venta'||x.motivo==='anulacion')salDia[d]=(salDia[d]||0)-m3;
    if(x.motivo==='ingreso'&&x.ref&&!rec[x.ref])rec[x.ref]=d});
  const dias=Object.keys(porDia).sort(),serie=[];let acc=0;
  if(dias.length)for(let d=new Date(dias[0]+'T12:00');dia(d.toISOString())<=hoyISO();d.setDate(d.getDate()+1)){const s=dia(d.toISOString());if(porDia[s])acc+=porDia[s];serie.push({d:s,m3:Math.max(0,acc),sal:Math.max(0,salDia[s]||0)})}
  return {serie,hoy:serie.length?serie[serie.length-1].m3:0,rec:Object.values(rec),sinMedida:[...sinMedida]}}
/* costo del depósito de un mes (ym = "2026-11") */
function depMes(ym){const R=DEP.serie.filter(x=>x.d.startsWith(ym)),tc=+P.tc||1;if(!R.length)return {m3:0,sal:0,rec:0,alm:0,salida:0,recepcion:0,canon:0,total:0};
  const m3=R[R.length-1].m3,sal=R.reduce((a,x)=>a+x.sal,0),rec=DEP.rec.filter(d=>d.startsWith(ym)).length;
  const alm=m3*(+P.galponMes||0)*tc,salida=sal*(+P.movimientoARS||0)*(+P.vecesMov||1),recepcion=rec*(+P.recepcionARS||0),canon=+P.apiCanonMes||0;
  return {m3,sal,rec,alm,salida,recepcion,canon,total:alm+salida+recepcion+canon}}

async function cargar(){const [{data:g}]=await Promise.all([sb.from('gastos').select('*').order('created_at',{ascending:false}),ECO.ped&&ECO.ped.length?0:ecoLoad()]);
  G=g||[];P=ECO.par||{};DEP=await deposito()}

/* lo que usa Inicio: gastos por mes = fijos activos + depósito del mes en curso (proyectado con los m³ de hoy) */
async function sincronizar(){const v=Math.round(fijosMes(hoyISO())+depMes(hoyISO().slice(0,7)).total);if(typeof ST!=='undefined'&&Math.round(+ST.gastos_fijos_mes||0)===v)return;
  await sb.from('settings').upsert({key:'gastos_fijos_mes',value:v,nota:'Se calcula solo en 6. Gastos: fijos del mes + depósito Pailos'});if(typeof ST!=='undefined')ST.gastos_fijos_mes=v}

/* ---- diseño: cuadros por tema, números grandes, gráficos; el texto, corto ---- */
const ymDe=d=>d.toISOString().slice(0,7),mesCorto=ym=>new Date(ym+'-15T12:00').toLocaleDateString('es-AR',{month:'short'}).replace('.','')+' '+ym.slice(2,4);
const ult12=()=>{const o=[],d=new Date();d.setDate(15);for(let i=11;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,15);o.push(ymDe(x))}return o};
const finMes=ym=>{const d=new Date(+ym.slice(0,4),+ym.slice(5,7),0);const h=hoyISO(),s=d.toISOString().slice(0,10);return s>h?h:s};
const unicosMes=ym=>G.filter(g=>g.tipo==='unico'&&String(g.fecha||'').startsWith(ym)).reduce((a,g)=>a+(+g.monto),0);
const dl=(a,b)=>b?`<em class="${a>b?'neg':'pos'}">${a>b?'▲':'▼'} ${Math.abs(Math.round((a-b)/b*100))}%</em>`:'';
let CMP='prev';
function html(){const hoy=hoyISO(),ym=hoy.slice(0,7),M=ult12(),prevYm=M[M.length-2],dm=depMes(ym),fij=fijosMes(hoy),uni=unicosMes(ym);
  const F=G.filter(g=>g.tipo==='fijo'),U=G.filter(g=>g.tipo==='unico');
  const serie=M.map(m=>({l:mesCorto(m),v:[fijosMes(finMes(m)),DEP.serie.length?depMes(m).total:0,unicosMes(m)]}));
  const tot=x=>x.v.reduce((a,b)=>a+b,0),cur=serie[serie.length-1],cmpI=CMP==='anio'?0:serie.length-2,cmp=serie[cmpI];
  const cats={};F.filter(g=>activoEn(g,hoy)).forEach(g=>{cats[g.categoria]=(cats[g.categoria]||0)+(+g.monto)});const CL=Object.entries(cats).sort((a,b)=>b[1]-a[1]);
  const meses=[...new Set(DEP.serie.map(x=>x.d.slice(0,7)))].slice(-6).reverse();
  const depS=M.map(m=>({l:mesCorto(m),v:[DEP.serie.length?depMes(m).alm:0,DEP.serie.length?depMes(m).salida+depMes(m).recepcion:0,DEP.serie.length?depMes(m).canon:0]}));
  const m3S=DEP.serie.slice(-120);
  return `<nav class="gnav">${[['g-eq','Punto de equilibrio'],['g-fij','Gastos fijos'],['g-dep','Depósito'],['g-imp','Impuestos'],['g-uni','Puntuales'],['g-merc','Mercadería']].map(([k,t])=>`<a href="#" data-ir="${k}">${t}</a>`).join('')}</nav>
  ${UI.kpis([['Gastos fijos por mes',ars(fij),'',  '--c-gastos'],['Depósito este mes',ars(dm.total),`${eN(DEP.hoy,1)} m³ guardados hoy`,'--c-deposito'],['Puntuales este mes',ars(uni),'','--c-config'],['Total del mes',ars(fij+dm.total+uni),`${dl(tot(cur),tot(serie[serie.length-2]))} contra el mes pasado`,'--c-gastos']])}
  <section class="bx" id="g-eq" style="--cc:var(--c-ventas)"><header class="bx-h"><i></i><h3>Punto de equilibrio</h3><span class="hint">cuánto hay que vender por mes para no perder</span></header><div class="bx-b" id="gpe"><p class="hint">Calculando…</p></div></section>
  <section class="bx" id="g-fij" style="--cc:var(--c-gastos)"><header class="bx-h"><i></i><h3>Gastos fijos</h3><span class="hint">se pagan todos los meses, vendas o no</span><span class="sp"></span><select id="gcmp" style="width:auto"><option value="prev"${CMP==='prev'?' selected':''}>Contra el mes anterior</option><option value="anio"${CMP==='anio'?' selected':''}>Contra hace 12 meses</option></select><button class="btn dk" data-gnew="fijo">+ Gasto fijo</button></header>
   <div class="bx-b"><div class="g2c">
    <div><h4 class="bx-t">Últimos 12 meses</h4>${UI.barras(serie,['var(--c-gastos)','var(--c-deposito)','#b9b6ad'],kM)}${UI.leyenda([['Fijos','var(--c-gastos)'],['Depósito','var(--c-deposito)'],['Puntuales','#b9b6ad']])}
     <div class="kq kq3" style="margin-top:12px">${[['Este mes',ars(tot(cur))],[CMP==='anio'?'Hace 12 meses':'Mes anterior',ars(tot(cmp))],['Diferencia',`${tot(cur)-tot(cmp)>=0?'+':'−'} ${ars(Math.abs(tot(cur)-tot(cmp)))} ${dl(tot(cur),tot(cmp))}`]].map(([t,v])=>`<div><span>${t}</span><b>${v}</b></div>`).join('')}</div></div>
    <div><h4 class="bx-t">En qué se van (este mes)</h4>${CL.length?UI.reparto(CL.map(([c,v])=>[c,v]),fij,'var(--c-gastos)'):'<p class="hint">Todavía no cargaste gastos fijos.</p>'}</div></div>
    ${F.length?`<details class="bx-more"><summary>Ver y editar los ${F.length} gastos fijos</summary><div class="wrap"><table><thead><tr><th>Qué</th><th>Categoría</th><th class="n">Por mes</th><th>Desde</th><th>Hasta</th><th></th></tr></thead><tbody>${F.map(g=>`<tr${activoEn(g,hoy)?'':' class="off"'}><td><b>${esc(g.descripcion||g.categoria)}</b>${g.nota?`<div class="hint">${esc(g.nota)}</div>`:''}</td><td class="hint">${esc(g.categoria)}</td><td class="n"><b>${ars(g.monto)}</b></td><td class="hint">${g.desde?mesTxt(g.desde):'—'}</td><td class="hint">${g.hasta?mesTxt(g.hasta):'sigue'}</td><td style="white-space:nowrap"><button class="lnk" data-ged="${g.id}">Editar</button> · <button class="lnk" data-gdel="${g.id}">Borrar</button></td></tr>`).join('')}</tbody></table></div></details>`:''}</div></section>
  <section class="bx" id="g-dep" style="--cc:var(--c-deposito)"><header class="bx-h"><i></i><h3>Depósito Pailos</h3><span class="hint">se calcula solo con el stock real</span></header>
   <div class="bx-b">${UI.kpis([['m³ guardados hoy',eN(DEP.hoy,1),'','--c-deposito'],['Costo este mes',ars(dm.total),dl(dm.total,depMes(prevYm).total)+' contra el mes pasado','--c-deposito'],['m³ despachados este mes',eN(dm.sal,2),'','--c-deposito'],['Contenedores recibidos este mes',dm.rec,'','--c-deposito']])}
    <div class="g2c"><div><h4 class="bx-t">Costo por mes</h4>${UI.barras(depS,['var(--c-deposito)','#7fd0c4','#c9e9e4'],kM)}${UI.leyenda([['Almacenamiento','var(--c-deposito)'],['Entradas y salidas','#7fd0c4'],['API','#c9e9e4']])}</div>
     <div><h4 class="bx-t">m³ en el depósito</h4>${m3S.length>1?UI.linea(m3S.map(x=>x.m3),m3S.map(x=>new Date(x.d+'T12:00').toLocaleDateString('es-AR',{day:'numeric',month:'short'})),v=>eN(v,1)+' m³','var(--c-deposito)'):'<p class="hint">Todavía no hay movimientos de stock.</p>'}</div></div>
    ${DEP.sinMedida.length?`<p class="hint" style="margin:10px 0 0;color:#b26a00">${DEP.sinMedida.length} caja(s) sin medidas no suman m³ (cargalas en Maestro → Colores y cajas).</p>`:''}
    <details class="bx-more"><summary>Tarifas de Pailos</summary><div class="tars">${TARS.map(([k,t,u])=>`<label><span>${t}</span><span style="white-space:nowrap">${u} <input class="num" data-par="${k}" style="width:${u==='USD'?70:100}px" value="${P[k]!=null?(u==='USD'?String(P[k]).replace('.',','):Math.round(P[k]).toLocaleString('es-AR')):''}" inputmode="decimal"></span></label>`).join('')}</div><p class="hint">Más IVA. Tipo de cambio ${ars(P.tc)} (Configuración → Costos y parámetros).</p></details>
    ${meses.length?`<details class="bx-more"><summary>Detalle mes por mes</summary><div class="wrap"><table><thead><tr><th>Mes</th><th class="n">m³ al cierre</th><th class="n">Almacenamiento</th><th class="n">m³ despachados</th><th class="n">Salidas</th><th class="n">Recepción</th><th class="n">API</th><th class="n">Total</th></tr></thead><tbody>${meses.map(m=>{const x=depMes(m);return `<tr><td>${mesTxt(m+'-01')}${m===ym?' <span class="hint">(en curso)</span>':''}</td><td class="n">${eN(x.m3,1)}</td><td class="n">${ars(x.alm)}</td><td class="n">${eN(x.sal,2)}</td><td class="n">${ars(x.salida)}</td><td class="n">${x.rec?ars(x.recepcion):'—'}</td><td class="n">${x.canon?ars(x.canon):'—'}</td><td class="n"><b>${ars(x.total)}</b></td></tr>`}).join('')}</tbody></table></div></details>`:''}</div></section>
  <section class="bx" id="g-imp" style="--cc:var(--c-impuestos)"><header class="bx-h"><i></i><h3>Impuestos</h3><span class="hint">los que generan las ventas, mes a mes</span></header><div class="bx-b" id="gimp"><p class="hint">Calculando…</p></div></section>
  <section class="bx" id="g-uni" style="--cc:var(--c-config)"><header class="bx-h"><i></i><h3>Gastos puntuales</h3><span class="hint">se pagan una vez</span><span class="sp"></span><button class="btn dk" data-gnew="unico">+ Gasto puntual</button></header>
   <div class="bx-b">${U.length?`<div class="wrap"><table><thead><tr><th>Fecha</th><th>Qué</th><th>Categoría</th><th class="n">Monto</th><th></th></tr></thead><tbody>${U.sort((a,b)=>String(b.fecha).localeCompare(a.fecha)).map(g=>`<tr><td class="hint">${g.fecha?new Date(g.fecha+'T12:00').toLocaleDateString('es-AR'):'—'}</td><td><b>${esc(g.descripcion||g.categoria)}</b>${g.nota?`<div class="hint">${esc(g.nota)}</div>`:''}</td><td class="hint">${esc(g.categoria)}</td><td class="n"><b>${ars(g.monto)}</b></td><td style="white-space:nowrap"><button class="lnk" data-ged="${g.id}">Editar</button> · <button class="lnk" data-gdel="${g.id}">Borrar</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Todavía no hay gastos puntuales.</p>'}</div></section>
  <section class="bx" id="g-merc" style="--cc:var(--c-producto)"><header class="bx-h"><i></i><h3>Costo de la mercadería</h3><span class="hint">cada contenedor puesto en el depósito</span></header><div class="bx-b" id="gmerc"><p class="hint">Calculando…</p></div></section>`}

/* punto de equilibrio: número grande + barra del mes + a dónde va cada $100 (cada renglón lleva a su lugar) */
let SIMV=null;
const destino=t=>/Ingresos Brutos|impuesto|IVA/i.test(t)?['g-imp','Impuestos']:/Dep[oó]sito/i.test(t)?['g-dep','Depósito']:/producto/i.test(t)?['g-merc','Mercadería']:/Cobro|comisi/i.test(t)?['@rent','Reglas de precio']:/Marketing/i.test(t)?['@campanias','Anuncios']:/Env[ií]o/i.test(t)?['@envios','Envíos']:null;
const COLS=['var(--c-producto)','#5a8fd8','var(--c-impuestos)','var(--c-anuncios)','#e9a23b','#9aa3ad','#c58f6b','var(--c-deposito)','#b9b6ad'];
async function equilibrio(){const w=$('#m').querySelector('#gpe');if(!w)return;await MG.cargar();if(!w.isConnected)return;
  const C=(typeof prods!=='undefined'?prods:[]).filter(p=>p.activo&&+p.precio_lista>0).map(p=>MG.cuentas(p.id,+p.precio_lista,{medio:'mix'})).filter(Boolean);
  if(!C.length){w.innerHTML='<p class="hint">No hay productos publicados con costo para calcular.</p>';return}
  const venta=C.reduce((a,c)=>a+c.venta,0),k=v=>venta>0?v/venta*100:0;
  const partes=[['El producto (fábrica, flete, aduana)',C.reduce((a,c)=>a+c.costo,0)]];
  const g={};C.forEach(c=>c.gs.forEach(([t,v])=>{const n=t.replace(/ \(.*\)$/,'');g[n]=(g[n]||0)+v}));Object.entries(g).forEach(e=>{if(e[1]>0)partes.push(e)});
  partes.push(['Depósito mientras se vende',C.reduce((a,c)=>a+c.galpon,0)]);
  const cm=C.reduce((a,c)=>a+c.antes,0)/venta,fij=fijosMes(hoyISO())+depMes(hoyISO().slice(0,7)).total,need=cm>0?fij/cm:null,vpu=venta/C.length;
  let vMes=0;try{const V=await ventasRent();const ym=hoyISO().slice(0,7);vMes=V.filter(v=>String(v.f).slice(0,7)===ym).reduce((a,v)=>a+v.venta,0)}catch(e){}
  if(!w.isConnected)return;const pr=need?Math.min(1,vMes/need):0;
  w.innerHTML=`<div class="g2c">
   <div class="eq-l">${need&&fij>0?`<span class="hint">Para no perder, por mes tenés que vender</span><b class="eq-n">${ars(need)}</b><span class="hint">sin IVA (${ars(need*1.21)} con IVA) · unas <b>${Math.ceil(need/vpu)}</b> unidades al precio promedio</span>
     <div class="eq-bar"><i style="width:${pr*100}%;background:${pr>=1?'var(--c-stock)':'var(--c-ventas)'}"></i></div>
     <div class="eq-bl"><span>Este mes llevás <b>${ars(vMes)}</b></span><span>${pr>=1?'<b class="pos">¡Ya cubriste los fijos!</b>':`te faltan <b>${ars(need-vMes)}</b>`}</span></div>
     <div class="kq kq3" style="margin-top:14px"><div><span>Gastos fijos + depósito</span><b>${ars(fij)}</b></div><div><span>Te quedan de cada $100</span><b>$${eN(cm*100,1)}</b></div><div><span>Ganancia por cada $100 extra</span><b class="pos">$${eN(cm*100,1)}</b></div></div>`
     :'<p class="hint">Cargá los gastos fijos para ver cuánto hay que vender por mes.</p>'}
    <div class="eq-sim"><label>Probá: si vendo por mes $ <input class="num" id="gsim" style="width:140px" value="${SIMV?Math.round(SIMV).toLocaleString('es-AR'):need?Math.round(need*1.2).toLocaleString('es-AR'):''}" inputmode="numeric"> sin IVA</label><p id="gsimr"></p></div></div>
   <div><h4 class="bx-t">En qué se va cada $100 que vendés</h4>
    <div class="st100">${partes.map(([t,v],i)=>`<i style="width:${k(v)}%;background:${COLS[i%COLS.length]}" title="${esc(t)}: $${eN(k(v),1)}"></i>`).join('')}<i style="width:${Math.max(0,cm*100)}%;background:var(--c-stock)" title="Te queda"></i></div>
    <div class="l100">${partes.map(([t,v],i)=>{const d=destino(t);return `<${d?'button':'div'} class="r100"${d?` data-ir="${d[0]}"`:''}><i style="background:${COLS[i%COLS.length]}"></i><span>${esc(t)}${d?` <small>→ ${d[1]}</small>`:''}</span><b>$${eN(k(v),1)}</b></${d?'button':'div'}>`}).join('')}
     <div class="r100 tot"><i style="background:var(--c-stock)"></i><span>Te queda para pagar los gastos fijos</span><b>$${eN(cm*100,1)}</b></div></div>
    <p class="hint" style="margin:8px 0 0">Promedio de los productos publicados, a precio de lista. Tocá un renglón para ir a su detalle.</p></div></div>`;
  const inp=w.querySelector('#gsim'),out=w.querySelector('#gsimr'),go=()=>{const v=+String(inp.value).replace(/\D/g,'')||0;SIMV=v||null;const r=v*cm-fij;out.innerHTML=v?`Te quedarían ${ars(v*cm)} − ${ars(fij)} de fijos = <b class="${r<0?'neg':'pos'}">${r<0?'perdés '+ars(-r):'ganás '+ars(r)}</b> por mes`:''};inp.oninput=go;go();ir(w)}

/* impuestos que generan las ventas: IVA (va a ARCA), Ingresos Brutos e impuesto al cheque, por mes */
async function impuestos(){const w=$('#m').querySelector('#gimp');if(!w)return;let V=[];try{V=await ventasRent()}catch(e){}if(!w.isConnected)return;
  const M=ult12().slice(-6),S=(a,f)=>a.reduce((s,v)=>s+f(v),0),por=m=>V.filter(v=>String(v.f).slice(0,7)===m);
  const ser=M.map(m=>{const x=por(m);return {l:mesCorto(m),v:[S(x,v=>v.total-v.venta),S(x,v=>v.iibb||0),S(x,v=>v.chq||0)]}});
  const cur=ser[ser.length-1],fijImp=G.filter(g=>g.categoria==='Impuestos fijos'&&activoEn(g,hoyISO())).reduce((a,g)=>a+(+g.monto),0);
  w.innerHTML=`${UI.kpis([['IVA de las ventas (este mes)',ars(cur.v[0]),'lo cobrás y va a ARCA','--c-impuestos'],['Ingresos Brutos',ars(cur.v[1]),'','--c-impuestos'],['Impuesto al cheque',ars(cur.v[2]),'','--c-impuestos'],['Impuestos fijos cargados',ars(fijImp),'categoría "Impuestos fijos"','--c-impuestos']])}
   <div class="g2c"><div><h4 class="bx-t">Últimos 6 meses</h4>${UI.barras(ser,['#e7a0a8','var(--c-impuestos)','#8c2f3a'],kM)}${UI.leyenda([['IVA','#e7a0a8'],['Ingresos Brutos','var(--c-impuestos)'],['Cheque','#8c2f3a']])}</div>
    <div><h4 class="bx-t">Para tener en cuenta</h4><ul class="bx-ul"><li>El <b>IVA</b> no es tuyo: lo cobrás y se paga a ARCA (menos el IVA de lo que compraste).</li><li><b>Ingresos Brutos</b> y el <b>cheque</b> sí son costo: ya se descuentan en la ganancia de cada venta.</li><li>El <b>impuesto a las Ganancias</b> (estimado) está en <button class="lnk" data-ir="@resultados">Estado de resultados</button>.</li></ul></div></div>`;ir(w)}

function ir(root){(root||$('#m')).querySelectorAll('[data-ir]').forEach(b=>b.onclick=e=>{e.preventDefault();const k=b.dataset.ir;if(k[0]==='@'){tab=k.slice(1);draw();return}const t=document.getElementById(k);if(t){t.scrollIntoView({behavior:'smooth',block:'start'});t.classList.add('bx-fl');setTimeout(()=>t.classList.remove('bx-fl'),1400)}})}

async function mercaderia(){const w=$('#m').querySelector('#gmerc');if(!w)return;
  const PE=(ECO.ped||[]).filter(p=>p.estado!=='cerrado'),tc=+P.tc||1;
  w.innerHTML=PE.length?`<div class="wrap"><table><thead><tr><th>Contenedor</th><th>Estado</th><th class="n">Unidades</th><th class="n">Costo total</th><th class="n">Plata a poner (con IVA y percepciones)</th><th></th></tr></thead><tbody>${PE.map(pe=>{const r=ecoCalc(pe);return `<tr><td><b>${esc(pe.nombre)}</b></td><td class="hint">${esc(pe.estado)}</td><td class="n">${r.unidades}</td><td class="n"><b>${eU(r.costoFinal)}</b><div class="hint">${ars(r.costoFinal*tc)}</div></td><td class="n">${eU(r.desembolso)}</td><td><button class="lnk" data-gpe="${pe.id}">Ver costos por producto</button></td></tr>`}).join('')}</tbody></table></div>`:'<p class="hint">No hay contenedores.</p>';
  w.querySelectorAll('[data-gpe]').forEach(b=>b.onclick=()=>{tab='eco';ECO.sel=+b.dataset.gpe;ECO.vista='costos';draw()})}

function editar(g,tipo){g=g||{tipo,categoria:CATS[0],monto:'',desde:hoyISO().slice(0,8)+'01',fecha:hoyISO()};const F=g.tipo==='fijo';
  const d=document.createElement('dialog');d.style.maxWidth='520px';document.body.appendChild(d);
  d.innerHTML=`<div class="dh"><h2>${g.id?'Editar':'Nuevo'} gasto ${F?'fijo':'puntual'}</h2><button class="btn" data-x>Cerrar</button></div><div class="db">
   <label>Qué es</label><input id="g_d" value="${esc(g.descripcion||'')}" placeholder="${F?'ej. Sueldo, Alquiler oficina':'ej. Sesión de fotos noviembre'}">
   <label style="margin-top:10px">Categoría</label><select id="g_c">${CATS.map(c=>`<option${c===g.categoria?' selected':''}>${c}</option>`).join('')}</select>
   <label style="margin-top:10px">${F?'Monto por mes':'Monto'} ($, con todo incluido)</label><input id="g_m" class="num" value="${g.monto?Math.round(g.monto).toLocaleString('es-AR'):''}" inputmode="numeric">
   ${F?`<div class="g2d" style="gap:10px;margin-top:10px"><div><label>Desde</label><input id="g_de" type="month" value="${(g.desde||'').slice(0,7)}"></div><div><label>Hasta</label><input id="g_ha" type="month" value="${(g.hasta||'').slice(0,7)}"><div class="hint">Vacío = sigue.</div></div></div>`
     :`<label style="margin-top:10px">Fecha</label><input id="g_f" type="date" value="${g.fecha||hoyISO()}">`}
   <label style="margin-top:10px">Nota (opcional)</label><input id="g_n" value="${esc(g.nota||'')}">
   <div class="bar" style="margin-top:14px"><span class="hint neg" id="g_e"></span><span class="sp"></span><button class="btn dk" id="g_ok">Guardar</button></div></div>`;
  d.querySelector('[data-x]').onclick=()=>{d.close();d.remove()};d.showModal();
  d.querySelector('#g_ok').onclick=async()=>{const q=s=>d.querySelector(s),m=+String(q('#g_m').value).replace(/\D/g,'')||0;if(!(m>0))return q('#g_e').textContent='Poné el monto.';
    const row={tipo:g.tipo,descripcion:q('#g_d').value.trim()||null,categoria:q('#g_c').value,monto:m,nota:q('#g_n').value.trim()||null};
    if(F){row.desde=q('#g_de').value?q('#g_de').value+'-01':hoyISO().slice(0,8)+'01';const h=q('#g_ha').value;row.hasta=h?new Date(+h.slice(0,4),+h.slice(5,7),0).toISOString().slice(0,10):null}else row.fecha=q('#g_f').value||hoyISO();
    const {error}=g.id?await sb.from('gastos').update(row).eq('id',g.id):await sb.from('gastos').insert(row);if(error)return q('#g_e').textContent='No se pudo: '+error.message;
    d.close();d.remove();toast('Guardado');pintar()}}

async function pintar(){if(tab!=='gastos')return;$('#m').innerHTML='<p class="hint">Cargando…</p>';await cargar();if(tab!=='gastos')return;$('#m').innerHTML=html();const m=$('#m');
  sincronizar();mercaderia();equilibrio();impuestos();ir();{const c=m.querySelector("#gcmp");if(c)c.onchange=()=>{CMP=c.value;pintar()}}
  m.querySelectorAll('[data-gnew]').forEach(b=>b.onclick=()=>editar(null,b.dataset.gnew));
  m.querySelectorAll('[data-ged]').forEach(b=>b.onclick=()=>editar(G.find(x=>x.id==b.dataset.ged)));
  m.querySelectorAll('[data-gdel]').forEach(b=>b.onclick=async()=>{const g=G.find(x=>x.id==b.dataset.gdel);if(!confirm(`¿Borrar "${g.descripcion||g.categoria}"?${g.tipo==='fijo'?' Si dejó de pagarse, mejor editalo y poné "Hasta": así queda en los meses anteriores.':''}`))return;const {error}=await sb.from('gastos').delete().eq('id',g.id);toast(error?'No se pudo':'Borrado');pintar()});
  /* tarifas de Pailos: se guardan en los mismos parámetros que usa la proyección de cada contenedor */
  m.querySelectorAll('[data-par]').forEach(i=>i.onchange=async()=>{const v=typeof eNum==='function'?eNum(i.value):+String(i.value).replace(/\./g,'').replace(',','.');if(v==null||!isFinite(v))return toast('Número inválido');
    ECO.par[i.dataset.par]=v;const {error}=await sb.from('eco_param').upsert({id:1,par:ECO.par,aranceles:ECO.ar,updated_at:new Date().toISOString()});if(window.MG)MG.ok=false;
    toast(error?'No se pudo guardar':'Guardado: el depósito real y los precios ya lo usan');pintar()})}

/* para el Estado de resultados: gastos de cualquier período (fijos y depósito prorrateados por día, puntuales por fecha) */
window.GST={cargar:async()=>{await cargar()},
  rango(d0,d1){const out={fijos:0,cats:{},dep:0,unicos:0,unicosL:[]},memo={};
    for(let d=new Date(d0);d<d1&&d<=new Date();d.setDate(d.getDate()+1)){const iso=d.toISOString().slice(0,10),ym=iso.slice(0,7),dm=new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate();
      G.filter(g=>activoEn(g,iso)).forEach(g=>{const v=+g.monto/dm;out.fijos+=v;out.cats[g.categoria]=(out.cats[g.categoria]||0)+v});
      if(DEP){if(memo[ym]==null)memo[ym]=depMes(ym).total;out.dep+=memo[ym]/dm}}
    G.filter(g=>g.tipo==='unico'&&g.fecha).forEach(g=>{const t=new Date(g.fecha+'T12:00');if(t>=d0&&t<d1){out.unicos+=+g.monto;out.unicosL.push(g)}});
    return out}};
if(typeof draw==='function'){const _d=draw;draw=async function(){if(tab==='gastos'){if(typeof drawNav==='function')drawNav();return pintar()}return _d.apply(this,arguments)}}
if(window.AYUDA)AYUDA.gastos='Todos los gastos reales: fijos de cada mes, puntuales, el depósito Pailos (se calcula solo con el stock real y las tarifas) y el costo de la mercadería. Muestra el punto de equilibrio. Inicio los usa para la ganancia real.';
})();
