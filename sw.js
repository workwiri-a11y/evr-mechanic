// network-first: always get the newest version, fall back to cache when offline
const C='evr-v44';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','styles.css','app.js','config.js','manifest.json','icon-192.png','logo.png'])).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});

/* แจ้งเตือนเข้าโทรศัพท์: หลังบ้านส่งสัญญาณมา แล้วมาอ่านข้อความล่าสุดไปแสดง */
async function auth(){try{const r=await (await caches.open('evr-auth')).match('auth');return r?await r.json():null}catch(_){return null}}
const apple=/iPhone|iPad|Macintosh/.test(self.navigator.userAgent)&&!/Chrome|Android/.test(self.navigator.userAgent);
self.addEventListener('push',e=>e.waitUntil((async()=>{
  let n=null;const a=await auth();
  if(a&&a.api&&a.token){try{const ac=new AbortController();setTimeout(()=>ac.abort(),8000);
    const r=await fetch(a.api,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'pushPeek',token:a.token}),signal:ac.signal});
    const j=await r.json();n=(j.notes||[])[0]||null}catch(_){}}
  n=n||{title:'EVR',body:'มีการแจ้งเตือนใหม่ แตะเพื่อเปิดแอป',url:'',tag:'evr'};
  const L=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  // เปิดแอปอยู่ตรงหน้า: เด้งแบนเนอร์ในแอปแทน (เหมือนไลน์) ไม่ต้องขึ้นแจ้งเตือนซ้ำ
  if(!apple&&L.some(c=>c.visibilityState==='visible'&&c.focused)){L.forEach(c=>c.postMessage({sync:1}));return}
  L.forEach(c=>c.postMessage({sync:1}));
  const tag=n.tag||'evr';let lines=[n.body||''];
  // ข้อความจากคนเดิมหลายข้อความ: รวมเป็นอันเดียว แสดงหลายบรรทัด
  try{const old=await self.registration.getNotifications({tag});if(old[0]&&old[0].data&&old[0].data.lines&&tag.startsWith('chat-'))lines=old[0].data.lines.concat(lines).slice(-5)}catch(_){}
  const cnt=lines.length;
  await self.registration.showNotification((n.title||'EVR')+(cnt>1?' ('+cnt+')':''),{body:lines.join('\n'),tag,renotify:true,icon:'icon-192.png',badge:'icon-192.png',vibrate:[80,40,80],timestamp:Date.now(),data:{url:n.url||'',lines}});
  try{const all=await self.registration.getNotifications();const t=all.reduce((s,x)=>s+((x.data&&x.data.lines||[1]).length),0);if(self.navigator.setAppBadge)self.navigator.setAppBadge(t)}catch(_){}
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();const go=e.notification.data?.url||'',url=new URL('./'+go,self.registration.scope).href;
  e.waitUntil((async()=>{const L=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of L){if(c.url.startsWith(self.registration.scope)){try{await c.focus()}catch(_){}c.postMessage({go});return}}
    await self.clients.openWindow(url)})())});
