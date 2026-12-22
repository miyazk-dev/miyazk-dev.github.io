'use strict';
const NAME='daytone-independent-shell-v2';
const FILES=['./','./index.html','./styles.css?v=1','./app.js?v=1','./icon.svg','./icon-192.png','./icon-512.png','./manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(NAME).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('daytone-independent-shell-')&&key!==NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url),scope=new URL(self.registration.scope);
  if(event.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  if(event.request.mode==='navigate') {
    event.respondWith(fetch(event.request).then(response=>response.ok?response:caches.match('./index.html')).catch(()=>caches.match('./index.html')));return;
  }
  const allowed=FILES.slice(2).some(file=>new URL(file,scope).href===url.href);
  if(allowed)event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
});
