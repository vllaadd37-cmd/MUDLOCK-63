const towing=(()=>{
 const specs={
  flat:{reach:3.06,nose:1.44,tail:1.81,track:1.00,axles:[0],home:[0,0],cargo:['tools','bricks','steel']},
  logs:{reach:3.36,nose:1.84,tail:2.48,track:1.02,axles:[-.43,.43],home:[6,-4],cargo:['logs']},
  tank:{reach:3.18,nose:1.74,tail:2.14,track:1.01,axles:[-.42,.42],home:[11,-4],cargo:['fuel','water']}
 };
 const payload={tools:1200,bricks:2800,steel:3100,logs:3600,fuel:2460,water:3000},tare={flat:570,logs:920,tank:1170};
 const tireRadius=.373,frameHeight=.69;
 const trailerNames={flat:'Платформа',logs:'Лесовоз',tank:'Цистерна'};
 const hitchZ=vehicleTall?lightPositions.rear[2]+.17:2.31;
 const hitchY=vehicleTall?-.19:-.21;
 const list=[],rigs=new Map(),coupler=new V(),hitch=new V(),hitchRotation=new T.Euler(0,0,0,'YXZ');
 let attached=null,impactWait=0;
 const slopeGreen=pbr(0x677957,{...paint,roughness:.76,metalness:.23});
 const cargoBlue=pbr(0x365665,{...paint,roughness:.75,metalness:.29});
 const tankSilver=pbr(0xbcc3bd,{...paint,metalness:.51,roughness:.46});
 const zinc=pbr(0xa2a4a0,{...steel,metalness:.67,roughness:.62});
 const planks=[0x987350,0xa3855c,0x7b5f43,0x8f6a49].map(color=>pbr(color,{...bark,roughness:.97}));
 const endWood=pbr(0xbc8d56,{roughness:.88});
 const barkRing=pbr(0x895e37,{roughness:1});
 const pallet=pbr(0x846743,{...bark,roughness:.94});
 const brickColors=[0xa94933,0xc26947,0xb7583f].map(color=>pbr(color,{roughness:.86}));
 const strap=pbr(0xc9a045,{roughness:.88});
 const pipeSteel=pbr(0x627784,{...steel,roughness:.61,metalness:.61});
 const cratePaint=pbr(0x5e7285,{...paint,roughness:.73,metalness:.38});
 const truckBall=group(body,0,hitchY,hitchZ);
 slab(truckBall,.15,.115,.26,black,0,-.032,-.103);
 cyl(truckBall,.034,.112,machined,0,-.023,0);
 oval(truckBall,0,.034,0,.048,.047,.048,machined);
 bake(truckBall);
 const license=stamp('СП  241',192,68,'bold 48px Arial','#262d2d');
 const smallPlate=canvas(222,80,(g,w,h)=>{
  g.fillStyle='#d9d8c1';g.fillRect(0,0,w,h);g.drawImage(license,8,7,206,65);
  g.strokeStyle='#434540';g.lineWidth=5;g.strokeRect(2,2,w-4,h-4)
 });
 const tankLabels={
  empty:stamp('ЦИСТЕРНА',224,56,'900 52px Arial','#3e5149'),
  fuel:stamp('ОГНЕОПАСНО',224,56,'900 52px Arial','#722e25'),
  water:stamp('ТЕХ. ВОДА',224,56,'900 52px Arial','#18546c')
 };
 function customWheel(){
  const r=new T.Group();
  const outline=[[.176,-.112],[.265,-.126],[.331,-.112],[.356,-.079],[.359,.078],[.332,.114],[.276,.126],[.177,.112],[.176,-.112]];
  mesh(r,new T.LatheGeometry(outline.map(v=>new T.Vector2(...v)),40),tyre).rotation.z=-PI/2;
  for(let i=0;i<28;i++){
   let t=TAU*i/28,o=slab(r,.207,.019,.053,tread,0,.358*cos(t),.358*sin(t),.006);
   o.rotation.set(t,0,0);o.rotateY(.17*(i%2?1:-1))
  }
  for(const side of [-1,1]){
   cyl(r,.179,.045,zinc,side*.104,0,0,'x',28);ring(r,.171,.008,iron,side*.13,0,0,'x');
   cyl(r,.115,.032,black,side*.138,0,0,'x',24);cyl(r,.079,.045,zinc,side*.156,0,0,'x',16);
   cyl(r,.033,.04,dark,side*.183,0,0,'x',14);
   for(let i=0;i<6;i++){let a=TAU*i/6;cyl(r,.01,.022,machined,side*.175,.056*cos(a),.056*sin(a),'x',6)}
  }
  bake(r);return r
 }
 const wheelModel=customWheel();
 function tie(p,y,z,edge=.84){
  slab(p,edge*2,.022,.062,strap,0,y,z);
  for(const x of [-edge,edge]){
   slab(p,.024,y-.20,.06,strap,x,.10+y/2,z);
   slab(p,.046,.09,.094,zinc,x,.26,z)
  }
 }
 function makeLoad(p,type,id){
  if(id==='tools'){
   for(const z of [-1,-.13,.77]){
    slab(p,1.42,.12,.68,pallet,0,.208,z);
    for(const x of [-.47,.35]){
     const w=x<0?.57:.68,h=x<0?.43:.32;
     slab(p,w,h,.56,cratePaint,x,.26+h/2,z);
     slab(p,w+.022,.035,.572,railMetal,x,.267+h,z);
     for(const xx of [x-w*.29,x+w*.29])slab(p,.069,.073,.014,machined,xx,.21+h,z+.287);
     slab(p,.15,.041,.021,black,x,.29+h,z+.291)
    }
   }
   for(const z of [-1.02,.74])tie(p,.72,z,.87)
  }
  if(id==='bricks'){
   for(const center of [-.78,.47]){
    for(const x of [-.6,0,.6])slab(p,.16,.09,1.04,pallet,x,.2,center);
    slab(p,1.54,.052,1.02,pallet,0,.265,center);
    for(let layer=0;layer<4;layer++)for(let j=0;j<4;j++)for(let i=0;i<6;i++){
     let x=(i-2.5)*.232+(j%2===layer%2?.058:-.058);
     slab(p,.222,.104,.231,brickColors[(i+2*j+layer)%3],x,.343+layer*.109,center+(j-1.5)*.242,.008)
    }
    tie(p,.746,center,.791)
   }
  }
  if(id==='steel'){
   for(const z of [-1.05,1.11])slab(p,1.69,.098,.18,pallet,0,.215,z);
   for(let level=0;level<3;level++)for(let j=0;j<5;j++){
    const x=(j-2)*.279,d=3.05+.16*((j+level)%2),y=.363+level*.233;
    slab(p,.28,.046,d,pipeSteel,x,y-.095,.14);
    slab(p,.28,.046,d,pipeSteel,x,y+.095,.14);
    slab(p,.048,.157,d,pipeSteel,x,y,.14)
   }
   for(const z of [-1.04,1.10])tie(p,.945,z,.823)
  }
  if(id==='logs'){
   const rows=[[-.72,-.25,.22,.68],[-.46,.02,.48],[-.22,.26],[.01]];
   rows.forEach((row,i)=>row.forEach((x,j)=>{
    const size=.207+.031*((j+i)%3),length=3.42+.15*((j+i)%4),y=.373+i*.377,z=.24+(j%2)*.13;
    const log=group(p,x,y,z);log.rotation.y=.033*(j-1);
    cyl(log,size,length,woodBark,0,0,0,'z',18,size*.88);
    for(const dir of [-1,1]){
     const r=size*(dir>0?1:.88);
     cyl(log,r*.93,.014,endWood,0,0,dir*(length/2+.005),'z',18);
     for(let k=1;k<5;k++)ring(log,r*k*.17,.004,barkRing,.004*k,-.003*k,dir*(length/2+.017),'z',18)
    }
   }));
   for(const z of [-.99,1.45]){
    tube(p,[[-.92,.23,z],[-.75,.92,z],[-.36,1.42,z],[.02,1.73,z],[.43,1.40,z],[.73,.94,z],[.92,.23,z]],.023,strap,24);
    slab(p,.06,.13,.10,zinc,.91,.39,z)
   }
  }
  if(type==='tank')for(const side of [-1,1]){
   label(p,tankLabels[id]||tankLabels.empty,1.31,.285,.843*side,1.036,.32,side*PI/2);
   if(id==='water'||id==='fuel'){
    const color=id==='water'?cargoBlue:redBrown;
    for(const z of [-.63,1.05])slab(p,.017,.131,.39,color,side*.841,.861,z)
   }
  }
 }
 function chassis(spec,type){
  const rig=group(scene),bed=group(rig),frame=group(bed),cargo=group(bed);
  const edge=type==='flat'?slopeGreen:type==='logs'?hazard:zinc;
  const length=spec.nose+spec.tail,center=(spec.tail-spec.nose)/2;
  for(const x of [-.65,.65])slab(frame,.135,.174,length,railMetal,x,-.014,center);
  for(const z of [-spec.nose,-.64,.42,1.21,spec.tail])
   slab(frame,1.91,.128,.172,railMetal,0,-.003,z);
  for(const x of [-.67,.67]){
   let d=slab(frame,.123,.122,hypot(spec.reach-spec.nose,.64)+.16,railMetal,x/2,-.012,-(spec.reach+spec.nose)/2);
   d.rotation.y=Math.sign(x)*Math.atan2(.64,spec.reach-spec.nose);
   rod(frame,[x*.41,-.025,-spec.reach+.46],[x*.72,-.025,-spec.nose+.18],.025,zinc);
  }
  slab(frame,.21,.138,.33,zinc,0,.007,-spec.reach+.075);
  oval(frame,0,.021,-spec.reach,.097,.072,.12,iron);
  cyl(frame,.023,.148,hazard,0,.122,-spec.reach+.048,'x',8);
  tube(frame,[[-.14,.026,-spec.reach+.35],[-.22,-.179,-spec.reach+.06],[-.01,-.205,-spec.reach-.053],[.14,.002,-spec.reach+.26]],.017,iron,12);
  const jack=group(bed,.27,0,-spec.reach+.52);
  cyl(jack,.054,.41,zinc,0,-.073,0);
  cyl(jack,.035,.37,machined,0,-.40,0);
  slab(jack,.16,.037,.13,iron,0,-.621,0);
  rod(jack,[0,.15,0],[.14,.15,.01],.017,black);
  bake(jack);
  for(const x of [-1,1]){
   const outer=spec.track+.165;
   const guardWidth=spec.axles.length>1?1.87:1.08;
   const guard=group(frame,x*outer,.025,0);
   slab(guard,.317,.075,guardWidth,edge,-x*.08,.145,0);
   for(const z of [-1,1]){
    const drop=slab(guard,.31,.071,.32,edge,-x*.08,.035,z*(guardWidth*.48+.078));drop.rotation.x=z*.65;
    slab(guard,.296,.276,.038,trim,-x*.08,-.178,z*(guardWidth*.48+.189));
   }
   for(const z of [-spec.nose+.31,spec.tail-.38])
    slab(frame,.031,.075,.142,signal,x*.984,.04,z);
   const rear=spec.tail+.10;
   slab(frame,.306,.156,.07,black,x*.766,-.001,rear);
   slab(frame,.132,.07,.035,tail,x*.78,.008,rear+.046);
   slab(frame,.058,.058,.03,signal,x*.66,.008,rear+.046);
   const reflector=panel(frame,[[-.064,-.052],[.064,-.052],[0,.056]],.018,red,x*.92,-.006,rear+.045,.003);
   reflector.rotation.z=PI;
  }
  slab(frame,.375,.128,.04,black,-.31,-.029,spec.tail+.107);
  label(frame,smallPlate,.329,.103,-.31,-.029,spec.tail+.13);
  if(type==='flat'){
   for(let i=0;i<9;i++){
    slab(frame,.195,.083,length,planks[i%planks.length],(i-4)*.205,.132,center,.01)
   }
   for(const x of [-.953,.953]){
    slab(frame,.09,.145,length,edge,x,.13,center);
    for(const z of [-1.26,-.51,.5,1.54]){
     ring(frame,.058,.012,zinc,x,.222,z,'x',12);
     slab(frame,.083,.092,.135,railMetal,x,.211,z)
    }
   }
   for(const z of [-spec.nose,spec.tail])slab(frame,1.94,.159,.08,edge,0,.135,z)
  }
  if(type==='logs'){
   for(const z of [-1.36,.34,1.86]){
    slab(frame,1.96,.139,.171,edge,0,.115,z);
    for(const x of [-.826,.826]){
     const stake=slab(frame,.105,1.18,.127,edge,x,.68,z);stake.rotation.z=Math.sign(x)*-.149;
     slab(frame,.188,.132,.236,railMetal,x,.218,z);
     slab(frame,.126,.055,.154,red,x*1.1,1.267,z)
    }
   }
   for(const x of [-.67,.67])slab(frame,.259,.085,length-.3,railMetal,x,.124,center)
  }
  if(type==='tank'){
   const y=1.025,z=.31,r=.836;
   cyl(frame,r,2.35,tankSilver,0,y,z,'z',40);
   for(const dir of [-1,1])oval(frame,0,y,z+dir*1.175,r,r,.43,tankSilver);
   for(const band of [-.82,.83]){
    ring(frame,r,.034,zinc,0,y,z+band,'z',40);
    for(const x of [-.564,.564])slab(frame,.17,.49,.21,railMetal,x,.261,z+band)
   }
   cyl(frame,.216,.102,zinc,0,y+r+.029,z-.34,'y',22);
   cyl(frame,.192,.046,black,0,y+r+.091,z-.34,'y',22);
   rod(frame,[-.19,y+r+.131,z-.34],[.19,y+r+.131,z-.34],.021,iron);
   for(const x of [-.19,.19])rod(frame,[x,.147,z+1.59],[x,y+r-.22,z+1.33],.027,zinc);
   for(let i=0;i<6;i++)rod(frame,[-.19,.28+i*.24,z+1.58-i*.044],[.19,.28+i*.24,z+1.58-i*.044],.021,zinc);
   tube(frame,[[.57,.645,z+1.37],[.62,.44,z+1.68],[.63,.30,z+1.63],[.63,.206,z+1.86]],.061,pipeSteel,16);
   cyl(frame,.084,.078,iron,.63,.206,z+1.86,'z');
   ring(frame,.085,.013,red,.63,.444,z+1.64,'x',16);
  }
  bake(frame);
  const wheels=[],axles=[];
  for(const z of spec.axles){
   const axle=group(rig,0,0,z);
   cyl(axle,.051,spec.track*1.94,railMetal,0,0,0,'x',12);
   const pair=[];
   for(const x of [-spec.track,spec.track]){
    const hub=group(rig),spin=add(hub,wheelModel.clone());
    tube(axle,[[x*.71,.128,-.35],[x*.71,.065,-.24],[x*.71,.057,.09],[x*.71,.121,.33]],.025,iron,8);
    const damper=cyl(rig,.038,1,iron,0,0,0);
    const wheel={x,z,hub,spin,damper,height:0,angle:0,lastX:0,lastS:0};
    wheels.push(wheel);pair.push(wheel)
   }
   bake(axle);axles.push({axle,pair})
  }
  const dyn=createTrailerDynamics({track:spec.track,axles:spec.axles,radius:tireRadius,reach:spec.reach,clearance:frameHeight});
  return {rig,bed,cargo,wheels,axles,jack,dyn,rollTime:0,loads:new Map(),shadow:contactShadow(2.95,length+.77,.61),x:Infinity,s:Infinity,yaw:Infinity,parked:null,hitchHeight:Infinity};
 }
 function cargoGroup(t){
  const r=rigs.get(t),id=t.cargo||'empty';
  if(!r.loads.has(id)){
   const p=group(r.cargo);makeLoad(p,t.type,id);bake(p);r.loads.set(id,p)
  }
  for(const [key,p] of r.loads)p.visible=key===id;
 }
 function truckHitch(){
  hitchRotation.set(state.pitch||0,-state.yaw,state.roll||0,'YXZ');
  return hitch.set(0,hitchY,hitchZ).applyEuler(hitchRotation).add(coupler.set(state.x,state.y,-state.s))
 }
 const wrap=v=>Math.atan2(sin(v),cos(v));
 function atHome(t){
  const spec=specs[t.type];
  t.yaw=0;[t.x,t.s]=t===attached?[0,-hitchZ-spec.reach]:spec.home;
  if(t!==attached&&t.type==='flat'){t.x=-6;t.s=-4}
  const r=rigs.get(t);r.x=Infinity;r.parked=null;r.dyn.reset();r.rollTime=0;t.tip=0
 }
 function init(saved){
  const stored=saved?.list;
  if(!list.length)for(const type of Object.keys(specs)){
   const t={x:0,s:0,yaw:0,type,cargo:null};
   list.push(t);rigs.set(t,chassis(specs[type],type))
  }
  attached=saved?list.find(t=>t.type===saved.attached)||null:list[0];
  for(const t of list){
   const old=Array.isArray(stored)?stored.find(p=>p?.type===t.type):null;
   t.cargo=specs[t.type].cargo.includes(old?.cargo)?old.cargo:null;t.tip=0;rigs.get(t).dyn.reset();rigs.get(t).rollTime=0;
   if(old&&[old.x,old.s,old.yaw].every(Number.isFinite)){
    Object.assign(t,{x:old.x,s:old.s,yaw:old.yaw});
    if(Number.isFinite(old.tip)&&abs(old.tip)>.6)t.tip=clamp(old.tip,-1.55,1.55);
    rigs.get(t).x=Infinity
   }else atHome(t);
   cargoGroup(t)
  }
  if(attached&&attached.tip)attached=null;
  if(attached&&Number.isFinite(state.y))solvePivot(attached,truckHitch());
  stepVisual(0);draw()
 }
 function reset(){
  impactWait=0;
  for(const t of list)atHome(t);
  if(attached&&Number.isFinite(state.y))solvePivot(attached,truckHitch());
  stepVisual(0);draw()
 }
 function save(){
  return {attached:attached?.type||null,list:list.map(t=>({...t}))}
 }
 function load(id){
  if(!attached||(id!=null&&!specs[attached.type].cargo.includes(id)))return false;
  attached.cargo=id??null;cargoGroup(attached);snap=true;return true
 }
 function toggle(){
  if(hypot(state.speed,state.side)>.53){pointText('Остановитесь для работы со сцепкой');return false}
  if(attached){
   attached=null;
   sound.knock(1);pointText('Прицеп отцеплен');snap=true;return true
  }
  const h=truckHitch();
  let nearest=null,best=2.15;
  for(const t of list){
   const reach=specs[t.type].reach,dx=t.x+sin(t.yaw)*reach-h.x,ds=t.s+cos(t.yaw)*reach+h.z;
   const ahead=(t.x-state.x)*sin(state.yaw)+(t.s-state.s)*cos(state.yaw);
   const heading=abs(wrap(state.yaw-t.yaw)),d=hypot(dx,ds);
   if(!t.tip&&ahead<-1.9&&heading<1.31&&d<best){nearest=t;best=d}
  }
  if(!nearest){pointText('Подайте назад к дышлу прицепа');return false}
  attached=nearest;solvePivot(attached,h);sound.knock(2);pointText(trailerNames[attached.type]+' · прицеп сцеплен');snap=true;
  return true
 }
 function wheelGround(t,x,z){
  const f=sin(t.yaw),g=cos(t.yaw),X=t.x+x*g-z*f,S=t.s-x*f-z*g;
  let h=ground(X,S);
  for(const a of [-.26,.26])h=max(h,ground(X+a*f,S+a*g)+sqrt(tireRadius**2-a*a)-tireRadius);
  return [X,S,h+tireRadius]
 }
 function solvePivot(t,h){
  const spec=specs[t.type],len=spec.reach;
  const delta=wrap(Math.atan2(h.x-t.x,-h.z-t.s)-state.yaw);
  t.yaw=wrap(state.yaw+clamp(delta,-1.25,1.25));
  const r=rigs.get(t);
  const height=Number.isFinite(r.x)?r.dyn.y:(wheelGround(t,-spec.track,0)[2]+wheelGround(t,spec.track,0)[2])*.5+frameHeight-tireRadius;
  const dy=clamp(h.y-height,-len*.46,len*.46),reach=sqrt(len*len-dy*dy);
  t.x=h.x-reach*sin(t.yaw);t.s=-h.z-reach*cos(t.yaw);
  return abs(delta)
 }
 function collisionSamples(t){
  const spec=specs[t.type],step=(spec.nose+spec.tail-1.38)/2;
  return [-spec.tail+.69,-spec.tail+.69+step,spec.nose-.69]
 }
 function resolveTruck(x,s,dx,ds,r){
  const d=hypot(dx,ds);
  if(d>=r)return false;
  if(d<.0001){dx=cos(state.yaw);ds=-sin(state.yaw)}
  else{dx/=d;ds/=d}
  state.x=x+dx*(r-d);state.s=s+ds*(r-d);
  state.speed*=.52;state.side*=.4;
  if(abs(state.speed)>.25&&impactWait<=0){sound.knock(.76);impactWait=.4}
  return true
 }
 function collideParked(other){
  const f=sin(other.yaw),g=cos(other.yaw),tx=sin(state.yaw),ts=cos(state.yaw);
  for(const offset of collisionSamples(other)){
   const x=other.x+offset*f,s=other.s+offset*g;
   for(const v of [-1.28,0,1.28]){
    const dx=state.x+tx*v-x,ds=state.s+ts*v-s;
    resolveTruck(state.x,state.s,dx,ds,1.91)
   }
  }
 }
 function collideTrailer(t,obstacles){
  const f=sin(t.yaw),g=cos(t.yaw),samples=collisionSamples(t);
  let reposed=false;
  for(const o of obstacles){
   if(abs(o.x-t.x)>o.r+3.1||abs(o.s-t.s)>o.r+3.1)continue;
   for(const offset of samples){
    const dx=t.x+f*offset-o.x,ds=t.s+g*offset-o.s,d=hypot(dx,ds),hit=.98+o.r;
    if(d>=hit)continue;
    let ax=cos(t.yaw),as=-sin(t.yaw);
    if(d>.001){ax=dx/d;as=ds/d}
    // Translate the hitch and the trailer together under side contact.
    const k=min(.37,(hit-d)*.72);
    state.x+=ax*k;state.s+=as*k;t.x+=ax*k;t.s+=as*k;
    const movement=(sin(state.yaw)*ax+cos(state.yaw)*as)*Math.sign(state.speed);
    state.speed*=movement>.21?.93:.44;state.side*=.55;reposed=true;
    if(impactWait<=0){sound.knock(.92);impactWait=.45}
   }
  }
  return reposed
 }
 function step(dt){
  impactWait-=dt;
  for(const t of list)if(t!==attached&&!recovery.towed(t)&&hypot(t.x-state.x,t.s-state.s)<6)collideParked(t);
  if(!attached){stepVisual(dt);return}
  const h=truckHitch(),angle=solvePivot(attached,h);
  if(state.speed<0&&angle>1.14)state.speed*=exp(-dt*(angle-1.14)*37);
  let hit=collideTrailer(attached,blockers);
  for(const t of list)if(t!==attached&&hypot(t.x-attached.x,t.s-attached.s)<6.5){
   const f=sin(t.yaw),g=cos(t.yaw),parked=collisionSamples(t).map(k=>({x:t.x+k*f,s:t.s+k*g,r:.98}));
   hit=collideTrailer(attached,parked)||hit
  }
  if(hit)solvePivot(attached,truckHitch());
  stepVisual(dt)
 }
 function stepVisual(dt){
  const currentHitch=attached&&truckHitch();
  for(const t of list){
   const r=rigs.get(t),spec=specs[t.type],h=t===attached?currentHitch:recovery.towHitch?.(t);
   if(dt&&abs(t.x-state.x)+abs(t.s-state.s)>145)continue;
   if(dt&&!h&&r.dyn.settled&&abs(t.x-r.x)+abs(t.s-r.s)+abs(t.yaw-r.yaw)<.00001)continue;
   const d=r.dyn.step(dt,{x:t.x,s:t.s,yaw:t.yaw,hitchY:h?.y,mass:tare[t.type]+(payload[t.cargo]||0)});
   // A narrow and loaded trailer can tip independently of the car on a severe cross-slope.
   if(t===attached&&dt&&t.cargo&&!t.tip){
    const instability=abs(d.roll)+min(.40,abs(d.rVel)*.12)+abs(state.yawRate*state.speed)*.024;
    r.rollTime=instability>.92?r.rollTime+dt:max(0,r.rollTime-2.2*dt);
    if(r.rollTime>.42){
     t.tip=Math.sign(d.roll||state.yawRate||1)*1.46;
     attached=null;state.speed*=.42;r.rollTime=0;snap=true;
     pointText('Прицеп опрокинулся · B вызвать эвакуатор',5);
    }
   }
  }
 }
 function draw(){
  for(const t of list){
   const r=rigs.get(t),spec=specs[t.type],d=r.dyn,parked=t!==attached&&!recovery.towed(t);
   const first=!Number.isFinite(r.x),moved=abs((t.tip||0)-(r.tip||0))>.00001||abs(r.x-t.x)+abs(r.s-t.s)+abs(r.yaw-t.yaw)>.00001;
   if(!first&&!moved&&r.parked===parked&&d.settled&&abs((r.visualTip||0)-(t.tip||0))<.003)continue;
   const f=sin(t.yaw),g=cos(t.yaw);
   const targetTip=t.tip||0;
   r.visualTip=targetTip===0||first?targetTip:mix(r.visualTip||0,targetTip,.15);
   r.bed.position.y=d.y;
   r.bed.rotation.set(d.pitch,0,d.roll+r.visualTip,'YXZ');
   r.bed.updateMatrix();
   r.jack.visible=parked;
   r.rig.position.set(t.x,0,-t.s);r.rig.rotation.y=-t.yaw;
   for(let i=0;i<r.wheels.length;i++){
    const w=r.wheels[i],u=d.wheels[i];w.height=u.y;
    w.hub.position.set(w.x,u.y,w.z);w.hub.rotation.x=clamp(d.pitch*.47,-.36,.36);
    w.spin.rotation.x=u.angle;
    link(new V(w.x*.71,u.y,w.z),new V(w.x*.71,-.053,w.z+.15).applyMatrix4(r.bed.matrix),w.damper)
   }
   for(const {axle,pair:[a,b]} of r.axles){
    axle.position.y=(a.height+b.height)/2;
    axle.rotation.z=Math.atan2(b.height-a.height,2*spec.track);
   }
   if(first||moved){
    const offset=(spec.nose-spec.tail)/2;
    layShadow(r.shadow,t.x+offset*f,t.s+offset*g,t.yaw)
   }
   r.x=t.x;r.s=t.s;r.yaw=t.yaw;r.parked=parked;r.tip=t.tip
  }
 }
 function recoverable(){return list.filter(t=>abs(t.tip||0)>.6&&hypot(t.x-state.x,t.s-state.s)<42).sort((a,b)=>hypot(a.x-state.x,a.s-state.s)-hypot(b.x-state.x,b.s-state.s))[0]||null}
 function detach(){const t=attached||recoverable();attached=null;if(t)rigs.get(t).x=Infinity;return t}
 function use(t){attached=t;if(t){t.tip=0;rigs.get(t).x=Infinity;rigs.get(t).dyn.reset();solvePivot(t,truckHitch());stepVisual(0)}}
 function cargo(t,id){t.cargo=id;cargoGroup(t);rigs.get(t).x=Infinity}
 function pose(t){
  const r=rigs.get(t);
  return r?{y:r.dyn.y,pitch:r.dyn.pitch,roll:r.dyn.roll+(r.visualTip??t.tip??0)}:null
 }
 return {init,list,get active(){return attached},toggle,load,step,draw,save,reset,detach,use,cargo,pose,recoverable,payload,specs,get bedMass(){return attached?tare[attached.type]:0},mass(){return attached?tare[attached.type]+(payload[attached.cargo]||0):0}};
 
})();
