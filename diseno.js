/* ---------- Reglas de diseño del panel (valen para todas las pantallas) ----------
   · Un color por tema: ventas/tienda azul, anuncios violeta, gastos naranja, depósito verde agua, impuestos bordó,
     stock verde, facturación ocre, producto/importación gris azulado, configuración gris.
   · Cada tema en su cuadro (.bx) con título y punto de color; números grandes arriba (.kq); el texto, corto.
   · Gráficos simples (UI.barras, UI.linea, UI.reparto) con la misma paleta.
   · Cualquier tabla se ordena tocando el título de la columna (otra vez = al revés).
   · Las fotos de las tablas se agrandan al tocarlas. ---------- */
(function(){const st=document.createElement('style');st.textContent=`
:root{--c-ventas:#2a78d6;--c-anuncios:#8e5bd6;--c-gastos:#e07b39;--c-deposito:#0f9d8a;--c-impuestos:#c0485a;--c-stock:#1baf7a;--c-fact:#c08a00;--c-producto:#5b6b7b;--c-importacion:#5b6b7b;--c-config:#8a8985}
.bx{background:#fff;border:1px solid #e4e3df;border-radius:14px;margin-bottom:18px;overflow:hidden;scroll-margin-top:70px;transition:box-shadow .3s}
.bx-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 18px;border-bottom:1px solid #f0efeb}
.bx-h>i{width:10px;height:10px;border-radius:3px;background:var(--cc,#999);flex:0 0 auto}.bx-h h3{font:600 16px var(--f);margin:0}.bx-h .hint{margin:0}
.bx-b{padding:16px 18px}.bx-t{font:600 13px var(--f);color:#3a3a38;margin:0 0 10px}.bx-fl{box-shadow:0 0 0 3px var(--cc,#2a78d6)}
.bx-more{margin-top:14px;border-top:1px solid #f0efeb;padding-top:10px}.bx-more summary{cursor:pointer;font-size:13px;color:#2c6ecb;list-style:none}.bx-more summary::-webkit-details-marker{display:none}.bx-more[open] summary{margin-bottom:10px}
.bx-ul{margin:0;padding-left:18px;font-size:13.5px;line-height:1.7}
.g2c{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;align-items:start}
.kq{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:16px}.kq3{grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:0}
.kq>div{background:#fafaf8;border:1px solid #efeee9;border-left:3px solid var(--cc,#d6d4ce);border-radius:12px;padding:11px 14px;display:grid;gap:3px;min-width:0}
.kq>div>span{font-size:12px;color:#5d5d5a}.kq b{font:600 20px var(--f);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kq small{font-size:11.5px;color:#77756f}
.kq em,.bx em{font-style:normal;font-size:12px}
.ui-leg{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:#5d5d5a;margin-top:6px}.ui-leg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.ui-rp{display:grid;gap:9px}.ui-rp>div{display:grid;grid-template-columns:minmax(0,1fr) 90px 54px;gap:10px;align-items:center;font-size:13px}.ui-rp .tr{height:8px;border-radius:4px;background:#f0efeb;overflow:hidden;grid-column:1/-1;margin-top:-4px}.ui-rp .tr i{display:block;height:100%;border-radius:4px}
.ui-rp b{text-align:right;font-variant-numeric:tabular-nums}.ui-rp em{text-align:right;color:#77756f;font-style:normal}
.gnav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}.gnav a{padding:6px 12px;border-radius:999px;background:#fff;border:1px solid #e4e3df;font-size:13px;color:#3a3a38;text-decoration:none}.gnav a:hover{background:#0e0e0f;color:#fff;border-color:#0e0e0f}
.tars{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px 16px;margin:0 0 8px}.tars label{margin:0;display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:400;font-size:13px}
/* punto de equilibrio */
.eq-l{display:grid;gap:4px;align-content:start}.eq-n{font:600 40px/1.05 var(--f);font-variant-numeric:tabular-nums;color:#0e0e0f}
.eq-bar{height:12px;border-radius:6px;background:#eef0f3;overflow:hidden;margin-top:12px}.eq-bar i{display:block;height:100%;border-radius:6px}
.eq-bl{display:flex;justify-content:space-between;gap:10px;font-size:13px;margin-top:4px}
.eq-sim{margin-top:16px;padding-top:12px;border-top:1px solid #f0efeb;font-size:13px}.eq-sim label{margin:0;font-weight:400}.eq-sim p{margin:6px 0 0}
.st100{display:flex;height:16px;border-radius:8px;overflow:hidden;margin-bottom:12px}.st100 i{display:block;height:100%}
.l100{display:grid;gap:2px}.r100{display:grid;grid-template-columns:12px minmax(0,1fr) auto;gap:10px;align-items:center;padding:7px 8px;border-radius:8px;border:0;background:none;text-align:left;font:13.5px var(--f);color:inherit;width:100%}
button.r100{cursor:pointer}button.r100:hover{background:#f6f5f2}.r100 i{width:10px;height:10px;border-radius:3px}.r100 small{color:#2c6ecb;font-size:11.5px}.r100 b{font-variant-numeric:tabular-nums}.r100.tot{border-top:1px solid #ecebe7;border-radius:0;margin-top:4px;padding-top:10px;font-weight:600}
/* inicio: alineado y con colores por tema */
.dk-top{align-items:stretch!important}.dk-rc{display:flex;flex-direction:column}.dk-rc .dk-ch{flex:1;margin-bottom:16px;display:flex;flex-direction:column}.dk-rc #dkc{flex:1;display:flex;flex-direction:column;justify-content:center}
.dk-top>div:first-child>.dk-grp:nth-child(1){--cc:var(--c-ventas)}.dk-top>div:first-child>.dk-grp:nth-child(2){--cc:var(--c-anuncios)}.dk-rc{--cc:#0e0e0f}
.dk-grp h3{display:flex;align-items:center;gap:8px}.dk-grp h3::before{content:'';width:10px;height:10px;border-radius:3px;background:var(--cc)}
.dk-k{border-left:3px solid var(--cc,#e4e3df)!important}
/* alertas: un cuadro por tema con todo lo suyo adentro */
.alb{background:#fff;border:1px solid #e4e3df;border-radius:14px;margin-bottom:18px;overflow:hidden;scroll-margin-top:70px}
.alb>header{display:flex;align-items:center;gap:10px;padding:13px 16px;border-bottom:1px solid #f0efeb}.alb>header i{width:10px;height:10px;border-radius:3px;background:var(--cc)}.alb>header h3{font:600 16px var(--f);margin:0;flex:1}.alb>header b{font:600 12px var(--f);background:#f2f1ee;border-radius:999px;padding:2px 9px}
.alb .al{border:0!important;border-radius:0!important;margin:0!important;border-bottom:1px solid #f2f1ee!important;background:#fff!important;box-shadow:none!important}.alb .al:last-child{border-bottom:0!important}
.alb .al.ibad summary{box-shadow:inset 3px 0 0 #d82c0d}.alb .al.iwarn summary{box-shadow:inset 3px 0 0 #e1a10b}
.alc{border-left-width:4px!important}
/* tablas: títulos que ordenan */
#m th.ui-s{cursor:pointer;user-select:none;white-space:nowrap}#m th.ui-s:hover{color:#0a0a0a}#m th.ui-s[data-d]::after{content:' ▲';font-size:9px}#m th.ui-s[data-d="-1"]::after{content:' ▼'}
/* fotos que se agrandan */
#m td img,.od-it img{cursor:zoom-in}
.ui-lb{position:fixed;inset:0;z-index:200;background:rgba(14,14,15,.82);display:grid;place-items:center;cursor:zoom-out;padding:24px}.ui-lb img{max-width:min(92vw,1100px);max-height:88vh;object-fit:contain;background:#fff;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.4)}
@media(max-width:900px){.g2c{grid-template-columns:1fr}.kq3{grid-template-columns:1fr 1fr}.eq-n{font-size:32px}}
`;document.head.appendChild(st)})();

window.UI={
  kpis:L=>`<div class="kq">${L.map(([t,v,s,c])=>`<div style="--cc:var(${c||'--c-config'})"><span>${t}</span><b>${v}</b>${s?`<small>${s}</small>`:''}</div>`).join('')}</div>`,
  leyenda:L=>`<div class="ui-leg">${L.map(([t,c])=>`<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`,
  /* barras apiladas por mes: S=[{l,v:[a,b,…]}] */
  barras(S,C,fmt){const W=560,H=190,Lp=6,R=54,T=10,B=24,iw=W-Lp-R,ih=H-T-B,n=S.length,mx=Math.max(1,...S.map(s=>s.v.reduce((a,b)=>a+Math.max(0,b),0))),bw=iw/n,Y=v=>v/mx*ih;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">${[0,.5,1].map(f=>`<line x1="${Lp}" x2="${W-R}" y1="${T+ih-ih*f}" y2="${T+ih-ih*f}" stroke="#efeee9"/><text x="${W-R+6}" y="${T+ih-ih*f+4}" font-size="10.5" fill="#8a8985">${fmt(mx*f)}</text>`).join('')}
     ${S.map((s,i)=>{let y=T+ih;const x=Lp+i*bw+bw*.18,w=bw*.64;return s.v.map((v,j)=>{const h=Y(Math.max(0,v));y-=h;return h>0?`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${j===s.v.length-1||1?2:0}" fill="${C[j%C.length]}"><title>${esc(s.l)}: ${fmt(v)}</title></rect>`:''}).join('')+`<rect x="${Lp+i*bw}" y="${T}" width="${bw}" height="${ih}" fill="transparent"><title>${esc(s.l)}: ${fmt(s.v.reduce((a,b)=>a+b,0))}</title></rect>`}).join('')}
     ${S.map((s,i)=>i%Math.ceil(n/12)===0||i===n-1?`<text x="${Lp+i*bw+bw/2}" y="${H-6}" text-anchor="middle" font-size="10.5" fill="#8a8985">${esc(s.l)}</text>`:'').join('')}</svg>`},
  linea(vals,labels,fmt,col){const W=560,H=190,Lp=6,R=58,T=12,B=24,iw=W-Lp-R,ih=H-T-B,n=vals.length,mx=Math.max(1,...vals),X=i=>Lp+(n>1?i/(n-1):.5)*iw,Y=v=>T+ih-v/mx*ih;
    const P=vals.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' '),st=Math.max(1,Math.ceil(n/6));
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">${[0,.5,1].map(f=>`<line x1="${Lp}" x2="${W-R}" y1="${Y(mx*f)}" y2="${Y(mx*f)}" stroke="#efeee9"/><text x="${W-R+6}" y="${Y(mx*f)+4}" font-size="10.5" fill="#8a8985">${fmt(mx*f)}</text>`).join('')}
     <polygon points="${Lp},${T+ih} ${P} ${X(n-1)},${T+ih}" fill="${col}" opacity=".12"/><polyline points="${P}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>
     ${labels.map((l,i)=>i%st===0||i===n-1?`<text x="${X(i)}" y="${H-6}" text-anchor="${i===0?'start':i===n-1?'end':'middle'}" font-size="10.5" fill="#8a8985">${esc(l)}</text>`:'').join('')}</svg>`},
  /* reparto: renglones con barra, monto y % del total */
  reparto(L,tot,col){return `<div class="ui-rp">${L.map(([t,v])=>`<div><span>${esc(t)}</span><b>${ars(v)}</b><em>${tot?Math.round(v/tot*100):0}%</em><div class="tr"><i style="width:${tot?v/tot*100:0}%;background:${col}"></i></div></div>`).join('')}</div>`}};

/* ordenar cualquier tabla tocando el título de la columna */
(function(){const num=t=>{const s=t.replace(/\s/g,'');if(!/\d/.test(s))return null;const f=s.match(/^([−-])?[^\d−-]*([\d.]+(?:,\d+)?)(mil|M)?/);if(!f)return null;let v=+f[2].replace(/\./g,'').replace(',','.');if(f[3]==='mil')v*=1e3;if(f[3]==='M')v*=1e6;return f[1]?-v:v};
  const fecha=t=>{const m=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);return m?+(m[3].padStart(4,'20')+m[2].padStart(2,'0')+m[1].padStart(2,'0')):null};
  const apto=th=>{const tb=th.closest('table');if(!tb||!th.closest('#m')||tb.classList.contains('nosort')||th.dataset.st2||th.onclick||th.querySelector('input,button,select,a'))return false;const b=tb.tBodies[0];if(!b||b.rows.length<2)return false;
    return !b.querySelector('tr.vrow,tr[data-par],td[colspan]')};
  document.addEventListener('mouseover',e=>{const th=e.target.closest&&e.target.closest('#m thead th');if(th&&!th.classList.contains('ui-s')&&th.textContent.trim()&&apto(th))th.classList.add('ui-s')},true);
  document.addEventListener('click',e=>{const th=e.target.closest&&e.target.closest('#m thead th.ui-s');if(!th||!apto(th))return;const tb=th.closest('table'),b=tb.tBodies[0],i=[...th.parentNode.children].indexOf(th);
    const d=th.dataset.d==='1'?-1:1;th.parentNode.querySelectorAll('th').forEach(x=>delete x.dataset.d);th.dataset.d=d;
    const val=tr=>{const c=tr.cells[i];if(!c)return '';const inp=c.querySelector('input:not([type=checkbox]),select');const t=(inp?inp.value:c.innerText).trim();const ck=c.querySelector('input[type=checkbox]');if(ck)return ck.checked?1:0;return fecha(t)??num(t)??t.toLowerCase()};
    const R=[...b.rows].map(tr=>[val(tr),tr]);R.sort((a,c)=>{const x=a[0],y=c[0];if(typeof x==='number'&&typeof y==='number')return (x-y)*d;return String(x).localeCompare(String(y),'es',{numeric:true})*d});R.forEach(r=>b.appendChild(r[1]))})})();

/* globos de ayuda: pasar el mouse (o tocar en el celu) por un ⓘ muestra qué es */
(function(){let tp=null;const show=el=>{const t=el.getAttribute('data-tip');if(!t||el.classList.contains('qm'))return;tp=tp||Object.assign(document.createElement('div'),{className:'ui-tip'});tp.textContent=t;document.body.appendChild(tp);
  const r=el.getBoundingClientRect(),w=Math.min(280,innerWidth-24);tp.style.maxWidth=w+'px';tp.style.left='0px';tp.style.top='0px';const tw=tp.offsetWidth;tp.style.left=Math.max(12,Math.min(innerWidth-tw-12,r.left+r.width/2-tw/2))+'px';
  const top=r.top-tp.offsetHeight-8;tp.style.top=(top<8?r.bottom+8:top)+'px'};const hide=()=>{if(tp)tp.remove()};
  const fix=e=>{const el=e.target.closest&&e.target.closest('i[title],.dk-h i[title]');if(el){el.setAttribute('data-tip',el.getAttribute('title'));el.removeAttribute('title')}};
  document.addEventListener('mouseover',e=>{fix(e);const el=e.target.closest&&e.target.closest('[data-tip]');if(el)show(el)});
  document.addEventListener('mouseout',e=>{if(e.target.closest&&e.target.closest('[data-tip]'))hide()});
  document.addEventListener('click',e=>{fix(e);const el=e.target.closest&&e.target.closest('[data-tip]');if(el){show(el);setTimeout(hide,3500)}else hide()},true);
  addEventListener('scroll',hide,true)})();
document.head.insertAdjacentHTML('beforeend','<style>.ui-tip{position:fixed;width:max-content;z-index:9999;background:#141414;color:#fff;font:12.5px/1.4 var(--f,system-ui);padding:8px 11px;border-radius:9px;box-shadow:0 6px 20px rgba(0,0,0,.18);pointer-events:none}[data-tip]{cursor:help}</style>');

/* fotos: tocar para agrandar */
document.addEventListener('click',e=>{const im=e.target.closest&&e.target.closest('#m td img,.od-it img');if(!im||im.closest('a,button,label')||!im.src)return;e.preventDefault();e.stopPropagation();
  const v=document.createElement('div');v.className='ui-lb';v.innerHTML=`<img src="${im.currentSrc||im.src}" alt="">`;v.onclick=()=>v.remove();document.body.appendChild(v);
  const k=ev=>{if(ev.key==='Escape'){v.remove();removeEventListener('keydown',k)}};addEventListener('keydown',k)},true);
