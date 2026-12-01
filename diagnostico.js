/* ---------- Diagnóstico: "¿está sano?" con reglas propias (siempre) + opinión de la IA (al tocar el botón) ----------
   · iaOpina(texto, dónde, botón): manda los números a /api/asistente y muestra la respuesta. Si falta la clave, lo dice.
   · Estilos del tablero del contenedor (veredicto, barras de colores, fotos de los 5 que más aportan) y del diagnóstico de Gastos. */
(function(){
const fmt=s=>esc(String(s||'')).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');
window.iaOpina=async function(q,out,btn){if(!out)return;if(btn)btn.disabled=true;out.innerHTML='<p class="hint" style="margin:8px 0 0">La IA está mirando los números…</p>';
  try{const {data:{session}}=await sb.auth.getSession();const r=await fetch('/api/asistente',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({q:String(q).slice(0,1000),h:[],pantalla:(document.getElementById('tnt')||{}).textContent||''})});
    const x=await r.json().catch(()=>({}));out.innerHTML=`<div class="iaop"><b>Lo que ve la IA</b><div>${fmt(x.respuesta||x.error||'No hubo respuesta.')}</div><small class="hint">Es una opinión sobre estos números: revisala antes de decidir.</small></div>`}
  catch(e){out.innerHTML='<p class="hint">No pude conectarme. Probá de nuevo.</p>'}if(btn)btn.disabled=false};
document.head.insertAdjacentHTML('beforeend',`<style>
.tver{border:1px solid;border-left-width:5px;border-radius:14px;padding:14px 16px;margin:0 0 12px}.tver-h{display:flex;align-items:center;gap:10px}.tver-h b{font:500 18px Outfit,sans-serif}.tver-d{width:12px;height:12px;border-radius:50%}
.tver ul{margin:8px 0 0;padding:0;list-style:none;display:grid;gap:4px}.tver li{padding-left:22px;position:relative;font-size:13.5px}.tver li::before{position:absolute;left:0;font-weight:700}
.t-ok::before{content:'✓';color:#1baf7a}.t-warn::before{content:'!';color:#d68910;left:5px!important}.t-bad::before{content:'✕';color:#c0392b}
.tcd{border-top:3px solid var(--tc,#e4e3df)}.tcd h4{margin-top:0}.tcd .kp b span{font:inherit;color:inherit}.tcd .kp b span.pos{color:#1baf7a}.tcd .kp b span.neg{color:#c0392b}
.tbar{height:8px;background:#f0efeb;border-radius:5px;overflow:hidden;min-width:50px}.tbar i{display:block;height:100%;border-radius:5px}
.tstk{display:flex;height:22px;border-radius:7px;overflow:hidden;margin:0 0 10px}.tstk i{display:block;height:100%}
.tdot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;vertical-align:middle}
.tpl td{vertical-align:middle}
.ttop{display:grid;gap:8px}.ttop-r{display:grid;grid-template-columns:22px 52px 1fr auto;gap:10px;align-items:center}.ttop-n{font:500 15px Outfit,sans-serif;color:#8a8f94;text-align:center}
.ttop img,.ttop-i{width:52px;height:52px;border-radius:9px;object-fit:cover;background:#f0efeb;display:block}.ttop-t{display:grid;gap:3px;min-width:0}.ttop-t b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ttop .n{text-align:right}
.iaop{margin-top:10px;background:#fff;border:1px solid #e4e3df;border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:1.5}.iaop>b{display:block;margin-bottom:4px;font:500 14px Outfit,sans-serif}.iaop small{display:block;margin-top:6px}
.eq-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.eq-c{display:grid;gap:3px;align-content:start;border:1px solid #e4e3df;border-top:3px solid var(--tc);border-radius:12px;padding:12px}.eq-t{font:600 14px Outfit,sans-serif}.eq-c .eq-n{font-size:24px}@media(max-width:700px){.eq-2{grid-template-columns:1fr}}
.rs-sp{display:inline-flex;align-items:flex-end;gap:2px;height:24px}.rs-sp i{display:block;width:7px;background:#8e5cd9;border-radius:2px}
.eq-blk{border:1px solid #e4e3df;border-left:4px solid #8e5cd9;border-radius:12px;padding:14px;margin:0 0 12px}.eq-proy{border-left-color:#9aa3ad;background:#fafaf8}.eq-dif{margin:0 0 12px;font-size:13.5px}
.dg-2b{display:grid;gap:3px}.dg-2b i{display:block;height:6px;border-radius:4px;min-width:2px}.dg-lg{font-weight:400;font-size:11.5px;color:#8a8f94;white-space:nowrap}.dg-lg i{display:inline-block;width:9px;height:9px;border-radius:2px;margin:0 3px 0 6px;vertical-align:middle}
.dg-t td{vertical-align:middle}.dg-s{display:inline-block;padding:2px 9px;border-radius:20px;font-size:12px;white-space:nowrap}.dg-ok{background:rgba(27,175,122,.12);color:#0f7a54}.dg-warn{background:rgba(214,137,16,.13);color:#8a5a00}.dg-bad{background:rgba(192,57,43,.1);color:#b42318}
</style>`);
})();
