/* ---------- Productos nacionales: m³ para calcular el envío ----------
   Los nacionales no están en el Maestro ni salen de LMC: los despacha FORMA después de la compra.
   Su m³ se carga acá (Productos → Nacionales, columna "m³ del envío") y se guarda en config_tienda.m3_nac = {id: m³}.
   El checkout cobra un aproximado con la misma tarifa por m³ y avisa que el envío se coordina después. */
(function(){
let M3={},ok=false;
async function cargar(){try{const {data}=await sb.from('config_tienda').select('value').eq('key','m3_nac').maybeSingle();M3=JSON.parse((data&&data.value)||'{}')||{}}catch(e){M3={}}ok=true;window.M3NAC=M3}
async function guardar(){const {error}=await sb.from('config_tienda').upsert({key:'m3_nac',value:JSON.stringify(M3)});window.M3NAC=M3;return !error}
async function columna(){if(tab!=='nacionales')return;if(!ok)await cargar();const m=$('#m'),tbl=m&&m.querySelector('table.big');if(!tbl||tbl.querySelector('[data-m3n]'))return;
  const th=tbl.querySelector('thead tr');if(th)th.insertAdjacentHTML('beforeend','<th class="n" title="Para calcular el envío: lo despachás vos después de la compra">m³ del envío</th>');
  tbl.querySelectorAll('tbody tr[data-id]').forEach(tr=>{const id=tr.dataset.id,v=M3[id];tr.insertAdjacentHTML('beforeend',`<td class="n"><input class="num" data-m3n="${esc(id)}" value="${v?String(v).replace('.',','):''}" placeholder="0,35" style="width:70px;${v?'':'border-color:#e9c27a'}" inputmode="decimal"></td>`)});
  tbl.querySelectorAll('[data-m3n]').forEach(i=>{i.onclick=e=>e.stopPropagation();i.onchange=async()=>{const v=+String(i.value).replace(',','.');if(i.value.trim()&&!(v>0&&v<20))return toast('Poné los m³ de la caja o el bulto, ej. 0,35');
    if(v>0)M3[i.dataset.m3n]=v;else delete M3[i.dataset.m3n];i.style.borderColor=v>0?'':'#e9c27a';toast(await guardar()?'Guardado: el envío de este producto ya se calcula con sus m³':'No se pudo guardar')}});
  if(!m.querySelector('#m3nh'))tbl.closest('.card').insertAdjacentHTML('beforebegin','<p class="hint" id="m3nh" style="margin:0 0 8px">Los nacionales no salen del depósito: el envío lo organizás vos después de la compra. Cargá los <b>m³ del envío</b> de cada uno (caja o bulto armado): con eso la tienda le cobra un aproximado con la misma tarifa por m³ y le avisa al cliente que se coordina después.</p>')}
if(typeof drawProds==='function'){const _p=drawProds;drawProds=function(){const r=_p.apply(this,arguments);setTimeout(columna,60);return r}}
})();
