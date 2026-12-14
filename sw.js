// Quran Eternal V4.1: canonical navigation cache and safe redirect handling.
const FILES=["app.js", "core-01.js", "core-02.js", "core-03.js", "core-04.js", "core-05.js", "core-06.js", "core-07.js", "en-01.js", "en-02.js", "en-03.js", "en-04.js", "en-05.js", "en-06.js", "en-07.js", "icon-192.png", "icon-512.png", "manifest.webmanifest", "reader.js", "ur-01.js", "ur-02.js", "ur-03.js", "ur-04.js", "ur-05.js", "ur-06.js", "ur-07.js", "ur-08.js", "ur-09.js", "ur-10.js", "ur-11.js", "ur-12.js", "ur-13.js", "ur-14.js", "ur-15.js", "ur-16.js", "ur-17.js", "ur-18.js", "ur-19.js", "ur-20.js", "ur-21.js", "ur-22.js", "ur-23.js", "ur-24.js", "ur-25.js", "ur-26.js"];
const SCOPE=self.registration.scope;
const HOME=new URL('./',SCOPE).href;
const INDEX=new URL('index.html',SCOPE).href;
const URLS=[HOME,...FILES.map(n=>new URL(n,SCOPE).href)];
const PREFIX='qe-reader-'+SCOPE+'-';
const CACHE=PREFIX+'v41-navigation-20261213';
// Cached HTML must not retain redirect metadata: navigation requests use redirect:manual.
async function safeHTML(response){
  if(!response.ok || !(response.headers.get('content-type')||'').toLowerCase().includes('text/html')) throw new Error('Reader HTML unavailable');
  return new Response(await response.arrayBuffer(),{status:200,headers:{'Content-Type':'text/html; charset=utf-8'}});
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try {
    const home=await safeHTML(await fetch(HOME,{cache:'reload',redirect:'follow'}));
    await cache.put(HOME,home);
    await cache.addAll(URLS.slice(1).map(url=>new Request(url,{cache:'reload'})));
    // Activate this corrective release only after a complete successful cache install.
    await self.skipWaiting();
  }catch(e){await caches.delete(CACHE);throw e;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  const nav=event.request.mode==='navigate'&&(url.pathname===new URL(HOME).pathname||url.pathname===new URL(INDEX).pathname);
  const key=nav?HOME:url.href;
  if(!URLS.includes(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const hit=await cache.match(key);
    if(hit)return nav&&hit.redirected?safeHTML(hit):hit;
    if(nav){try{return await safeHTML(await fetch(HOME,{redirect:'follow'}));}catch(e){return new Response('Quran Eternal is not cached yet. Please reconnect and reopen the website.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}}
    return fetch(event.request);
  })());
});
self.addEventListener('message',event=>{if(event.data?.type==='APPLY_UPDATE'){event.waitUntil(self.skipWaiting());return}if(event.data?.type==='CHECK_CACHE')event.waitUntil((async()=>{const cache=await caches.open(CACHE);const checks=await Promise.all(URLS.map(url=>cache.match(url)));event.source?.postMessage({type:'CACHE_STATUS',ready:checks.every(Boolean)})})())});
