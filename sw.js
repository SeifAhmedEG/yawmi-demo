const V='yawmi-v4',F=['./','index.html','style.css','core.js','prayer.js','cities.js','i18n.js','app.js','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(F)));self.skipWaiting()});
// On activation drop old caches. If an older version's cache existed, reload open pages once so they stop showing the old cached app.
self.addEventListener('activate',e=>e.waitUntil((async()=>{const k=await caches.keys();const old=k.filter(x=>x!==V);await Promise.all(old.map(x=>caches.delete(x)));await self.clients.claim();
 if(old.length){const cl=await self.clients.matchAll({type:'window'});cl.forEach(c=>{try{c.navigate(c.url)}catch(_){}})}})()));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
