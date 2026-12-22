'use strict';
const SCOPE=new URL(self.registration.scope);
const PREFIX='knotlayer-study-shell:'+SCOPE.pathname+':';
const NAME=PREFIX+'v2';
const FILES=['./','./index.html','./styles.css?v=3','./app.js?v=3','./icon.svg','./icon-192.png','./icon-512.png','./manifest.webmanifest'];
const INDEX=new URL('./index.html',SCOPE).href;
self.addEventListener('install',event=>event.waitUntil(caches.open(NAME).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==SCOPE.origin||!url.pathname.startsWith(SCOPE.pathname))return;
  if(event.request.mode==='navigate') {
    let hit=()=>caches.open(NAME).then(cache=>cache.match(INDEX));
    event.respondWith(fetch(event.request).then(response=>response.ok?response:hit()).catch(hit));return;
  }
  const allowed=FILES.slice(2).some(file=>new URL(file,SCOPE).href===url.href);
  if(allowed)event.respondWith(caches.open(NAME).then(cache=>cache.match(event.request)).then(cached=>cached||fetch(event.request)));
});
