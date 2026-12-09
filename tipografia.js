/* ---------- Tipografía del panel: una sola letra (Geist), sin mayúsculas sostenidas y sólo 3 tamaños ----------
   Título 20 px · Subtítulo 15 px · Información 13 px. La negrita se usa para destacar. Los gráficos (svg) quedan como están. */
(function(){const s=document.createElement('style');s.id='tipo3';s.textContent=`
:where(body,body *:not(svg):not(svg *)){font-family:"Geist",-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif!important;text-transform:none!important;letter-spacing:normal!important}
:where(body *:not(svg):not(svg *)){font-size:13px!important}
h1,h2,#tnt,#m>.bar>b:first-child,#m .bar.ihd>b,[style*="20px Outfit"],[style*="22px Outfit"],[style*="26px"],[style*="18px Outfit"]{font-size:20px!important;line-height:1.25!important}
h3,h4,.bx-h h3,.eq-t,.eq-n,.kp b,.ik b,.kq b,.card.kp b,.tver-h b,dialog h3,dialog h4{font-size:15px!important;line-height:1.3!important}
h3,h4{font-weight:600!important}
`;document.head.appendChild(s)})();
