/* FORMA Concept · Fresno. Adaptado para la tienda (página de una sola pantalla): window.FormaScrollInit() se llama cada vez que se dibuja el inicio y apaga las escenas que ya no están. */
window.FormaScrollInit=function(){
  (window.__formaScenes||[]).forEach(r=>{if(!r.isConnected&&r.formaScroll)r.formaScroll.destroy()});window.__formaScenes=[...document.querySelectorAll('[data-forma-scroll]')];
(() => {
  'use strict';
  const clamp = value => Math.max(0, Math.min(1, value));
  const segment = (p, start, end) => clamp((p - start) / (end - start));
  const smooth = p => p * p * (3 - 2 * p);
  const outCubic = p => 1 - (1 - p) ** 3;
  document.querySelectorAll('[data-forma-scroll]').forEach(root => {
    if (root.formaScroll) return;
    const pin = root.querySelector('.forma-pin');
    const canvas = root.querySelector('.forma-canvas');
    const chair = root.querySelector('.forma-chair');
    const hint = root.querySelector('[data-forma-hint]');
    const complete = root.querySelector('[data-forma-complete]');
    const replay = root.querySelector('[data-forma-replay]');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0, lastProgress = -1, start = 0, distance = 1, fall = 900, tableFall = 40;
    let disposed = false;
    const set = (key, value) => root.style.setProperty(key, value);
    function render(p) {
      const c = outCubic(segment(p, 0.10, 0.45));
      const t = outCubic(segment(p, 0.43, 0.68));
      const chairLanded = smooth(segment(p, 0.445, 0.53));
      const tableLanded = smooth(segment(p, 0.675, 0.76));
      const signature = smooth(segment(p, 0.82, 0.97));
      set('--chair-y', `${-fall * (1 - c)}px`);
      set('--chair-opacity', chairLanded === 1 ? 0 : smooth(segment(p, 0.10, 0.18)));
      set('--chair-cover', 1 - chairLanded);
      set('--table-y', `${-tableFall * (1 - t)}px`);
      set('--table-opacity', tableLanded === 1 ? 0 : smooth(segment(p, 0.43, 0.59)));
      set('--table-cover', 1 - tableLanded);
      set('--table-feather', `${Math.max(0, (1 - t) * tableFall * 1.8)}px`);
      set('--intro-opacity', 1 - smooth(segment(p, 0.03, 0.17)));
      set('--signature-opacity', signature);
      set('--signature-y', `${14 * (1 - signature)}px`);
      set('--progress', p);
      root.dataset.progress = p.toFixed(3);
      if(hint)hint.textContent = motion.matches ? 'Colección Fresno' : p > 0.97 ? 'Objetos para habitar.' : 'Deslizá para descubrir';
      lastProgress = p;
    }
    function update() {
      raf = 0;
      if (disposed) return;
      const p = motion.matches ? 1 : clamp((window.scrollY - start) / distance);
      if (Math.abs(p - lastProgress) > 0.00005) render(p);
    }
    function schedule() { if (!raf && !disposed) raf = requestAnimationFrame(update); }
    function measure() {
      if (disposed) return;
      root.classList.toggle('is-reduced', motion.matches);
      start = root.getBoundingClientRect().top + window.scrollY;
      distance = Math.max(1, root.offsetHeight - pin.offsetHeight);
      fall = Math.max(canvas.clientHeight, chair.offsetHeight) + 50;
      tableFall = Math.min(42, canvas.clientHeight * 0.075);
      lastProgress = -1;
      schedule();
    }
    function goTo(progress) {
      window.scrollTo({top: start + clamp(progress) * distance, behavior: motion.matches ? 'auto' : 'smooth'});
    }
    const onComplete = () => goTo(1);
    const onReplay = () => goTo(0);
    if(complete)complete.addEventListener('click', onComplete);
    if(replay)replay.addEventListener('click', onReplay);
    root.classList.add('is-enhanced');
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', measure, {passive:true});
    window.addEventListener('pageshow', measure);
    motion.addEventListener('change', measure);
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(canvas);
    measure();
    Promise.all([...root.querySelectorAll('img')].map(img => img.decode().catch(() => {}))).then(measure);
    root.formaScroll = {
      goTo,
      refresh: measure,
      get progress() { return Math.max(0, lastProgress); },
      destroy() {
        disposed = true;
        cancelAnimationFrame(raf);
        resizeObserver.disconnect();
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', measure);
        window.removeEventListener('pageshow', measure);
        motion.removeEventListener('change', measure);
        if(complete)complete.removeEventListener('click', onComplete);
        if(replay)replay.removeEventListener('click', onReplay);
        root.classList.remove('is-enhanced','is-reduced');
        render(1);
        delete root.formaScroll;
      }
    };
  });
})();
};
if(document.readyState!=='loading')window.FormaScrollInit();else document.addEventListener('DOMContentLoaded',window.FormaScrollInit);
