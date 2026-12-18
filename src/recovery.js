// In-game rescue solver: limited reach, load chart, physical winch work and individually handled logs.
const recovery=(()=>{
 const choices=[['Трасса 35','Трапы + лебёдка · 4,6 т',4600,0x7e9d8c,0],['Лесной ГМ','Манипулятор с захватом · 3,1 т',3100,0xeab84d,1],['Рубеж К6','Тяжёлый кран + трапы · 6,2 т',6200,0xe57e40,1]];
 const trucks=[1,9,11], names=['Рубеж МЧ','Атлас Т','Север 90'];
 const paintSteel=pbr(0x283334,{...steel,roughness:.68}),amber=pbr(0xe6a537,{...paint,roughness:.57}),lit=flat(0xffc760,{toneMapped:false}),cedar=pbr(0x725137,{...bark}),cutwood=pbr(0xbb915f,{...bark});
 const rig=group(scene),tractor=group(scene),arm=group(rig), deck=group(rig),hinge=group(rig,0,.55,2.43),legs=group(rig);
 const sling=cyl(scene,.026,1,iron,0,0,0), marker=mesh(scene,new T.OctahedronGeometry(.19),lit), witness=mesh(scene,new T.TorusGeometry(.21,.032,7,18),lit);
 const axles=[],towWheels=[],stakes=group(rig);
 for(const z of [-1.55,1.50])for(const x of [-1.03,1.03]){
   const stake=part(stakes,.121,1.04,.139,paintSteel,x,1.16,z);stake.rotation.z=-x*.13;
   part(stakes,.13,.15,.15,amber,x*1.09,1.62,z)
 }
 bake(stakes);
 let patient=null,wreck=null,parked=null,loose=[],cable=null,selection=0,choice=2,driver=1,shown=false,work=false,ramps=false,dtHUD=0,oldPin=null,hitched=false;
 let support=0,operator='cab',opX=0,opS=0,opYaw=0,opWalk=0,door=0,braced=false,multi=[],suspended=null;
 const dynamics=createTrailerDynamics({track:1.09,axles:[-.25,.70],radius:.393,reach:4.38,hitchY:.48,clearance:0});
 const stabilizers=[];
 const straps=Array.from({length:3},()=>{const l=cyl(scene,.017,1,iron,0,0,0);l.visible=false;return l});
 const ptMarks=Array.from({length:8},()=>{const m=mesh(scene,new T.OctahedronGeometry(.105),lit,0,0,0,false);m.visible=false;return m});
 let tx=0,ts=0,ty=0,yaw=0,angle=0,reach=4.4,height=1.6,winchLen=0,offload=0;
 const rentalPaint=pbr(0xddad37,{...paint,metalness:.42,roughness:.62});
 const pV=(x,y,z)=>new V(x,y,z);
 const maxReach=9.1;
 const isActive=()=>!!wreck;
 function part(p,w,h,z,m,x=0,y=0,k=0){return slab(p,w,h,z,m,x,y,k)}
 for(const x of [-.98,.98]){
  part(deck,.16,.24,5.05,paintSteel,x,.51,0);
  part(hinge,.4,.095,2.75,paintSteel,x,0,1.38);
  for(let z=.12;z<2.75;z+=.28)part(hinge,.41,.029,.035,amber,x,.055,z);
  const side=group(legs,x*.29,.49,-2.08),slide=group(side),foot=group(slide);
  part(side,.91,.20,.25,paintSteel,x*.215,0,0);
  part(slide,.96,.135,.17,iron,-x*.31,.001,0);
  cyl(slide,.11,.45,amber,0,-.17,0);
  cyl(foot,.069,.72,machined,0,.32,0);
  part(foot,.44,.12,.43,paintSteel);
  stabilizers.push({x,slide,foot});
 }
 for(let z=-2.30;z<2.45;z+=.29)part(deck,2.35,.11,.255,paintSteel,0,.59,z);
 for(let x of [-1.07,1.07])for(let z=-2.16;z<=2.17;z+=.43)part(deck,.075,.015,.17,amber,x,.653,z);
 for(let x of [-.9,.9])part(deck,.39,.12,.07,lit,x,.48,2.47);
 rod(deck,[0,.48,-4.38],[-.72,.43,-2.42],.075,paintSteel);
 rod(deck,[0,.48,-4.38],[.72,.43,-2.42],.075,paintSteel);
 function tireGroup(parent,x,y,z,arr){
  const pivot=group(parent,x,y,z);
  const detail=buildRecoveryWheel(pivot);if(x<0&&detail)detail.rotation.y=PI;
  bake(pivot);arr.push(pivot);return pivot
 }
 for(const z of [-.25,.7])for(const x of [-1.09,1.09])tireGroup(rig,x,.40,z,axles);
 const styleTruck=buildRecoveryTruck(tractor,paintSteel,rentalPaint,amber);
 bake(deck);
 const person=group(scene),human=group(person),vest=pbr(0xc9d720,{...rubber,roughness:.89}),skin=pbr(0xa98266),navy=pbr(0x293f4a),hiVis=pbr(0xecece2);
 part(human,.37,.45,.25,vest,0,1.23,0);
 part(human,.395,.039,.266,hiVis,0,1.11,0);
 part(human,.395,.039,.266,hiVis,0,1.32,0);
 cyl(human,.101,.17,skin,0,1.575,0,'y',10);
 mesh(human,new T.SphereGeometry(.142,14,9,0,TAU,0,PI*.56),amber,0,1.60,0);
 part(human,.27,.030,.29,amber,0,1.60,-.04,.014);
 const limbs=[];
 for(const a of [-1,1]){
  const arm=group(human,a*.228,1.39,0),leg=group(human,a*.103,.96,0);
  part(arm,.115,.40,.119,navy,0,-.182,0);cyl(arm,.062,.105,skin,0,-.391,0);
  part(leg,.155,.62,.155,navy,0,-.34,0);part(leg,.175,.14,.275,paintSteel,0,-.71,-.049);
  limbs.push({arm,leg,a})
 }
 person.visible=false;
 for(const z of [-BASE,BASE])for(const x of [-TRACK,TRACK])tireGroup(tractor,x,-.41,z,towWheels);
 bake(hinge);
 cyl(arm,.28,.25,amber,0,.74,0);cyl(arm,.16,.95,paintSteel,0,1.20,0);
 const b1=cyl(arm,.116,1,amber),b2=cyl(arm,.091,1,amber),b3=cyl(arm,.053,1,machined);
 const joint=cyl(arm,.145,.24,paintSteel,0,0,0,'x'),grab=group(arm);
 const jaws=[];
 for(const x of [-1,1]){
  const jaw=group(grab,x*.10,0,0);
  rod(jaw,[0,.1,0],[x*.15,-.16,0],.062,paintSteel);rod(jaw,[x*.15,-.16,0],[x*.035,-.33,0],.055,amber);jaws.push(jaw)
 }
 rig.visible=tractor.visible=sling.visible=marker.visible=witness.visible=false;
 function worldPt(x,y,z){return rig.localToWorld(pV(x,y,z))}
 function pose(){return {x:state.x,s:state.s,y:state.y,yaw:state.yaw,pitch:state.pitch,roll:state.roll,tip:state.rollover}}
 function initUI(){
  $('hud').insertAdjacentHTML('beforeend','<button id="sos" type="button"><kbd>B</kbd> Спасение</button>');
  document.body.insertAdjacentHTML('beforeend','<section id="rescuePanel" hidden aria-label="Миссия спасателя"></section>');
  $('sos').onclick=togglePanel;
 }
 function togglePanel(){
  if(mode!=='drive')return;
  if(wreck){pointText('До машины '+meters(dist(patient))+' · V выйти из кабины');return}
  if(abs(state.speed)>.62){pointText('Остановитесь для вызова эвакуатора');return}
  shown=!shown;paused=shown;keys.clear();
  const panel=$('rescuePanel');
  panel.hidden=!shown;
  if(shown)panel.innerHTML='<small>ДИСПЕТЧЕРСКАЯ / SOS</small><h2>Миссия спасателя</h2><p>Основная машина останется на месте. До неё нужно доехать из гаража.</p><label>Тягач<select id="rescueTruck">'+names.map((n,i)=>'<option value="'+i+'" '+(i===driver?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Прицеп<select id="rescueKit">'+choices.map(([n,d],i)=>'<option value="'+i+'" '+(i===choice?'selected':'')+'>'+n+' · '+d+'</option>').join('')+'</select></label><div><button id="quitSOS">Отмена [Esc]</button><button id="startSOS">Выезд [X]</button></div>';
  if(shown){$('quitSOS').onclick=togglePanel;$('startSOS').onclick=launch}
 }
 function crash(){
  if(!towing.active)return;
  const t=towing.active,side=sin(state.roll)*1.1;
  const f=sin(t.yaw),g=cos(t.yaw),p1=ground(t.x+.95*g,t.s-.95*f),p2=ground(t.x-.95*g,t.s+.95*f);
  if(abs(p1-p2)> .36||abs(side)>.42&&abs(p1-p2)>.20){
   t.tip=Math.sign(p1-p2||side)*1.48;
  }
 }
 function logMesh(o){
  const p=group(scene);
  cyl(p,.25,o.len,cedar,0,0,0,'z',11);
  for(const a of [-1,1]){
   cyl(p,.219,.028,cutwood,0,0,a*o.len*.505,'z',11);
   ring(p,.153,.012,cedar,0,0,a*o.len*.515,'z',11)
  }
  bake(p);return p
 }
 function scatter(t){
  if(!t?.tip||t.cargo!=='logs')return;
  towing.cargo(t,null);
  const f=sin(t.yaw),g=cos(t.yaw),side=Math.sign(t.tip);
  for(let i=0;i<6;i++){
   const along=(i%3-1)*2.0,offset=(2.0+floor(i/3)*1.17)*side;
   const o={x:t.x+f*along+g*offset,s:t.s+g*along-f*offset,y:0,yaw:t.yaw+.16*i-.32,len:3.3+.14*(i%3),mass:600,loaded:false};
   o.y=ground(o.x,o.s)+.28;o.mesh=logMesh(o);loose.push(o)
  }
 }
 function launch(){
  if(!shown)return;
  choice=Number($('rescueKit').value);driver=Number($('rescueTruck').value);togglePanel();
  saveDrive();patient=pose();parked=towing.detach();oldPin=pin;
  scatter(parked);
  wreck=car.clone(true);scene.add(wreck);wreck.visible=true;car.visible=false;rig.visible=tractor.visible=true;
  machine=fleet[trucks[driver]];tune=vehicleSpecs[trucks[driver]];rentalPaint.color.setHex([0xe5b147,0xda7435,0xd1d7d1][driver]);
  work=ramps=hitched=false;offload=0;selection=0;cable=null;multi=[];suspended=null;operator='cab';support=0;braced=false;door=0;styleTruck(driver);dynamics.reset();angle=0;reach=4.4;height=1.6;
  pin=null;moveTruck(0,0,0);tx=state.x;ts=state.s-6.6;yaw=state.yaw;sampleTrailer();
  pointText('Эвакуатор готов. Езжайте к метке · K опоры · G выбор точки',6)
 }
 function sampleTrailer(dt=0){
  dynamics.step(dt,{x:tx,s:ts,yaw,hitchY:state.y+(vehicleTall?-.19:-.21),mass:[1350,2250,2930][choice]+(patient?.loaded?vehicleSpecs[vehicleIndex][1]:0)+loose.filter(o=>o.loaded==='deck').length*600,braced:support>=.995});
  ty=dynamics.y;rig.position.set(tx,ty,-ts);rig.rotation.set(dynamics.pitch,-yaw,dynamics.roll,'YXZ');rig.updateMatrixWorld(true);
  for(let i=0;i<axles.length;i++){
   const w=dynamics.wheels[i],a=axles[i];
   const p=worldPt(w.x,0,w.z);
   a.position.y=clamp(w.y-p.y,-.06,.87);
   a.rotation.x=w.angle;
  }
 }
 function points(){
  if(!patient)return [];
  const arr=[{label:'Передняя проушина машины',item:patient,x:0,y:.14,z:-2.20},
             {label:'Задняя проушина машины',item:patient,x:0,y:.13,z:2.13},
             {label:'Правая боковая точка машины',item:patient,x:1.06,y:.48,z:0},
             {label:'Левая боковая точка машины',item:patient,x:-1.06,y:.48,z:0},
             {label:'Передняя левая проушина',item:patient,x:-.80,y:.22,z:-1.98},
             {label:'Передняя правая проушина',item:patient,x:.80,y:.22,z:-1.98},
             {label:'Задняя левая проушина',item:patient,x:-.81,y:.22,z:1.96},
             {label:'Задняя правая проушина',item:patient,x:.81,y:.22,z:1.96}];
  if(parked&&!hitched)arr.push({label:'Дышло грузового прицепа',item:parked,x:0,y:.02,z:-towing.specs[parked.type].reach},
                              {label:'Борт грузового прицепа',item:parked,x:1.10,y:.73,z:0});
  loose.forEach((o,i)=>{if(!o.loaded)for(const z of [0,-1,1])arr.push({label:'Бревно '+(i+1)+' · '+(z===0?'центр':z<0?'передний край':'задний край'),item:o,x:0,y:.18,z})});
  return arr
 }
 function targetPos(p){
  const o=p.item,pose=o===parked?towing.pose(o):null,rot=new T.Euler(pose?.pitch??o.pitch??0,-o.yaw,pose?.roll??o.roll??o.tip??0,'YXZ');
  const y=o===patient?o.y:o.mesh?o.y:pose?.y??ground(o.x,o.s);
  const local=pV(p.x,p.y,p.z);if(o.q)local.applyQuaternion(o.q);else local.applyEuler(rot);return local.add(pV(o.x,y,-o.s))
 }
 const boomBase=()=>worldPt(0,1.60,-2.06);
 const hookTip=()=>worldPt(sin(angle)*reach,height,-2.06+cos(angle)*reach);
 const winchBase=()=>worldPt(0,.75,-2.32);
 const bound=()=>worldPt(0,0,.55);
 const rear=()=>worldPt(0,.52,2.55);
 const distTo=(p,o)=>hypot(p.x-o.x,p.z+o.s);
 
 function attach(){
  if(!work||support<.995){pointText('Встаньте у пульта [E] и дождитесь установки опор [K]');return}
  if(cable){releaseHeld();return}
  const pts=points(),picked=pts[selection%pts.length],anchors=choice&&multi.length?pts.filter(q=>q.item===multi[0].item&&multi.some(w=>w.item===q.item&&w.x===q.x&&w.y===q.y&&w.z===q.z)): [picked];
  if(!anchors.length){multi=[];return pointText('Выберите точки заново')}
  const p={...anchors[0],anchors},o=p.item,a=targetPos(p),b=choice?hookTip():winchBase();
  if(anchors.length>1){a.set(0,0,0);for(const q of anchors)a.add(targetPos(q));a.multiplyScalar(1/anchors.length);p.label='Стропы ×'+anchors.length}
  if(choice===0&&(a.distanceTo(b)>16||o.mesh)){pointText('Лебёдка: до 16 м, только машина или грузовой прицеп');return}
  if(choice>0&&a.distanceTo(b)>(anchors.length>1?1.87:1.4)){pointText('Подведите крюк ближе к выбранной точке · '+a.distanceTo(b).toFixed(1)+' м');return}
  if(o.loaded)o.loaded=false;o.dropping=false;cable=p;multi=[];winchLen=a.distanceTo(b);
  if(choice&&o===patient){
   const initial=o.q?.clone()||new T.Quaternion().setFromEuler(new T.Euler(o.pitch,-o.yaw,o.roll,'YXZ'));
   suspended=createSuspendedLoad([0,-.19,0],anchors,o.yaw,initial);o.q=suspended.q;
  }
  pointText('Закреплено · '+p.label)
 }
 function releaseHeld(){
  const o=cable.item,b=bound();
  if(o.mesh){
   const onOld=parked&&!hitched&&abs(parked.tip||0)<.2&&dist(o,parked)<2.0;
   const onDeck=abs(rig.worldToLocal(pV(o.x,o.y,-o.s)).x)<1.12&&distTo(b,o)<2.2;
   if(onOld||onDeck){o.loaded=onOld?'original':'deck';o.slot=loose.filter(p=>p.loaded===o.loaded).length-1}
   else o.dropping=true;
  }else if(o===patient){
   const p=rig.worldToLocal(pV(o.x,o.y,-o.s));
   if(abs(p.x)<1.12&&abs(p.z-.48)<1.2&&abs(o.roll)<.29&&abs(o.pitch)<.29&&p.y>1.29){o.loaded=true;pointText('Машина закреплена на платформе')}else o.dropping=true;
  }
  if(o===patient&&o.q){
   if(o.loaded)o.q=null;
   else if(!o.dropping)o.dropping=true;
  }
  suspended=null;cable=null
 }
 function brace(){
  if(hypot(state.speed,state.side)>.38){pointText('Сначала остановитесь');return}
  if(cable){pointText('Сначала отцепите трос клавишей F');return}
  if(operator!=='crane'){pointText('Сначала выйдите [V] и войдите в пульт у стойки [E]');return}
  braced=!braced;state.speed=state.side=0;keys.clear();snap=true;
  pointText(braced?'Опоры: выдвижение балок, затем спуск пят':'Опоры складываются')
 }
 function rampAction(){
  if(choice===1){pointText('У лесного прицепа нет трапов. Используйте кран');return}
  if(abs(state.speed)>.42){pointText('Остановитесь');return}
  ramps=!ramps;pointText(ramps?'Трапы опущены':'Трапы подняты')
 }
 function coupling(){
  const a=rear();
  if(hitched){hitched=false;pointText('Грузовой прицеп отцеплен');return}
  if(!parked){pointText('Грузового прицепа нет');return}
  const b=targetPos({item:parked,x:0,y:.02,z:-towing.specs[parked.type].reach});
  if(abs(parked.tip||0)>.24){pointText('Сначала поставьте прицеп на колёса боковой точкой');return}
  if(b.distanceTo(a)>2.4||abs(state.speed)>.52){pointText('Подайте корму эвакуатора к дышлу · '+b.distanceTo(a).toFixed(1)+' м');return}
  hitched=true;pointText('Грузовой прицеп на задней сцепке')
 }
 function switchBack(){
  if(offload){pointText('Дождитесь, пока машина съедет с трапов');return}
  if(cable){pointText('Отпустите захват перед пересадкой');return}
  if(abs(state.speed)>.62||dist(patient)>14&&!patient.loaded){pointText('Остановитесь не дальше 14 м от машины');return}
  if(abs(patient.roll)>.36||abs(patient.tip)>.36){pointText('Сначала поставьте машину на колёса');return}
  if(rutAt(patient.x+cos(patient.yaw)*.9,patient.s-sin(patient.yaw)*.9)>.19&&!patient.loaded){pointText('Оттащите машину из глубокой колеи');return}
  if(loose.some(o=>!o.loaded)){pointText('Соберите оставшиеся брёвна, чтобы завершить выезд');return}
  const p=patient;
  if(p.loaded){
   if(choice===1){pointText('Поднимите машину краном и опустите на грунт');return}
   if(!ramps||!work){pointText('Выставьте опоры и опустите трапы, затем нажмите Z');return}
   if(!offload)offload=.001;
   pointText('Машина спускается по трапам');return
  }
  if(loose.length&&parked)towing.cargo(parked,'logs');
  for(const o of loose)scene.remove(o.mesh);
  loose=[];
  pin=oldPin;machine=fleet[vehicleIndex];tune=vehicleSpecs[vehicleIndex];
  scene.remove(wreck);wreck=null;car.visible=true;rig.visible=tractor.visible=marker.visible=witness.visible=sling.visible=person.visible=false;for(const m of [...straps,...ptMarks])m.visible=false;
  work=hitched=false;patient=null;operator='cab';document.body.classList.remove('crane-active');
  $('rescuePanel').hidden=true;moveTruck(p.x,p.s,p.yaw);
  if(parked){
   parked.tip=0;
   if(dist(parked)<8.2)towing.use(parked);
   parked=null;
  }
  refreshPath(true);saveDrive();pointText('Машина снова на ходу. Можно продолжать рейс.',5)
 }
 const cabDoor=()=>pV(state.x-1.42*cos(state.yaw),state.y,-state.s-1.42*sin(state.yaw));
 const consoleSpot=()=>worldPt(-1.32,0,-2.21);
 function beginWalk(){
  if(operator==='cab'){
   if(hypot(state.speed,state.side)>.46){pointText('Остановитесь перед выходом');return}
   const d=cabDoor();opX=d.x;opS=-d.z;opYaw=state.yaw;operator='foot';door=1;
   pointText('WASD пешком · E у пульта или у двери');
  }else if(operator==='crane'){
   if(cable||support>.03){pointText('Снимите груз и сложите опоры [K], прежде чем уйти');return}
   operator='foot';work=false;pointText('Вы отошли от пульта');
  }else interact();
  keys.clear();snap=true
 }
 function interact(){
  if(operator==='crane'){beginWalk();return}
  if(operator!=='foot')return;
  const control=consoleSpot(),doorAt=cabDoor(),d=hypot(control.x-opX,control.z+opS),c=hypot(doorAt.x-opX,doorAt.z+opS);
  if(d<1.6&&d<c){opX=control.x;opS=-control.z;opYaw=yaw+PI/2;operator='crane';work=true;pointText('Пульт · K опоры · G точки · U отметить строп · F зацепить')}
  else if(c<1.65){operator='cab';door=1;pointText('Вы в кабине')}
  else if(hypot(patient.x-opX,patient.s-opS)<2.8){switchBack();return}
  else {pointText('Подойдите к пульту или двери · '+min(d,c).toFixed(1)+' м');return}
  keys.clear();snap=true;
 }
 function markPick(){
  if(!choice||operator!=='crane'||cable)return;
  const pts=points(),p=pts[selection%pts.length];
  if(multi.length&&p.item!==multi[0].item){pointText('Стропы крепятся к одному и тому же грузу');return}
  const i=multi.findIndex(o=>o.item===p.item&&o.x===p.x&&o.y===p.y&&o.z===p.z);
  if(i>=0)multi.splice(i,1);
  else if(multi.length<3)multi.push(p);
  pointText('Отмечено точек: '+multi.length+' · G выбор · F зацепить')
 }
 function control(k){
  if(shown){
   if(k==='KeyX'||k==='Enter')launch();
   else if(k==='Escape'||k==='KeyB'||k==='KeyH')togglePanel();
   return true
  }
  if(k==='KeyB'){togglePanel();return true}
  if(!wreck)return false;
  if(k==='KeyV'){beginWalk();return true}
  if(k==='KeyE'&&operator!=='cab'){interact();return true}
  if(k==='KeyU'&&operator==='crane'){markPick();return true}
  if(k==='KeyK'){brace();return true}
  if(k==='KeyG'){selection++;cable&&pointText('Закреплённая точка не меняется');return true}
  if(k==='KeyF'){attach();return true}
  if(k==='KeyR'){rampAction();return true}
  if(k==='KeyT'){coupling();return true}
  if(k==='KeyX'){if(work)attach();else pointText('K опоры · F закрепить · Z вернуться в машину');return true}
  if(k==='KeyZ'){switchBack();return true}
  if(operator==='foot'&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)){keys.add(k);return true}
  if(['KeyI','KeyJ','KeyO','KeyP','KeyN','KeyY','KeyU','Space'].includes(k)||work&&/^Arrow/.test(k)){keys.add(k);return true}
  if(k==='Backspace'){pointText('Во время выезда вернитесь на дорогу своим ходом');return true}
  return false
 }
 function update(dt){
  if(!wreck)return;
  dtHUD+=dt;support=clamp(support+(braced?1:-1)*dt/.1*.045);
  door=max(0,door-dt*.54);
  if(operator==='foot'){
   const k=c=>Number(keys.has(c));
   const vx=(k('KeyD')-k('KeyA')),vz=(k('KeyW')-k('KeyS')+k('ArrowUp')-k('ArrowDown'));
   opYaw+=(k('ArrowRight')-k('ArrowLeft'))*dt*1.65;
   const a=opYaw;
   if(vz||vx){
    const norm=hypot(vz,vx),move=dt*2.45/norm;
    const nx=opX+(sin(a)*vz+cos(a)*vx)*move,ns=opS+(cos(a)*vz-sin(a)*vx)*move;
    const safe=!blockers.some(o=>hypot(nx-o.x,ns-o.s)<o.r+.22);
    if(safe){opX=clamp(nx,state.x-19,state.x+19);opS=clamp(ns,state.s-19,state.s+19);opWalk+=dt*10.6}
   }else opWalk*=exp(-dt*8)
  }
  if(operator==='cab'){
   const x=state.x-2.25*sin(state.yaw),s=state.s-2.25*cos(state.yaw),d=hypot(tx-x,ts-s);
   if(d>.15){const a=Math.atan2(x-tx,s-ts),delta=Math.atan2(sin(a-yaw),cos(a-yaw));
    yaw+=clamp(delta,-dt*1.50,dt*1.50);
    tx=x-sin(yaw)*4.38;ts=s-cos(yaw)*4.38;
   }
  }else{
   const key=k=>Number(keys.has(k));
   angle+=(key('ArrowRight')-key('ArrowLeft'))*dt*.78;
   height=clamp(height+(key('ArrowUp')-key('ArrowDown'))*dt*1.52,.48,5.10);
   reach=clamp(reach+(key('KeyO')-key('KeyP'))*dt*1.76,1.15,maxReach)
  }
  sampleTrailer(dt);
  const shuttle=bound();
  if(offload>0&&patient.loaded&&work&&ramps){
   offload+=dt*.45;
   const t=clamp(offload),w=worldPt(0,1.54-.61*smooth(.32,1,t),mix(.55,5.25,t));
   patient.x=w.x;patient.s=-w.z;patient.y=max(w.y,ground(patient.x,patient.s)+.88);patient.yaw=yaw;
   patient.pitch=-.24*smooth(.3,.51,t)*(1-smooth(.83,1,t));
   if(t===1){patient.loaded=false;patient.dropping=true;offload=0;pointText('Машина на земле · Z пересесть')}
  }else if(patient.loaded){
   patient.x=shuttle.x;patient.s=-shuttle.z;patient.y=ty+1.54;patient.yaw=yaw;patient.tip=0;patient.roll=dynamics.roll;patient.pitch=dynamics.pitch;patient.q=null
  }
  if(parked&&hitched){
   const h=rear(),a=Math.atan2(h.x-parked.x,-h.z-parked.s),delta=Math.atan2(sin(a-parked.yaw),cos(a-parked.yaw));
   parked.yaw+=clamp(delta,-dt*1.6,dt*1.6);
   const reach=towing.specs[parked.type].reach;
   parked.x=h.x-sin(parked.yaw)*reach;parked.s=-h.z-cos(parked.yaw)*reach
  }
  if(cable&&work){
   const p=cable,o=p.item,attachAt=targetPos(p);
   const realMass=o===patient?vehicleSpecs[vehicleIndex][1]:o.mass||towing.mass()+2200;
   if(choice===0){
    const b=winchBase(),d=hypot(b.x-attachAt.x,b.z-attachAt.z),key=keys.has('KeyN');
    winchLen=max(.45,winchLen+(keys.has('KeyY')?1.8:key?-1.20:0)*dt);
    if(key&&d>winchLen+.03&&d>.01){
     const ratio=min(1.27,d-winchLen)*dt/d;maneuver(o,attachAt,b,ratio,.68);
     if(o===patient){
      const pos=rig.worldToLocal(pV(o.x,o.y,-o.s)),aligned=abs(pos.x)<1.30&&pos.z>.10&&pos.z<5.12;
      if(ramps&&aligned){
       o.y=max(o.y,ty+1.47-clamp((pos.z-2.02)/2.64)*.61);o.yaw=mix(o.yaw,yaw,dt*1.7);
       if(pos.z<1.18&&abs(o.roll)<.36&&realMass<=choices[choice][2]){o.loaded=true;cable=null;pointText('Машина поднялась по трапам и закреплена')}
      }
     }
    }
   }else{
    const hook=hookTip(),maxLoad=choices[choice][2]*clamp(1-(reach-3.6)*.082,.53,1);
    const force=hook.y-attachAt.y;
    if(suspended&&o===patient&&realMass<=maxLoad){
     const down=p.anchors.length>1?.62:0;
     hook.y-=down;
     const origin=pV(o.x,o.y,-o.s),target=suspended.step(dt,hook,origin,1);
     const local=rig.worldToLocal(target.clone()),floorY=ground(target.x,-target.z),bottom=suspended.bottom(.93,2.0,.62),rest=floorY+bottom;
     o.x=target.x;o.s=-target.z;o.y=max(rest,target.y);
     if(abs(local.x)<1.02&&abs(local.z)<2.16)o.y=max(o.y,ty+.63+bottom);
     const a=new T.Euler().setFromQuaternion(o.q,'YXZ');o.roll=a.z;o.pitch=a.x;o.tip=abs(a.z)>.65?a.z:0
    }else if(realMass<=maxLoad||o.tip||abs(o.roll||0)>.30){
     const ratio=clamp(dt*(realMass>maxLoad?1.25:3.8));
     {
      maneuver(o,attachAt,hook,ratio,realMass<=maxLoad?1.55:.42);
      if(realMass<=maxLoad&&!o.loaded){
       const base=o===patient?.89:o.mesh?.26:.08,deckPos=rig.worldToLocal(pV(o.x,o.y||ty,-o.s));
       const groundY=max(ground(o.x,o.s)+base,abs(deckPos.x)<1.18&&abs(deckPos.z)<2.23?.65+base+ty:-Infinity);
       o.y=max(groundY,(o.y||groundY)+(hook.y-attachAt.y)*ratio);
      }
     }
    }else if(force>.35&&flashTime<0)pointText('Перегруз на этом вылете · втяните стрелу [P]',2)
   }
  }
  for(const o of [patient,...loose])if(o.dropping){
   const h=ground(o.x,o.s)+(o===patient?.88:.27);
   o.y=max(h,o.y-dt*2.2);if(o.y<=h){o.dropping=false;if(o===patient){o.q=null;o.pitch=0}}
   if(o===patient&&o.q){
    const flat=new T.Quaternion().setFromEuler(new T.Euler(0,-o.yaw,abs(o.roll)>1.1?Math.sign(o.roll)*1.47:0,'YXZ'));
    o.q.slerp(flat,1-exp(-dt*3.8));
    const a=new T.Euler().setFromQuaternion(o.q,'YXZ');o.roll=a.z;o.pitch=a.x;
   }
  }
  for(const o of loose){
   if(o.loaded==='deck'){
    const w=worldPt(-.76+(o.slot%3)*.68,.92+floor(o.slot/3)*.46,.25);
    o.x=w.x;o.s=-w.z;o.y=w.y;o.yaw=yaw
   }else if(o.loaded==='original'&&parked){
    const a=-.65+(o.slot%3)*.64;
    o.x=parked.x+cos(parked.yaw)*a;o.s=parked.s-sin(parked.yaw)*a;o.y=ground(parked.x,parked.s)+.98+floor(o.slot/3)*.46;o.yaw=parked.yaw
   }
  }
 }
 function maneuver(o,start,goal,k,turn){
  const ox=(goal.x-start.x)*k,os=(start.z-goal.z)*k;
  o.x+=ox;o.s+=os;
  if(o===patient||o===parked){
   const p=cable,lever=abs(p.x)>.7?1:.42;
   if(o===patient){
    o.roll*=exp(-k*turn*lever*4);o.tip=o.roll;p.item.pitch*=exp(-k*3);
    o.y=max(ground(o.x,o.s)+.87,(o.y||0)*.997)
   }else{o.tip=(o.tip||0)*exp(-k*turn*lever*4)}
  }else if(o.mesh){o.yaw+=clamp((goal.x-start.x)*pSign(cable.z),-1,1)*k*.25}
 }
 const pSign=v=>Math.sign(v);
 function render(){
  if(!wreck)return;
  const cabPose=tractor.position.set(state.x,state.y,-state.s);
  tractor.rotation.set(state.pitch,-state.yaw,state.roll,'YXZ');
  for(let i=0;i<4;i++){towWheels[i].position.y=wheels[i].y-cabPose.y;towWheels[i].rotation.x=wheels[i].angle}
  const doorAmount=smooth(0,.37,1-door)*(1-smooth(.59,1,1-door));
  tractor.userData.setDoor?.(doorAmount);
  document.body.classList.toggle('crane-active',work);
  person.visible=operator!=='cab';person.position.set(opX,ground(opX,opS)+.18,-opS);
  person.rotation.y=-opYaw;for(const l of limbs){l.leg.rotation.x=sin(opWalk)*.49*l.a;l.arm.rotation.x=-sin(opWalk)*.42*l.a}
  for(const {x,slide,foot} of stabilizers){
   slide.position.x=x*(.38+smooth(0,.43,support)*1.17);
   const p=slide.getWorldPosition(new V()),pad=ground(p.x,-p.z)+.072;
   foot.position.y=mix(-.27,clamp(pad-p.y,-1.13,-.29),smooth(.43,1,support)); 
  }
  wreck.position.set(patient.x,patient.y,-patient.s);if(patient.q)wreck.quaternion.copy(patient.q);else wreck.rotation.set(patient.pitch,-patient.yaw,patient.roll,'YXZ');
  // The original car group has world-height wheel pivots and a body at body-height.
  wreck.children[0].position.y=0;wreck.children[0].rotation.set(0,0,0);
  for(let i=1;i<wreck.children.length;i++){
   const o=wreck.children[i];if(o.userData.recoveryY===undefined)o.userData.recoveryY=o.position.y-(patient.captureY??=patient.y);
   o.position.y=o.userData.recoveryY
  }
  for(const o of loose){o.mesh.position.set(o.x,o.y,-o.s);o.mesh.rotation.y=-o.yaw}
  hinge.rotation.x=ramps?-.25:1.40;hinge.visible=choice!==1;legs.visible=work;arm.visible=choice!==0;stakes.visible=choice===1;
  arm.position.z=-2.06;
  if(choice){
   const a=pV(0,1.6,0),elbow=pV(sin(angle)*reach*.44,clamp(height+1.25,2.4,4.9),cos(angle)*reach*.44),
    head=pV(sin(angle)*reach,clamp(height+.79,1.4,5.4),cos(angle)*reach);
   link(a,elbow,b1);link(elbow,head,b2);joint.position.copy(elbow);
   grab.position.set(head.x,height+.26,head.z);
   link(head,grab.position,b3);grab.rotation.y=angle;
   jaws.forEach((j,i)=>j.rotation.z=(i?1:-1)*(cable?.24:.72))
  }
  sling.visible=!!cable;
  const anchors=cable?.anchors||[],slingTip=choice?hookTip():winchBase(),bridle=slingTip.clone().add(pV(0,anchors.length>1?-.62:0,0));
  if(cable)link(slingTip,anchors.length>1?bridle:targetPos(cable),sling);
  for(const [i,l] of straps.entries()){
   l.visible=anchors.length>1&&i<anchors.length;if(l.visible)link(bridle,targetPos(anchors[i]),l)
  }
  const pts=points(),p=cable||pts[selection%pts.length];
  marker.visible=work&&!cleanMode&&!cable;witness.visible=work&&!!choice&&!cleanMode;
  for(let i=0;i<ptMarks.length;i++){
   const mark=ptMarks[i],q=pts[i];mark.visible=!!q&&work&&!cable&&!cleanMode&&patient&&dist(patient)<15;
   if(mark.visible){mark.position.copy(targetPos(q));mark.scale.setScalar(multi.some(w=>w.x===q.x&&w.y===q.y&&w.z===q.z&&w.item===q.item)?1.5:1)}
  }
  if(p)marker.position.copy(targetPos(p)).add(pV(0,.30,0));
  if(witness.visible){witness.position.copy(hookTip());witness.rotation.x=-PI/2}
  if(dtHUD>.075){
   dtHUD=0;const panel=$('rescuePanel');panel.hidden=cleanMode;panel.classList.add('inField');panel.dataset.mode=operator;
   if(!$('rescueReadout')){
    panel.innerHTML='<small>СПАСАТЕЛЬНАЯ СЛУЖБА</small><h2 id="rescueTitle"></h2><p id="rescueReadout"></p><div class="rescueKeys"></div>';
    const grid=panel.querySelector('.rescueKeys');
    for(const [label,k,hold] of [['V Кабина/выход','KeyV'],['E Пульт/сесть','KeyE'],['Опоры · K','KeyK'],['Точка · G','KeyG'],['Строп · U','KeyU'],['Захват · F','KeyF'],['Трапы · R','KeyR'],['Сцепка · T','KeyT'],['Пересесть · Z','KeyZ'],['⟲','ArrowLeft',1],['⟳','ArrowRight',1],['↑','ArrowUp',1],['↓','ArrowDown',1],['Выдвинуть · O','KeyO',1],['Втянуть · P','KeyP',1],['Тянуть · N','KeyN',1],['Стравить · Y','KeyY',1]]){
     const b=document.createElement('button');b.textContent=label;grid.append(b);
     if(hold){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k)};b.onlostpointercapture=()=>keys.delete(k)}else b.onclick=()=>control(k)
    }
   }
   $('rescueTitle').textContent=choices[choice][0]+(operator==='foot'?' · ПЕШКОМ':work?' · '+(support>=.995?'ОПОРЫ':'ПУЛЬТ'):' · В ПУТИ');
   $('rescueReadout').textContent=(patient.loaded?'Машина на платформе':meters(dist(patient))+' до машины')+' · '+(p?.label||'')+(loose.length?' · Брёвна '+loose.filter(o=>o.loaded).length+'/'+loose.length:'')+(work&&choice?' · Стрела '+reach.toFixed(1)+' м':'')+(work&&p&&!cable?' · До точки '+targetPos(p).distanceTo(choice?hookTip():winchBase()).toFixed(1)+' м':'');
  }
 }
 return {initUI,control,update,render,crash,get onFoot(){return operator==='foot'},get blocking(){return operator!=='cab'},get walking(){return operator==='foot'?{x:opX,s:opS,y:ground(opX,opS)+.2,yaw:opYaw}:null},towHitch(t){return hitched&&t===parked?rear():null},towed(t){return !!wreck&&hitched&&t===parked},get active(){return isActive()},get working(){return work},get shown(){return shown},get target(){return patient},mass(){return [1350,2250,2930][choice]+(patient?.loaded?vehicleSpecs[vehicleIndex][1]:0)+loose.filter(o=>o.loaded==='deck').length*600+(hitched?(towing.payload[parked?.cargo]||0)+900:0)},title(){return names[driver]},kit(){return choices[choice][0]}};
})();
