/* ---------- Cierre del mes para la contadora (Ventas → Cierre para la contadora) ----------
   Del Gruppo S.R.L.: Responsable Inscripto, IIBB Convenio Multilateral, importadora. Ejercicio 1/8 al 31/7.
   · Genera un Excel (una hoja por bloque) y un ZIP con los PDF, los guarda en la carpeta privada "cierres" y deja el cierre en borrador.
   · Se genera solo a partir del día 3 del mes siguiente (la primera vez que alguien abre el panel), si el interruptor está prendido.
   · "Enviar por WhatsApp" abre WhatsApp con los links de descarga (valen 7 días) y marca el cierre como enviado.
   · Pestañas: Cierres · Cobros (importar liquidaciones de Nave y Mercado Pago y cruzarlas con los pedidos) · Importaciones (despachos y pagos al exterior).
   Tablas: cierres, cobros, aduana_despachos, pagos_exterior, gastos (con datos de factura). Migración supabase/2026-12-16_cierre.sql. */
window.PROVS=['CABA','Buenos Aires','Catamarca','Chaco','Chubut','Córdoba','Corrientes','Entre Ríos','Formosa','Jujuy','La Pampa','La Rioja','Mendoza','Misiones','Neuquén','Río Negro','Salta','San Juan','San Luis','Santa Cruz','Santa Fe','Santiago del Estero','Tierra del Fuego','Tucumán'];
(function(){
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const mesTxt=m=>MESES[+m.slice(5,7)-1]+' '+m.slice(0,4);
const fin=m=>{const d=new Date(+m.slice(0,4),+m.slice(5,7),0);return m+'-'+String(d.getDate()).padStart(2,'0')};
const ejIni=m=>{const y=+m.slice(0,4),mm=+m.slice(5,7);return (mm>=8?y:y-1)+'-08-01'};
const mesAnt=()=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);return d.toISOString().slice(0,7)};
const dmy=s=>{if(!s)return '';const t=String(s);if(/^\d{8}$/.test(t))return t.slice(6,8)+'/'+t.slice(4,6)+'/'+t.slice(0,4);const d=t.slice(0,10).split('-');return d.length===3?d[2]+'/'+d[1]+'/'+d[0]:t};
const iso8=s=>{const t=String(s||'');return /^\d{8}$/.test(t)?t.slice(0,4)+'-'+t.slice(4,6)+'-'+t.slice(6,8):t.slice(0,10)};
const r2=v=>Math.round((+v||0)*100)/100;
const Q=t=>`<i class="qm" tabindex="0" data-tip="${esc(t)}">?</i>`;
let VISTA='cierres',CFG={};
const cfg=async()=>{const {data}=await sb.from('config_tienda').select('key,value').in('key',['cierre_auto','cierre_whatsapp']);CFG=Object.fromEntries((data||[]).map(x=>[x.key,x.value]));return CFG};
const setCfg=async(k,v)=>{CFG[k]=v;await sb.from('config_tienda').upsert({key:k,value:String(v)})};
const lib=(src,g)=>window[g]?Promise.resolve(window[g]):new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=()=>ok(window[g]);s.onerror=no;document.head.appendChild(s)});
const XL=()=>window.XLSX&&window.XLSX.style_version?Promise.resolve(window.XLSX):new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js';s.onload=()=>ok(window.XLSX);s.onerror=no;document.head.appendChild(s)});
const ZP=()=>lib('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js','JSZip');
const condIVA=t=>/A/.test(t||'')?'Responsable Inscripto':'Consumidor Final';
const medioCobro=o=>/^nave:/.test(o.mp_payment||'')?'Nave':/transf/i.test(o.medio_pago||'')?'Transferencia':o.mp_payment?'Mercado Pago':(o.medio_pago||'');
const canalTxt=c=>c==='profesional'?'Profesionales':c==='may'||c==='mayorista'?'Mayoristas':'Web';

/* ---------- juntar los datos del mes (y del ejercicio, para el acumulado) ---------- */
async function datos(mes){const d0=mes+'-01',d1=fin(mes),e0=ejIni(mes);
  const q=async(p)=>{const {data,error}=await p;if(error){console.warn(error);return []}return data||[]};
  const [fac,ords,cob,gas,adu,pex,mov,caj,vars,peds]=await Promise.all([
    q(sb.from('facturas').select('*').not('cae','is',null)),
    q(sb.from('orders').select('id,created_at,estado,nombre,dni,canal,medio_pago,cuotas,comision_real,mp_payment,total,provincia,provincia_entrega,cp,envio').gte('created_at',e0).lte('created_at',d1+'T23:59:59')),
    q(sb.from('cobros').select('*').gte('fecha',e0).lte('fecha',d1)),
    q(sb.from('gastos').select('*')),
    q(sb.from('aduana_despachos').select('*').gte('fecha',e0).lte('fecha',d1)),
    q(sb.from('pagos_exterior').select('*').gte('fecha',e0).lte('fecha',d1)),
    q(sb.from('stock_mov').select('sku_caja,piezas,motivo,fecha').lte('fecha',d1+'T23:59:59').limit(50000)),
    q(sb.from('cajas').select('sku_caja,sku')),q(sb.from('variantes').select('sku,codigo_master,descripcion,color')),q(sb.from('eco_pedidos').select('id,nombre'))]);
  const O=Object.fromEntries(ords.map(o=>[o.id,o])),PED=Object.fromEntries(peds.map(p=>[p.id,p.nombre]));
  const enMes=f=>f>=d0&&f<=d1,enEj=f=>f>=e0&&f<=d1;
  /* 1 ventas */
  const F=fac.filter(f=>f.entorno!=='homo'&&f.estado!=='anulada').map(f=>{const o=O[f.order_id]||{},nc=/NC/.test(f.tipo||''),s=nc?-1:1,fe=iso8(f.cbte_fch||f.emitida_at||f.created_at);
    return {fe,fecha:dmy(fe),tipo:f.tipo,pv:f.pto_vta,num:f.numero,cae:f.cae,cli:o.nombre||'',doc:f.doc_nro||o.dni||'',cond:condIVA(f.tipo),neto:s*r2(f.neto),iva:s*r2(f.iva),total:s*r2(f.total),ped:f.order_id,canal:canalTxt(o.canal),medio:medioCobro(o),prov:o.provincia||'',provE:o.provincia_entrega||'',alic:f.neto?Math.round(f.iva/f.neto*1000)/10:21}});
  const Fm=F.filter(x=>enMes(x.fe)),Fe=F.filter(x=>enEj(x.fe));
  /* 2 cobros: lo importado de las liquidaciones manda; si un pedido pagado no tiene renglón, se arma con lo que guardó el panel */
  const conCob=new Set(cob.map(c=>c.order_id).filter(Boolean));
  const der=ords.filter(o=>['pagado','en_camino','entregado'].includes(o.estado)&&!conCob.has(o.id)).map(o=>{const com=+o.comision_real||0,tr=medioCobro(o)==='Transferencia';return {fecha:o.created_at.slice(0,10),order_id:o.id,medio:medioCobro(o),cuotas:o.cuotas||1,bruto:+o.total,comision:tr?0:r2(com/1.21),iva_comision:tr?0:r2(com-com/1.21),costo_cuotas:0,ret_iibb:0,ret_iva:0,ret_gan:0,neto:r2(+o.total-(tr?0:com)),fecha_acred:null,cruza:true,origen:'panel (estimado hasta importar la liquidación)'}});
  const C=[...cob,...der];const Cm=C.filter(c=>enMes(c.fecha||'')),Ce=C.filter(c=>enEj(c.fecha||''));
  /* 3 compras y gastos (los fijos cuentan en cada mes que están vigentes) */
  const gMes=(g,a,b)=>g.tipo==='unico'?(g.fecha>=a&&g.fecha<=b):(g.desde||'0')<=b&&(!g.hasta||g.hasta>=a);
  const Gm=gas.filter(g=>gMes(g,d0,d1));
  const Ge=[];for(let m=e0.slice(0,7);m<=mes;m=new Date(+m.slice(0,4),+m.slice(5,7),1).toISOString().slice(0,7))gas.filter(g=>gMes(g,m+'-01',fin(m))).forEach(g=>Ge.push(g));
  /* 4 importaciones */
  const Am=adu.filter(a=>enMes(a.fecha||'')),Pm=pex.filter(p=>enMes(p.fecha||''));
  /* 5 stock por SKU, en piezas, valorizado al costo puesto en depósito */
  const SK=Object.fromEntries(caj.map(c=>[c.sku_caja,c.sku])),V=Object.fromEntries(vars.map(v=>[v.sku,v]));
  try{if(typeof ecoLoad==='function'){await ecoLoad();ECOC=ecoCostos()}}catch(e){}
  if(typeof prods!=='undefined'&&!prods.length&&typeof loadProds==='function')await loadProds();
  const S={};mov.forEach(m=>{const sku=SK[m.sku_caja]||m.sku_caja,x=S[sku]||(S[sku]={sku,ini:0,ing:0,ven:0,dev:0,aj:0}),n=+m.piezas||0,f=String(m.fecha||'').slice(0,10);
    if(f<d0){x.ini+=n;return}if(/ingreso|importacion/.test(m.motivo)&&n>0)x.ing+=n;else if(m.motivo==='venta')x.ven+=n;else if(/devol/.test(m.motivo))x.dev+=n;else x.aj+=n});
  const St=Object.values(S).map(x=>{const v=V[x.sku]||{},cod=v.codigo_master,m=cod&&typeof byCod==='function'?byCod(cod):null,cu=cod&&typeof cuR==='function'?cuR(cod):null,cp=cu!=null?cu/((m&&+m.piezas_por_caja)||1):null,fi=x.ini+x.ing+x.ven+x.dev+x.aj;
    return {...x,fin:fi,desc:[v.descripcion,v.color].filter(Boolean).join(' · '),cu:cp!=null?r2(cp):null,val:cp!=null?r2(cp*fi):null}}).sort((a,b)=>a.sku.localeCompare(b.sku));
  return {mes,d0,d1,e0,Fm,Fe,Cm,Ce,Gm,Ge,Am,Ae:adu,Pm,PED,St}}

/* ---------- lo que falta adjuntar ---------- */
const FIJOS=[['banco','Extracto del banco del mes'],['nave','Resumen de liquidaciones de Nave'],['mp','Resumen de liquidaciones de Mercado Pago'],['ret','Certificados de retención y percepción'],['otras','Facturas que no pasaron por el panel']];
/* se tilda solo lo que el panel puede comprobar: liquidaciones importadas del mes, PDF ya cargados, cobros que ya cruzan; el resto lo tildás vos */
function faltan(D,prev){const P=Object.fromEntries((prev||[]).map(x=>[x.k,x]));
  const imp=m=>D.Cm.some(c=>c.origen==='import'&&c.medio===m),vende=m=>D.Fm.some(f=>f.medio===m)||D.Cm.some(c=>c.medio===m);
  const AUTO={nave:imp('Nave')?'importado en Cobros':!vende('Nave')?'no hubo cobros con Nave':null,mp:imp('Mercado Pago')?'importado en Cobros':!vende('Mercado Pago')?'no hubo cobros con Mercado Pago':null,
    otras:D.Gm.length&&D.Gm.every(g=>g.pdf_path)?null:null};
  const L=FIJOS.map(([k,t])=>({k,t:t+(AUTO[k]?' — ✓ '+AUTO[k]:''),ok:!!(AUTO[k]||(P[k]&&P[k].ok)),auto:!!AUTO[k],path:P[k]&&P[k].path||null}));
  D.Gm.filter(g=>!g.pdf_path).forEach(g=>{const k='g'+g.id;L.push({k,t:`PDF de la factura: ${g.proveedor||g.descripcion||g.categoria} (${ars(g.monto)})`,ok:!!(P[k]&&P[k].ok),path:P[k]&&P[k].path||null})});
  D.Am.filter(a=>!(a.pdfs||[]).length).forEach(a=>{const k='a'+a.id;L.push({k,t:`Despacho ${a.numero||''} y facturas comerciales en PDF`,ok:!!(P[k]&&P[k].ok),path:P[k]&&P[k].path||null})});
  D.Cm.filter(c=>c.cruza===false).forEach(c=>{const k='c'+(c.id||c.ref);L.push({k,t:`Cobro de ${c.medio} por ${ars(c.bruto)} del ${dmy(c.fecha)} que no cruza con ningún pedido`,ok:!!(P[k]&&P[k].ok),path:null})});
  return L}

/* ---------- Excel ---------- */
/* estilos del Excel (librería xlsx-js-style): colores FORMA, formato de dinero y anchos prolijos de entrada */
const XC={ink:'141414',bor:'6E1F2B',soft:'77756F',line:'DDDBD6',zeb:'F7F7F5',tot:'ECECEA',sec:'F4ECEE',ok:'2E7D32',no:'B3261E'};
const FM={m:'"$ "#,##0.00;[Red]-"$ "#,##0.00',u:'"US$ "#,##0.00',n:'#,##0.00',i:'#,##0;[Red]-#,##0'};
const bdr=c=>({style:'thin',color:{rgb:c}});
const fnt=(o={})=>({name:'Calibri',sz:10,color:{rgb:XC.ink},...o});
/* R: filas {k,r,f} — k: tit, subt, cab, dat, zeb, tot, sec, sub, nota, vac o '' (vacía) */
function pintar(X,ws,R,n,fmt){const M=ws['!merges']=ws['!merges']||[],H=ws['!rows']=[];
  R.forEach((x,i)=>{const f=x.f||fmt,una=['tit','subt','sec','nota','vac'].includes(x.k);if(una&&n>1)M.push({s:{r:i,c:0},e:{r:i,c:n-1}});
    if(x.k==='tit')H[i]={hpt:28};else if(x.k==='cab')H[i]={hpt:34};else if(x.k==='sec')H[i]={hpt:22};else if(x.k)H[i]={hpt:17};
    for(let c=0;c<n;c++){const a=X.utils.encode_cell({r:i,c});let cl=ws[a];if(!cl){if(!x.k)continue;cl=ws[a]={t:'s',v:''}}
      const num=cl.t==='n',ft=f[c]||'t',s={font:fnt(),alignment:{vertical:'center',horizontal:num?'right':ft==='d'?'center':'left'}};
      if(num&&FM[ft]){s.numFmt=FM[ft];cl.z=FM[ft]}
      if(una||(c===0&&(x.k==='tot'||x.k==='sub')))s.alignment.horizontal='left';
      if(x.k==='tit')s.font=fnt({sz:16,bold:true});
      else if(x.k==='subt')s.font=fnt({color:{rgb:XC.soft}});
      else if(x.k==='nota')s.font=fnt({italic:true,color:{rgb:XC.soft},sz:9});
      else if(x.k==='vac')s.font=fnt({italic:true,color:{rgb:XC.soft}});
      else if(x.k==='cab'){s.font=fnt({bold:true,color:{rgb:'FFFFFF'}});s.fill={fgColor:{rgb:XC.bor}};s.alignment={vertical:'center',horizontal:'center',wrapText:true};s.border={left:bdr('8A3A47'),right:bdr('8A3A47')}}
      else if(x.k==='sub'){s.font=fnt({bold:true,color:{rgb:XC.bor}});s.fill={fgColor:{rgb:XC.sec}};s.border={bottom:bdr(XC.bor)};if(c)s.alignment.horizontal='right'}
      else if(x.k==='sec'){s.font=fnt({bold:true,sz:11,color:{rgb:XC.bor}});s.border={bottom:bdr(XC.bor)}}
      else if(x.k==='tot'){s.font=fnt({bold:true});s.fill={fgColor:{rgb:XC.tot}};s.border={top:bdr(XC.ink),bottom:bdr(XC.ink)}}
      else if(x.k==='dat'||x.k==='zeb'){if(x.k==='zeb')s.fill={fgColor:{rgb:XC.zeb}};s.border={bottom:bdr(XC.line)};
        if(cl.t==='s'&&/^(falta|FALTA|NO)$/.test(cl.v))s.font=fnt({bold:true,color:{rgb:XC.no}});else if(cl.t==='s'&&/^(✓ sí|sí)$/.test(cl.v))s.font=fnt({color:{rgb:XC.ok}})}
      cl.s=s}});
  ws['!rows']=H}
/* anchos: lo que ocupa el dato más largo (el dinero se mide ya con formato); los títulos de columna se parten en 2 líneas */
function anchos(R,n,fmt){const W=Array(n).fill(8);R.forEach(x=>{if(['tit','subt','sec','nota','vac'].includes(x.k))return;const f=x.f||fmt;
  (x.r||[]).forEach((v,c)=>{if(c>=n||v==null||v==='')return;let w;
    if(typeof v==='number'){const e=String(Math.trunc(Math.abs(v))).length,g=Math.floor((e-1)/3);w=e+g+(f[c]==='m'?5:f[c]==='u'?7:f[c]==='n'?3:0)+(v<0?1:0)+1}
    else if(x.k==='cab'){const t=String(v),p=t.split(' ');w=Math.max(...p.map(s=>s.length),Math.ceil(t.length/2))+5}
    else w=String(v).length+2;
    W[c]=Math.max(W[c],Math.min(52,w))})});return W.map(w=>({wch:Math.round(w*1.08)+1}))}
function hojaX(X,wb,nom,tit,mes,cab,fmt,filas,extra=[]){const n=cab.length;
  const R=[{k:'tit',r:[tit]},{k:'subt',r:['Del Gruppo S.R.L. · Cierre de '+mesTxt(mes)+' · montos en pesos']},{k:'',r:[]},{k:'cab',r:cab},
    ...(filas.length?filas.map((r,i)=>({k:i%2?'zeb':'dat',r})):[{k:'vac',r:['Sin movimientos en el mes']}]),...extra.map(e=>Array.isArray(e)?(e.length?{k:'dat',r:e}:{k:'',r:[]}):e)];
  const ws=X.utils.aoa_to_sheet(R.map(x=>x.r));pintar(X,ws,R,n,fmt);ws['!cols']=anchos(R,n,fmt);
  if(filas.length)ws['!autofilter']={ref:X.utils.encode_range({s:{r:3,c:0},e:{r:3+filas.length,c:n-1}})};
  X.utils.book_append_sheet(wb,ws,nom);return ws}
/* hoja de texto (ej. LÉAME): R = [{k:'tit'|'subt'|'sec'|'dat'|'nota'|'', r:[a,b]}] */
function hojaTexto(X,wb,nom,R,W=[28,110]){const ws=X.utils.aoa_to_sheet(R.map(x=>x.r));
  R.forEach((x,i)=>{for(let c=0;c<2;c++){const a=X.utils.encode_cell({r:i,c}),cl=ws[a];if(!cl)continue;
    cl.s={font:x.k==='tit'?fnt({sz:16,bold:true}):x.k==='sec'?fnt({bold:true,sz:11,color:{rgb:XC.bor}}):x.k==='subt'||x.k==='nota'?fnt({color:{rgb:XC.soft},italic:x.k==='nota'}):fnt({bold:c===0&&x.r.length>1}),alignment:{vertical:'top',wrapText:c===1}};
    if(x.k==='sec')cl.s.border={bottom:bdr(XC.bor)}}});
  ws['!rows']=R.map(x=>({hpt:x.k==='tit'?28:x.k==='sec'?24:17}));ws['!cols']=W.map(w=>({wch:w}));X.utils.book_append_sheet(wb,ws,nom);return ws}
function libro(X,D,adj){const wb=X.utils.book_new(),sum=(L,k)=>r2(L.reduce((a,x)=>a+(+x[k]||0),0)),mes=D.mes;
  const grupo=(L,k,cols,suf='')=>{const G={};L.forEach(x=>{const g=x[k]||'(sin dato)';G[g]=G[g]||Object.fromEntries(cols.map(c=>[c,0]));cols.forEach(c=>G[g][c]+=+x[c]||0)});return Object.entries(G).map(([g,v])=>[g+suf,...cols.map(c=>r2(v[c]))])};
  const F4=['t','m','m','m'],T=(r,f)=>({k:'tot',r,f}),SB=r=>({k:'sub',r}),SC=t=>({k:'sec',r:[t]}),G4=L=>L.map(r=>({k:'dat',r,f:F4}));
  /* 1 */
  const f1=['d','t','i','i','t','t','t','t','m','m','m','i','t','t','t','t'];
  hojaX(X,wb,'1 Ventas','Ventas: facturas emitidas',mes,['Fecha','Tipo','Punto de venta','Número','CAE','Cliente','CUIT / DNI','Condición IVA','Neto','IVA','Total','Pedido','Canal','Medio de pago','Provincia comprador','Provincia entrega'],f1,
    D.Fm.map(f=>[f.fecha,f.tipo,f.pv,f.num,f.cae,f.cli,f.doc,f.cond,f.neto,f.iva,f.total,f.ped,f.canal,f.medio,f.prov,f.provE]),
    [T(['TOTAL','','','','','','','',sum(D.Fm,'neto'),sum(D.Fm,'iva'),sum(D.Fm,'total')]),[],SC('Totales agrupados'),SB(['Por tipo de comprobante','Neto','IVA','Total']),...G4(grupo(D.Fm,'tipo',['neto','iva','total'])),[],SB(['Por alícuota de IVA','Neto','IVA','Total']),...G4(grupo(D.Fm,'alic',['neto','iva','total'],'%')),[],SB(['Por provincia del comprador','Neto','IVA','Total']),...G4(grupo(D.Fm,'prov',['neto','iva','total']))]);
  /* 2 */
  const cc=['bruto','comision','iva_comision','costo_cuotas','ret_iibb','ret_iva','ret_gan','neto'],f2=['d','i','t','i','m','m','m','m','m','m','m','m','d','t','t'];
  hojaX(X,wb,'2 Cobros','Cobros: Nave, Mercado Pago y transferencias',mes,['Fecha','Pedido','Medio','Cuotas','Bruto','Comisión','IVA de la comisión','Costo de las cuotas','Retención IIBB','Retención IVA','Retención Ganancias','Neto acreditado','Fecha de acreditación','Cruza con pedido','Origen'],f2,
    D.Cm.map(c=>[dmy(c.fecha),c.order_id||'',c.medio,c.cuotas||1,...cc.map(k=>r2(c[k])),dmy(c.fecha_acred),c.cruza===false?'NO':'sí',c.origen||'']),
    [T(['TOTAL','','','',...cc.map(k=>sum(D.Cm,k))])]);
  /* 3 */
  const f3=['d','t','t','t','t','t','t','m','m','m','m','t','t','t'];
  const gr=D.Gm.map(g=>[g.tipo==='unico'?dmy(g.fecha):'Fijo del mes',g.proveedor||'',g.cuit||'',g.comp_tipo||'',g.comp_numero||'',g.concepto||g.categoria||'',g.descripcion||'',g.neto!=null?r2(g.neto):'',g.iva!=null?r2(g.iva):'',g.percepciones!=null?r2(g.percepciones):'',r2(g.monto),g.pagada?'sí':'no',g.provincia||'',g.pdf_path?'sí':'FALTA']);
  hojaX(X,wb,'3 Compras y gastos','Compras y gastos',mes,['Fecha','Proveedor','CUIT','Tipo','Número','Concepto','Detalle','Neto','IVA','Percepciones','Total','Pagada','Provincia del servicio','PDF'],f3,gr,[T(['TOTAL','','','','','','',sum(D.Gm,'neto'),sum(D.Gm,'iva'),sum(D.Gm,'percepciones'),sum(D.Gm,'monto')])]);
  /* 4 */
  const ac=['valor_aduana','derechos','tasa_est','iva','percep_iva','percep_gan','percep_iibb','despachante','flete','seguro','puerto'],f4=['t','d','t',...ac.map(()=>'m'),'t'],fp=['d','t','u','n','m','t','t'];
  hojaX(X,wb,'4 Importaciones','Importaciones: despachos de aduana',mes,['Despacho','Fecha de oficialización','Contenedor','Valor en aduana','Derechos','Tasa estadística','IVA','Percepción IVA','Percepción Ganancias','Percepción IIBB','Despachante','Flete','Seguro','Gastos de puerto','PDF'],f4,
    D.Am.map(a=>[a.numero||'',dmy(a.fecha),D.PED[a.pedido_id]||'',...ac.map(k=>r2(a[k])),(a.pdfs||[]).length?'sí':'FALTA']),
    [T(['TOTAL','','',...ac.map(k=>sum(D.Am,k))]),[],SC('Pagos al exterior'),{k:'sub',r:['Fecha','Proveedor','Monto USD','Tipo de cambio','Pesos','Banco','Contenedor'],f:fp},
     ...D.Pm.map(p=>({k:'dat',f:fp,r:[dmy(p.fecha),p.proveedor||'',r2(p.usd),p.tc?r2(p.tc):'',p.tc?r2(p.usd*p.tc):'',p.banco||'',D.PED[p.pedido_id]||'']})),
     ...(D.Pm.length?[T(['TOTAL','',sum(D.Pm,'usd'),'',r2(D.Pm.reduce((a,p)=>a+(p.tc?p.usd*p.tc:0),0))],fp)]:[{k:'vac',r:['Sin pagos al exterior en el mes']}])]);
  /* 5 */
  const sc=['ini','ing','ven','dev','aj','fin'],f5=['t','t','i','i','i','i','i','i','m','m'];
  hojaX(X,wb,'5 Stock','Stock: movimiento por SKU',mes,['SKU','Producto','Iniciales','Ingresos','Ventas','Devoluciones','Ajustes','Finales','Costo unitario puesto en depósito','Valor al costo'],f5,D.St.map(s=>[s.sku,s.desc,...sc.map(k=>s[k]),s.cu??'',s.val??'']),[T(['TOTAL','',...sc.map(k=>D.St.reduce((a,s)=>a+s[k],0)),'',sum(D.St,'val')])]);
  if(mes.slice(5,7)==='07')hojaX(X,wb,'Inventario 31-07','Inventario al 31 de julio',mes,['SKU','Producto','Unidades','Costo unitario','Valor al costo'],['t','t','i','m','m'],D.St.filter(s=>s.fin).map(s=>[s.sku,s.desc,s.fin,s.cu??'',s.val??'']),[T(['TOTAL','',D.St.reduce((a,s)=>a+s.fin,0),'',sum(D.St,'val')])]);
  /* 6 */
  const R=(F,C,G,A)=>({vn:sum(F,'neto'),iv:sum(F,'iva'),ivc:sum(G,'iva'),ivi:sum(A,'iva'),piv:sum(A,'percep_iva'),pg:sum(A,'percep_gan'),pib:sum(A,'percep_iibb'),pc:sum(G,'percepciones'),ri:sum(C,'ret_iibb'),rv:sum(C,'ret_iva'),rg:sum(C,'ret_gan')});
  const m=R(D.Fm,D.Cm,D.Gm,D.Am),e=R(D.Fe,D.Ce,D.Ge,D.Ae);
  const pv=(L,k,v)=>{const o={};L.forEach(x=>{const g=x[k]||'(sin dato)';o[g]=(o[g]||0)+(+x[v]||0)});return o};
  const vm=pv(D.Fm,'prov','neto'),ve=pv(D.Fe,'prov','neto'),gm=pv(D.Gm,'provincia','neto'),ge=pv(D.Ge,'provincia','neto');
  const prov=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].map(p=>[p,r2(a[p]||0),r2(b[p]||0)]);
  hojaX(X,wb,'6 Resumen','Resumen del mes',mes,['Concepto',mesTxt(mes),'Acumulado del ejercicio ('+dmy(D.e0)+' a '+dmy(D.d1)+')'],['t','m','m'],
    [['Ventas netas',m.vn,e.vn],['IVA de ventas (débito)',m.iv,e.iv],['IVA de compras y gastos (crédito)',m.ivc,e.ivc],['IVA de importación (crédito)',m.ivi,e.ivi],['Percepción de IVA en aduana',m.piv,e.piv]],
    [T(['Posición de IVA estimada (débito − créditos − percepciones)',r2(m.iv-m.ivc-m.ivi-m.piv),r2(e.iv-e.ivc-e.ivi-e.piv)]),[],
     SC('Retenciones y percepciones sufridas'),['Retenciones de IIBB en cobros',m.ri,e.ri],['Retenciones de IVA en cobros',m.rv,e.rv],['Retenciones de Ganancias en cobros',m.rg,e.rg],['Percepciones en facturas de compras',m.pc,e.pc],['Percepción de Ganancias en aduana',m.pg,e.pg],['Percepción de IIBB en aduana',m.pib,e.pib],[],
     SC('Ventas netas por provincia'),...prov(vm,ve),[],SC('Gastos netos por provincia'),...prov(gm,ge),[],{k:'nota',r:['Generado por el panel de FORMA Concept el '+new Date().toLocaleDateString('es-AR')+'.']}]);
  /* 7 */
  hojaX(X,wb,'7 Falta adjuntar','Falta adjuntar',mes,['Qué','¿Ya está?','Archivo'],['t','t','t'],adj.map(a=>[a.t,a.ok?'✓ sí':'falta',a.path?a.path.split('/').pop():'']));
  return wb}
window.__cierre={XL:()=>XL(),datos:m=>datos(m),faltan:(D,p)=>faltan(D,p),libro:(X,D,a)=>libro(X,D,a),hojaTexto:(...a)=>hojaTexto(...a)};

/* ---------- generar ---------- */
async function generar(mes,silencioso){const {data:prev}=await sb.from('cierres').select('*').eq('mes',mes).maybeSingle();
  const D=await datos(mes),adj=faltan(D,prev&&prev.adjuntos),[X,JZ]=await Promise.all([XL(),ZP()]);
  const wb=libro(X,D,adj),buf=X.write(wb,{bookType:'xlsx',type:'array'}),nom=`Del Gruppo - Cierre ${mes}`;
  const zip=new JSZip();zip.file(nom+'.xlsx',buf);
  const bajar=async(bk,p,dest)=>{try{const {data}=await sb.storage.from(bk).download(p);if(data)zip.file(dest,data)}catch(e){}};
  const facs=(await sb.from('facturas').select('tipo,pto_vta,numero,pdf_url,cbte_fch,emitida_at,entorno,estado').not('cae','is',null)).data||[];
  await Promise.all([
    ...facs.filter(f=>f.pdf_url&&f.entorno!=='homo'&&f.estado!=='anulada'&&iso8(f.cbte_fch||f.emitida_at).slice(0,7)===mes).map(f=>bajar('facturas',f.pdf_url.replace(/^.*\/facturas\//,''),`ventas/${f.tipo} ${String(f.pto_vta).padStart(5,'0')}-${String(f.numero).padStart(8,'0')}.pdf`)),
    ...D.Gm.filter(g=>g.pdf_path).map(g=>bajar('cierres',g.pdf_path,'compras/'+g.pdf_path.split('/').pop())),
    ...D.Am.flatMap(a=>(a.pdfs||[]).map(p=>bajar('cierres',p,'importaciones/'+p.split('/').pop()))),
    ...D.Pm.flatMap(a=>(a.pdfs||[]).map(p=>bajar('cierres',p,'importaciones/pagos/'+p.split('/').pop()))),
    ...adj.filter(a=>a.path).map(a=>bajar('cierres',a.path,'adjuntos/'+a.path.split('/').pop()))]);
  const zb=await zip.generateAsync({type:'blob'});
  const px=`cierres/${mes}/${nom}.xlsx`,pz=`cierres/${mes}/Del Gruppo - Comprobantes ${mes}.zip`;
  const u1=await sb.storage.from('cierres').upload(px,new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),{upsert:true}),u2=await sb.storage.from('cierres').upload(pz,zb,{upsert:true});
  if(u1.error||u2.error){if(!silencioso)toast('No se pudieron guardar los archivos: '+((u1.error||u2.error).message));return null}
  const resumen={ventas:D.Fm.length,neto:r2(D.Fm.reduce((a,f)=>a+f.neto,0)),cobros:D.Cm.length,gastos:D.Gm.length,despachos:D.Am.length,skus:D.St.length};
  const row={mes,generado_at:new Date().toISOString(),resumen,adjuntos:adj,xlsx_path:px,zip_path:pz,faltan:{n:adj.filter(a=>!a.ok).length}};
  const {error}=await sb.from('cierres').upsert(prev?row:{...row,estado:'borrador'},{onConflict:'mes'});
  if(error){if(!silencioso)toast('No se pudo guardar el cierre: '+error.message);return null}
  return {buf,zb,nom}}
const descargar=(blob,nombre)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nombre;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)};
async function bajarGuardado(p){const {data,error}=await sb.storage.from('cierres').download(p);if(error)return toast('No se pudo descargar');descargar(data,p.split('/').pop())}

/* ---------- pantalla ---------- */
async function vista(){const m=$('#m');m.innerHTML='<p class="hint">Cargando…</p>';await cfg();if(tab!=='cierre')return;
  const tabs=[['cierres','Cierres'],['cobros','Cobros y liquidaciones'],['imp','Importaciones']];
  m.innerHTML=`<p class="hint" style="max-width:820px;margin:0 0 12px">Todos los meses arma lo que necesita la contadora de Del Gruppo S.R.L.: un Excel con ventas, cobros, compras y gastos, importaciones, stock, resumen y lo que falta adjuntar, y un ZIP con los PDF. Queda en borrador hasta que lo mandás.</p>
   <div class="dk-tabs" style="max-width:560px;margin:0 0 14px">${tabs.map(([k,t])=>`<button data-cv="${k}" class="${VISTA===k?'on':''}">${t}</button>`).join('')}</div><div id="cvB"></div>`;
  m.querySelectorAll('[data-cv]').forEach(b=>b.onclick=()=>{VISTA=b.dataset.cv;vista()});
  const B=m.querySelector('#cvB');if(VISTA==='cobros')return vCobros(B);if(VISTA==='imp')return vImp(B);return vCierres(B)}

async function vCierres(B){const {data:L,error}=await sb.from('cierres').select('*').order('mes',{ascending:false});
  if(error){B.innerHTML=`<div class="card pad"><b>Falta preparar la base de datos.</b><p class="hint">Hay que correr una vez el archivo supabase/2026-12-16_cierre.sql en Supabase. (${esc(error.message)})</p></div>`;return}
  const opts=[];for(let i=1;i<=12;i++){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);opts.push(d.toISOString().slice(0,7))}
  const hoyM=new Date().toISOString().slice(0,7);opts.unshift(hoyM);
  B.innerHTML=`<div class="card pad"><div class="rw" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
     <span><label class="hint">Mes</label><br><select id="ciM">${opts.map(o=>`<option value="${o}"${o===mesAnt()?' selected':''}>${mesTxt(o)}${o===hoyM?' (en curso)':''}</option>`).join('')}</select></span>
     <button class="btn dk" id="ciG">Generar cierre de ${mesTxt(mesAnt())}</button><span class="sp"></span>
     <label class="iasw"><input type="checkbox" id="ciA"${CFG.cierre_auto!=='0'?' checked':''}><i class="sw"></i>Generar solo a partir del día 3 ${Q('Si está prendido, el día 3 de cada mes (o la primera vez que alguien abra el panel desde ese día) se genera solo el cierre del mes anterior, en borrador. No se manda nada: lo mandás vos.')}</label>
     <span><label class="hint">WhatsApp para mandarlo</label><br><input id="ciW" inputmode="tel" value="${esc(CFG.cierre_whatsapp||'')}" style="width:160px"></span></div><div id="ciO" class="hint" style="margin-top:8px"></div></div>
   <div class="card pad" style="margin-top:14px"><h4>Cierres</h4>${(L||[]).length?`<div class="wrap"><table class="nosort"><thead><tr><th>Mes</th><th>Estado</th><th>Generado</th><th class="n">Ventas</th><th class="n">Neto</th><th>Falta adjuntar</th><th></th></tr></thead><tbody>${L.map(c=>`<tr><td><b>${mesTxt(c.mes)}</b></td><td>${c.estado==='enviado'?`<span class="dk-pill dk-ok">Enviado ${c.enviado_at?new Date(c.enviado_at).toLocaleDateString('es-AR'):''}</span>`:'<span class="dk-pill dk-pe">Borrador</span>'}</td><td>${c.generado_at?new Date(c.generado_at).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'}):'—'}</td><td class="n">${(c.resumen||{}).ventas??'—'}</td><td class="n">${(c.resumen||{}).neto!=null?ars(c.resumen.neto):'—'}</td><td>${(c.faltan||{}).n?`<button class="lnk" data-cf="${c.mes}">${c.faltan.n} cosas</button>`:'<span class="pos">nada</span>'}</td>
     <td style="white-space:nowrap"><button class="btn" data-cx="${esc(c.xlsx_path||'')}">Excel</button> <button class="btn" data-cx="${esc(c.zip_path||'')}">ZIP</button> <button class="btn" data-cr="${c.mes}">Regenerar</button> <button class="btn dk" data-cw="${c.mes}">Enviar por WhatsApp</button></td></tr>
     <tr data-cfr="${c.mes}" hidden><td colspan="7">${(c.adjuntos||[]).map((a,i)=>`<div class="rw" style="gap:8px;padding:6px 0;border-top:1px solid #eee"><label style="display:flex;gap:8px;align-items:center;flex:1"><input type="checkbox" data-ck="${c.mes}|${i}"${a.ok?' checked':''}> ${esc(a.t)}${a.path?` <span class="hint">· ${esc(a.path.split('/').pop())}</span>`:''}</label><label class="btn" style="cursor:pointer">Subir archivo<input type="file" data-up="${c.mes}|${i}" hidden></label></div>`).join('')}<p class="hint">Lo que subas acá entra en el ZIP la próxima vez que toques "Regenerar".</p></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Todavía no hay cierres. Elegí el mes y tocá "Generar".</p>'}</div>`;
  const sel=B.querySelector('#ciM'),g=B.querySelector('#ciG'),o=B.querySelector('#ciO');sel.onchange=()=>g.textContent='Generar cierre de '+mesTxt(sel.value);
  const gen=async(mes,btn)=>{btn.disabled=true;o.textContent='Generando el cierre de '+mesTxt(mes)+'… (junta ventas, cobros, gastos, importaciones y stock, y arma el Excel y el ZIP)';const r=await generar(mes);btn.disabled=false;if(r){toast('Cierre de '+mesTxt(mes)+' listo');descargar(new Blob([r.buf]),r.nom+'.xlsx');vista()}else o.textContent='No se pudo generar.'};
  g.onclick=()=>gen(sel.value,g);
  B.querySelector('#ciA').onchange=e=>setCfg('cierre_auto',e.target.checked?'1':'0');
  B.querySelector('#ciW').onchange=e=>setCfg('cierre_whatsapp',e.target.value.replace(/\D/g,''));
  B.querySelectorAll('[data-cx]').forEach(b=>b.onclick=()=>b.dataset.cx&&bajarGuardado(b.dataset.cx));
  B.querySelectorAll('[data-cr]').forEach(b=>b.onclick=()=>gen(b.dataset.cr,b));
  B.querySelectorAll('[data-cf]').forEach(b=>b.onclick=()=>{const r=B.querySelector(`[data-cfr="${b.dataset.cf}"]`);r.hidden=!r.hidden});
  B.querySelectorAll('[data-cw]').forEach(b=>b.onclick=()=>enviar(L.find(c=>c.mes===b.dataset.cw)));
  B.querySelectorAll('[data-ck]').forEach(i=>i.onchange=async()=>{const [mes,k]=i.dataset.ck.split('|'),c=L.find(x=>x.mes===mes);c.adjuntos[+k].ok=i.checked;await sb.from('cierres').update({adjuntos:c.adjuntos,faltan:{n:c.adjuntos.filter(a=>!a.ok).length}}).eq('mes',mes)});
  B.querySelectorAll('[data-up]').forEach(i=>i.onchange=async()=>{const f=i.files[0];if(!f)return;const [mes,k]=i.dataset.up.split('|'),c=L.find(x=>x.mes===mes),p=`cierres/${mes}/adjuntos/${Date.now()}-${f.name.replace(/[^\w.-]+/g,'_')}`;
    const up=await sb.storage.from('cierres').upload(p,f,{upsert:true});if(up.error)return toast('No se pudo subir');c.adjuntos[+k].path=p;c.adjuntos[+k].ok=true;await sb.from('cierres').update({adjuntos:c.adjuntos,faltan:{n:c.adjuntos.filter(a=>!a.ok).length}}).eq('mes',mes);toast('Subido');vista()})}

/* WhatsApp: abre el chat con los links (valen 7 días); el mensaje lo mandás vos */
async function enviar(c){if(!c)return;const num=(CFG.cierre_whatsapp||'').replace(/\D/g,'');if(!num)return toast('Poné el número de WhatsApp');
  const s=async p=>p?(await sb.storage.from('cierres').createSignedUrl(p,7*86400)).data?.signedUrl:null;const [x,z]=await Promise.all([s(c.xlsx_path),s(c.zip_path)]);if(!x)return toast('Primero generá el cierre');
  const f=(c.adjuntos||[]).filter(a=>!a.ok);
  const txt=`Cierre de ${mesTxt(c.mes)} · Del Gruppo S.R.L.\n\nExcel: ${x}\n\nComprobantes (ZIP): ${z}\n\n${f.length?'Falta adjuntar:\n'+f.map(a=>'· '+a.t).join('\n'):'Está todo adjunto.'}\n\nLos links valen 7 días.`;
  window.open('https://wa.me/'+num+'?text='+encodeURIComponent(txt),'_blank');
  await sb.from('cierres').update({estado:'enviado',enviado_at:new Date().toISOString()}).eq('mes',c.mes);setTimeout(vista,800)}

/* ---------- Cobros: importar liquidaciones ---------- */
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const SIN={fecha:['fecha','fecha de operacion','fecha operacion','date','fecha de origen','fecha de compra','date_created'],ref:['id de operacion','id operacion','numero de operacion','operacion','id de pago','payment id','id','source id','id transaccion'],
  bruto:['monto bruto','bruto','importe bruto','valor bruto','monto','importe','gross amount','transaction amount'],comision:['comision','comision sin iva','cargo por servicio','costo de servicio','arancel','mp fee amount','fee amount'],
  iva_comision:['iva comision','iva de la comision','iva sobre comision','iva arancel','iva cargo por servicio'],costo_cuotas:['costo de cuotas','costo cuotas','costo financiero','costo de financiacion','financiacion','financing fee amount'],
  ret_iibb:['retencion iibb','retenciones iibb','ret iibb','retencion ingresos brutos','iibb','taxes amount','impuestos'],ret_iva:['retencion iva','retenciones iva','ret iva'],ret_gan:['retencion ganancias','retenciones ganancias','ret ganancias'],
  neto:['neto acreditado','monto neto','neto','importe neto','net credit amount','net received amount','acreditado'],fecha_acred:['fecha de acreditacion','fecha acreditacion','fecha de liquidacion','acreditacion','money release date'],
  cuotas:['cuotas','installments','cantidad de cuotas'],pedido:['referencia externa','external reference','nro de pedido','numero de pedido','pedido','orden','referencia']};
const col=(H,k)=>{const h=H.map(norm);for(const s of SIN[k]){const i=h.indexOf(s);if(i>=0)return i}for(const s of SIN[k]){const i=h.findIndex(x=>x.includes(s));if(i>=0)return i}return -1};
const num=v=>{if(typeof v==='number')return v;let t=String(v||'').replace(/[^\d,.-]/g,'');if(/,\d{1,2}$/.test(t))t=t.replace(/\./g,'').replace(',','.');else t=t.replace(/,/g,'');return +t||0};
const fecha=v=>{if(v instanceof Date)return v.toISOString().slice(0,10);if(typeof v==='number'){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10)}const t=String(v||'').trim();let m=t.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})/);if(m)return (m[3].length===2?'20'+m[3]:m[3])+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');m=t.match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[0]:null};
async function vCobros(B){const mes=mesAnt();
  B.innerHTML=`<div class="card pad"><h4>Importar liquidaciones</h4><p class="hint" style="margin:0 0 10px">Bajá de Nave o de Mercado Pago el reporte de liquidaciones (CSV o Excel) y subilo acá. El panel lee las columnas solo, cruza cada cobro con su pedido y te marca lo que no cruza.</p>
   <div class="rw" style="gap:10px;flex-wrap:wrap;align-items:center"><select id="cbM"><option value="Nave">Nave</option><option value="Mercado Pago">Mercado Pago</option></select><input type="file" id="cbF" accept=".csv,.xlsx,.xls"></div><div id="cbP" style="margin-top:12px"></div></div>
   <div class="card pad" style="margin-top:14px"><h4>Cobros guardados</h4><div id="cbL"><p class="hint">Cargando…</p></div></div>`;
  B.querySelector('#cbF').onchange=async e=>{const f=e.target.files[0];if(!f)return;const X=await XL(),wb=/\.(csv|txt)$/i.test(f.name)?X.read((await f.text()).replace(/^\uFEFF/,''),{type:'string',raw:true}):X.read(await f.arrayBuffer(),{type:'array',cellDates:true}),ws=wb.Sheets[wb.SheetNames[0]],A=X.utils.sheet_to_json(ws,{header:1,raw:true,defval:''});
    const hi=A.findIndex(r=>r.filter(c=>String(c).trim()).length>=3&&col(r,'bruto')>=0);if(hi<0)return B.querySelector('#cbP').innerHTML='<p class="hint neg">No encontré la columna del monto. ¿Es el reporte de liquidaciones?</p>';
    const H=A[hi],I=Object.fromEntries(Object.keys(SIN).map(k=>[k,col(H,k)])),medio=B.querySelector('#cbM').value;
    const {data:os}=await sb.from('orders').select('id,total,created_at,mp_payment');
    const filas=A.slice(hi+1).filter(r=>r.some(c=>String(c).trim())&&num(r[I.bruto])).map(r=>{const g=k=>I[k]>=0?r[I[k]]:'';const bruto=num(g('bruto')),fe=fecha(g('fecha')),ref=String(g('ref')||'').trim()||null,pe=String(g('pedido')||'').replace(/\D/g,'');
      let o=pe&&os.find(x=>String(x.id)===pe);if(!o&&ref)o=os.find(x=>String(x.mp_payment||'').replace(/^nave:/,'')===ref);if(!o&&fe)o=os.find(x=>Math.abs(+x.total-bruto)<=1&&Math.abs(new Date(x.created_at.slice(0,10))-new Date(fe))<=3*864e5);
      /* si el reporte no separa el IVA de la comisión, la comisión viene con IVA: se separa al 21% */
      let com=Math.abs(num(g('comision'))),ivc=Math.abs(num(g('iva_comision')));if(I.iva_comision<0&&com){ivc=Math.round((com-com/1.21)*100)/100;com=Math.round(com/1.21*100)/100}const cc=Math.abs(num(g('costo_cuotas'))),ri=Math.abs(num(g('ret_iibb'))),rv=Math.abs(num(g('ret_iva'))),rg=Math.abs(num(g('ret_gan'))),ne=I.neto>=0?num(g('neto')):bruto-com-ivc-cc-ri-rv-rg;
      return {order_id:o?o.id:null,fecha:fe,medio,cuotas:+g('cuotas')||1,bruto,comision:com,iva_comision:ivc,costo_cuotas:cc,ret_iibb:ri,ret_iva:rv,ret_gan:rg,neto:ne,fecha_acred:fecha(g('fecha_acred')),ref,origen:'import',cruza:!!o}});
    const leidas=Object.entries(I).filter(([k,i])=>i>=0).map(([k,i])=>`${k.replace('_',' ')} ← "${H[i]}"`).join(' · ');
    B.querySelector('#cbP').innerHTML=`<p class="hint">Leí ${filas.length} cobros. Columnas: ${esc(leidas)}</p><div class="wrap"><table class="nosort"><thead><tr><th>Fecha</th><th>Operación</th><th>Pedido</th><th class="n">Bruto</th><th class="n">Comisión</th><th class="n">IVA com.</th><th class="n">Cuotas $</th><th class="n">Retenciones</th><th class="n">Neto</th><th>Acredita</th></tr></thead><tbody>${filas.map(c=>`<tr style="${c.cruza?'':'background:rgba(227,73,72,.08)'}"><td>${dmy(c.fecha)}</td><td>${esc(c.ref||'')}</td><td>${c.order_id?'#'+c.order_id:'<b class="neg">no cruza</b>'}</td><td class="n">${ars(c.bruto)}</td><td class="n">${ars(c.comision)}</td><td class="n">${ars(c.iva_comision)}</td><td class="n">${ars(c.costo_cuotas)}</td><td class="n">${ars(c.ret_iibb+c.ret_iva+c.ret_gan)}</td><td class="n">${ars(c.neto)}</td><td>${dmy(c.fecha_acred)}</td></tr>`).join('')}</tbody></table></div>
      <div class="rw" style="margin-top:10px"><span class="hint">${filas.filter(c=>!c.cruza).length} no cruzan con ningún pedido (en rojo): se guardan igual y aparecen en "Falta adjuntar" del cierre.</span><span class="sp"></span><button class="btn dk" id="cbG">Guardar ${filas.length} cobros</button></div>`;
    B.querySelector('#cbG').onclick=async()=>{const conRef=filas.filter(c=>c.ref),sin=filas.filter(c=>!c.ref);let e1=null,e2=null;if(conRef.length)e1=(await sb.from('cobros').upsert(conRef,{onConflict:'medio,ref'})).error;if(sin.length)e2=(await sb.from('cobros').insert(sin)).error;toast(e1||e2?'No se pudo: '+(e1||e2).message:'Cobros guardados');if(!e1&&!e2)vCobros(B)}};
  const {data:L,error}=await sb.from('cobros').select('*').order('fecha',{ascending:false}).limit(300);
  B.querySelector('#cbL').innerHTML=error?`<p class="hint">Falta preparar la base de datos (supabase/2026-12-16_cierre.sql).</p>`:(L||[]).length?`<div class="wrap"><table><thead><tr><th>Fecha</th><th>Medio</th><th>Pedido</th><th class="n">Bruto</th><th class="n">Comisión + IVA</th><th class="n">Retenciones</th><th class="n">Neto</th><th>Acredita</th><th></th></tr></thead><tbody>${L.map(c=>`<tr style="${c.cruza===false?'background:rgba(227,73,72,.08)':''}"><td>${dmy(c.fecha)}</td><td>${esc(c.medio||'')}</td><td>${c.order_id?'#'+c.order_id:'<b class="neg">no cruza</b>'}</td><td class="n">${ars(c.bruto)}</td><td class="n">${ars((+c.comision||0)+(+c.iva_comision||0)+(+c.costo_cuotas||0))}</td><td class="n">${ars((+c.ret_iibb||0)+(+c.ret_iva||0)+(+c.ret_gan||0))}</td><td class="n">${ars(c.neto)}</td><td>${dmy(c.fecha_acred)}</td><td><button class="lnk" data-cbx="${c.id}">borrar</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Todavía no importaste ninguna liquidación. Mientras tanto, el cierre usa la comisión que guardó cada pedido (estimada).</p>';
  B.querySelectorAll('[data-cbx]').forEach(b=>b.onclick=async()=>{if(!confirm('¿Borrar este cobro importado?'))return;await sb.from('cobros').delete().eq('id',+b.dataset.cbx);vCobros(B)})}

/* ---------- Importaciones: despachos y pagos al exterior ---------- */
const DF=[['numero','Número de despacho','t'],['fecha','Fecha de oficialización','d'],['pedido_id','Contenedor','p'],['valor_aduana','Valor en aduana ($)','n'],['derechos','Derechos','n'],['tasa_est','Tasa estadística','n'],['iva','IVA','n'],['percep_iva','Percepción IVA','n'],['percep_gan','Percepción Ganancias','n'],['percep_iibb','Percepción IIBB','n'],['despachante','Despachante','n'],['flete','Flete','n'],['seguro','Seguro','n'],['puerto','Gastos de puerto','n'],['nota','Nota','t']];
const PF=[['fecha','Fecha','d'],['proveedor','Proveedor','t'],['usd','Monto USD','n'],['tc','Tipo de cambio','n'],['banco','Banco','t'],['pedido_id','Contenedor','p'],['nota','Nota','t']];
async function vImp(B){const [{data:A,error},{data:P},{data:PE}]=await Promise.all([sb.from('aduana_despachos').select('*').order('fecha',{ascending:false}),sb.from('pagos_exterior').select('*').order('fecha',{ascending:false}),sb.from('eco_pedidos').select('id,nombre')]);
  if(error){B.innerHTML='<p class="hint">Falta preparar la base de datos (supabase/2026-12-16_cierre.sql).</p>';return}
  const PN=Object.fromEntries((PE||[]).map(p=>[p.id,p.nombre]));
  B.innerHTML=`<div class="card pad"><div class="rw"><h4 style="margin:0">Despachos de aduana</h4><span class="sp"></span><button class="btn dk" data-nd="a">+ Despacho</button></div>${(A||[]).length?`<div class="wrap"><table><thead><tr><th>Despacho</th><th>Fecha</th><th>Contenedor</th><th class="n">Valor en aduana</th><th class="n">Derechos</th><th class="n">IVA</th><th class="n">Percepciones</th><th>PDF</th><th></th></tr></thead><tbody>${A.map(a=>`<tr><td><b>${esc(a.numero||'')}</b></td><td>${dmy(a.fecha)}</td><td>${esc(PN[a.pedido_id]||'')}</td><td class="n">${ars(a.valor_aduana)}</td><td class="n">${ars(a.derechos)}</td><td class="n">${ars(a.iva)}</td><td class="n">${ars((+a.percep_iva||0)+(+a.percep_gan||0)+(+a.percep_iibb||0))}</td><td>${(a.pdfs||[]).length||'<span class="neg">falta</span>'}</td><td><button class="lnk" data-ed="a|${a.id}">editar</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Todavía no hay despachos cargados.</p>'}</div>
   <div class="card pad" style="margin-top:14px"><div class="rw"><h4 style="margin:0">Pagos a proveedores del exterior</h4><span class="sp"></span><button class="btn dk" data-nd="p">+ Pago</button></div>${(P||[]).length?`<div class="wrap"><table><thead><tr><th>Fecha</th><th>Proveedor</th><th class="n">USD</th><th class="n">Tipo de cambio</th><th class="n">Pesos</th><th>Banco</th><th>Contenedor</th><th></th></tr></thead><tbody>${P.map(p=>`<tr><td>${dmy(p.fecha)}</td><td><b>${esc(p.proveedor||'')}</b></td><td class="n">US$ ${(+p.usd||0).toLocaleString('es-AR')}</td><td class="n">${p.tc?ars(p.tc):'—'}</td><td class="n">${p.tc?ars(p.usd*p.tc):'—'}</td><td>${esc(p.banco||'')}</td><td>${esc(PN[p.pedido_id]||'')}</td><td><button class="lnk" data-ed="p|${p.id}">editar</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Todavía no hay pagos cargados.</p>'}</div>`;
  const abrir=(k,r)=>{const FL=k==='a'?DF:PF,tb=k==='a'?'aduana_despachos':'pagos_exterior';r=r||{};const d=document.createElement('dialog');d.style.maxWidth='560px';document.body.appendChild(d);
    d.innerHTML=`<div class="dh"><h2>${r.id?'Editar':'Nuevo'} ${k==='a'?'despacho':'pago al exterior'}</h2><button class="btn" data-x>Cerrar</button></div><div class="db"><div class="g2d" style="gap:8px 10px">${FL.map(([c,t,ty])=>`<div><label>${t}</label>${ty==='p'?`<select data-f="${c}"><option value=""></option>${(PE||[]).map(p=>`<option value="${p.id}"${+r[c]===p.id?' selected':''}>${esc(p.nombre)}</option>`).join('')}</select>`:`<input data-f="${c}" ${ty==='d'?'type="date"':ty==='n'?'inputmode="decimal" class="num"':''} value="${esc(r[c]??'')}">`}</div>`).join('')}</div>
     <label style="margin-top:10px">PDF (${k==='a'?'despacho y facturas comerciales':'comprobante del banco'})</label><input type="file" id="dpF" multiple accept="application/pdf,image/*"><div class="hint">${(r.pdfs||[]).length} archivo(s) cargados.</div>
     <div class="bar" style="margin-top:14px">${r.id?'<button class="btn" data-del>Borrar</button>':''}<span class="sp"></span><button class="btn dk" data-ok>Guardar</button></div></div>`;
    d.querySelector('[data-x]').onclick=()=>{d.close();d.remove()};d.showModal();
    if(r.id)d.querySelector('[data-del]').onclick=async()=>{if(!confirm('¿Borrar?'))return;await sb.from(tb).delete().eq('id',r.id);d.close();d.remove();vImp(B)};
    d.querySelector('[data-ok]').onclick=async()=>{const row={};FL.forEach(([c,t,ty])=>{const v=d.querySelector(`[data-f="${c}"]`).value.trim();row[c]=ty==='n'?(v===''?0:num(v)):ty==='p'?(v?+v:null):(v||null)});
      const pdfs=[...(r.pdfs||[])];for(const f of d.querySelector('#dpF').files){const p=`importaciones/${Date.now()}-${f.name.replace(/[^\w.-]+/g,'_')}`;const up=await sb.storage.from('cierres').upload(p,f,{upsert:true});if(!up.error)pdfs.push(p)}row.pdfs=pdfs;
      const {error}=r.id?await sb.from(tb).update(row).eq('id',r.id):await sb.from(tb).insert(row);if(error)return toast('No se pudo: '+error.message);d.close();d.remove();toast('Guardado');vImp(B)}};
  B.querySelectorAll('[data-nd]').forEach(b=>b.onclick=()=>abrir(b.dataset.nd));
  B.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{const [k,id]=b.dataset.ed.split('|');abrir(k,(k==='a'?A:P).find(x=>x.id===+id))})}

/* ---------- automático: a partir del día 3, el cierre del mes anterior se genera solo (una vez) ---------- */
async function auto(){try{if(new Date().getDate()<3)return;await cfg();if(CFG.cierre_auto==='0')return;const mes=mesAnt();const {data,error}=await sb.from('cierres').select('mes').eq('mes',mes).maybeSingle();if(error||data)return;
  const r=await generar(mes,true);if(r)toast('Se generó solo el cierre de '+mesTxt(mes)+' (en borrador). Está en Ventas → Cierre para la contadora.')}catch(e){console.warn('cierre auto',e)}}
setTimeout(()=>{sb.auth.getSession().then(({data})=>{if(data&&data.session)auto()})},8000);

if(typeof draw==='function'){const _d=draw;draw=async function(){if(tab==='cierre'){if(typeof drawNav==='function')drawNav();return vista()}return _d.apply(this,arguments)}}
})();
