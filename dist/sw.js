'use strict';
// Only the game's own files belong in the offline copy. Never cache third-party media.
const NAME='neon-ronin-1bdee96c724fbd34';
const PATHS=["actors.js", "audio.js", "audio/bank.js", "audio/fx.wav", "audio/rooftops.mp3", "audio/theme.mp3", "city.js", "emblem.svg", "fonts/barlow-condensed.woff", "fonts/dm-mono.woff", "fonts/signs.woff", "fonts/space-grotesk.woff", "game.css", "game.js", "install.js", "logo.svg", "manifest.webmanifest", "ronin-192.png", "ronin-512.png", "ronin-maskable.png", "ronin.png", "run.js", "./"];
const ROOT=new URL('./',self.location.href);
const FILES=PATHS.map(path=>new URL(path,ROOT).href);
const assets=new Set(FILES);
// Cache the canonical document. The host redirects index.html to the root.
const home=ROOT.href;
const index=new URL('index.html',ROOT).href;
function forNavigation(response,req){
 if(!response.redirected||req.mode!=='navigate')return response;
 // A cached redirect chain cannot satisfy a manual-redirect navigation.
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers:response.headers});
}
async function save(){
 const storage=await caches.open(NAME);
 // A new cache is not served until every required asset has been written.
 await storage.addAll(FILES.map(url=>new Request(url,{cache:'reload',credentials:'same-origin'})));
 const entries=await storage.keys();
 const keys=new Set(entries.map(entry=>entry.url));
 if(!FILES.every(url=>keys.has(url)))throw Error('Offline game incomplete');
 await self.skipWaiting();
}
self.addEventListener('install',e=>e.waitUntil(save()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 for(const name of await caches.keys()){
  if(name.startsWith('neon-ronin-')&&name!==NAME)await caches.delete(name);
 }
})()));
self.addEventListener('message',e=>{
 if(e.data!=='check-offline'||!e.ports[0])return;
 e.waitUntil((async()=>{
  let ready=false;
  try{
   const storage=await caches.open(NAME);
   const keys=new Set((await storage.keys()).map(entry=>entry.url));
   ready=FILES.every(url=>keys.has(url));
  }catch{}
  e.ports[0].postMessage({ready});
 })());
});
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==ROOT.origin)return;
 url.search='';url.hash='';
 const key=url.href===index?home:url.href;
 if(!assets.has(key))return;
 e.respondWith((async()=>{
  const storage=await caches.open(NAME);
  const saved=await storage.match(key,{ignoreVary:true});
  if(saved)return forNavigation(saved,req);
  const fresh=await fetch(key);
  if(fresh.ok&&!fresh.redirected)await storage.put(key,fresh.clone()).catch(()=>{});
  return forNavigation(fresh,req);
 })());
});
