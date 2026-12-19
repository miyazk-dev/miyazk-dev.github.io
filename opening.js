(() => {
  'use strict';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const navigation = performance.getEntriesByType('navigation')[0];
  if (motion.matches || document.hidden || location.hash ||
      navigation?.type === 'back_forward' || performance.now() > 850) return;

  const layer = document.createElement('div');
  layer.className = 'site-opening';
  layer.dataset.stage = '0';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<div class="site-opening-panel"><div class="site-opening-data"><span>MIYAZK DEV</span><span class="site-opening-number">0%</span></div><div class="site-opening-track"><div class="site-opening-bar"></div></div></div>';
  document.body.append(layer);

  const number = layer.querySelector('.site-opening-number');
  let active = true;
  let paintReady = false;
  let pageReady = document.readyState === 'complete';
  let opening = false;
  let removalTimer = 0;
  const began = performance.now();
  let finishTimer;
  const maxTimer = setTimeout(remove, 2200);

  function remove() {
    if (!active) return;
    active = false;
    clearTimeout(maxTimer);
    clearTimeout(removalTimer);
    clearTimeout(finishTimer);
    layer.remove();
    document.body.classList.remove('site-reveal');
    window.removeEventListener('load', loaded);
    window.removeEventListener('pagehide', remove);
    document.removeEventListener('visibilitychange', visibility);
    document.removeEventListener('keydown', remove);
    document.removeEventListener('pointerdown', remove);
    motion.removeEventListener?.('change', remove);
  }

  function visibility() { if (document.hidden) remove(); }

  function stage(value) {
    layer.dataset.stage = String(value);
    number.textContent = value + '%';
  }

  function loaded() {
    pageReady = true;
    finishIfReady();
  }

  function finishIfReady() {
    if (!active || opening || !paintReady || !pageReady) return;
    opening = true;
    finishTimer = setTimeout(showReady, Math.max(0, 980 - (performance.now() - began)));
  }

  function showReady() {
    if (!active) return;
    stage(100);
    // Paint the real load milestone before opening the panels.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!active) return;
      removalTimer = setTimeout(() => {
        if (!active) return;
        layer.classList.add('is-open');
        document.body.classList.add('site-reveal');
        removalTimer = setTimeout(remove, 420);
      }, 200);
    }));
  }

  window.addEventListener('load', loaded, { once: true });
  window.addEventListener('pagehide', remove, { once: true });
  document.addEventListener('visibilitychange', visibility);
  document.addEventListener('keydown', remove, { once: true });
  document.addEventListener('pointerdown', remove, { once: true });
  motion.addEventListener?.('change', remove, { once: true });

  // This deferred script runs only after the document has been parsed.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!active) return;
    stage(50);
    requestAnimationFrame(() => {
      paintReady = true;
      finishIfReady();
    });
  }));
})();
