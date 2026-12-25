const V='kesef-v20';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png','icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='kesef-flags').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    // app files: network first so updates arrive, cache as fallback for offline
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('index.html'))));
  }else if(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(u.host)||u.href.startsWith('https://www.gstatic.com/firebasejs/')){
    // fonts and PDF libraries: cache first
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res})));
  }
});

/* monthly reminder on the 10th: best effort through periodic background sync (installed app on Android) */
const FLAG='https://flags.local/salary',PAY='https://flags.local/payday';
async function payday(){const c=await caches.open('kesef-flags'),m=await c.match(PAY);const p=m?+(await m.text()):10;return p===1?1:10}
async function remind(){
  const d=new Date(),P=await payday();if(d.getDate()<P)return;
  const ym=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
  const c=await caches.open('kesef-flags'),m=await c.match(FLAG),done=m?await m.text():'';
  if(done>=ym)return;
  await self.registration.showNotification(P===1?'חודש חדש':'יום משכורת',{body:P===1?'הגיע ה-1 לחודש: לעדכן את היתרה ולפתוח חודש חדש.':'הגיע ה-10 לחודש: לעדכן את היתרה ואת סכום המשכורת.',icon:'icon-192.png',badge:'icon-192.png',tag:'salary',lang:'he',dir:'rtl',data:{url:'./#salary'}});
  await c.put(FLAG,new Response(ym));
}
self.addEventListener('periodicsync',e=>{if(e.tag==='kesef-salary')e.waitUntil(remind())});
self.addEventListener('message',e=>{if(e.data&&e.data.payday)e.waitUntil(caches.open('kesef-flags').then(c=>c.put(PAY,new Response(String(e.data.payday)))));if(e.data==='salary-done')e.waitUntil((async()=>{const d=new Date(),ym=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');const c=await caches.open('kesef-flags');await c.put(FLAG,new Response(ym))})())});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'./';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{for(const w of ws){if('focus' in w){w.navigate(url).catch(()=>{});return w.focus()}}return self.clients.openWindow(url)}))});
