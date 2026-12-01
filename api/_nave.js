// Nave (Banco Galicia): crear la intención de pago y consultar un pago.
// Según la documentación oficial (portal de desarrolladores de Nave / Ranty, "Checkout · web propia").
// Variables de entorno (Vercel): NAVE_CLIENT_ID, NAVE_CLIENT_SECRET, NAVE_AUDIENCE, NAVE_POS_ID y NAVE_ENV ('prod'; si no, sandbox = pruebas).
// TODO pendientes (no resueltos a propósito):
//  - Certificado MiPyME y categoría de Del Gruppo en ARCA (8 o 18 días de acreditación; habilita Plan Simple).
//  - Tarjetas que acepta Nave online: Visa y Mastercard seguro; Amex y Naranja a verificar.
//  - Ingreso manual de tarjeta en producción: lo habilita el equipo de Fraude de Nave (formulario).
//  - Cuotas: la API no permite limitarlas por compra (6 cuotas solo desde $2.000.000): pedir a Nave cómo configurarlo.
//  - Política de contracargos de Nave. Retenciones de Ingresos Brutos.
//  - Confirmar en sandbox la forma exacta de transactions/products y dónde viene la comisión (etapa CLEARING).
const PROD = process.env.NAVE_ENV === 'prod';
const TOKEN_URL = PROD ? 'https://services.apinaranja.com/security-ms/api/security/auth0/b2b/m2msPrivate'
  : 'https://homoservices.apinaranja.com/security-ms/api/security/auth0/b2b/m2msPrivate';
const API = PROD ? 'https://api.ranty.io' : 'https://api-sandbox.ranty.io';

export const naveListo = () => !!(process.env.NAVE_CLIENT_ID && process.env.NAVE_CLIENT_SECRET && process.env.NAVE_AUDIENCE && process.env.NAVE_POS_ID);
export const naveModo = () => (naveListo() ? (PROD ? 'produccion' : 'pruebas') : 'sin claves');

let TK = null;
async function token() {
  if (TK && TK.exp > Date.now() + 60000) return TK.t;
  const r = await fetch(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: process.env.NAVE_CLIENT_ID, client_secret: process.env.NAVE_CLIENT_SECRET, audience: process.env.NAVE_AUDIENCE }) });
  if (!r.ok) throw new Error('Nave: no se pudo obtener el token (' + r.status + ')');
  const j = await r.json();
  TK = { t: j.access_token, exp: Date.now() + (+j.expires_in || 3600) * 1000 };
  return TK.t;
}
// la doc recomienda reintentar si falla
async function api(path, opts = {}) {
  let r;
  for (let k = 0; k < 3; k++) {
    r = await fetch(API + path, { ...opts, headers: { Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    if (r.status < 500) return r;
    await new Promise(s => setTimeout(s, 400 * (k + 1)));
  }
  return r;
}
const dos = v => (Math.round(+v * 100) / 100).toFixed(2);

// Intención de pago: devuelve { id, url } (url = checkout_url, adonde se manda al cliente).
export async function crearIntencion({ order, items, costoEnvio, envioTxt, buyer, total, callback, horas }) {
  const products = items.map(i => ({ name: `${i.p.tipo} ${i.p.nombre}${i.color ? ' · ' + i.color : ''}`.slice(0, 120), quantity: i.q, unit_price: { currency: 'ARS', value: dos(i.precio) } }))
    .concat(costoEnvio ? [{ name: envioTxt || 'Envío', quantity: 1, unit_price: { currency: 'ARS', value: dos(costoEnvio) } }] : []);
  const body = {
    external_payment_id: String(order.id),
    seller: { pos_id: process.env.NAVE_POS_ID },
    transactions: [{ amount: { currency: 'ARS', value: dos(total) }, products }],
    buyer: { user_email: buyer.email || undefined, name: buyer.nombre || undefined, doc_type: buyer.dni ? 'DNI' : undefined, doc_number: buyer.dni || undefined, phone: buyer.telefono || undefined },
    additional_info: { callback_url: callback },
    duration_time: Math.round((+horas || 48) * 3600)
  };
  const r = await api('/integrations/payment_requests/ecommerce', { method: 'POST', body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.checkout_url) throw new Error('Nave: no se pudo crear el pago (' + r.status + ') ' + JSON.stringify(j).slice(0, 300));
  return { id: j.id, url: j.checkout_url };
}

export async function consultarPago(id) {
  const r = await api('/integrations/payments/' + encodeURIComponent(id));
  if (!r.ok) return null;
  return r.json();
}

// Tarifas de Nave (01/12/2026), % sobre lo cobrado + IVA. Se usan para estimar la comisión hasta que Nave informe la real (etapa CLEARING).
const TASA = { account_money: 0.008, debit_card: 0.008, credit_card: 0.018, c3: 0.0756, c6: 0.117 };

// Pasa el pago de Nave a lo mismo que guardamos de Mercado Pago (así el panel no cambia).
export function normalizar(pay) {
  const pm = pay.payment_method || {}, plan = pm.installment_plan || {}, cuotas = +plan.installments || 1;
  const medio = pm.card_type === 'CREDIT' ? 'credit_card' : pm.card_type === 'DEBIT' ? 'debit_card' : 'account_money';
  const monto = +((pay.amount && pay.amount.value) || (pay.transactions && pay.transactions[0] && pay.transactions[0].amount && pay.transactions[0].amount.value) || pay.gross_amount || 0) || null;
  const clr = (pay.lifecycle || []).find(x => x.stage === 'CLEARING' || x.name === 'CLEARING') || null;
  const comReal = clr && clr.commission && (+clr.commission.adjusted_commission_amount || (clr.commission.commissions || []).reduce((a, c) => a + (+c.commission || 0), 0)) || null;
  const tasa = medio === 'credit_card' ? (cuotas >= 6 ? TASA.c6 : cuotas >= 3 ? TASA.c3 : TASA.credit_card) : TASA[medio];
  const est = monto ? Math.round(monto * tasa * 1.21 * 100) / 100 : null;
  return { estado: pay.status, monto, external: pay.external_payment_id || null, medio_pago: medio, cuotas,
    comision_real: comReal ? Math.round(comReal * 1.21 * 100) / 100 : est, comision_estimada: !comReal, acreditacion: clr && clr.settlement_date || null };
}
