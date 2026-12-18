'use strict';
const Actors=(()=>{
 const {glow,box:B,pixelLine:L}=City;
 const dark='#05061b',black='#090a25',blue='#24345c',steel='#46618c',rim='#718bc4',cyan='#16f5ff',hot='#ff135e',rose='#ff5b97';
 const sin=Math.sin,cos=Math.cos,round=Math.round,PI=Math.PI;
 let c;
 function rect(x,y,w,h,col){B(c,round(x),round(y),w,h,col)}
 function line(x,y,x1,y1,col,r=1){L(c,round(x),round(y),round(x1),round(y1),col,r)}
 function poly(col,...coords){
  // Integer scanlines keep silhouettes crisp when the canvas is enlarged.
  let hi=-999,lo=999;
  for(let i=1;i<coords.length;i+=2){hi=Math.max(hi,coords[i]);lo=Math.min(lo,coords[i])}
  for(let y=Math.ceil(lo);y<hi;y++){
   let xs=[];
   for(let i=0,j=coords.length-2;i<coords.length;j=i,i+=2){
    let y1=coords[i+1],y2=coords[j+1];
    if((y>=y1&&y<y2)||(y>=y2&&y<y1))xs.push(coords[i]+(y-y1)*(coords[j]-coords[i])/(y2-y1));
   }
   xs.sort((a,b)=>a-b);
   for(let k=0;k+1<xs.length;k+=2)rect(xs[k],y,Math.max(1,round(xs[k+1])-round(xs[k])),1,col);
  }
 }
 function limb(x1,y1,x2,y2,w,col){
  let u=x2-x1,v=y2-y1,h=Math.hypot(u,v)||1,dx=w*v/h*.5,dy=w*u/h*.5;
  poly(col,x1+dx,y1-dy,x2+dx,y2-dy,x2-dx,y2+dy,x1-dx,y1+dy);
 }
 function limb2(x1,y1,x2,y2,w,col,edge){
  limb(x1,y1,x2,y2,w+2,dark);limb(x1,y1,x2,y2,w,col);
  if(edge)line(x1,y1-2,x2,y2-2,edge);
 }
 function leg(side,t,h,air,landing){
  let phase=t+side*PI,kx,ky,fx,fy;
  if(air){
   kx=side?11:-4;ky=h+(side?landing?4:1:7);
   fx=side?landing?13:7:-14;fy=h+(side?landing?14:9:landing?13:9);
  }else{
   let q=((phase/(PI*2)%1)+1)%1;
   if(q<.48){fx=10-21*q/.48;fy=-3}
   else{const a=(q-.48)/.52;fx=-11*cos(a*PI)-3*sin(a*PI);fy=-3-9*sin(a*PI)}
   const ax=fx,ay=fy-h,d=Math.max(.001,Math.hypot(ax,ay)),s=Math.sqrt(Math.max(0,9.5*9.5-d*d*.25));
   kx=ax/2+ay/d*s;ky=h+ay/2-ax/d*s;
  }
  const fill=side?'#26335e':'#161e40';
  limb2(-1,h,kx,ky,7,fill,side?rim:steel);
  limb2(kx,ky,fx,fy,5,fill,side?steel:blue);
  rect(kx-2,ky-3,5,5,dark);rect(kx-1,ky-3,4,3,side?steel:blue);
  rect(kx+1,ky-3,2,1,side?cyan:rim);
  rect(fx-3,fy-2,6,5,dark);rect(fx+1,fy,6,3,dark);
  rect(fx-2,fy-1,4,2,side?steel:blue);rect(fx-2,fy+2,8,1,side?cyan:steel);
  rect(fx-3,fy-2,2,2,hot);
 }
 function scarf(t,x,y,air){
  for(let i=0;i<46;i++){
   const f=i/46,yy=y-Math.sin(f*8.4-t*18)*f*4-f*(air?4:6)-1.5*sin(f*4-t*12);
   let width=round(5.4-f*3.4);
   rect(x-i,yy,width>2?2:1,width+1,'#6c093c');rect(x-i,yy,1,width,hot);
   rect(x-i,yy,1,1,i%12<7?rose:'#ff9aaa');
   if(i<32){
    const sub=y+3+sin(f*11-t*16)*3+f*3;
    rect(x-i,sub,1,2,'#970945');rect(x-i,sub,1,1,'#ee074f');
   }
  }
 }
 function blade(x,y,angle,length){
  let x2=x+cos(angle)*length,y2=y+sin(angle)*length,dx=sin(angle),dy=-cos(angle);
  c.save();c.globalAlpha*=.2;limb(x,y,x2,y2,7,cyan);c.restore();
  limb(x,y,x2,y2,3,'#04b5e7');line(x,y,x2,y2,cyan,2);line(x,y-1,x2,y2-1,'#ebffff');
  line(x-dx*3,y-dy*3,x+dx*3,y+dy*3,dark,2);line(x-dx*3,y-dy*3,x+dx*3,y+dy*3,steel);
  glow(c,x2,y2,5,cyan,.5);
 }
 function ronin(ctx,x,y,run,scale=1){
  c=ctx;c.save();c.translate(round(x),round(y));c.scale(scale,scale);
  const time=run.time,t=time*(run.speed*.146),air=!run.grounded,attack=run.swing>0,adv=1-run.swing/.32;
  if(run.invincible>0&&Math.floor(time*15)%3===0)c.globalAlpha=.5;
  let h=air?-16:-18+round(sin(t*2+.8)*1.35);
  if(attack)h+=2;
  const bx=attack?7:air?3:5,by=h-11;
  if(air&&run.jumps===2&&run.airCue>.013&&!attack){
   const angle=PI*2*(1-run.airCue/.27);
   c.translate(2,-18);c.rotate(angle);c.translate(-2,18);
  }
  leg(0,t,h,air,run.v<0);
  const ax=bx+2,ay=by+3,ex=ax+6+cos(t)*3,ey=ay+5;
  limb2(ax,ay,ex,ey,5,blue);limb2(ex,ey,ex+5,ey-6,4,steel);
  rect(ex+4,ey-8,4,5,dark);rect(ex+6,ey-7,2,1,rim);
  leg(1,t,h,air,run.v<0);
  poly(dark,-8,h+1,-3,by-3,bx+6,by-4,bx+7,by+4,5,h+1,0,h+3);
  poly('#191f43',-8,h,-1,by-3,bx+5,by-3,bx+4,by+5,3,h+1);
  poly(blue,-7,h-2,0,by-3,bx+4,by-2,3,h-4);
  poly('#11132e',-4,h-2,bx+3,by+3,4,h-2);
  rect(-6,h-2,12,3,dark);rect(2,h-2,4,2,steel);rect(-5,h-1,4,1,hot);
  line(-6,h,-12,h+6,'#c10949',2);
  line(bx+5,by,bx+3,h-4,rim);rect(bx+2,h-7,3,1,cyan);
  scarf(time,bx-1,by-2,air);
  // Mask, optical implant, silver hair and the high scarf collar.
  c.save();c.translate(bx+3,by-8);
  poly(dark,-7,-3,-2,-7,6,-5,7,0,5,7,-2,7,-6,3);
  rect(-2,-1,8,3,'#e79c96');rect(1,0,6,3,'#391736');
  poly('#101538',-4,1,2,3,7,2,6,5,4,7,-2,6);
  rect(4,3,3,1,steel);rect(4,5,2,1,steel);rect(-4,0,3,4,blue);rect(-4,1,2,2,cyan);
  rect(1,1,7,1,hot);rect(3,1,3,1,'#fff7ff');glow(c,6,1,6,hot,.54);
  poly('#7784bc',-7,2,-10,-4,-7,-4,-10,-8,-4,-6,-5,-10,0,-7,6,-9,5,-7,10,-7,7,-4,9,-3,4,0,3,-2,0,1,-1,-2,-5,1);
  poly('#d9e0ff',-5,-1,-10,-7,-4,-5,-5,-9,0,-6,6,-9,4,-6,10,-7,6,-4,8,-3,3,-1,4,-3,0,-1,0,-3,-4,-1);
  line(-7,-6,-3,-4,'#fff');line(-3,-7,0,-5,'#fff');line(1,-5,5,-8,'#fff');
  rect(5,-5,3,1,'#fff');line(-6,-4,-4,-1,'#fc8ab5');
  poly('#a30444',-9,5,-4,4,5,7,3,10,-7,9);
  line(-8,5,2,8,hot,2);line(-6,5,-1,6,rose);c.restore();
  const tx=bx-3,ty=by+1;
  let elbowX=tx-6+sin(t)*2,elbowY=ty+4,handX=elbowX-6,handY=ty+9+sin(t)*2;
  if(attack){
   const a=-1.47+Math.min(1,adv*1.5)*2.25;
   elbowX=tx+6;elbowY=ty+3;
   handX=tx+9+cos(a)*5;handY=ty+4+sin(a)*9;
   if(adv<.86){
    const head=-1.43+Math.min(1,adv*1.56)*2.66;
    const tail=head-Math.sin(adv/.86*PI)*2.2;
    let direction=run.strike%2?1:-1;
    for(let j=0;j<89;j++){
     let angle=(tail+(head-tail)*j/89)*direction;
     let rad=52+sin(j/89*PI)*5;
     let ax=8+cos(angle)*rad,ay=-20+sin(angle)*rad*.74;
     rect(ax-2,ay-1,5,2,'#12bbfa91');rect(ax,ay,3,2,cyan);rect(ax+1,ay,2,1,'#fff');
     if(j%3===0)rect(ax+cos(angle)*5,ay+sin(angle)*5,2,1,cyan);
    }
    blade(handX,handY,head*direction,40)
   }else blade(handX,handY,.55,36);
  }else{
   const a=PI+(air?.52:.24+.15*sin(t));
   line(handX+6,handY+2,handX-4,handY-1,dark,3);
   blade(handX-3,handY-1,a,35);
  }
  limb2(tx,ty,elbowX,elbowY,7,blue,steel);
  limb2(elbowX,elbowY,handX,handY,4,blue,rim);
  rect(handX-2,handY-2,5,5,dark);rect(handX-2,handY-2,4,2,steel);rect(handX,handY-2,2,1,cyan);
  rect(tx-3,ty-2,6,4,'#26345b');line(tx-3,ty,tx+1,ty-2,hot);line(tx-3,ty+2,tx+1,ty,rose);
  c.restore();
 }
 function shard(ctx,x,y,t){
  c=ctx;let bob=round(1.8*sin(t*5+x*.009));x=round(x);y=round(y)+bob;
  glow(c,x,y,12,cyan,.53);
  let w=round(3.5+1.3*cos(t*4));
  for(let a=0;a<7;a++){
   let h=round(w*(1-a/6));
   for(let b of [-1,1]){
    rect(x-h,y+b*a,h*2+1,1,'#00e9fa');rect(x-h,y+b*a,h,1,'#96ffff');
    if(h>1)rect(x-h+1,y+b*a,h*2-1,1,'#0885ba');
    if(h>2)rect(x,y+b*a,1,1,'#fff');
   }
  }
 }
 function drone(ctx,x,y,t){
  c=ctx;c.save();c.translate(round(x),round(y));
  glow(c,0,0,21,hot,.37);
  for(let s of [-1,1]){
   c.save();c.scale(s,1);
   rect(5,-5,9,5,dark);rect(8,-6,5,2,steel);
   rect(10,-8,6,12,dark);rect(11,-7,4,6,'#e46783');rect(11,-6,4,4,'#682449');
   rect(11,3,4,2,hot);rect(12,5,2,2+round(sin(t*30)),'#fff4c3');
   glow(c,13,5,6,hot,.84);rect(8,-10,10,1,'#e981b2');rect(9,-9,8,1,'#ae185b');
   c.restore();
  }
  poly(dark,-11,-3,-6,-10,5,-10,10,-4,9,4,4,9,-6,9,-11,5);
  poly('#9c3864',-9,-4,-4,-9,4,-9,8,-5,6,4,2,7,-5,7,-9,3);
  rect(-7,-6,13,2,'#ff7992');rect(-5,-8,9,1,'#ffd5d9');
  rect(-9,-3,16,7,dark);rect(-8,-2,13,4,'#be063a');rect(-7,-1,10,2,'#ff293f');
  rect(-6,-1,6,1,'#fff5d5');glow(c,-4,-1,9,'#ff204a',.72);
  rect(-4,5,7,1,'#ff872b');rect(-3,8,2,3,dark);rect(2,8,2,3,dark);
  c.restore();
 }
 function gate(ctx,x,y,t){
  c=ctx;c.save();c.translate(round(x),round(y));
  rect(-13,-4,26,4,dark);rect(-10,-8,20,4,'#571536');
  rect(-9,-35,18,32,'#1c1029');rect(-7,-33,14,28,'#a80735');
  for(let i=0;i<4;i++){line(-7,-26+i*6,5,-32+i*6,'#ff4150',2)}
  rect(-10,-36,20,4,'#360926');rect(-8,-35,16,2,'#ff433f');
  rect(-8,-36,16,1,'#ffdfae');
  rect(-5,-27,10,15,'#78052c');rect(-1,-25,3,7,'#ffe4ce');rect(-1,-16,3,2,'#ffe4ce');
  for(let s of [-9,8]){
   rect(s,-31,2,26,'#ff3043');rect(s,-27,1,18,'#ffe1bf');glow(c,s,-23,10,'#ff0f3c',.58);
  }
  glow(c,0,-34,13,'#ff364b',.36+sin(t*12)*.16);c.restore();
 }
 function gunship(ctx,x,y,b,t){
  c=ctx;c.save();c.translate(round(x),round(y));
  const hull=b.hit>0?'#ffb6cb':'#42467a',edge=b.hit>0?'#fff':'#8c9ad2';
  glow(c,2,3,52,hot,.35);
  for(let i of [-1,1]){
   c.save();c.scale(i,1);
   poly(dark,4,-12,22,-21,40,-22,45,-16,41,-3,25,9,8,9);
   poly(hull,6,-11,22,-19,39,-20,42,-16,39,-7,22,2,10,0);
   line(22,-19,39,-20,edge);rect(23,-16,17,3,black);
   for(let j=0;j<3;j++)rect(25+j*5,-15,3,2,hot);
   rect(22,-10,17,18,dark);rect(24,-9,13,11,hull);
   rect(26,-7,10,8,blue);rect(27,-6,8,2,hot);
   rect(24,6,13,3,'#b51051');rect(26,8,9,1,rose);
   rect(28,9,5,4+round(sin(t*30)*2),'#ffd3e1');glow(c,30,12,13,hot,.97);
   c.restore();
  }
  poly(dark,-26,-5,-12,-19,12,-19,26,-6,19,13,6,21,-7,21,-21,12);
  poly(hull,-23,-5,-11,-17,10,-17,23,-6,19,9,7,16,-8,16,-19,9);
  rect(-10,-18,19,2,edge);rect(-6,-16,13,2,hot);
  poly(black,-16,-8,-8,-14,8,-14,16,-8,13,8,-1,16,-13,8);
  for(let j=0;j<4;j++){
   rect(-9+j*5,-12,3,2,j<b.hp?'#ff5879':steel);
  }
  rect(-12,-5,23,11,'#550c34');rect(-11,-4,21,8,'#ce1648');rect(-9,-2,17,4,hot);
  rect(-7,-1,12,2,'#fffacd');glow(c,-2,0,17,hot,.84);
  rect(-7,12,13,9,dark);rect(-5,13,9,5,blue);rect(-4,17,7,2,hot);
  if(b.launch<.72)glow(c,0,18,18,'#ff4632',.98);
  c.restore();
 }
 function missile(ctx,x,y,reverse){
  c=ctx;c.save();c.translate(round(x),round(y));if(reverse)c.scale(-1,1);
  const ink=reverse?cyan:'#ff4529';
  glow(c,0,0,16,ink,.85);
  rect(1,-1,26,2,ink+'9b');rect(4,-2,12,5,ink);rect(4,-1,9,3,'#fffad7');
  poly(dark,-10,0,-5,-5,8,-5,8,5,-5,5);rect(-5,-3,9,6,ink);rect(1,-3,2,6,'#fffbcf');
  rect(-7,-1,5,2,'#fff');rect(5,-5,3,10,ink);
  c.restore();
 }
 return {ronin,shard,drone,gate,gunship,missile};
})();

const Extras=(()=>{
 const {glow,box,pixelLine}=City, gold='#ffdb6d',white='#fff9ce';
 function shield(c,x,y,t){
  x=Math.round(x);y=Math.round(y+Math.sin(t*4)*2);
  glow(c,x,y,19,'#ffb11c',.62);
  for(let i=-9;i<=9;i++){
   const w=Math.max(0,Math.round(i<-6?(i+9)*2.6:i<3?8:8-(i-3)*1.25));
   box(c,x-w,y+i,w*2+1,1,gold);
   if(w>1&&i>-8&&i<8)box(c,x-w+2,y+i,2*w-3,1,'#68381b');
   if(w>4&&i>-5&&i<6)box(c,x,y+i,w-3,1,'#ffc034');
  }
  pixelLine(c,x-7,y-6,x,y-9,white);pixelLine(c,x,y-9,x+7,y-6,white);
  box(c,x-1,y-4,2,8,white);box(c,x-3,y-2,6,2,white);
 }
 function aura(c,x,y,t,power,reduced){
  const col=power?'#ffdd44':'#ffe280';
  glow(c,x,y,33,col,power?.38:.17);
  c.save();
  if(power){
   for(let i=0;i<13;i++){
    let dist=reduced?i*3:(i*11+t*187)%70;
    let top=y+Math.sin(i*9.42+i*.63)*21;
    c.globalAlpha=1-dist/75;
    box(c,x-dist,top,5+i%9,1,i%2?col:white);
   }
  }
  for(let i=0;i<140;i++){
   const a=i*Math.PI/70,phase=a+(reduced?0:t*(power?4:.8));
   const r=power?25+Math.sin(phase*11)*1.4:24;
   c.globalAlpha=.23+.65*Math.max(0,Math.sin(phase*4));
   box(c,x+2+Math.cos(a)*r,y+Math.sin(a)*r,2,1,i%4===0?white:col);
  }
  c.restore();
 }
 return {shield,aura}
})();
