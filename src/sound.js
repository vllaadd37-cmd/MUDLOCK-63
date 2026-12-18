const sound=(()=>{
 let ac,master,bus,buffer,engine=[],rain,mud,splash,fizz,filter;
 const ease=(param,d,t=.076)=>param.setTargetAtTime(d,ac.currentTime,t);
 function noiseLayer(kind,hz,q){
  const n=ac.createBufferSource(),f=ac.createBiquadFilter(),gain=ac.createGain();
  n.buffer=buffer;n.loop=true;f.type=kind;f.frequency.value=hz;f.Q.value=q;
  n.connect(f).connect(gain).connect(bus);gain.gain.value=0;n.start(0,rand()*1.7);return {gain:gain.gain,freq:f.frequency,rate:n.playbackRate}
 }
 function start(){
  if(ac){if(ac.state==='suspended')ac.resume();return}
  if(!window.AudioContext)return;
  ac=new AudioContext();master=ac.createGain();master.gain.value=0;
  let comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=15;comp.ratio.value=5;comp.attack.value=.008;comp.release.value=.24;
  bus=ac.createBiquadFilter();bus.type='lowpass';bus.frequency.value=1580;bus.Q.value=-3;
  let roll=ac.createBiquadFilter();roll.type='lowpass';roll.frequency.value=1750;
  bus.connect(roll).connect(comp).connect(master).connect(ac.destination);
  buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);let data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=420;filter.connect(bus);
  let wave=ac.createPeriodicWave(new Float32Array(11),Float32Array.from([0,.66,1,.46,.74,.38,.31,.33,.23,.09,.04]));
  for(let [ratio,gain] of [[1,.28],[.503,.17],[2.013,.071]]){
   let o=ac.createOscillator(),amp=ac.createGain();o.setPeriodicWave(wave);o.frequency.value=32*ratio;
   amp.gain.value=gain;o.connect(amp).connect(filter);o.start();engine.push({o,amp,ratio,gain})
  }
  rain=noiseLayer('bandpass',980,.58);mud=noiseLayer('bandpass',165,2.4);splash=noiseLayer('lowpass',1180,.32);fizz=noiseLayer('bandpass',307,1.3);
  ac.resume()
 }
 function knock(k=1){
  if(!ac||muted)return;
  let now=ac.currentTime;
  for(let r of [1,1.49]){
   let o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(k*157*r,now);o.frequency.exponentialRampToValueAtTime(54*k*r,now+.071);
   g.gain.setValueAtTime(.32/k**.28,now);g.gain.exponentialRampToValueAtTime(.0001,now+.194/sqrt(k));
   o.connect(g).connect(bus);o.start(now);o.stop(now+.23)
  }
  let n=ac.createBufferSource(),gain=ac.createGain();n.buffer=buffer;gain.gain.value=.29;
  gain.gain.exponentialRampToValueAtTime(.0001,now+.071);n.connect(gain).connect(bus);n.start(now,.4,.095)
 }
 function update(){
  if(!ac)return;
  let v=state,t=ac.currentTime,r=v.rpm,throttle=abs(v.gas),move=clamp(abs(v.speed)*.26+v.spin*.58);
  if(mode==='replay')r*=.58+.42*director.rate;
  ease(master.gain,muted||paused||mode==='replay'&&!director.active?0:mode==='drive'||mode==='replay'?.7:.23);
  let pulse=1+.016*sin(t*21)+.009*sin(t*34);
  for(let {o,amp,ratio,gain} of engine){ease(o.frequency,ratio*(r/(vehicleTall?32:vehicleIndex===3?21:24))*pulse,.048);ease(amp.gain,gain*(.73+.28*throttle))}
  ease(filter.frequency,315+throttle*218+r*.064);ease(rain.gain,biome.weather==='rain'?.051:.012);
  ease(fizz.gain,.094+throttle*.23);ease(fizz.freq,clamp(r*.25,210,790));
  ease(mud.gain,move*v.mud*(1.63+.54*sin(t*11)));ease(mud.freq,194+85*sin(t*16.8)+41*sin(t*33));ease(mud.rate,.84+.2*sin(t*14));
  ease(splash.gain,min(.49,v.water*1.6)*move);ease(splash.freq,675+move*703+87*sin(t*25))
 }
 return {start,update,knock,tick(){knock(4.5)}}
})();
// Cameras and race state
let snap=true,orbit=0,elevation=0,zoom=1,drag=null,eye=new V(),aim=new V();
let boom=1;
// Instant replay, recorded in simulation time. No capture, video encoding or frame buffers.
// Each stream is a bounded ring. Retain up to 12 s of poses plus a short particle tail.
