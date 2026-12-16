/* ---------- Panel en el celular: arreglos y "La plata del mes" en el Resumen ----------
   · Barra de abajo: el seleccionado ya no se pinta de negro (lo tapaba); se marca con el ícono y el texto en negro y una rayita arriba.
   · En el celular el panel abre en el Resumen (lo rápido); el Inicio completo queda en "Ver informe".
   · Resumen: vendido del mes contra el punto de equilibrio y lo primero para hacer.
   · Letras: los números grandes del Resumen como subtítulo; en los campos, 16 px para que el iPhone no haga zoom al tocar. */
(function(){
const MOV=()=>innerWidth<=720;
document.head.insertAdjacentHTML('beforeend',`<style>
.apbar button,.apbar button.on,.apbar button:hover{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important}
.apbar button{position:relative;color:#8a8d91!important}.apbar button.on{color:#141414!important}.apbar button.on span{font-weight:600!important}
.apbar button.on::before{content:"";position:absolute;top:-4px;left:28%;right:28%;height:3px;border-radius:0 0 3px 3px;background:#141414}
.ap-kp b,.ap-card b,.mv-k b{font-size:15px!important}.ap-act h2,.mv h2{font-size:20px!important}
.mv{margin:18px 0 0}.mv h2{margin:0 2px 10px;font-weight:600}
.mv-c{background:#fff;border:1px solid var(--line,#e4e3df);border-radius:14px;padding:14px;display:grid;gap:10px}
.mv-k{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mv-k div{display:grid;gap:2px}
.mv-bar{height:8px;border-radius:5px;background:#ecebe7;overflow:hidden}.mv-bar i{display:block;height:100%;border-radius:5px;background:#2f6fdf}
.mv-l{margin:0;padding-left:18px;display:grid;gap:6px}
@media (max-width:720px){
 input,select,textarea{font-size:16px!important}
 .tn-ph>p,.tn-ph .hint:not(a){display:none}
 #m .wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
 #m table{min-width:520px}#m .ap table,#m .mv table{min-width:0}
 .epg .ep-b{grid-template-columns:1fr}
}
</style>`);

/* fijos del mes: los cargados en Gastos + tu sueldo (si no está cargado como gasto) */
async function fijos(){let g=[];try{const {data}=await sb.from('gastos').select('tipo,categoria,descripcion,monto,desde,hasta').eq('tipo','fijo');g=data||[]}catch(e){}
  const hoy=new Date().toISOString().slice(0,10),act=g.filter(x=>(!x.desde||x.desde<=hoy)&&(!x.hasta||x.hasta>=hoy));
  const sue=1||act.some(x=>/sueldo/i.test((x.categoria||'')+' '+(x.descripcion||'')))?0:(+(ECO.par||{}).estructuraMes||0)*(+ST.tc||+(ECO.par||{}).tc||0);
  return act.reduce((a,x)=>a+(+x.monto||0),0)+sue}

async function plataMes(){const m=document.getElementById('m');if(!m||!m.querySelector('.ap')||m.querySelector('.mv'))return;
  try{if(typeof prods!=='undefined'&&!prods.length&&typeof loadProds==='function')await loadProds();await MG.cargar();const P=(typeof prods!=='undefined'?prods:[]).filter(p=>p.activo&&+p.precio_lista>0);
    const C=P.map(p=>MG.cuentas(p.id,+p.precio_lista,{medio:'mix'})).filter(Boolean);if(!C.length)return;
    const venta=C.reduce((a,c)=>a+c.venta,0),cm=C.reduce((a,c)=>a+c.antes,0)/venta,fij=await fijos(),need=cm>0?fij/cm:0;
    let V=[];try{V=await ventasRent()}catch(e){}
    const ym=new Date().toISOString().slice(0,7),VM=V.filter(v=>String(v.f).slice(0,7)===ym),vMes=VM.reduce((a,v)=>a+v.venta,0),gMes=VM.reduce((a,v)=>a+(+v.g||0),0);
    const dia=new Date().getDate(),diasMes=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate(),ritmo=dia?vMes/dia*diasMes:0,pr=need?Math.min(1,vMes/need):0;
    const vProy=P.reduce((a,p)=>{const x=MG.R[p.id];return x&&x.i&&x.p&&x.p.meses?a+(+x.i.cant||0)/(x.pz||1)*(+p.precio_lista)/(1+x.p.iva)/x.p.meses:a},0);
    const L=[];
    if(!V.length)L.push(`Todavía no hay ventas. Para no perder hay que vender <b>${ars(need)}</b> por mes sin IVA; el plan es <b>${ars(vProy)}</b>.`);
    else{L.push(vMes>=need?`Ya cubriste los gastos fijos del mes. Lo que vendas de acá a fin de mes es ganancia.`:`A este ritmo cerrás el mes en <b>${ars(ritmo)}</b>: ${ritmo>=need?'alcanza para cubrir los fijos.':`faltan ${ars(need-ritmo)} para cubrir los fijos. Una promo puntual puede empujar.`}`);
      if(vProy)L.push(ritmo>=vProy?'Venís arriba del plan: hay espacio para subir algún precio o bajar el descuento.':ritmo<vProy*0.7?'Venís abajo del plan: mirá en Rentabilidad → Qué hacer ahora qué productos empujar.':'Venís cerca del plan.')}
    if(!m.querySelector('.ap')||m.querySelector('.mv'))return;
    const html=`<section class="mv"><h2>La plata del mes</h2><div class="mv-c">
      <div class="mv-k"><div><span class="hint">Vendido este mes (sin IVA)</span><b>${ars(vMes)}</b></div><div><span class="hint">Para no perder</span><b>${ars(need)}</b></div>
       <div><span class="hint">Gastos fijos y sueldo</span><b>${ars(fij)}</b></div><div><span class="hint">Dejaron las ventas</span><b class="${gMes-fij<0?'neg':'pos'}">${ars(gMes)}</b></div></div>
      <div class="mv-bar"><i style="width:${pr*100}%;${pr>=1?'background:#1baf7a':''}"></i></div>
      <ul class="mv-l">${L.map(t=>`<li>${t}</li>`).join('')}</ul>
      <button class="btn" data-mvgo="rentab">Ver rentabilidad y simulador</button></div></section>`;
    const sec=m.querySelector('.ap-act .ap-sec');sec?sec.insertAdjacentHTML('beforebegin',html):m.querySelector('.ap-act').insertAdjacentHTML('beforeend',html);
    m.querySelector('[data-mvgo]').onclick=()=>{tab='rentab';draw()}}catch(e){console.warn('plata mes',e)}}

if(typeof drawInicioMovil==='function'){}/* está adentro de app-movil.js: se engancha por draw */
if(typeof draw==='function'){const _d=draw;draw=async function(){
  if(MOV()&&tab==='inicio'&&!window.__mvIni){window.__mvIni=1;tab='resumen'}
  const r=await _d.apply(this,arguments);if(tab==='resumen')setTimeout(plataMes,300);return r}}
/* si el panel ya arrancó en el Inicio antes de cargar esto, en el celular pasa al Resumen */
setInterval(()=>{try{if(typeof tab!=='undefined'&&tab==='resumen'&&document.querySelector('#m .ap')&&!document.querySelector('#m .mv')&&!document.hidden)plataMes()}catch(e){}},5000);
setTimeout(()=>{try{if(MOV()&&typeof tab!=='undefined'&&tab==='inicio'&&!window.__mvIni&&typeof user!=='undefined'&&user){window.__mvIni=1;tab='resumen';draw()}}catch(e){}},1500);
})();
