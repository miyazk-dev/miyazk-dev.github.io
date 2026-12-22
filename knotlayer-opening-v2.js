(() => {
  'use strict';
  const panel=document.getElementById('kl-opening');
  if(!panel || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const meter=document.createElement('div');
  meter.className='kl-load-meter';
  const bar=document.createElement('progress');
  bar.max=100;bar.value=0;bar.setAttribute('aria-label','オープニング演出');
  const number=document.createElement('span');number.textContent='0%';number.className='kl-load-number';number.setAttribute('aria-hidden','true');
  meter.append(bar,number);
  const skip=panel.querySelector('button');
  panel.insertBefore(meter,skip||null);
  let frame=0,timer=0,closed=false;
  const close=()=>{closed=true;cancelAnimationFrame(frame);clearTimeout(timer);panel.hidden=true;panel.setAttribute('aria-hidden','true')};
  panel.hidden=false;panel.removeAttribute('aria-hidden');
  skip?.addEventListener('click',close,{once:true});
  window.addEventListener('pagehide',close,{once:true});
  const start=performance.now(),duration=1700;
  function advance(now){
    if(closed)return;
    const percent=Math.min(100,Math.floor((now-start)/duration*100));
    bar.value=percent;number.textContent=percent+'%';
    if(percent<100)frame=requestAnimationFrame(advance);
    else{clearTimeout(timer);panel.classList.add('kl-opening-out');timer=setTimeout(close,250)}
  }
  frame=requestAnimationFrame(advance);
  // Also guarantee a fast return to the page if rendering stalls.
  timer=setTimeout(close,2400);
})();
