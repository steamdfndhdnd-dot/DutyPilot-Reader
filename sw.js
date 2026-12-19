const id='50f7fbeec8f8', bundle=["index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
const scope=self.registration.scope, prefix='dutybook-'+scope+'-', cacheName=prefix+id;
const urls=bundle.map(f=>new URL(f,scope).href);
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
 const c=await caches.open(cacheName);
 await c.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
 const html=await (await c.match(urls[0])).text();
 if(!html.includes('content="'+id+'"'))throw Error('Inconsistent reader version');
 await self.skipWaiting();
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k);
 await self.clients.claim()
})()));
self.addEventListener('message',ev=>{
 if(ev.data!=='status')return;
 ev.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  const ready=(await Promise.all(urls.map(u=>cache.match(u)))).every(Boolean);
  ev.ports[0].postMessage({id,ready})
 })())
});
self.addEventListener('fetch',ev=>{
 if(ev.request.method!=='GET')return;
 const u=new URL(ev.request.url);u.search='';u.hash='';
 const url=u.href===scope?urls[0]:u.href;
 if(!urls.includes(url))return;
 ev.respondWith((async()=>{
  const c=await caches.open(cacheName), hit=await c.match(url);
  if(hit)return hit;
  const r=await fetch(url,{cache:'reload'});
  if(r.ok)await c.put(url,r.clone());
  return r;
 })())
})