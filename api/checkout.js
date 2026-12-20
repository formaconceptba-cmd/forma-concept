// Crea el pedido en Supabase y la preferencia de pago en Mercado Pago.
// Variables de entorno (Vercel): MP_ACCESS_TOKEN, SUPABASE_SECRET_KEY
import { naveListo, naveModo, crearIntencion } from './_nave.js';
const SB = 'https://znzbwtewxpcpqtmjbmdw.supabase.co';
const PUB = 'sb_publishable_DRouvIiAf-Vj354iZnNx5Q_XoOt3akE';
const SITE = 'https://www.formaconceptba.com';
import { sendMail, layout, tablaItems, ars, esc, ADMIN_MAIL, plantilla, sendPlantilla } from './_mail.js';

const sb = (path, opts = {}) => fetch(SB + '/rest/v1/' + path, {
  ...opts,
  headers: {
    apikey: process.env.SUPABASE_SECRET_KEY,
    Authorization: 'Bearer ' + process.env.SUPABASE_SECRET_KEY,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
    ...(opts.headers || {})
  }
});

const clean = (s, n = 200) => String(s ?? '').trim().slice(0, n);

export default async function handler(req, res) {
  if (req.method === 'GET' && req.query && req.query.nave) return res.status(200).json({ nave: naveModo() });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });
  const soloCotizar = !!(req.body && typeof req.body === 'object' && req.body.cotizar);
  if (!process.env.SUPABASE_SECRET_KEY || (!process.env.MP_ACCESS_TOKEN && !soloCotizar))
    return res.status(503).json({ error: 'El pago todavía no está configurado.' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const b = body.buyer || {};
    const buyer = {
      nombre: clean(b.nombre, 120), email: clean(b.email, 160), telefono: clean(b.telefono, 40),
      direccion: clean(b.direccion, 240), cp: clean(b.cp || body.cp, 12), dni: clean(b.dni, 20).replace(/\D/g, '')
    };
    /* provincia del comprador (para la factura y el cierre de la contadora); la de entrega es la misma salvo retiro */
    const PROVS = ['CABA', 'Buenos Aires', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán'];
    const provIn = clean(b.provincia, 40);
    buyer.provincia = PROVS.includes(provIn) ? provIn : null;
    buyer.provincia_entrega = body.envio === 'retiro' ? 'Retiro en depósito' : buyer.provincia;

    const lines = (body.items || []).slice(0, 30).map(l => ({ id: clean(l.id, 40), color: clean(l.color, 60), sku: clean(l.sku, 30).toUpperCase() || null, q: Math.max(1, Math.min(20, parseInt(l.q) || 1)) }));
    if (!lines.length) return res.status(400).json({ error: 'El carrito está vacío.' });

    // Precios y stock salen de la base, nunca del navegador.
    // ¿Compra un profesional aprobado? Se valida con su sesión, nunca con datos del navegador.
    let prof = null, descProf = 0.5, minProf = 1;
    const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (tok) { const u = await fetch(SB + '/auth/v1/user', { headers: { apikey: PUB, Authorization: 'Bearer ' + tok } }); if (u.ok) { const uj = await u.json(); const [pp] = await (await sb(`profesionales?select=email,nombre,estudio,telefono,tipo,estado&email=eq.${encodeURIComponent(String(uj.email || '').toLowerCase())}`)).json(); if (pp && pp.estado === 'aprobado' && pp.tipo === 'profesional') { prof = pp; const st = await (await sb('settings?select=key,value&key=in.(desc_profesional,min_profesional)')).json(); for (const s of st) { if (s.key === 'desc_profesional') descProf = +s.value; if (s.key === 'min_profesional') minProf = +s.value } } } }
    const ids = [...new Set(lines.map(l => l.id))];
    const pr = await sb(`products?select=id,tipo,nombre,linea,categoria,disponibilidad,precio_lista,min_profesional,unidades,vendidas,activo&id=in.(${ids.map(encodeURIComponent).join(',')})`);
    const prods = Object.fromEntries((await pr.json()).map(p => [p.id, p]));
    // Todos los precios salen de una sola función de la base (reglas de precio), nunca del navegador.
    const PC = Object.fromEntries((await (await sb('rpc/precios_calc', { method: 'POST', body: '{}' })).json()).map(x => [x.id, x]));
    const transf = body.medio === 'transferencia';
    // Transferencia escalonada (panel: Promociones y códigos): el % sale del total de la compra, no de cada producto. Apagada: el % fijo de siempre (c.transf).
    let TRC = {}; try { TRC = Object.fromEntries((await (await sb('config_tienda?select=key,value&key=in.(tr_on,tr1_desde,tr1_pct,tr2_desde,tr2_pct)')).json()).map(x => [x.key, x.value])); } catch (e) {}
    const trEsc = transf && !prof && TRC.tr_on === '1';
    // Promociones por tiempo (automáticas) y código de descuento: se valida acá, nunca se confía en el navegador. No se suman: se usa la mayor.
    let PROMOS = [], cup = null;
    try { const pj = await (await sb('rpc/promo_vigente', { method: 'POST', body: '{}' })).json(); if (Array.isArray(pj)) PROMOS = pj; } catch (e) {}
    const cupTxt = clean(body.cupon, 40);
    if (cupTxt && !prof) { try { const cj = await (await sb('rpc/cupon_validar', { method: 'POST', body: JSON.stringify({ p_codigo: cupTxt }) })).json(); if (Array.isArray(cj) && cj[0]) cup = cj[0]; } catch (e) {} if (!cup) return res.status(400).json({ error: 'El código de descuento no es válido o ya venció.' }); }
    const enAlc = (x, p) => x.alcance === 'todo' || (x.alcance === 'categoria' && (x.alcance_valor || []).includes(p.categoria)) || (x.alcance === 'producto' && (x.alcance_valor || []).includes(p.id));
    let descuento = 0;
    // Stock: sale de los contenedores (y descuenta lo reservado por pedidos sin pagar y reservas mayoristas).
    const STK = Object.fromEntries((await (await sb('rpc/stock_calc', { method: 'POST', body: '{}' })).json()).map(x => [x.id, x]));
    // SKU de venta (producto + color): tiene que ser de ese producto y no estar discontinuado; si ya hay stock por caja, se controla por color.
    const skus = [...new Set(lines.map(l => l.sku).filter(Boolean))];
    const VAR = skus.length ? Object.fromEntries((await (await sb(`variantes?select=sku,codigo_master,estado&sku=in.(${skus.map(encodeURIComponent).join(',')})`)).json()).map(v => [v.sku, v])) : {};
    const SV = skus.length ? Object.fromEntries((await (await sb('rpc/stock_variantes', { method: 'POST', body: '{}' })).json()).map(x => [x.sku, x])) : {};
    // Productos con error (ej. stock negativo): ocultos en la tienda, tampoco se pueden comprar.
    let BLQ = new Set(); try { const bj = await (await sb('rpc/productos_bloqueados', { method: 'POST', body: '{}' })).json(); if (Array.isArray(bj)) BLQ = new Set(bj.map(x => x.id)); } catch (e) {}
    const items = [];
    for (const l of lines) {
      const p = prods[l.id];
      if (!p || !p.activo || BLQ.has(l.id) || !p.precio_lista || p.disponibilidad === 'sin_stock' || p.disponibilidad === 'proximamente') return res.status(400).json({ error: 'Un producto ya no está disponible.' });
      const libre = (STK[l.id] ? STK[l.id].disponible : (p.unidades || 0) - (p.vendidas || 0)) - lines.filter(x => x.id === l.id && x !== l).reduce((a, x) => a + x.q, 0);
      if (l.q > libre) return res.status(409).json({ error: `No queda stock suficiente de ${p.tipo} ${p.nombre}.` });
      if (prof) { const mn = p.min_profesional || minProf || 1; const tot = lines.filter(x => x.id === l.id).reduce((s, x) => s + x.q, 0); if (tot < mn) return res.status(400).json({ error: `La compra mínima profesional de ${p.tipo} ${p.nombre} es de ${mn} unidades.` }); }
      const c = PC[l.id]; if (!c) return res.status(400).json({ error: 'Un producto ya no está disponible.' });
      const v = l.sku ? VAR[l.sku] : null;
      if (l.sku && (!v || v.codigo_master !== l.id || v.estado === 'discontinuado')) return res.status(400).json({ error: `El color elegido de ${p.tipo} ${p.nombre} ya no está disponible.` });
      if (v && SV[l.sku] && SV[l.sku].con_datos && l.q > SV[l.sku].disponible - lines.filter(x => x.sku === l.sku && x !== l).reduce((a, x) => a + x.q, 0)) return res.status(409).json({ error: `No queda stock de ${p.tipo} ${p.nombre} en ${l.color || 'ese color'}.` });
      const base = prof ? (transf ? c.prof_transf : c.prof) : (transf && !trEsc ? c.transf : c.publico);
      let pct = 0, promo = null;
      if (!prof) { for (const x of PROMOS) if (enAlc(x, p) && +x.pct > pct) { pct = +x.pct; promo = x.nombre; } if (cup && enAlc(cup, p) && +cup.pct > pct) { pct = +cup.pct; promo = 'Código ' + cup.codigo; } }
      const precio = pct ? Math.round(base * (1 - pct)) : base;
      descuento += (base - precio) * l.q;
      items.push({ p, q: l.q, color: l.color, sku: v ? l.sku : null, precio, lista: c.lista, promo, regla: [prof ? 'profesional' : c.regla, transf ? 'transferencia' : '', promo ? promo + ' −' + Math.round(pct * 100) + '%' : ''].filter(Boolean).join(' + ') });
    }
    // Total de la compra antes del descuento escalonado: define el escalón y el envío gratis (así coincide con la barra de la tienda).
    const subBase = items.reduce((a, i) => a + i.precio * i.q, 0);
    if (trEsc) { const T = [[+TRC.tr1_desde || 0, +TRC.tr1_pct || 0], [+TRC.tr2_desde || 0, +TRC.tr2_pct || 0]].filter(t => t[1] > 0).sort((a, b) => a[0] - b[0]); let q = 0; for (const [d, x] of T) if (subBase >= d) q = x;
      if (q > 0) for (const i of items) { const np = Math.round(i.precio * (1 - q / 100)); descuento += (i.precio - np) * i.q; i.precio = np; i.regla = i.regla.replace('transferencia', 'transferencia -' + q + '%'); } }
    const ENVIOS = { gratis: 'Envío gratis (día a coordinar)', express: 'Envío express 24 h', retiro: 'Retiro en depósito', interior: 'Envío al interior (a cotizar)', domicilio: 'Envío a domicilio (24-48 h hábiles)', interior_lmc: 'Envío al interior (hasta el expreso; el expreso se paga al recibir)' };
    const cpN = parseInt(body.cp, 10), zona = cpN >= 1000 && cpN <= 9999 ? (cpN < 1500 ? 'caba' : cpN < 1900 ? 'gba' : 'int') : null;
    let envio = ENVIOS[body.envio] ? body.envio : 'gratis';
    if (zona === 'int' && (envio === 'gratis' || envio === 'express')) envio = 'interior';
    if (zona && zona !== 'int' && envio === 'interior') envio = 'gratis';
    const ST = Object.fromEntries((await (await sb('settings?select=key,value&key=in.(envio_express,cuotas_max)')).json()).map(s => [s.key, +s.value]));
    let costoEnvio = 0;
    if (envio === 'express') costoEnvio = Math.round(ST.envio_express || 35000);
    // Bultos y volumen de la venta: 1 unidad de venta = su caja (o el kit tapa + base). El envío se cotiza por volumen, no por peso.
    const M = Object.fromEntries((await (await sb(`master_productos?select=codigo,cbm,piezas_por_caja,cajas_por_unidad&codigo=in.(${ids.map(encodeURIComponent).join(',')})`)).json()).map(m => [m.codigo, m]));
    const KJ = skus.length ? await (await sb(`cajas?select=sku,cbm&sku=in.(${skus.map(encodeURIComponent).join(',')})`)).json() : [];
    let bultos = 0, m3 = 0;
    for (const i of items) {
      const K = i.sku ? KJ.filter(k => k.sku === i.sku) : [], m = M[i.p.id] || {};
      bultos += i.q * (K.length || m.cajas_por_unidad || 1);
      if (i.p.linea !== 'Nacional') m3 += i.q * (K.length && K.every(k => k.cbm) ? K.reduce((a, k) => a + +k.cbm, 0) : (+m.cbm || 0) * (m.piezas_por_caja || 1));
    }
    // Envío por volumen: queda apagado hasta que se carguen las tarifas de Pailos (config_tienda.envio_m3_activo = 1 y tabla envio_tarifas)
    const CT = Object.fromEntries((await (await sb('config_tienda?select=key,value')).json()).map(x => [x.key, x.value]));
    // Depósito LMC: el costo real del envío de este pedido se calcula siempre (para saber cuánto cuesta cada venta).
    // Si en el panel hay una regla elegida (Para cargar → Costos y logística → Depósito y envíos), también define lo que se le cobra al cliente.
    let EP = {}; try { const [e] = await (await sb('eco_param?select=par&id=eq.1')).json(); EP = (e && e.par) || {}; } catch (e) {}
    const interior = zona === 'int';
    let TZ = null; if (cpN) { try { [TZ] = await (await sb(`envio_tarifas?select=*&activo=eq.true&desde_cp=lte.${cpN}&hasta_cp=gte.${cpN}&order=orden&limit=1`)).json(); } catch (e) {} }
    const pM3 = TZ && TZ.precio_m3 != null ? +TZ.precio_m3 : +EP.lmcEnvioM3 || 60000, pMin = TZ && TZ.minimo != null ? +TZ.minimo : +EP.lmcEnvioMin || 15000, prep = +EP.lmcPrep || 1200;
    // Los nacionales no salen de LMC: los despacha FORMA aparte (después de la compra). Se cobra un aproximado con la misma tarifa por m³ (m³ cargados en el panel: config_tienda.m3_nac).
    let M3N = {}; try { M3N = JSON.parse(CT.m3_nac || '{}') || {}; } catch (e) {}
    const NAC = items.filter(i => i.p.linea === 'Nacional'), hayImp = items.length > NAC.length, m3Nac = NAC.reduce((a, i) => a + i.q * (+M3N[i.p.id] || 0), 0);
    const nacEnv = NAC.length ? Math.round(Math.max(pMin, m3Nac * pM3)) : 0;
    const lmcEnv = hayImp ? Math.round(Math.max(pMin, m3 * pM3)) : 0, prepL = hayImp ? prep : 0, subtotal = items.reduce((a, i) => a + i.precio * i.q, 0);
    // Regla base: 'real' = costo LMC × % que se le cobra al cliente (100 = todo; 70 = absorbemos 30%); 'zona' = fijo por zona. ('gratis' = la versión vieja: real + gratis desde.)
    // Encima se combinan: gratis desde un monto y una promo de envío gratis entre dos fechas (cada una dice si incluye el interior).
    const regla = CT.envio_regla === 'gratis' ? 'real' : ['real', 'zona'].includes(CT.envio_regla) ? CT.envio_regla : '';
    const conIva = v => Math.ceil(v * 1.21 / 1000) * 1000, pct = CT.envio_pct != null && CT.envio_pct !== '' ? +CT.envio_pct : 100;
    const hoyAR = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
    const gDesde = +CT.envio_gratis_desde || 0, gOk = gDesde > 0 && subBase >= gDesde && (!interior || CT.envio_gratis_int === '1');
    const pOn = CT.envio_promo_desde && CT.envio_promo_hasta && hoyAR >= CT.envio_promo_desde && hoyAR <= CT.envio_promo_hasta;
    const pOk = pOn && subBase >= (+CT.envio_promo_min || 0) && (!interior || CT.envio_promo_int === '1');
    const motivo = gOk ? 'gratis_desde' : pOk ? 'promo' : null;
    const cobrar = () => motivo ? 0 : regla === 'zona' ? Math.round(+CT[interior ? 'envio_fijo_int' : 'envio_fijo_amba'] || 0) : conIva((lmcEnv + prepL + nacEnv) * pct / 100);
    if (regla && zona && envio !== 'retiro') { envio = interior ? 'interior_lmc' : 'domicilio'; costoEnvio = cobrar(); }
    const lmc = { zona: envio === 'retiro' ? 'retiro' : interior ? 'interior' : 'amba', m3: Math.round(m3 * 1000) / 1000, envio: envio === 'retiro' ? 0 : lmcEnv, prep: prepL, nac: NAC.length ? { m3: Math.round(m3Nac * 1000) / 1000, est: envio === 'retiro' ? 0 : nacEnv } : null, regla: regla || null, pct: regla === 'real' ? pct : null, motivo };
    if (body.cotizar) return res.status(200).json({ regla, zona, m3: lmc.m3, subtotal: subBase, precio: regla && zona ? cobrar() : null, envio: regla && zona ? (interior ? 'interior_lmc' : 'domicilio') : null, motivo, nac: NAC.length > 0, promoHasta: pOn ? CT.envio_promo_hasta : null,
      gratisDesde: gDesde && (!interior || CT.envio_gratis_int === '1') ? gDesde : null });
    if (!regla && CT.envio_m3_activo === '1' && (envio === 'gratis' || envio === 'interior') && cpN) {
      const [t] = await (await sb(`envio_tarifas?select=*&activo=eq.true&desde_cp=lte.${cpN}&hasta_cp=gte.${cpN}&order=orden&limit=1`)).json();
      if (t && t.precio_m3 != null) { costoEnvio = Math.round(Math.max(+t.minimo || 0, m3 * +t.precio_m3)); envio = 'domicilio'; }
    }
    if (prof) { buyer.nombre = buyer.nombre || prof.nombre; buyer.email = buyer.email || prof.email; buyer.telefono = buyer.telefono || prof.telefono || ''; }
    // Factura B: nombre, DNI, mail y dirección obligatorios (la dirección no, si retira)
    if (!buyer.nombre || !/^\d{7,8}$/.test(buyer.dni) || !/\S+@\S+\.\S+/.test(buyer.email) || buyer.telefono.replace(/\D/g, '').length < 8 || (envio !== 'retiro' && buyer.direccion.length < 5))
      return res.status(400).json({ error: 'Completá nombre, DNI, mail, teléfono y dirección de entrega.' });
    if (envio === 'retiro') buyer.direccion = '';
    const total = items.reduce((a, i) => a + i.precio * i.q, 0) + costoEnvio;
    // Regalo con la compra (panel → Promociones): superando el monto queda anotado en el pedido. No se cobra ni va a Mercado Pago / Nave.
    const regalo = !prof && CT.regalo_on === '1' && +CT.regalo_desde > 0 && subBase >= +CT.regalo_desde ? clean(CT.regalo_txt || 'Regalo sorpresa', 80) : null;
    // Datos de seguimiento capturados en el navegador antes del pago (después ya no existen). event_id = id del pedido.
    const tk = body.tracking || {}, cl = (s, n) => String(s ?? '').slice(0, n);
    const tracking = { fbp: cl(tk.fbp, 120) || null, fbc: cl(tk.fbc, 300) || null, ga_client_id: cl(tk.ga_client_id, 80) || null, gclid: cl(tk.gclid, 200) || null, ttclid: cl(tk.ttclid, 200) || null, landing_url: cl(tk.landing_url, 1000) || null, referrer: cl(tk.referrer, 500) || null, utm: tk.utm && typeof tk.utm === 'object' ? Object.fromEntries(Object.entries(tk.utm).slice(0, 6).map(([k, v]) => [cl(k, 20), cl(v, 200)])) : null, clic_ts: +tk.clic_ts || null, checkout_url: cl(tk.checkout_url, 500) || null, ip: cl((req.headers['x-forwarded-for'] || '').split(',')[0].trim(), 60), user_agent: cl(req.headers['user-agent'], 400), lmc };

    const or = await sb('orders', { method: 'POST', body: JSON.stringify({ ...buyer, ...(regalo ? { regalo } : {}), ...(prof ? { email: buyer.email || prof.email, nombre: buyer.nombre || (prof.nombre + (prof.estudio ? ' (' + prof.estudio + ')' : '')), telefono: buyer.telefono || prof.telefono || '' } : {}), canal: prof ? 'profesional' : 'publico', tracking, ...(transf ? { medio_pago: 'transferencia', cuotas: 1, comision_real: 0 } : {}), envio: ENVIOS[envio], costo_envio: costoEnvio, total, bultos, cupon: cup ? cup.codigo : null, descuento: descuento || null, visitante: clean(body.visitante, 64) || null }) });
    if (!or.ok) throw new Error('orders ' + (await or.text()));
    const [order] = await or.json();
    const ir = await sb('order_items', { method: 'POST', body: JSON.stringify(items.map(i => ({ order_id: order.id, product_id: i.p.id, color: i.color, cantidad: i.q, precio: i.precio, precio_lista_momento: i.lista, regla: i.regla, sku: i.sku, promo: i.promo || null }))) });
    if (!ir.ok) throw new Error('items ' + (await ir.text()));
    if (cup) { try { await sb('rpc/cupon_usar', { method: 'POST', body: JSON.stringify({ p_codigo: cup.codigo }) }); } catch (e) {} }
    // La reserva arranca acá (pedido pendiente). Si otro cliente reservó lo mismo en el mismo instante, el stock queda negativo: el último se cae.
    const STK2 = Object.fromEntries((await (await sb('rpc/stock_calc', { method: 'POST', body: '{}' })).json()).map(x => [x.id, x]));
    const SV2 = skus.length ? Object.fromEntries((await (await sb('rpc/stock_variantes', { method: 'POST', body: '{}' })).json()).map(x => [x.sku, x])) : {};
    const pasado = items.find(i => (STK2[i.p.id] && STK2[i.p.id].disponible < 0) || (i.sku && SV2[i.sku] && SV2[i.sku].con_datos && SV2[i.sku].disponible < 0));
    if (pasado) {
      await sb('order_items?order_id=eq.' + order.id, { method: 'DELETE' }); await sb('orders?id=eq.' + order.id, { method: 'DELETE' });
      return res.status(409).json({ error: `Justo se reservó la última unidad de ${pasado.p.tipo} ${pasado.p.nombre}. Probá con otra cantidad o color.` });
    }

    // Transferencia: no pasa por Mercado Pago. Le damos los datos y lo confirmás en el panel cuando llega la plata.
    if (transf) {
      const [d] = await (await sb('cobro_transf?select=titular,cuit,banco,alias,cbu,horas&id=eq.1')).json();
      const datos = d || {};
      const its = items.map(i => ({ q: i.q, precio: i.precio, color: i.color, nombre: i.p.tipo + ' ' + i.p.nombre }));
      const caja = `<table style="font-size:14px;line-height:1.7">${[['Titular', datos.titular], ['CUIT', datos.cuit], ['Banco', datos.banco], ['Alias', datos.alias], ['CBU', datos.cbu]].filter(x => x[1]).map(([k, v]) => `<tr><td style="color:#77756F;padding-right:14px">${k}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</table>`;
      try {
        const vars = { nombre: buyer.nombre.split(' ')[0], pedido: order.id, total: ars(total), horas: datos.horas || 48, datos_transferencia: caja + `<p style="font-size:14px">En el concepto poné: <b>Pedido ${order.id}</b></p>`, detalle: tablaItems(its) };
        if (await plantilla('recibido_transf', vars)) await sendPlantilla('recibido_transf', buyer.email, vars);
        else await sendMail({ to: buyer.email, subject: `Tu pedido #${order.id} · datos para transferir`, html: layout(`¡Gracias, ${esc(buyer.nombre.split(' ')[0])}! Reservamos tu pedido`, `<p style="font-size:14px;line-height:1.6">Transferí <b>${ars(total)}</b> a esta cuenta dentro de las próximas <b>${datos.horas || 48} horas</b> y respondé este mail con el comprobante (o mandalo por WhatsApp). Cuando la veamos acreditada te confirmamos la compra.</p>${caja}<p style="font-size:14px">En el concepto poné: <b>Pedido ${order.id}</b></p>${tablaItems(its)}`) });
        await sendMail({ to: ADMIN_MAIL, subject: `Pedido #${order.id} por transferencia · ${ars(total)} (esperando el pago)`, html: layout(`Pedido #${order.id} por transferencia`, `<p style="font-size:14px">${esc(buyer.nombre)} · ${esc(buyer.email)} · ${esc(buyer.telefono)}<br>Cuando llegue la plata, marcalo como <b>Pagado</b> en el panel.</p>${tablaItems(its)}<p><a href="https://www.formaconceptba.com/admin">Abrir el panel</a></p>`) });
      } catch (e) { console.error('mail', e); }
      return res.status(200).json({ transfer: { order: order.id, total, ...datos } });
    }

    const [nom, ...ape] = (buyer.nombre || '').split(' ');
    // Procesador: Nave si está elegido en el panel (Reglas de precio y cuotas → Cobros y cuotas) y tiene las claves; si falla, Mercado Pago.
    if (CT.pago_proc === 'nave' && naveListo()) {
      try {
        const nv = await crearIntencion({ order, items, costoEnvio, envioTxt: ENVIOS[envio], buyer, total, callback: SITE + '/?pago=ok&o=' + order.id, horas: 48 });
        await sb('orders?id=eq.' + order.id, { method: 'PATCH', body: JSON.stringify({ mp_preference: 'nave:' + nv.id }) });
        return res.status(200).json({ url: nv.url, order: order.id, total });
      } catch (e) { console.error(e); if (!process.env.MP_ACCESS_TOKEN) return res.status(502).json({ error: 'No pudimos iniciar el pago. Probá de nuevo en un rato.' }); }
    }
    const mp = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.MP_ACCESS_TOKEN, 'Content-Type': 'application/json', 'X-Idempotency-Key': 'order-' + order.id },
      body: JSON.stringify({
        items: items.map(i => ({ id: i.p.id, title: `${i.p.tipo} ${i.p.nombre}${i.color ? ' · ' + i.color : ''}`, quantity: i.q, unit_price: i.precio, currency_id: 'ARS' })).concat(costoEnvio ? [{ id: 'envio', title: ENVIOS[envio], quantity: 1, unit_price: costoEnvio, currency_id: 'ARS' }] : []),
        ...(buyer.email ? { payer: { name: nom, surname: ape.join(' '), email: buyer.email, identification: { type: 'DNI', number: buyer.dni } } } : {}),
        external_reference: String(order.id),
        back_urls: { success: SITE + '/?pago=ok', pending: SITE + '/?pago=pendiente', failure: SITE + '/?pago=error' },
        auto_return: 'approved',
        notification_url: SITE + '/api/mp-webhook',
        payment_methods: { installments: Math.max(1, Math.min(12, ST.cuotas_max || 12)), default_installments: 1 },
        statement_descriptor: 'FORMA CONCEPT'
      })
    });
    const pref = await mp.json();
    if (!mp.ok) throw new Error('mp ' + JSON.stringify(pref));
    await sb('orders?id=eq.' + order.id, { method: 'PATCH', body: JSON.stringify({ mp_preference: pref.id }) });
    return res.status(200).json({ url: pref.init_point, order: order.id, total });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'No pudimos iniciar el pago. Probá de nuevo o escribinos por WhatsApp.' });
  }
}
