'use strict';
const City=(()=>{
 const TAU=Math.PI*2, mod=(x,m)=>((x%m)+m)%m;
 let seed=123, W,H,G, sector,sky,far,mid,near,road,glows={},p;
 const palettes=[
 ['#050a27','#242472','#a43389','#ff639d','#ffdc90','#ff2179','#46eaff','#fc428d','#4f3984','#1b2260','#0d153c','#080d2b'],
 ['#040e26','#063877','#126dab','#50d7e7','#efffda','#64ffff','#3cffe6','#ff40b0','#216198','#173b6e','#0a204d','#060c2e'],
 ['#110727','#371657','#bd255e','#ff855f','#fff39d','#ff3e47','#45eaff','#ff5662','#70305a','#381b52','#210e3f','#110a2b']
 ];
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const r=(n)=>Math.floor(rnd()*n), range=(a,b)=>a+r(b-a+1);
 function sheet(w,h){let s=document.createElement('canvas');s.width=w;s.height=h;let c=s.getContext('2d');c.imageSmoothingEnabled=false;return c}
 function box(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
 function vertical(c,y,h,colors){
  const g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
 }
 function glow(c,x,y,sz,color,opacity=1){
  if(!glows[color]){
   let q=sheet(96,96),g=q.createRadialGradient(48,48,.1,48,48,48);
   g.addColorStop(0,color);g.addColorStop(.22,color+'8c');g.addColorStop(.56,color+'2c');g.addColorStop(1,color+'00');
   box(q,0,0,96,96,g);glows[color]=q.canvas;
  }
  let a=c.globalAlpha;c.globalAlpha*=opacity;c.drawImage(glows[color],Math.floor(x-sz),Math.floor(y-sz),sz*2,sz*2);c.globalAlpha=a;
 }
 function pixelLine(c,x,y,x2,y2,color,size=1){
  const n=Math.ceil(Math.max(Math.abs(x2-x),Math.abs(y2-y)));
  for(let k=0;k<=n;k++)box(c,x+(x2-x)*k/(n||1),y+(y2-y)*k/(n||1),size,size,color);
 }
 function makeSky(){
  const c=sheet(W,H);
  const horizon=Math.floor(G*.77);
  box(c,0,0,W,H,vertical(c,0,horizon,[p[0],p[1],p[2],p[3]]));
  for(let j=0;j<W*G/690;j++){
   let x=r(W),y=r(horizon*.82);
   box(c,x,y,1,1,rnd()>.78?'#8ad9ff':'#7b93fc65');
   if(j%14===0)glow(c,x,y,4,p[6],.38);
  }
  const cx=Math.floor(W*(sector===1?.39:.63)),cy=Math.floor(G*(H>W?.465:.46)),R=Math.floor(Math.min(W*.213,G*.248,77));
  glow(c,cx,cy,R*2.2,p[5],.58);
  let ink=vertical(c,cy-R,R*1.77,[p[4],p[5]]);
  for(let y=-R;y<=R;y++){
   let d=y+R,ext=Math.round(Math.sqrt(R*R-y*y));
   if(d>R*.51&&d%Math.max(7,Math.floor(R/5.15))<Math.floor(d/R*2.8))continue;
   box(c,cx-ext,cy+y,ext*2,1,ink);
  }
  for(let i=0;i<30;i++){
   let x=r(W+60)-40,y=range(Math.floor(G*.15),horizon);
   let color=y<G*.54?p[0]+'45':p[2]+'50';
   let l=range(17,88),h=range(2,7);
   for(let j=0;j<l;j+=2){
    let top=Math.floor(Math.sin(j/l*Math.PI)*(Math.sin(j*.16)*1.5+h)+r(2));
    if(top>0)box(c,x+j,y-top,2,top,color);
    if(top>2&&rnd()<.34)box(c,x+j,y,4,1,p[3]+'55');
   }
   box(c,x+8,y+2,l,1,p[3]+'29');
  }
  return c.canvas;
 }
 function aerial(c,x,y,h,color,lit=true){
  box(c,x,y-h,1,h,color);
  if(h>12){box(c,x-1,y-h*.42,3,h*.42,color);box(c,x-3,y-h*.7,7,1,color)}
  if(lit){glow(c,x,y-h,5,p[7],.83);box(c,x,y-h,1,1,'#ffdeeb')}
 }
 function farBuildings(){
  const c=sheet(1080,H);
  for(let i=0;i<3;i++){
   for(let x=0;x<c.canvas.width;){
    const w=range(5+i*5,14+i*10),y=G*(.52+i*.073+rnd()*.23)-r(17),col=[p[8],p[9],p[10]][i];
    box(c,x,y,w,H-y,col);box(c,x+2,y-r(9),w*.55,10,col);
    box(c,x+1,y+2,2,H-y,p[3]+'25');
    if(rnd()<.64)aerial(c,x+r(w),y,range(4,23),col,rnd()<.25);
    let hue=rnd()>.52?p[6]:p[7];
    for(let row=2;row<G-y+22;row+=3+i)for(let q=2;q<w-1;q+=3){
     if(rnd()<.5)box(c,x+q,y+row,rnd()>.6?2:1,rnd()>.84?2:1,hue+(rnd()>.45?'68':'c9'));
    }
    if(rnd()<.25)box(c,x+w-3,y+4,1,range(5,23),hue+'a8');
    x+=w+r(4);
   }
  }
  box(c,0,G*.56,1080,G*.54,vertical(c,G*.58,G*.54,[p[2]+'00',p[3]+'55',p[0]+'aa']));
  return c.canvas;
 }
 const words=['電気','夜空','東京','未来','ラーメン','カラオケ','ネオン','酒場','銀月','雨','雷神','光','侍','都市'];
 function sign(c,x,y,s,hue,word){
  const h=word.length*(s+2)+6;
  glow(c,x+s*.5,y+h*.5,s*1.95,hue,.3);
  box(c,x-1,y-1,s+6,h+2,p[0]);
  box(c,x,y,s+4,h,hue+'ca');box(c,x+1,y+1,s+2,h-2,p[0]);
  box(c,x+2,y+2,s,h-4,hue+'35');
  c.font='700 '+s+'px Sign, sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.shadowColor=hue;c.shadowBlur=4;c.fillStyle=hue;
  for(let i=0;i<word.length;i++)c.fillText(word[i],Math.floor(x+s/2+2),Math.floor(y+s/2+3+(s+2)*i));
  c.shadowBlur=0;
  for(let j=0;j<h;j+=3)box(c,x+1,y+j,s+2,1,p[0]+'33');
 }
 function tower(c,x,y,w,n){
  let base=p[10],dark=p[11],side=w*.26|0;
  const hot=rnd()<.53?p[6]:p[7],cold=hot===p[6]?p[7]:p[6];
  const windows=[hot+'9c',cold+'68','#9abdff68',hot+'45',hot+'d0'];
  // Rooftop antenna arrays, stacked penthouses and illuminated setbacks.
  let tier=range(4,15);
  box(c,x+side-2,y-tier,w-side-4,tier,dark);
  for(let q=0;q<3;q++){
   const u=x+side+r(w-side-5);
   aerial(c,u,y-tier,range(5,n%3===0?43:22),dark,q===0);
  }
  if(n%5===1){box(c,x+side+5,y-32,8,32,base);box(c,x+side+6,y-30,2,23,hot+'aa');aerial(c,x+side+9,y-32,17,base)}
  box(c,x,y,w,H-y,dark);box(c,x+side,y+1,w-side-2,H-y,base);
  box(c,x+1,y+2,2,H-y,hot+'39');box(c,x+w-2,y+3,1,H-y,cold+'55');
  box(c,x+2,y+1,w-5,1,hot+'7a');
  if(n%3===2){
   for(let j=4;j<w-4;j+=4){box(c,x+j,y+7,2,H-y,dark);box(c,x+j,y+r(32)+10,1,range(18,75),hot+'a8')}
  }else{
   let h=range(2,4),ww=range(2,5);
   for(let yy=y+6;yy<G+28;yy+=h+3){
    let tint=windows[r(windows.length)];
    for(let a=4;a<w-ww-2;a+=ww+2){
     if(rnd()<.75)box(c,x+a,yy,ww,h,rnd()<.3?windows[r(windows.length)]:tint);
     else box(c,x+a,yy,ww,h,p[0]+'88');
    }
    if(rnd()>.82){box(c,x+side,yy-2,w-side-2,2,dark);box(c,x+w-6,yy-1,6,1,'#d5fcffa0')}
   }
  }
  box(c,x+side-2,y+2,3,H-y,dark);
  if(n%2===0){box(c,x+side,y+3,1,range(21,80),hot);glow(c,x+side,y+7,12,hot,.7)}
  if(n%4===0){
   const ay=y+20,sz=w-8;box(c,x+4,ay,sz,sz*.64,dark);
   box(c,x+5,ay+1,sz-2,sz*.64-2,vertical(c,ay,sz*.64,[hot+'77',cold+'55']));
   for(let i=0;i<3;i++){
    for(let k=0;k<sz*.29;k++)box(c,x+sz/2+7+i*sz*.16-k*.46,ay+sz*.15+k,sz*.1,1,hot);
   }
   for(let k=0;k<sz*.64;k+=3)box(c,x+5,ay+k,sz-2,1,dark+'66');
   glow(c,x+w*.5,ay+sz*.3,sz*.88,hot,.26);
  }else if(n%3!==1){
   sign(c,x+(n%2===0?w-10:-6),y+12+r(15),range(11,16),hot,words[r(words.length)]);
  }
 }
 function midBuildings(){
  const c=sheet(1460,H);
  let n=0;
  for(let x=10;x<1410;){
   let w=range(29,58), y=G*(n%5===0?.23+rnd()*.25:.42+rnd()*.39);
   tower(c,x,Math.floor(y),w,n);
   x+=w+range(7,52);n++;
  }
  const roadY=Math.round(G*.84);
  box(c,0,roadY,1460,8,p[11]);box(c,0,roadY,1460,1,p[6]+'bb');box(c,0,roadY+6,1460,1,p[7]+'99');
  for(let i=0;i<1460;i+=50){
   box(c,i,roadY+7,5,H-roadY,p[11]);box(c,i,roadY-2,1,3,p[11]);
   box(c,i,roadY+2,24,1,p[7]);glow(c,i+13,roadY+2,12,p[7],.35);
  }
  box(c,0,G*.42,1460,G*.7,vertical(c,G*.42,G*.7,[p[0]+'00',p[1]+'22',p[1]+'ae',p[0]]));
  return c.canvas;
 }
 function closeBuildings(){
  const c=sheet(1130,H);
  for(let x=0;x<1130;){
   let w=range(27,109), y=G-range(5,47);
   box(c,x,y,w,H-y,p[11]);box(c,x+2,y,w-4,1,p[6]+'65');
   for(let a=4;a<w-5;a+=8)for(let b=y+4;b<G;b+=7)box(c,x+a,b,4,3,rnd()<.7?p[6]+'45':p[7]+'66');
   if(rnd()>.5)box(c,x+w*.25,y-5,w*.25,6,p[11]);
   if(w>60) aerial(c,x+9,y,range(8,36),p[11],false);
   x+=w+range(10,44);
  }
  for(let i=0;i<3;i++){
   const x=118+i*367,y=Math.floor(G*(i===1?.31:.52));
   box(c,x,y,4,G-y,p[11]);box(c,x,y,1,G-y,p[6]+'50');
   for(let j=0;j<2;j++){
    box(c,x-10,y+6+j*8,24,2,p[11]);
    for(let k=-8;k<14;k+=6)box(c,x+k,y+3+j*8,2,4,p[11]);
   }
   box(c,x+5,y+25,10,3,p[11]);box(c,x+6,y+29,3,6,p[11]);
   const span=i===2?396:367, nextY=Math.floor(G*(i===0?.31:.52));
   for(let j=0;j<2;j++){
    for(let k=0;k<span;k++){
     const f=k/span,yy=y+(nextY-y)*f+5+j*8+(22+9*j)*4*f*(1-f);
     box(c,(x+k)%1130,yy,1,1,p[11]);
    }
   }
   if(i!==1)sign(c,x+7,y+30,14,i?p[7]:p[6],sector===1?'夜空':i?'ネオン':'電気');
  }
  // Lower contrast just behind the play lane.
  box(c,0,G-121,1130,168,vertical(c,G-121,168,[p[11]+'00',p[11]+'62',p[11]+'ad']));
  return c.canvas;
 }
 function roof(){
  const c=sheet(640,H-G+2);
  box(c,0,0,640,H-G+2,'#03081c');
  box(c,0,0,640,2,'#7ef9ff');box(c,0,2,640,1,'#1472be');
  box(c,0,3,640,8,vertical(c,3,8,['#243b62','#0a1734']));
  for(let x=0;x<640;x+=32){
   box(c,x,3,1,8,'#04071b');box(c,x+2,5,1,2,'#769eca');
   box(c,x+30,6,1,1,'#395180');box(c,x+1,9,30,1,'#132749');
   if(x%96===0){box(c,x+8,5,16,2,p[6]);glow(c,x+16,5,12,p[6],.39)}
   box(c,x+5,13,26,1,'#18305b');
   box(c,x+6,14,24,H,'#0a122d');
   if(x%64===0){
    for(let j=0;j<7;j++)box(c,x+9,18+j*3,18,1,'#243555');
    box(c,x+4,12,2,H,'#1c294c');
   }else{
    box(c,x+9,16,2,20,'#141f42');box(c,x+11,17,16,2,'#0e1a37');
    for(let j=0;j<3;j++)box(c,x+12+j*4,21,2,1,j===0?p[7]:'#344574');
   }
  }
  for(let x=0;x<640;x+=80){
   box(c,x,39,80,7,'#03071c');box(c,x,40,80,1,'#223863');
   box(c,x+44,38,6,10,'#182544');box(c,x+45,38,2,10,'#263762');
   box(c,x+1,10,80,1,'#324671');
  }
  box(c,0,8,640,H-G,vertical(c,8,Math.max(40,H-G-8),['#02071900','#02051870','#02051afc']));
  return c.canvas;
 }
 function prepare(w,h,g,stage){
  W=w;H=h;G=g;sector=stage;p=palettes[sector];seed=9203+stage*176;
  sky=makeSky();far=farBuildings();mid=midBuildings();near=closeBuildings();road=roof();
 }
 function tile(c,b,s){
  let x=-Math.floor(mod(s,b.width));for(;x<W;x+=b.width)c.drawImage(b,x,0);
 }
 function view(c,scroll,t){
  c.drawImage(sky,0,0);
  tile(c,far,scroll*.047);
  for(let i=0;i<7;i++){
   const left=i%3===0, x=mod(t*(12+i*2.7)*(left?-1:1)+i*103-scroll*.07,W+100)-50,y=Math.floor(G*(.25+.046*i))+Math.round(Math.sin(t+i*65)*2);
   const a=i%2?p[6]:p[7],b=left?-1:1;
   box(c,x-6,y,14,2,p[9]);box(c,x-3,y-1,6,1,p[10]);
   box(c,x+6*b,y,2,1,'#ffefd7');box(c,x-7*b,y,3,1,a);
   box(c,x-(left?0:22),y+1,21,1,a+'66');glow(c,x-6*b,y,6,a,.6);
  }
  tile(c,mid,scroll*.189);
  for(let i=0;i<5;i++){
   let x=mod(t*(28+5*i)+i*119-scroll*.189,W+60)-30,y=Math.round(G*.84)-4;
   box(c,x-10,y,12,3,p[10]);box(c,x-6,y-1,5,1,p[11]);box(c,x,y+1,2,1,'#fffacd');box(c,x-19,y+1,9,1,p[7]);glow(c,x-10,y,8,p[7],.44)
  }
  tile(c,near,scroll*.405);
  for(let k=0;k<W*.44;k++){
   const x=mod(k*123.4-t*65,W),y=mod(k*71.1+t*(110+k%13*6),H);
   box(c,x,y,1,3+k%3,'#b9dcff28');
  }
 }
 function floor(c,x,right,absolute){
  const a=Math.max(0,x|0),b=Math.min(W,Math.ceil(right));
  if(b<=a)return;
  for(let xx=a;xx<b;){
   let u=Math.floor(mod(absolute+xx,640)),w=Math.max(1,Math.min(640-u,b-xx));
   c.drawImage(road,u,0,w,road.height,xx,G,w,road.height);xx+=w;
  }
  for(let s of [-1,1]){
   let end=s===-1?right:x;
   if(end<-26||end>W+26)continue;
   let u=s===-1?right-7:x, col=s===-1?'#ffb742':p[6];
   box(c,u,G,7,26,'#080e26');box(c,u+1,G+1,5,22,'#24365b');
   for(let k=0;k<4;k++)pixelLine(c,u+1,G+4+5*k,u+4,G+1+5*k,col,2);
   box(c,u+(s===-1?-13:0),G,20,2,col);glow(c,u+3,G+2,15,col,.43);
  }
 }
 return {prepare,view,floor,glow,box,pixelLine};
})();
