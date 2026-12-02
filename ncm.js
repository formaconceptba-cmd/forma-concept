/* ---------- Contenedor → Aranceles por producto (NCM) ----------
   Cada producto puede tener su posición arancelaria (NCM), su derecho de importación (DIE) y la tasa de estadística.
   Se guardan en eco_param.aranceles con la clave "@CODIGO" = {ncm, die, te, fuente, nota} (die y te en decimales).
   El cálculo del contenedor (eco-calc.js) usa die + te de cada producto; si no tiene, usa el % de su subcategoría.
   Tres formas de cargarlo: sugerencia automática (por tipo y material), a mano, o leyendo con IA la respuesta del despachante.
   Lo que se guarda pasa al costo puesto de cada producto → al mínimo sin perder, al sugerido y a los precios. ---------- */
(function(){
const TAP=/tapiz|tela|cuero|pana|boucl|lino|terciop|upholst|fabric|leather|cushion|almohad/i;
/* sugerencia: posición según tipo y material (es una ayuda; la confirma el despachante) */
function sugerir(m){const t=((m.subcategoria||'')+' '+(m.descripcion||'')+' '+(m.material||'')).toLowerCase(),tap=TAP.test(t);
  const madera=/madera|wood|fresno|roble|nogal|mdf|multilam|plywood|teca|haya/.test(t),metal=/metal|acero|steel|hierro|alumin|iron/.test(t),plast=/pl[aá]stic|polipro|resina|acr[ií]l/.test(t);
  if(/cama|bed/.test(t))return {ncm:'9403.50.00',txt:'Muebles de madera para dormitorio'};
  if(/silla|sill[oó]n|butaca|banqu|taburete|sof[aá]|asiento|chair|stool|banco/.test(t)){
    if(plast&&!madera&&!metal)return {ncm:'9401.80.00',txt:'Los demás asientos (plástico)'};
    if(metal&&!madera)return tap?{ncm:'9401.71.00',txt:'Asientos de metal, con relleno'}:{ncm:'9401.79.00',txt:'Asientos de metal, sin relleno'};
    return tap?{ncm:'9401.61.00',txt:'Asientos de madera, con relleno'}:{ncm:'9401.69.00',txt:'Asientos de madera, sin relleno'}}
  if(plast&&!madera&&!metal)return {ncm:'9403.70.00',txt:'Muebles de plástico'};
  if(metal&&!madera)return {ncm:'9403.20.00',txt:'Los demás muebles de metal'};
  return {ncm:'9403.60.00',txt:'Los demás muebles de madera'}}
const pc=v=>v==null||!isFinite(v)?'':String(+(v*100).toFixed(2)).replace('.',',');
const num=s=>{const v=+String(s??'').replace('%','').replace(',','.');return isFinite(v)&&String(s??'').trim()!==''?v:null};
async function guardar(){const {error}=await sb.from('eco_param').upsert({id:1,par:ECO.par,aranceles:ECO.ar,updated_at:new Date().toISOString()});if(!error&&window.MG){MG.ok=false;MG.cargar(true).then(()=>MG.syncMinimos()).catch(()=>{})}return !error}
const K=c=>'@'+c;

function card(pe){const cods=[...new Set(ECO.it.filter(i=>i.pedido_id===pe.id).map(i=>i.codigo))];if(!cods.length)return '';
  const filas=cods.map(c=>{const m=byCod(c)||{codigo:c},x=ECO.ar[K(c)]||null,s=sugerir(m),sub=ECO.ar[m.subcategoria]!=null?ECO.ar[m.subcategoria]:ARANCEL_DEF;
    return `<tr><td><b>${esc(c)}</b><div class="hint">${esc(m.cod_proveedor?'Proveedor: '+m.cod_proveedor+' · ':'')}${esc(m.descripcion||'')}</div></td>
     <td><input data-nk="${esc(c)}" data-f="ncm" value="${esc(x&&x.ncm||'')}" placeholder="${s.ncm}" style="width:110px" title="${esc(s.txt)}"></td>
     <td class="n"><input class="num" data-nk="${esc(c)}" data-f="die" value="${x?pc(x.die):''}" placeholder="18" style="width:56px" inputmode="decimal"> %</td>
     <td class="n"><input class="num" data-nk="${esc(c)}" data-f="te" value="${x?pc(x.te):''}" placeholder="3" style="width:56px" inputmode="decimal"> %</td>
     <td class="n"><b>${x?pc((+x.die||0)+(+x.te||0))+' %':`<span class="hint">${pc(sub)} % (subcategoría)</span>`}</b></td>
     <td>${x?`<span class="dk-pill ${x.fuente==='despachante'?'dk-ok':'dk-pe'}">${x.fuente==='despachante'?'Despachante':x.fuente==='auto'?'Sugerido':'A mano'}</span>`:'<span class="hint">—</span>'}${x&&x.nota?`<div class="hint">${esc(x.nota)}</div>`:''}</td>
     <td>${x?`<button class="btn" data-nx="${esc(c)}" title="Volver al % de la subcategoría">×</button>`:''}</td></tr>`}).join('');
  const conf=cods.filter(c=>(ECO.ar[K(c)]||{}).fuente==='despachante').length;
  return `<div class="card pad" id="ncmc" style="margin-top:14px"><div class="bar" style="margin:0 0 8px"><div><h4 style="margin:0">Aranceles por producto (nomenclatura NCM)</h4>
   <p class="hint" style="margin:4px 0 0">Derecho de importación (DIE) + tasa de estadística, sobre el CIF de cada producto. Pasa directo al costo puesto, al mínimo sin perder y al precio sugerido. IVA, IVA adicional, Ganancias e Ingresos Brutos de la aduana no van acá: son adelantos que se recuperan. ${conf}/${cods.length} confirmados por el despachante.</p></div><span class="sp"></span>
   <button class="btn" id="ncmauto">Sugerir NCM automático</button><button class="btn dk" id="ncmia">Cargar respuesta del despachante</button></div>
   <div class="wrap"><table><thead><tr><th>Producto</th><th>NCM</th><th class="n">DIE</th><th class="n">Tasa estad.</th><th class="n">Total arancel</th><th>De dónde sale</th><th></th></tr></thead><tbody>${filas}</tbody></table></div>
   <p class="hint" style="margin:8px 0 0">Sin dato, el producto usa el % de su subcategoría (Costos de importación y venta). La sugerencia automática pone 18% + 3% (lo habitual para muebles); el número final lo confirma el despachante.</p></div>`}

async function bind(pe){const c=$('#ncmc');if(!c)return;const re=()=>drawEcoPedido();
  c.querySelectorAll('[data-nk]').forEach(i=>i.onchange=async()=>{const k=K(i.dataset.nk),f=i.dataset.f,x=Object.assign({ncm:'',die:0.18,te:0.03},ECO.ar[k]||{});
    if(f==='ncm')x.ncm=i.value.trim();else{const v=num(i.value);if(v==null||v<0||v>60)return toast('Poné el % (ej. 18)');x[f]=v/100}
    x.fuente='mano';ECO.ar[k]=x;toast(await guardar()?'Guardado: el costo del producto ya lo usa':'No se pudo guardar');re()});
  c.querySelectorAll('[data-nx]').forEach(b=>b.onclick=async()=>{delete ECO.ar[K(b.dataset.nx)];await guardar();re()});
  c.querySelector('#ncmauto').onclick=async()=>{const cods=[...new Set(ECO.it.filter(i=>i.pedido_id===pe.id).map(i=>i.codigo))].filter(x=>!ECO.ar[K(x)]);
    if(!cods.length)return toast('Todos ya tienen dato');if(!confirm(`Sugerir NCM para ${cods.length} producto(s) sin dato, con 18% de derecho y 3% de tasa de estadística?`))return;
    cods.forEach(x=>{const s=sugerir(byCod(x)||{});ECO.ar[K(x)]={ncm:s.ncm,die:0.18,te:0.03,fuente:'auto',nota:s.txt}});toast(await guardar()?'Listo: revisalos con el despachante':'No se pudo guardar');re()};
  c.querySelector('#ncmia').onclick=()=>{if(typeof iaCargar!=='function')return toast('Falta el módulo de IA');
    const cods=[...new Set(ECO.it.filter(i=>i.pedido_id===pe.id).map(i=>i.codigo))];
    iaCargar('despachante',{pe,extra:'Productos del contenedor (nuestro código | código del proveedor | descripción): '+cods.map(x=>{const m=byCod(x)||{};return `${x} | ${m.cod_proveedor||''} | ${m.descripcion||''}`}).join(' ; ')})}}

/* lo que leyó la IA: se empareja cada renglón con un producto (por código nuestro, del proveedor o NCM sugerido) */
function emparejar(it,cods){const t=String(it.codigo||'').toUpperCase().trim(),d=String(it.descripcion||'').toLowerCase();
  let c=cods.find(x=>x.toUpperCase()===t)||cods.find(x=>t&&String((byCod(x)||{}).cod_proveedor||'').toUpperCase()===t);
  if(!c&&d)c=cods.find(x=>{const m=byCod(x)||{};return m.descripcion&&d.includes(String(m.descripcion).toLowerCase().slice(0,14))});
  return c||null}
function hook(){if(!window.IA_H)return;IA_TIT.despachante='Respuesta del despachante';
  IA_AYU.despachante='Subí el mail, PDF o Excel donde el despachante te pasa las posiciones (NCM) y los %. La IA lo empareja con cada producto del contenedor y te muestra qué cambia.';
  IA_H.despachante=async(D,{out,cerrar,o})=>{const pe=o.pe,cods=[...new Set(ECO.it.filter(i=>i.pedido_id===pe.id).map(i=>i.codigo))],G=D.generales||{};
    const R=(D.items||[]).map(it=>({it,c:emparejar(it,cods)}));
    /* si viene un solo NCM sin producto, o % generales, se ofrece aplicarlo a los que tengan esa posición sugerida */
    const fil=R.map((r,j)=>{const die=r.it.die??G.die,te=r.it.te??G.te;return `<tr><td><input type="checkbox" data-dj="${j}" ${r.c?'checked':''} style="width:auto"></td><td>${esc(r.it.descripcion||r.it.codigo||'')}</td><td><select data-dc="${j}"><option value="">— elegí el producto —</option>${cods.map(x=>`<option value="${esc(x)}" ${x===r.c?'selected':''}>${esc(x)} · ${esc((byCod(x)||{}).descripcion||'')}</option>`).join('')}<option value="*ncm">Todos los que tengan este NCM sugerido</option></select></td><td>${esc(r.it.ncm||'')}</td><td class="n">${die??'—'}%</td><td class="n">${te??'—'}%</td><td class="hint">${esc(r.it.nota||'')}</td></tr>`}).join('');
    out.innerHTML=`<p><b>${esc(D.despachante||'Despachante')}</b>${D.fecha?' · '+esc(D.fecha):''}</p>${R.length?`<div class="wrap"><table><thead><tr><th></th><th>Lo que dice</th><th>Producto</th><th>NCM</th><th class="n">DIE</th><th class="n">Tasa est.</th><th>Nota</th></tr></thead><tbody>${fil}</tbody></table></div>`:'<p class="hint">No encontré posiciones.</p>'}
     ${G.iva!=null||G.iva_adic!=null||G.ganancias!=null||G.iibb!=null?`<p class="hint">Percepciones informadas: IVA ${G.iva??'—'}% · IVA adicional ${G.iva_adic??'—'}% · Ganancias ${G.ganancias??'—'}% · IIBB ${G.iibb??'—'}%. Son adelantos (se recuperan): no cambian el costo.</p>`:''}${D.notas?`<p class="hint">${esc(D.notas)}</p>`:''}
     ${R.length?'<div class="bar" style="justify-content:flex-end"><button class="btn dk" id="iaok">Aplicar a los productos</button></div>':''}`;
    const b=out.querySelector('#iaok');if(!b)return;b.onclick=async()=>{let n=0;
      R.forEach((r,j)=>{if(!out.querySelector(`[data-dj="${j}"]`).checked)return;const sel=out.querySelector(`[data-dc="${j}"]`).value,die=+(r.it.die??G.die),te=+(r.it.te??G.te);if(!sel||!isFinite(die))return;
        const dest=sel==='*ncm'?cods.filter(x=>sugerir(byCod(x)||{}).ncm.slice(0,7)===String(r.it.ncm||'').slice(0,7)):[sel];
        dest.forEach(x=>{ECO.ar[K(x)]={ncm:r.it.ncm||sugerir(byCod(x)||{}).ncm,die:die/100,te:(isFinite(te)?te:3)/100,fuente:'despachante',nota:r.it.nota||''};n++})});
      if(!n)return toast('Elegí al menos un producto');toast(await guardar()?`Listo: ${n} producto(s) con el arancel del despachante`:'No se pudo guardar');cerrar();drawEcoPedido()}}}

if(typeof drawEcoPedido==='function'){const _d=drawEcoPedido;drawEcoPedido=function(){const r=_d.apply(this,arguments);
  setTimeout(()=>{const pe=ECO.ped&&ECO.ped.find(x=>x.id===ECO.sel);const m=$('#m');if(!pe||!m||m.querySelector('#ncmc')||ECO.vista!=='costos')return;
    m.insertAdjacentHTML('beforeend',card(pe));bind(pe)},80);return r}}
/* Productos: el código del proveedor al lado del nombre */
if(typeof drawProds==='function'){const _p=drawProds;drawProds=function(){const r=_p.apply(this,arguments);setTimeout(()=>{const m=$('#m');if(!m||typeof byCod!=='function')return;m.querySelectorAll('tbody tr[data-id]').forEach(tr=>{if(tr.querySelector('.cprov'))return;const c=(byCod(tr.dataset.id)||{}).cod_proveedor;const b=tr.querySelector('td b');if(c&&b)b.insertAdjacentHTML('afterend',` <span class="dk-pill cprov" title="Código del proveedor">${esc(c)}</span>`)})},90);return r}}
setTimeout(hook,0);
window.NCM={sugerir};
})();
