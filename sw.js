// network-first: always get the newest version, fall back to cache when offline
const C='evr-v27';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','styles.css','app.js','config.js','manifest.json','icon-192.png','logo.png'])).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});

/* แจ้งเตือนเข้าโทรศัพท์: หลังบ้านส่งสัญญาณมา แล้วมาอ่านข้อความล่าสุดไปแสดง */
async function auth(){try{const r=await (await caches.open('evr-auth')).match('auth');return r?await r.json():null}catch(_){return null}}
self.addEventListener('push',e=>e.waitUntil((async()=>{
  let n=null;const a=await auth();
  if(a&&a.api&&a.token){try{const ac=new AbortController();setTimeout(()=>ac.abort(),8000);
    const r=await fetch(a.api,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'pushPeek',token:a.token}),signal:ac.signal});
    const j=await r.json();n=(j.notes||[])[0]||null}catch(_){}}
  n=n||{title:'EVR',body:'มีการแจ้งเตือนใหม่ แตะเพื่อเปิดแอป',url:'',tag:'evr'};
  await self.registration.showNotification(n.title||'EVR',{body:n.body||'',tag:n.tag||'evr',renotify:true,icon:'icon-192.png',badge:'icon-192.png',data:{url:n.url||''}});
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL('./'+(e.notification.data?.url||''),self.registration.scope).href;
  e.waitUntil((async()=>{const L=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of L){if(c.url.startsWith(self.registration.scope)){await c.focus();try{await c.navigate(url)}catch(_){c.postMessage({go:e.notification.data?.url||''})}return}}
    await self.clients.openWindow(url)})())});
