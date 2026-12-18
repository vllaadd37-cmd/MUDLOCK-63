const director=(()=>{
 const duration=12,poseKeys=['x','s','y','yaw','pitch','roll','steer','tension','film','speed','rpm','gas','spin','mud','water'];
 class Tape{
  constructor(capacity,stride){
   this.capacity=capacity;this.stride=stride;this.data=new Float32Array(capacity*stride);this.end=0
  }
  get start(){return max(0,this.end-this.capacity)}
  at(i){return (i%this.capacity)*this.stride}
  time(i){return this.data[this.at(i)]}
  push(t){let offset=this.at(this.end++);this.data[offset]=t;return offset}
  after(t){
   let a=this.start,b=this.end;
   while(a<b){let i=(a+b)>>>1;if(this.time(i)<=t+.00002)a=i+1;else b=i}
   return a
  }
 }
 const poses=new Tape(736,1+poseKeys.length+8+4),rainHits=new Tape(800,3),spray=new Tape(8448,11);
 const ruts=new Tape(147456,4),prints=new Tape(1936,17);
 const streams=[poses,rainHits,spray,ruts,prints];
 let saved,first=0,last=0,position=0,rate=.5,playing=true,lens=0,applied=0,stepNo=0;
 let tap=0,epoch=0,dirty=false,hitchSide=0,hitchTime=0,detachTime=0;
 const lenses=['С проводкой','С уровня колёс','С высоты','Вдоль борта'];
 function capture(){
  let i=poses.push(timer),a=poses.data;
  for(let key of poseKeys)a[++i]=state[key];
  for(let w of wheels){a[++i]=w.y;a[++i]=w.angle}
  a[++i]=state.anchor?trees.indexOf(state.anchor):-1;
  a[++i]=+lights;a[++i]=+state.brake;a[++i]=stage
 }
 function clear(){
  for(let stream of streams)stream.end=0;
  stepNo=0;epoch=clock.value-timer;capture()
 }
 function record(){
  if(++stepNo%2===0)capture()
 }
 function rut(k,before,after){
  let j=ruts.push(timer+tick),a=ruts.data;a[j+1]=k;a[j+2]=before;a[j+3]=after
 }
 function print(m){let k=prints.push(timer+tick);prints.data.set(m.elements,k+1)}
 function splash(x,z){let k=rainHits.push(timer+tick);rainHits.data[k+1]=x;rainHits.data[k+2]=z}
 function launch(d){
  let k=spray.push(timer+tick),a=spray.data;
  d.p.toArray(a,k+1);d.vel.toArray(a,k+4);a[k+7]=d.life;a[k+8]=d.size;a[k+9]=d.color;a[k+10]=d.kind
 }
 function terrainAt(n){
  let a=ruts.data;
  function write(i,slot){
   let j=ruts.at(i),k=a[j+1];grid[k]=a[j+slot];
   updateVertex(k);updateVertex(k-1);updateVertex(k+1);updateVertex(k-cols);updateVertex(k+cols)
  }
  while(applied>n)write(--applied,2);
  while(applied<n)write(applied++,3)
 }
 function tracks(t){
  terrainAt(ruts.after(t));
  let n=prints.after(t),k=max(prints.start,n-230);
  marks.count=n-k;
  for(let i=k;i<n;i++){
   let start=prints.at(i)+1;
   marks.instanceMatrix.array.set(prints.data.subarray(start,start+16),(i-k)*16)
  }
  marks.instanceMatrix.needsUpdate=true;
  let end=rainHits.after(t);
  for(let j=0;j<wakes.length;j++){
   let i=end-j-1;
   if(i<rainHits.start)wakes[j].z=-20;
   else{let k=rainHits.at(i);wakes[j].set(rainHits.data[k+1],rainHits.data[k+2],epoch+rainHits.time(i))}
  }
 }
 function particles(t){
  let n=0,end=spray.after(t),a=spray.data;
  for(let i=end-1;i>=spray.start&&n<debris.length;i--){
   let k=spray.at(i),age=max(0,t-a[k]);if(age>.86)break;
   let life=a[k+7]-age;if(life<=0)continue;
   let d=debris[n++];d.life=life;d.p.fromArray(a,k+1);d.vel.fromArray(a,k+4);
   d.p.addScaledVector(d.vel,age);d.p.y-=4.905*age*age;d.vel.y-=9.81*age;
   d.size=a[k+8];d.color=a[k+9];d.kind=a[k+10]
  }
  for(let i=n;i<debris.length;i++)debris[i].life=0
 }
 function sample(t){
  const next=poses.after(t),b=min(poses.end-1,next),a=max(poses.start,next-1);
  let u=clamp((t-poses.time(a))/max(.000001,poses.time(b)-poses.time(a)));
  let i=poses.at(a),j=poses.at(b),p=poses.data;
  for(let key of poseKeys)state[key]=mix(p[++i],p[++j],u);
  for(let w of wheels){
   w.y=mix(p[++i],p[++j],u);
   let from=p[++i],d=p[++j]-from;w.angle=from+Math.atan2(sin(d),cos(d))*u
  }
  let k=u<.5?i:j;
  state.anchor=trees[p[k+1]]||null;
  if(+lights!==p[k+2])applyLights(!!p[k+2]);
  state.brake=!!p[k+3];
  gates.forEach((g,i)=>g.visible=i===p[k+4]);
  clock.value=epoch+t;tracks(t);particles(t);
  $('seek').value=position;
  $('seek').style.setProperty('--progress',100*position/(last-first)+'%');
  $('clipNow').textContent=format(position).slice(3);
  dirty=false
 }
 function play(on){
  playing=on;
  $('runFilm').innerHTML='<svg viewBox="0 0 20 20"><path d="'+(on?'M4 3h4v14H4zM12 3h4v14h-4z':'M4 2 17 10 4 18Z')+'"/></svg>';
  sound.update()
 }
 function speed(x){rate=x;for(let el of $('rates').children)el.classList.toggle('active',Number(el.dataset.rate)===x)}
 function select(n){
  lens=n%lenses.length;orbit=elevation=0;zoom=1;snap=true;drag=null;
  $('lensName').textContent=lenses[lens].toUpperCase()
 }
 function seek(t){position=clamp(t,0,last-first);dirty=true;snap=true}
 function open(){
  if(mode==='replay'){close();return}
  if(mode==='menu'||paused||!go)return;
  if(timer-poses.time(poses.start)<.35){pointText('Записываем первые секунды заезда',1.25);return}
  if(timer-poses.time(poses.end-1)>.0001)capture();
  last=timer;first=max(poses.time(poses.start),last-duration);
  if(ruts.start>0)first=max(first,ruts.time(ruts.start));
  saved={mode,clock:clock.value,v:{...state},w:wheels.map(w=>[w.y,w.angle]),lights,cam,orbit,elevation,zoom,
   gates:gates.map(g=>g.visible),wakes:wakes.map(v=>v.clone()),marks:marks.instanceMatrix.array.slice(),count:marks.count,
   particles:debris.map(d=>({...d,p:d.p.clone(),vel:d.vel.clone()})),clean:cleanMode};
  setClean(false);mode='replay';drag=null;tap=0;
  for(let id of ['info','hud','modal','replayBtn'])$(id).hidden=true;
  $('review').hidden=false;$('seek').max=last-first;$('clipLength').textContent=format(last-first).slice(3);
  $('beats').replaceChildren();let hitch=false;hitchSide=0;
  for(let i=poses.after(first);i<poses.end;i++){
   let k=poses.at(i),p=poses.data,tree=trees[p[k+poses.stride-4]],a=!!tree;
   if(a){
    if(!hitchSide){
     const yaw=p[k+4];hitchSide=(tree.x-p[k+1])*cos(yaw)-(tree.s-p[k+2])*sin(yaw)>0?-1:1;
     hitchTime=poses.time(i)-first
    }
    detachTime=poses.time(i)-first
   }
   if(a&&!hitch){let marker=document.createElement('i');marker.style.left=100*(poses.time(i)-first)/(last-first)+'%';$('beats').append(marker)}
   hitch=a
  }
  applied=ruts.end;position=0;dirty=true;select(0);speed(.5);play(true);
  sample(first);snap=true
 }
 function close(){
  if(!saved)return;
  const s=saved;saved=null;terrainAt(ruts.end);
  mode=s.mode;Object.assign(state,s.v);clock.value=s.clock;
  wheels.forEach((w,i)=>{[w.y,w.angle]=s.w[i]});
  gates.forEach((g,i)=>g.visible=s.gates[i]);wakes.forEach((v,i)=>v.copy(s.wakes[i]));
  marks.instanceMatrix.array.set(s.marks);marks.instanceMatrix.needsUpdate=true;marks.count=s.count;
  debris.forEach((d,i)=>Object.assign(d,s.particles[i]));
  applyLights(s.lights);cam=s.cam;orbit=s.orbit;elevation=s.elevation;zoom=s.zoom;
  $('review').hidden=true;$('hud').hidden=$('info').hidden=$('replayBtn').hidden=mode!=='drive';
  $('modal').hidden=mode!=='finish';setClean(s.clean);drag=null;snap=true;previous=0;sound.update()
 }
 function advance(dt){
  if(playing){
   position+=dt*rate;
   if(position>=last-first){position=0;snap=true}
   dirty=true
  }
  if(dirty)sample(first+position);
  if(playing&&state.anchor&&state.tension>.08&&(tap-=dt*rate)<0){sound.tick();tap=.105}
 }
 function shot(v,phone){
  // Tracking rig in vehicle coordinates. The camera travels with the chassis but not its roll.
  let t=position/(last-first),angle,dist,level,fov,lead=.08;
  if(lens===0){
   angle=-.78-.43*smooth(0,1,t);dist=6.04;level=1.09+.41*cos(t*PI);fov=39;
   if(hitchSide){
    // Establish the side before the cable fires and hold it through release.
    let blend=smooth(hitchTime-1.6,hitchTime-.2,position)*(1-smooth(detachTime+.8,detachTime+2.2,position));
    angle=mix(abs(angle)*hitchSide,1.24*hitchSide,blend);dist=mix(dist,7.51,blend);
    level=mix(level,1.72,blend);lead=mix(lead,1.4,blend);fov+=5*blend
   }
  }else if(lens===1){
   angle=-1.24;dist=3.33;level=-.11;lead=1.01;fov=51
  }else if(lens===2){
   angle=2.43-t*.96;dist=8.2;level=6.86;lead=1.7;fov=46
  }else{
   angle=-2.21+.31*t;dist=5.81;level=.83;lead=-.34;fov=41
  }
  angle+=orbit;dist*=zoom*(phone?1.32:1);level+=elevation;
  if(phone)fov+=11;
  let ax=sin(angle)*dist,az=-cos(angle)*dist;
  const local=(u,h,z)=>new V(v.x+u*cos(v.yaw)-z*sin(v.yaw),v.y+h,-v.s+u*sin(v.yaw)+z*cos(v.yaw));
  let b=local(0,lens===1?-.083:.24,-lead),a=local(ax,level,az);
  // Lift over banks and keep trunks out of the tracking line.
  let dx=a.x-b.x,dz=a.z-b.z,limit=1;
  for(const tree of blockers){
   if(tree.low||abs(tree.x-v.x)>17||abs(tree.s-v.s)>17)continue;
   let x=tree.x-b.x,z=-tree.s-b.z,u=(dx*x+dz*z)/(dx*dx+dz*dz);
   if(u>.3&&u<1.12&&hypot(x-u*dx,z-u*dz)<tree.r+.47)limit=min(limit,max(.53,u-.125))
  }
  if(limit<1){a.x=b.x+dx*limit;a.z=b.z+dz*limit;a.y+=(1-limit)*2.65;fov+=18*(1-limit)}
  a.y=max(.34,a.y,ground(a.x,-a.z)+.49);
  return [a,b,fov]
 }
 function input(k){
  if(k==='Escape'||k==='KeyV')close();
  else if(k==='Space')play(!playing);
  else if(k==='KeyC')select(lens+1);
  else if(k==='ArrowLeft'||k==='ArrowRight'){play(false);seek(position+(k==='ArrowLeft'?-.2:.2))}
  else if(k==='Home'||k==='End'){play(false);seek(k==='Home'?0:last-first)}
  else if(['Digit1','Digit2','Digit3'].includes(k))speed([.25,.5,1][Number(k.slice(-1))-1])
 }
 $('replayBtn').onclick=$('reviewFinish').onclick=open;
 $('changeLens').onclick=()=>select(lens+1);$('leave').onclick=close;
 $('cleanFrame').onclick=()=>setClean(true);$('runFilm').onclick=()=>play(!playing);
 $('seek').oninput=e=>{play(false);seek(Number(e.target.value))};
 for(let el of $('rates').children)el.onclick=()=>speed(Number(el.dataset.rate));
 return {open,close,advance,shot,clear,record,print,rut,splash,launch,input,hold:()=>play(false),
  get active(){return playing},get rate(){return rate}}
})();

// An exported challenge contains only time splits and sampled poses. The rival
// is a single translucent mesh with no physics, lights or collision volumes.
const challenge=(()=>{
 let rival=null,best=null,own=null,shown=true,cursor=1,period=12,steps=0;
 const ghost=group(scene),fade={value:0};
 ghost.visible=false;
 function build(){
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{fade},
   vertexShader:`varying vec3 n,v;void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;
    gl_Position=projectionMatrix*p;
   }`,
   fragmentShader:`uniform float fade;varying vec3 n,v;void main(){
    float rim=pow(1.-clamp(dot(normalize(n),normalize(v)),0.,1.),1.8);
    float bands=.5+.5*cos(gl_FragCoord.y*1.7);
    gl_FragColor=vec4(mix(vec3(.12,.79,.78),vec3(.69,1.,.98),rim),fade*(.135+.07*bands+.66*rim));
   }`});
  shell(ghost,[[-2,0,.24,1.45,.54,.11],[-1.88,0,.24,1.56,.64,.12],[-.73,0,.22,1.69,.75,.1],[-.53,0,.16,1.81,.9,.09],[1.84,0,.16,1.81,.91,.08],[1.94,0,.18,1.74,.82,.1]],m);
  shell(ghost,[[-.766,0,.6,1.65,.066,.03],[-.417,0,.93,1.68,.78,.073],[1.82,0,.93,1.68,.78,.08],[1.91,0,.91,1.64,.72,.07]],m);
  shell(ghost,[[-.46,0,1.27,1.62,.08,.04],[-.31,0,1.29,1.69,.14,.06],[1.87,0,1.28,1.69,.14,.06],[1.94,0,1.25,1.56,.1,.049]],m);
  for(let sign of [-1,1]){
   let z=sign*2.08;
   shell(ghost,[[z-.125,0,-.074,1.95,.233,.08],[z+.125,0,-.074,1.95,.233,.08]],m);
   for(let axle of [-BASE,BASE]){
    cyl(ghost,R,.325,m,sign*TRACK,-.34,axle,'x',32);
    cyl(ghost,.244,.045,m,sign*1.08,-.34,axle,'x',24);
    let arch=mesh(ghost,new T.TorusGeometry(.586,.051,6,24,PI),m,sign, -.31,axle);arch.rotation.y=PI/2
   }
  }
  cyl(ghost,R,.324,m,0,.56,2.095,'z',32);cyl(ghost,.231,.05,m,0,.56,2.27,'z',24);
  bake(ghost);ghost.traverse(o=>{o.receiveShadow=o.castShadow=false})
 }
 function init(){
  if(!rivalData||!invited())return;
  try{
   const r=JSON.parse(rivalData);
   if(r.v!==1||r.s.length!==3||!r.s.every((s,i)=>Number.isFinite(s)&&s>(r.s[i-1]||0))||
    r.p.length<2||r.p.length>12004||!r.p.every((p,i)=>p.length===7&&p.every(Number.isSafeInteger)&&p[0]>(r.p[i-1]?.[0]??-1)))return;
   rival=r;$('edition').classList.add('challenge');$('edition').textContent='Побей время  ·  '+format(r.s[2])
  }catch{}
 }
 function sample(){
  let v=state,p=own.p,ms=Math.round(timer*1000);
  if(p.length&&p.at(-1)[0]===ms)return;
  if(p.length>=12000){own.p=p=p.filter((_,i)=>!(i%2));period*=2}
  p.push([ms,Math.round(v.x*100),Math.round(v.s*100),Math.round(v.y*100),Math.round(v.yaw*1000),Math.round(v.pitch*1000),Math.round(v.roll*1000)])
 }
 function record(){if(++steps%period===0)sample()}
 function delta(d){return (d<0?'−':'+')+abs(d).toFixed(2).replace('.',',')+' с'}
 function label(){
  $('targetTime').hidden=!best||!shown;
  if(best)$('targetTime').textContent='ПРИЗРАК   '+format(best.s[2])+(stage?'    /    '+delta(splits.at(-1)-best.s[stage-1]):'')+'    ·    G'
 }
 function begin(){
  best=rival||best;cursor=1;period=12;steps=0;own={v:1,map:mapIndex,car:vehicleIndex,job:jobIndex,s:[],p:[]};sample();label();
  if(best&&!ghost.children.length)build()
 }
 function toggle(){
  if(!best){pointText('Пройдите маршрут, чтобы создать призрака');return}
  shown=!shown;snap=true;label();pointText(shown?'Призрак включён':'Призрак скрыт')
 }
 function finish(){
  sample();own.s=splits.slice();
  const verdict=$('verdict');verdict.hidden=!best;
  if(best){
   let d=timer-best.s[2];
   verdict.textContent=abs(d)<.005?'Ничья':(d<0?'Вы опередили призрака на ':'Отставание от призрака — ')+abs(d).toFixed(2).replace('.',',')+' с'
  }
  if(!rival&&(!best||timer<best.s[2]))best=own;
  $('shareNote').textContent='Скачайте игру с призраком этого заезда и предложите друзьям побить ваше время.'
 }
 function draw(){
  ghost.visible=false;
  if(!best||mode!=='drive'||cleanMode||!shown||timer>best.s[2])return;
  const p=best.p,t=timer*1000;
  while(cursor<p.length-1&&p[cursor][0]<t)cursor++;
  const a=p[cursor-1],b=p[cursor],u=clamp((t-a[0])/(b[0]-a[0]));
  const get=i=>mix(a[i],b[i],u)/(i>3?1000:100);
  let x=get(1),y=get(3),s=get(2);
  if(hypot(a[1]-b[1],a[2]-b[2])>max(350,(b[0]-a[0])*2.4))return;
  ghost.position.set(x,y,-s);ghost.rotation.set(get(5),-get(4),get(6),'YXZ');
  fade.value=smooth(1.3,4.7,hypot(x-state.x,s-state.s))*smooth(1.7,4.1,camera.position.distanceTo(ghost.position))*smooth(62,34,abs(s-state.s));
  ghost.visible=fade.value>.015
 }
 $('shareRun').onclick=()=>{
  if(mode!=='finish'||!own?.s.length)return;
  let tag=challengeSlot.outerHTML.split('>')[0]+'>';
  let html=gameSource.replace(tag,()=>tag+JSON.stringify(own));
  const link=document.createElement('a'),url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=UTF-8'}));
  link.href=url;link.download='mudlock_63_challenge.html';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  $('shareNote').textContent='Файл mudlock_63_challenge.html можно передать другим игрокам. Внутри — игра и ваш заезд.'
 };
 return {init,begin,record,finish,draw,toggle,label,get visible(){return ghost.visible}}
})();

