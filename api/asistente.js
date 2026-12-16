// POST /api/asistente {q, h:[{q,a}], pantalla}  (sólo admin) → {respuesta}
// GET  /api/asistente?estado=1 → {activo}
// Asistente del panel: explica cómo se usa cada pantalla y responde con los datos actuales del negocio.
import Anthropic from '@anthropic-ai/sdk';
import { sb, entornoActual, tieneClave } from './_arca.js';
import { MANUAL } from './_manual.js';
const SBU = 'https://znzbwtewxpcpqtmjbmdw.supabase.co';
const PUB = 'sb_publishable_DRouvIiAf-Vj354iZnNx5Q_XoOt3akE';
const ars = n => '$' + Math.round(+n || 0).toLocaleString('es-AR');

async function esAdmin(req) {
  const auth = String(req.headers.authorization || '');
  if (!auth) return false;
  const r = await fetch(SBU + '/rest/v1/rpc/is_admin', { method: 'POST', headers: { apikey: PUB, Authorization: auth, 'Content-Type': 'application/json' }, body: '{}' });
  return r.ok && (await r.json()) === true;
}
const j = async p => { try { const r = await sb(p); return r.ok ? await r.json() : []; } catch (e) { return []; } };

/* foto del momento: lo justo para responder "¿qué tengo pendiente?" o "¿cuánto vendí?" */
async function situacion() {
  const desde = new Date(Date.now() - 60 * 864e5).toISOString();
  const [os, fs, ped, its, ms, pr, cf] = await Promise.all([
    j(`orders?select=id,estado,total,medio_pago,created_at,nombre&created_at=gte.${encodeURIComponent(desde)}&order=id.desc&limit=200`),
    j('facturas?select=order_id,tipo,estado,error,entorno&estado=in.(pendiente,error,procesando)'),
    j('eco_pedidos?select=id,nombre,proveedor,estado,created_at'),
    j('eco_items?select=pedido_id,codigo,cant'),
    j('master_productos?select=codigo,proveedor,archivado&limit=5000'),
    j('products?select=id,tipo,nombre,activo'),
    j('config_tienda?select=key,value&key=like.fact_*'),
  ]);
  const porEstado = {}; os.forEach(o => { porEstado[o.estado] = (porEstado[o.estado] || 0) + 1; });
  const pagos = os.filter(o => ['pagado', 'en_camino', 'entregado'].includes(o.estado));
  const C = Object.fromEntries(cf.map(x => [x.key, x.value]));
  return [
    `Hoy: ${new Date().toLocaleDateString('es-AR')}.`,
    `Pedidos últimos 60 días por estado: ${JSON.stringify(porEstado)}. Vendido (pagados/en camino/entregados): ${ars(pagos.reduce((a, o) => a + (+o.total || 0), 0))} en ${pagos.length} pedidos. Últimos: ${os.slice(0, 8).map(o => `#${o.id} ${o.estado} ${ars(o.total)}`).join(', ')}.`,
    `Facturación ARCA: ${entornoActual() === 'prod' ? 'producción (emite de verdad)' : 'modo prueba (no emite real)'}; clave prueba ${tieneClave('homo') ? 'cargada' : 'falta'}, clave producción ${tieneClave('prod') ? 'cargada' : 'falta'}. Facturas sin CAE: ${fs.map(f => `pedido #${f.order_id} ${f.tipo} ${f.estado}${f.error ? ' (' + String(f.error).slice(0, 80) + ')' : ''}`).join('; ') || 'ninguna'}. Datos de factura: domicilio ${C.fact_domicilio ? 'cargado' : 'FALTA'}, IIBB ${C.fact_iibb ? 'cargado' : 'FALTA'}, inicio de actividades ${C.fact_inicio ? 'cargado' : 'FALTA'}.`,
    `Contenedores: ${ped.map(p => `${p.nombre} (${p.proveedor || 's/prov'}, ${p.estado}, ${its.filter(i => i.pedido_id === p.id).length} productos, ${its.filter(i => i.pedido_id === p.id).reduce((a, i) => a + (+i.cant || 0), 0)} unidades)`).join('; ') || 'ninguno'}.`,
    `Maestro: ${ms.filter(m => !m.archivado).length} productos activos de ${new Set(ms.map(m => m.proveedor)).size} proveedores. Tienda: ${pr.filter(p => p.activo).length} productos publicados de ${pr.length}.`,
  ].join('\n');
}

/* ---------- Leer documentos (cotizaciones, proformas, facturas) y devolver los datos en JSON ---------- */
const FALTAN = '"faltan": lista en español de los datos importantes que NO están en el documento o no se leen bien (vacía si está todo)';
const LEER = {
  deposito: `Es la cotización o propuesta de un depósito / operador logístico de Argentina. Devolvé {"empresa":"","fecha":"AAAA-MM-DD o null","tarifas":{"lmcRetiroPuerto":null,"lmcVacio":null,"lmcDescarga":null,"lmcPosDia":null,"lmcPosLargaDia":null,"lmcPalletM3":null,"lmcPrep":null,"lmcEnvioM3":null,"lmcEnvioMin":null,"lmcReingreso":null,"lmcReacond":null,"lmcDescarte":null},"otros":[{"concepto":"","valor":0,"unidad":""}],"notas":"",${FALTAN}}.
Claves: lmcRetiroPuerto = retiro del contenedor en puerto y traslado; lmcVacio = devolución del contenedor vacío; lmcDescarga = descarga/desconsolidación, control y etiquetado; lmcPosDia = posición de pallet estándar por día; lmcPosLargaDia = posición larga/especial por día; lmcPalletM3 = m³ útiles de una posición; lmcPrep = preparación/picking por pedido; lmcEnvioM3 = envío o distribución por m³; lmcEnvioMin = mínimo por entrega; lmcReingreso, lmcReacond, lmcDescarte = devoluciones por unidad. Si cobra por mes, pasalo a día dividiendo por 30. Todo en pesos argentinos SIN IVA, como número sin separadores. Lo que no encaje, va en "otros".`,
  gasto: `Es una factura, ticket o comprobante de un gasto de una empresa argentina. Devolvé {"proveedor":"","cuit":"","comprobante":"Factura A/B/C, ticket, etc.","numero":"","fecha":"AAAA-MM-DD","neto":0,"iva":0,"percepciones":0,"total":0,"concepto":"qué se pagó, en pocas palabras","categoria":"una de la lista","mensual":false,${FALTAN}}. Montos en pesos, número sin separadores. "mensual" = true si es un servicio que se paga todos los meses (alquiler, abono, sueldo, contador).`,
  cotizacion: `Es la cotización o lista de precios de un proveedor de muebles (muchas veces de China). Devolvé {"proveedor":"","moneda":"USD","productos":[{"codigo":"código o modelo del proveedor","descripcion":"","material":"","terminacion":"color o terminación","medidas":"medidas del producto","precio":0,"precio_por":"pieza o caja","piezas_por_caja":null,"cbm_por_pieza":null,"medidas_caja":"medidas de la caja en cm","peso_caja_kg":null,"moq":null,"packing":"","notas":""}],${FALTAN}}. Una fila por producto. Si el m³ viene por caja, dividilo por las piezas de la caja para cbm_por_pieza. Números sin separadores.`,
  despachante: `Es la respuesta de un despachante de aduana argentino con la clasificación arancelaria de muebles importados (mail, tabla, Excel o PDF). Devolvé {"despachante":"","fecha":"AAAA-MM-DD o null","items":[{"codigo":"código del producto (nuestro o del proveedor) si aparece, o null","descripcion":"cómo lo nombra","ncm":"posición NCM con puntos, ej 9401.61.00","die":número en % (ej 18),"te":tasa de estadística en % (ej 3),"nota":"licencias, intervenciones, valores criterio o aclaraciones"}],"generales":{"die":null,"te":null,"iva":null,"iva_adic":null,"ganancias":null,"iibb":null},"notas":""}. Los porcentajes como número (18, no 0.18). Si un % vale para todos, ponelo en generales.`,
  factura_imp: `Es una factura, liquidación o comprobante de un gasto de IMPORTACIÓN de un contenedor de muebles a Argentina (agente de carga, naviera, seguro, despachante, liquidación de aduana / OM / SIM, terminal, depósito fiscal, transporte, agente de compra). Devolvé {"emisor":"","cuit":"","tipo":"factura, liquidación de aduana, nota de débito, etc.","numero":"","fecha":"AAAA-MM-DD o null","tc":tipo de cambio ARS por USD si figura en el documento o null,"lineas":[{"detalle":"cómo lo dice el papel","k":"una clave de la lista","monto":número SIN IVA,"moneda":"USD o ARS"}],"items":[{"codigo":"código del producto si aparece o null","descripcion":"","ncm":"","die":% derecho de importación como número (ej 18) o null,"te":% tasa de estadística o null}],"total":número,"notas":"",${FALTAN}}.
Claves de "k": flete = flete internacional y gastos en origen (BL, THC de origen, consolidación); seguro = seguro de la carga; despacho = gastos en Argentina del despacho y el puerto (terminal, THC destino, gate, verificación, inspección, desconsolidación, gastos documentales, agente de carga en destino, transporte puerto→depósito, descarga); honorarios = honorarios del despachante; fiscal = depósito fiscal o almacenaje; arancel = derecho de importación + tasa de estadística (lo que se paga a la aduana como costo); iva = IVA y percepción de IVA (IVA adicional) cobrados en la aduana; percep = percepción de Ganancias y de Ingresos Brutos de la aduana; comCompra = comisión del agente de compra; fob = pago de la mercadería al proveedor; otros = cualquier otro costo de traer el contenedor (gastos bancarios, multas, fletes extra). En facturas de servicios (despachante, agente de carga, terminal) poné el monto SIN el IVA de la factura (ese IVA no va). Una línea por concepto; si hay varios del mismo concepto, podés sumarlos. Si la liquidación de aduana muestra el derecho y la tasa por ítem, completá "items". Números sin separadores.`,
  proforma: `Es una proforma (PI) u orden de compra de un proveedor de muebles. Devolvé {"proveedor":"","numero":"","fecha":"AAAA-MM-DD o null","productos":[{"codigo":"código del proveedor o SKU","descripcion":"","terminacion":"color","cantidad":0,"precio":0,"piezas_por_caja":null,"cbm_por_pieza":null,"cbm_total":null,"medidas_caja":"","notas":""}],"otros_cargos":[{"concepto":"","valor":0}],${FALTAN}}. Una fila por línea. Precios en USD. Cargos sin código (flete interno, etc.) van en "otros_cargos". Números sin separadores.`,
};
async function leerDoc(body) {
  const L = body.leer || {}, tipo = LEER[L.tipo] ? L.tipo : null;
  if (!tipo) return { error: 'Tipo de documento desconocido.' };
  const partes = [];
  if (L.base64 && /^application\/pdf$/.test(L.mime)) partes.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: L.base64 } });
  else if (L.base64 && /^image\/(png|jpe?g|webp|gif)$/.test(L.mime)) partes.push({ type: 'image', source: { type: 'base64', media_type: L.mime === 'image/jpg' ? 'image/jpeg' : L.mime, data: L.base64 } });
  else if (L.texto) partes.push({ type: 'text', text: 'Contenido del archivo "' + String(L.nombre || '').slice(0, 80) + '" (planilla pasada a texto):\n' + String(L.texto).slice(0, 120000) });
  else return { error: 'No llegó el archivo.' };
  partes.push({ type: 'text', text: LEER[tipo] + (L.extra ? '\nDatos útiles: ' + String(L.extra).slice(0, 800) : '') + '\nRespondé SOLO con el objeto JSON, sin texto antes ni después. No inventes datos: si algo no está, null y agregalo a "faltan".' });
  const client = new Anthropic();
  const r = await client.messages.create({ model: 'claude-opus-5-5', max_tokens: 16000, messages: [{ role: 'user', content: partes }] });
  const t = r.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
  const m = t.match(/\{[\s\S]*\}/);
  try { return { datos: JSON.parse(m ? m[0] : t) }; } catch (e) { return { error: 'La IA no devolvió datos legibles. Probá con un archivo más claro.' }; }
}

/* ---------- Análisis con IA: precios, cuotas y anuncios, con los números del momento ---------- */
const ANALISTA = `Sos el analista comercial de FORMA Concept, tienda online de muebles importados y nacionales en Buenos Aires (Argentina, precios en pesos con IVA).
Te paso los números del momento: por producto (precio, mínimo sin pérdida, ganancia limpia por unidad según cómo paga el cliente, ventas, visitas, carritos, stock, cambios de precio recientes), cómo pagan los clientes, y los anuncios por campaña.
Decidí con criterio de dueño y sin inventar datos:
1) PRECIOS: a qué productos conviene subirles el precio (mucha demanda, buena conversión de visitas a ventas, poco stock, se siguió vendiendo después de subas anteriores), cuáles mantener, y cuáles bajar o "empujar" con promo o anuncios (muchas visitas y pocas ventas, stock parado, margen alto que da para bajar). Sugerí un % concreto y moderado (normalmente entre 3% y 12%). Nunca sugieras un precio por debajo del mínimo sin pérdida.
2) CUOTAS: por producto, si conviene ofrecer 6 cuotas sin interés o quedarse en 3. Conviene 6 si después de pagar el costo de las 6 cuotas sigue ganando bien y es un producto caro, donde la cuota más baja ayuda a vender. No conviene si el margen en 6 cuotas queda flojo o negativo.
3) ANUNCIOS: por campaña, si escalar, mantener, ajustar o apagar. Mirá el ROAS, pero sobre todo si la campaña deja plata después de costos (ganancia menos gasto). Explicá el ROAS de equilibrio cuando sirva.
Si hay pocos datos (pocas ventas o pocos días), decilo claro y bajá la confianza; no recomiendes cambios fuertes con 1 o 2 ventas.
Los datos que vienen en "datos_apagados" el dueño no quiere que los uses: no los menciones ni los pidas.
El "por_que" tiene que ser MUY corto (máximo 15 palabras), con el dato que decide (ej.: "12 carritos y 0 ventas; margen 38%, da para una promo"). En cuotas, decí si lo que queda en 6 cuotas es bueno comparado con el margen habitual.
Escribí en español rioplatense, simple y sin jerga (si usás un término, explicalo corto).
Devolvé SOLO un JSON: {"resumen":["3 a 5 frases cortas con lo más importante"],"precios":[{"id":"","nombre":"","accion":"subir|mantener|bajar|empujar","pct":0,"confianza":"alta|media|baja","por_que":"una frase"}],"cuotas":[{"id":"","nombre":"","seis":"si|no","por_que":"una frase"}],"anuncios":[{"campania":"","accion":"escalar|mantener|ajustar|apagar","por_que":"una frase"}],"faltan":["datos que mejorarían el análisis"]}. En precios y cuotas poné sólo los productos donde tengas algo para decir (máximo 25 en cada uno), primero los más importantes.`;
async function analizar(d) {
  const pedido = { model: 'claude-opus-5-5', max_tokens: 8000, output_config: { effort: 'low' }, system: ANALISTA, messages: [{ role: 'user', content: 'NÚMEROS DEL MOMENTO (JSON):\n' + JSON.stringify(d).slice(0, 120000) }] };
  const client = new Anthropic();
  let r;
  try { r = await client.beta.messages.create({ ...pedido, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }); }
  catch (e) { if (!(e instanceof Anthropic.BadRequestError)) throw e; r = await client.messages.create(pedido); }
  if (r.stop_reason === 'refusal') return { error: 'La IA no pudo hacer este análisis.' };
  const t = r.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
  const m = t.match(/\{[\s\S]*\}/);
  try { return { analisis: JSON.parse(m ? m[0] : t) }; } catch (e) { return { error: 'La IA no devolvió el análisis completo. Probá de nuevo.' }; }
}

const REGLAS = `Sos el asistente interno del panel de administración de FORMA Concept (tienda online de muebles importados y nacionales, Buenos Aires). Ayudás a Franco y a cualquier persona nueva del equipo a usar el panel y a resolver temas administrativos.
Respondé en español rioplatense, claro y sin jerga; si usás un término técnico, explicalo. Cuando te pregunten cómo hacer algo, dalo en pasos numerados cortos, nombrando la pantalla exacta del menú (por ejemplo "Importación → Contenedores"). Sé breve.
Usá el manual y la situación actual de abajo. Si algo no está, decilo y sugerí a quién o dónde consultar; no inventes datos, números ni pantallas.
No des asesoramiento contable, legal ni impositivo definitivo: explicá lo general y sugerí confirmarlo con el contador.`;

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') return res.status(200).json({ activo: !!process.env.ANTHROPIC_API_KEY });
    if (!(await esAdmin(req))) return res.status(403).json({ error: 'No autorizado' });
    if (!process.env.ANTHROPIC_API_KEY) return res.status(200).json({ respuesta: 'Todavía no está cargada la clave ANTHROPIC_API_KEY en Vercel, así que no puedo responder. Los pasos están en Configuración → Conexiones.', error: 'Falta conectar la IA: los pasos están en Configuración → Conexiones.' });
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    if (body.leer) return res.status(200).json(await leerDoc(body));
    if (body.analisis) return res.status(200).json(await analizar(body.analisis));
    const q = String(body.q || '').trim().slice(0, 1000);
    if (q.length < 2) return res.status(400).json({ error: 'Escribí tu pregunta.' });
    const hist = (Array.isArray(body.h) ? body.h : []).slice(-6).flatMap(x => [
      { role: 'user', content: String(x.q || '').slice(0, 1000) }, { role: 'assistant', content: String(x.a || '').slice(0, 3000) }]).filter(m => m.content);
    const sit = await situacion();
    const pedido = {
      model: 'claude-opus-5-5',
      max_tokens: 4000,
      output_config: { effort: 'low' },
      system: [
        { type: 'text', text: REGLAS + '\n\nMANUAL DEL PANEL:\n' + MANUAL, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: 'SITUACIÓN ACTUAL:\n' + sit + (body.datos ? '\nNÚMEROS DE ESTA PANTALLA, PARA LAS FECHAS QUE ELIGIÓ (JSON; montos en pesos):\n' + JSON.stringify(body.datos).slice(0, 90000) : '') + (body.pantalla ? `\nLa persona está mirando la pantalla "${String(body.pantalla).slice(0, 40)}".` : '') },
      ],
      messages: [...hist, { role: 'user', content: q }],
    };
    const client = new Anthropic();
    let r;
    try { r = await client.beta.messages.create({ ...pedido, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }); }
    catch (e) { if (!(e instanceof Anthropic.BadRequestError)) throw e; r = await client.messages.create(pedido); }
    if (r.stop_reason === 'refusal') return res.status(200).json({ respuesta: 'Eso no lo puedo responder.' });
    return res.status(200).json({ respuesta: r.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim() });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'No pude responder ahora: ' + String(e.message || e).slice(0, 200) });
  }
}
