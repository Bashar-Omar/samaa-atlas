// Cache only the public shell. Location, searches and meteorological data stay network-only.
const cacheName='samaa-shell-2';
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(['./','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('samaa-shell-')&&key!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
  const nav=req.mode==='navigate';
  if(!nav&&!['script','style','image','manifest'].includes(req.destination))return;
  const key=nav?'./':req;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try{
      const response=await fetch(req);
      if(response.ok && (!nav||u.pathname==='/')) await cache.put(key,response.clone()).catch(()=>{});
      return response;
    }catch{return await cache.match(key)||Response.error();}
  })());
});
