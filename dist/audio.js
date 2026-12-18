'use strict';
// Unit gains on the mixer are independent. Muting never discards the saved mix.
const Synth=(()=>{
 const files={rain:'rooftops.mp3',fx:'fx.wav'};
 const gainScale={fx:.69,music:.85,rain:.43};
 const mix={music:68,fx:88,rain:31};
 const keys=['music','fx','rain'];
 const raw={},pending={},buffers={},loops={},buses={};
 const voices=new Set();
 const levels={step:.22,land:.53,shard:.49,combo:.57,press:.62,warning:.85,rocket:.6,charged:.63,parry:1,explode:1.04,overdrive:1.05,damage:.91};
 let ac,master,analyser,scope,enabled=true,visible=true,started=false,trackFade=1;
 let resumePromise=null,failed=false,retryAfter={},early=[];
 function readMix(){
  try{
   const parsed=JSON.parse(localStorage.getItem('neonronin.mix'));
   for(const k of keys)if(Number.isFinite(parsed?.[k]))mix[k]=Math.max(0,Math.min(100,parsed[k]));
  }catch{}
 }
 readMix();
 function prefetch(k){
  if(!raw[k])raw[k]=fetch('audio/'+files[k]).then(r=>{
   if(!r.ok)throw Error('Audio file unavailable');
   return r.arrayBuffer();
  }).catch(()=>{delete raw[k];return null});
  return raw[k];
 }
 prefetch('fx');prefetch('rain');
 function load(k){
  if(!ac||buffers[k]||pending[k]||performance.now()<(retryAfter[k]||0))return;
  pending[k]=true;
  prefetch(k).then(data=>{
   if(!data)throw Error('No audio data');
   return new Promise((ok,bad)=>ac.decodeAudioData(data.slice(0),ok,bad));
  }).then(buffer=>{
   delete pending[k];delete raw[k];buffers[k]=buffer;
   if(k==='fx'){
    const q=early;early=[];
    for(let a of q)if(performance.now()-a.at<620)effect(a.name,a.n);
   }else sync();
  }).catch(()=>{delete pending[k];delete raw[k];retryAfter[k]=performance.now()+1800});
 }
 function gain(param,target,time=.016){
  if(!ac)return;
  param.cancelScheduledValues(ac.currentTime);
  param.setTargetAtTime(target,ac.currentTime,time);
 }
 function update(){
  if(!master)return;
  gain(master.gain,enabled&&visible?1:0,.009);
  for(const k of keys)gain(buses[k].gain,gainScale[k]*mix[k]/100*(k==='music'?trackFade:1));
 }
 // Stream through one persistent element to avoid decoding a full song into RAM.
 let theme,playing=false,themeFailed=false;
 function syncTheme(){
  if(!ac)return;
  if(!theme){
   theme=new Audio('audio/theme.mp3');
   theme.loop=true;
   ac.createMediaElementSource(theme).connect(buses.music);
  }
  if(!visible||!enabled||!mix.music){
   theme.pause();return;
  }
  if(playing||!theme.paused)return;
  playing=true;
  theme.play().then(()=>{themeFailed=false}).catch(e=>{
   if(e.name!=='AbortError')themeFailed=true;
  }).finally(()=>{playing=false});
 }
 function sync(){
  syncTheme();
  if(!ac||!started||!enabled||!visible)return;
  const now=ac.currentTime;
  for(let [key,bus] of [['rain','rain']]){
   if(!key||!mix[bus]||loops[bus]?.key===key)continue;
   if(!buffers[key]){load(key);continue}
   const node=ac.createBufferSource(),v=ac.createGain();
   node.buffer=buffers[key];node.loop=true;
   node.connect(v);v.connect(buses[bus]);v.gain.value=0;
   v.gain.linearRampToValueAtTime(1,now+.32);
   const prev=loops[bus];
   if(prev){gain(prev.v.gain,0,.081);prev.node.stop(now+.45)}
   node.onended=()=>{node.disconnect();v.disconnect()};
   node.start(now);loops[bus]={node,v,key};
  }
 }
 function unlock(){
  if(!enabled||!visible)return;
  try{
   if(!ac){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC){failed=true;return}
    ac=new AC({latencyHint:'interactive'});
    master=ac.createGain();analyser=ac.createAnalyser();analyser.fftSize=256;
    analyser.smoothingTimeConstant=.48;scope=new Uint8Array(analyser.frequencyBinCount);
    const comp=ac.createDynamicsCompressor();
    comp.threshold.value=-7;comp.knee.value=5;comp.ratio.value=8;
    comp.attack.value=.003;comp.release.value=.146;
    for(const k of keys){buses[k]=ac.createGain();buses[k].gain.value=0;buses[k].connect(master)}
    master.connect(comp);comp.connect(analyser);analyser.connect(ac.destination);
    // A source started in this same gesture also unlocks WebKit's audio output.
    const primer=ac.createBufferSource();primer.buffer=ac.createBuffer(1,64,ac.sampleRate);primer.connect(master);primer.start();
    ac.onstatechange=()=>{if(ac?.state==='running')sync()};
    update();
   }
   started=true;
   if(ac.state!=='running'&&!resumePromise){
    resumePromise=ac.resume().then(()=>{failed=false;sync()}).catch(()=>{failed=true}).finally(()=>{resumePromise=null});
   }
   load('fx');sync();
  }catch{failed=true}
 }
 function effect(name,n=0){
  if(!enabled||!visible||!ac||!mix.fx)return;
  if(name==='jump'&&n===2)name='double';
  if(name==='slash'&&n%2===0)name='return';
  const cue=Effects[name];if(!cue)return;
  if(!buffers.fx){
   if(name!=='step')early=[...early.slice(-4),{name,n,at:performance.now()}];
   load('fx');return;
  }
  if(voices.size>22)return;
  const source=ac.createBufferSource(),v=ac.createGain();
  source.buffer=buffers.fx;
  v.gain.value=levels[name]||.83;
  const steps={shard:[0,3,7,10,12],combo:[0,3,7,12],step:[0,1,-1,0],drone:[0,-1,1]};
  if(steps[name])source.playbackRate.value=2**(steps[name][(Number(n)||0)%steps[name].length]/12);
  source.connect(v);v.connect(buses.fx);
  source.onended=()=>{source.disconnect();v.disconnect();voices.delete(source)};
  voices.add(source);source.start(0,cue[0],cue[1]);source.stop(ac.currentTime+cue[1]/source.playbackRate.value);
 }
 function level(k,val){
  if(!keys.includes(k))return;
  mix[k]=Math.max(0,Math.min(100,Math.round(Number(val))));
  try{localStorage.setItem('neonronin.mix',JSON.stringify(mix))}catch{}
  update();sync();
 }
 function set(on){
  enabled=on;
  if(!on)early=[];
  update();sync()
 }
 function fade(volume){trackFade=volume;update();sync()}
 function visibility(shown){
  visible=shown;
  if(!shown){
   syncTheme();early=[];
   for(const source of voices)try{source.stop()}catch{}
   if(ac&&ac.state==='running')ac.suspend().catch(()=>{});
  }else if(started&&enabled)unlock();
  update();
 }
 function meter(){
  if(!analyser||!enabled||ac.state!=='running')return [];
  analyser.getByteFrequencyData(scope);
  return [1,2,3,4,5,7,9,12,16,20,26,33,42,55,70,87].map(k=>Math.max(scope[k],scope[k+1])/255);
 }
 function label(){
  if(!enabled)return 'Muted';
  if(!mix.music&&!mix.rain&&!mix.fx)return 'Volumes at zero';
  if(failed)return 'Audio unavailable';
  if(ac?.state!=='running')return 'Tap to enable sound';
  if(!mix.music)return 'Music off';
  if(themeFailed)return 'Tap to retry';
  if(!theme||theme.readyState<2)return 'Loading theme…';
  return 'I Really Want to Stay at Your House'
 }
 return {unlock,effect,level,set,fade,visibility,meter,label,mix};
})();
