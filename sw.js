// Przy zmianie plików aplikacji zwiększ numer wersji.
const CACHE='domowy-trener-v6';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('domowy-trener-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));
});
// Najpierw sieć (świeża wersja), a bez niej lub po 4 s kopia z telefonu.
// Wysyłki do Google (POST, inna domena) nie są przechwytywane.
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),4000);
    try{
      const res=await fetch(r.url,{signal:ctl.signal,cache:'no-cache'});
      if(!res.ok)throw new Error('HTTP '+res.status);
      await c.put(r,res.clone());
      return res;
    }catch(err){
      const hit=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('index.html'):null);
      if(hit)return hit;
      throw err;
    }finally{clearTimeout(t)}
  })());
});
