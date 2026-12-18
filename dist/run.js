'use strict';
// Coordinates are in world pixels. The runner stays at a fixed screen position.
// Heights are distances above the roof. All contacts run on fixed 1/120 s ticks.
class Run {
 constructor(dispatch=()=>{},endless=false,seed=1){
  this.endless=endless;this.seed=seed>>>0;
  this.charge=0;this.cost=14;this.power=0;this.shield=false;this.streak=0;this.chainBest=0;
  this.pickups=[];this.nextStep=.13;
  this.nextRoof=-1500;
  this.dispatch=dispatch;
  this.time=0;this.dist=0;this.stage=0;this.start=0;this.height=0;this.v=0;this.health=3;
  this.jumps=0;this.grounded=true;this.coyote=.09;this.invincible=0;this.buffer=0;
  this.swing=0;this.cool=0;this.strike=0;this.score=0;this.shards=0;this.bonus=0;this.kills=0;
  this.roofs=[];this.gaps=[];this.items=[];this.enemies=[];this.ends=[];this.cues=[];this.airCue=0;
  this.boss=null;this.done='';this.hurt='';this.restoreCue=0;this.launchX=240;
  this.build();
 }
 get speed(){return this.speedAt(this.stage)}
 speedAt(index){return this.endless?Math.min(222,145+index*11):[144,166,186][index]}
 get multiplier(){return Math.max(1,Math.min(4,this.streak))}
 get ready(){return this.charge>=this.cost&&!this.power}
 powerUp(){
  if(this.done||!this.ready||this.boss?.dead)return false;
  this.power=5;this.charge=0;this.dispatch('overdrive');return true;
 }
 combo(points){
  this.chainBest=Math.max(this.chainBest,++this.streak);
  const reward=points*this.multiplier*(this.power?2:1);
  this.bonus+=reward;
  if(this.streak===2||this.streak===3||this.streak===4)this.dispatch('combo',this.streak);
  return reward;
 }
 get meters(){return Math.floor((this.endless?this.dist:Math.min(this.dist,this.ends[2]))/6)}
 get attacking(){return this.swing>.045}
 // All players get the same sequence for a UTC day, regardless of display size.
 random(){
  this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
  return this.seed/4294967296;
 }
 wave(i){
  const speed=this.speedAt(i),layout=[];
  let at=375,count=0,previous='',gaps=0;
  const types=['drone','gate','drone','high','gap','gap'];
  while(count<11){
   let type=types[Math.floor(this.random()*types.length)];
   if(count===0||count===6)type='gap';
   if(previous==='gap'&&type==='gap')type='drone';
   if(previous==='high'&&type==='high')type='gate';
   const big=type==='gap'&&gaps>0&&this.random()<Math.min(.66,.31+i*.055);
   const width=Math.round(speed*(big?.72:.32+this.random()*.12));
   layout.push([at,type,width]);
   if(type==='gap')gaps++;
   let seconds=type==='gap'?1.69:type==='high'?1.51:Math.max(1.19,1.48-.039*i);
   at+=Math.round((seconds+this.random()*.29)*speed);
   previous=type;count++;
  }
  this.addSector(i,layout,at+75);
 }
 build(){
  if(this.endless){this.wave(0);this.wave(1);return}
  // A gap's centre and a target's centre are both given relative to the sector.
  const layout=[
   [[545,'gap',43],[887,'drone'],[1140,'gate'],[1440,'gap',54],[1740,'drone'],[2000,'high'],[2270,'gap',58],[2560,'gate'],[2820,'drone'],[3090,'gap',64]],
   [[365,'gap',105],[710,'drone'],[944,'gate'],[1220,'gap',73],[1510,'gate'],[1780,'high'],[2040,'gap',119],[2370,'gate'],[2580,'drone'],[2860,'gap',78],[3090,'high'],[3330,'drone'],[3560,'gap',107]],
   [[365,'drone'],[615,'gate'],[873,'gap',95],[1130,'high'],[1370,'drone'],[1610,'gate'],[1930,'gap',139],[2240,'drone'],[2420,'gate'],[2640,'high'],[2890,'gap',93],[3110,'gate'],[3345,'drone'],[3660,'gap',134],[3960,'gate']]
  ];
  const lengths=[3400,3890,4330];
  for(let i=0;i<3;i++)this.addSector(i,layout[i],lengths[i]);
  this.roofs.push([this.nextRoof,Infinity]);
 }
 addSector(i,layout,length){
  const off=this.ends.at(-1)||0, speed=this.speedAt(i);
  let gapCount=0;
  const gems=(x,n,step,y=18)=>{for(let j=0;j<n;j++)this.items.push({x:x+j*step,y,taken:false})};
  const cue=(at,title,label,time=2)=>this.cues.push({x:at,title,label,time});
  if(this.endless)cue(off,'Wave '+String(i+1).padStart(2,'0'),i?'Speed '+Math.round(speed/6)+' m/s':'Same course for everyone today',1.8);
  else if(i===0){
   cue(0,'Sector 01','Jump across the gaps',2.65);
   cue(604,'Slash','Cut through drones and red gates',2.1);
  }else if(i===1)cue(off,'Sector 02','Jump twice for wide gaps',2.35);
  else cue(off,'Sector 03','Break through the last patrol',1.85);
  gems(off+103,i===0?7:4,23);
  for(let j=0;j<layout.length;j++){
   const [at,type,w]=layout[j],x=at+off;
   if(type==='gap'){
    const a=x-w/2,b=x+w/2,big=w>=100;
    this.roofs.push([this.nextRoof,a]);this.gaps.push({a,b,big});this.nextRoof=b;
    const span=speed*(big?1.17:.76),n=big?9:7;
    const shield=++gapCount===2;
    for(let k=0;k<n;k++){
     const z=k/(n-1),y=18+(big?94:57)*Math.sin(z*Math.PI);
     const list=shield&&k===(n-1)/2?this.pickups:this.items;
     list.push({x:x+span*(z-.5),y,taken:false});
    }
   }else{
    const y=type==='gate'?16:type==='high'?65:25;
    this.enemies.push({x,y,type,dead:false,phase:j*1.7});
    if(type==='high')gems(x-28,4,20,17);else gems(x-116,3,22);
   }
  }
  this.ends.push(off+length);
  this.items.sort((a,b)=>a.x-b.x);
 }
 advance(){
  this.start=this.ends[this.stage];this.stage++;
  if(this.endless){
   this.wave(this.stage+1);
   const floor=this.start-1400;
   this.roofs=this.roofs.filter(r=>r[1]>=floor);
   this.gaps=this.gaps.filter(g=>g.b>=floor);
   for(const list of ['items','pickups','enemies'])this[list]=this[list].filter(o=>o.x>=floor);
  }
  this.heal();this.dispatch('sector',this.stage);
 }
 jump(){
  if(this.done||this.boss?.dead)return;
  if(this.grounded||this.coyote>0){this.jumps=1}
  else if(this.jumps<2)this.jumps=2;
  else{if(this.v<0&&this.height<27)this.buffer=.12;return}
  this.v=313;this.coyote=0;this.grounded=false;this.airCue=.27;
  this.dispatch('jump',this.jumps);
 }
 slash(){
  if(this.done||this.boss?.dead)return;
  if(this.cool>0){if(this.cool<.105)this.queued=true;return}
  this.swing=.32;this.cool=.39;this.queued=false;this.strike++;
  this.dispatch('slash',this.strike);
 }
 heal(){
  if(this.health<3){
   this.health++;this.restoreCue=1;
   this.dispatch('heart');
  }
 }
 damage(kind){
  if(this.invincible>0||this.done)return;
  if(this.shield){this.shield=false;this.invincible=.85;this.dispatch('block');return}
  this.streak=0;
  this.health--;this.hurt=kind;this.invincible=1.52;this.dispatch('hit',kind);
  if(this.health===0)this.end('lost');
 }
 end(state){
  this.done=state;
  if(state==='won')this.bonus+=2000+this.health*250;
  this.score=this.meters*5+this.bonus;
  this.dispatch(state);
 }
 startFight(){
  this.boss={hp:4,launch:2.2,shots:[],dead:0,hit:0,round:0};
  this.heal();this.dispatch('boss');
 }
 fight(dt){
  let b=this.boss;
  if(b.dead>0){b.dead-=dt;if(b.dead<=0)this.end('won');return}
  b.hit=Math.max(0,b.hit-dt);b.launch-=dt;
  if(b.launch<=0){
   const travel=1.42-b.round*.045;
   b.shots.push({u:1,y:23,speed:1/Math.max(1.18,travel),returning:false});
   b.round++;b.launch=b.hp===1?2.18:2.62;
   this.dispatch('alert');
  }
  for(let s of b.shots){
   if(s.returning){
    s.u+=dt*1.8;
    if(s.u>=1){
     s.gone=true;b.hp--;this.combo(500);b.hit=.3;this.dispatch('strike',b.hp);
     if(!b.hp){
      b.dead=1.1;b.shots.length=0;this.dispatch('finish');break;
     }
    }
   }else{
    s.u-=dt*s.speed;
    let dx=s.u*this.launchX;
    if(this.power&&dx<=59&&dx>0&&!this.attacking&&!s.spent)this.slash();
    if((this.attacking||this.power)&&!s.spent&&dx<=66&&dx>=-9&&Math.abs(this.height+20-s.y)<34){
     s.returning=true;s.u=Math.max(0,s.u);
     this.dispatch('reflect',dx);
    }else if(dx<14&&dx>=-11&&this.height<s.y+5&&!s.spent){
     s.spent=true;this.damage('missile');
     if(this.done)return;
    }else if(dx<-130)s.gone=true;
   }
  }
  b.shots=b.shots.filter(s=>!s.gone);
 }
 tick(dt){
  if(this.done)return;
  this.time+=dt;this.dist+=this.speed*dt;
  if(this.power){
   this.power=Math.max(0,this.power-dt);
   if(!this.power)this.dispatch('fade');
  }
  if(this.grounded&&this.time>=this.nextStep){
   this.dispatch('step',Math.floor(this.dist/22));
   this.nextStep=this.time+23/this.speed;
  }
  for(let key of ['swing','cool','invincible','buffer','airCue','restoreCue','coyote'])this[key]=Math.max(0,this[key]-dt);
  if(this.queued&&this.cool===0)this.slash();
  if((this.endless||this.stage<2)&&this.dist>=this.ends[this.stage])this.advance();
  if(!this.endless&&!this.boss&&this.dist>=this.ends[2])this.startFight();
  while(this.cues.length&&this.dist>=this.cues[0].x)this.dispatch('cue',this.cues.shift());
  const gap=this.gaps.find(g=>this.dist>g.a+3&&this.dist<g.b-4);
  if(this.grounded&&gap){this.grounded=false;this.coyote=.095;this.jumps=1}
  if(!this.grounded){
   this.v-=797*dt;this.height+=this.v*dt;
   if(!gap&&this.height<=0&&this.v<=0){
    this.height=this.v=0;this.jumps=0;this.grounded=true;this.coyote=.09;
    this.nextStep=this.time+.14;this.dispatch('land');
    if(this.buffer>0){this.buffer=0;this.jump()}
   }else if(this.height<-24&&gap){
    this.damage('gap');
    if(this.done)return;
    // Boost the runner over the rest of the pit. One fall can only cost one heart.
    this.v=336;this.height=-5;this.jumps=1;this.dispatch('recovery');
   }
  }
  for(const o of this.pickups){
   if(!o.taken&&Math.abs(o.x-this.dist)<17&&Math.abs(o.y-this.height-19)<26){
    o.taken=true;
    if(this.shield){this.bonus+=250;this.dispatch('extra')}
    else {this.shield=true;this.dispatch('shield')}
   }
  }
  for(let g of this.items){
   if(g.x>this.dist+(this.power?55:19))break;
   if(g.taken||g.x<this.dist-17)continue;
   if(this.power||Math.abs(this.height+19-g.y)<22){
    g.taken=true;this.shards++;this.bonus+=this.power?50:25;this.dispatch('shard',g);
    if(!this.power&&this.charge<this.cost&&++this.charge===this.cost)this.dispatch('charged');
    if(this.shards%20===0)this.heal();
   }
  }
  for(let e of this.enemies){
   let dx=e.x-this.dist;
   if(dx>170)break;
   if(e.dead||dx<-24)continue;
   let dy=this.enemyY(e)-this.height;
   if(this.power&&dx<=64&&dx>=-13&&dy>-9&&dy<54&&!this.attacking)this.slash();
   if((this.power||this.attacking)&&dx<=64&&dx>=-13&&dy>-9&&dy<54){
    e.dead=true;this.kills++;e.points=this.combo(150);this.dispatch('cut',e);
   }else if(dx<16&&dx>-12&&dy>(e.type==='gate'?-14:-7)&&dy<44){
    e.dead=true;this.damage(e.type);if(this.done)return;
   }
  }
  if(this.boss)this.fight(dt);
  this.score=this.meters*5+this.bonus;
 }
 enemyY(e){return e.y+(e.type==='gate'?0:Math.sin(this.time*3.7+e.phase)*4)}
}

