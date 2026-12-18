const C='hollandi500-v16';
const ASSETS=['./','./index.html','./app.js','./data.js','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c=>Promise.all(ASSETS.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  const same=url.origin===location.origin;
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).then(res=>{
      if(res&&res.status===200){const cp=res.clone();caches.open(C).then(c=>c.put('./index.html',cp));}
      return res;
    }).catch(()=>caches.match('./index.html').then(r=>r||caches.match('./'))));
    return;
  }
  // code + data: network first so new content shows up, cache as offline fallback
  if(same && /\.(js|json|webmanifest)$/.test(url.pathname)){
    e.respondWith(fetch(req).then(res=>{
      if(res&&res.status===200){const cp=res.clone();caches.open(C).then(c=>c.put(req,cp));}
      return res;
    }).catch(()=>caches.match(req)));
    return;
  }
  e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{
    if(res&&res.status===200&&res.type==='basic'){const cp=res.clone();caches.open(C).then(c=>c.put(req,cp));}
    return res;
  }).catch(()=>caches.match('./index.html'))));
});
