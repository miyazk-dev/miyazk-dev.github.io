(() => {
  'use strict';
  const panel=document.getElementById('kl-opening');
  if(!panel || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let timer=0;
  const close=()=>{clearTimeout(timer);panel.hidden=true;panel.setAttribute('aria-hidden','true')};
  panel.hidden=false;panel.removeAttribute('aria-hidden');
  panel.querySelector('button')?.addEventListener('click',close,{once:true});
  window.addEventListener('pagehide',close,{once:true});
  timer=setTimeout(close,950);
})();
