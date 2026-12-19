const CACHE='strength-tracker-v19-sidequest-scope';
const ASSETS=['./','./index.html','./style.css?v=2.14','./model.js?v=2.14','./app.js?v=2.14','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const INDEX=new URL('./index.html',self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(a=>new Request(new URL(a,self.registration.scope).href,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&k.startsWith('strength-tracker-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope)||url.href.startsWith(new URL('./sidequest/',self.registration.scope).href))return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE),navigation=e.request.mode==='navigate',isVersionCheck=url.searchParams.has('version-check');
  try{
   const response=await fetch(e.request,{cache:'no-store'});
   if(response.ok&&!isVersionCheck){
    if(navigation)await cache.put(INDEX,response.clone());
    else if(ASSETS.some(a=>new URL(a,self.registration.scope).href===url.href))await cache.put(e.request,response.clone());
   }
   return response;
  }catch(err){
   if(isVersionCheck)return Response.error();
   return (navigation?await cache.match(INDEX):await cache.match(e.request))||Response.error();
  }
 })());
});