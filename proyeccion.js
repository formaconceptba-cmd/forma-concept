/* ---------- Rentabilidad → Lo proyectado: Ganancias y tu sueldo · Simulador · Qué hacer ahora ----------
   Usa el mismo cálculo de los contenedores (eco-calc.js) con los precios de lista de la tienda, sumando los contenedores abiertos.
   Nada de esto guarda, salvo el botón "Guardar como mi sueldo". */
(function(){
const PL=c=>{const p=(typeof prods!=='undefined'?prods:[]).find(x=>x.id===c);return p&&+p.precio_lista>0?+p.precio_lista:null};
const abiertos=()=>(typeof ECO!=='undefined'&&ECO.ped?ECO.ped:[]).filter(p=>p.estado!=='cerrado');
/* share de la venta con tarjeta que pasa los $2.000.000 (ahí el cliente elige 6 cuotas) */
function share6(r){let v=0,v6=0;r.items.forEach(i=>{const pl=PL(i.codigo)||i.precioARSef,t=pl*(r.p.unidPorVenta||1.5),x=pl*i.cant;v+=x;if(t>=2000000)v6+=x});return v?v6/v:0}
/* corre todos los contenedores abiertos con cambios (baja de precio, meses, descuento, cuotas, sueldo) y suma */
function sim(o={}){const R={venta:0,base:0,gan:0,emp:0,sue:0,pico:0,flojos:0,pierden:0,n:0,anualW:0,tc:+ECO.par.tc||1};
  for(const pe of abiertos()){try{if(pe.proyeccion)continue;const inp=ecoPedido(pe),cat=ecoCatPe(pe),d=+o.baja||0;
    const par={...(pe.par||{})};if(o.meses)par.meses=o.meses;if(o.descTransf!=null)par.descTransf=o.descTransf;if(o.sueldo!=null)par.estructuraMes=o.sueldo;
    inp.items=inp.items.map(i=>({...i,precioARS:Math.round((PL(i.codigo)||i.precioARS)*(1-d))}));
    const cu=o.cuotas===undefined?'2m':o.cuotas;if(cu){const r0=calcular({...inp,par},cat,ECO.par,ECO.ar),card=Math.max(0,1-(r0.p.mixTransf||0)-(r0.p.mixUnPago||0)-(+r0.p.mixDebito||0));
      par.mix6Cuotas=cu==='todas'?card:cu==='2m'?card*share6(r0):0}
    inp.par=par;const r=calcular(inp,cat,ECO.par,ECO.ar);
    R.venta+=r.venta;R.base+=r.baseImponible;R.gan+=r.impGanancias;R.emp+=r.resultado;R.sue+=-r.g.estructura;R.pico+=r.pico;R.anualW+=r.anualizado*r.pico;R.n++;R.meses=r.p.meses;R.ganPct=r.p.ganancias;
    r.items.forEach(i=>{const e=MG.estado(i.netoU,i.retorno,r.p.retornoMinProd);if(e==='warn')R.flojos++;if(e==='bad')R.pierden++})}catch(e){console.warn('sim',e)}}
  R.anual=R.pico?R.anualW/R.pico:0;R.vos=R.emp+R.sue;return R}
const $$=(w,s)=>w.querySelector(s);
const U=(v,tc)=>ars(v*tc);
const pc=v=>(v*100).toFixed(1).replace('.',',').replace(',0','')+'%';

function cajaSueldo(w){const base=sim();if(!base.n)return '';const tc=base.tc,s0=+ECO.par.estructuraMes||0,meses=base.meses||10;
  const sinSue=base.base+base.sue,sCero=Math.max(0,sinSue/meses);
  return `<section class="bx" id="pj-sue" style="--cc:#2f6fdf;margin-top:14px"><header class="bx-h"><i></i><h3>Ganancias y tu sueldo</h3><span class="hint">cuánto impuesto pagaría la empresa según el sueldo que te pagues (proyectado, ${base.n} contenedor${base.n>1?'es':''})</span></header><div class="bx-b">
   <div class="pj-row"><label>Tu sueldo por mes (costo total: sueldo + cargas) <b id="pj-sv"></b></label><input type="range" id="pj-s" min="0" max="${Math.ceil(sCero*1.4/100)*100}" step="100" value="${s0}"></div>
   <div class="pj-k" id="pj-sk"></div>
   <p class="hint" style="margin:8px 0 0">Con un sueldo de <b>${U(sCero,tc)} por mes</b> (US$ ${Math.round(sCero).toLocaleString('es-AR')}) la empresa no paga Ganancias. Ojo: ese sueldo paga aportes y Ganancias personal; el número justo conviene definirlo con la contadora. Ganancias se calcula al ${pc(base.ganPct||0.35)}.</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn" id="pj-s0">Volver a mi sueldo (${U(s0,tc)})</button><button class="btn" id="pj-sc">Probar ${U(sCero,tc)}</button><button class="btn dk" id="pj-sg">Guardar como mi sueldo</button></div></div></section>`}
function pintaSueldo(w){const s=$$(w,'#pj-s');if(!s)return;const tc=+ECO.par.tc||1;const go=()=>{const v=+s.value,R=sim({sueldo:v});$$(w,'#pj-sv').textContent=U(v,tc)+' · US$ '+v.toLocaleString('es-AR');
    $$(w,'#pj-sk').innerHTML=[['Sueldos en la rotación',U(R.sue,tc)],['Base imponible de la empresa',U(R.base,tc)],['Ganancias que paga la empresa',U(R.gan,tc),R.gan>0?'neg':''],['Le queda a la empresa',U(R.emp,tc),R.emp<0?'neg':''],['Te llevás (sueldo + empresa)',U(R.vos,tc),'pos']].map(([t,v,c])=>`<div><span>${t}</span><b class="${c||''}">${v}</b></div>`).join('')};
  s.oninput=go;go();
  $$(w,'#pj-s0').onclick=()=>{s.value=+ECO.par.estructuraMes||0;go()};
  $$(w,'#pj-sc').onclick=()=>{const b=sim();s.value=Math.round(Math.max(0,(b.base+b.sue)/(b.meses||10))/100)*100;go()};
  $$(w,'#pj-sg').onclick=async()=>{const v=+s.value;if(!confirm(`¿Guardar US$ ${v.toLocaleString('es-AR')} por mes como tu sueldo? Cambia todas las proyecciones.`))return;ECO.par.estructuraMes=v;
    const {error}=await sb.from('eco_param').upsert({id:1,par:ECO.par,aranceles:ECO.ar,updated_at:new Date().toISOString()});toast(error?'No se pudo guardar':'Guardado');if(!error&&window.MG){MG.ok=false;MG.cargar(true).then(()=>MG.syncMinimos()).catch(()=>{})}}}

function cajaSim(){const p=ECO.par;return `<section class="bx" id="pj-sim" style="--cc:#8e5cd9;margin-top:14px"><header class="bx-h"><i></i><h3>Simulador</h3><span class="hint">probá cambios y mirá qué pasa con lo que te llevás (no guarda nada)</span></header><div class="bx-b">
   <div class="pj-g">
    <div class="pj-row"><label>Bajar todos los precios de lista <b id="pj-bv"></b></label><input type="range" id="pj-b" min="0" max="30" step="1" value="0"></div>
    <div class="pj-row"><label>Meses para vender todo <b id="pj-mv"></b></label><input type="range" id="pj-m" min="3" max="14" step="1" value="${+p.meses||10}"></div>
    <div class="pj-row"><label>Descuento por transferencia <b id="pj-tv"></b></label><input type="range" id="pj-t" min="0" max="20" step="1" value="${Math.round((+p.descTransf||0)*100)}"></div>
    <div class="pj-row"><label>Cuotas sin interés</label><select id="pj-c"><option value="">Como el modelo (todos en 3 cuotas)</option><option value="2m" selected>6 cuotas desde $2.000.000 (como la tienda)</option><option value="todas">6 cuotas para todos</option></select></div>
   </div>
   <div class="wrap"><table class="nosort"><thead><tr><th></th><th class="n">Hoy</th><th class="n">Probando</th><th class="n">Diferencia</th></tr></thead><tbody id="pj-st"></tbody></table></div>
   <p class="hint" style="margin:8px 0 0">"Hoy" = los precios de la tienda con los supuestos actuales. La baja es sobre el precio de lista: después se siguen aplicando el descuento por transferencia y lo que cuestan las cuotas. Vender más rápido (menos meses) baja el depósito y sube el rinde por año.</p></div></section>`}
function pintaSim(w){const B=$$(w,'#pj-b');if(!B)return;const M=$$(w,'#pj-m'),T=$$(w,'#pj-t'),C=$$(w,'#pj-c'),tc=+ECO.par.tc||1;
  const go=()=>{$$(w,'#pj-bv').textContent=B.value+'%';$$(w,'#pj-mv').textContent=M.value+' meses';$$(w,'#pj-tv').textContent=T.value+'%';
    const H=sim({cuotas:C.value}),S=sim({baja:B.value/100,meses:+M.value,descTransf:T.value/100,cuotas:C.value});
    const F=[['Venta sin IVA','venta',1,'$'],['Ganancias que paga la empresa','gan',-1,'$'],['Le queda a la empresa','emp',1,'$'],['Te llevás (sueldo + empresa)','vos',1,'$'],['Rinde por año','anual',1,'%'],['Productos flojos','flojos',-1,'n'],['Productos que pierden plata','pierden',-1,'n']];
    $$(w,'#pj-st').innerHTML=F.map(([t,k,g,f])=>{const a=H[k],b=S[k],d=b-a,fm=v=>f==='$'?U(v,tc):f==='%'?pc(v):String(v),dd=f==='$'?U(Math.abs(d),tc):f==='%'?(Math.abs(d)*100).toFixed(1).replace('.',',')+' pts':String(Math.abs(d)),ch=f==='n'?d===0:Math.abs(d)<(f==='%'?0.0005:1);
      return `<tr><td>${t}</td><td class="n hint">${fm(a)}</td><td class="n"><b class="${k==='emp'&&b<0?'neg':''}">${fm(b)}</b></td><td class="n ${ch?'hint':d*g>0?'pos':'neg'}">${ch?'=':(d>0?'▲ ':'▼ ')+dd}</td></tr>`}).join('')};
  [B,M,T].forEach(x=>x.oninput=go);C.onchange=go;go()}

/* ---- Qué hacer ahora: reglas simples con las ventas reales y el margen de cada producto ---- */
async function cajaHacer(w,D){const box=$$(w,'#pj-hacer .bx-b');if(!box)return;const L=[];const tc=+ECO.par.tc||1;
  let V=[];try{V=await ventasRent()}catch(e){}const t30=Date.now()-30*864e5,V30=V.filter(v=>new Date(v.f)>=t30);
  const vend={};V30.forEach(v=>(v.its||[]).forEach(i=>{vend[i.id]=(vend[i.id]||0)+(+i.q||0)}));
  const P=(typeof prods!=='undefined'?prods:[]).filter(p=>p.activo&&+p.precio_lista>0&&MG.R[p.id]);
  /* ritmo de ventas contra el plan */
  if(!V.length)L.push(['warn',`Todavía no hay ventas. El plan pide vender <b>${ars(D.vProy||0)} por mes</b> sin IVA; para no perder alcanza con <b>${ars(D.need||0)}</b>. Con las primeras ventas acá te digo si venís bien o mal.`]);
  else{const r=D.vProy?D.v30/D.vProy:0;L.push(r>=1?['ok',`Venís <b>${pc(r-1)} arriba del plan</b> en los últimos 30 días (${ars(D.v30)} contra ${ars(D.vProy)}). Hay espacio para subir algún precio o bajar el descuento.`]:r>=0.7?['warn',`Venís al <b>${pc(r)} del plan</b> en los últimos 30 días. Una promo puntual en los productos que menos salen puede empujar.`]:['bad',`Venís al <b>${pc(r)} del plan</b> en los últimos 30 días (${ars(D.v30)} contra ${ars(D.vProy)}). Conviene empujar: promo en los que menos se venden, anuncios o un combo.`])}
  /* cuánto aguanta bajar cada producto sin quedar flojo */
  const aguante=P.map(p=>{const pl=+p.precio_lista;let ok=0;for(let d=0.01;d<=0.4;d+=0.01){const c=MG.cuentas(p.id,pl*(1-d),{medio:'mix'});if(!c||c.estado==='warn'||c.estado==='bad')break;ok=d}
    const x=MG.R[p.id],plan=(x.i.cant/(x.pz||1))/((x.p&&x.p.meses)||10);return {p,ok,plan,v:vend[p.id]||0}}).sort((a,b)=>b.ok-a.ok);
  const lentos=V.length?aguante.filter(a=>a.v<a.plan*0.5):[];
  if(lentos.length)L.push(['warn',`Se venden poco contra el plan: ${lentos.slice(0,4).map(a=>`<b>${esc(a.p.tipo+' '+a.p.nombre)}</b> (${a.v} de ${Math.round(a.plan)} por mes${a.ok>=0.1?`, aguanta ${Math.round(a.ok*100)}% de descuento`:''})`).join(', ')}.`]);
  const top=aguante.filter(a=>a.ok>=0.1).slice(0,5);
  if(top.length)L.push(['ok',`Los que más margen tienen para una promo sin quedar flojos: ${top.map(a=>`<b>${esc(a.p.tipo+' '+a.p.nombre)}</b> hasta ${Math.round(a.ok*100)}%`).join(', ')}. Mejor una promo a uno o dos de estos que bajar todo parejo.`]);
  /* Ganancias */
  const b=sim();if(b.n&&b.gan>1)L.push(['warn',`Con tu sueldo actual la empresa pagaría <b>${U(b.gan,tc)}</b> de Ganancias en la rotación. Lo podés mover en "Ganancias y tu sueldo".`]);
  box.innerHTML=`<ul class="pj-l">${L.map(([g,t])=>`<li class="t-${g}">${t}</li>`).join('')}</ul>
   <details class="bx-more"><summary>Cuánto aguanta bajar cada producto sin quedar flojo</summary><div class="wrap"><table class="nosort"><thead><tr><th>Producto</th><th class="n">Precio de lista</th><th class="n">Puede bajar hasta</th><th class="n">Vendidas en 30 días</th><th class="n">Plan por mes</th></tr></thead><tbody>${aguante.map(a=>`<tr><td>${esc(a.p.tipo+' '+a.p.nombre)}</td><td class="n">${ars(a.p.precio_lista)}</td><td class="n"><b class="${a.ok<0.05?'neg':''}">${Math.round(a.ok*100)}%</b></td><td class="n">${a.v}</td><td class="n">${Math.round(a.plan*10)/10}</td></tr>`).join('')}</tbody></table></div></details>
   <div style="margin-top:10px"><button class="btn" id="pj-ia">Que la IA lo analice</button><div id="pj-iar"></div></div>`;
  const bi=$$(box,'#pj-ia');bi.onclick=()=>window.iaOpina&&iaOpina(`Sos asesor de una tienda online de muebles importados (FORMA Concept). Con estos datos, decime en 5 puntos cortos qué haría esta semana con precios, promos y ventas. Datos: ${box.innerText.slice(0,2500)}`,$$(box,'#pj-iar'),bi)}

const CSS=`.pj-row{display:grid;gap:6px;margin:0 0 12px}.pj-row label{display:flex;justify-content:space-between;gap:10px}.pj-row input[type=range]{width:100%;accent-color:#141414}
.pj-g{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px}@media(max-width:700px){.pj-g{grid-template-columns:1fr}}
.pj-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.pj-k div{border:1px solid #e4e3df;border-radius:10px;padding:10px;display:grid;gap:4px}
.pj-l{margin:0;padding-left:18px;display:grid;gap:6px}`;
window.PROY=function(w,D){if(!w||typeof calcular!=='function')return;if(!document.querySelector('#pj-css')){const s=document.createElement('style');s.id='pj-css';s.textContent=CSS;document.head.appendChild(s)}
  w.querySelectorAll('#pj-sue,#pj-sim,#pj-hacer').forEach(x=>x.remove());
  w.insertAdjacentHTML('beforeend',`<section class="bx" id="pj-hacer" style="--cc:#1baf7a;margin-top:14px"><header class="bx-h"><i></i><h3>Qué hacer ahora</h3><span class="hint">ventas contra el plan, qué empujar y cuánto aguanta cada producto</span></header><div class="bx-b"><p class="hint">Calculando…</p></div></section>${cajaSueldo(w)}${cajaSim()}`);
  pintaSueldo(w);pintaSim(w);cajaHacer(w,D).catch(e=>console.warn('hacer',e))};
})();
