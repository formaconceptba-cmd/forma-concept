/* ---------- Análisis con IA (menú → Análisis con IA) ----------
   Junta los números del momento (ventas, visitas, carritos, stock, ganancia por medio de pago, cambios de precio y anuncios)
   y se los pasa a la IA (api/asistente.js, modo "analisis"). La IA dice: a qué productos subir o bajar el precio,
   cuáles conviene vender en 6 cuotas y qué hacer con cada campaña. El último análisis queda guardado en este navegador. */
(function(){
const CK='fc_ia_analisis',DIAS=90,D=864e5;
const leerC=()=>{try{return JSON.parse(localStorage.getItem(CK)||'null')}catch(e){return null}};
const guardarC=x=>{try{localStorage.setItem(CK,JSON.stringify(x))}catch(e){}};
const r0=v=>v==null||!isFinite(v)?null:Math.round(v);
const p1=v=>v==null||!isFinite(v)?null:Math.round(v*1000)/10;

async function juntar(){
  if(typeof prods!=='undefined'&&!prods.length&&typeof loadProds==='function')await loadProds();
  try{await MG.cargar()}catch(e){}
  const desde=new Date(Date.now()-DIAS*D).toISOString(),d30=Date.now()-30*D;
  const [V,{data:ev},{data:hi},{data:G},{data:st}]=await Promise.all([ventasRent(),
    sb.from('eventos').select('tipo,producto,created_at').in('tipo',['vista_producto','agregar_carrito','inicio_checkout']).gte('created_at',desde).limit(20000),
    sb.from('precio_historial').select('ref,campo,antes,despues,fecha').order('fecha',{ascending:false}).limit(60),
    sb.from('ads_campania').select('fecha,campania,gasto').gte('fecha',desde.slice(0,10)),
    sb.from('settings').select('key,value')]);
  const S=Object.fromEntries((st||[]).map(x=>[x.key,+x.value]));
  const VV=V.filter(v=>+new Date(v.f)>=Date.now()-DIAS*D);
  /* por producto */
  const A={};const a=id=>A[id]||(A[id]={u90:0,u30:0,ing:0,vis:0,car:0,chk:0,cuotas:0,transf:0});
  VV.forEach(v=>(v.its||[]).forEach(i=>{const x=a(i.id);x.u90+=+i.q||0;if(+new Date(v.f)>=d30)x.u30+=+i.q||0;x.ing+=(+i.p||0)*(+i.q||0);if(/transf/i.test(v.mp||''))x.transf+=+i.q||0;else if((+v.cuotas||1)>1)x.cuotas+=+i.q||0}));
  (ev||[]).forEach(e=>{if(!e.producto)return;const x=a(e.producto);if(e.tipo==='vista_producto')x.vis++;else if(e.tipo==='agregar_carrito')x.car++;else x.chk++});
  const productos=prods.filter(p=>p.activo||A[p.id]).map(p=>{const L=+p.precio_lista||0,R=MG.R[p.id],x=A[p.id]||a(p.id),c=k=>L&&R?MG.cuentas(p.id,L,{medio:k}):null;
    const mix=c('mix'),t=c('transf'),c3=c('cuotas'),c6=c('cuotasN'),stk=(typeof STKA!=='undefined'&&STKA[p.id])?STKA[p.id].disponible:null;
    return {id:p.id,nombre:p.tipo+' '+p.nombre,publicado:!!p.activo,precio:L||null,minimo_sin_perdida:R?r0(R.min):null,sugerido:R?r0(R.sug):null,
      gana_por_unidad:{mezcla:r0(mix&&mix.netoU),transferencia:r0(t&&t.netoU),cuotas_3:r0(c3&&c3.netoU),cuotas_6:r0(c6&&c6.netoU)},margen_pct:p1(mix&&mix.margen),estado:mix?mix.estado:'sin costo cargado',
      stock:stk,vendidas_30d:x.u30,vendidas_90d:x.u90,visitas_90d:x.vis,carritos_90d:x.car,checkouts_90d:x.chk,conversion_pct:x.vis?p1(x.u90/x.vis):null,pagaron_en_cuotas:x.cuotas,pagaron_transferencia:x.transf}});
  const PB=Object.fromEntries(prods.map(p=>[p.id,p.tipo+' '+p.nombre]));
  const cambios=(hi||[]).filter(h=>PB[h.ref]&&/precio/.test(h.campo||'')).map(h=>({producto:PB[h.ref],id:h.ref,fecha:String(h.fecha).slice(0,10),antes:r0(+h.antes),despues:r0(+h.despues)}));
  /* anuncios por campaña (último clic, 7 días) */
  const C={};const cc=k=>C[k]||(C[k]={campania:k,gasto:0,ventas:0,venta_sin_iva:0,ganancia_antes_de_anuncios:0});
  if(typeof atribucion==='function')VV.filter(v=>v.canal!=='may').forEach(v=>{const x=cc(atribucion(v).camp);x.ventas++;x.venta_sin_iva+=v.venta;x.ganancia_antes_de_anuncios+=typeof margenNeto==='function'?margenNeto(v):v.g});
  (G||[]).forEach(g=>cc(g.campania).gasto+=+g.gasto||0);
  const anuncios=Object.values(C).map(x=>({...x,venta_sin_iva:r0(x.venta_sin_iva),ganancia_antes_de_anuncios:r0(x.ganancia_antes_de_anuncios),roas:x.gasto?Math.round(x.venta_sin_iva/x.gasto*100)/100:null,resultado:r0(x.ganancia_antes_de_anuncios-x.gasto),roas_equilibrio:x.ganancia_antes_de_anuncios>0?Math.round(x.venta_sin_iva/x.ganancia_antes_de_anuncios*100)/100:null}));
  const tot=VV.filter(v=>v.canal!=='may'),n=tot.length;
  return {hoy:new Date().toISOString().slice(0,10),dias_analizados:DIAS,
    reglas:{cuotas_siempre:3,cuotas_promo:S.cuotas_promo_n||null,cuotas_promo_desde:S.cuotas_promo_desde||null},
    total:{ventas:n,facturado:r0(tot.reduce((s,v)=>s+(+v.total||0),0)),en_cuotas_pct:n?p1(tot.filter(v=>(+v.cuotas||1)>1).length/n):null,transferencia_pct:n?p1(tot.filter(v=>/transf/i.test(v.mp||'')).length/n):null,gasto_anuncios:r0((G||[]).reduce((s,g)=>s+(+g.gasto||0),0))},
    productos,cambios_de_precio:cambios,anuncios};
}

const pill=(t,c)=>`<span class="dk-pill" style="background:${c[0]};color:${c[1]}">${esc(t)}</span>`;
const COL={subir:['#d3f0de','#0d5c2e'],mantener:['#eee','#444'],bajar:['#fde2df','#8d2219'],empujar:['#fff1d6','#8a5a00'],escalar:['#d3f0de','#0d5c2e'],ajustar:['#fff1d6','#8a5a00'],apagar:['#fde2df','#8d2219'],si:['#d3f0de','#0d5c2e'],no:['#eee','#444']};
const tabla=(cab,filas)=>filas.length?`<div class="wrap"><table class="nosort"><thead><tr>${cab.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>`:'<p class="hint">Nada para decir por ahora.</p>';

function pintar(x,m){const a=x.analisis||{},f=new Date(x.t);
  m.querySelector('#iaR').innerHTML=`<p class="hint">Último análisis: ${f.toLocaleDateString('es-AR')} ${f.toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'})} · con los números de los últimos ${DIAS} días.</p>
  <div class="card pad"><h4>Lo más importante</h4><ul style="margin:6px 0 0 18px">${(a.resumen||[]).map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>
  <div class="card pad" style="margin-top:14px"><h4>Precios</h4>${tabla(['Producto','Qué hacer','Cuánto','Seguridad','Por qué'],(a.precios||[]).map(p=>`<tr><td><b>${esc(p.nombre||p.id)}</b></td><td>${pill(p.accion,COL[p.accion]||COL.mantener)}</td><td>${p.pct?(p.accion==='bajar'?'−':'+')+Math.abs(p.pct)+'%':'—'}</td><td>${esc(p.confianza||'')}</td><td>${esc(p.por_que||'')}</td></tr>`))}</div>
  <div class="card pad" style="margin-top:14px"><h4>6 cuotas sin interés</h4>${tabla(['Producto','¿6 cuotas?','Por qué'],(a.cuotas||[]).map(p=>`<tr><td><b>${esc(p.nombre||p.id)}</b></td><td>${pill(p.seis==='si'?'Sí':'No, 3',COL[p.seis]||COL.no)}</td><td>${esc(p.por_que||'')}</td></tr>`))}</div>
  <div class="card pad" style="margin-top:14px"><h4>Anuncios</h4>${tabla(['Campaña','Qué hacer','Por qué'],(a.anuncios||[]).map(p=>`<tr><td><b>${esc(p.campania)}</b></td><td>${pill(p.accion,COL[p.accion]||COL.mantener)}</td><td>${esc(p.por_que||'')}</td></tr>`))}</div>
  ${(a.faltan||[]).length?`<div class="card pad" style="margin-top:14px"><h4>Para que el análisis sea mejor</h4><ul style="margin:6px 0 0 18px">${a.faltan.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`:''}
  <p class="hint" style="margin-top:12px">Es una recomendación sobre estos números: revisala antes de cambiar precios. Los cambios se hacen en Precios y promociones.</p>`}

async function correr(m,btn){const out=m.querySelector('#iaR');btn.disabled=true;btn.textContent='Analizando…';
  out.insertAdjacentHTML('afterbegin','<p class="hint" id="iaW">Juntando ventas, visitas, márgenes y anuncios, y preguntándole a la IA. Tarda alrededor de un minuto…</p>');
  try{const datos=await juntar();const {data:{session}}=await sb.auth.getSession();
    const r=await fetch('/api/asistente',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({analisis:datos})});
    const x=await r.json().catch(()=>({error:'La IA tardó demasiado. Probá de nuevo.'}));
    if(x.analisis){const c={t:Date.now(),analisis:x.analisis};guardarC(c);if(tab==='ia')pintar(c,m)}else{(m.querySelector('#iaW')||{}).outerHTML=`<p class="hint neg">${esc(x.error||x.respuesta||'No hubo respuesta.')}</p>`}}
  catch(e){console.warn(e);const w=m.querySelector('#iaW');if(w)w.outerHTML='<p class="hint neg">No pude hacer el análisis. Probá de nuevo.</p>'}
  btn.disabled=false;btn.textContent='Analizar de nuevo'}

async function vista(){const m=$('#m'),c=leerC();
  m.innerHTML=`<div class="rw" style="align-items:flex-start;gap:12px;flex-wrap:wrap"><span><h3 style="margin:0">Análisis con IA</h3><div class="hint">Mira ventas, visitas, carritos, stock, ganancia según cómo paga cada cliente y los anuncios, y te dice qué precios subir o bajar, dónde conviene dar 6 cuotas y qué hacer con cada campaña.</div></span><button class="btn dk" id="iaGo">${c?'Analizar de nuevo':'Analizar ahora'}</button></div><div id="iaR" style="margin-top:14px">${c?'':'<p class="hint">Todavía no hiciste ningún análisis.</p>'}</div>`;
  const b=m.querySelector('#iaGo');b.onclick=()=>correr(m,b);
  if(c)pintar(c,m);
  /* si el último tiene más de un día, se actualiza solo */
  if(!c||Date.now()-c.t>D)correr(m,b)}

if(typeof draw==='function'){const _d=draw;draw=async function(){if(tab==='ia'){if(typeof drawNav==='function')drawNav();return vista()}return _d.apply(this,arguments)}}
})();
