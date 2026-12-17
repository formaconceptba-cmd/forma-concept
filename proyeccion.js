/* ---------- Rentabilidad: resumen arriba + pestañas (Proyectado · Real · Comparativa) ----------
   · Proyectado: lo de la tienda + Ganancias y tu sueldo + Simulador (mismo cálculo de los contenedores, con los precios de lista de la tienda).
   · Real: lo que pasó en las ventas + Qué hacer ahora (productos con foto, ranking).
   · Comparativa: real contra proyectado y curvas.
   Nada guarda, salvo el botón "Guardar como mi sueldo". */
(function(){
const PRODS=()=>typeof prods!=='undefined'?prods:[];
const PL=c=>{const p=PRODS().find(x=>x.id===c);return p&&+p.precio_lista>0?+p.precio_lista:null};
const abiertos=()=>(typeof ECO!=='undefined'&&ECO.ped?ECO.ped:[]).filter(p=>p.estado!=='cerrado');
const nom=p=>(p.tipo?p.tipo+' ':'')+(p.nombre||p.id);
const foto=p=>{const f=p.img||(p.imagenes&&p.imagenes[0])||'';return typeof src==='function'?src(f):f};
/* parte de la venta con tarjeta que pasa los $2.000.000 (ahí el cliente elige 6 cuotas) */
function share6(r){let v=0,v6=0;r.items.forEach(i=>{const pz=typeof pzEco==='function'?(+pzEco(i.codigo)||1):1,pl=PL(i.codigo)||i.precioARSef*pz,t=pl*(r.p.unidPorVenta||1.5),x=pl/pz*i.cant;v+=x;if(t>=2000000)v6+=x});return v?v6/v:0}
/* corre los contenedores abiertos con cambios y suma (US$) */
function sim(o={}){const R={uds:0,venta:0,cf:0,iibb:0,dep:0,gv:0,base:0,gan:0,emp:0,sue:0,pico:0,flojos:0,pierden:0,n:0,anualW:0,tc:+ECO.par.tc||1};
  for(const pe of abiertos()){try{if(pe.proyeccion)continue;const inp=ecoPedido(pe),cat=ecoCatPe(pe),d=+o.baja||0;
    const par={...(pe.par||{})};if(o.meses)par.meses=o.meses;if(o.descTransf!=null)par.descTransf=o.descTransf;if(o.sueldo!=null)par.estructuraMes=o.sueldo;
    /* el precio de lista es del producto completo; el contenedor cuenta piezas (ej. un par de sillas = 2): precio por pieza = lista ÷ piezas */
    inp.items=inp.items.map(i=>{const pz=typeof pzEco==='function'?(+pzEco(i.codigo)||1):1,pl=PL(i.codigo);return {...i,precioARS:Math.round((pl?pl/pz:i.precioARS)*(1-d))}});
    const cu=o.cuotas===undefined?'2m':o.cuotas;if(cu){const r0=calcular({...inp,par},cat,ECO.par,ECO.ar),card=Math.max(0,1-(r0.p.mixTransf||0)-(r0.p.mixUnPago||0)-(+r0.p.mixDebito||0));
      par.mix6Cuotas=cu==='todas'?card:cu==='2m'?card*share6(r0):0}
    inp.par=par;const r=calcular(inp,cat,ECO.par,ECO.ar);
    R.venta+=r.venta;R.cf+=r.costoFinal;R.iibb+=r.iibbVenta;R.dep+=r.galpon+r.recepcion;R.gv+=-(r.gastos-r.g.estructura);
    R.base+=r.baseImponible;R.gan+=r.impGanancias;R.emp+=r.resultado;R.sue+=-r.g.estructura;R.pico+=r.pico;R.anualW+=r.anualizado*r.pico;R.n++;R.meses=r.p.meses;R.ganPct=r.p.ganancias;
    r.items.forEach(i=>{R.uds+=(+i.cant||0)/(typeof pzEco==='function'?(+pzEco(i.codigo)||1):1)});
    r.items.forEach(i=>{const e=MG.estado(i.netoU,i.retorno,r.p.retornoMinProd);if(e==='warn')R.flojos++;if(e==='bad')R.pierden++})}catch(e){console.warn('sim',e)}}
  R.anual=R.pico?R.anualW/R.pico:0;R.vos=R.emp+R.sue;return R}
const $$=(w,s)=>w.querySelector(s);
const U=(v,tc)=>Math.abs(v*tc)<50000?'$0':ars(v*tc);
const pc=v=>(v*100).toFixed(1).replace('.',',').replace(',0','')+'%';
/* honorarios máximos por mes dejando a la empresa la ganancia mínima por contenedor (después de Ganancias), si está prendida */
const gMinOn=()=>+(ECO.par||{}).gananciaMinOn!==0&&+(ECO.par||{}).gananciaMin>0;
const sueCero=b=>{const g=+(b.ganPct||0.25),min=gMinOn()?(+ECO.par.gananciaMin)/(1-g)*(b.n||1):0;return Math.max(0,(b.base+b.sue-min)/(b.meses||10))};

/* ---- Ganancias y tu sueldo ---- */
function cajaSueldo(){const base=sim();if(!base.n)return '';const tc=base.tc,s0=+ECO.par.estructuraMes||0,sC=sueCero(base);
  return `<section class="bx" id="pj-sue" style="--cc:#2f6fdf;margin-top:14px"><header class="bx-h"><i></i><h3>Ganancias y honorarios</h3><span class="hint">cuánto impuesto pagaría la empresa según los honorarios que facturen Franco y María</span></header><div class="bx-b">
   <div class="pj-row"><label>Honorarios Franco y María por mes (monotributo, sin cargas sociales) <b id="pj-sv"></b></label><input type="range" id="pj-s" min="0" max="${Math.ceil(sC*1.4/100)*100}" step="10" value="${s0}"></div>
   <div class="pj-k" id="pj-sk"></div>
   <details class="bx-more" style="margin-top:10px" open><summary>Cómo se llega a la base imponible (toda la rotación del contenedor, ${base.meses} meses)</summary><div id="pj-sb"></div></details>
   <p class="hint" style="margin:8px 0 0">Honorarios máximos: <b>${ars(sC*tc)} por mes</b> (US$ ${Math.round(sC).toLocaleString('es-AR')}), ${gMinOn()?`dejando a la empresa una ganancia mínima de US$ ${(+ECO.par.gananciaMin).toLocaleString('es-AR')} por contenedor, después de Ganancias`:'con la empresa en ganancia cero (la ganancia mínima por contenedor está apagada)'}. Los honorarios se facturan como monotributo: la categoría conviene revisarla con la contadora. Ganancias se calcula al ${pc(base.ganPct||0.25)}.</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn" id="pj-s0">Volver a los honorarios guardados (${ars(s0*tc)})</button><button class="btn" id="pj-sc">Probar ${ars(sC*tc)}</button><button class="btn dk" id="pj-sg">Guardar como honorarios</button></div></div></section>`}
function pintaSueldo(w){const s=$$(w,'#pj-s');if(!s)return;const tc=+ECO.par.tc||1;
  const go=()=>{const v=+s.value,R=sim({sueldo:v});$$(w,'#pj-sv').textContent=ars(v*tc)+' · US$ '+v.toLocaleString('es-AR');
    $$(w,'#pj-sk').innerHTML=[['Honorarios en la rotación',U(R.sue,tc)],['Base imponible',U(R.base,tc)],['Ganancias que paga la empresa',U(R.gan,tc),R.gan*tc>=50000?'neg':''],['Le queda a la empresa',U(R.emp,tc),R.emp<0?'neg':''],['Se llevan (honorarios + empresa)',U(R.vos,tc),'pos']].map(([t,v,c])=>`<div><span class="hint">${t}</span><b class="${c||''}">${v}</b></div>`).join('');
    $$(w,'#pj-sb').innerHTML=`<div class="wrap"><table class="nosort"><tbody>${[['Venta sin IVA (precios de lista de la tienda, con el descuento por transferencia y las cuotas)',R.venta,'b'],['− Costo de la mercadería puesta en el depósito',-R.cf],['− Ingresos Brutos',-R.iibb],['− Depósito LMC (guarda y recepción)',-R.dep],['− Gastos de vender (cobro, marketing, envío, garantía, merma, liquidación)',-R.gv],['− Honorarios Franco y María de la rotación',-R.sue],['= Base imponible',R.base,'b'],['− Ganancias ('+pc(R.ganPct||0.25)+')',-R.gan],['= Le queda a la empresa',R.emp,'b']].map(([t,v,b])=>`<tr><td>${b?'<b>'+t+'</b>':t}</td><td class="n">${b?'<b>':''}${ars(v*tc)}${b?'</b>':''}</td></tr>`).join('')}</tbody></table></div>`};
  s.oninput=go;go();
  $$(w,'#pj-s0').onclick=()=>{s.value=+ECO.par.estructuraMes||0;go()};
  $$(w,'#pj-sc').onclick=()=>{s.max=Math.max(+s.max,Math.ceil(sueCero(sim())));s.value=Math.ceil(sueCero(sim())/10)*10;go()};
  $$(w,'#pj-sg').onclick=async()=>{const v=+s.value;if(!confirm(`¿Guardar ${ars(v*tc)} por mes (US$ ${v.toLocaleString('es-AR')}) como honorarios de Franco y María? Cambia todas las proyecciones.`))return;ECO.par.estructuraMes=v;
    const {error}=await sb.from('eco_param').upsert({id:1,par:ECO.par,aranceles:ECO.ar,updated_at:new Date().toISOString()});toast(error?'No se pudo guardar':'Guardado');if(!error&&window.MG){MG.ok=false;MG.cargar(true).then(()=>MG.syncMinimos()).catch(()=>{})}}}

/* ---- Simulador ---- */
function cajaSim(){const p=ECO.par;return `<section class="bx" id="pj-sim" style="--cc:#8e5cd9;margin-top:14px"><header class="bx-h"><i></i><h3>Simulador</h3><span class="hint">probá cambios y mirá qué pasa con lo que te llevás (no guarda nada)</span></header><div class="bx-b">
   <div class="pj-g">
    <div class="pj-row"><label>Bajar todos los precios de lista <b id="pj-bv"></b></label><input type="range" id="pj-b" min="0" max="30" step="1" value="0"></div>
    <div class="pj-row"><label>Meses para vender todo <b id="pj-mv"></b></label><input type="range" id="pj-m" min="3" max="14" step="1" value="${+p.meses||10}"></div>
    <div class="pj-row"><label>Descuento por transferencia <b id="pj-tv"></b></label><input type="range" id="pj-t" min="0" max="20" step="1" value="${Math.round((+p.descTransf||0)*100)}"></div>
    <div class="pj-row"><label>Cuotas sin interés</label><select id="pj-c"><option value="">Todos en 3 cuotas</option><option value="2m" selected>6 cuotas desde $2.000.000 (como la tienda)</option><option value="todas">6 cuotas para todos</option></select></div>
   </div>
   <div class="wrap"><table class="nosort"><thead><tr><th></th><th class="n">Hoy</th><th class="n">Probando</th><th class="n">Diferencia</th></tr></thead><tbody id="pj-st"></tbody></table></div>
   <p class="hint" style="margin:8px 0 0">Toda la rotación del contenedor. "Hoy" = precios de la tienda con los supuestos actuales. La baja es sobre el precio de lista: después se siguen aplicando el descuento por transferencia y lo que cuestan las cuotas.</p></div></section>`}
function pintaSim(w){const B=$$(w,'#pj-b');if(!B)return;const M=$$(w,'#pj-m'),T=$$(w,'#pj-t'),C=$$(w,'#pj-c'),tc=+ECO.par.tc||1;
  const go=()=>{$$(w,'#pj-bv').textContent=B.value+'%';$$(w,'#pj-mv').textContent=M.value+' meses';$$(w,'#pj-tv').textContent=T.value+'%';
    const H=sim({cuotas:C.value}),S=sim({baja:B.value/100,meses:+M.value,descTransf:T.value/100,cuotas:C.value});
    const F=[['Venta sin IVA','venta',1,'$'],['Ganancias que paga la empresa','gan',-1,'$'],['Le queda a la empresa','emp',1,'$'],['Te llevás (sueldo + empresa)','vos',1,'$'],['Rinde por año','anual',1,'%'],['Productos flojos','flojos',-1,'n'],['Productos que pierden plata','pierden',-1,'n']];
    $$(w,'#pj-st').innerHTML=F.map(([t,k,g,f])=>{const a=H[k],b=S[k],d=b-a,fm=v=>f==='$'?U(v,tc):f==='%'?pc(v):String(v),dd=f==='$'?U(Math.abs(d),tc):f==='%'?(Math.abs(d)*100).toFixed(1).replace('.',',')+' pts':String(Math.abs(d)),ch=f==='n'?d===0:Math.abs(d)<(f==='%'?0.0005:30);
      return `<tr><td>${t}</td><td class="n hint">${fm(a)}</td><td class="n"><b class="${k==='emp'&&b<0?'neg':''}">${fm(b)}</b></td><td class="n ${ch?'hint':d*g>0?'pos':'neg'}">${ch?'=':(d>0?'▲ ':'▼ ')+dd}</td></tr>`}).join('')};
  [B,M,T].forEach(x=>x.oninput=go);C.onchange=go;go()}

/* ---- Qué hacer ahora (va en Real): ritmo contra el plan + ranking de productos con foto ---- */
async function cajaHacer(box,D){
  let V=[];try{V=await ventasRent()}catch(e){}const t30=Date.now()-30*864e5,V30=V.filter(v=>new Date(v.f)>=t30);
  const vend={};V30.forEach(v=>(v.its||[]).forEach(i=>{vend[i.id]=(vend[i.id]||0)+(+i.q||0)}));
  const P=PRODS().filter(p=>p.activo&&+p.precio_lista>0&&MG.R[p.id]);
  const A=P.map(p=>{const pl=+p.precio_lista;let ok=0;for(let d=0.01;d<=0.4;d+=0.01){const c=MG.cuentas(p.id,pl*(1-d),{medio:'mix'});if(!c||c.estado==='warn'||c.estado==='bad')break;ok=d}
    const x=MG.R[p.id],plan=(x.i.cant/(x.pz||1))/((x.p&&x.p.meses)||10);return {p,ok:Math.round(ok*100)/100,plan,v:vend[p.id]||0}});
  const r=D.vProy?D.v30/D.vProy:0,hay=V.length>0;
  const est=!hay?['#9aa3ad','Todavía no hay ventas',`El plan es vender ${ars(D.vProy||0)} por mes sin IVA. Para no perder alcanza con ${ars(D.need||0)}. Con las primeras ventas acá te digo si venís bien o mal.`]
    :r>=1?['#1baf7a','Venís arriba del plan',`Últimos 30 días: ${ars(D.v30)} contra ${ars(D.vProy)} del plan. Hay espacio para subir algún precio o bajar el descuento.`]
    :r>=0.7?['#d68910','Venís cerca del plan',`Últimos 30 días: ${ars(D.v30)} contra ${ars(D.vProy)}. Una promo en los que menos salen puede empujar.`]
    :['#c0392b','Venís abajo del plan',`Últimos 30 días: ${ars(D.v30)} contra ${ars(D.vProy)}. Conviene empujar: promo en los que menos se venden, anuncios o un combo.`];
  const tarjeta=(a,i,extra)=>`<div class="pj-p"><span class="pj-n">${i+1}</span>${foto(a.p)?`<img src="${esc(foto(a.p))}" alt="" loading="lazy">`:'<span class="pj-ph"></span>'}
    <div class="pj-pi"><b>${esc(nom(a.p))}</b><span class="hint">${esc(a.p.id)} · lista ${ars(a.p.precio_lista)}</span>${extra}</div>
    <div class="pj-pr"><b class="${a.ok>=0.15?'pos':''}">hasta ${Math.round(a.ok*100)}%</b><span class="hint">${ars(a.p.precio_lista*(1-a.ok))}</span></div></div>`;
  const vb=a=>`<div class="pj-vb" title="Vendidas en 30 días contra el plan por mes"><i style="width:${Math.min(100,a.plan?a.v/a.plan*100:0)}%"></i></div><span class="hint">${a.v} vendidas en 30 días · plan ${Math.round(a.plan*10)/10} por mes</span>`;
  const top=[...A].filter(a=>a.ok>=0.05).sort((a,b)=>b.ok-a.ok).slice(0,5),lentos=hay?[...A].filter(a=>a.v<a.plan*0.5).sort((a,b)=>a.v/a.plan-b.v/b.plan).slice(0,5):[];
  box.innerHTML=`<div class="pj-est" style="--ec:${est[0]}"><b>${est[1]}</b><span>${est[2]}</span>${hay&&D.vProy?`<div class="pj-vb" style="margin-top:6px"><i style="width:${Math.min(100,r*100)}%;background:${est[0]}"></i></div>`:''}</div>
   ${lentos.length?`<h4 class="bx-t">Se venden poco: empujalos</h4><div class="pj-ps">${lentos.map((a,i)=>tarjeta(a,i,vb(a))).join('')}</div>`:''}
   <h4 class="bx-t">Los que más aguantan una promo <span class="hint">· cuánto podés bajar el precio de lista sin que queden flojos</span></h4>
   <div class="pj-ps">${top.map((a,i)=>tarjeta(a,i,hay?vb(a):'')).join('')||'<p class="hint">Ninguno aguanta más de 5% hoy.</p>'}</div>
   <p class="hint" style="margin:6px 0 0">Mejor una promo a uno o dos de estos que bajar todo parejo. El precio de al lado es el de lista con ese descuento.</p>
   <details class="bx-more"><summary>Todos los productos</summary><div class="wrap"><table class="nosort"><thead><tr><th>Producto</th><th class="n">Precio de lista</th><th class="n">Puede bajar hasta</th><th class="n">Vendidas en 30 días</th><th class="n">Plan por mes</th></tr></thead><tbody>${[...A].sort((a,b)=>b.ok-a.ok).map(a=>`<tr><td>${esc(nom(a.p))}</td><td class="n">${ars(a.p.precio_lista)}</td><td class="n"><b class="${a.ok<0.05?'neg':''}">${Math.round(a.ok*100)}%</b></td><td class="n">${a.v}</td><td class="n">${Math.round(a.plan*10)/10}</td></tr>`).join('')}</tbody></table></div></details>
   <div style="margin-top:10px"><button class="btn" id="pj-ia">Que la IA lo analice</button><div id="pj-iar"></div></div>`;
  const bi=$$(box,'#pj-ia');bi.onclick=()=>window.iaOpina&&iaOpina(`Sos asesor de una tienda online de muebles importados (FORMA Concept). Con estos datos, decime en 5 puntos cortos qué haría esta semana con precios, promos y ventas. Datos: ${box.innerText.slice(0,2500)}`,$$(box,'#pj-iar'),bi)}

/* ---- Resumen de arriba ---- */
function resumen(D){const el=document.querySelector('#rt-res');if(!el)return;const b=sim(),tc=+ECO.par.tc||1,s0=+ECO.par.estructuraMes||0,falta=Math.max(0,(D.need||0)-(D.vMes||0)),cub=D.need&&D.vMes>=D.need,sinFij=!(+D.fij>0),fal='<a href="#" class="lnk" data-rtgast>cargá los gastos fijos</a>';
  const card=(t,col,L,go)=>`<div class="rt-c" style="--rc:${col}"><div class="rt-h"><i></i><b>${t}</b>${go?`<button class="lnk" data-rtgo="${go}">ver →</button>`:''}</div>${L.map(([a,v,c])=>`<div class="rt-r"><span class="hint">${a}</span><b class="${c||''}">${v}</b></div>`).join('')}</div>`;
  el.innerHTML=`<div class="rt-g">
   ${card('Real · este mes','#8e5cd9',[['Vendido (sin IVA)',ars(D.vMes||0)],sinFij?['Gastos fijos',fal,'neg']:[cub?'Gastos fijos':'Falta para cubrir los fijos',cub?'cubiertos':ars(falta),cub?'pos':''],['Vendido en 30 días',ars(D.v30||0)]],'real|g-real')}
   ${card('Proyectado · por mes','#2f6fdf',[['Venta del plan (sin IVA)',ars(D.vProy||0)],['Para no perder (punto de equilibrio)',sinFij?fal:ars(D.need||0),sinFij?'neg':''],['Te queda de ganancia',ars((D.qd||0)/100*(D.vProy||0)),(D.qd||0)<0?'neg':'pos']],'proy|g-eq')}
   ${b.n?card('Honorarios y Ganancias','#e9a23b',[['Honorarios Franco y María por mes',ars(s0*tc)],['Ganancias en la rotación ('+b.meses+' meses)',U(b.gan,tc),b.gan*tc>=50000?'neg':''],[gMinOn()?'Honorarios máximos (con ganancia mínima)':'Honorarios para no pagar Ganancias',ars(sueCero(b)*tc)]],'proy|pj-sue'):''}
  </div>
  <p class="hint" style="margin:6px 0 0">${sinFij?'<b class="neg">Todavía no hay gastos fijos cargados</b> (alquiler, contador, programas, depósito…), por eso el punto de equilibrio da $0. Los honorarios de Franco y María ya no cuentan acá: se cargan como gasto cuando se facturan. ':''}Para no perder = gastos fijos del mes (${ars(D.fij||0)}) ÷ lo que deja cada venta antes de esos gastos ($${((D.cm||0)*100).toFixed(1).replace('.',',')} de cada $100).</p>`;
  /* "ver →": cambia a la pestaña y baja hasta esa parte, resaltándola un momento */
  el.querySelectorAll('[data-rtgo]').forEach(x=>x.onclick=()=>{const [k,id]=x.dataset.rtgo.split('|');if(window.RT_SET)RT_SET(k);const s=id&&document.getElementById(id);if(s){s.style.display='';s.scrollIntoView({behavior:'smooth',block:'start'});s.style.transition='box-shadow .3s';s.style.boxShadow='0 0 0 3px #2f6fdf';setTimeout(()=>s.style.boxShadow='',1600)}});
  el.querySelectorAll('[data-rtgast]').forEach(x=>x.onclick=e=>{e.preventDefault();tab='gastos';draw()})}

/* ---- Rentabilidad anual: proyectada, real y real contra proyectada + "¿y si tardo N meses en vender?" ----
   Siempre separa tres cosas: lo que gana la EMPRESA (después de honorarios e impuesto a las Ganancias),
   los HONORARIOS de Franco y María, y el TOTAL (empresa + honorarios), para no mezclar ganancia con sueldo. */
let RA=null,RA_T=0;
async function realAnual(){if(RA&&Date.now()-RA_T<120000)return RA;const V=await ventasRent(),t=Date.now()-365*864e5,d0=new Date(t).toISOString().slice(0,10),X=V.filter(v=>new Date(v.f)>=t);
  let ads=0,hon=0;try{const [{data:a},{data:g}]=await Promise.all([sb.from('ads_campania').select('gasto,fecha').gte('fecha',d0),sb.from('gastos').select('*').gte('fecha',d0)]);
    ads=(a||[]).reduce((s,x)=>s+(+x.gasto||0),0);hon=(g||[]).filter(x=>/honorario/i.test([x.concepto,x.categoria,x.descripcion].join(' '))).reduce((s,x)=>s+(+x.monto||0),0)}catch(e){}
  if(!X.length)RA={n:0,ads,hon};
  else{const f0=Math.min(...X.map(v=>+new Date(v.f))),dias=Math.max(30,Math.min(365,(Date.now()-f0)/864e5)),S=k=>X.reduce((a,v)=>a+(+v[k]||0),0),venta=S('venta'),g=S('g');
    RA={n:X.length,dias,venta,g,ads,hon,uds:X.reduce((a,v)=>a+(v.its||[]).reduce((b,i)=>b+(+i.q||0),0),0),cm:venta>0?(g-ads)/venta:null}}
  RA_T=Date.now();return RA}
let AN_M=null,AN_FIJ=true;try{AN_FIJ=localStorage.getItem('an_fij')!=='0'}catch(e){}
const pcA=v=>v==null||!isFinite(v)?'—':Math.round(v*100)+'%';
const corto=v=>(v<0?'−':'')+(Math.abs(v)>=1e6?'$'+(Math.round(Math.abs(v)/1e5)/10).toLocaleString('es-AR')+' M':'$'+Math.round(Math.abs(v)/1e3).toLocaleString('es-AR')+' mil');
const nU=v=>(Math.round(v*10)/10).toLocaleString('es-AR');
async function anual(D){let el=document.querySelector('#rt-anual');const res=document.querySelector('#rt-res');if(!res)return;
  if(!el){res.insertAdjacentHTML('afterend',`<section class="bx" id="rt-anual" style="--cc:#141414;margin-top:14px"><header class="bx-h"><i></i><h3>Rentabilidad anual</h3><span class="hint">empresa, honorarios y total, separados</span></header><div class="bx-b"><p class="hint">Calculando…</p></div></section>`);el=document.querySelector('#rt-anual')}
  const box=el.querySelector('.bx-b'),B=sim();if(!B.n){box.innerHTML='<p class="hint">Cargá un contenedor abierto en Costos de importación y venta para ver la rentabilidad anual.</p>';return}
  const R=await realAnual().catch(()=>({n:0}));if(!box.isConnected)return;
  const tc=B.tc,gp=+(B.ganPct||ECO.par.ganancias||0.25),fij=+D.fij||0,mB=+B.meses||10,cap=B.pico*tc;
  /* una rotación de m meses, proyectada y con lo que dejan de verdad las ventas */
  const cuenta=m=>{const P=m===mB?B:sim({meses:m}),VT=P.venta*tc,hon=P.sue*tc,fx=AN_FIJ?fij*m:0,imp=x=>x-Math.max(0,x)*gp;
    const pe=imp(P.base*tc-fx),re=R.cm!=null?imp(VT*R.cm-hon-fx):null;
    return {m,VT,vm:VT/m,um:P.uds/m,uds:P.uds,hon,pe,re,pt:pe+hon,rt:re==null?null:re+hon,pa:cap?pe*12/m/cap:null,ra:cap&&re!=null?re*12/m/cap:null}};
  const b=cuenta(mB),fa=12/mB,fr=R.n?365/R.dias:0;
  /* real en un año: lo que pasó en los últimos 12 meses (o lo que va, llevado a un año) */
  const rA=R.n?(()=>{const antes=(R.g-R.ads-R.hon)*fr-(AN_FIJ?fij*12:0),emp=antes-Math.max(0,antes)*gp,hon=R.hon*fr;return {v:R.venta*fr,emp,hon,tot:emp+hon,u:R.uds*fr}})():null;
  const pA={v:b.VT*fa,emp:b.pe*fa,hon:b.hon*fa,tot:b.pt*fa,u:b.uds*fa};
  const fila=(t,v,c,h)=>`<div class="rt-r"><span class="hint">${t}${h?` <i class="qm" tabindex="0" data-tip="${esc(h)}">?</i>`:''}</span><b class="${c||''}">${v}</b></div>`;
  const col=(t,cl,x,sub)=>`<div class="rt-c" style="--rc:${cl}"><div class="rt-h"><i></i><b>${t}</b></div><span class="hint" style="margin-top:-4px">${sub}</span>${x}</div>`;
  const P1=col('Proyectado · por año','#2f6fdf',fila('Ventas (sin IVA)',ars(pA.v))+fila('Productos vendidos',Math.round(pA.u).toLocaleString('es-AR'))+fila('Ganancia de la empresa',ars(pA.emp),pA.emp<0?'neg':'pos','Lo que le queda a Del Gruppo después de pagar todo, los honorarios y el impuesto a las Ganancias.')+fila('Honorarios Franco y María',ars(pA.hon),'','Lo que facturan ustedes como monotributistas. No es ganancia de la empresa: es su trabajo.')+fila('Total (empresa + honorarios)',ars(pA.tot))+fila('Sobre la plata invertida: solo empresa',pcA(b.pa),'','Ganancia de la empresa en un año ÷ la plata que se pone en el contenedor (el pico de caja).')+fila('Sobre la plata invertida: con honorarios',pcA(cap?pA.tot/cap:null),'','Igual, pero sumando los honorarios. Este número se ve más lindo porque mezcla sueldo con ganancia.'),
    `${mB} meses de rotación, ${B.n} contenedor${B.n>1?'es':''} abierto${B.n>1?'s':''}`);
  const R1=rA?col('Real · por año','#8e5cd9',fila('Ventas (sin IVA)',ars(rA.v))+fila('Productos vendidos',Math.round(rA.u).toLocaleString('es-AR'))+fila('Ganancia de la empresa',ars(rA.emp),rA.emp<0?'neg':'pos','Lo que dejaron de verdad las ventas (costo, comisiones, IIBB, envíos, anuncios), menos gastos fijos, honorarios facturados e impuesto a las Ganancias.')+fila('Honorarios facturados',ars(rA.hon),'','Gastos cargados con concepto "Honorarios Franco" o "Honorarios María".')+fila('Total (empresa + honorarios)',ars(rA.tot))+fila('Sobre la plata invertida: solo empresa',pcA(cap?rA.emp/cap:null))+fila('Sobre la plata invertida: con honorarios',pcA(cap?rA.tot/cap:null)),
    R.dias>=360?'últimos 12 meses':`${R.n} venta${R.n>1?'s':''} en ${Math.round(R.dias)} días, llevado a un año`)
    :col('Real · por año','#8e5cd9','<p class="hint" style="margin:4px 0 0">Todavía no hay ventas. Cuando haya, se completa solo.</p>','');
  const cmp=rA?(()=>{const L=[['Ventas',rA.v,pA.v],['Ganancia de la empresa',rA.emp,pA.emp],['Honorarios',rA.hon,pA.hon],['Total',rA.tot,pA.tot]],mx=Math.max(1,...L.flatMap(x=>[Math.abs(x[1]),Math.abs(x[2])]));
    return col('Real contra proyectado','#1baf7a',L.map(([t,r,p])=>`<div class="an-cm"><div class="rt-r"><span class="hint">${t}</span><b class="${p&&r<p*0.95?'neg':'pos'}">${p?Math.round(r/p*100)+'%':'—'}</b></div>
      <div class="an-b"><i style="width:${Math.abs(p)/mx*100}%;background:#2f6fdf${p<0?';opacity:.45':''}" data-tip="Proyectado: ${esc(ars(p))}"></i></div><div class="an-b"><i style="width:${Math.abs(r)/mx*100}%;background:#8e5cd9${r<0?';opacity:.45':''}" data-tip="Real: ${esc(ars(r))}"></i></div></div>`).join('')+'<span class="hint">Azul: proyectado · violeta: real. El % es real ÷ proyectado.</span>','por año')})()
    :col('Real contra proyectado','#1baf7a','<p class="hint" style="margin:4px 0 0">Aparece con las primeras ventas.</p>','');
  const ritmo=R.n?R.venta/(R.dias/30):0,mR=ritmo>0?b.VT/ritmo:null;
  if(AN_M==null)AN_M=mB;
  box.innerHTML=`<div class="rt-g">${P1}${R1}${cmp}</div>
   <p class="hint" style="margin:8px 0 0">El % que se ve en cada contenedor (${pcA(B.anual)} anual) es sobre la plata invertida y <b>ya descuenta los honorarios</b>. Acá lo ves separado: lo que gana la empresa, lo que cobran ustedes, y la suma.</p>
   <label class="an-sw"><input type="checkbox" id="an-fij" ${AN_FIJ?'checked':''}><span>Restar también los gastos fijos de la tienda (${fij?ars(fij)+' por mes':'<b class="neg">no hay cargados</b>'})</span></label>
   <h4 class="bx-t" style="margin-top:18px">¿Y si tardo más o menos en vender todo? <span class="hint">· mové la barra</span></h4>
   <div class="pj-row"><label>Tardo en vender todo el contenedor <b id="an-mv"></b></label><input type="range" id="an-m" min="4" max="18" step="1" value="${AN_M}">
    <div class="an-tk"><span>4</span>${mR&&mR>=4&&mR<=18?`<em style="left:${Math.min(82,Math.max(18,(mR-4)/14*100))}%">▲ a tu ritmo real: ${nU(mR)} meses</em>`:''}<span>18</span></div></div>
   <div id="an-out"></div>`;
  box.querySelector('#an-fij').onchange=e=>{AN_FIJ=e.target.checked;try{localStorage.setItem('an_fij',AN_FIJ?'1':'0')}catch(x){}anual(D)};
  const S=box.querySelector('#an-m'),C={};const get=m=>C[m]||(C[m]=cuenta(m));
  const curva=()=>{const xs=[];for(let m=4;m<=18;m++)xs.push(get(m));const W=640,H=190,L=56,Rm=10,T=12,Bm=26,vals=xs.flatMap(x=>[x.pe,x.re].filter(v=>v!=null)).concat(0),mn=Math.min(...vals),mxv=Math.max(...vals),sp=mxv-mn||1;
    const X=m=>L+(m-4)/14*(W-L-Rm),Y=v=>T+(mxv-v)/sp*(H-T-Bm),line=(k,c)=>xs.some(x=>x[k]!=null)?`<polyline fill="none" stroke="${c}" stroke-width="2.5" points="${xs.map(x=>X(x.m)+','+Y(x[k])).join(' ')}"/>${xs.map(x=>`<circle cx="${X(x.m)}" cy="${Y(x[k])}" r="${x.m===+S.value?5:3}" fill="${c}" data-tip="${x.m} meses · ${k==='pe'?'proyectado':'real'}: ${esc(ars(x[k]))}"/>`).join('')}`:'';
    const yt=[mxv,(mxv+mn)/2,mn].map(v=>`<text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${corto(v)}</text>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="an-svg" role="img" aria-label="Ganancia de la empresa según los meses que tardás en vender">
     ${mn<0?`<line x1="${L}" x2="${W-Rm}" y1="${Y(0)}" y2="${Y(0)}" stroke="#c0392b" stroke-dasharray="4 4"/>`:''}<line x1="${X(+S.value)}" x2="${X(+S.value)}" y1="${T}" y2="${H-Bm}" stroke="#141414" stroke-opacity=".15" stroke-width="10"/>
     ${yt}${xs.filter(x=>x.m%2===0).map(x=>`<text x="${X(x.m)}" y="${H-8}" text-anchor="middle">${x.m}</text>`).join('')}${line('pe','#2f6fdf')}${line('re','#8e5cd9')}</svg>`};
  const go=()=>{const m=+S.value;AN_M=m;box.querySelector('#an-mv').textContent=m+' meses';const x=get(m);
    const k=(t,v,s,c)=>`<div><span>${t}</span><b class="${c||''}">${v}</b>${s?`<small class="hint">${s}</small>`:''}</div>`;
    const tabla=[...new Set([9,10,11,12,m])].sort((a,b)=>a-b).map(get);
    box.querySelector('#an-out').innerHTML=`<div class="kq kq3 an-k">${k('Hay que vender por mes',ars(x.vm),'sin IVA · '+ars(x.vm*1.21)+' con IVA')}${k('Productos por mes',nU(x.um),`de ${nU(x.uds)} en total`)}${k('Ritmo real hoy',R.n?ars(ritmo):'—',R.n?(ritmo>=x.vm?'te alcanza':'faltan '+ars(x.vm-ritmo)+' por mes'):'sin ventas todavía',R.n?(ritmo>=x.vm?'pos':'neg'):'')}</div>
     <div class="rt-g" style="margin-top:10px">
      ${col('Proyectado · '+m+' meses','#2f6fdf',fila('Ganancia de la empresa',ars(x.pe),x.pe<0?'neg':'pos')+fila('Honorarios',ars(x.hon))+fila('Total',ars(x.pt))+fila('Empresa, por año sobre lo invertido',pcA(x.pa)),'con los costos y supuestos del contenedor')}
      ${col('Real · '+m+' meses','#8e5cd9',x.re==null?'<p class="hint" style="margin:4px 0 0">Sin ventas todavía.</p>':fila('Ganancia de la empresa',ars(x.re),x.re<0?'neg':'pos')+fila('Honorarios',ars(x.hon))+fila('Total',ars(x.rt))+fila('Empresa, por año sobre lo invertido',pcA(x.ra)),'si cada venta deja lo que dejan hoy de verdad')}
      ${col('Diferencia','#1baf7a',x.re==null?'<p class="hint" style="margin:4px 0 0">—</p>':fila('Real − proyectado',ars(x.re-x.pe),x.re<x.pe?'neg':'pos')+fila('Contra '+mB+' meses (proyectado)',ars(x.pe-b.pe),x.pe<b.pe?'neg':'pos','Cuánto cambia la ganancia proyectada de la empresa si tardás '+m+' meses en vez de '+mB+'.'),'empresa, toda la rotación')}
     </div>
     <h4 class="bx-t" style="margin-top:14px">Ganancia de la empresa según cuánto tardás <span class="hint">· azul proyectado · violeta real · pasá el mouse por los puntos</span></h4>${curva()}
     <div class="wrap"><table class="nosort an-t"><thead><tr><th>Meses</th><th class="n">Vender por mes</th><th class="n">Productos por mes</th><th class="n">Empresa proyectado</th><th class="n">Empresa real</th><th class="n">Por año (proy.)</th></tr></thead><tbody>
      ${tabla.map(t=>`<tr class="${t.m===m?'an-sel':''}"><td>${t.m} meses</td><td class="n">${ars(t.vm)}</td><td class="n">${nU(t.um)}</td><td class="n"><b class="${t.pe<0?'neg':''}">${ars(t.pe)}</b></td><td class="n">${t.re==null?'—':`<b class="${t.re<0?'neg':''}">${ars(t.re)}</b>`}</td><td class="n">${pcA(t.pa)}</td></tr>`).join('')}</tbody></table></div>
     <p class="hint" style="margin:6px 0 0">Más meses = más depósito, más honorarios y más gastos fijos para la misma venta: por eso la ganancia de la empresa baja. "Real" usa lo que dejaron de verdad las ventas ${R.n?`(de cada $100 sin IVA quedaron $${nU((R.cm||0)*100)} antes de fijos, honorarios y Ganancias)`:''}.</p>`};
  S.oninput=go;go()}

/* ---- pestañas ---- */
const GRUPO={'g-eq':'proy','g-merc':'proy','g-real':'real','g-dia':'comp'};
window.RT_TABS=function(m){m.querySelectorAll(':scope > .kq, :scope > nav.gnav').forEach(e=>e.remove());if(m.querySelector('#rt-res'))return;
  const first=m.querySelector('section.bx[id^="g-"]');if(!first)return;
  first.insertAdjacentHTML('beforebegin',`<div id="rt-res"><p class="hint">Calculando el resumen…</p></div><nav class="rt-tabs">${[['proy','Proyectado'],['real','Real'],['comp','Real contra proyectado']].map(([k,t])=>`<button class="btn" data-rt="${k}">${t}</button>`).join('')}</nav>`);
  let cur='proy';try{cur=localStorage.getItem('rentab_tab')||'proy'}catch(e){}
  window.RT_SET=k=>{cur=k;try{localStorage.setItem('rentab_tab',k)}catch(e){}m.querySelectorAll('[data-rt]').forEach(b=>b.classList.toggle('dk',b.dataset.rt===k));
    m.querySelectorAll('section.bx[id^="g-"]').forEach(s=>{s.style.display=(GRUPO[s.id]||'proy')===k?'':'none'})};
  m.querySelectorAll('[data-rt]').forEach(b=>b.onclick=()=>RT_SET(b.dataset.rt));RT_SET(cur)};

const CSS=`.pj-row{display:grid;gap:6px;margin:0 0 12px}.pj-row label{display:flex;justify-content:space-between;gap:10px}.pj-row input[type=range]{width:100%;accent-color:#141414}
.pj-g{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px}@media(max-width:700px){.pj-g{grid-template-columns:1fr}}
.pj-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.pj-k div{border:1px solid #e4e3df;border-radius:10px;padding:10px;display:grid;gap:4px}
.pj-est{border-left:4px solid var(--ec);background:#fafaf8;border-radius:10px;padding:12px 14px;display:grid;gap:4px;margin:0 0 14px}
.pj-ps{display:grid;gap:8px;margin:6px 0 12px}.pj-p{display:grid;grid-template-columns:26px 56px 1fr auto;gap:12px;align-items:center;border:1px solid #e4e3df;border-radius:12px;padding:8px 12px;background:#fff}
.pj-n{width:26px;height:26px;border-radius:50%;background:#141414;color:#fff;display:grid;place-items:center;font-weight:600}.pj-p img,.pj-ph{width:56px;height:56px;border-radius:8px;object-fit:cover;background:#f1f0ec}
.pj-pi{display:grid;gap:3px;min-width:0}.pj-pr{display:grid;gap:2px;text-align:right}.pj-vb{height:6px;border-radius:4px;background:#ecebe7;overflow:hidden}.pj-vb i{display:block;height:100%;background:#8e5cd9;border-radius:4px}
.rt-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}.rt-c{background:#fff;border:1px solid #e4e3df;border-top:3px solid var(--rc);border-radius:12px;padding:12px 14px;display:grid;gap:6px}
.rt-h{display:flex;align-items:center;gap:8px}.rt-h i{width:8px;height:8px;border-radius:50%;background:var(--rc)}.rt-h .lnk{margin-left:auto}.rt-r{display:flex;justify-content:space-between;gap:10px;align-items:baseline}
.an-cm{display:grid;gap:3px;margin:2px 0}.an-b{height:7px;border-radius:4px;background:#f1f0ec;overflow:hidden}.an-b i{display:block;height:100%;border-radius:4px}
#rt-anual .rt-c{align-content:start}#rt-anual label.an-sw{display:flex!important;flex-direction:row!important;justify-content:flex-start!important;gap:8px;align-items:center;margin:10px 0 0;font-size:13px;cursor:pointer;text-transform:none;letter-spacing:0}#rt-anual .an-sw input{width:auto!important;margin:0;flex:none}.an-tk{position:relative;display:flex;justify-content:space-between;font-size:12px;color:#77756f;height:30px}.an-tk em{position:absolute;top:0;transform:translateX(-50%);font-style:normal;color:#8e5cd9;font-weight:600;white-space:nowrap}
.an-svg{width:100%;height:auto;display:block;margin:4px 0 10px}.an-svg text{font:11px var(--f,system-ui);fill:#77756f}.an-t tr.an-sel td{background:#f3f2ee;font-weight:600}
.rt-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 12px}
@media(max-width:600px){.pj-p{grid-template-columns:22px 44px 1fr}.pj-p img,.pj-ph{width:44px;height:44px}.pj-pr{grid-column:2/-1;text-align:left;display:flex;gap:8px}}`;
window.PROY=function(w,D){if(!w||typeof calcular!=='function')return;if(!document.querySelector('#pj-css')){const s=document.createElement('style');s.id='pj-css';s.textContent=CSS;document.head.appendChild(s)}
  w.querySelectorAll('#pj-sue,#pj-sim').forEach(x=>x.remove());
  w.insertAdjacentHTML('beforeend',`${cajaSueldo()}${cajaSim()}`);pintaSueldo(w);pintaSim(w);
  const gr=document.querySelector('#greal');if(gr){const old=gr.querySelector('#pj-hacer');if(old)old.remove();gr.insertAdjacentHTML('beforeend',`<section class="bx" id="pj-hacer" style="--cc:#1baf7a;margin-top:14px"><header class="bx-h"><i></i><h3>Qué hacer ahora</h3><span class="hint">ventas contra el plan y qué productos empujar</span></header><div class="bx-b"><p class="hint">Calculando…</p></div></section>`);
    cajaHacer(gr.querySelector('#pj-hacer .bx-b'),D).catch(e=>console.warn('hacer',e))}
  try{resumen(D)}catch(e){console.warn('resumen',e)}
  anual(D).catch(e=>console.warn('anual',e))};
})();
