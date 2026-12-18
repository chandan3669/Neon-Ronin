"use strict";
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../dist/run.js','utf8');
const Run=vm.runInNewContext(src+'\nRun;');
const tick=1/120;
function simulate(width,compare,ideal=true){
 let hits=0,cuts=0,reflections=0,gaps=0;
 const run=new Run((event,data)=>{
  if(event==='hit')hits++;
  if(event==='cut')cuts++;
  if(event==='reflect')reflections++;
 });
 run.launchX=Math.round(Math.min(width-61,Math.max(68,width*.218)+width*.52))-Math.max(68,Math.round(width*.218));
 let jump2=0;
 for(let t=0;t<120*125&&!run.done;t++){
  if(ideal){
   const g=run.gaps[gaps];
   const spacing=g?.big?.59:.39;
   if(g&&run.dist>=(g.a+g.b)/2-run.speed*spacing){
    run.jump();
    if(g.big)jump2=t+46;
    gaps++;
   }
   if(jump2===t&&t>0)run.jump();
   if(run.enemies.some(e=>!e.dead&&e.type!=='high'&&e.x-run.dist>10&&e.x-run.dist<52))run.slash();
   if(run.boss?.shots.some(s=>!s.returning&&s.u*run.launchX<51&&s.u>0))run.slash();
  }
  run.tick(tick);
  assert(Number.isFinite(run.height)&&Number.isFinite(run.dist)&&Number.isFinite(run.score));
  assert(run.health>=0&&run.health<=3);
  assert(run.height>=-26&&run.height<130);
 }
 const stats={width,hits,cuts,reflections,shards:run.shards,seconds:run.time.toFixed(1),meters:run.meters,hearts:run.health,score:run.score,end:run.done};
 console.log(stats);
 assert.equal(run.done,compare);
 if(ideal){
  assert.equal(run.stage,2);assert.equal(reflections,4);assert.equal(hits,0);assert.equal(gaps,run.gaps.length);assert.equal(cuts,run.enemies.filter(e=>e.type!=='high').length);
 }else{assert.equal(hits,3);assert.equal(run.health,0)}
}
simulate(500,'lost',false);
for(let width of [294,390,480,680,900])simulate(width,'won');
const runner=new Run();
runner.jump();for(let i=0;i<42;i++)runner.tick(tick);runner.jump();runner.tick(tick);
const before=runner.v;runner.jump();assert.equal(runner.v,before);
for(let i=0;i<144;i++)runner.tick(tick);
assert.equal(runner.height,0);assert.equal(runner.jumps,0);
runner.damage('drone');runner.damage('drone');assert.equal(runner.health,2);
runner.heal();runner.heal();assert.equal(runner.health,3);
console.log("Passed jump, cooldown, health and campaign checks.");

// Endless courses match across clients, remain playable and only keep nearby obstacles.
const daily=new Run(()=>{},true,20261218);
const same=new Run(()=>{},true,20261218);
const tomorrow=new Run(()=>{},true,20261219);
assert.deepEqual(daily.gaps,same.gaps);
assert.notDeepEqual(daily.gaps,tomorrow.gaps);
assert(!daily.powerUp());
let jumpedAt=-1,doubleAt=-1,damaged=0,charged=0,activated=0,shields=0;
daily.dispatch=(event)=>{
 if(event==='hit')damaged++;
 if(event==='charged')charged++;
 if(event==='shield')shields++;
};
for(let frame=1;frame<120*460&&!daily.done;frame++){
 const g=daily.gaps.find(o=>o.a>jumpedAt);
 if(g&&daily.dist>=(g.a+g.b)/2-daily.speed*(g.big?.59:.39)){
  daily.jump();jumpedAt=g.a;if(g.big)doubleAt=frame+46;
 }
 if(frame===doubleAt)daily.jump();
 if(daily.ready){assert(daily.powerUp());assert(!daily.powerUp());activated++}
 if(!daily.power&&daily.enemies.some(e=>!e.dead&&e.type!=='high'&&e.x-daily.dist>10&&e.x-daily.dist<54))daily.slash();
 daily.tick(tick);
 assert(daily.items.length<280);
 assert(daily.enemies.length<40);
 assert(daily.roofs.length<21);
 assert(!daily.boss);
}
console.log({waves:daily.stage+1,score:daily.score,charged,activated,shields,damaged});
assert(daily.stage>18&&charged>10&&activated===charged&&shields>=1);
assert.equal(damaged,0);
const bonus=new Run();
assert.equal(bonus.combo(150),150);assert.equal(bonus.combo(150),300);assert.equal(bonus.combo(150),450);
bonus.shield=true;bonus.damage('gate');assert(!bonus.shield);assert.equal(bonus.health,3);assert.equal(bonus.streak,3);
assert.equal(bonus.combo(150),600);assert.equal(bonus.combo(150),600);
bonus.charge=bonus.cost;assert(bonus.powerUp());assert.equal(bonus.combo(150),1200);
for(let i=0;i<225;i++)bonus.tick(tick);
bonus.damage('gate');assert.equal(bonus.streak,0);assert.equal(bonus.health,2);
const fight=new Run();fight.stage=2;fight.dist=fight.ends[2];fight.startFight();fight.charge=fight.cost;fight.powerUp();
for(let i=0;i<590;i++)fight.tick(tick);
assert.equal(fight.boss.hp,3);assert.equal(fight.health,3);
console.log('Passed endless, combo, shield, auto-parry and power checks.');
