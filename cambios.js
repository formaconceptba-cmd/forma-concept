/* ---------- Inicio: cartel "Qué cambió" ----------
   Guarda una foto de los números principales de cada contenedor abierto (te queda, plata a poner, retorno, rinde por año,
   margen, costo) y de los estados de los productos. Al volver a Inicio compara con la foto anterior: si algo cambió,
   muestra el antes → después y qué lo causó (parámetros, aranceles, facturas, precios, cantidades). Con × se da por visto
   y la foto nueva pasa a ser la base. La foto se guarda en este navegador. */
(function(){
const KEY='forma_inicio_foto_v1';
const lee=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}};
const guarda=f=>{try{localStorage.setItem(KEY,JSON.stringify(f))}catch(e){}};
const usd=v=>(v<0?'−':'')+'US$ '+Math.round(Math.abs(v)).toLocaleString('es-AR');
const pct=v=>v==null?'—':(v*100).toFixed(1).replace('.',',')+'%';
const num=v=>String(v).replace('.',',');

async function foto(){
  if(typeof ECO==='undefined'||typeof ecoCalc!=='function')return null;
  if(!ECO.ped||!ECO.ped.length)await ecoLoad();
  const C={};
  for(const pe of ECO.ped.filter(p=>p.estado!=='cerrado')){try{const r=ecoCalc(pe),pp=pe.par||{};
    C[pe.id]={n:pe.nombre,res:r.resultado,pico:r.pico,ret:r.retorno,anual:r.anualizado,mb:r.venta?r.margenBruto/r.venta:null,costo:r.costoFinal,venta:r.venta,
      fact:(pp.facturas||[]).length,cerr:+pp.costoCerrado?1:0,
      it:r.items.map(i=>i.codigo+':'+i.cant).sort().join(','),cong:pe.proyeccion?1:0}}catch(e){}}
  const E={top:0,ok:0,warn:0,bad:0},PR={};
  try{if(window.MG){await MG.cargar(true);(typeof prods!=='undefined'?prods:[]).filter(p=>p.activo&&p.precio_lista>0).forEach(p=>{PR[p.id]=+p.precio_lista;const c=MG.cuentas(p.id,+p.precio_lista);if(c)E[c.estado]=(E[c.estado]||0)+1})}}catch(e){}
  const par={};Object.entries(ECO.par||{}).forEach(([k,v])=>{if(typeof v!=='object')par[k]=v});
  return {t:Date.now(),C,E,PR,par,ar:ECO.ar||{}};
}

/* qué causó el cambio */
function causas(a,b){const L=[];
  const lbl=k=>(typeof PAR_LBL!=='undefined'&&PAR_LBL[k]&&PAR_LBL[k][1])||({tc:'Dólar'})[k]||k;
  const keys=new Set([...Object.keys(a.par||{}),...Object.keys(b.par||{})]);
  const P=[...keys].filter(k=>String(a.par[k])!==String(b.par[k])&&!(a.par[k]==null&&b.par[k]==null));
  P.slice(0,8).forEach(k=>L.push(`${esc(lbl(k))}: <b>${a.par[k]==null?'—':num(a.par[k])}</b> → <b>${b.par[k]==null?'—':num(b.par[k])}</b>`));
  if(P.length>8)L.push(`y ${P.length-8} parámetros más`);
  const ak=new Set([...Object.keys(a.ar||{}),...Object.keys(b.ar||{})]),AR=[...ak].filter(k=>JSON.stringify(a.ar[k])!==JSON.stringify(b.ar[k]));
  if(AR.length){const pr=AR.filter(k=>k[0]==='@').map(k=>k.slice(1)),sc=AR.filter(k=>k[0]!=='@');
    if(pr.length)L.push(`Aranceles (derecho + tasa) de ${pr.length} producto${pr.length>1?'s':''}: ${esc(pr.slice(0,6).join(', '))}${pr.length>6?'…':''}`);
    if(sc.length)L.push(`Arancel de respaldo de ${esc(sc.join(', '))}`)}
  const pk=Object.keys(b.PR||{}).filter(k=>a.PR&&a.PR[k]!=null&&a.PR[k]!==b.PR[k]);
  if(pk.length)L.push(`Precio de lista de ${pk.length} producto${pk.length>1?'s':''}`);
  Object.entries(b.C).forEach(([id,x])=>{const y=a.C[id];if(!y){L.push(`Contenedor nuevo: ${esc(x.n)}`);return}
    if(x.fact!==y.fact)L.push(`${esc(x.n)}: ${x.fact>y.fact?'se cargaron':'se sacaron'} ${Math.abs(x.fact-y.fact)} factura${Math.abs(x.fact-y.fact)>1?'s':''} reales`);
    if(x.cerr!==y.cerr)L.push(`${esc(x.n)}: ${x.cerr?'marcado "ya están todas las facturas" (sin imprevistos)':'se desmarcó "ya están todas las facturas"'}`);
    if(x.it!==y.it)L.push(`${esc(x.n)}: cambiaron productos o cantidades`);
    if(x.cong!==y.cong)L.push(`${esc(x.n)}: ${x.cong?'se marcó como recibido (números congelados)':'dejó de estar congelado'}`)});
  Object.entries(a.C).forEach(([id,y])=>{if(!b.C[id])L.push(`${esc(y.n)} ya no está abierto`)});
  return L}

const M=[['res','Te queda','usd',1],['pico','Plata a poner (descubierto máximo)','usd',-1],['ret','Retorno','pct',1],['anual','Rinde por año','pct',1],['mb','Margen bruto','pct',1],['costo','Costo final del contenedor','usd',-1],['venta','Venta sin IVA','usd',1]];
function fila([k,t,f,bueno],x,y){const va=y[k],vb=x[k];if(va==null||vb==null)return '';const d=vb-va,chico=f==='usd'?Math.abs(d)<1:Math.abs(d)<0.0005;
  const fm=f==='usd'?usd:pct,dd=f==='usd'?usd(Math.abs(d)):(Math.abs(d)*100).toFixed(1).replace('.',',')+' pts',cl=chico?'hint':(d*bueno>0?'pos':'neg');
  return `<tr><td>${t}</td><td class="n hint">${fm(va)}</td><td class="n"><b>${fm(vb)}</b></td><td class="n ${cl}">${chico?'=':(d>0?'▲ ':'▼ ')+dd}</td></tr>`}

function cartel(a,b){
  const cs=causas(a,b),cont=Object.entries(b.C).filter(([id])=>a.C[id]).filter(([id,x])=>M.some(([k,,f])=>x[k]!=null&&a.C[id][k]!=null&&Math.abs(x[k]-a.C[id][k])>(f==='usd'?1:0.0005)));
  const eN=[['top','Excelente'],['ok','Bien'],['warn','Flojo'],['bad','Pierde plata']],eCh=eN.some(([k])=>(a.E||{})[k]!==(b.E||{})[k]);
  if(!cs.length&&!cont.length&&!eCh)return '';
  const f=new Date(a.t);
  return `<div class="card pad" id="qc_box" style="margin-bottom:14px;border-left:4px solid #2f6fdf;position:relative">
   <button class="btn" id="qc_x" title="Listo, ya lo vi" aria-label="Cerrar" style="position:absolute;top:10px;right:10px;border-radius:50%;width:32px;height:32px;padding:0">×</button>
   <h4 style="margin:0 36px 4px 0">Qué cambió desde ${f.toLocaleDateString('es-AR')} ${f.toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'})}</h4>
   <p class="hint" style="margin:0 0 8px">Comparado con la última vez que cerraste este cartel. Al cerrarlo, estos números pasan a ser la nueva base.</p>
   ${cs.length?`<p style="margin:0 0 4px"><b>Qué se tocó</b></p><ul style="margin:0 0 10px;padding-left:18px">${cs.map(c=>`<li>${c}</li>`).join('')}</ul>`:''}
   ${cont.map(([id,x])=>`<p style="margin:8px 0 4px"><b>${esc(x.n)}</b></p><div class="wrap"><table class="nosort"><thead><tr><th></th><th class="n">Antes</th><th class="n">Ahora</th><th class="n">Cambio</th></tr></thead><tbody>${M.map(m=>fila(m,x,a.C[id])).join('')}</tbody></table></div>`).join('')}
   ${eCh?`<p style="margin:10px 0 4px"><b>Estado de los productos</b> <span class="hint">(Precios y ganancia)</span></p><div style="display:flex;gap:14px;flex-wrap:wrap">${eN.map(([k,t])=>{const va=(a.E||{})[k]||0,vb=(b.E||{})[k]||0;return `<span>${t}: <span class="hint">${va}</span> → <b>${vb}</b></span>`}).join('')}</div>`:''}
  </div>`}

let corriendo=false,ULT=null;
function pone(h,b){const m=$("#m");if(!m||!h)return;const old=m.querySelector("#qc_box");if(old)old.remove();const bar=m.querySelector(".bar.ihd");bar?bar.insertAdjacentHTML("afterend",h):m.insertAdjacentHTML("afterbegin",h);
  m.querySelector("#qc_x").onclick=()=>{guarda(b);ULT=null;const x=m.querySelector("#qc_box");if(x)x.remove()}}
async function enInicio(){if(tab!=='inicio'||corriendo)return;corriendo=true;try{
  const b=await foto();if(!b||tab!=='inicio')return;const a=lee();
  if(!a){guarda(b);return}
  const h=cartel(a,b);ULT=h?{h,b}:null;if(h)pone(h,b);
}catch(e){console.warn('cambios',e)}finally{corriendo=false}}
window.QC_FOTO=foto;
if(typeof drawInicio==='function'){const _i=drawInicio;drawInicio=async function(silencioso){const o=await _i.apply(this,arguments);if(silencioso&&ULT)pone(ULT.h,ULT.b);else if(!silencioso)enInicio();return o}}
})();
