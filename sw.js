// 네트워크 우선, 끊기면 저장본 사용 (현장 통신 불안정 대비)
const C='dt-v10';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','std.json','archive.json','manifest.json','icon-192.png']).catch(()=>{})))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.hostname.includes('googleapis.com')&&u.pathname.includes('generateContent'))return;
  e.respondWith(fetch(r).then(res=>{if(res.ok&&(u.origin===location.origin||u.hostname.includes('cdnjs')||u.hostname.includes('fonts.g'))){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:u.pathname.endsWith('.json')})))});
