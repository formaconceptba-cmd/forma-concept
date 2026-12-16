/* ---------- 6. Gastos: todos los gastos reales del negocio en un solo lugar ----------
   · Gastos fijos (cada mes: sueldos, alquiler, contador, programas…) y puntuales (una vez: una sesión de fotos, un flete…).
   · Depósito Pailos, real y automático con las tarifas de Configuración → Costos y parámetros (las mismas que usa la proyección):
     almacenamiento = m³ en depósito al cierre de cada mes × USD por m³ (el mes en curso: m³ de hoy);
     recepción = $ por contenedor que entra; salida = m³ de las cajas despachadas × $ por m³; canon de la API por mes.
     m³ en depósito = stock real de cada caja × m³ de esa caja (sale de los movimientos de stock).
   · Costo de la mercadería por contenedor y punto de equilibrio (cuánto hay que vender por mes para cubrir los fijos).
   Inicio usa esto para la ganancia real: fijos + depósito (por mes, proporcional al período) + puntuales del período. */
(function(){
const CATS=['Sueldos y honorarios','Cargas sociales (F.931)','Alquiler y oficina','Contador y estudio','Programas y suscripciones','Servicios (luz, internet, teléfono)','Marketing (fuera de los anuncios)','Fotos y contenido','Envíos y fletes','Depósito (extras)','Bancos y comisiones','Impuestos fijos','Seguros','Otros'];
const HINT={'Sueldos y honorarios':'Sueldos (lo que cobra cada uno), honorarios y freelancers.','Cargas sociales (F.931)':'Aportes y contribuciones de los empleados (F.931). Suele ser un 25–30% del sueldo bruto.','Alquiler y oficina':'Alquiler, expensas, limpieza.','Contador y estudio':'Honorarios del contador, abogado, escribano.','Programas y suscripciones':'Vercel, Supabase, Google, Canva, dominio, etc.','Impuestos fijos':'Monotributo, autónomos, tasas municipales, sellos.','Depósito (extras)':'Lo que Pailos cobre aparte de lo que ya se calcula solo.'};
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
function depMes(ym){const R=DEP.serie.filter(x=>x.d.startsWith(ym)),tc=+P.tc||1,Q=typeof lmcAplicar==='function'?lmcAplicar(Object.assign({},P)):P;if(!R.length)return {m3:0,sal:0,rec:0,alm:0,salida:0,recepcion:0,canon:0,total:0};
  const m3=R[R.length-1].m3,sal=R.reduce((a,x)=>a+x.sal,0),rec=DEP.rec.filter(d=>d.startsWith(ym)).length;
  const alm=m3*(+Q.galponMes||0)*tc,salida=sal*(+Q.movimientoARS||0)*(+Q.vecesMov||1),recepcion=rec*(+Q.recepcionARS||0),canon=+Q.apiCanonMes||0;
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
  const SU=subas();
  return `${SU.length?`<section class="alb" style="--cc:var(--c-gastos)"><header><i></i><h3>Subieron mucho contra el mes pasado</h3><b>${SU.length}</b></header>${SU.map(s=>`<div class="card pad al iwarn" style="margin:0 0 6px"><span><b>${esc(s.t)}</b>: ${ars(s.b)} → ${ars(s.a)} <em class="neg">▲ ${s.p}%</em></span></div>`).join('')}</section>`:''}<nav class="gnav">${[['g-eq','Punto de equilibrio'],['g-fij','Gastos fijos'],['g-dep','Depósito'],['g-imp','Impuestos'],['g-uni','Puntuales'],['g-merc','Mercadería']].map(([k,t])=>`<a href="#" data-ir="${k}">${t}</a>`).join('')}</nav>
  ${UI.kpis([['Gastos fijos por mes',ars(fij),'',  '--c-gastos'],['Depósito este mes',ars(dm.total),`${eN(DEP.hoy,1)} m³ guardados hoy`,'--c-deposito'],['Puntuales este mes',ars(uni),'','--c-config'],['Total del mes',ars(fij+dm.total+uni),`${dl(tot(cur),tot(serie[serie.length-2]))} contra el mes pasado`,'--c-gastos']])}
  <section class="bx" id="g-eq" style="--cc:var(--c-ventas)"><header class="bx-h"><i></i><h3>Punto de equilibrio proyectado</h3><span class="hint">cuánto hay que vender por mes para no perder, con los supuestos</span></header><div class="bx-b" id="gpe"><p class="hint">Calculando…</p></div></section>
  <section class="bx" id="g-real" style="--cc:#8e5cd9"><header class="bx-h"><i></i><h3>Rentabilidad real</h3><span class="hint">lo que dejaron de verdad las ventas de los últimos 90 días</span></header><div class="bx-b" id="greal"><p class="hint">Calculando…</p></div></section>
  <section class="bx" id="g-dia" style="--cc:var(--c-stock)"><header class="bx-h"><i></i><h3>Real contra proyectado</h3><span class="hint">cada costo de los $100, el desvío y si el negocio está sano</span><span class="sp"></span><button class="btn" id="gia">Que la IA lo analice</button></header><div class="bx-b" id="gdia"><p class="hint">Calculando…</p></div></section>
  <section class="bx" id="g-fij" style="--cc:var(--c-gastos)"><header class="bx-h"><i></i><h3>Gastos fijos</h3><span class="hint">se pagan todos los meses, vendas o no</span><span class="sp"></span><select id="gcmp" style="width:auto"><option value="prev"${CMP==='prev'?' selected':''}>Contra el mes anterior</option><option value="anio"${CMP==='anio'?' selected':''}>Contra hace 12 meses</option></select><button class="btn dk" data-gnew="fijo">+ Gasto fijo</button></header>
   <div class="bx-b"><div class="g2c">
    <div><h4 class="bx-t">Últimos 12 meses</h4>${UI.barras(serie,['var(--c-gastos)','var(--c-deposito)','#b9b6ad'],kM)}${UI.leyenda([['Fijos','var(--c-gastos)'],['Depósito','var(--c-deposito)'],['Puntuales','#b9b6ad']])}
     <div class="kq kq3" style="margin-top:12px">${[['Este mes',ars(tot(cur))],[CMP==='anio'?'Hace 12 meses':'Mes anterior',ars(tot(cmp))],['Diferencia',`${tot(cur)-tot(cmp)>=0?'+':'−'} ${ars(Math.abs(tot(cur)-tot(cmp)))} ${dl(tot(cur),tot(cmp))}`]].map(([t,v])=>`<div><span>${t}</span><b>${v}</b></div>`).join('')}</div></div>
    <div><h4 class="bx-t">En qué se van este mes <span class="hint">· tocá una para ver o cargar</span></h4>${catsHTML(hoy,fij)}</div></div>
    ${F.length?`<details class="bx-more"><summary>Ver y editar los ${F.length} gastos fijos</summary><div class="wrap"><table><thead><tr><th>Qué</th><th>Categoría</th><th class="n">Por mes</th><th>Desde</th><th>Hasta</th><th></th></tr></thead><tbody>${F.map(g=>`<tr${activoEn(g,hoy)?'':' class="off"'}><td><b>${esc(g.descripcion||g.categoria)}</b>${g.nota?`<div class="hint">${esc(g.nota)}</div>`:''}</td><td class="hint">${esc(g.categoria)}</td><td class="n"><b>${ars(g.monto)}</b></td><td class="hint">${g.desde?mesTxt(g.desde):'—'}</td><td class="hint">${g.hasta?mesTxt(g.hasta):'sigue'}</td><td style="white-space:nowrap"><button class="lnk" data-ged="${g.id}">Editar</button> · <button class="lnk" data-gdel="${g.id}">Borrar</button></td></tr>`).join('')}</tbody></table></div></details>`:''}</div></section>
  <section class="bx" id="g-dep" style="--cc:var(--c-deposito)"><header class="bx-h"><i></i><h3>Depósito (LMC)</h3><span class="hint">se calcula solo con el stock real y las tarifas de LMC</span></header>
   <div class="bx-b">${UI.kpis([['m³ guardados hoy',eN(DEP.hoy,1),'','--c-deposito'],['Costo este mes',ars(dm.total),dl(dm.total,depMes(prevYm).total)+' contra el mes pasado','--c-deposito'],['m³ despachados este mes',eN(dm.sal,2),'','--c-deposito'],['Contenedores recibidos este mes',dm.rec,'','--c-deposito']])}
    <div class="g2c"><div><h4 class="bx-t">Costo por mes</h4>${UI.barras(depS,['var(--c-deposito)','#7fd0c4','#c9e9e4'],kM)}${UI.leyenda([['Almacenamiento','var(--c-deposito)'],['Entradas y salidas','#7fd0c4'],['API','#c9e9e4']])}</div>
     <div><h4 class="bx-t">m³ en el depósito</h4>${m3S.length>1?UI.linea(m3S.map(x=>x.m3),m3S.map(x=>new Date(x.d+'T12:00').toLocaleDateString('es-AR',{day:'numeric',month:'short'})),v=>eN(v,1)+' m³','var(--c-deposito)'):'<p class="hint">Todavía no hay movimientos de stock.</p>'}</div></div>
    ${DEP.sinMedida.length?`<p class="hint" style="margin:10px 0 0;color:#b26a00">${DEP.sinMedida.length} caja(s) sin medidas no suman m³ (cargalas en Maestro → Colores y cajas).</p>`:''}
    <p class="hint" style="margin:10px 0 0">Las tarifas de LMC (posición por día, ingreso del contenedor, preparación y envío) se cargan en <a href="#" data-ir="@envios">Para cargar → Costos y logística → Depósito y envíos</a>.</p><details class="bx-more" hidden><summary>Tarifas de Pailos</summary><div class="tars">${TARS.map(([k,t,u])=>`<label><span>${t}</span><span style="white-space:nowrap">${u} <input class="num" data-par="${k}" style="width:${u==='USD'?70:100}px" value="${P[k]!=null?(u==='USD'?String(P[k]).replace('.',','):Math.round(P[k]).toLocaleString('es-AR')):''}" inputmode="decimal"></span></label>`).join('')}</div><p class="hint">Más IVA. Tipo de cambio ${ars(P.tc)} (Configuración → Costos y parámetros).</p></details>
    ${meses.length?`<details class="bx-more"><summary>Detalle mes por mes</summary><div class="wrap"><table><thead><tr><th>Mes</th><th class="n">m³ al cierre</th><th class="n">Almacenamiento</th><th class="n">m³ despachados</th><th class="n">Salidas</th><th class="n">Recepción</th><th class="n">API</th><th class="n">Total</th></tr></thead><tbody>${meses.map(m=>{const x=depMes(m);return `<tr><td>${mesTxt(m+'-01')}${m===ym?' <span class="hint">(en curso)</span>':''}</td><td class="n">${eN(x.m3,1)}</td><td class="n">${ars(x.alm)}</td><td class="n">${eN(x.sal,2)}</td><td class="n">${ars(x.salida)}</td><td class="n">${x.rec?ars(x.recepcion):'—'}</td><td class="n">${x.canon?ars(x.canon):'—'}</td><td class="n"><b>${ars(x.total)}</b></td></tr>`}).join('')}</tbody></table></div></details>`:''}</div></section>
  <section class="bx" id="g-imp" style="--cc:var(--c-impuestos)"><header class="bx-h"><i></i><h3>Impuestos</h3><span class="hint">cuánto y cuándo se paga cada uno</span></header><div class="bx-b" id="gimp"><p class="hint">Calculando…</p></div></section>
  <section class="bx" id="g-uni" style="--cc:var(--c-config)"><header class="bx-h"><i></i><h3>Gastos puntuales</h3><span class="hint">se pagan una vez</span><span class="sp"></span><button class="btn dk" data-gnew="unico">+ Gasto puntual</button></header>
   <div class="bx-b">${U.length?`<div class="wrap"><table><thead><tr><th>Fecha</th><th>Qué</th><th>Categoría</th><th class="n">Monto</th><th></th></tr></thead><tbody>${U.sort((a,b)=>String(b.fecha).localeCompare(a.fecha)).map(g=>`<tr><td class="hint">${g.fecha?new Date(g.fecha+'T12:00').toLocaleDateString('es-AR'):'—'}</td><td><b>${esc(g.descripcion||g.categoria)}</b>${g.nota?`<div class="hint">${esc(g.nota)}</div>`:''}</td><td class="hint">${esc(g.categoria)}</td><td class="n"><b>${ars(g.monto)}</b></td><td style="white-space:nowrap"><button class="lnk" data-ged="${g.id}">Editar</button> · <button class="lnk" data-gdel="${g.id}">Borrar</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Todavía no hay gastos puntuales.</p>'}</div></section>
  <section class="bx" id="g-merc" style="--cc:var(--c-producto)"><header class="bx-h"><i></i><h3>Costo de la mercadería</h3><span class="hint">cada contenedor puesto en el depósito</span></header><div class="bx-b" id="gmerc"><p class="hint">Calculando…</p></div></section>`}

/* gastos fijos por categoría: están todas, aunque sea en $0; al tocar una se abre lo que tiene y se puede cargar */
function catsHTML(hoy,fij){const act=G.filter(g=>activoEn(g,hoy)),C=[...new Set([...CATS,...act.map(g=>g.categoria)])];
  const L=C.map(c=>{const it=act.filter(g=>g.categoria===c);return {c,it,v:it.reduce((a,g)=>a+(+g.monto),0)}}).sort((a,b)=>b.v-a.v);
  return `<div class="gcat">${L.map(x=>`<details${x.v?'':' class="cero"'}><summary><span>${esc(x.c)}</span><b>${ars(x.v)}</b><em>${fij?Math.round(x.v/fij*100):0}%</em><div class="tr"><i style="width:${fij?x.v/fij*100:0}%"></i></div></summary>
   <div class="gcat-b">${x.it.length?x.it.map(g=>`<div><span>${esc(g.descripcion||g.categoria)}</span><b>${ars(g.monto)}</b><button class="lnk" data-ged="${g.id}">Editar</button></div>`).join(''):`<p class="hint">${esc(HINT[x.c]||'Nada cargado todavía.')}</p>`}<button class="lnk" data-gcat="${esc(x.c)}">+ Cargar en ${esc(x.c)}</button></div></details>`).join('')}</div>`}

/* qué subió mucho de un mes al otro: cada categoría de fijos, el depósito y los puntuales (más de 25% y más de $30.000) */
function subas(){const M=ult12(),a=M[M.length-1],b=M[M.length-2],fa=finMes(a),fb=finMes(b),o=[];
  const cat=(d,c)=>G.filter(g=>activoEn(g,d)&&g.categoria===c).reduce((s,g)=>s+(+g.monto),0);
  const L=[...new Set(G.filter(g=>g.tipo==='fijo').map(g=>g.categoria))].map(c=>[c,cat(fa,c),cat(fb,c)]);
  if(DEP&&DEP.serie.length)L.push(['Depósito Pailos',depMes(a).total,depMes(b).total]);
  L.push(['Gastos puntuales',unicosMes(a),unicosMes(b)]);
  L.forEach(([t,x,y])=>{if(y>0&&x>y*1.25&&x-y>30000)o.push({t,a:x,b:y,p:Math.round((x-y)/y*100)})});return o}

/* vencimientos de impuestos: día de cada mes (cambia según el último número del CUIT), se pueden marcar como pagados */
const VDEF=[{k:'iva',t:'IVA (F.2002)',dia:20,on:1},{k:'iibb',t:'Ingresos Brutos',dia:15,on:1},{k:'f931',t:'Cargas sociales (F.931)',dia:10,on:1},{k:'gan',t:'Anticipo de Ganancias',dia:13,on:1},{k:'aut',t:'Autónomos / Monotributo',dia:5,on:0}];
let VC=null;
async function vcLoad(){if(VC)return VC;const {data}=await sb.from('config_tienda').select('value').eq('key','imp_venc').maybeSingle();try{VC=JSON.parse((data&&data.value)||'{}')||{}}catch(e){VC={}}return VC}
const vcSave=()=>sb.from('config_tienda').upsert({key:'imp_venc',value:JSON.stringify(VC)});
const ymOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
function proximos(){const h=new Date();h.setHours(0,0,0,0);return VDEF.map(x=>{const c=Object.assign({},x,(VC||{})[x.k]||{});
  let d=new Date(h.getFullYear(),h.getMonth(),+c.dia),per=ymOf(new Date(d.getFullYear(),d.getMonth()-1,15));
  if((c.pago||'')>=per||(h-d)/864e5>10){d=new Date(h.getFullYear(),h.getMonth()+1,+c.dia);per=ymOf(new Date(d.getFullYear(),d.getMonth()-1,15))}
  return Object.assign(c,{fecha:d,per,dias:Math.round((d-h)/864e5),pagado:(c.pago||'')>=per})})}

/* punto de equilibrio: número grande + barra del mes + a dónde va cada $100 (cada renglón lleva a su lugar) */
let SIMV=null;
const destino=t=>/Ingresos Brutos|impuesto|IVA/i.test(t)?['g-imp','Impuestos']:/Dep[oó]sito/i.test(t)?['g-dep','Depósito']:/producto/i.test(t)?['g-merc','Mercadería']:/Cobro|comisi/i.test(t)?['@rent','Reglas de precio']:/Marketing/i.test(t)?['@campanias','Anuncios']:/Env[ií]o/i.test(t)?['@envios','Envíos']:null;
const COLS=['var(--c-producto)','#5a8fd8','var(--c-impuestos)','var(--c-anuncios)','#e9a23b','#9aa3ad','#c58f6b','var(--c-deposito)','#b9b6ad'];
async function equilibrio(){const w=$('#m').querySelector('#gpe');if(!w)return;await MG.cargar();if(!w.isConnected)return;
  /* promedio ponderado por lo que trae el contenedor: cada producto pesa según cuántas unidades se van a vender */
  const C=(typeof prods!=='undefined'?prods:[]).filter(p=>p.activo&&+p.precio_lista>0).map(p=>{const c=MG.cuentas(p.id,+p.precio_lista,{medio:'mix'}),x=MG.R[p.id];if(!c)return null;const q=x&&x.i?Math.max(0.0001,(+x.i.cant||0)/(x.pz||1)):1;
    return {...c,venta:c.venta*q,costo:c.costo*q,galpon:c.galpon*q,antes:c.antes*q,gs:c.gs.map(([t,v])=>[t,v*q])}}).filter(Boolean);
  if(!C.length){w.innerHTML='<p class="hint">No hay productos publicados con costo para calcular.</p>';const d0=document.querySelector('#gdia');if(d0)d0.innerHTML='<p class="hint">Hace falta al menos un producto publicado con costo.</p>';return}
  const venta=C.reduce((a,c)=>a+c.venta,0),k=v=>venta>0?v/venta*100:0;
  const partes=[['El producto (fábrica, flete, aduana)',C.reduce((a,c)=>a+c.costo,0)]];
  const g={};C.forEach(c=>c.gs.forEach(([t,v])=>{const n=/^Env[ií]o/.test(t)?'Envío al cliente (en cada venta)':/^Cobro/.test(t)?'Cobrar (comisiones de pago)':t.replace(/ \(.*\)$/,'');g[n]=(g[n]||0)+v}));Object.entries(g).forEach(e=>{if(e[1]>0)partes.push(e)});
  partes.push(['Depósito mientras se vende',C.reduce((a,c)=>a+c.galpon,0)]);
  const hoy=hoyISO(),act=G.filter(g=>activoEn(g,hoy)),fCats=[...new Set([...CATS,...act.map(g=>g.categoria)])].map(c=>[c,act.filter(g=>g.categoria===c).reduce((a,g)=>a+(+g.monto),0)]).sort((a,b)=>b[1]-a[1]);
  const cm=C.reduce((a,c)=>a+c.antes,0)/venta,sueC=act.some(g=>/sueldo/i.test((g.categoria||'')+' '+(g.descripcion||''))),sueM=1||sueC||typeof ECO==='undefined'?0:(+(ECO.par||{}).estructuraMes||0)*(+ST.tc||+(ECO.par||{}).tc||0),
    fij=fijosMes(hoyISO())+depMes(hoyISO().slice(0,7)).total+sueM,need=cm>0?fij/cm:null,vpu=venta/C.length;
  let vMes=0,v30=0;try{const V=await ventasRent();const ym=hoyISO().slice(0,7),t30=Date.now()-30*864e5;vMes=V.filter(v=>String(v.f).slice(0,7)===ym).reduce((a,v)=>a+v.venta,0);v30=V.filter(v=>new Date(v.f)>=t30).reduce((a,v)=>a+v.venta,0)}catch(e){}
  if(!w.isConnected)return;const pr=need?Math.min(1,vMes/need):0,dmT=depMes(hoy.slice(0,7)).total,fCat=[...fCats,['Depósito LMC (por mes)',dmT]].concat(sueM?[['Tu sueldo (de Costos de importación y venta)',sueM]]:[]).sort((a,b)=>b[1]-a[1]);
  /* gastos fijos por cada $100: lo que costaron los fijos del mes dividido lo vendido en los últimos 30 días */
  const fp=v30>0?fij/v30*100:null;
  /* en lo proyectado, los fijos se reparten contra la venta proyectada por mes: lo que traen los contenedores abiertos, a precio de la tienda, en los meses de rotación */
  const vProy=(typeof prods!=='undefined'?prods:[]).filter(p=>p.activo&&+p.precio_lista>0).reduce((a,p)=>{const x=MG.R[p.id];return x&&x.i&&x.p&&x.p.meses?a+(+x.i.cant||0)/(x.pz||1)*(+p.precio_lista)/(1+x.p.iva)/x.p.meses:a},0),fpP=vProy>0?fij/vProy*100:fp,qd=cm*100-(fpP||0);
  /* punto de equilibrio en dos versiones: proyectado (supuestos) y real (lo que dejaron las ventas de los últimos 90 días) */
  const RL=await realCien();if(!w.isConnected)return;const cmR=RL?RL.ganancia/100:null,needR=cmR>0?fij/cmR:null;
  const caja=(tit,sub,nd,c,col)=>{const p=nd?Math.min(1,vMes/nd):0;return `<div class="eq-c" style="--tc:${col}"><span class="eq-t">${tit}</span><span class="hint">${sub}</span>
    ${nd?`<b class="eq-n">${ars(nd)}</b><span class="hint">por mes, sin IVA (${ars(nd*1.21)} con IVA) · de cada $100, antes de los gastos fijos, te quedan <b>$${eN(c*100,1)}</b></span>
     <div class="eq-bar"><i style="width:${p*100}%;background:${p>=1?'var(--c-stock)':col}"></i></div>
     <div class="eq-bl"><span>Este mes llevás <b>${ars(vMes)}</b></span><span>${p>=1?'<b class="pos">¡Cubierto!</b>':`faltan <b>${ars(nd-vMes)}</b>`}</span></div>`
    :c!=null&&c<=0?`<b class="eq-n neg">No se llega</b><span class="hint">Con estos números cada venta pierde plata: ningún volumen cubre los fijos.</span>`
    :`<b class="eq-n" style="color:#9aa3ad">—</b><span class="hint">${fij>0?'Todavía no hay ventas en los últimos 90 días.':'Cargá los gastos fijos para calcularlo.'}</span>`}</div>`};
  /* lo real: sale de las ventas de los últimos 90 días (costo, comisiones, IIBB, envío) y del gasto cargado en anuncios; por mes = 90 días ÷ 3 */
  const baseR=RL?RL.venta/3:0,fpR=baseR>0?fij/baseR*100:null,qR=RL?RL.ganancia-(fpR||0):null;
  /* real y proyectado se arman igual: punto de equilibrio a la izquierda; a la derecha cada $100 y cuánto es en pesos por mes */
  const bloque=({id,cls,tit,sub,cj,h,filas,fpx,q,base,nota})=>{const pm=v=>base>0&&v!=null?`<small class="hint" style="display:block;font-weight:400">${ars(v/100*base)} por mes</small>`:'';
    return `<div class="eq-blk ${cls||''}"${id?` id="${id}"`:''}><h4 class="bx-t" style="margin-top:0">${tit} <span class="hint">· ${sub}</span></h4><div class="g2c"><div>${cj}</div>
    <div><h4 class="bx-t" style="margin-top:0">${h}</h4>
    <div class="st100">${filas.map(([t,v],i)=>v>0?`<i style="width:${v}%;background:${COLS[i%COLS.length]}" title="${esc(t)}: $${eN(v,1)}"></i>`:'').join('')}${fpx?`<i style="width:${Math.max(0,Math.min(100,fpx))}%;background:var(--c-gastos)" title="Gastos fijos"></i>`:''}${q!=null?`<i style="width:${Math.max(0,q)}%;background:var(--c-stock)" title="Te queda"></i>`:''}</div>
    <div class="l100">${filas.map(([t,v],i)=>{const d=destino(t);return `<${d?'button':'div'} class="r100"${d?` data-ir="${d[0]}"`:''}><i style="background:${COLS[i%COLS.length]}"></i><span>${esc(t)}${d?` <small>→ ${d[1]}</small>`:''}</span><b>${v==null?'<span class="hint" style="font-weight:400">sin datos</span>':'$'+eN(v,1)}${pm(v)}</b></${d?'button':'div'}>`}).join('')}
     <details class="r100d"><summary class="r100"><i style="background:var(--c-gastos)"></i><span>Gastos fijos: sueldos, alquiler, depósito… <small>▾ ver cuáles</small></span><b>${fpx==null?(fij?'—':'$0'):'$'+eN(fpx,1)}<small class="hint" style="display:block;font-weight:400">${ars(fij)} por mes</small></b></summary>
      <div class="gcat-b">${fij?'':'<p class="hint">Todavía no cargaste ningún gasto fijo, por eso da $0.</p>'}${fCat.map(([c,v])=>`<div class="${v?'':'cero'}"><span>${esc(c)}</span><b>${fpx==null||!(base>0)?ars(v):'$'+eN(v/base*100,1)}</b></div>`).join('')}<button class="lnk" data-ir="g-fij">Cargar o editar gastos fijos →</button></div></details>
     <div class="r100 tot"><i style="background:var(--c-stock)"></i><span>Te queda de ganancia</span><b class="${q<0?'neg':''}">${q==null?'—':'$'+eN(q,1)}${q!=null&&base>0?`<small class="hint" style="display:block;font-weight:400">${ars(q/100*base)} por mes</small>`:''}</b></div></div>
    <p class="hint" style="margin:8px 0 0">${nota}</p></div></div></div>`};
  const filasR=partes.map(([t])=>[t,RL?(v=>v===undefined?null:v)(realDe(RL,t)):null]);
  const realHTML=`${fij>0?`<div class="kq kq3" style="margin:0 0 12px"><div><span>Gastos fijos, sueldo y depósito por mes</span><b>${ars(fij)}</b></div><div><span>Vendiste en 30 días</span><b>${ars(v30)} sin IVA</b></div><div><span>Este mes llevás</span><b>${ars(vMes)}</b></div></div>`:''}
   ${bloque({id:'eq-real-src',tit:'Lo real',sub:RL?`lo que pasó de verdad en ${RL.n} venta${RL.n>1?'s':''} de los últimos 90 días`:'todavía no hay ventas en los últimos 90 días: cuando haya, se completa solo',
     cj:caja('Punto de equilibrio real',RL?`con lo que dejaron de verdad ${RL.n} venta${RL.n>1?'s':''}`:'se calcula con las ventas reales',needR,cmR,'#8e5cd9'),h:'En qué se fue cada $100 que vendiste',
     filas:filasR,fpx:fpR,q:qR,base:baseR,nota:`Por mes = lo vendido en los últimos 90 días ÷ 3${RL?` (${ars(baseR)} sin IVA por mes)`:''}. Marketing es el gasto cargado en Anuncios. Garantía, roturas y depósito por venta todavía no se miden: dicen "sin datos" y no se restan.`})}
   ${needR&&need?`<p class="eq-dif">${needR>need*1.05?`En la realidad hace falta vender <b class="neg">${ars(needR-need)} más por mes</b> de lo proyectado: cada venta deja menos de lo que se supuso.`:needR<need*0.95?`En la realidad alcanza con vender <b class="pos">${ars(need-needR)} menos por mes</b> que lo proyectado: las ventas dejan más de lo que se supuso.`:'Lo real y lo proyectado coinciden.'} El detalle, renglón por renglón, está en "Real contra proyectado".</p>`:''}`;
  w.innerHTML=`${bloque({cls:'eq-proy',tit:'Lo proyectado de la tienda',sub:'precios de lista de la tienda hoy + costos y supuestos del contenedor (Costos de importación y venta). No es el mismo número que el resumen del contenedor, que usa los precios cargados en el contenedor.',
     cj:caja('Punto de equilibrio proyectado','si se vende a los precios de la tienda y los costos salen como se supuso',need,cm,'var(--c-ventas)'),h:'En qué se iría cada $100 que vende la tienda (proyectado)',
     filas:partes.map(([t,v])=>[t,k(v)]),fpx:fpP,q:qd,base:vProy,nota:`Promedio de los productos publicados, a precio de lista de la tienda, con el costo de cada uno según su contenedor. Por mes = la venta proyectada: ${ars(vProy)} sin IVA (lo que traen los contenedores, a precio de la tienda, repartido en los meses de rotación). Tocá un renglón para ir a su detalle.`})}
   <div class="eq-sim" style="margin-top:14px"><label>Probá: si vendo por mes $ <input class="num" id="gsim" style="width:140px" value="${SIMV?Math.round(SIMV).toLocaleString('es-AR'):need?Math.round(need*1.2).toLocaleString('es-AR'):''}" inputmode="numeric"> sin IVA</label><p id="gsimr"></p></div>`;
  {const gr=$('#m').querySelector('#greal');if(gr){gr.innerHTML=realHTML;ir(gr)}}
  /* por mes, para las curvas de Real contra proyectado */
  let VV=[],AD={};try{VV=await ventasRent();const {data}=await sb.from('ads_campania').select('gasto,fecha');(data||[]).forEach(a=>{const m=String(a.fecha).slice(0,7);AD[m]=(AD[m]||0)+(+a.gasto||0)})}catch(e){}
  if(!w.isConnected)return;
  if(window.PROY)try{PROY(w,{vProy,need,v30,vMes,fij,qd,cm})}catch(e){console.warn('proy',e)}
  const inp=w.querySelector('#gsim'),out=w.querySelector('#gsimr'),go=()=>{const v=+String(inp.value).replace(/\D/g,'')||0;SIMV=v||null;const lin=(t,c)=>{const r=v*c-fij;return `<div><b>${t}:</b> te quedarían ${ars(v*c)} − ${ars(fij)} de fijos = <b class="${r<0?'neg':'pos'}">${r<0?'perdés '+ars(-r):'ganás '+ars(r)}</b> por mes</div>`};out.innerHTML=v?lin('Proyectado',cm)+(cmR!=null?lin('Real',cmR):''):''};inp.oninput=go;go();ir(w);diag({partes,k,fp:fpR,qd,vMes,need:needR||need,needP:need,fij,v30,cm,RL,VV,AD,vProy})}

/* ¿está sano? cada renglón de los $100 contra un rango de referencia (orientativo, para e-commerce de muebles importados) */
const RANG=[[/producto/i,50,60,'hasta $50'],[/Cobr/i,7,10,'hasta $7'],[/Ingresos Brutos/i,5,6,'hasta $5'],[/Marketing/i,15,22,'hasta $15'],[/Env[ií]o/i,8,12,'hasta $8'],[/Garant/i,3,5,'hasta $3'],[/Dep[oó]sito/i,5,8,'hasta $5'],[/Comisi[oó]n de venta/i,8,12,'hasta $8']];
/* lo real de los últimos 90 días, por cada $100 vendidos sin IVA: sale de las ventas (costo, comisiones, envío, IIBB) y del gasto cargado en anuncios */
async function realCien(){try{const V=await ventasRent(),t90=Date.now()-90*864e5,X=V.filter(v=>new Date(v.f)>=t90&&v.canal!=='may'),vt=X.reduce((a,v)=>a+v.venta,0);if(!(vt>0))return null;
  const S=k=>X.reduce((a,v)=>a+(+v[k]||0),0);let ads=0;try{const {data}=await sb.from('ads_campania').select('gasto,fecha').gte('fecha',new Date(t90).toISOString().slice(0,10));ads=(data||[]).reduce((a,g)=>a+(+g.gasto||0),0)}catch(e){}
  return {n:X.length,venta:vt,producto:S('cprod')/vt*100,cobro:S('com')/vt*100,iibb:S('iibb')/vt*100,envio:S('env')/vt*100,envioEst:X.some(v=>!(v.tk&&v.tk.lmc)),mkt:ads/vt*100,ganancia:(S('g')-ads)/vt*100}}catch(e){return null}}
const realDe=(RL,t)=>!RL?null:/producto/i.test(t)?RL.producto:/Cobr/i.test(t)?RL.cobro:/Ingresos Brutos/i.test(t)?RL.iibb:/Env[ií]o/i.test(t)?RL.envio:/Marketing/i.test(t)?RL.mkt:undefined;
function diag(D){const w=$('#m').querySelector('#gdia');if(!w)return;const fl=[];
  /* el semáforo mira lo real cuando hay; si no, lo proyectado (y lo dice) */
  const num=v=>typeof v==='number'&&isFinite(v),gr=(R,v)=>!R?'ok':v<=R[1]?'ok':v<=R[2]?'warn':'bad';
  const L=D.partes.map(([t,v])=>{const x=D.k(v),R=RANG.find(r=>r[0].test(t)),r=realDe(D.RL,t),usa=num(r)?r:x;return {t:/^Env[ií]o/.test(t)?'Envío al cliente (en cada venta)':t,x,ref:R?R[3]:'—',g:gr(R,usa),r,deReal:num(r)}});
  if(D.fp!=null)L.push({t:'Gastos fijos (sueldos, alquiler, depósito…)',x:D.fp,ref:'hasta $20',g:D.fp<=20?'ok':D.fp<=30?'warn':'bad',r:D.fp,fijo:1,deReal:true});
  {const r=D.RL?D.RL.ganancia-(D.fp||0):null,usa=num(r)?r:D.qd;L.push({t:'Te queda de ganancia',x:D.qd,ref:'$10 o más',g:usa>=10?'ok':usa>=3?'warn':'bad',tot:1,r,deReal:num(r)});if(num(r))D.qd=r}
  const malo=L.filter(x=>x.g==='bad'&&!x.tot),ojo=L.filter(x=>x.g==='warn'&&!x.tot);
  if(D.qd<0)fl.push(['bad',`Hoy, de cada $100 que vendés <b>perdés $${eN(-D.qd,1)}</b>.`]);else if(D.qd<10)fl.push(['warn',`De cada $100 que vendés te quedan sólo $${eN(D.qd,1)} de ganancia (lo sano es $10 o más).`]);
  if(D.need&&D.fij>0)fl.push(D.vMes>=D.need?['ok',`Este mes ya cubriste los gastos fijos (${ars(D.vMes)} de ${ars(D.need)}).`]:['warn',`Este mes llevás ${ars(D.vMes)}: faltan ${ars(D.need-D.vMes)} para cubrir los fijos.`]);
  if(!D.fij)fl.push(['warn','No hay gastos fijos cargados: la ganancia se ve más grande de lo que es. Cargá sueldos, alquiler, contador…']);
  const vv=x=>x.deReal&&num(x.r)?x.r:x.x,qn=x=>x.deReal?'':' (según lo proyectado)';
  malo.forEach(x=>fl.push(['bad',`<b>${esc(x.t)}</b> se lleva $${eN(vv(x),1)} de cada $100${qn(x)}: es mucho (${x.ref}).`]));
  ojo.forEach(x=>fl.push(['warn',`<b>${esc(x.t)}</b>: $${eN(vv(x),1)} de cada $100${qn(x)}, un poco alto (${x.ref}).`]));
  const SU=typeof subas==='function'?subas():[];SU.forEach(s=>fl.push(['warn',`${esc(s.t)} subió ${s.p}% contra el mes pasado.`]));
  if(!malo.length&&!ojo.length&&D.qd>=10)fl.push(['ok','Todos los costos están en rangos razonables.']);
  const est=malo.length||D.qd<0?'bad':ojo.length||D.qd<10?'warn':'ok',VT={ok:['Está sano','#1baf7a','rgba(27,175,122,.09)'],warn:['Anda, pero hay cosas para mirar','#d68910','rgba(214,137,16,.09)'],bad:['Hay algo que no cierra','#c0392b','rgba(192,57,43,.08)']}[est];
  w.innerHTML=`<div class="tver" style="border-color:${VT[1]};background:${VT[2]}"><div class="tver-h"><span class="tver-d" style="background:${VT[1]}"></span><b>${VT[0]}</b><button class="btn" type="button" id="tv_x" title="Cerrar este cartel" style="margin-left:auto;width:30px;height:30px;padding:0;border-radius:50%">×</button></div><ul>${fl.map(([g,t])=>`<li class="t-${g}">${t}</li>`).join('')}</ul><div id="giar"></div></div>
   <div class="wrap"><table class="dg-t"><thead><tr><th>De cada $100 que vendés (sin IVA)</th><th class="n" title="Precios de lista de la tienda + costos y supuestos del contenedor">Proyectado (tienda)</th><th class="n" title="Lo que pasó de verdad en las ventas de los últimos 90 días">Real (90 días)</th><th class="n">Desvío</th><th style="width:130px"><span class="dg-lg"><i style="background:#9aa3ad"></i>proy. <i style="background:#8e5cd9"></i>real</span></th><th>Lo razonable</th><th>Cómo está</th></tr></thead><tbody>
   ${L.map(x=>{const dv=!x.fijo&&num(x.r)&&num(x.x)?x.r-x.x:null,malo=dv!=null&&(x.tot?dv<-0.5:dv>0.5),bueno=dv!=null&&(x.tot?dv>0.5:dv<-0.5),bw=v=>Math.max(0,Math.min(100,v));
    return `<tr${x.tot?' class="tot"':''}><td>${x.tot?'<b>'+esc(x.t)+'</b>':esc(x.t)}</td><td class="n">${x.fijo?'<span class="hint">—</span>':`<span class="${x.x<0?'neg':''}">$${eN(x.x,1)}</span>`}</td>
    <td class="n">${x.r===undefined?'<span class="hint">sin datos todavía</span>':x.r==null?`<span class="hint">${D.RL?'—':'sin ventas'}</span>`:`<b class="${x.r<0?'neg':''}">$${eN(x.r,1)}</b>${/Env/.test(x.t)&&D.RL&&D.RL.envioEst?'<div class="hint">estimado</div>':''}`}</td>
    <td class="n">${dv==null?'<span class="hint">—</span>':`<b class="${malo?'neg':bueno?'pos':''}">${dv>0?'+':dv<0?'−':''}$${eN(Math.abs(dv),1)}</b>`}</td>
    <td><div class="dg-2b">${x.fijo?'':`<i style="width:${bw(x.x)}%;background:#9aa3ad"></i>`}${num(x.r)?`<i style="width:${bw(x.r)}%;background:#8e5cd9"></i>`:''}</div></td>
    <td class="hint">${x.ref}</td><td><span class="dg-s dg-${x.g}">${x.g==='ok'?'bien':x.g==='warn'?(x.tot?'poco':'ojo'):(x.tot?'bajo':'alto')}</span>${x.deReal?'':'<div class="hint" style="font-size:11px">según lo proyectado</div>'}</td></tr>`}).join('')}</tbody></table></div>
   <p class="hint" style="margin:8px 0 0"><b>Desvío</b> = real − proyectado, en pesos de cada $100 vendidos. En rojo, lo que salió peor de lo que se supuso (un costo más alto o una ganancia más baja); en verde, mejor.</p>
   <p class="hint" style="margin:8px 0 0"><b>Proyectado (tienda)</b> = los precios de lista de la tienda con los costos y supuestos del contenedor (Costos de importación y venta) (marketing, envío, garantía… todavía estimados). <b>Real</b> = lo que salió de verdad en ${D.RL?D.RL.n+' ventas de los últimos 90 días':'las ventas (todavía no hay)'}: costo de lo vendido, comisiones reales de Mercado Pago, Ingresos Brutos, envío (el costo de LMC cuando ya está; si no, estimado) y el gasto cargado en anuncios. Garantía y depósito todavía no tienen un número real por venta.</p>
   <p class="hint" style="margin:6px 0 0">Los rangos son una referencia aproximada para una tienda online de muebles importados, no una regla. El envío está acá y no en gastos fijos porque se paga <b>en cada venta</b>: si vendés el doble, pagás el doble. Los fletes que pagás igual todos los meses (vendas o no) van en Gastos fijos → Envíos y fletes.</p><div id="gcurva"></div>`;
  /* el cartel se puede cerrar; vuelve a aparecer sólo si cambia lo que dice */
  {const tv=w.querySelector('.tver'),sig=est+'|'+fl.map(x=>x[1]).join('|').replace(/<[^>]+>/g,'');let K='';try{K=localStorage.getItem('rentab_tver')||''}catch(e){}
   const ver=()=>{tv.style.display='';const l=w.querySelector('#tv_show');if(l)l.remove()},ocultar=()=>{tv.style.display='none';if(!w.querySelector('#tv_show')){tv.insertAdjacentHTML('beforebegin','<button class="lnk" id="tv_show" style="margin:0 0 8px">Mostrar el diagnóstico ('+esc(VT[0])+')</button>');w.querySelector('#tv_show').onclick=()=>{try{localStorage.removeItem('rentab_tver')}catch(e){}ver()}}};
   if(K===sig)ocultar();{const gb=$('#m').querySelector('#gia');if(gb)gb.addEventListener('click',ver)}w.querySelector('#tv_x').onclick=()=>{try{localStorage.setItem('rentab_tver',sig)}catch(e){}ocultar()}}
  try{curvas(D)}catch(e){console.warn('curvas',e)}
  const b=$('#m').querySelector('#gia');if(b)b.onclick=()=>iaOpina(`Analizá la salud de mi tienda online de muebles importados y decime si los números son razonables, qué es raro y qué harías. Corto, máximo 5 puntos. De cada $100 vendidos sin IVA: ${L.map(x=>x.t.replace(/ \(.*\)/,'')+' $'+eN(x.x,1)).join('; ')}. Gastos fijos del mes ${ars(D.fij)}. Ventas últimos 30 días ${ars(D.v30)} sin IVA. Punto de equilibrio ${D.need?ars(D.need):'sin calcular'} por mes; este mes llevo ${ars(D.vMes)}.`.slice(0,1000),w.querySelector('#giar'),b)}

/* curvas de Real contra proyectado: por mes, venta y ganancia real contra lo proyectado de la tienda y el punto de equilibrio */
function curvas(D){const w=$('#m').querySelector('#gcurva');if(!w)return;const VV=D.VV||[];
  const M=ult12().slice(-6),first=VV.reduce((a,v)=>{const m=String(v.f).slice(0,7);return !a||m<a?m:a},null);
  const por=m=>VV.filter(v=>String(v.f).slice(0,7)===m),S=(a,k)=>a.reduce((s,v)=>s+(+v[k]||0),0);
  const vR=M.map(m=>first&&m>=first?S(por(m),'venta'):null),gR=M.map(m=>first&&m>=first?S(por(m),'g')-((D.AD||{})[m]||0)-D.fij:null);
  const vP=M.map(()=>D.vProy||null),gP=M.map(()=>D.vProy?D.vProy*D.cm-D.fij:null),eq=M.map(()=>D.needP||null);
  const kM2=v=>{const a=Math.abs(v),s=v<0?'−':'';return a>=1e6?s+'$'+(a/1e6).toFixed(1).replace('.',',')+' M':s+'$'+Math.round(a/1e3)+' mil'};
  const graf=(tit,sub,SR)=>{const W=520,H=210,L=64,R=12,T=14,B=26,iw=W-L-R,ih=H-T-B,all=SR.flatMap(s=>s.v).filter(v=>v!=null),mx=Math.max(1,...all),mn=Math.min(0,...all),rg=mx-mn||1,y=v=>T+(mx-v)/rg*ih,x=i=>L+i/(M.length-1)*iw;
    const tk=[mn,0,mx/2,mx].filter((v,i,a)=>a.indexOf(v)===i&&(v===0||Math.abs(v)>rg*0.08));
    return `<div><h4 class="bx-t" style="margin:0">${tit}</h4><p class="hint" style="margin:0 0 4px">${sub}</p><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(tit)}">
     ${tk.map(v=>`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="${v===0?'#bdbab3':'#ebe9e4'}"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="#77756F">${kM2(v)}</text>`).join('')}
     ${SR.map(s=>{const P=s.v.map((v,i)=>v==null?null:[x(i),y(v),v,i]).filter(Boolean);return `${P.length>1?`<polyline points="${P.map(p=>p[0]+','+p[1]).join(' ')}" fill="none" stroke="${s.c}" stroke-width="2"${s.d?` stroke-dasharray="${s.d}"`:''} stroke-linejoin="round"/>`:''}${s.d?'':P.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${s.c}" stroke="#fff" stroke-width="2"><title>${mesCorto(M[p[3]])} · ${s.n}: ${ars(p[2])}</title></circle>`).join('')}`}).join('')}
     ${M.map((m,i)=>`<text x="${x(i)}" y="${H-7}" text-anchor="middle" font-size="11" fill="#77756F">${mesCorto(m)}</text>`).join('')}</svg>
     <div class="ileg">${SR.map(s=>`<span><i style="background:${s.c}${s.d?';height:2px':''}"></i>${s.n}</span>`).join('')}</div></div>`};
  w.innerHTML=`<div class="g2c" style="margin-top:16px">
   ${graf('Venta por mes (sin IVA)','lo vendido de verdad contra lo proyectado y lo que hace falta para no perder',[{n:'Real',v:vR,c:'#8e5cd9'},{n:'Proyectado (tienda)',v:vP,c:'#9aa3ad',d:'6 4'},{n:'Punto de equilibrio',v:eq,c:'#2f6fdf',d:'2 4'}])}
   ${graf('Ganancia por mes (después de los gastos fijos)','lo que quedó de verdad cada mes contra lo proyectado',[{n:'Real',v:gR,c:'#1baf7a'},{n:'Proyectado (tienda)',v:gP,c:'#9aa3ad',d:'6 4'}])}</div>
   <p class="hint" style="margin:6px 0 0">${first?'Lo real arranca el mes de la primera venta. ':'Todavía no hay ventas: cuando haya, aparece la línea de lo real. '}Ganancia real = lo que dejaron las ventas − anuncios − gastos fijos del mes (se usan los fijos de hoy). Lo proyectado es un promedio por mes, por eso es una línea recta.</p>`}

/* impuestos que generan las ventas: IVA (va a ARCA), Ingresos Brutos e impuesto al cheque, por mes */
async function impuestos(){const w=$('#m').querySelector('#gimp');if(!w)return;let V=[];await vcLoad().catch(()=>{VC={}});try{V=await ventasRent()}catch(e){}if(!w.isConnected)return;
  const M=ult12().slice(-6),S=(a,f)=>a.reduce((s,v)=>s+f(v),0),por=m=>V.filter(v=>String(v.f).slice(0,7)===m);
  const ser=M.map(m=>{const x=por(m);return {l:mesCorto(m),v:[S(x,v=>v.total-v.venta),S(x,v=>v.iibb||0),S(x,v=>v.chq||0)]}});
  const cur=ser[ser.length-1],fijImp=G.filter(g=>g.categoria==='Impuestos fijos'&&activoEn(g,hoyISO())).reduce((a,g)=>a+(+g.monto),0);
  w.innerHTML=`${UI.kpis([['IVA de las ventas (este mes)',ars(cur.v[0]),'lo cobrás y va a ARCA','--c-impuestos'],['Ingresos Brutos',ars(cur.v[1]),'','--c-impuestos'],['Impuesto al cheque',ars(cur.v[2]),'','--c-impuestos'],['Impuestos fijos cargados',ars(fijImp),'categoría "Impuestos fijos"','--c-impuestos']])}
   <h4 class="bx-t" style="margin-top:6px">Próximos vencimientos</h4>${venc(ser,M)}
   <div class="g2c" style="margin-top:16px"><div><h4 class="bx-t">Últimos 6 meses</h4>${UI.barras(ser,['#e7a0a8','var(--c-impuestos)','#8c2f3a'],kM)}${UI.leyenda([['IVA','#e7a0a8'],['Ingresos Brutos','var(--c-impuestos)'],['Cheque','#8c2f3a']])}</div>
    <div><h4 class="bx-t">Para tener en cuenta</h4><ul class="bx-ul"><li>El <b>IVA</b> no es tuyo: lo cobrás y se paga a ARCA (menos el IVA de lo que compraste). El monto de arriba es el máximo: el contador te dice el final.</li><li>Los días de vencimiento dependen del <b>último número del CUIT</b>: ajustalos una vez con el calendario de ARCA y quedan.</li><li><b>Ingresos Brutos</b> y el <b>cheque</b> sí son costo: ya se descuentan en la ganancia de cada venta.</li><li>El <b>impuesto a las Ganancias</b> (estimado) está en <button class="lnk" data-ir="@resultados">Estado de resultados</button>.</li></ul></div></div>`;ir(w);
  w.querySelectorAll('[data-vpag]').forEach(b=>b.onclick=async()=>{const k=b.dataset.vpag;VC[k]=Object.assign({},VC[k],{pago:b.dataset.per});await vcSave();toast('Marcado como pagado');impuestos()});
  w.querySelectorAll('[data-vc]').forEach(i=>i.onchange=async()=>{const [k,f]=i.dataset.vc.split('.');VC[k]=Object.assign({},VC[k]);VC[k][f]=i.type==='checkbox'?(i.checked?1:0):(f==='monto'?(+String(i.value).replace(/\D/g,'')||null):Math.min(28,Math.max(1,+i.value||1)));await vcSave();toast('Guardado');impuestos()})}
function venc(ser,M){const P=proximos(),mon={},cs=G.filter(g=>g.categoria==='Cargas sociales (F.931)'&&activoEn(g,hoyISO())).reduce((a,g)=>a+(+g.monto),0);
  M.forEach((m,i)=>mon[m]=ser[i].v);
  const est=x=>{const v=mon[x.per]||[0,0,0];return x.monto?+x.monto:x.k==='iva'?v[0]:x.k==='iibb'?v[1]:x.k==='f931'?cs:null};
  return `<div class="vnc">${P.filter(x=>+x.on).sort((a,b)=>a.fecha-b.fecha).map(x=>{const m=est(x),cl=x.pagado?'ok':x.dias<0?'bad':x.dias<=5?'warn':'';
   return `<div class="vnc-r ${cl}"><div class="vnc-d"><b>${x.fecha.getDate()}</b><span>${x.fecha.toLocaleDateString('es-AR',{month:'short'}).replace('.','')}</span></div><div><b>${esc(x.t)}</b><div class="hint">de ${mesTxt(x.per+'-01')} · ${x.pagado?'pagado ✓':x.dias<0?`venció hace ${-x.dias} día${x.dias===-1?'':'s'}`:x.dias===0?'vence hoy':`faltan ${x.dias} día${x.dias===1?'':'s'}`}</div></div><b class="n">${m==null?'<span class="hint">a definir</span>':x.k==='f931'&&!m?'<span class="hint">$0 · sin sueldos cargados</span>':ars(m)}</b>${x.pagado?'':`<button class="btn" data-vpag="${x.k}" data-per="${x.per}">Ya lo pagué</button>`}</div>`}).join('')}</div>
   <details class="bx-more"><summary>Ajustar días y montos</summary><div class="wrap"><table><thead><tr><th>Impuesto</th><th>Lo pago</th><th>Día que vence</th><th>Monto fijo (opcional)</th></tr></thead><tbody>${P.map(x=>`<tr><td>${esc(x.t)}</td><td><input type="checkbox" data-vc="${x.k}.on"${+x.on?' checked':''}></td><td><input class="num" style="width:60px" data-vc="${x.k}.dia" value="${x.dia}" inputmode="numeric"></td><td><input class="num" style="width:120px" data-vc="${x.k}.monto" value="${x.monto?Math.round(x.monto).toLocaleString('es-AR'):''}" placeholder="${x.k==='iva'||x.k==='iibb'?'se calcula solo':x.k==='f931'?'sale de Cargas sociales':'ej. el anticipo'}" inputmode="numeric"></td></tr>`).join('')}</tbody></table></div><p class="hint">Si el día cae feriado o fin de semana, pasa al día hábil siguiente.</p></details>`}

function ir(root){(root||$('#m')).querySelectorAll('[data-ir]').forEach(b=>b.onclick=e=>{e.preventDefault();const k=b.dataset.ir;if(k[0]==='@'){tab=k.slice(1);draw();return}const t=document.getElementById(k);if(t){t.scrollIntoView({behavior:'smooth',block:'start'});t.classList.add('bx-fl');setTimeout(()=>t.classList.remove('bx-fl'),1400)}})}

async function mercaderia(){const w=$('#m').querySelector('#gmerc');if(!w)return;
  const PE=(ECO.ped||[]).filter(p=>p.estado!=='cerrado'),tc=+P.tc||1;
  w.innerHTML=PE.length?`<div class="wrap"><table><thead><tr><th>Contenedor</th><th>Estado</th><th class="n">Unidades</th><th class="n">Costo total</th><th class="n">Plata a poner (con IVA y percepciones)</th><th></th></tr></thead><tbody>${PE.map(pe=>{const r=ecoCalc(pe);return `<tr><td><b>${esc(pe.nombre)}</b></td><td class="hint">${esc(pe.estado)}</td><td class="n">${r.unidades}</td><td class="n"><b>${eU(r.costoFinal)}</b><div class="hint">${ars(r.costoFinal*tc)}</div></td><td class="n">${eU(r.desembolso)}</td><td><button class="lnk" data-gpe="${pe.id}">Ver costos por producto</button></td></tr>`}).join('')}</tbody></table></div>`:'<p class="hint">No hay contenedores.</p>';
  w.querySelectorAll('[data-gpe]').forEach(b=>b.onclick=()=>{tab='eco';ECO.sel=+b.dataset.gpe;ECO.vista='costos';draw()})}

function editar(g,tipo){g=Object.assign({tipo,categoria:CATS[0],monto:'',desde:hoyISO().slice(0,8)+'01',fecha:hoyISO()},g||{});const F=g.tipo==='fijo';
  const d=document.createElement('dialog');d.style.maxWidth='520px';document.body.appendChild(d);
  d.innerHTML=`<div class="dh"><h2>${g.id?'Editar':'Nuevo'} gasto ${F?'fijo':'puntual'}</h2><button class="btn" data-x>Cerrar</button></div><div class="db">
   <label>Qué es</label><input id="g_d" value="${esc(g.descripcion||'')}" placeholder="${F?'ej. Sueldo, Alquiler oficina':'ej. Sesión de fotos noviembre'}">
   <label style="margin-top:10px">Categoría</label><select id="g_c">${CATS.map(c=>`<option${c===g.categoria?' selected':''}>${c}</option>`).join('')}</select>
   <label style="margin-top:10px">${F?'Monto por mes':'Monto'} ($, con todo incluido)</label><input id="g_m" class="num" value="${g.monto?Math.round(g.monto).toLocaleString('es-AR'):''}" inputmode="numeric">
   ${F?`<div class="g2d" style="gap:10px;margin-top:10px"><div><label>Desde</label><input id="g_de" type="month" value="${(g.desde||'').slice(0,7)}"></div><div><label>Hasta</label><input id="g_ha" type="month" value="${(g.hasta||'').slice(0,7)}"><div class="hint">Vacío = sigue.</div></div></div>`
     :`<label style="margin-top:10px">Fecha</label><input id="g_f" type="date" value="${g.fecha||hoyISO()}">`}
   <label style="margin-top:10px">Nota (opcional)</label><input id="g_n" value="${esc(g.nota||'')}">
   <details style="margin-top:12px"${g.proveedor||g.cuit||g.pdf_path?' open':''}><summary style="cursor:pointer;font-weight:600">Datos de la factura (para la contadora)</summary>
    <div class="g2d" style="gap:10px;margin-top:8px"><div><label>Proveedor</label><input id="g_pv" value="${esc(g.proveedor||'')}"></div><div><label>CUIT</label><input id="g_cu" inputmode="numeric" value="${esc(g.cuit||'')}"></div></div>
    <div class="g2d" style="gap:10px;margin-top:8px"><div><label>Tipo</label><select id="g_ct">${['','A','B','C','Ticket','Recibo','Otro'].map(t=>`<option${t===(g.comp_tipo||'')?' selected':''}>${t}</option>`).join('')}</select></div><div><label>Número</label><input id="g_cn" placeholder="0001-00001234" value="${esc(g.comp_numero||'')}"></div></div>
    <label style="margin-top:8px">Concepto</label><select id="g_co">${['','Depósito','Envíos','Marketing','Comisiones','Honorarios Franco','Honorarios María','Otros'].map(t=>`<option${t===(g.concepto||'')?' selected':''}>${t}</option>`).join('')}</select>
    <div class="g2d" style="gap:10px;margin-top:8px;grid-template-columns:1fr 1fr 1fr"><div><label>Neto</label><input id="g_ne" class="num" inputmode="numeric" value="${g.neto!=null?Math.round(g.neto).toLocaleString('es-AR'):''}"></div><div><label>IVA</label><input id="g_iv" class="num" inputmode="numeric" value="${g.iva!=null?Math.round(g.iva).toLocaleString('es-AR'):''}"></div><div><label>Percepciones</label><input id="g_pe" class="num" inputmode="numeric" value="${g.percepciones!=null?Math.round(g.percepciones).toLocaleString('es-AR'):''}"></div></div>
    <div class="g2d" style="gap:10px;margin-top:8px"><div><label>Provincia donde se prestó</label><select id="g_pr">${['',...(window.PROVS||[])].map(t=>`<option${t===(g.provincia||'')?' selected':''}>${t}</option>`).join('')}</select></div><div><label style="display:flex;gap:6px;align-items:center;margin-top:22px"><input type="checkbox" id="g_pa"${g.pagada?' checked':''}> Ya está pagada</label></div></div>
    <label style="margin-top:8px">PDF de la factura</label><input type="file" id="g_pdf" accept="application/pdf,image/*">${g.pdf_path?`<div class="hint">Ya tiene un archivo cargado. Si subís otro, lo reemplaza.</div>`:''}
   </details>
   <div class="bar" style="margin-top:14px"><span class="hint neg" id="g_e"></span><span class="sp"></span><button class="btn dk" id="g_ok">Guardar</button></div></div>`;
  d.querySelector('[data-x]').onclick=()=>{d.close();d.remove()};d.showModal();
  d.querySelector('#g_ok').onclick=async()=>{const q=s=>d.querySelector(s),m=+String(q('#g_m').value).replace(/\D/g,'')||0;if(!(m>0))return q('#g_e').textContent='Poné el monto.';
    const row={tipo:g.tipo,descripcion:q('#g_d').value.trim()||null,categoria:q('#g_c').value,monto:m,nota:q('#g_n').value.trim()||null};
    if(F){row.desde=q('#g_de').value?q('#g_de').value+'-01':hoyISO().slice(0,8)+'01';const h=q('#g_ha').value;row.hasta=h?new Date(+h.slice(0,4),+h.slice(5,7),0).toISOString().slice(0,10):null}else row.fecha=q('#g_f').value||hoyISO();
    /* datos de la factura: sólo se mandan si cargaste alguno */
    const nn=s=>{const v=String(q(s).value).replace(/[^\d,]/g,'').replace(',','.');return v===''?null:+v};
    const fx={proveedor:q('#g_pv').value.trim()||null,cuit:q('#g_cu').value.replace(/\D/g,'')||null,comp_tipo:q('#g_ct').value||null,comp_numero:q('#g_cn').value.trim()||null,concepto:q('#g_co').value||null,neto:nn('#g_ne'),iva:nn('#g_iv'),percepciones:nn('#g_pe'),provincia:q('#g_pr').value||null,pagada:q('#g_pa').checked};
    const fl=q('#g_pdf').files[0];
    if(fl){const p='compras/'+(row.fecha||row.desde||hoyISO()).slice(0,7)+'/'+Date.now()+'-'+fl.name.replace(/[^\w.-]+/g,'_');const up=await sb.storage.from('cierres').upload(p,fl,{upsert:true});if(up.error)return q('#g_e').textContent='No se pudo subir el PDF: '+up.error.message;fx.pdf_path=p}
    if(Object.entries(fx).some(([k,v])=>k==='pagada'?v:v!=null)||g.proveedor||g.pdf_path)Object.assign(row,fx);
    const {error}=g.id?await sb.from('gastos').update(row).eq('id',g.id):await sb.from('gastos').insert(row);if(error)return q('#g_e').textContent='No se pudo: '+error.message;
    d.close();d.remove();toast('Guardado');pintar()}}

/* una misma página, dos vistas: Rentabilidad (sólo mirar) y Gastos e impuestos (sólo cargar) */
const GV=()=>tab==='gastos'||tab==='rentab';
const SOLO={rentab:['g-real','g-eq','g-dia','g-merc'],gastos:['g-fij','g-dep','g-imp','g-uni']};
function separar(m){const keep=SOLO[tab]||[];m.querySelectorAll('section.bx[id^="g-"]').forEach(s=>{if(!keep.includes(s.id))s.remove()});
  m.querySelectorAll('nav.gnav [data-ir]').forEach(a=>{if(!keep.includes(a.dataset.ir))a.remove()});
  if(tab==='gastos'){m.querySelectorAll(':scope > .kq, :scope > .alb').forEach(e=>e.remove());m.insertAdjacentHTML('afterbegin','<p class="hint" style="margin:0 0 10px">Acá se cargan los gastos. Para ver qué tan sano está el negocio (punto de equilibrio, en qué se va cada $100), andá a <a href="#" id="gtoR">Para analizar → Rentabilidad</a>.</p>');m.querySelector('#gtoR').onclick=e=>{e.preventDefault();tab='rentab';draw()}}
  if(tab==='rentab'){/* orden: proyectado, real, mercadería y al final real contra proyectado; cada uno se abre y se cierra con + / − (se recuerda) */
    let C={};try{C=JSON.parse(localStorage.getItem('rentab_cerr')||'{}')}catch(e){}
    keep.forEach(id=>{const s=m.querySelector('#'+id);if(!s)return;m.appendChild(s);const h=s.querySelector('.bx-h'),b=s.querySelector('.bx-b');if(!h||!b)return;
      const t=document.createElement('button');t.className='btn';t.type='button';t.style.cssText='margin-left:auto;width:32px;height:32px;padding:0;border-radius:50%;font-size:18px;line-height:1';
      const set=c=>{b.style.display=c?'none':'';t.textContent=c?'+':'−';t.title=c?'Abrir':'Cerrar'};set(!!C[id]);
      t.onclick=()=>{C[id]=!C[id];set(C[id]);try{localStorage.setItem('rentab_cerr',JSON.stringify(C))}catch(e){}};h.appendChild(t);h.style.cursor='pointer';
      h.onclick=e=>{if(e.target.closest('button,a,select,input')&&e.target!==t)return;if(e.target!==t)t.click()}})}
  if(tab!=='gastos')m.insertAdjacentHTML('beforeend','<p class="hint" style="margin:12px 0 0">Los gastos se cargan en <a href="#" id="gtoG">Para cargar → Costos y logística → Gastos e impuestos</a>.</p>'),m.querySelector('#gtoG').onclick=e=>{e.preventDefault();tab='gastos';draw()};if(tab==='rentab'&&window.RT_TABS)RT_TABS(m)}
async function pintar(){if(!GV())return;$('#m').innerHTML='<p class="hint">Cargando…</p>';await cargar();if(!GV())return;$('#m').innerHTML=html();const m=$('#m');separar(m);
  sincronizar();mercaderia();equilibrio();impuestos();ir();{const c=m.querySelector("#gcmp");if(c)c.onchange=()=>{CMP=c.value;pintar()}}
  m.querySelectorAll('[data-gnew]').forEach(b=>b.onclick=()=>editar(null,b.dataset.gnew));
  m.querySelectorAll('[data-gcat]').forEach(b=>b.onclick=()=>editar({tipo:'fijo',categoria:b.dataset.gcat}));
  m.querySelectorAll('[data-ged]').forEach(b=>b.onclick=()=>editar(G.find(x=>x.id==b.dataset.ged)));
  m.querySelectorAll('[data-gdel]').forEach(b=>b.onclick=async()=>{const g=G.find(x=>x.id==b.dataset.gdel);if(!confirm(`¿Borrar "${g.descripcion||g.categoria}"?${g.tipo==='fijo'?' Si dejó de pagarse, mejor editalo y poné "Hasta": así queda en los meses anteriores.':''}`))return;const {error}=await sb.from('gastos').delete().eq('id',g.id);toast(error?'No se pudo':'Borrado');pintar()});
  /* tarifas de Pailos: se guardan en los mismos parámetros que usa la proyección de cada contenedor */
  m.querySelectorAll('[data-par]').forEach(i=>i.onchange=async()=>{const v=typeof eNum==='function'?eNum(i.value):+String(i.value).replace(/\./g,'').replace(',','.');if(v==null||!isFinite(v))return toast('Número inválido');
    ECO.par[i.dataset.par]=v;const {error}=await sb.from('eco_param').upsert({id:1,par:ECO.par,aranceles:ECO.ar,updated_at:new Date().toISOString()});if(window.MG)MG.ok=false;
    toast(error?'No se pudo guardar':'Guardado: el depósito real y los precios ya lo usan');pintar()})}

/* para el Estado de resultados: gastos de cualquier período (fijos y depósito prorrateados por día, puntuales por fecha) */
window.GST={cats:CATS,editar:(g,t)=>editar(g,t),cargar:async()=>{await cargar()},subas:()=>subas(),vencimientos:async()=>{await vcLoad();return proximos().filter(x=>+x.on)},
  rango(d0,d1){const out={fijos:0,cats:{},dep:0,unicos:0,unicosL:[]},memo={};
    for(let d=new Date(d0);d<d1&&d<=new Date();d.setDate(d.getDate()+1)){const iso=d.toISOString().slice(0,10),ym=iso.slice(0,7),dm=new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate();
      G.filter(g=>activoEn(g,iso)).forEach(g=>{const v=+g.monto/dm;out.fijos+=v;out.cats[g.categoria]=(out.cats[g.categoria]||0)+v});
      if(DEP){if(memo[ym]==null)memo[ym]=depMes(ym).total;out.dep+=memo[ym]/dm}}
    G.filter(g=>g.tipo==='unico'&&g.fecha).forEach(g=>{const t=new Date(g.fecha+'T12:00');if(t>=d0&&t<d1){out.unicos+=+g.monto;out.unicosL.push(g)}});
    return out}};
if(typeof draw==='function'){const _d=draw;draw=async function(){if(GV()){if(typeof drawNav==='function')drawNav();return pintar()}return _d.apply(this,arguments)}}
if(window.AYUDA)AYUDA.gastos='Todos los gastos reales: fijos de cada mes, puntuales, el depósito Pailos (se calcula solo con el stock real y las tarifas) y el costo de la mercadería. Muestra el punto de equilibrio. Inicio los usa para la ganancia real.';
})();
