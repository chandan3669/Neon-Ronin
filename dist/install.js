'use strict';
(()=>{
 const id=name=>document.getElementById(name);
 const box=id('offlineBox'),status=id('offlineState'),hint=id('installHelp'),action=id('installGame');
 if(document.documentElement.hasAttribute('data-portable'))return;
 const standalone=matchMedia('(display-mode: standalone)');
 let installEvent,installed=standalone.matches||!!navigator.standalone;
 let stage='loading',worker;
 const online=()=>navigator.onLine!==false;
 function render(){
  const saved=stage==='saved',canInstall=saved&&!installed&&!!installEvent&&online();
  status.classList.toggle('ready',saved);
  status.textContent=saved?'Ready offline on this device':stage==='loading'?'Saving game files…':'Android installer available';
  action.hidden=!canInstall;
  id('getCopy').hidden=!online();
  id('fileHelp').hidden=!online();
  if(saved){
   if(installed)hint.textContent='Launch Neon Ronin from your home screen, even in airplane mode.';
   else if(!online())hint.textContent='This browser has a copy of the game. You can reopen this page while offline.';
   else if(canInstall)hint.textContent='Install Neon Ronin on your home screen. You can play both modes without a connection.';
   else hint.textContent='In Android Chrome, open the ⋮ menu and choose “Add to Home screen” or “Install app”.';
  }else if(!online()){
   status.textContent='No saved copy detected';
   hint.textContent='Keep playing in this tab. Reconnect to save an offline copy.';
  }else if(stage==='loading'){
   hint.textContent='Keep this page open until the game, artwork and sounds finish saving.';
  }else{
   hint.textContent='This browser hasn’t saved the game for offline use. Use the Android installer below.';
  }
  if(!saved&&online())id('getCopy').className='action primary';
  else id('getCopy').className='action second';
 }
 window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();installEvent=e;render();
 });
 window.addEventListener('appinstalled',()=>{
  installed=true;installEvent=null;render();
 });
 action.onclick=async()=>{
  if(!installEvent)return;
  const event=installEvent;installEvent=null;
  try{
   await event.prompt();
   const outcome=await event.userChoice;
   if(outcome.outcome==='accepted')installed=true;
  }catch{}
  render();
 };
 function verify(){
  const current=worker?.active;
  if(!current||current.state!=='activated')return;
  const pipe=new MessageChannel();
  pipe.port1.onmessage=e=>{
   pipe.port1.close();
   stage=e.data?.ready?'saved':'fallback';
   render();
  };
  current.postMessage('check-offline',[pipe.port2]);
 }
 id('offlineOpen').onclick=()=>{
  verify();render();box.showModal();box.scrollTop=0;
 };
 id('offlineClose').onclick=()=>box.close();
 box.addEventListener('click',e=>{
  if(e.target!==box)return;
  const r=box.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
 });
 async function register(){
  if(!('serviceWorker' in navigator)||!isSecureContext){stage='fallback';render();return}
  try{
   const sw=navigator.serviceWorker;
   sw.addEventListener('controllerchange',verify);
   worker=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});
   sw.ready.then(reg=>{worker=reg;verify()});
   const track=()=>{
    const incoming=worker.installing;
    if(!incoming)return;
    incoming.addEventListener('statechange',()=>{
     if(incoming.state==='activated')verify();
     if(incoming.state==='redundant'&&!worker.active){stage='fallback';render()}
    });
   };
   track();worker.addEventListener('updatefound',track);
   verify();
  }catch{stage='fallback';render()}
 }
 window.addEventListener('offline',render);
 window.addEventListener('online',()=>{render();if(!worker)register();else verify()});
 setTimeout(()=>{if(stage==='loading'){stage='fallback';render()}},30000);
 register();
})();
