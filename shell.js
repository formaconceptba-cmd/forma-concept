/* ---------- Estructura del panel al estilo Tiendanube (Nimbus): menú lateral con íconos, barra superior, título de página,
   fondo gris claro, tarjetas blancas y acción principal azul. No se elimina ninguna pantalla: sólo se reordenan. ---------- */
(function(){
const IC={
 inicio:'<path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 alertas:'<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17v.5"/>',
 stats:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 gastos:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
 rentab:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 ia:'<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
 anuncios:'<path d="M3 10v4l13 5V5z"/><path d="M16 9h3a2 2 0 0 1 0 4h-3"/>',
 costos:'<path d="M3 7h13v10H3zM16 10h3l2 3v4h-5"/><circle cx="7" cy="18" r="1.6"/><circle cx="18" cy="18" r="1.6"/>',
 ventas:'<path d="M6 7h12l-1 13H7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
 prods:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
 clientes:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 desc:'<path d="m5 19 14-14"/><circle cx="7" cy="7" r="2.3"/><circle cx="17" cy="17" r="2.3"/>',
 mkt:'<path d="M12 5v14M5 12h14"/><circle cx="12" cy="12" r="9"/>',
 online:'<rect x="3" y="4" width="18" height="14" rx="1.5"/><path d="M8 21h8M12 18v3"/>',
 imp:'<path d="M2 16h20l-2 4H4z"/><path d="M5 16V9h14v7M9 9V5h6v4"/>',
 mails:'<path d="M3 6h18v12H3z"/><path d="m3 7 9 6 9-6"/>',
 config:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'};
/* menú: [clave, etiqueta, [[pantalla, etiqueta], ...]] — mismas pantallas de siempre, ordenadas como Tiendanube */
const MENU=[
 ['§ver','Para analizar',[]],
 ['inicio','Inicio',[['inicio','Inicio']]],
 ['alertas','Alertas / pendientes',[['alertas','Alertas / pendientes']]],
 ['stats','Estado de resultados',[['resultados','Estado de resultados']]],
 ['rentab','Rentabilidad',[['rentab','Rentabilidad']]],
 ['anuncios','Anuncios',[['anuncios','Anuncios']]],
 ['ia','Análisis con IA',[['ia','Análisis con IA']]],
 ['ventas','Ventas',[['pedidos','Lista de ventas'],['carritos','Carritos abandonados'],['ppedidos','Ventas a profesionales'],['facturas','Facturas'],['canales','Comparar canales'],['cierre','Cierre para la contadora']]],
 ['clientes','Clientes',[['clientes','Lista de clientes'],['pcuentas','Profesionales'],['pro','Mayoristas']]],
 ['§cargar','Para cargar, en este orden',[]],
 ['imp','1. Importación',[['maestro','Maestro de productos'],['eco','Contenedores']]],
 ['costos','2. Costos y logística',[['ecopar','Costos de importación y venta'],['envios','Depósito y envíos'],['gastos','Gastos e impuestos']]],
 ['prods','3. Productos',[['productos','Productos'],['stock','Inventario y reposición']]],
 ['desc','4. Precios y promociones',[['promos','Promociones y códigos'],['rent','Reglas de precio y cuotas'],['pprecios','Precios profesionales']]],
 ['online','5. Tienda online',[['fotos','Fotos de la página'],['textos','Textos de la página'],['cartel','Cartel de arriba'],['portada','Cuenta regresiva (portada)'],['frm','FRM Studio']]],
 ['mkt','6. Anuncios: gasto',[['campanias','Cargar gasto']]],
 ['mails','7. Mails',[['mailpromo','Mail a toda la lista'],['mails','Mails automáticos'],['subs','Suscriptores']]]];
const PIE=['config','Configuración',[['conexiones','Conexiones'],['empresa','Empresa y facturación'],['cobros','Cobros'],['backup','Copia de seguridad']]];
/* pantallas que viven adentro de otra (no van sueltas en el menú) */
const ALIAS={nacionales:'productos',paleta:'productos'},LBL={nacionales:'Productos',paleta:'Colores',guia:'Cómo funciona todo'};
const tabM=()=>ALIAS[tab]||tab;
/* cualquier pantalla que exista y no esté en el menú, se suma para no perder nada */
const todas=new Set([...MENU,PIE].flatMap(g=>g[2].map(s=>s[0])));
const extra=GRUPOS.flatMap(g=>g[2]).filter(s=>!todas.has(s[0])&&!['compras','nacionales','paleta','guia'].includes(s[0]));
if(extra.length)MENU.push(['otros','Otros',extra]);
GRUPOS.length=0;GRUPOS.push(...MENU,PIE);
/* grupos desplegados: quedan como los dejaste (también al recargar). El de la pantalla actual arranca abierto salvo que lo cierres. */
const NAVK='fc_nav_v2';let NAV={a:[],c:[]};try{NAV=Object.assign(NAV,JSON.parse(localStorage.getItem(NAVK)||'{}'))}catch(e){}
let abiertos=new Set(NAV.a),cerrados=new Set(NAV.c);
const navSave=()=>{try{localStorage.setItem(NAVK,JSON.stringify({a:[...abiertos],c:[...cerrados]}))}catch(e){}};
const estaAbierto=g=>abiertos.has(g[0])||(g[2].some(s=>s[0]===tabM())&&!cerrados.has(g[0]));

const ico=k=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${IC[k]||IC.inicio}</svg>`;
/* sub-pantallas del Maestro (nuevo producto / importar) */
const mv=()=>typeof MVIEW!=='undefined'?MVIEW:'lista';
const subOn=k=>k.includes('|')?tab==='maestro'&&mv()===k.split('|')[1]:k===tabM()&&!(k==='maestro'&&mv()!=='lista');
const item=g=>{if(g[0][0]==='§')return `<div class="tn-sec">${g[1]}</div>`;const act=g[2].some(s=>s[0]===tabM()),uno=g[2].length===1,ab=estaAbierto(g);
  return `<div class="tn-g${act?' act':''}"><button class="tn-i${act&&uno?' on':''}" data-gk="${g[0]}">${ico(g[0])}<span>${g[1]}</span>${uno?'':`<i class="tn-ch${ab?' up':''}"></i>`}</button>
   ${uno||!ab?'':`<div class="tn-sub">${g[2].map(s=>`<button class="${subOn(s[0])?'on':''}" data-t="${s[0]}">${s[1]}</button>`).join('')}</div>`}</div>`};
window.drawNav=function(){const n=document.getElementById('gnav'),f=document.getElementById('gfoot');if(!n)return;
  n.innerHTML=MENU.map(item).join('');f.innerHTML=item(PIE);
  const lab=[...MENU,PIE].flatMap(g=>g[2]).find(s=>s[0]===tab);const ln=lab?lab[1]:LBL[tab]||'';const t=document.getElementById('tnt');if(t)t.textContent=ln;document.title=(ln?ln+' · ':'')+'FORMA Admin';
  const hp=document.getElementById('tnh');if(hp){const k=tab==='maestro'&&mv()!=='lista'?'maestro|'+mv():tab;hp.innerHTML=window.ayudaHTML?ayudaHTML(k):((window.AYUDA||{})[k]||'')}
  document.querySelectorAll('.tn-side [data-gk]').forEach(b=>b.onclick=()=>{const g=GRUPOS.find(x=>x[0]===b.dataset.gk);if(g[2].length===1){tab=g[2][0][0];cerrarMenu();draw();return}
    /* la flechita sólo abre o cierra: no cambia de pantalla */
    if(estaAbierto(g)){abiertos.delete(g[0]);cerrados.add(g[0])}else{abiertos.add(g[0]);cerrados.delete(g[0])}
    navSave();drawNav()});
  document.querySelectorAll('.tn-side [data-t]').forEach(b=>b.onclick=()=>{const t=b.dataset.t;if(t.includes('|')){tab='maestro';MVIEW=t.split('|')[1];if(MVIEW==='importar')IMP=null}else{tab=t;if(t==='maestro'&&typeof MVIEW!=='undefined')MVIEW='lista'}cerrarMenu();draw()})};
const cerrarMenu=()=>document.body.classList.remove('tn-open');
const _shell=window.shell;
window.shell=function(){
  app.innerHTML=`<div class="tn"><aside class="tn-side"><div class="tn-logo">forma<small>Admin</small></div><nav id="gnav" class="tn-menu"></nav><div id="gfoot" class="tn-foot"></div><div class="tn-foot"><form class="tn-sk" id="tnsk" onsubmit="skEnviar(event)"><div class="tn-skh"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>Preguntá lo que necesites</div><textarea id="tnskq" rows="2" placeholder="Si tenés alguna duda, escribila acá" onkeydown="if(event.key==='Enter'&&!event.shiftKey)skEnviar(event)"></textarea><button aria-label="Enviar">↑</button></form></div></aside>
   <div class="tn-back" id="tnbk"></div>
   <div class="tn-main"><header class="tn-top"><button class="tn-hb" id="tnhb" aria-label="Menú">☰</button><span class="sp"></span><button class="lnk hide-m" id="tnguia" style="margin-right:6px">Cómo funciona todo</button><a class="tn-a hide-m" href="/" target="_blank">Ver la tienda ↗</a><span class="who hide-m">${esc(user.email)}</span><button class="btn hide-m" id="chp">Cambiar contraseña</button><button class="btn" id="out">Salir</button></header>
   <div class="tn-ph"><h1 id="tnt"></h1><p id="tnh" class="tn-help"></p></div><main id="m"></main></div></div>`;
  document.getElementById('tnhb').onclick=()=>document.body.classList.toggle('tn-open');document.getElementById('tnbk').onclick=cerrarMenu;
  $('#out').onclick=async()=>{await sb.auth.signOut();user=null;viewLogin()};$('#chp').onclick=()=>viewNewPass();document.getElementById('tnguia').onclick=()=>{tab='guia';cerrarMenu();draw()};draw()};
/* si el panel ya se dibujó con la estructura vieja, se rearma */
if(typeof user!=='undefined'&&user&&document.querySelector('header')&&!document.querySelector('.tn')){window.shell()}
})();

(function(){const st=document.createElement('style');st.textContent='.tn-sec{font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:#8a8f94;padding:14px 10px 4px;font-weight:600}.tn-menu .tn-sec:first-child{padding-top:4px}';document.head.appendChild(st)})();
/* si la sesión se vence (o se cierra en otra pestaña), no mostrar el panel vacío: volver a la pantalla de entrar */
(function(){let vist=false;const chk=async()=>{try{const {data}=await sb.auth.getSession();if(!data.session&&document.getElementById('gnav')&&!vist){vist=true;alert('Tu sesión se cerró. Volvé a entrar.');location.reload()}}catch(e){}};
  sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')chk()});window.addEventListener('focus',chk);setInterval(chk,60000)})();
