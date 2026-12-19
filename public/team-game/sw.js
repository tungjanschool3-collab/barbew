const cacheName='barbew-show-shell-25'
const base=new URL('./',self.location.href)
const files=['./','library.mjs?v=22','barbew-title.png','game.css?v=listen25','game.js?v=listen25','model.mjs?v=focus18','cloud.js?v=4','stats.mjs','levels.mjs?v=focus18','portraits.js?v=2','game.webmanifest','sarabun/files/sarabun-thai-700-normal.woff2','sarabun/files/sarabun-latin-700-normal.woff2']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(files.map(f=>new Request(new URL(f,base),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('barbew-show-shell-')&&name!==cacheName)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return
 const page=url.pathname===base.pathname||url.pathname===base.pathname+'index.html'
 if(!page&&!files.some(f=>new URL(f,base).pathname===url.pathname))return
 const key=page?base.href:req
 e.respondWith((async()=>{
   const cache=await caches.open(cacheName)
   try{
     const response=await fetch(req)
     if(response.ok&&!response.redirected)await cache.put(key,response.clone()).catch(()=>{})
     if(response.status<500)return response
   }catch{}
   return (await cache.match(key))||Response.error()
 })())
})
