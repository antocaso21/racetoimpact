const CACHE='race-to-impact-v3.1';
const CORE=[
  './','./how-to-play/','./team/','./strategy/','./report/','./intelligence/','./about/',
  './assets/css/app.css','./assets/js/data.js','./assets/js/app.js','./manifest.webmanifest',
  './assets/img/favicon.svg','./assets/img/icon-192.png','./assets/img/icon-512.png',
  './assets/img/race.webp','./assets/img/race-sm.webp','./assets/img/lab.webp','./assets/img/lab-sm.webp',
  './assets/img/carbon.webp','./assets/img/carbon-sm.webp','./assets/img/freight.webp','./assets/img/freight-sm.webp',
  './assets/img/factory.webp','./assets/img/factory-sm.webp','./assets/img/solar.webp','./assets/img/solar-sm.webp',
  ...Array.from({length:20},(_,i)=>`./strategy/case-${String(i+1).padStart(2,'0')}/`)
];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==location.origin)return;
  event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));return response}).catch(()=>event.request.mode==='navigate'?caches.match('./'):undefined)));
});
