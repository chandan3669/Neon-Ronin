'use strict';
// Run the deployed worker with in-memory cache storage and no network.
const vm = require('node:vm'),fs = require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const root='https://app.example/',dir=path.join(__dirname,'..','dist');
const listeners={},db=new Map(),cache={
 async addAll(requests){
  for(const req of requests){
   const u=new URL(req.url);assert.equal(u.origin,new URL(root).origin);
   const name=u.pathname.slice(1)||'index.html';
   assert.notEqual(req.url,root+'index.html','Precache the canonical home address');
   const content=fs.readFileSync(path.join(dir,name));
   db.set(req.url,new Response(content));
  }
 },
 async keys(){return Array.from(db.keys(),url=>new Request(url))},
 async match(url){return db.get(url)?.clone()}
};
const scope={
 self:{location:{href:root+'sw.js'},clients:{claim:async()=>{}},skipWaiting:async()=>{},addEventListener(name,cb){listeners[name]=cb}},
 caches:{open:async()=>cache,keys:async()=>[]},
 fetch:()=>{throw Error('The network is offline')},Response,Request,URL
};
vm.runInNewContext(fs.readFileSync(path.join(dir,'sw.js'),'utf8'),scope);
const invoke=(type,detail={})=>new Promise((resolve,reject)=>{
 try{listeners[type]({...detail,waitUntil:resolve,respondWith:resolve})}catch(e){reject(e)}
});
const page=url=>invoke('fetch',{request:{url,method:'GET',mode:'navigate',redirect:'manual'}});
async function ready(){
 let status;
 await invoke('message',{data:'check-offline',ports:[{postMessage:data=>status=data.ready}]});
 return status;
}
(async()=>{
 assert.equal(await ready(),false);
 await invoke('install');await invoke('activate');
 assert.equal(await ready(),true);
 assert(db.has(root));assert(db.has(root+'audio/fx.wav'));
 for(const url of db.keys()){
  const saved=await invoke('fetch',{request:new Request(url)});
  assert.equal(saved.status,200);
  assert((await saved.arrayBuffer()).byteLength>0);
 }
 for(const endpoint of ['','index.html','?mode=endless','?source=launcher']){
  const html=await page(root+endpoint);
  assert.match(await html.text(),/id="world"/);
 }
 const normal=cache.match;
 cache.match=async url=>{
  const saved=await normal(url);
  Object.defineProperty(saved,'redirected',{value:true});
  return saved;
 };
 const fixed=await page(root);
 assert.equal(fixed.redirected,false);
 assert.match(await fixed.text(),/id="game"/);
 let captured=false;
 for(const url of ['https://www.youtube-nocookie.com/embed/KvMY1uzSC1E',root+'Neon-Ronin-Offline.zip']){
  listeners.fetch({request:new Request(url),respondWith(){captured=true}});
 }
 assert.equal(captured,false);
 const count=db.size;db.delete(root+'audio/fx.wav');
 assert.equal(await ready(),false);
 console.log('Passed offline launch, shared mode, redirect, media isolation and missing-file tests for',count,'assets');
})().catch(e=>{console.error(e);process.exitCode=1});
