'use strict';
(()=>{
const $=id=>document.getElementById(id),root=$('game'),screen=$('world'),ctx=screen.getContext('2d',{alpha:false}),rain=$('rain'),drops=rain.getContext('2d');
const read=(name,def)=>{try{return localStorage.getItem('neonronin.'+name)??def}catch{return def}};
const write=(name,v)=>{try{localStorage.setItem('neonronin.'+name,v)}catch{}};
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const fmt=n=>String(n).padStart(6,'0');
let mode='title',run=null,best=0,sound=read('sound','on')!=='off';
let endless=new URLSearchParams(location.search).get('mode')==='endless';
let day='',bestKey='best',beforeMix='title',testVoice=0,newBest=false;
const dayKey=()=>new Date().toISOString().slice(0,10);
function selectMode(infinite,notify=true){
 endless=infinite;day=dayKey();bestKey=endless?'endless.'+day:'best';
 best=Number(read(bestKey,0))||0;
 $('campaign').setAttribute('aria-pressed',!endless);
 $('endless').setAttribute('aria-pressed',endless);
 $('bestTag').textContent=endless?'Daily best':'Best score';
 $('best').textContent=fmt(best);
 $('objective').textContent=endless?'Run as far as you can. Each wave gets faster. Everyone gets the same course until midnight UTC.':'Cross three sectors and destroy the gunship. Your ronin runs automatically.';
 if(notify)Synth.effect('press');
}
const cabinet=$('cabinet');
const localCopy=document.documentElement.hasAttribute('data-portable')||location.protocol==='file:';
function openMixer(){
 if(mode==='mixer')return;
 beforeMix=mode;
 setMode('mixer');Synth.unlock();Synth.fade(1);Synth.effect('press');mixReadout();
 $('mixDone').textContent=beforeMix==='play'?'Resume run':'Done';
}
function closeMixer(){
 if(mode!=='mixer')return;
 setMode(beforeMix);previous=performance.now();Synth.fade(beforeMix==='paused'?.2:1);Synth.effect('press');
}
function mixReadout(){
 const values=Synth.meter();
 for(let i=0;i<16;i++){
  const v=values[i]||0;
  $('visualizer').children[i].style.transform='scaleY('+Math.max(.07,v)+')';
 }
 value('songName',Synth.label());
 $('mixTest').disabled=!sound||!Synth.mix.fx;
}
async function copyChallenge(){
 const url=new URL(localCopy?'https://neon-ronin-kairo-86.edgyatlas256.chatgpt.site/':location.href);url.search=endless?'?mode=endless':'';url.hash='';
 const name=endless?'Endless ('+day+' UTC)':'Campaign';
 const challenge='I scored '+run.score.toLocaleString('en-US')+' in Neon Ronin '+name+' and ran '+run.meters+' m. Can you beat me? '+url.href;
 const button=$('share').querySelector('span'),field=$('challenge');
 field.value=challenge;field.hidden=false;
 field.scrollIntoView({block:'nearest'});
 try{
  await navigator.clipboard.writeText(challenge);button.textContent='Challenge copied';Synth.effect('press');
 }catch{
  field.focus();field.select();
  button.textContent='Copy text below';
 }
}
let W=520,H=292,G=219,X=114,anim=0,particles=[],texts=[],ghosts=[],shake=0,red=0,freeze=0,signal=0,flash=0,previous=0,bank=0;
const STEP=1/120, rnd=Math.random;
let rainLines=[];
const bossX=()=>Math.round(Math.min(W-61,X+W*.52)),bossY=()=>G-97+Math.floor(Math.sin(run.time*2.55)*6);
const hearts=$('hearts');
for(let i=0;i<3;i++)hearts.insertAdjacentHTML('beforeend','<svg class="icon" aria-hidden="true"><use href="#heart"/></svg>');
function updateBest(){
 if(run&&run.score>best){best=run.score;write(bestKey,best)}
 $('best').textContent=fmt(best);
}
function soundBtn(){
 for(const id of ['sound','mixMute'])$(id).querySelector('use').setAttribute('href',sound?'#soundOn':'#soundOff');
 $('mixMute').querySelector('span').textContent=sound?'Mute all':'Unmute';
 let title=sound?'Mute sound':'Enable sound';$('sound').title=title+' (M)';$('sound').setAttribute('aria-label',title);Synth.set(sound);
}
function toggleSound(){
 sound=!sound;write('sound',sound?'on':'off');soundBtn();Synth.unlock();if(sound)Synth.effect('press');
}
async function fullscreen(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await cabinet.requestFullscreen({navigationUI:'hide'});
 }catch{
  try{if(!document.fullscreenElement)await cabinet.requestFullscreen()}catch{$('full').hidden=true}
 }
}
document.addEventListener('fullscreenchange',()=>{
 const active=!!document.fullscreenElement;
 $('full').querySelector('use').setAttribute('href',active?'#shrink':'#expand');
 $('full').setAttribute('aria-label',active?'Exit full screen':'Full screen');$('full').title=$('full').getAttribute('aria-label')+' (F)';
 resize();
});
if(!document.fullscreenEnabled||!cabinet.requestFullscreen)$('full').hidden=true;
function resize(){
 const w=Math.max(root.clientWidth,1),h=Math.max(root.clientHeight,1);
 const scale=Math.min(w/294,h/275,Math.sqrt(w*h/155000));
 W=Math.min(1250,Math.round(w/scale));H=Math.min(1080,Math.round(h/scale));
 G=Math.floor(H*(w/h<.92?.676:h<540?.74:.752));X=Math.max(68,Math.round(W*.218));
 screen.width=W;screen.height=H;ctx.imageSmoothingEnabled=false;
 rain.width=Math.min(w,1750);rain.height=Math.round(h*rain.width/w);
 rainLines=Array.from({length:Math.min(240,Math.floor(w*h/4800)+42)},()=>[rnd(),rnd(),rnd(),rnd()]);
 if(run){
  City.prepare(W,H,G,run.stage%3);
  run.launchX=bossX()-X;
  if(mode!=='title'&&mode!=='help')draw();
 }
}
function rainFrame(dt){
 const w=rain.width,h=rain.height;
 drops.clearRect(0,0,w,h);
 if(reduced||run)return;
 // Small foreground embers drift against the rain.
 for(let i=0;i<rainLines.length;i++){
  let a=rainLines[i];
  if(i%6===2){
   a[0]-=dt*(8+a[2]*16)/w;a[1]-=dt*(6+a[3]*11)/h;
   if(a[0]<0)a[0]+=1;if(a[1]<0)a[1]+=1;
   drops.fillStyle=i%4===2?'#4ad9ff':'#ff568f';
   drops.globalAlpha=(.4+.35*Math.sin(anim*1.5+i))*a[2];
   drops.fillRect(Math.floor(a[0]*w),Math.floor(a[1]*h),2+a[3]*4,2);
  }else{
   let speed=165+a[2]*465;
   a[0]-=dt*speed*.177/w;a[1]+=dt*speed/h;
   if(a[1]>1.04){a[1]=-.04;a[0]=rnd()}if(a[0]<0)a[0]+=1;
   let x=a[0]*w,y=a[1]*h,len=5+a[2]*16;
   drops.strokeStyle='#c3eaff';drops.globalAlpha=.05+a[3]*.27;
   drops.lineWidth=a[2]>.85?1.6:1;drops.beginPath();drops.moveTo(x,y);drops.lineTo(x-len*.18,y+len);drops.stroke();
  }
 }
 drops.globalAlpha=1;
}
function setMode(state){
 mode=state;root.dataset.mode=mode;
 const home=!run,play=mode==='play',dialog=!(play||mode==='title');
 $('cover').hidden=$('splash').hidden=!home;screen.hidden=home;$('rain').hidden=!home;
 $('hud').hidden=home;$('hold').hidden=!play;
 $('modal').hidden=!dialog;$('tools').hidden=dialog;$('help').hidden=mode!=='help';$('result').hidden=!dialog||mode==='help'||mode==='mixer';$('mixer').hidden=mode!=='mixer';
 $('splash').inert=dialog;$('hud').inert=dialog;
 if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
 if(dialog){const panel=$(mode==='help'?'help':mode==='mixer'?'mixer':'result');panel.scrollTop=0}
 bank=0;
}
function start(){
 Synth.unlock();
 if(day!==dayKey())selectMode(endless,false);
 run=new Run(event,endless,Number(day.replaceAll('-','')));newBest=false;particles=[];texts=[];ghosts=[];shake=flash=red=signal=freeze=0;
 $('cue').hidden=true;setMode('play');resize();
 run.tick(STEP);hud(true);draw();
 Synth.fade(1);Synth.effect('start');previous=performance.now();
}
function title(){
 if(run)updateBest();run=null;
 selectMode(endless,false);setMode('title');Synth.fade(1);Synth.effect('press');rainFrame(.01)
}
function report(state){
 const paused=state==='paused',won=state==='won',higher=run.score>best;
 if(!paused){newBest=higher;updateBest()}
 $('share').hidden=paused;$('pauseMix').hidden=!paused;$('challenge').hidden=true;
 $('share').querySelector('span').textContent='Copy challenge';
 $('endHits').textContent=run.kills+' defeated';
 $('endCombo').textContent='Best chain '+run.chainBest;
 const area=run.boss?'Gunship':(endless?'Wave ':'Sector ')+String(run.stage+1).padStart(2,'0');
 $('endScore').textContent=fmt(run.score);$('endDistance').textContent=run.meters+' m';$('endChips').textContent=run.shards;
 $('resultHint').textContent=paused?area:(endless?area+'  /  ':'')+(newBest?'New best score':'Best  '+fmt(best));
 $('resultTitle').textContent=paused?'Paused':won?'City cleared':'Run over';
 let tips={gap:'Jump near the edge. Jump again at the top of your arc.',gate:'Jump over a red gate or slash it just before impact.',drone:'Slash when the drone is about one blade length away.',high:'Stay low to run under high drones.',missile:'Stay on the roof and slash each incoming missile to reflect it.'};
 $('tip').textContent=paused?(run.boss?'Slash incoming missiles back at the gunship.':'Jump twice for wide gaps. Slash drones and red gates.'):won?'Gunship down. All three sectors are clear.':tips[run.hurt]||'Collect 20 shards to recover a heart.';
 $('next').querySelector('span').textContent=paused?'Resume':won?'Play again':'Retry';
 $('next').querySelector('use').setAttribute('href',paused?'#play':'#again');
 $('reset').hidden=!paused;
 setMode(state);Synth.fade(paused?.2:.65);
}
function pause(){
 if(mode!=='play'||run.done)return;
 Synth.effect('press');report('paused')
}
function resume(){
 if(mode!=='paused')return;
 setMode('play');Synth.unlock();Synth.effect('press');Synth.fade(1);previous=performance.now();
}
function showCue(title,label,time){
 $('cue').hidden=false;$('cue').querySelector('strong').textContent=title;$('cue').querySelector('span').textContent=label;signal=time;
}
function shards(x,y,color,n,force=1){
 for(let i=0;i<n;i++){
  let a=rnd()*Math.PI*2,v=(34+rnd()*112)*force,ttl=.17+rnd()*.27;
  particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-15,ttl,life:ttl,ink:i%4?color:'#ffffff',w:1+Math.floor(rnd()*3)});
 }
}
function float(x,y,label,color){
 texts.push({x,y,label,color,ttl:.65})
}
function event(name,data){
 switch(name){
 case 'cue':showCue(data.title,data.label,data.time);return;
 case 'sector':
  City.prepare(W,H,G,data%3);flash=.16;Synth.fade(1);break;
 case 'step':if(!run.power)Synth.effect('step',data);return;
 case 'combo':Synth.effect('combo',data-1);return;
 case 'shield':shards(X,G-run.height-21,'#ffdc77',14);float(X+12,G-run.height-52,'SHIELD','#ffed91');break;
 case 'extra':float(X+12,G-run.height-52,'+250','#ffed91');Synth.effect('shield');return;
 case 'block':shards(X,G-run.height-21,'#ffcf55',27);float(X+12,G-run.height-51,'BLOCK','#ffed91');shake=.09;break;
 case 'overdrive':run.powerTaught=true;signal=0;flash=.1;shards(X,G-run.height-21,'#ffdf59',28);float(X+28,G-run.height-52,'OVERDRIVE','#ffeb68');break;
 case 'fade':shards(X,G-run.height-16,'#ffcf55',10);break;
 case 'land':shards(X,G,'#87dcff',7,.56);break;
 case 'jump':shards(X,G-run.height,data===1?'#7ddfff':'#3df6fe',data===1?7:15,.56);break;
 case 'recovery':shards(X,G-3,'#ff5869',15,.85);return;
 case 'shard':
  shards(X+6,G-data.y,'#28faff',6,.6);Synth.effect('shard',run.shards);return;
 case 'heart':float(X+7,G-run.height-57,'+1 HP','#ff8eb8');break;
 case 'hit':red=.42;shake=.22;shards(X,G-run.height-16,'#ff1456',18);Synth.effect('damage');return;
 case 'slash':ghosts.push({x:X-4,y:G-run.height,life:.135});break;
 case 'cut':{
  const xx=data.x-run.dist+X,yy=G-run.enemyY(data);
  shards(xx,yy,'#ff2166',22);shards(xx,yy,'#ffc84a',12,.78);
  float(xx,yy-14,'+'+data.points,'#ffdf99');shake=.105;freeze=.045;Synth.effect(data.type==='gate'?'gate':'drone',run.kills);return;
 }
 case 'alert':Synth.effect('rocket');return;
 case 'boss':showCue('Gunship','Slash missiles to send them back',3.1);Synth.fade(1);Synth.effect('warning');return;
 case 'reflect':shards(X+data,G-22,'#48fcff',17);float(X+data,G-43,'PARRY','#95ffff');freeze=.067;shake=.09;Synth.effect('parry');return;
 case 'strike':shards(bossX(),bossY(),'#ffa350',30);shake=.18;flash=.13;Synth.effect('explode');return;
 case 'finish':shards(bossX(),bossY(),'#ff1b5c',66,1.6);shards(bossX(),bossY(),'#ffd28b',50,1.45);shake=.36;flash=.24;Synth.effect('explode');return;
 case 'lost':case 'won':report(name);break;
 }
 Synth.effect(name,data);
}
const value=(id,v)=>{const el=$(id);if(el.textContent!==v)el.textContent=v};
let lastHealth=0;
function hud(force=false){
 if(force||run.health!==lastHealth){
  [...hearts.children].forEach((el,i)=>el.classList.toggle('spent',i>=run.health));
  hearts.setAttribute('aria-label',run.health+' of 3 hearts');lastHealth=run.health;
 }
 value('score',fmt(run.score));value('chips',String(run.shards));
 value('district',run.boss?'Gunship':(endless?'Wave ':'Sector ')+String(run.stage+1).padStart(2,'0'));value('meter',run.boss?run.boss.hp+' / 4':run.meters+' m');
 $('sector').classList.toggle('boss',!!run.boss);
 const progress=run.boss?run.boss.hp/4:(run.dist-run.start)/(run.ends[run.stage]-run.start);
 $('track').firstElementChild.style.transform='scaleX('+Math.max(0,Math.min(1,progress))+')';
 $('cue').hidden=signal<=0||!!run.done;
 $('guardHud').hidden=!run.shield;
 $('chainHud').hidden=run.streak<2;
 value('chainHud',run.streak+' hits · '+run.multiplier+'×');
 const ability=$('powerBtn'),state=run.power?'active':run.ready?'ready':'charge';
 if(ability.dataset.state!==state||force){
  ability.dataset.state=state;
  ability.setAttribute('aria-disabled',String(!run.ready));
  ability.setAttribute('aria-label',run.power?'Overdrive active':run.ready?'Activate Overdrive':'Collect 14 shards for Overdrive');
 }
 value('fuel',run.power?run.power.toFixed(1)+'s':run.ready?'READY':run.charge+'/'+run.cost);
 ability.style.setProperty('--fill',((run.power?run.power/5:run.charge/run.cost)*100).toFixed(1)+'%');
}
function effects(dt){
 shake=Math.max(0,shake-dt);red=Math.max(0,red-dt);flash=Math.max(0,flash-dt);
 signal=Math.max(0,signal-dt);
 // Keep the first charge hint clear of the jump and slash instructions.
 if(run.ready&&!run.powerTaught&&!signal&&!run.done){
  const next=run.cues[0];
  if(!next||next.x-run.dist>run.speed*1.86){
   const touch=document.body.classList.contains('touch')||root.clientWidth<=710||matchMedia('(pointer:coarse)').matches;
   showCue('Overdrive ready',touch?'Tap the bolt for 5s of auto-slash':'Press K for 5s of auto-slash',1.86);
   run.powerTaught=true;
  }
 }
 for(let p of particles){p.x+=(p.vx-45)*dt;p.y+=p.vy*dt;p.vy+=dt*240;p.life-=dt}
 particles=particles.filter(p=>p.life>0);
 for(let t of texts){t.ttl-=dt;t.y-=dt*38;t.x-=dt*12}
 texts=texts.filter(t=>t.ttl>0);
 for(let g of ghosts){g.x-=dt*130;g.life-=dt}
 ghosts=ghosts.filter(g=>g.life>0);
}
function draw(){
 const d=run.dist-X,t=run.time;
 ctx.save();
 if(!reduced&&shake>0)ctx.translate(Math.round((rnd()-.5)*shake*24),Math.round((rnd()-.5)*shake*20));
 City.view(ctx,d,t);
 for(const roof of run.roofs){
  if(roof[0]-d>W)break;
  if(roof[1]>d)City.floor(ctx,roof[0]-d,roof[1]-d,d);
 }
 for(const gap of run.gaps){
  let a=Math.round(gap.a-d),b=Math.round(gap.b-d);
  if(a>W+40||b<0)continue;
  // Amber edge lights and chevrons warn of a drop before it comes into view.
  let n=gap.big?2:1;
  for(let i=0;i<n;i++){
   let y=G-12-i*6,col='#ffe06c';
   City.pixelLine(ctx,a-20,y,a-16,y-4,col,2);City.pixelLine(ctx,a-16,y-4,a-12,y,col,2);
  }
  if(gap.big){
   let m=Math.round((a+b)*.5);
   ctx.textAlign='center';ctx.font='bold 10px Console, monospace';ctx.fillStyle='#ffd183';ctx.fillText('×2',m,G+12);
  }
 }
 for(let g of run.items){
  if(g.x-d>W+10)break;
  if(!g.taken&&g.x>d-12){
   let u=run.power?Math.min(1,Math.max(0,1-(g.x-run.dist-55)/65)):0;
   Actors.shard(ctx,g.x-d-u*48,G-g.y+u*(g.y-run.height-19),t);
  }
 }
 for(let e of run.enemies){
  if(e.x-d>W+22)break;
  if(e.dead||e.x<d-17)continue;
  if(e.type==='gate')Actors.gate(ctx,e.x-d,G,t);
  else Actors.drone(ctx,e.x-d,G-run.enemyY(e),t);
 }
 for(const o of run.pickups)if(!o.taken&&o.x-d>-16&&o.x-d<W+16)Extras.shield(ctx,o.x-d,G-o.y,t);
 if(run.boss){
  const b=run.boss,by=bossY();
  if(!b.dead&&b.hp)Actors.gunship(ctx,bossX(),by,b,t);
  for(const s of b.shots){
   const x=X+s.u*run.launchX, y=G-s.y;
   let sy=s.returning?y+(by+4-y)*Math.max(0,(s.u-.19)/.81):y+Math.min(1,Math.max(0,(s.u-.70)/.3))*(by+18-y);
   Actors.missile(ctx,x,sy,s.returning);
  }
 }
 if(run.height>=0){
  ctx.globalAlpha=Math.max(.15,.6-run.height/130);
  City.box(ctx,X-17,G,34,2,'#080e36');ctx.globalAlpha=1;
 }
 if(run.shield||run.power)Extras.aura(ctx,X,G-run.height-19,t,run.power,reduced);
 for(const g of ghosts){ctx.globalAlpha=g.life*1.8;Actors.ronin(ctx,g.x,g.y,run)}
 ctx.globalAlpha=1;Actors.ronin(ctx,X,G-run.height,run);
 if(run.jumps===2&&run.airCue>.04){
  ctx.globalAlpha=run.airCue*2.6;
  let r=(.28-run.airCue)*98;
  City.box(ctx,X-r,G-run.height+5,r*2+1,2,'#4ddfff');ctx.globalAlpha=1;
 }
 for(let p of particles){ctx.globalAlpha=Math.min(1,p.life*7);City.box(ctx,p.x,p.y,p.w,1+(p.w>2),p.ink)}
 ctx.globalAlpha=1;
 for(let a of texts){
  ctx.globalAlpha=Math.min(1,a.ttl*5);ctx.fillStyle='#060320';ctx.textAlign='center';ctx.font='bold 11px Console,monospace';ctx.fillText(a.label,a.x+1,a.y+1);ctx.fillStyle=a.color;ctx.fillText(a.label,a.x,a.y)
 }
 ctx.globalAlpha=1;
 if(!reduced&&red>0){
  ctx.globalAlpha=red;City.box(ctx,0,0,W,H,'#c4013b');ctx.globalAlpha=1;
 }
 if(!reduced&&flash>0){ctx.globalAlpha=flash;City.box(ctx,0,0,W,H,'#a5faff')}
 ctx.restore();
}
function frame(now){
 let dt=Math.min(.085,Math.max(0,(now-previous)*.001));previous=now;anim+=dt;
 if(mode==='play'){
  if(freeze>0)freeze-=dt;
  else bank+=dt;
  while(bank>=STEP&&mode==='play'&&freeze<=0){
   bank-=STEP;run.tick(STEP);effects(STEP);
  }
  draw();hud();
 }else if(!run&&!reduced)rainFrame(dt);
 if(mode==='mixer')mixReadout();
 requestAnimationFrame(frame)
}
function act(action){
 if(mode!=='play')return;
 Synth.unlock();
 if(action==='power'){
  if(!run.powerUp()&&!run.power){
   float(X+19,G-run.height-52,'+'+(run.cost-run.charge)+' SHARDS','#8df8ff');
   Synth.effect('press')
  }
  return;
 }
 const key=$(action+'Btn');key.classList.add('pressed');clearTimeout(key.timer);
 key.timer=setTimeout(()=>key.classList.remove('pressed'),125);
 if(action==='jump')run.jump();else run.slash();
}
function showHelp(){setMode('help');Synth.effect('press')}
$('campaign').onclick=()=>selectMode(false);
$('endless').onclick=()=>selectMode(true);
$('powerBtn').addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();act('power')}});
$('powerBtn').onclick=e=>{if(e.detail===0)act('power')};
$('mixOpen').onclick=$('pauseMix').onclick=openMixer;
$('mixClose').onclick=$('mixDone').onclick=closeMixer;
$('mixMute').onclick=toggleSound;
$('mixTest').onclick=()=>{Synth.unlock();Synth.effect(['slash','parry','shard','overdrive','drone'][testVoice++%5],1)};
$('share').onclick=copyChallenge;
for(let i=0;i<16;i++)$('visualizer').appendChild(document.createElement('i'));
for(const key of ['music','fx','rain']){
 const id=key==='rain'?'rainVol':key,range=$(id);
 const show=()=>{$(id+'Val').value=range.value+'%';range.style.setProperty('--value',range.value+'%')};
 range.value=Synth.mix[key];show();
 range.oninput=()=>{Synth.unlock();Synth.level(key,range.value);show()};
 if(key==='fx')range.onchange=()=>Synth.effect('shard',2);
}
$('learn').onclick=showHelp;$('closeHelp').onclick=title;$('start').onclick=start;$('go').onclick=start;
$('sound').onclick=toggleSound;$('full').onclick=fullscreen;$('hold').onclick=pause;
$('next').onclick=()=>mode==='paused'?resume():start();
$('reset').onclick=start;$('back').onclick=title;
$('modal').onclick=e=>{if(e.target!==$('modal'))return;if(mode==='help')title();if(mode==='mixer')closeMixer()};
function input(e){
 if(mode!=='play'||e.button>0||e.target.closest('#tools'))return;
 e.preventDefault();
 const action=e.target.closest('#jumpBtn')?'jump':e.target.closest('#slashBtn')?'slash':e.clientX<root.clientWidth/2?'jump':'slash';
 act(action);
}
screen.addEventListener('pointerdown',input);
$('padzone').addEventListener('pointerdown',input);
for(let actName of ['jump','slash'])$(actName+'Btn').addEventListener('click',e=>{if(e.detail===0)act(actName)});
window.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch')document.body.classList.add('touch');
 Synth.unlock();
},{capture:true});
window.addEventListener('click',()=>Synth.unlock(),{capture:true});
window.addEventListener('contextmenu',e=>{if(mode==='play')e.preventDefault()});
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||$('offlineBox')?.open)return;
 const k=e.code;
 if(e.target.tagName==='TEXTAREA'&&k!=='Escape')return;
 if(mode==='mixer'){
  if(k==='Escape'){e.preventDefault();closeMixer()}
  if(k==='KeyM'&&!e.repeat)toggleSound();
  return;
 }
 if(e.repeat){if(['Space','ArrowUp','KeyJ','KeyX'].includes(k))e.preventDefault();return}
 if(['Space','Enter','NumpadEnter'].includes(k)&&document.activeElement.tagName==='BUTTON'&&mode!=='play')return;
 if(['Space','ArrowUp','KeyJ','KeyX','KeyK','Enter','KeyW','Escape','KeyP','KeyF','KeyM','KeyH','NumpadEnter'].includes(k))e.preventDefault();
 Synth.unlock();
 if(k==='KeyM'){toggleSound();return}
 if(k==='KeyF'&&!$('full').hidden){fullscreen();return}
 if(mode==='play'){
  if(['Space','ArrowUp','KeyW'].includes(k))act('jump');
  else if(['KeyJ','KeyX'].includes(k))act('slash');
  else if(k==='KeyK')act('power');
  else if(['Escape','KeyP'].includes(k))pause();
 }else if(mode==='paused'&&['Escape','KeyP','Space','Enter'].includes(k))resume();
 else if(mode==='title'&&k==='KeyH')showHelp();
 else if(k==='Escape'&&mode!=='title')title();
 else if(['Enter','Space','NumpadEnter'].includes(k))start();
});
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();Synth.visibility(!document.hidden)});
let id;
window.addEventListener('resize',()=>{cancelAnimationFrame(id);id=requestAnimationFrame(resize)});
selectMode(endless,false);soundBtn();resize();setMode('title');
document.fonts.load('700 16px Sign','ネオン').then(()=>{if(run)City.prepare(W,H,G,run.stage%3)}).catch(()=>{});
requestAnimationFrame(frame);
})();
