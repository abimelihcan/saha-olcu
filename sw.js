/* İnternetsiz açılma. Program önce internetten denenir (güncel sürüm gelsin diye), olmazsa tabletteki kopya açılır.
   Çizimlere dokunmaz; onlar localStorage'da durur. Buradaki dosya listesi değişirse AD'ın sonundaki sayıyı artır. */
const ON='saha-olcu-',AD=ON+'2';
const ALAN='https://cdn.jsdelivr.net/npm/polygon-clipping@0.15.7/dist/polygon-clipping.umd.min.js';
const YAZI='https://fonts.googleapis.com/css2?family=Barlow:wght@500;600;700&display=swap';
/* eşitleme dosyaları; sürüm index.html'deki FBV ile aynı olmalı */
const FBV='https://www.gstatic.com/firebasejs/12.14.0/',ESIT=['app','auth','firestore-lite'].map(n=>FBV+'firebase-'+n+'.js');
const al=async(c,u,o)=>{const r=await fetch(u,o);if(!r.ok)throw new Error(u+' '+r.status);await c.put(u,r.clone());return r};
const dis=(c,u)=>al(c,u,{mode:'cors',credentials:'omit'});

self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(AD);
  await Promise.all([...['./','uygulama.webmanifest','simge-192.png','simge-512.png'].map(u=>al(c,u,{cache:'no-cache'})),dis(c,ALAN)]);
  /* yazı tipi inmezse program yine açılır, tabletin kendi yazısı kullanılır */
  try{const css=await(await dis(c,YAZI)).text();await Promise.all([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m=>dis(c,m[1])))}catch(x){}
  await Promise.all(ESIT.map(u=>dis(c,u).catch(()=>{})));
  await self.skipWaiting();
})()));

self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(ON)&&k!==AD)await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(q.mode==='navigate'){
    const yeni=caches.open(AD).then(c=>al(c,'./',{cache:'no-cache'}));
    e.waitUntil(yeni.catch(()=>{}));
    e.respondWith((async()=>{
      const eski=await(await caches.open(AD)).match('./');if(!eski)return yeni;
      /* zayıf çekimde 4 saniyeden fazla bekletme */
      return Promise.race([yeni.catch(()=>eski),new Promise(r=>setTimeout(r,4000,eski))]);
    })());
    return;
  }
  const disari=q.url===ALAN||q.url.startsWith(FBV)||u.host==='fonts.googleapis.com'||u.host==='fonts.gstatic.com';
  if(!disari&&u.origin!==location.origin)return;
  e.respondWith((async()=>{const c=await caches.open(AD);return await c.match(q.url)||(disari?dis(c,q.url):fetch(q))})());
});
