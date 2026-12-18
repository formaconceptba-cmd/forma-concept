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
    RA={n:X.length,X,dias,venta,g,ads,hon,uds:X.reduce((a,v)=>a+(v.its||[]).reduce((b,i)=>b+(+i.q||0),0),0),cm:venta>0?(g-ads)/venta:null}}
  RA_T=Date.now();return RA}
let AN_M=null,AN_D=0,AN_FIJ=true,AN_HP=null,AN_VER='pe',AN_MET='tot',AN_U='ars';try{AN_FIJ=localStorage.getItem('an_fij')!=='0';const h=localStorage.getItem('an_hp');if(h!=null&&h!=='')AN_HP=+h}catch(e){}
const pcA=v=>v==null||!isFinite(v)?'—':Math.round(v*100)+'%';
const corto=v=>(v<0?'−':'')+(Math.abs(v)>=1e6?'$'+(Math.round(Math.abs(v)/1e5)/10).toLocaleString('es-AR')+' M':'$'+Math.round(Math.abs(v)/1e3).toLocaleString('es-AR')+' mil');
const nU=v=>(Math.round(v*10)/10).toLocaleString('es-AR');
const dv=v=>v==null||!isFinite(v)?'—':(v>0?'+':v<0?'−':'')+Math.abs(Math.round(v*1000)/10).toLocaleString('es-AR')+'%';
/* precios: plan del contenedor contra lista de la tienda hoy contra lo cobrado de verdad (por producto) */
function desvios(){const M={};
  for(const pe of abiertos()){if(pe.proyeccion)continue;try{ecoPedido(pe).items.forEach(i=>{const pz=typeof pzEco==='function'?(+pzEco(i.codigo)||1):1,u=(+i.cant||0)/pz;if(!u)return;const x=M[i.codigo]||(M[i.codigo]={id:i.codigo,u:0,plan:0,q:0,cob:0,lis:0});x.u+=u;x.plan+=(+i.precioARS||0)*pz*u})}catch(e){}}
  ((RA&&RA.X)||[]).forEach(v=>(v.its||[]).forEach(i=>{const x=M[i.id];if(!x||!(+i.p>0))return;const q=+i.q||0;x.q+=q;x.cob+=i.p*q;x.lis+=(+i.l||PL(i.id)||i.p)*q}));
  const L=Object.values(M).map(x=>{const p=PRODS().find(z=>z.id===x.id),plan=x.u?x.plan/x.u:0,lista=PL(x.id);return {...x,nom:p?nom(p):x.id,plan,lista,cobP:x.q?x.cob/x.q:null,dLP:lista&&plan?lista/plan-1:null,dCL:x.q?x.cob/x.lis-1:null}});
  const sw=(f,g)=>{const a=L.filter(f);const n=a.reduce((s,x)=>s+g(x)[0],0),d=a.reduce((s,x)=>s+g(x)[1],0);return d?n/d-1:null};
  return {L,lp:sw(x=>x.lista&&x.plan,x=>[x.lista*x.u,x.plan*x.u]),cl:sw(x=>x.q,x=>[x.cob,x.lis]),cp:sw(x=>x.q&&x.plan,x=>[x.cob,x.plan*x.q])}}
async function anual(D){let el=document.querySelector('#rt-anual');const res=document.querySelector('#rt-res');if(!res)return;
  if(!el){res.insertAdjacentHTML('afterend',`<section class="bx" id="rt-anual" style="--cc:#141414;margin-top:14px"><header class="bx-h"><i></i><h3>Rentabilidad anual</h3><span class="hint">empresa, honorarios y total, separados</span><span class="an-hb"><button class="btn" data-an="full" title="Ver en pantalla completa">⤢ Agrandar</button><button class="btn" data-an="min" title="Achicar o abrir">−</button></span></header><div class="bx-b"><p class="hint">Calculando…</p></div></section>`);el=document.querySelector('#rt-anual');
    let mn=false;try{mn=localStorage.getItem('an_min')==='1'}catch(e){}el.classList.toggle('an-min',mn);el.querySelector('[data-an="min"]').textContent=mn?'+':'−';
    el.querySelector('[data-an="min"]').onclick=e=>{const v=el.classList.toggle('an-min');e.target.textContent=v?'+':'−';if(v)el.classList.remove('an-full');try{localStorage.setItem('an_min',v?'1':'0')}catch(x){}};
    el.querySelector('[data-an="full"]').onclick=e=>{const v=el.classList.toggle('an-full');el.classList.remove('an-min');e.target.textContent=v?'✕ Cerrar':'⤢ Agrandar';document.body.style.overflow=v?'hidden':''};
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&el.classList.contains('an-full'))el.querySelector('[data-an="full"]').click()})}
  const box=el.querySelector('.bx-b'),B=sim();if(!B.n){box.innerHTML='<p class="hint">Cargá un contenedor abierto en Costos de importación y venta para ver la rentabilidad anual.</p>';return}
  const R=await realAnual().catch(()=>({n:0}));if(!box.isConnected)return;
  const tc=B.tc,gp=+(B.ganPct||ECO.par.ganancias||0.25),fij=+D.fij||0,mB=+B.meses||10,cap=B.pico*tc,imp=x=>x-Math.max(0,x)*gp;
  /* honorarios: un % de lo vendido (por defecto, el mismo que hoy a ${mB} meses), con tope: nunca más de lo que deja a la empresa su ganancia mínima */
  const hpBase=B.venta?B.sue/B.venta:0,hp=AN_HP!=null?AN_HP/100:hpBase,resv=gMinOn()?(+ECO.par.gananciaMin)/(1-gp)*B.n*tc:0;
  const SC={},S2=(m,d)=>{const k=m+'|'+d;return SC[k]||(SC[k]=m===mB&&!d?B:sim({meses:m,baja:d/100}))};
  const reparte=a=>{const h=Math.max(0,Math.min(hp*a.VT,a.antes-resv));return {hon:h,emp:imp(a.antes-h),tope:h<hp*a.VT-1}};
  const CC={},cuenta=(m,d=0)=>{const k=m+'|'+d;if(CC[k])return CC[k];const P=S2(m,d),P0=S2(m,0),VT=P.venta*tc,VT0=P0.venta*tc,fx=AN_FIJ?fij*m:0;
    const aP=(P.base+P.sue)*tc-fx,aR=R.cm!=null?VT0*(R.cm-d/100)-P.dep*tc-fx:null,p=reparte({VT,antes:aP}),r=aR!=null?reparte({VT,antes:aR}):null;
    return CC[k]={P,fx,aP,aR,VT0,m,d,VT,vm:VT/m,um:P.uds/m,uds:P.uds,hon:p.hon,pe:p.emp,tope:p.tope,pt:p.emp+p.hon,pa:cap?p.emp*12/m/cap:null,
      re:r&&r.emp,rhon:r&&r.hon,rt:r&&r.emp+r.hon,ra:cap&&r?r.emp*12/m/cap:null}};
  const b=cuenta(mB),fa=12/mB,fr=R.n?365/R.dias:0;
  const rA=R.n?(()=>{const antes=(R.g-R.ads-R.hon)*fr-(AN_FIJ?fij*12:0),emp=imp(antes),hon=R.hon*fr;return {v:R.venta*fr,emp,hon,tot:emp+hon,u:R.uds*fr}})():null;
  const pA={v:b.VT*fa,emp:b.pe*fa,hon:b.hon*fa,tot:b.pt*fa,u:b.uds*fa};
  const fila=(t,v,c,h)=>`<div class="rt-r"><span class="hint">${t}${h?` <i class="qm" tabindex="0" data-tip="${esc(h)}">?</i>`:''}</span><b class="${c||''}">${v}</b></div>`;
  const col=(t,cl,x,sub)=>`<div class="rt-c" style="--rc:${cl}"><div class="rt-h"><i></i><b>${t}</b></div><span class="hint" style="margin-top:-4px">${sub}</span>${x}</div>`;
  const P1=col('Proyectado · por año','#2f6fdf',fila('Ventas (sin IVA)',ars(pA.v))+fila('Productos vendidos',Math.round(pA.u).toLocaleString('es-AR'))+fila('Ganancia de la empresa',ars(pA.emp),pA.emp<0?'neg':'pos','Lo que le queda a Del Gruppo después de pagar todo, los honorarios y el impuesto a las Ganancias.')+fila('Honorarios Franco y María',ars(pA.hon),'','Lo que facturan ustedes como monotributistas, según lo vendido. No es ganancia de la empresa: es su trabajo.')+fila('Total (empresa + honorarios)',ars(pA.tot))+fila('Sobre la plata invertida: solo empresa',pcA(b.pa),'','Ganancia de la empresa en un año ÷ la plata que se pone en el contenedor (el pico de caja).')+fila('Sobre la plata invertida: con honorarios',pcA(cap?pA.tot/cap:null),'','Igual, pero sumando los honorarios. Este número se ve más lindo porque mezcla sueldo con ganancia.'),
    `${mB} meses de rotación, ${B.n} contenedor${B.n>1?'es':''} abierto${B.n>1?'s':''}`);
  const R1=rA?col('Real · por año','#8e5cd9',fila('Ventas (sin IVA)',ars(rA.v))+fila('Productos vendidos',Math.round(rA.u).toLocaleString('es-AR'))+fila('Ganancia de la empresa',ars(rA.emp),rA.emp<0?'neg':'pos','Lo que dejaron de verdad las ventas (costo, comisiones, IIBB, envíos, anuncios), menos gastos fijos, honorarios facturados e impuesto a las Ganancias.')+fila('Honorarios facturados',ars(rA.hon),'','Gastos cargados con concepto "Honorarios Franco" o "Honorarios María".')+fila('Total (empresa + honorarios)',ars(rA.tot))+fila('Sobre la plata invertida: solo empresa',pcA(cap?rA.emp/cap:null))+fila('Sobre la plata invertida: con honorarios',pcA(cap?rA.tot/cap:null)),
    R.dias>=360?'últimos 12 meses':`${R.n} venta${R.n>1?'s':''} en ${Math.round(R.dias)} días, llevado a un año`)
    :col('Real · por año','#8e5cd9','<p class="hint" style="margin:4px 0 0">Todavía no hay ventas. Cuando haya, se completa solo.</p>','');
  const cmp=rA?(()=>{const L=[['Ventas',rA.v,pA.v],['Ganancia de la empresa',rA.emp,pA.emp],['Honorarios',rA.hon,pA.hon],['Total',rA.tot,pA.tot]],mx=Math.max(1,...L.flatMap(x=>[Math.abs(x[1]),Math.abs(x[2])]));
    return col('Real contra proyectado','#1baf7a',L.map(([t,r,p])=>`<div class="an-cm"><div class="rt-r"><span class="hint">${t}</span><b class="${p&&r<p*0.95?'neg':'pos'}">${p?Math.round(r/p*100)+'%':'—'}</b></div>
      <div class="an-b"><i style="width:${Math.abs(p)/mx*100}%;background:#2f6fdf${p<0?';opacity:.45':''}" data-tip="Proyectado: ${esc(ars(p))}"></i></div><div class="an-b"><i style="width:${Math.abs(r)/mx*100}%;background:#8e5cd9${r<0?';opacity:.45':''}" data-tip="Real: ${esc(ars(r))}"></i></div></div>`).join('')+'<span class="hint">Azul: proyectado · violeta: real. El % es real ÷ proyectado.</span>','por año')})()
    :col('Real contra proyectado','#1baf7a','<p class="hint" style="margin:4px 0 0">Aparece con las primeras ventas.</p>','');
  const ritmo=R.n?R.venta/(R.dias/30):0,mR=ritmo>0?b.VT/ritmo:null,DS=desvios(),dReal=DS.cp!=null&&DS.cp<0?Math.min(30,-DS.cp*100):null;
  if(AN_M==null)AN_M=mB;
  const tk=(v,mn,mx,t)=>v!=null&&v>=mn&&v<=mx?`<em style="left:${Math.min(82,Math.max(18,(v-mn)/(mx-mn)*100))}%">▲ ${t}</em>`:'';
  box.innerHTML=`<div class="rt-g">${P1}${R1}${cmp}</div>
   <p class="hint" style="margin:8px 0 0">El % que se ve en cada contenedor (${pcA(B.anual)} anual) es sobre la plata invertida y <b>ya descuenta los honorarios</b>. Acá lo ves separado: lo que gana la empresa, lo que cobran ustedes, y la suma.</p>
   <div class="an-op"><label class="an-sw"><input type="checkbox" id="an-fij" ${AN_FIJ?'checked':''}><span>Restar también los gastos fijos de la tienda (${fij?ars(fij)+' por mes':'<b class="neg">no hay cargados</b>'})</span></label>
    <label class="an-sw"><span>Honorarios: $</span><input class="num" id="an-hp" style="width:58px" inputmode="decimal" value="${(Math.round(hp*1000)/10).toLocaleString('es-AR')}"><span>de cada $100 vendidos (sin IVA), con tope <i class="qm" tabindex="0" data-tip="${esc(`Los honorarios se cobran según lo que se vende, no un fijo por mes. Por defecto es el mismo % que hoy a ${mB} meses ($${nU(hpBase*100)} de cada $100). Tope: nunca más de lo que deja a la empresa ${resv?'su ganancia mínima ('+ars(resv)+' antes de Ganancias)':'en cero'}: si la empresa no gana, no se cobran.`)}">?</i></span>${AN_HP!=null?' <button class="lnk" id="an-hpr">volver a '+nU(hpBase*100)+'</button>':''}</label></div>
   ${b.tope?`<p class="an-av">Con $${nU(hp*100)} de cada $100 los honorarios llegan al <b>tope</b>: la empresa se queda siempre con su ganancia mínima y lo que sube o baja con los meses y el precio son los <b>honorarios</b>. Mirá "Total" u "Honorarios" en el gráfico y en el mapa.</p>`:''}
   <h4 class="bx-t" style="margin-top:18px">¿Y si tardamos más en vender, o vendemos más barato? <span class="hint">· mové las barras</span></h4>
   <div class="an-2"><div class="pj-row"><label>Tardamos en vender todo <b id="an-mv"></b></label><input type="range" id="an-m" min="4" max="18" step="1" value="${AN_M}">
     <div class="an-tk"><span>4</span>${tk(mR,4,18,'ritmo real: '+nU(mR||0)+' meses')}<span>18</span></div></div>
    <div class="pj-row"><label>Vendemos más barato que la lista de hoy <b id="an-dv"></b></label><input type="range" id="an-d" min="0" max="30" step="5" value="${AN_D}">
     <div class="an-tk"><span>0%</span>${tk(dReal,0,30,'real hoy: −'+nU(dReal||0)+'%')}<span>30%</span></div></div></div>
   <div id="an-out"></div>
   <h4 class="bx-t" style="margin-top:20px">Precios: proyectado contra real <span class="hint">· de dónde salen los valores de venta</span></h4><div id="an-px"></div>`;
  box.querySelector('#an-fij').onchange=e=>{AN_FIJ=e.target.checked;try{localStorage.setItem('an_fij',AN_FIJ?'1':'0')}catch(x){}anual(D)};
  box.querySelector('#an-hp').onchange=e=>{const v=parseFloat(String(e.target.value).replace(',','.'));AN_HP=isFinite(v)&&v>=0?v:null;try{localStorage.setItem('an_hp',AN_HP==null?'':String(AN_HP))}catch(x){}anual(D)};
  const hr=box.querySelector('#an-hpr');if(hr)hr.onclick=e=>{e.preventDefault();AN_HP=null;try{localStorage.removeItem('an_hp')}catch(x){}anual(D)};
  const SM=box.querySelector('#an-m'),SD=box.querySelector('#an-d');
  /* qué se mira (empresa / honorarios / total) y cómo (pesos en la rotación / % por año sobre lo invertido): un solo control para el gráfico y el mapa */
  const MT={emp:['pe','re','Empresa'],hon:['hon','rhon','Honorarios'],tot:['pt','rt','Empresa + honorarios']},met=()=>MT[AN_MET]||MT.tot;
  const pctU=()=>AN_U==='pct'&&cap>0,V=(x,k)=>x[k]==null?null:pctU()?x[k]*12/x.m/cap:x[k],F=v=>v==null?'—':pctU()?pcA(v):corto(v),FL=v=>v==null?'—':pctU()?pcA(v)+' por año sobre lo invertido':ars(v)+' en toda la rotación';
  const seg=(a,L,cur)=>`<span class="an-seg">${L.map(([k,t])=>`<button class="btn ${cur===k?'dk':''}" data-${a}="${k}">${t}</button>`).join('')}</span>`;
  const barra=()=>`<div class="an-bar"><span class="hint">Mirar</span>${seg('met',[['emp','Empresa'],['hon','Honorarios'],['tot','Empresa + honorarios']],AN_MET)}<span class="hint">en</span>${seg('u',[['ars','$ en la rotación'],['pct','% por año']],AN_U)}${R.cm!=null?`<span class="hint">mapa</span>${seg('ver',[['pe','Proyectado'],['re','Real']],AN_VER==='re'?'re':'pe')}`:''}</div>`;
  const curva=d=>{const xs=[];for(let m=4;m<=18;m++)xs.push(cuenta(m,d));const W=520,H=170,L=58,Rm=8,T=10,Bm=24,[kp,kr]=met(),vals=xs.flatMap(x=>[V(x,kp),V(x,kr)].filter(v=>v!=null)).concat(0),mn=Math.min(...vals),mxv=Math.max(...vals),sp=mxv-mn||1;
    const X=m=>L+(m-4)/14*(W-L-Rm),Y=v=>T+(mxv-v)/sp*(H-T-Bm),line=(k,c)=>xs.some(x=>x[k]!=null)?`<polyline fill="none" stroke="${c}" stroke-width="2.5" points="${xs.map(x=>X(x.m)+','+Y(V(x,k))).join(' ')}"/>${xs.map(x=>`<circle cx="${X(x.m)}" cy="${Y(V(x,k))}" r="${x.m===+SM.value?5:3}" fill="${c}" data-tip="${x.m} meses · ${k===kp?'proyectado':'real'}: ${esc(met()[2].toLowerCase())} ${esc(FL(V(x,k)))}"/>`).join('')}`:'';
    const yt=[mxv,(mxv+mn)/2,mn].map(v=>`<text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${F(v)}</text>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="an-svg" role="img" aria-label="${esc(met()[2])} según los meses que se tarda en vender">
     ${mn<0?`<line x1="${L}" x2="${W-Rm}" y1="${Y(0)}" y2="${Y(0)}" stroke="#c0392b" stroke-dasharray="4 4"/>`:''}<line x1="${X(+SM.value)}" x2="${X(+SM.value)}" y1="${T}" y2="${H-Bm}" stroke="#141414" stroke-opacity=".15" stroke-width="10"/>
     ${yt}${xs.filter(x=>x.m%2===0).map(x=>`<text x="${X(x.m)}" y="${H-6}" text-anchor="middle">${x.m}</text>`).join('')}${line(kp,'#2f6fdf')}${line(kr,'#8e5cd9')}</svg>`};
  /* mapa de colores: meses × descuento */
  const mapa=(m0,d0)=>{const MS=[6,8,10,12,14,16,18],DS2=[0,5,10,15,20,25,30],k=met()[AN_VER==='re'&&R.cm!=null?1:0],G=MS.map(m=>DS2.map(d=>V(cuenta(m,d),k))),mx=Math.max(1e-9,...G.flat().filter(v=>v!=null).map(Math.abs));
    const bg=v=>v==null?'transparent':v>=0?`rgba(27,175,122,${0.12+0.6*v/mx})`:`rgba(192,57,43,${0.12+0.6*-v/mx})`;
    return `<div class="wrap"><table class="nosort an-hm"><thead><tr><th>Meses ↓ · más barato →</th>${DS2.map(d=>`<th class="n">${d?'−'+d+'%':'lista'}</th>`).join('')}</tr></thead><tbody>
     ${MS.map((m,i)=>`<tr><td>${m} m</td>${DS2.map((d,j)=>`<td class="n${m===m0&&d===d0?' an-on':''}" style="background:${bg(G[i][j])}" data-am="${m}|${d}" data-tip="${m} meses, ${d?d+'% más barato':'a precio de lista'}: ${esc(met()[2].toLowerCase())} ${esc(FL(G[i][j]))}">${F(G[i][j])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`};
  /* desglose: de la venta al % por año sobre lo invertido, paso a paso */
  const desg=x=>{const P=x.P,o=v=>(v||0)*tc,hayR=x.aR!=null,m=x.m,rest=o(P.venta)-o(P.cf)-o(P.iibb)-o(P.gv)-o(P.dep)-(x.aP+x.fx);
    const L=[['Ventas, sin IVA',x.VT,hayR?x.VT:null,'Lo que se cobra por todo el contenedor, sacando el IVA (que no es de ustedes).'],
     ['− Costo del contenedor puesto en el depósito',-o(P.cf),null,'Fábrica (FOB), flete, seguro, aduana, impuestos de importación y despachante.'],
     ['− Ingresos Brutos',-o(P.iibb),null,'Impuesto provincial sobre lo vendido.'],
     ['− Gastos de venta',-o(P.gv),null,'Comisiones de cobro, costo de las cuotas, descuento por transferencia, envíos, publicidad y lo demás que cuesta vender.'],
     ['− Depósito',-o(P.dep),hayR?-o(P.dep):null,'Alquiler del depósito y recepción durante '+m+' meses.']];
    if(Math.abs(rest)>1000)L.push(['− Otros',-rest,null,'Resto de costos del contenedor que no entran en las líneas de arriba.']);
    if(hayR)L.push(['− Costos y gastos, según las ventas reales',null,-(x.VT-x.VT0*(R.cm-x.d/100)),'En lo real no se separa línea por línea: se usa lo que de verdad dejó cada venta de los últimos 12 meses.']);
    if(x.fx)L.push(['− Gastos fijos de la tienda',-x.fx,hayR?-x.fx:null,'']);
    const gP=x.aP-x.hon-x.pe,gR=hayR?x.aR-x.rhon-x.re:null;
    const T=[['= Queda antes de honorarios',x.aP,x.aR,'',1],['− Honorarios',-x.hon,hayR?-x.rhon:null,'Un % de lo vendido, con tope: nunca dejan a la empresa debajo de su ganancia mínima.'],['− Impuesto a las Ganancias',-gP,hayR?-gR:null,'Se paga sobre lo que queda después de honorarios.'],['= Ganancia de la empresa',x.pe,x.re,'',1],['Empresa + honorarios',x.pt,x.rt,'Lo que ganan ustedes en total: la empresa más lo que cobran.',1]];
    const mon=v=>v<0?"−"+ars(-v):ars(v),pc=(v,f)=>cap&&v!=null?pcA(v*f/cap):'—',fA=12/m;
    const tr=([t,a,b,h,bold],fmt)=>`<tr${bold?' class="an-sel"':''}><td>${t}${h?` <i class="qm" tabindex="0" data-tip="${esc(h)}">?</i>`:''}</td><td class="n">${a==null?'':fmt?fmt(a):mon(a)}</td>${hayR?`<td class="n">${b==null?'':fmt?fmt(b):mon(b)}</td>`:''}</tr>`;
    const pr=(t,kP,kR,f,bold,h)=>tr([t,pc(kP,f),hayR?pc(kR,f):null,h,bold],v=>v);
    let ab=false;try{ab=JSON.parse(localStorage.getItem('an_det')||'{}').x===true}catch(e){}
    return `<details class="an-d an-dx" data-det="x" ${ab?'open':''}><summary><b>¿De dónde sale el %?</b> <span class="hint">· desglose paso a paso, ${m} meses${x.d?' · −'+x.d+'%':' · precio de lista'}</span></summary>
     <div class="wrap"><table class="nosort an-t"><thead><tr><th></th><th class="n">Proyectado</th>${hayR?'<th class="n">Real</th>':''}</tr></thead><tbody>
     ${L.map(r=>tr(r)).join('')}${T.map(r=>tr(r)).join('')}${tr(['Plata invertida (lo máximo puesto a la vez)',cap,hayR?cap:null,'Lo que llega a estar puesto en el contenedor antes de que las ventas lo devuelvan.',1])}
     ${pr('Empresa: en los '+m+' meses, sobre lo invertido',x.pe,x.re,1,0,'Ganancia de la empresa ÷ plata invertida.')}
     ${pr('Empresa: por año (× 12 ÷ '+m+')',x.pe,x.re,fA,1,'Lo mismo llevado a 12 meses, para comparar con un plazo fijo u otra inversión.')}
     ${pr('Empresa + honorarios: en los '+m+' meses',x.pt,x.rt,1,0,'')}
     ${pr('Empresa + honorarios: por año (× 12 ÷ '+m+')',x.pt,x.rt,fA,1,'')}
     </tbody></table></div></details>`};
  const go=()=>{const m=+SM.value,d=+SD.value;AN_M=m;AN_D=d;box.querySelector('#an-mv').textContent=m+' meses';box.querySelector('#an-dv').textContent=d?d+'% más barato':'precio de lista';const x=cuenta(m,d);
    const k=(t,v,s,c)=>`<div><span>${t}</span><b class="${c||''}">${v}</b>${s?`<small class="hint">${s}</small>`:''}</div>`;
    const anio=(e,h)=>fila('Empresa, por año sobre lo invertido',pcA(cap?e*12/m/cap:null),'','Ganancia de la empresa llevada a un año ÷ la plata que se pone en el contenedor.')+fila('Empresa + honorarios, por año sobre lo invertido',pcA(cap?(e+h)*12/m/cap:null),'','Lo mismo sumando los honorarios: es lo que ganan ustedes en total por la plata que ponen.');
    let abiertos2={g:true,m:true};try{abiertos2=JSON.parse(localStorage.getItem('an_det')||'{"g":true,"m":true}')}catch(e){}
    box.querySelector('#an-out').innerHTML=`<div class="kq kq3 an-k">${k('Hay que vender por mes',ars(x.vm),'sin IVA · '+ars(x.vm*1.21)+' con IVA')}${k('Productos por mes',nU(x.um),`de ${nU(x.uds)} en total`)}${k('Ritmo real hoy',R.n?ars(ritmo):'—',R.n?(ritmo>=x.vm?'te alcanza':'faltan '+ars(x.vm-ritmo)+' por mes'):'sin ventas todavía',R.n?(ritmo>=x.vm?'pos':'neg'):'')}</div>
     <div class="rt-g" style="margin-top:10px">
      ${col('Proyectado · '+m+' meses'+(d?' · −'+d+'%':''),'#2f6fdf',fila('Ganancia de la empresa',ars(x.pe),x.pe<0?'neg':'pos')+fila('Honorarios',ars(x.hon)+(x.tope?' <small class="hint">(tope)</small>':''),'',x.tope?'No alcanza para el % completo: se cobra solo lo que deja a la empresa su ganancia mínima.':'')+fila('Empresa + honorarios',ars(x.pt))+anio(x.pe,x.hon),'con los costos y supuestos del contenedor')}
      ${col('Real · '+m+' meses'+(d?' · −'+d+'%':''),'#8e5cd9',x.re==null?'<p class="hint" style="margin:4px 0 0">Sin ventas todavía.</p>':fila('Ganancia de la empresa',ars(x.re),x.re<0?'neg':'pos')+fila('Honorarios',ars(x.rhon))+fila('Empresa + honorarios',ars(x.rt))+anio(x.re,x.rhon),'si cada venta deja lo que dejan hoy de verdad')}
      ${col('Diferencia','#1baf7a',(x.re==null?'':fila('Real − proyectado (empresa)',ars(x.re-x.pe),x.re<x.pe?'neg':'pos'))+fila('Empresa contra el plan',ars(x.pe-b.pe),x.pe<b.pe?'neg':'pos','Contra el plan de hoy: '+mB+' meses a precio de lista.')+fila('Honorarios contra el plan',ars(x.hon-b.hon),x.hon<b.hon?'neg':'')+fila('Empresa + honorarios contra el plan',ars(x.pt-b.pt),x.pt<b.pt?'neg':''),'toda la rotación, contra '+mB+' meses a precio de lista')}
     </div>
     ${desg(x)}
     <div class="an-vis">${barra()}
      <div class="an-2v">
       <details class="an-d" data-det="g" ${abiertos2.g?'open':''}><summary><b>Según cuánto tardamos</b> <span class="hint">· ${d?'vendiendo '+d+'% más barato':'a precio de lista'} · azul proyectado, violeta real</span></summary>${curva(d)}</details>
       <details class="an-d" data-det="m" ${abiertos2.m?'open':''}><summary><b>Meses × precio</b> <span class="hint">· verde gana, rojo pierde · tocá un cuadro para verlo arriba</span></summary>${mapa(m,d)}</details>
      </div></div>
     <p class="hint" style="margin:6px 0 0">Tardar más suma depósito y gastos fijos; vender más barato achica lo que deja cada venta. Los honorarios acompañan lo vendido, así que no se acumulan meses de sueldo. "Real" usa lo que dejaron de verdad las ventas ${R.n?`(de cada $100 sin IVA quedaron $${nU((R.cm||0)*100)} antes de fijos, honorarios y Ganancias)`:''}.</p>`;
    box.querySelectorAll('[data-met]').forEach(bt=>bt.onclick=()=>{AN_MET=bt.dataset.met;go()});
    box.querySelectorAll('[data-u]').forEach(bt=>bt.onclick=()=>{AN_U=bt.dataset.u;go()});
    box.querySelectorAll('details[data-det]').forEach(dt=>dt.ontoggle=()=>{abiertos2[dt.dataset.det]=dt.open;try{localStorage.setItem('an_det',JSON.stringify(abiertos2))}catch(e){}});
    box.querySelectorAll('[data-ver]').forEach(bt=>bt.onclick=()=>{AN_VER=bt.dataset.ver;go()});
    box.querySelectorAll('[data-am]').forEach(c=>c.onclick=()=>{const [mm,dd]=c.dataset.am.split('|');SM.value=mm;SD.value=dd;go();SM.scrollIntoView({behavior:'smooth',block:'center'})})};
  SM.oninput=go;SD.oninput=go;go();
  /* precios: de dónde salen y cuánto se desvían */
  const px=box.querySelector('#an-px'),c3=(t,v,s,c)=>`<div><span>${t}</span><b class="${c||''}">${v}</b><small class="hint">${s}</small></div>`;
  px.innerHTML=`<p class="hint" style="margin:0 0 8px">Lo proyectado usa el <b>precio de lista de la tienda hoy</b> (Productos), no el precio que se cargó en el contenedor cuando se planificó. Lo real usa lo que se <b>cobró de verdad</b> en cada venta (con descuentos, transferencia y promos).</p>
   <div class="kq kq3 an-k">${c3('Lista hoy contra plan del contenedor',dv(DS.lp),'promedio, pesado por unidades',DS.lp<0?'neg':DS.lp>0?'pos':'')}${c3('Cobrado contra lista',DS.cl==null?'—':dv(DS.cl),DS.cl==null?'aparece con las ventas':'lo que se cobró de verdad vs. la lista de ese día',DS.cl<0?'neg':'')}${c3('Cobrado contra plan del contenedor',DS.cp==null?'—':dv(DS.cp),DS.cp==null?'aparece con las ventas':'el desvío total',DS.cp<0?'neg':DS.cp>0?'pos':'')}</div>
   <details class="bx-more" style="margin-top:8px"><summary>Ver por producto</summary><div class="wrap"><table class="an-t"><thead><tr><th>Producto</th><th class="n">Plan contenedor</th><th class="n">Lista hoy</th><th class="n">Desvío</th><th class="n">Cobrado promedio</th><th class="n">Desvío vs. lista</th><th class="n">Vendidas</th></tr></thead><tbody>
    ${DS.L.sort((a,b)=>(a.dLP??0)-(b.dLP??0)).map(x=>`<tr><td>${esc(x.nom)}</td><td class="n">${ars(x.plan)}</td><td class="n">${x.lista?ars(x.lista):'—'}</td><td class="n"><b class="${x.dLP<-0.005?'neg':x.dLP>0.005?'pos':''}">${dv(x.dLP)}</b></td><td class="n">${x.cobP?ars(x.cobP):'—'}</td><td class="n">${x.dCL==null?'—':`<b class="${x.dCL<-0.005?'neg':''}">${dv(x.dCL)}</b>`}</td><td class="n">${x.q||0}</td></tr>`).join('')}</tbody></table></div></details>`}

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
.an-svg{width:100%;max-width:560px;height:auto;display:block;margin:6px auto 4px}.an-vis{border:1px solid #e4e3df;border-radius:12px;padding:12px 14px;margin-top:14px;background:#fff}.an-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 10px}.an-2v{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:18px}@media(max-width:900px){.an-2v{grid-template-columns:1fr}}.an-dx{margin-top:12px;border:1px solid #e4e3df;border-radius:12px;padding:8px 14px;background:#fff}.an-dx .an-t td{padding:6px 8px;font-size:13px}.an-d>summary{cursor:pointer;padding:4px 0;font-size:13.5px}.an-hm td,.an-hm th{padding:6px 7px;font-size:12.5px}.an-svg text{font:11px var(--f,system-ui);fill:#77756f}.an-t tr.an-sel td{background:#f3f2ee;font-weight:600}
.an-hb{margin-left:auto;display:flex;gap:6px}.an-hb .btn{padding:4px 10px;font-size:12.5px}#rt-anual.an-min>.bx-b{display:none}#rt-anual.an-full{position:fixed;inset:10px;z-index:80;overflow:auto;margin:0!important;background:#fff;box-shadow:0 0 0 100vmax rgba(0,0,0,.35)}
#rt-anual #an-hp{width:64px!important;flex:none;text-align:right}
.an-2{display:grid;grid-template-columns:1fr 1fr;gap:4px 28px}@media(max-width:700px){.an-2{grid-template-columns:1fr}}.an-op{display:flex;flex-wrap:wrap;gap:4px 24px}
.an-mh{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:16px 0 6px}.an-seg{display:flex;gap:4px}.an-seg .btn{padding:3px 10px;font-size:12.5px}.an-av{margin:10px 0 0;padding:9px 12px;border-radius:9px;background:#fff6e5;border:1px solid #f0d9a8;font-size:13px}.an-hm td{cursor:pointer;font-variant-numeric:tabular-nums}.an-hm td.an-on{outline:2px solid #141414;outline-offset:-2px;font-weight:700}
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
