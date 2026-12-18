function updateCamera(dt){
 const v=state,{x,s,y,yaw}=v,aspect=camera.aspect,phone=aspect<1.2;
 let a,b,fov=54;
 if(mode==='replay')[a,b,fov]=director.shot(v,phone);
 else if(mode==='menu'){
  if(phone){
   let scale=max(1,.82/aspect);
   a=new V(-5.22*scale,1.7,-5.85*scale);b=new V(.08,.982,-.1);fov=clamp(43/aspect+4,43,64)
  }else{
   a=new V(-5.126,1.534,-5.719);b=new V(1.473,1.105,-1.348);fov=2*Math.atan(Math.tan(.34)*1.78/aspect)*180/PI;
   if(aspect>2.2){fov=32;a.multiplyScalar(.96)}
  }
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
  let h=yaw+orbit+hookYaw,d=(phone?7.26:6.87)*zoom;
  a=new V(x-d*sin(h)-cos(h)*.444,y+((vehicleTall?1.56:.85)+zoom*2.58)+elevation,-s+d*cos(h)-sin(h)*.444);
  b=new V(x+sin(h)*1.89,y+(vehicleTall?.59:.19),-s-cos(h)*1.89);fov=(phone?63:53)+abs(v.speed)*.42
 }
 if(mode==='drive'&&cam===0){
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
 if(mode==='drive')a.y=max(.21,a.y,ground(a.x,-a.z)+.264);
 let k=snap||mode==='menu'||mode!=='replay'&&cam!==0?1:1-exp(-dt*(mode==='replay'?13:9.5));
 eye.lerp(a,k);aim.lerp(b,k);camera.position.copy(eye);camera.lookAt(aim);
 camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();sky.position.copy(eye);snap=false;
 const lightCenter=new V(x,0,-s);sun.target.position.copy(lightCenter);sun.position.copy(lightCenter).addScaledVector(sunDir,44);
 for(let o of flares)o.visible=lights&&body.worldToLocal(eye.clone()).z<-2.18;
 for(let o of beams)o.visible=lights;
 glow.visible=flareSun.visible=mode==='menu';air.rain.visible=true;limitView()
}
const pad=n=>String(n).padStart(2,'0'),format=t=>pad(floor(t/60))+':'+pad(floor(t)%60)+'.'+floor((t+.000001)*10)%10;
function refreshStage(){
 const cp=route[stage];if(!cp)return;
 $('num').textContent=pad(stage+1);$('name').textContent=cp.name;$('difficulty').textContent='Ворота  ·  '+(stage+1)+' / 3';
 gates.forEach((g,i)=>g.visible=i===stage)
}
function resetCamera(){orbit=elevation=cam=0;zoom=1;snap=true}
function restart(){
 director.close();setClean(false);$('replayBtn').hidden=false;bank=0;sound.start();mode='drive';stage=0;timer=0;paused=false;splits=[];keys.clear();resetCamera();
 $('modal').hidden=$('menu').hidden=$('brand').hidden=true;$('hud').hidden=$('info').hidden=false;
 go=false;holding=0;remaining=45;restoreTrail();spawn();state.awd=tune[0]==='AWD';challenge.begin();refreshStage();
 pointText(jobIndex===1?'Остановитесь у первых ворот для погрузки':jobIndex===2?'45 секунд на старте  ·  +25 за ворота':matchMedia('(pointer:coarse)').matches?'Двигайтесь к флагу  ·  Нажмите на привод для переключения':'W A S D  ·  Движение       C  ·  Камера       H  ·  Пауза',5)
}
function recover(){
 if(mode!=='drive')return;resetCamera();spawn(stage?route[stage-1].s+.23:0);state.awd=tune[0]==='AWD';holding=0;pointText('Возврат на маршрут')
}
function win(){
 challenge.finish();
 const record=!records[key()]||records[key()]>timer;
 if(record){records[key()]=timer;save()}
 $('finishTitle').textContent=['Маршрут пройден','Груз доставлен','Успели в срок'][jobIndex];
 $('finishActions').hidden=$('shareNote').hidden=false;
 setClean(false);$('replayBtn').hidden=true;state.gas=state.spin=0;state.rpm=760;snap=true;mode='finish';keys.clear();sound.knock(2);$('hud').hidden=$('info').hidden=true;
 $('modal').hidden=false;$('controls').hidden=true;$('finish').hidden=false;
 $('caption').textContent=courses[mapIndex][0]+(record?' · Новый рекорд':' · 3 из 3');$('back').textContent='Новый заезд   [R]';$('finishTime').textContent=format(timer);
 $('splits').innerHTML=route.map((cp,i)=>'<div class="line">'+pad(i+1)+'  ·  '+cp.name+'<span>'+format(splits[i]-(splits[i-1]||0))+'</span></div>').join('')
}
function help(){
 if(mode==='finish')return;
 if(!paused)setClean(false);
 keys.clear();paused=!paused;$('modal').hidden=!paused;$('controls').hidden=false;$('finish').hidden=true;
 $('back').textContent=mode==='drive'?'Продолжить   [H]':'Назад   [H]';$('caption').textContent=mode==='drive'?'Пауза':'Северный хребет';
 sound.update()
}
let remaining=0,holding=0,go=false;
function taskText(){
 if(jobIndex===1)return ['Остановитесь для погрузки','Груз на борту · К переправе','Остановитесь для разгрузки'][stage];
 if(jobIndex===2)return 'Осталось '+Math.ceil(remaining)+' с'+(stage<2?'  ·  Бонус +25 с':'');
 return 'Разведка  ·  '+courses[mapIndex][0]
}
function navigatorMap(){
 const c=$('routeMap'),g=c.getContext('2d'),x=s=>114+road(s)*7.35,y=s=>322-s*1.88;
 g.clearRect(0,0,228,352);g.lineCap='round';g.lineJoin='round';
 g.fillStyle='#73afc04a';g.fillRect(0,y(83),228,34);
 for(let i=0;i<trophyForks.length;i++){
  const [a,b]=trophyForks[i];g.beginPath();for(let j=a;j<=b;j++)g.lineTo(x(j)+forkShift(j,i)*7.35,y(j));
  g.strokeStyle='#171b17';g.lineWidth=14;g.stroke();g.strokeStyle='#af9771';g.lineWidth=8;g.stroke()
 }
 g.beginPath();for(let i=0;i<=154;i++)g.lineTo(x(i),y(i));
 g.strokeStyle='#0b0f12';g.lineWidth=31;g.stroke();g.strokeStyle='#ffffff49';g.lineWidth=27;g.stroke();
 g.setLineDash([7,7]);g.strokeStyle='#f7f7e9';g.lineWidth=3;g.stroke();g.setLineDash([]);
 route.forEach(({s},i)=>{g.save();g.translate(x(s),y(s));g.rotate(Math.PI/4);g.fillStyle=i===stage?'#ffb526':i<stage?'#92e0ba':'#fff';g.fillRect(-8,-8,16,16);g.restore()});
 g.save();g.translate(clamp(114+state.x*7.35,14,214),y(state.s));g.rotate(state.yaw);g.beginPath();g.moveTo(0,-18);g.lineTo(-13,13);g.lineTo(0,8);g.lineTo(13,13);g.closePath();g.strokeStyle='#10232d';g.lineWidth=6;g.stroke();g.fillStyle='#ffb526';g.fill();g.restore()
}
function race(dt){
 flashTime-=dt;
 if(!go&&!['KeyW','KeyS','ArrowUp','ArrowDown'].some(k=>keys.has(k))&&!state.anchor)return;
 go=true;physics(dt);timer+=dt;director.record();challenge.record();
 if(jobIndex===2&&(remaining-=dt)<=0){
  mode='finish';keys.clear();setClean(false);sound.knock(.6);
  $('hud').hidden=$('info').hidden=$('replayBtn').hidden=$('controls').hidden=true;
  $('modal').hidden=$('finish').hidden=false;$('caption').textContent='Срочный рейс';
  $('finishTitle').textContent='Время вышло';$('finishTime').textContent=stage+' / 3';
  $('splits').textContent='Доберитесь до следующих ворот, чтобы получить ещё 25 секунд.';
  $('finishActions').hidden=$('shareNote').hidden=$('verdict').hidden=true;$('back').textContent='Повторить  [R]';return
 }
 let cp=route[stage],stop=jobIndex===1&&stage!==1;
 if(abs(state.s-cp.s)<(stop?3.45:1.5)&&abs(state.x-cp.x)<3.24){
  if(stop){
   if(abs(state.speed)>.52){holding=0;pointText('Остановитесь у флага · Отпустите газ',1);return}
   state.speed=0;holding+=dt;
   if(holding<1.25){pointText((stage?'Разгрузка':'Погрузка')+'  ·  '+floor(80*holding)+'%',.5);return}
  }
  holding=0;splits.push(timer);gates[stage].visible=false;stage++;sound.knock(2);
  if(stage===route.length){win();return}
  remaining+=25;refreshStage();challenge.label();
  pointText(jobIndex===1?(stage===1?'Груз закреплён · Двигайтесь по мосту':'На финише остановитесь у флага'):jobIndex===2?'Ворота пройдены  ·  +25 с':stage===1?'На мосту держитесь центра':'Q полный привод   E блокировка   Shift пониженная',3)
 }else holding=0
}
function hud(){
 const v=state,cp=route[stage];if(!cp)return;
 navigatorMap();$('task').textContent=taskText();$('time').textContent=format(timer);$('speed').textContent=pad(Math.round(abs(v.speed)*3.6));$('gear').textContent=v.speed<-.1?'R':v.low?'L':v.speed<.1?'N':'D';
 $('rev').style.width=clamp(v.rpm/4220)*100+'%';$('deep').textContent=Math.round(100*v.mud)+' см';$('depth').style.width=clamp(v.mud/.52)*100+'%';
 for(let name of ['awd','diff','low','winch'])$(name).classList.toggle('on',name==='winch'?!!v.anchor:v[name]);
 let pos=new V(cp.x,cp.y+3.45,-cp.s),d=hypot(v.x-cp.x,v.s-cp.s);pos.project(camera);
 let off=pos.z>1||pos.z<-1;
 $('point').style.left=(off?(pos.x>0?6:94):clamp(pos.x*50+50,6,94))+'%';$('point').style.top=(off?44:clamp(50-pos.y*50,max(22,100*(camera.aspect<1.2?135:119)/innerHeight),55))+'%';
 $('meters').textContent=Math.ceil(d)+' м';
 if(flashTime<=0){
  let msg='';
  if(v.s>cp.s+(jobIndex===1?3.45:1.6)||abs(v.x-road(v.s))>5.1)msg='Вне маршрута  ·  Backspace для возврата';
  else if(v.anchor)msg='Тяга  '+Math.round(v.tension*12.67)+' кН   ·   F отцепить';
  else if(v.gas&&abs(v.speed)<1.46&&v.mud>.1)msg=!v.awd?'Глубокая колея  ·  Q полный привод':!v.diff?'E блокировка дифференциала':!v.low?'Удерживайте Shift для тяги':'F зацепить лебёдку';
  else if(v.s>57&&v.s<64)msg='Сбавьте скорость перед мостом';
  $('msg').hidden=!msg;$('msg').textContent=msg
 }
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
 let k=e.code;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Backspace','Space','Enter'].includes(k))e.preventDefault();
 if(e.repeat)return;
 if(k==='KeyM'){mute();return}
 if(k==='KeyU'&&!paused&&(mode==='drive'||mode==='replay')){setClean(!cleanMode);return}
 if(mode==='replay'){director.input(k);return}
 if(k==='KeyV'){if(go)director.open();return}
 if(k==='KeyH'||k==='Escape'){if(mode==='finish')$('home').click();else help();return}
 if(k==='KeyR'||(k==='Enter'||k==='Space')&&mode!=='drive'&&!paused){restart();return}
 if(paused){if(k==='Enter')help();return}
 if(mode!=='drive')return;keys.add(k);
 if(k==='KeyQ'||k==='KeyE'){
  if(k==='KeyQ')toggleDrive();else {state.diff=!state.diff;sound.knock(1)}
 }
 if(k==='KeyF')hook();if(k==='KeyG')challenge.toggle();
 if(k==='KeyC'){cam=(cam+1)%6;orbit=elevation=0;zoom=1;snap=true;pointText(['Камера преследования','Капот','Передняя подвеска','Глаза водителя','Правое колесо','Мост · вид вперёд'][cam],1.3)}
 if(k==='KeyL')toggleLights();if(k==='Backspace')recover()
});
for(const el of document.querySelectorAll('#touch button,#drive .toggle')){
 let k=el.dataset.k||({awd:'KeyQ',diff:'KeyE',low:'ShiftLeft',winch:'KeyF'})[el.id];
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);if(k==='ShiftLeft'&&keys.has(k)){keys.delete(k);return}
 el.classList.add('down');window.dispatchEvent(new KeyboardEvent('keydown',{code:k}))};
 el.onlostpointercapture=()=>{el.classList.remove('down');if(k!=='ShiftLeft')keys.delete(k)};
}
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();drag=null;if(mode==='drive'&&!paused)help();else if(mode==='replay')director.hold()});
$('start').onclick=restart;$('back').onclick=()=>mode==='finish'?restart():help();
$('info').onclick=$('helpBtn').onclick=help;$('sound').onclick=mute;
$('fs').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
$('world').onpointerdown=e=>{if(mode==='drive'&&!cam||mode==='replay'){drag=[e.clientX,e.clientY];$('world').setPointerCapture(e.pointerId)}};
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
  const live=active&&(v.spin>.01||v.anchor||drops.count||flecks.count||sparkMesh.count);
  const elapsed=t-lastMirror;
  const mirrorNow=fresh||turn>.001||drift>.12||(!still||live||challenge.visible)&&(
   economy?frameId%2===0&&elapsed>=25:elapsed>=(cam===2||mode==='replay'?12:19));
  if(mirrorNow&&!lean){
   reflect();lastMirror=t;lastEye.copy(camera.position);lastQ.copy(camera.quaternion)
  }
  gl.shadowMap.autoUpdate=fresh||moving&&(!economy||!mirrorNow||t-lastShade>75);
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
   bank+=delta;
   while(bank>=tick&&mode==='drive'){race(tick);bank-=tick}
  }
  let cut=snap;
  if(mode==='drive'||mode==='replay'||snap||!frameId)syncRig();
  updateFX(mode==='replay'?0:delta);updateCamera(delta);challenge.draw();
  sound.update();passes(t,delta,cut);
  gl.render(scene,camera);frameId++
 }
 requestAnimationFrame(frame)
}
challenge.init();resize();restart();
frame(performance.now());$('loading').hidden=true;
}
