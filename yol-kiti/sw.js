const C='yk-v1-20261224';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['/yol-kiti/','/yol-kiti/manifest.webmanifest','/yol-kiti/icons/icon-192.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(n=>{caches.open(C).then(c=>c.put('/yol-kiti/',n.clone()));return n}).catch(()=>caches.match('/yol-kiti/')));return}
 e.respondWith(caches.match(r).then(h=>h||fetch(r).then(n=>{if(n.ok||n.type==='opaque'){const k=n.clone();caches.open(C).then(c=>c.put(r,k))}return n})))});
