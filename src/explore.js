function updateCamera(dt){
 const v=state,{x,s,y,yaw}=v,aspect=camera.aspect,phone=aspect<1.2;
 let a,b,fov=54;
 if(mode==='replay')[a,b,fov]=director.shot(v,phone);
 else if(recovery.walking){
  const w=recovery.walking,d=3.6;
  a=new V(w.x-sin(w.yaw)*d,w.y+2.55,-w.s+cos(w.yaw)*d);
  b=new V(w.x+sin(w.yaw)*.92,w.y+1.23,-w.s-cos(w.yaw)*.92);fov=62
 }else if(mode==='menu'){
  if(phone){
   let scale=max(1,.82/aspect);
   a=new V(-5.22*scale,1.7,-5.85*scale);b=new V(.08,.982,-.1);fov=clamp(43/aspect+4,43,64)
  }else{
   a=new V(-5.126,1.534,-5.719);b=new V(1.473,1.105,-1.348);fov=2*Math.atan(Math.tan(.34)*1.78/aspect)*180/PI;
   if(aspect>2.2){fov=32;a.multiplyScalar(.96)}
  }
 }else if(recovery.working&&cam===0){
  const t=recovery.target;
  const h=yaw+orbit+.98, focusX=t?mix(x,t.x,.51):x,focusS=t?mix(s,t.s,.51):s;
  const d=10.4*zoom;
  a=new V(focusX-d*sin(h),y+3.6+elevation,-focusS+d*cos(h));
  b=new V(focusX,y+1.15,-focusS);fov=56
 }else if(cam===1){
  a=body.localToWorld(new V(...vehicleCockpit[0]));b=body.localToWorld(new V(...vehicleCockpit[1]));fov=74
 }else if(cam===2){
  a=new V(-.549,wheels[0].y-.27,-2.73).applyMatrix4(car.matrixWorld);
  b=new V(-.829,wheels[0].y+.082,-1.356).applyMatrix4(car.matrixWorld);fov=60;
  let wet=smooth(.15,.43,v.water);
  a.lerp(new V(-2.01,wheels[0].y+.546,.46).applyMatrix4(car.matrixWorld),wet);
  b.lerp(new V(-.94,wheels[0].y+.23,-1.36).applyMatrix4(car.matrixWorld),wet)
 }else if(cam===3){
  // Driver's eye sits behind the windscreen, not on the bonnet.
  const [position,target]=vehicleCockpit;
  const seat=position[2]>-1?[position[0],position[1]+.13,position[2]+.26]:[position[0],position[1]+.11,position[2]+.19];
  a=body.localToWorld(new V(...(openWorld&&recovery.active?[-.43,1.20,-.68]:seat)));
  b=body.localToWorld(new V(target[0],a.y-state.y-.02,-9));fov=69
 }else if(cam===4||cam===5){
  const axle=(wheels[0].y+wheels[1].y)*.5;
  if(cam===4){
   a=new V(1.67,axle+.21,-.35).applyMatrix4(car.matrixWorld);
   b=new V(.89,axle+.12,-1.94).applyMatrix4(car.matrixWorld);fov=65
  }else{
   a=new V(0,axle+.17,-1.61).applyMatrix4(car.matrixWorld);
   b=new V(0,axle+.11,-8).applyMatrix4(car.matrixWorld);fov=80
  }
 }else{
  let hookYaw=0;
  if(v.anchor)hookYaw=-Math.sign((v.anchor.x-x)*cos(yaw)-(v.anchor.s-s)*sin(yaw))*.46;
  let h=yaw+orbit+hookYaw,d=(towing.active||recovery.active?13.6:8.25)*zoom;
  a=new V(x-d*sin(h)-cos(h)*.444,y+((vehicleTall?1.56:.85)+zoom*(towing.active||recovery.active?5.2:3.15))+elevation,-s+d*cos(h)-sin(h)*.444);
  b=new V(x+sin(h)*(towing.active||recovery.active?-1.85:1.89),y+(vehicleTall?.59:.19),-s-cos(h)*(towing.active||recovery.active?-1.85:1.89));fov=(phone?63:53)+abs(v.speed)*.42
 }
 if(mode==='drive'&&cam===0&&!recovery.working&&!recovery.walking){
  // Shorten the boom when a trunk crosses the line of sight.
  let dx=a.x-x,ds=-a.z-s,lim=1;
  for(let t of blockers){
   if(t.low)continue;
   let tx=t.x-x,ts=t.s-s,u=(tx*dx+ts*ds)/(dx*dx+ds*ds);
   if(u>.3&&u<1.12&&hypot(tx-u*dx,ts-u*ds)<t.r+.34)lim=min(lim,max(.41,u-.13))
  }
  boom=snap?lim:mix(boom,lim,1-exp(-dt*(lim<boom?18:4)));
  if(boom<1){a.x=x+dx*boom;a.z=-s-ds*boom;a.y+=.79*(1-boom)}
 }
 if(mode==='drive')a.y=max(.21,a.y,ground(a.x,-a.z)+(cam>=4?.125:.264));
 let k=snap||mode==='menu'||mode!=='replay'&&cam!==0?1:1-exp(-dt*(mode==='replay'?13:9.5));
 eye.lerp(a,k);aim.lerp(b,k);camera.position.copy(eye);camera.lookAt(aim);
 camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();sky.position.copy(eye);snap=false;
 const lightCenter=new V(x,y,-s);sun.target.position.copy(lightCenter);sun.position.copy(lightCenter).addScaledVector(sunDir,44);
 for(let o of flares)o.visible=lights&&body.worldToLocal(eye.clone()).z<-2.18;
 for(let o of beams)o.visible=lights;
 glow.visible=flareSun.visible=mode==='menu';air.rain.visible=true;limitView()
}
const pad=n=>String(n).padStart(2,'0'),format=t=>pad(floor(t/60))+':'+pad(floor(t)%60)+'.'+floor((t+.000001)*10)%10;
function resetCamera(){orbit=elevation=cam=0;zoom=1;snap=true}
function help(){
 if(mode==='finish')return;
 if(!paused)setClean(false);
 keys.clear();paused=!paused;$('modal').hidden=!paused;$('controls').hidden=false;$('finish').hidden=true;
 $('back').textContent=mode==='drive'?'Продолжить   [H]':'Назад   [H]';$('caption').textContent=mode==='drive'?'Пауза':'Северный хребет';
 sound.update()
}
function mute(){
 muted=!muted;quiet=muted;save();$('sound').classList.toggle('off',muted);if(!muted)sound.start();sound.update()
}
function applyLights(on){
 lights=on;running.color.setHex(lights?0xfff7dc:0x888678);signal.color.setHex(lights?0xff971d:0x884512)
}
function toggleLights(){applyLights(!lights);sound.knock(.75);snap=true}
function setClean(on){
 cleanMode=on;document.body.classList.toggle('clean',on);
 if(on)$('world').style.cursor='none';else $('world').style.cursor='';
 snap=true
}

window.addEventListener('keydown',e=>{
 const k=e.code;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Backspace','Space','Tab','Enter'].includes(k))e.preventDefault();
 if(e.repeat)return;
 if(k==='KeyM'){mute();return}
 if(!board.hidden){
  if(['Escape','KeyH','Tab'].includes(k))closeBoard();
  else if(k==='Enter'){if(contract)closeBoard();else signContract()}
  return
 }
 if(recovery.shown&&recovery.control(k))return;
 if(k==='KeyH'||k==='Escape'){help();return}
 if(paused){if(k==='Enter')help();return}
 if(recovery.control(k))return;
 if(k==='Tab'||k==='KeyJ'){if(!recovery.active)openBoard();return}
 if(k==='KeyU'){setClean(!cleanMode);return}
 if(k==='KeyT'){hitchAction();return}
 if(k==='KeyX'){operate();return}
 keys.add(k);
 if(k==='KeyQ'||k==='KeyE'){
  if(k==='KeyQ')toggleDrive();else {state.diff=!state.diff;sound.knock(1)}
 }
 if(k==='KeyF')hook();
 if(k==='KeyC'){cam=(cam+1)%6;orbit=elevation=0;zoom=1;snap=true;pointText(['Камера преследования','Капот','Передняя подвеска','Глаза водителя','Правое колесо','Мост · вид вперёд'][cam],1.3)}
 if(k==='KeyL')toggleLights();if(k==='Backspace')returnToTrack()
});
for(const el of document.querySelectorAll('#touch button,#drive .toggle')){
 let k=el.dataset.k||({awd:'KeyQ',diff:'KeyE',low:'ShiftLeft',winch:'KeyF'})[el.id];
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);if(k==='ShiftLeft'&&keys.has(k)){keys.delete(k);return}
 el.classList.add('down');window.dispatchEvent(new KeyboardEvent('keydown',{code:k}))};
 el.onlostpointercapture=()=>{el.classList.remove('down');if(k!=='ShiftLeft')keys.delete(k)};
}
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();drag=null;if(mode==='drive'&&!paused)help();else if(mode==='replay')director.hold()});
$('back').onclick=()=>mode==='finish'?restart():help();
$('info').onclick=$('helpBtn').onclick=help;$('sound').onclick=mute;
$('fs').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
$('world').onpointerdown=e=>{if(mode==='drive'&&!cam||mode==='replay'){arrivalShot=false;drag=[e.clientX,e.clientY];$('world').setPointerCapture(e.pointerId)}};
$('world').onpointermove=e=>{if(drag){orbit-=(e.clientX-drag[0])*.008;elevation=clamp(elevation+(e.clientY-drag[1])*.016,-1.9,4);drag=[e.clientX,e.clientY]}};
$('world').onpointerup=$('world').onpointercancel=()=>{drag=null};
$('world').onwheel=e=>{if(mode==='drive'&&!cam||mode==='replay')zoom=clamp(zoom+e.deltaY*.0008,.55,1.74)};
// Reuse a static shadow map. Under sustained load, stagger offscreen passes
// instead of reducing the resolution or slowing the fixed-step simulation.
const passes=(()=>{
 const lastEye=new V(),lastQ=new T.Quaternion(),pose={};
 let mean=.016,economy=false,lastMirror=-1000,lastShade=-1000,hudAt=-1000;
 function render(t,delta,cut){
  if(delta>0&&delta<.09&&frameId>12)mean+=.035*(delta-mean);
  if(lean||mean>.023)economy=true;
  if(!lean&&mean<.018)economy=false;
  if(mode==='drive'&&!cleanMode&&(cut||t-hudAt>=(lean||economy?64:36))){hud();hudAt=t}
  const v=state,fresh=!frameId||cut;
  const drift=camera.position.distanceToSquared(lastEye),turn=1-abs(lastQ.dot(camera.quaternion));
  const moving=abs(v.x-pose.x)+abs(v.y-pose.y)+abs(v.s-pose.s)>.006||
   abs(v.pitch-pose.pitch)+abs(v.roll-pose.roll)+abs(v.yaw-pose.yaw)+abs(v.steer-pose.steer)>.005||
   abs(wheels[2].angle-pose.wheel)>.048||!!v.anchor!==pose.hitched;
  const active=mode==='drive'||mode==='replay'&&director.active;
  const still=!moving&&turn<.0000002&&drift<.000025;
  const live=active&&(recovery.active||v.spin>.01||v.anchor||drops.count||flecks.count||sparkMesh.count);
  const elapsed=t-lastMirror;
  const mirrorNow=fresh||turn>.001||drift>.12||(!still||live||challenge.visible)&&(
   economy?frameId%2===0&&elapsed>=25:elapsed>=(cam===2||mode==='replay'?12:19));
  if(mirrorNow&&!lean){
   reflect();lastMirror=t;lastEye.copy(camera.position);lastQ.copy(camera.quaternion)
  }
  gl.shadowMap.autoUpdate=fresh||(recovery.active&&t-lastShade>66)||moving&&(!economy||!mirrorNow||t-lastShade>75);
  if(gl.shadowMap.autoUpdate){
   lastShade=t;Object.assign(pose,{x:v.x,y:v.y,s:v.s,yaw:v.yaw,pitch:v.pitch,roll:v.roll,steer:v.steer,wheel:wheels[2].angle,hitched:!!v.anchor})
  }
 }
 return render
})();
let frameId=0,previous=0,bank=0;
function resize(){
 const w=innerWidth,h=innerHeight;gl.setPixelRatio(min(devicePixelRatio,1.5,(lean?880:quality===2?2048:1600)/w)*autoScale);gl.setSize(w,h,false);camera.aspect=w/h;
 snap=true;frameId=0
}
window.addEventListener('resize',resize);
function frame(t){
 let delta=previous?clamp((t-previous)/1000,0,.1):0;previous=t;
 if(!paused&&quality===0&&frameId>12&&autoScale>.62){
  slowFrames=delta>.042?slowFrames+1:max(0,slowFrames-1);
  if(slowFrames>23){autoScale*=.83;slowFrames=0;resize()}
 }
 if(!paused||frameId===0){
  if(paused)delta=0;
  if(mode==='replay')director.advance(delta);
  else clock.value+=delta;
  if(mode==='drive'){
   streamWorld(state.x,state.s);bank+=delta;
   while(bank>=tick&&mode==='drive'){race(tick);bank-=tick}
  }
  let cut=snap;
  if(mode==='drive'||mode==='replay'||snap||!frameId)syncRig();
  updateFX(mode==='replay'?0:delta);towing.draw();recovery.render();updateHubs(missionPoint());updateCamera(delta);
  sound.update();passes(t,delta,cut);
  gl.render(scene,camera);frameId++
 }
 requestAnimationFrame(frame)
}

resize();startRegion();frame(performance.now());$('loading').hidden=true;
