const state={},keys=new Set(),gravity=9.81,tick=1/120;
const FOOTPRINT=[-.365,-.186,.186,.365].map(d=>[d,sqrt(R*R-d*d)-R]);
const BODY_CONTACTS=[-1.34,0,1.34];
let stampPose;
let mode='menu',stage=0,splits=[],timer=0,cam=0,paused=false,lights=true,muted=quiet,flashTime=0;
const pointText=(msg,seconds=2.3)=>{$('msg').textContent=msg;$('msg').hidden=false;flashTime=seconds};
function toggleDrive(){
 if(tune[0]!=='AWD'){pointText('Привод фиксированный: '+driveLabel[tune[0]]);return}
 state.awd=!state.awd;sound.knock(1.55);
}
function chooseAnchors(){
 let {x,s,yaw}=state,fx=sin(yaw),fs=cos(yaw),list=[];
 for(let tree of trees){
  let a=tree.x-x,b=tree.s-s,d=hypot(a,b),ahead=a*fx+b*fs;
  if(d<27&&ahead>5.6&&ahead/d>.56)list.push({tree,d})
 }
 list.sort((a,b)=>a.d-b.d);return list
}
function hook(){
 if(state.anchor){state.anchor=null;state.tension=0;sound.knock(1);return}
 let t=chooseAnchors()[0]?.tree;
 if(!t){pointText('Нет сосны впереди · Поверните к обочине');return}
 state.anchor=t;state.cable=hypot(t.x-state.x-2.27*sin(state.yaw),t.s-state.s-2.27*cos(state.yaw))-.16;
 state.tension=0;state.click=0;sound.knock(2);pointText('Трос закреплён  ·  F отцепить',1.45)
}
function spawn(s=0,x0=0,yaw0=0){
 const spawnX=openWorld?x0:road(s);
 Object.assign(state,{x:spawnX,s,y:ground(spawnX,s)+1,yaw:openWorld?yaw0:angleAt(s),pitch:0,roll:0,vy:0,pitchRate:0,rollRate:0,
  buried:0,tipTime:0,rollover:0,stuck:false,film:0,speed:0,side:0,steer:0,yawRate:0,grade:0,awd:false,diff:false,low:false,anchor:null,tension:0,mud:0,water:0,spin:0,rpm:760,gas:0,brake:false,travel:0});
 const cx=sin(state.yaw),cs=cos(state.yaw);
 for(let w of wheels){
  const x=state.x+w.x*cs-w.z*cx,ws=s-w.x*cx-w.z*cs;
  Object.assign(w,{y:wheelCast(x,ws,cx,cs)+R,velocity:0,w:0,angle:0,slip:0,depth:0,stampAt:-1,printAt:-1,load:0,compression:0,soilWork:0,digAt:0,wet:0,grip:0})
 }
 for(let i=0;i<165;i++)physics(tick,true);
 for(let d of debris)d.life=0;for(let p of wakes)p.z=-10;
 marks.count=traceIdx=0;director.clear();syncRig();snap=true
}
// Ray from the suspension hardpoint to the ground. Leading and trailing samples
// envelop the round tread as it meets the cylindrical logs.
function wheelCast(x,s,fx,fz){
 let y=ground(x,s);
 for(const [d,offset] of FOOTPRINT)y=max(y,ground(x+d*fx,s+d*fz)+offset);
 return y
}
function physics(dt,settle=false){
 const v=state,{x,s,yaw,speed}=v,fx=sin(yaw),fs=cos(yaw),fast=abs(speed);
 const [layout,mass,springRate,damperRate,float]=tune;
 const load=settle?0:openWorld?(recovery.active?recovery.mass():towing.mass()):jobIndex===1&&stage>0?1350:0;
 const total=mass+load,cargoFactor=load/total, sprung=mass+load*(openWorld?.23:.83),tireLoadRef=mass*gravity*.25;
 const awd=layout==='AWD'&&v.awd;
 if(v.rollover&&!settle){v.roll=mix(v.roll,v.rollover,1-exp(-dt*4.5));v.speed=0;v.side=0;v.gas=0;return}
 let forward=!settle&&(keys.has('KeyW')||keys.has('ArrowUp')),backward=!settle&&(keys.has('KeyS')||keys.has('ArrowDown'));
 let steer=settle?0:Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 let gas=+forward-+backward;
 if(openWorld&&recovery.blocking){gas=0;steer=0}v.gas=gas;v.low=!settle&&(keys.has('ShiftLeft')||keys.has('ShiftRight'));v.brake=gas*speed<-.21;
 v.steer=mix(v.steer,steer*.578*machine[5]/(1+fast*.088),1-exp(-dt*(steer?5.5:8.7)));
 let lift=-gravity*sprung,rollTorque=0,pitchTorque=0,mu=0,waterDepth=0,grounded=0,cutDepth=0;
 let driveGrip=0,lateralGrip=0,frontGrip=0,gradeHeight=0;
 const bodyRollSin=sin(v.roll),bodyPitchSin=sin(v.pitch);
 for(let w of wheels){
  let X=x+w.x*fs-w.z*fx,S=s-w.x*fx-w.z*fs,hit=wheelCast(X,S,fx,fs);
  let onBridge=!openWorld&&S>63.83&&S<84.17&&abs(X-bx)<2.06,soft=onBridge?0:softness(X,S);
  let waterLevel=max(0,-hit),immersion=clamp(.015+soft*(.34+.16*w.slip+(.10+.28*cargoFactor)*clamp(w.load/tireLoadRef,0,1.78))+.035*clamp(waterLevel),0,.55);
  // Accumulate each axle's geometric contact height, independent of body pitch.
  gradeHeight+=(w.front?1:-1)*hit;
  w.depth=mix(w.depth,immersion,1-exp(-dt*(soft>.25?2.1:7)));
  cutDepth+=rutAt(X,S)*.25;
  let sink=clamp(w.depth*(.35+.26*cargoFactor)/float,0,.28),target=hit+R-sink;
  const mount=v.y+bodyRollSin*w.x-bodyPitchSin*w.z,vy=v.vy+w.x*v.rollRate-w.z*v.pitchRate;
  const minY=mount-.585,maxY=mount-.194;
  const previousY=w.y;
  w.velocity-=dt*(gravity+max(0,w.load)*.0069);
  w.y+=w.velocity*dt;
  w.hit=target>=max(w.y,minY)-.004;
  if(w.hit){w.velocity=clamp((target-previousY)/dt,-3.4,3.4);w.y=target}
  if(w.y<minY){w.y=minY;w.velocity=vy}
  const comp=.519-mount+w.y,damp=clamp(w.velocity-vy,-3.5,3.5);
  const bump=max(w.y-maxY,0);
  const force=clamp(26800*springRate*comp+(damp>=0?3260:4150)*damperRate*damp+bump*(38000+85000*bump),-1700,23000*springRate);
  w.y=min(w.y,maxY+.024);
  w.compression=comp;w.load=force;w.wet=waterLevel;w.X=X;w.S=S;
  lift+=force;rollTorque+=force*w.x;pitchTorque-=force*w.z;
  if(w.hit)grounded++;
  const tireLoad=w.hit?clamp(force/tireLoadRef,0,1.40):0;
  const surface=(1-soft*(v.diff?.23:.56))*(1-.24*clamp(waterLevel/.72));
  w.grip=tireLoad*surface*(w.front?1-.28*cargoFactor:1+.10*cargoFactor);
  if(poweredWheel(v,w))driveGrip+=w.grip;
  lateralGrip+=tireLoad*(1-.47*soft-.27*clamp(waterLevel/.72));
  if(w.front)frontGrip+=tireLoad*(1-.47*soft-.27*clamp(waterLevel/.72));
  mu+=soft*.25;waterDepth+=waterLevel*.25
 }
 v.water=waterDepth;v.mud=wheels.reduce((a,w)=>a+w.depth*.25,0)+cutDepth;
 const maxV=v.low?3.5:machine[2]*(1-.16*cargoFactor),ratio=clamp(fast/maxV),full=awd?1:layout==='FWD'?.55:.66;
 const driveContact=clamp(driveGrip/(awd?4:2),0,1.10);
 const steerContact=clamp(frontGrip*.5,0,1);
 const cornerContact=clamp(lateralGrip*.25,0,1);
 let traction=(awd?6.06:3.98)*driveContact*(v.low?1.24:1)*(v.diff?1.13:1)*machine[4]*(1-.42*cargoFactor);
 let torque=machine[3]*((v.low?8.93:6.37)*full)*(1-ratio*ratio)*(1-.53*cargoFactor);
 // Low range and locked axles keep the tread engaged while crawling out of deep ruts.
 if(awd&&v.diff&&v.low&&grounded>=2){
  const crawlSupport=clamp(driveContact*1.32+.11*(grounded-2),0,1);
  traction=max(traction,8.25*min(1,machine[4])*crawlSupport*(1-.2*ratio)*(1-.29*cargoFactor));
  torque=max(torque,8.7*min(1.13,machine[3])*(1-ratio*ratio)*(1-.36*cargoFactor))
 }
 let drive=gas*min(torque,traction);
 let resistance=.33+(1.53*mu+2.15*mu*mu)/float+(v.diff?0:.07)+cargoFactor*mu*.9;
 v.buried=cutDepth;v.stuck=mu>.34&&cutDepth>.105&&fast<.44;
 let bankDrag=(awd&&v.low&&v.diff?5.4:8.3)*cutDepth/float;
 resistance+=bankDrag;
 let slip=abs(gas)*clamp((torque-traction)*.22+mu*(v.diff?.39:.89)*(v.low?.44:1));
 if(v.brake){drive=gas*6.95*(1-.52*cargoFactor);slip*=.12}
 if(v.low&&fast>maxV)drive-=Math.sign(speed)*min(6,(fast-maxV)*3);
 let pull=0,sidePull=0,turnPull=0;
 if(v.anchor){
  let t=v.anchor,a=t.x-x-fx*2.27,b=t.s-s-fs*2.27,d=hypot(a,b),ahead=(a*fx+b*fs)/d,across=(a*fs-b*fx)/d;
  v.cable=max(.6,v.cable-dt*3.35);
  v.tension=clamp((d-v.cable)*1.6-(speed*ahead+v.side*across)*.126,0,1);
  pull=v.tension*6.15*ahead;sidePull=v.tension*across*4.2;turnPull=across*v.tension*.47;
  if(d<1.53||ahead<.19||d>30||v.cable<=.63){v.anchor=null;v.tension=0;sound.knock(1)}
  else if((v.click-=dt)<=0){
   sound.tick();v.click=.121-.052*v.tension;
   if(v.tension>.41)for(let j=0;j<4;j++)emit(new V(t.x-a/d*.39,t.y+1.26,-t.s+b/d*.39),new V(range(-1.7,1.7),range(.1,2.1),range(-1.6,1.6)),.015,0xffcd6c,2);
   for(let j=0;j<5;j++)emit(new V(x+fx*2.345,v.y-.06,-s-fs*2.345),new V(range(-1.6,1.6),range(.4,2.27),range(-1.7,1.7)),.012,0xffbd3f,2)
  }
 }
 const rawGrade=clamp(gradeHeight/(4*BASE),-.36,.36);
 v.grade=mix(v.grade,rawGrade,1-exp(-dt*(settle?11:5.4)));
 const grade=clamp(v.grade*gravity,-3.1,3.1)*(grounded*.25);
 let accel=drive+pull-grade-speed*(.032+fast*.011+mu*.255+waterDepth*.82);
 let coast=resistance+(!gas&&!v.anchor?1.1:0);
 if(!settle&&jobIndex===1&&stage!==1&&!gas&&!v.anchor&&abs(s-route[stage].s)<4.6)coast+=5.4;
 if(openWorld){
  if(load)accel-=speed*(.024+.102*cargoFactor);
  if(recovery.blocking)coast+=17;
  if(keys.has('Space')){v.brake=true;coast+=14*(1-.48*cargoFactor)}
  if(!gas&&!v.anchor&&fast<.25)coast+=3.4;
 }
 let speed1=speed+accel*dt;
 v.speed=settle?0:clamp(Math.sign(speed1)*max(0,abs(speed1)-coast*dt),-5.22,machine[2]+.55);
 let turning=v.speed*Math.tan(v.steer)/(2*BASE)*(v.diff?.9:1)*steerContact;
 // Water, mud and load reduce the side force a real contact patch can transmit.
 let yawLimit=6.46*cornerContact/max(fast,.75);
 turning=clamp(turning,-yawLimit,yawLimit);
 v.yawRate=mix(v.yawRate,turning+turnPull,1-exp(-dt*(grounded?6.9:1.8)));
 v.side+=(sidePull-bodyRollSin*3.3*(grounded*.25)-v.speed*v.yawRate*.32-v.side*(grounded?2.35+4.25*cornerContact:.8))*dt;
 if(!gas&&!v.anchor&&fast<.18)v.side*=.8;
 pitchTorque+=sprung*(v.speed-speed)/dt*.41;rollTorque+=sprung*v.speed*v.yawRate*(.43+.45*cargoFactor);
 v.vy+=lift*dt/sprung;v.y+=v.vy*dt;
 v.pitchRate+=dt*(pitchTorque/(3350*sprung/2060)-v.pitchRate*.82);v.rollRate+=dt*(rollTorque/(1840*sprung/2060)-v.rollRate*.76);
 v.pitch=clamp(v.pitch+dt*v.pitchRate,-.59,.59);v.roll=clamp(v.roll+dt*v.rollRate,-.55,.55);
 if(settle)return;
 if(openWorld&&!recovery.active){
  const tilt=abs(v.roll)+abs(v.rollRate)*.11+abs(v.side)*.06;
  v.tipTime=tilt>.57-.15*cargoFactor?v.tipTime+dt:max(0,v.tipTime-dt*2);
  if(v.tipTime>.23){v.rollover=Math.sign(v.roll||1)*1.50;v.speed=0;recovery.crash();return}
 }
 v.yaw+=v.yawRate*dt;
 v.x+=dt*(v.speed*fx+v.side*fs);v.s+=dt*(v.speed*fs-v.side*fx);
 v.travel+=abs(v.speed)*dt;
 v.film=clamp(v.film+dt*(min(1.4,fast*.37+slip)*max(0,v.mud-.07)*.4-max(0,v.water-.235)*.55),0,.87);
 for(let t of blockers){
  if(abs(t.s-v.s)>3.5||abs(t.x-v.x)>3.5)continue;
  for(const along of BODY_CONTACTS){
   let dx=v.x+fx*along-t.x,ds=v.s+fs*along-t.s,d=max(.001,hypot(dx,ds)),r=1.015+t.r;
   if(d<r){
    v.x+=dx*(r-d)/d;v.s+=ds*(r-d)/d;
    if(v.speed*(dx*fx+ds*fs)<0)v.speed*=max(.05,1-abs(dx*fx+ds*fs)/d)
   }
  }
 }
 if(openWorld){v.x=clamp(v.x,-LIMIT,LIMIT);v.s=clamp(v.s,-LIMIT,LIMIT)}else{v.x=clamp(v.x,-22,22);v.s=clamp(v.s,-11,167)}
 v.spin=slip;
 let drivenRate=(v.speed+gas*slip*(v.low?1.9:6.25))/R;
 for(let w of wheels){
  let powered=poweredWheel(v,w);
  w.slip=powered?slip*(v.diff?1:clamp(1.48-w.load*.00011,.48,1.56)):0;
  const localV=v.speed-w.x*v.yawRate;
  const wheelV=w.front?localV*cos(v.steer)-v.side*sin(v.steer):localV;
  let rate=wheelV/R;
  if(powered){
   // The same torque makes the lightest driven tyre spin hardest.
   if(!v.diff)w.slip*=clamp(1.17-.25*w.grip,.82,1.22);
   rate=v.diff?drivenRate:rate+gas*w.slip*(v.low?1.9:6.25)/R
  }
  w.w=v.diff&&powered?drivenRate:mix(w.w,rate,1-exp(-dt*17));w.angle=(w.angle-w.w*dt)%TAU;
  if(!w.hit)continue;
  let wet=w.wet>.038,activity=fast+abs(w.w*R-v.speed)*1.5;
  if(activity>.65&&rand()<dt*min(68,activity*(wet?9.5:1.5+53*w.depth))){
   let kick=clamp(activity*.52,.5,4.5)*Math.sign(gas||v.speed),spray=Math.sign(w.x)*range(.6,2.5);
   let pos=new V(w.X-.28*fx*Math.sign(kick),max(.04,w.y-.257),-w.S+.32*fs*Math.sign(kick));
   emit(pos,new V(-kick*fx+spray*fs,range(1,wet?3.7:2.81),kick*fs+spray*fx),range(.011,wet?.037:.068),wet&&rand()<clamp(.24+w.wet,.16,.9)?pick([0xc3dce6,0x768891,0xb09e82]):pick([0x4c2816,0x68402b,0x835338]),wet?1:0)
  }
  if(wet&&activity>.52&&rand()<dt*4.5){wakes[wakeIndex++%8].set(w.X,-w.S,clock.value);director.splash(w.X,-w.S)}
  w.digAt=(w.digAt||0)-dt;
  const spinDig=powered&&abs(gas)>.5&&fast<1.10&&w.depth>.145&&w.slip>.15;
  w.soilWork=clamp((w.soilWork||0)+dt*(spinDig?.35:-.77),0,1.3);
  const digging=spinDig&&w.soilWork>.40;
  if(w.digAt<=0&&(digging||v.travel-w.stampAt>.22)){
   stampWheel(w,digging?(.0024+.0105*w.slip)*smooth(.14,.43,w.depth)*(1+cargoFactor*.58)/float:.002+w.depth*.006);
   w.digAt=digging?.175:.23;w.stampAt=v.travel
  }
  if(!w.front&&!wet&&v.travel-w.printAt>.23&&w.wet<.001){
   w.printAt=v.travel;const t=stampPose??=new T.Object3D();
   t.position.set(w.X,ground(w.X,w.S)+.018,-w.S);t.rotation.set(-PI/2+v.pitch,-v.yaw,v.roll,'YXZ');t.updateMatrix();
   director.print(t.matrix);marks.setMatrixAt(traceIdx++%230,t.matrix);marks.count=min(traceIdx,230);marks.instanceMatrix.needsUpdate=true
  }
 }
 v.rpm=mix(v.rpm,760+abs(gas)*530+min(2900,abs(drivenRate)*(v.low?206:91)),1-exp(-4.3*dt))
}
function syncRig(){
 let v=state;soilFilm.value=v.film;
 freight.visible=jobIndex===1&&(mode==='replay'?gates[1].visible||gates[2].visible:stage>0&&stage<3);
 const facing=Math.sign(v.speed||1);
 waterMat.uniforms.churn.value.set(v.x,-v.s,sin(v.yaw)*facing,-cos(v.yaw)*facing);
 waterMat.uniforms.wash.value=smooth(.04,.33,v.water)*clamp(abs(v.speed)*.27+v.spin*.41);
 car.position.set(v.x,0,-v.s);car.rotation.y=-v.yaw;body.position.y=v.y;steering.rotation.z=-v.steer*4.3;body.rotation.set(v.pitch,0,v.roll,'YXZ');
 for(let w of wheels){
  w.pivot.position.y=w.y;w.pivot.rotation.y=w.front?-v.steer:0;w.spin.rotation.x=w.angle
 }
 flushTrail();rigPose();tail.emissiveIntensity=v.brake?5.2:lights?.85:.22;reverse.emissiveIntensity=v.speed<-.15?4:0;reverse.color.setHex(v.speed<-.15?0xfff1de:0x686765);
 for(let child of body.children)if(child.name==='stop')child.material.opacity=v.brake?1:.29;
 rope.visible=!!v.anchor;
 let list=mode==='drive'?chooseAnchors():[];
 for(let [i,o] of anchors.entries()){
  let t=v.anchor?i?null:v.anchor:list[i]?.tree;
  o.visible=!!t&&mode==='drive'&&!cleanMode;
  if(t){o.position.set(t.x,t.y+1.27,-t.s);o.scale.setScalar(.97+.093*sin(clock.value*3.8))}
 }
 if(v.anchor){
  let start=body.localToWorld(new V(0,-.072,-2.31)),end=anchors[0].position;
  link(start,end,wire);link(start,end,lineGlow)
 }
}

// Diesel pulse train, filtered noise beds and one-shot mechanical transients.
