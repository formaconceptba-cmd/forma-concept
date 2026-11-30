/* ---------- Reposición de stock + alertas nuevas (stock, impuestos, gastos que suben) ----------
   · Por producto: stock, lo que viene en camino, cuánto se vende por día (últimos 30 y 90 días), cuántos días alcanza
     y en qué fecha se corta. Lo compara con lo que tarda un contenedor (producción + viaje + nacionalización, de Costos y parámetros).
   · Fecha para pedir el próximo contenedor y cuánto traer de cada producto para cubrir 6 meses después de que llega,
     contra lo que vino en el último contenedor (traer más / igual / menos / no traer) y qué colores se venden más.
   · Suma avisos a Alertas: productos que se cortan, fecha del próximo contenedor, impuestos que vencen y gastos que subieron. */
(function(){
const DIA=864e5,COB=180,MARGEN=20;
const css=document.createElement('style');css.textContent=`
.gcat{display:grid;gap:2px}.gcat details{border-radius:8px}.gcat summary{display:grid;grid-template-columns:minmax(0,1fr) 100px 44px;gap:10px;align-items:center;font-size:13px;padding:6px 8px;cursor:pointer;list-style:none;border-radius:8px}
.gcat summary::-webkit-details-marker{display:none}.gcat summary:hover{background:#f6f5f2}.gcat summary b{text-align:right;font-variant-numeric:tabular-nums}.gcat summary em{text-align:right;color:#77756f;font-style:normal}
.gcat .tr{grid-column:1/-1;height:6px;border-radius:3px;background:#f0efeb;overflow:hidden;margin-top:-3px}.gcat .tr i{display:block;height:100%;background:var(--c-gastos);border-radius:3px}
.gcat .cero summary{color:#9a978f}.gcat .cero summary b{font-weight:400}
.gcat-b{padding:4px 10px 10px 18px;display:grid;gap:4px;font-size:13px}.gcat-b>div{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center}.gcat-b>div b{font-variant-numeric:tabular-nums}.gcat-b .cero{color:#9a978f}.gcat-b>.lnk{justify-self:start;margin-top:2px}
.r100d>summary{list-style:none;cursor:pointer}.r100d>summary::-webkit-details-marker{display:none}.r100d>summary:hover{background:#f6f5f2}.r100d .gcat-b>div{grid-template-columns:minmax(0,1fr) auto}
.vnc{display:grid;gap:6px}.vnc-r{display:grid;grid-template-columns:46px minmax(0,1fr) auto auto;gap:12px;align-items:center;padding:8px 10px;border:1px solid #ecebe7;border-radius:10px;border-left:4px solid #c9c6bd}
.vnc-r.warn{border-left-color:#e0a100;background:#fffaf0}.vnc-r.bad{border-left-color:#d4453a;background:#fff5f4}.vnc-r.ok{opacity:.6}
.vnc-d{text-align:center;line-height:1.05}.vnc-d b{display:block;font:600 20px var(--f)}.vnc-d span{font-size:11px;text-transform:uppercase;color:#77756f}
.rp-top{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:16px;align-items:start}@media(max-width:900px){.rp-top{grid-template-columns:1fr}}
.rp-big{padding:14px 16px;border-radius:12px;background:#f6f5f2}.rp-big b.n{display:block;font:600 26px var(--f);margin:4px 0}
.rp-bars{display:grid;gap:7px}.rp-b{display:grid;grid-template-columns:minmax(0,170px) minmax(0,1fr) 76px;gap:10px;align-items:center;font-size:12.5px}.rp-b span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rp-t{position:relative;height:12px;border-radius:6px;background:#f0efeb}.rp-t i{position:absolute;left:0;top:0;bottom:0;border-radius:6px}.rp-t u{position:absolute;top:-3px;bottom:-3px;width:2px;background:#1a1a1a;text-decoration:none}
.rp-b b{text-align:right;font-variant-numeric:tabular-nums}.rp-st{display:inline-block;padding:2px 8px;border-radius:20px;font-size:11.5px;font-weight:600;white-space:nowrap}
.rp-st.bad{background:#fde7e5;color:#b3261e}.rp-st.warn{background:#fff1cc;color:#8a5a00}.rp-st.ok{background:#e3f5ec;color:#1b7a4c}.rp-st.info{background:#eef0f2;color:#5b6b7b}`;
document.head.appendChild(css);

let RP=null,RPT=0;
const fch=d=>d.toLocaleDateString('es-AR',{day:'numeric',month:'short'}).replace('.','');
const nm=p=>p?(p.tipo+' '+p.nombre).trim():'';
/* calcula todo una vez cada 5 minutos */
async function calcular(){if(RP&&Date.now()-RPT<3e5)return RP;
  await Promise.all([typeof loadSkus==='function'?loadSkus():0,typeof prods!=='undefined'&&prods.length?0:loadProds(),typeof ECO!=='undefined'&&ECO.ped&&ECO.ped.length?0:(typeof ecoLoad==='function'?ecoLoad().catch(()=>{}):0)]);
  const {data:os}=await sb.from('orders').select('created_at,estado,order_items(product_id,cantidad,color)').gte('created_at',new Date(Date.now()-120*DIA).toISOString());
  const PAG=['pagado','en_camino','entregado'],V={};let prim=0;
  (os||[]).filter(o=>PAG.includes(o.estado)).forEach(o=>{const age=(Date.now()-new Date(o.created_at))/DIA;prim=Math.max(prim,age);(o.order_items||[]).forEach(i=>{const x=V[i.product_id]||(V[i.product_id]={d30:0,d90:0,col:{}}),q=+i.cantidad||0;if(age<=90)x.d90+=q;if(age<=30)x.d30+=q;if(i.color)x.col[i.color]=(x.col[i.color]||0)+q})});
  /* si la tienda vende hace menos de 90 días, se divide por los días que lleva (para no subestimar) */
  const h90=Math.max(14,Math.min(90,prim)),h30=Math.max(14,Math.min(30,prim));
  const par=(typeof ECO!=='undefined'&&ECO.par)||{},L=Math.round((+par.produccion||45)+(+par.transito||45)+(+par.nacionalizacion||7));
  /* último contenedor de cada producto (para comparar cuánto se trajo) */
  const ult={};((typeof ECO!=='undefined'&&ECO.ped)||[]).slice().sort((a,b)=>String(a.created_at).localeCompare(b.created_at)).forEach(pe=>(ECO.it||[]).filter(i=>i.pedido_id===pe.id).forEach(i=>{ult[i.codigo]={cant:+i.cant||0,ped:pe.nombre}}));
  const ids=new Set([...VARS.filter(v=>v.estado!=='discontinuado').map(v=>v.codigo_master),...Object.keys(V)]);
  const hoy=new Date();hoy.setHours(0,0,0,0);
  const R=[...ids].map(id=>{const p=prods.find(x=>x.id===id);if(!p&&!V[id])return null;
    const vs=VARS.filter(v=>v.codigo_master===id&&v.estado!=='discontinuado');
    const stock=vs.reduce((a,v)=>a+Math.max(0,(STKV[v.sku]||{}).disponible||0),0);
    const camino=vs.reduce((a,v)=>{const K=CAJAS.filter(k=>k.sku===v.sku);return a+(K.length?Math.min(...K.map(k=>(STKC[k.sku_caja]||{}).en_camino||0)):0)},0);
    const s=V[id]||{d30:0,d90:0,col:{}},vel=0.6*(s.d30/h30)+0.4*(s.d90/h90);
    const dias=vel>0?stock/vel:Infinity,diasT=vel>0?(stock+camino)/vel:Infinity;
    const corte=isFinite(diasT)?new Date(+hoy+diasT*DIA):null,pedir=corte?new Date(+corte-(L+MARGEN)*DIA):null;
    const sug=vel>0?Math.max(0,Math.ceil(vel*(L+COB)-(stock+camino))):0;
    const u=ult[id],cu=typeof cuR==='function'?cuR(id):null;
    let est,eg;if(!vel){est=stock>0?'No se vende':'Sin datos';eg=stock>0?'info':'info'}else if(diasT<L){est='Se corta antes del próximo';eg='bad'}else if(diasT<L+45){est='Pedir ya';eg='warn'}else if(diasT>365){est='Sobra stock';eg='info'}else{est='Bien';eg='ok'}
    let cmp='';if(u&&u.cant){const r=sug/u.cant;cmp=!vel&&stock>0?'No traer':sug===0?'No traer (alcanza)':r>1.2?`Traer más (+${Math.round((r-1)*100)}%)`:r<0.8?`Traer menos (−${Math.round((1-r)*100)}%)`:'Traer parecido'}else cmp=sug?'Nuevo en el pedido':'';
    const cols=Object.entries(s.col).sort((a,b)=>b[1]-a[1]),tc=cols.reduce((a,c)=>a+c[1],0);
    return {id,p,n:nm(p)||id,stock,camino,vel,d30:s.d30,d90:s.d90,dias,diasT,corte,pedir,sug,u,cmp,est,eg,cols:cols.slice(0,3).map(([c,q])=>[c,Math.round(q/tc*100)]),plata:cu&&stock?cu*stock:0}}).filter(Boolean);
  const rank={bad:0,warn:1,ok:2,info:3};R.sort((a,b)=>rank[a.eg]-rank[b.eg]||a.diasT-b.diasT);
  const conV=R.filter(r=>r.vel>0&&r.pedir),prox=conV.length?conV.reduce((a,r)=>r.pedir<a.pedir?r:a):null;
  RP={R,L,prox,hoy,h90,plata:R.reduce((a,r)=>a+r.plata,0)};RPT=Date.now();return RP}

const colN=c=>typeof colNom==='function'?colNom(c):c;
function html(D){const {R,L,prox,hoy}=D,ven=R.filter(r=>r.vel>0),dd=prox?Math.round((prox.pedir-hoy)/DIA):null;
  const max=Math.max(L+60,...ven.map(r=>isFinite(r.diasT)?Math.min(r.diasT,365):0)),pc=v=>Math.min(100,v/max*100);
  return `<section class="bx" id="rp-box" style="--cc:var(--c-stock)"><header class="bx-h"><i></i><h3>Reposición</h3><span class="hint">qué se corta, cuándo pedir el próximo contenedor y cuánto traer</span></header><div class="bx-b">
  ${UI.kpis([['Se cortan antes del próximo contenedor',R.filter(r=>r.eg==='bad').length,'','--c-impuestos'],['Para pedir ya',R.filter(r=>r.eg==='warn').length,'','--c-gastos'],['Un contenedor tarda',L+' días','producción + viaje + aduana','--c-importacion'],['Plata en stock',D.plata?ars(D.plata):'—','a costo puesto','--c-stock']])}
  <div class="rp-top"><div><h4 class="bx-t">Cuántos días te alcanza cada producto <span class="hint">· la raya es lo que tarda un contenedor</span></h4>
   ${ven.length?`<div class="rp-bars">${ven.slice(0,14).map(r=>`<div class="rp-b"><span title="${esc(r.n)}">${esc(r.n)}</span><div class="rp-t"><i style="width:${pc(isFinite(r.diasT)?r.diasT:max)}%;background:${r.eg==='bad'?'#d4453a':r.eg==='warn'?'#e0a100':'var(--c-stock)'}"></i><u style="left:${pc(L)}%"></u></div><b>${isFinite(r.diasT)?Math.round(r.diasT)+' días':'—'}</b></div>`).join('')}</div>`:'<p class="hint">Todavía no hay ventas para medir cuánto se vende por día.</p>'}</div>
   <div class="rp-big">${prox?`<span class="hint">Próximo contenedor: pedilo antes del</span><b class="n ${dd<=0?'neg':''}">${dd<=0?'¡Ya!':fch(prox.pedir)}</b><span class="hint">${dd<=0?'Ya estás tarde para que no se corte':'faltan '+dd+' días'}: <b>${esc(prox.n)}</b> se termina el ${fch(prox.corte)} y el contenedor tarda ${L} días (+${MARGEN} de margen).</span>`:'<span class="hint">Cuando haya ventas, acá te dice cuándo pedir el próximo contenedor.</span>'}
    <ul class="bx-ul" style="margin-top:10px"><li>Se mide con las ventas de la tienda de los últimos 30 días (pesa más) y 90 días.</li><li>"Cuánto traer" cubre ${COB/30} meses de ventas después de que llega.</li><li>Los días del contenedor se cambian en Configuración → Costos y parámetros.</li></ul></div></div>
  <h4 class="bx-t" style="margin-top:16px">Producto por producto y qué cambiar en el próximo contenedor</h4>
  <div class="wrap"><table><thead><tr><th>Producto</th><th>Estado</th><th class="n">Stock</th><th class="n">En camino</th><th class="n">Vendidas 30 d</th><th class="n">Por mes</th><th class="n">Alcanza</th><th>Se corta</th><th class="n">Traer</th><th>Contra el último</th><th>Colores que más salen</th></tr></thead><tbody>
  ${R.map(r=>`<tr><td><b>${esc(r.n)}</b></td><td><span class="rp-st ${r.eg}">${r.est}</span></td><td class="n">${r.stock}</td><td class="n">${r.camino||'—'}</td><td class="n">${r.d30}</td><td class="n">${r.vel?eN(r.vel*30,1):'—'}</td><td class="n" data-st2="${isFinite(r.diasT)?Math.round(r.diasT):99999}">${isFinite(r.diasT)?Math.round(r.diasT)+' d':'—'}</td><td class="hint">${r.corte?fch(r.corte):'—'}</td><td class="n"><b>${r.sug||'—'}</b></td><td>${r.cmp?`${esc(r.cmp)}${r.u?`<div class="hint">vinieron ${r.u.cant} en ${esc(r.u.ped||'')}</div>`:''}`:'<span class="hint">—</span>'}</td><td class="hint">${r.cols.map(([c,p])=>`${esc(colN(c))} ${p}%`).join(' · ')||'—'}</td></tr>`).join('')}</tbody></table></div>
  </div></section>`}

/* Inventario: el cuadro de reposición va arriba de la tabla de stock */
if(typeof drawStock==='function'){const _s=drawStock;drawStock=async function(){const r=await _s.apply(this,arguments);if(tab!=='stock')return r;const m=$('#m');
  const box=document.createElement('div');box.id='rp-w';box.innerHTML='<p class="hint">Calculando reposición…</p>';const old=m.querySelector('#rp-w');if(old)old.remove();m.prepend(box);
  try{const D=await calcular();if(box.isConnected)box.innerHTML=html(D)}catch(e){box.innerHTML='<p class="hint">No se pudo calcular la reposición.</p>';console.error(e)}return r}}

/* Alertas nuevas */
window.ALERTAS_EXTRA=window.ALERTAS_EXTRA||[];
ALERTAS_EXTRA.push(async()=>{const D=await calcular(),A=[],b='<button class="btn" data-go="stock">Ver reposición</button>';
  const bad=D.R.filter(r=>r.eg==='bad'),warn=D.R.filter(r=>r.eg==='warn');
  if(bad.length)A.push({c:'stock',g:'bad',t:`Se corta${bad.length>1?'n':''} antes de que pueda llegar otro contenedor: ${bad.map(r=>`<b>${esc(r.n)}</b> (${Math.round(r.diasT)} días)`).join(', ')}.`,h:`Un contenedor tarda unos ${D.L} días. 1) Mirá en Inventario → Reposición cuánto traer. 2) Si no llega a tiempo, podés subir un poco el precio de esos productos para que duren más, o venderlos como preventa con la fecha del próximo contenedor.`,b});
  if(warn.length)A.push({c:'stock',g:'warn',t:`Para pedir ya: ${warn.map(r=>`<b>${esc(r.n)}</b> (alcanza ${Math.round(r.diasT)} días)`).join(', ')}.`,h:'Todavía llega a tiempo si pedís en las próximas semanas. En Inventario → Reposición tenés cuánto traer de cada uno.',b});
  if(D.prox){const dd=Math.round((D.prox.pedir-D.hoy)/DIA);if(dd<=30)A.push({c:'imp',g:dd<=7?'bad':'warn',t:dd<=0?`Ya tendrías que haber pedido el próximo contenedor (${esc(D.prox.n)} se termina el ${fch(D.prox.corte)}).`:`Pedí el próximo contenedor antes del ${fch(D.prox.pedir)} (faltan ${dd} días).`,h:'Sale de cuánto se vende por día cada producto y lo que tarda un contenedor. En Inventario → Reposición está cuánto traer de cada producto y qué cambiar contra el último.',b})}
  const sob=D.R.filter(r=>r.eg==='info'&&r.est==='Sobra stock');if(sob.length)A.push({c:'stock',g:'info',t:`Sobra stock (más de un año de ventas): ${sob.map(r=>esc(r.n)).join(', ')}. Es plata parada: pensá una promo o no traer más.`});
  return A});
ALERTAS_EXTRA.push(async()=>{if(!window.GST)return [];await GST.cargar();const A=[];
  (await GST.vencimientos()).filter(x=>!x.pagado&&x.dias<=7).forEach(x=>A.push({c:'gastos',g:x.dias<=2?'bad':'warn',t:`${esc(x.t)}: ${x.dias<0?`venció hace ${-x.dias} días`:x.dias===0?'vence hoy':`vence en ${x.dias} día${x.dias===1?'':'s'}`} (${x.fecha.toLocaleDateString('es-AR')}).`,h:'1) Pagalo o pedile al contador que lo presente. 2) En Gastos → Impuestos tocá "Ya lo pagué" para que no te avise más. Si la fecha no es la tuya, ajustala ahí mismo (depende del último número del CUIT).',b:'<button class="btn" data-go="gastos">Ir a Impuestos</button>'}));
  const S=GST.subas();if(S.length)A.push({c:'gastos',g:'warn',t:`Subió mucho contra el mes pasado: ${S.map(s=>`<b>${esc(s.t)}</b> ${ars(s.b)} → ${ars(s.a)} (+${s.p}%)`).join(', ')}.`,h:'Revisá si es un aumento real (alquiler, tarifas de Pailos) o un error de carga en Gastos.',b:'<button class="btn" data-go="gastos">Ver gastos</button>'});
  return A});
})();
