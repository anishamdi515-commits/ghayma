// Page: network first (3 s), so every open gets the newest version; cache when offline.
// Other app files: cache first, refreshed in the background. Fetches bypass the HTTP cache,
// so an update never stores an old copy. Other sites (fonts, Firebase) are never touched.
const P='ghaymaapp-',C=P+'v13',F=['./','index.html','manifest.json','tips.json','tips.fr.json','tips.en.json','i18n.js','icon-192.png','icon-512.png'];
const fresh=u=>fetch(new Request(u,{cache:'no-cache'}));
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>fresh(u).then(r=>{if(r.ok)return c.put(u,r)})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  if(u.pathname.endsWith('/push.json'))return;
  if(r.mode==='navigate'){
    e.respondWith(caches.open(C).then(c=>{
      const net=fresh(u.pathname.endsWith('/')?u.pathname+'index.html':r.url).then(res=>{if(res.ok)c.put('index.html',res.clone());return res});
      const late=new Promise(ok=>setTimeout(ok,3000)).then(()=>c.match('index.html'));
      return Promise.race([net.catch(()=>c.match('index.html')),late.then(h=>h||net)]).then(x=>x||net)}));
    return}
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:true});
    const net=fresh(r.url).then(res=>{if(res.ok)c.put(r,res.clone());return res});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}
    return net.catch(()=>c.match('index.html'))}));
});
// Daily alerts from the server: title and body come in the message.
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}
  e.waitUntil(self.registration.showNotification(d.title||'غيمة',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',lang:d.lang||'ar',dir:d.lang&&d.lang!=='ar'?'ltr':'rtl',tag:'ghayma'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs)if('focus' in c)return c.focus();return self.clients.openWindow('./')}))});
