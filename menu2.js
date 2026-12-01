/* ---------- Menú ordenado: "Para analizar" sólo se mira, "Para cargar" sólo se carga, Configuración sólo se configura ----------
   · Anuncios (analizar) y Cargar gasto (cargar) son la misma pantalla de marketing.js en dos vistas.
   · Productos: Importados / Nacionales / Colores en una sola entrada del menú (pestañas arriba).
   · Configuración: Conexiones (qué está conectado y cómo conectarlo), Empresa y facturación, Cobros, Copia de seguridad.
     Empresa y Cobros reusan las pantallas de Facturas y Reglas de precio: se dibujan y se deja sólo su parte. */
(function(){
const ok=(t)=>`<span class="dk-pill dk-ok">${t||'Conectado'}</span>`,no=(t)=>`<span class="dk-pill" style="background:#fde2df;color:#8d2219">${t||'Falta conectar'}</span>`,pe=(t)=>`<span class="dk-pill dk-pe">${t}</span>`;
const bar=t=>`<div class="bar"><b style="font:500 20px Outfit,sans-serif">${t}</b></div>`;

/* ---- Conexiones ---- */
async function drawConexiones(){const m=$('#m');m.innerHTML='<p class="hint">Revisando conexiones…</p>';
  const [ia,ar,nv]=await Promise.all([fetch('/api/asistente?estado=1').then(r=>r.json()).catch(()=>({})),fetch('/api/facturar?estado=1').then(r=>r.json()).catch(()=>({})),fetch('/api/checkout?nave=1').then(r=>r.json()).catch(()=>({}))]);if(tab!=='conexiones')return;
  const arE=ar.entorno==='prod'?(ar.clave_prod?ok('Emitiendo facturas reales'):no('Falta ARCA_KEY_PROD')):(ar.clave_homo?pe('Modo prueba'):no('Falta ARCA_KEY_HOMO'));
  const R=[
   ['IA (Claude)',ia.activo?ok():no(),'Hace funcionar todos los botones de IA: "Que la IA lo analice", el asistente y la carga de archivos con IA.',ia.activo?'':`<ol class="cx-p"><li>Entrá a <b>console.anthropic.com</b> con tu cuenta.</li><li><b>Billing</b>: cargá crédito (con US$ 20 alcanza para empezar; se paga por uso). En <b>Limits</b> podés poner un tope por mes.</li><li><b>API Keys → Create Key</b>, nombre <code>forma-panel</code>. Copiala: se ve una sola vez. No la mandes por chat.</li><li><b>vercel.com</b> → proyecto <b>forma-concept</b> → <b>Settings → Environment Variables → Add</b>. Key: <code>ANTHROPIC_API_KEY</code>, Value: la clave. Marcá Production y Preview → <b>Save</b>.</li><li><b>Deployments</b> → el último → <b>⋯ → Redeploy</b>. Volvé a esta pantalla: tiene que decir "Conectado".</li></ol>`],
   ['Facturación (ARCA)',arE,'Emite la Factura B de cada venta pagada y las notas de crédito.','Los datos que salen impresos y el modo prueba o real están en <a href="#" data-go="empresa">Empresa y facturación</a>.'],
   ['Nave (Banco Galicia)',nv.nave==='produccion'?ok('Cobrando de verdad'):nv.nave==='pruebas'?pe('Modo prueba'):no('Falta la cuenta'),'Cobra con tarjeta, débito, dinero en cuenta, MODO y QR. Se elige en Reglas de precio y cuotas → Cobros y cuotas; si falla, cobra Mercado Pago.',nv.nave==='produccion'?'':`<ol class="cx-p"><li>Abrí la cuenta de Del Gruppo en el <b>Galicia</b> y activá <b>Nave</b>.</li><li>Pedí las claves para <b>web propia (ecommerce)</b> en la mesa de ayuda de Nave: te dan <code>client_id</code>, <code>client_secret</code>, <code>audience</code> y el <code>pos_id</code> del punto de venta. Primero las de prueba (sandbox).</li><li>Pediles también: habilitar el ingreso manual de tarjeta, 3 cuotas sin interés siempre y 6 desde $2.000.000, y que el aviso de pagos vaya a <code>https://www.formaconceptba.com/api/mp-webhook</code>.</li><li><b>vercel.com</b> → forma-concept → <b>Settings → Environment Variables</b>: <code>NAVE_CLIENT_ID</code>, <code>NAVE_CLIENT_SECRET</code>, <code>NAVE_AUDIENCE</code>, <code>NAVE_POS_ID</code>. Cuando pases a las claves reales, sumá <code>NAVE_ENV</code> = <code>prod</code>. No las mandes por chat.</li><li><b>Deployments → ⋯ → Redeploy</b>. Esta pantalla tiene que decir "Modo prueba" (o "Cobrando de verdad").</li></ol>`],
   ['Mercado Pago (respaldo)',pe('Revisar'),'Cobra con tarjeta y cuotas mientras no esté Nave, y si Nave falla. Variable MP_ACCESS_TOKEN en Vercel.','Si los pagos con tarjeta se acreditan y los pedidos pasan solos a "Pagado", está conectado.'],
   ['Mails (Resend)',pe('Revisar'),'Manda los mails de compra, pago, envío y promociones. Variable RESEND_API_KEY en Vercel.','Si al comprar llega el mail de confirmación, está conectado.'],
   ['Meta (Facebook / Instagram)',pe('Pendiente'),'Para medir ventas por anuncio del lado del servidor y, más adelante, traer el gasto solo.','Variable META_CAPI_TOKEN en Vercel. Mientras no esté, el gasto se carga a mano en Para cargar → 6. Anuncios: gasto.'],
   ['Google Analytics',pe('Pendiente'),'Visitas y conversiones.','Variable GA en Vercel.'],
   ['Depósito LMC',pe('Pendiente'),'Mandar las órdenes, leer el stock real y el seguimiento.','Esperando la documentación de la API de LMC. Mientras tanto, las órdenes salen en Excel por mail.']];
  m.innerHTML=`${bar('Conexiones')}<p class="hint" style="max-width:820px">Qué está conectado y qué falta. Las claves se cargan siempre en Vercel (Settings → Environment Variables) y después hay que hacer Redeploy. Nunca se pegan acá ni se mandan por chat.</p>
   <div class="cx">${R.map(([n,e,d,h])=>`<div class="card pad cx-r"><div class="cx-h"><b>${n}</b>${e}</div><p class="hint" style="margin:4px 0 0">${d}</p>${h?`<div class="cx-d">${h}</div>`:''}</div>`).join('')}</div>`;
  m.querySelectorAll('[data-go]').forEach(a=>a.onclick=e=>{e.preventDefault();tab=a.dataset.go;draw()})}

/* ---- Empresa y facturación: la parte de configuración de Facturas ---- */
async function drawEmpresa(){if(typeof drawFacturas!=='function')return;await drawFacturas();if(tab!=='empresa')return;const m=$('#m');
  const datos=m.querySelector('#fcsave')&&m.querySelector('#fcsave').closest('.card'),conx=m.querySelector(':scope > .bar + .card');
  [...m.children].forEach(ch=>{if(ch!==datos&&ch!==conx)ch.remove()});
  m.insertAdjacentHTML('afterbegin',bar('Empresa y facturación')+'<p class="hint">Cómo está la conexión con ARCA y los datos que salen impresos en cada factura. Las facturas emitidas se ven en Para analizar → Ventas → Facturas.</p>');
  if(conx)conx.style.marginBottom='12px'}

/* ---- Cobros: la cuenta para transferencias y las horas para pagar ---- */
async function drawCobros(){if(typeof drawRent!=='function')return;await drawRent();if(tab!=='cobros')return;const m=$('#m');
  const card=[...m.querySelectorAll('.card')].find(c=>{const h=c.querySelector('h4');return h&&/Cuenta para transferencias/.test(h.textContent)});
  if(!card){m.insertAdjacentHTML('afterbegin','<p class="hint neg">No encontré la cuenta para transferencias.</p>');return}
  m.innerHTML='';m.insertAdjacentHTML('beforeend',bar('Cobros')+'<p class="hint">Lo que ve el cliente cuando elige transferencia y cuánto tiempo tiene para pagar. Las comisiones y cuotas de Mercado Pago están en Para cargar → 4. Precios y promociones.</p>');m.appendChild(card)}

/* ---- cada cosa en un solo lugar: se saca de donde estaba ---- */
const _rent=window.drawRent;if(typeof drawRent==='function')drawRent=async function(){const o=await _rent.apply(this,arguments);if(tab==='rent'){const c=[...$('#m').querySelectorAll('.card')].find(c=>{const h=c.querySelector('h4');return h&&/Cuenta para transferencias/.test(h.textContent)});if(c)c.outerHTML='<div class="card pad"><h4>Cuenta para transferencias</h4><p class="hint">Ahora está en <a href="#" data-go="cobros">Configuración → Cobros</a>.</p></div>';$('#m').querySelectorAll('[data-go]').forEach(a=>a.onclick=e=>{e.preventDefault();tab=a.dataset.go;draw()})}return o};
const _fac=window.drawFacturas;if(typeof drawFacturas==='function')drawFacturas=async function(){const o=await _fac.apply(this,arguments);if(tab==='facturas'){const m=$('#m'),d=m.querySelector('#fcsave')&&m.querySelector('#fcsave').closest('.card');if(d)d.outerHTML='<p class="hint" style="margin-top:12px">Los datos que salen impresos y el modo prueba o real están en <a href="#" data-go="empresa">Configuración → Empresa y facturación</a>.</p>';const c=m.querySelector(':scope > .bar + .card');if(c&&!c.querySelector('#fprb'))c.remove();m.querySelectorAll('[data-go]').forEach(a=>a.onclick=e=>{e.preventDefault();tab=a.dataset.go;draw()})}return o};

/* ---- Productos: Importados / Nacionales / Colores ---- */
function pestanas(){const m=$('#m');if(!m||!['productos','nacionales','paleta'].includes(tab)||m.querySelector('#pseg'))return;
  m.insertAdjacentHTML('afterbegin',`<div id="pseg" class="prv-t dk-tabs" style="max-width:520px;margin:0 0 10px">${[['productos','Importados'],['nacionales','Nacionales'],['paleta','Colores']].map(([k,t])=>`<button data-pt="${k}" class="${tab===k?'on':''}">${t}</button>`).join('')}</div>`);
  m.querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{if(tab===b.dataset.pt)return;tab=b.dataset.pt;draw()})}
if(typeof drawProds==='function'){const _p=drawProds;drawProds=function(){const r=_p.apply(this,arguments);pestanas();return r}}
if(typeof drawPaleta==='function'){const _c=drawPaleta;drawPaleta=async function(){const r=await _c.apply(this,arguments);pestanas();return r}}

/* ---- pantallas nuevas ---- */
const VISTAS={conexiones:drawConexiones,empresa:drawEmpresa,cobros:drawCobros,anuncios:()=>drawCampanias()};
if(typeof draw==='function'){const _d=draw;draw=async function(){const f=VISTAS[tab];if(f){if(typeof drawNav==='function')drawNav();$('#m').innerHTML='<p class="hint">Cargando…</p>';return f()}return _d.apply(this,arguments)}}
Object.assign(window.AYUDA||(window.AYUDA={}),{
 rentab:'Para mirar: punto de equilibrio, en qué se va cada $100, si el negocio está sano y el costo de la mercadería. Acá no se carga nada.',
 anuncios:'Para mirar: cuánto vendió y cuánto dejó cada campaña, su ROAS de equilibrio y cuál conviene apagar. El gasto se carga en Para cargar → 6.',
 campanias:'Cargar el gasto de anuncios a mano, mientras no se conecten Meta y Google.',
 gastos:'Cargar los gastos fijos (sueldos, alquiler…), los puntuales, el depósito y los vencimientos de impuestos. El análisis está en Para analizar → Rentabilidad.',
 ecopar:'Los números que usan todos los contenedores: dólar, fletes, despachante, impuestos, depósito y gastos de venta.',
 conexiones:'Qué está conectado (IA, ARCA, Mercado Pago, mails, Meta, LMC) y el paso a paso para conectar lo que falta.',
 empresa:'Conexión con ARCA y datos que salen impresos en la factura.',
 cobros:'Cuenta para transferencias y horas que tiene el cliente para pagar.'});
document.head.insertAdjacentHTML('beforeend',`<style>
.cx{display:grid;gap:10px;max-width:900px}.cx-h{display:flex;align-items:center;justify-content:space-between;gap:10px}.cx-d{margin-top:8px;font-size:13.5px}.cx-p{margin:6px 0 0;padding-left:20px;display:grid;gap:4px}.cx-p code{background:#f4f3f0;padding:1px 5px;border-radius:4px}
</style>`);
})();
