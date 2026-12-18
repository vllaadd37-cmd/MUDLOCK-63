// Free driving shares the fixed-step suspension and drivetrain with time trials.
const director={clear(){},launch(){},splash(){},print(){}},challenge={visible:false};
const board=$('dispatch'),regionSave=loadRegion(mapIndex);
const trailers={flat:'Платформа',logs:'Лесовозный',tank:'Цистерна'};
const goods={tools:['Инструменты','flat','1,2 т'],bricks:['Кирпич','flat','2,8 т'],steel:['Стальные трубы','flat','3,1 т'],logs:['Брёвна','logs','3,6 т'],fuel:['Топливо','tank','3 000 л'],water:['Вода','tank','3 000 л']};
const jobsHere=[
 ['Запуск пилорамы',0,1,'tools',1800],['Сруб для посёлка',1,5,'logs',4600],
 ['Стройка на ферме',2,7,'bricks',6400],['Горючее для карьера',3,2,'fuel',8600],
 ['Ремонт причала',6,4,'steel',7200],['Вода для лагеря',4,8,'water',5200],
 ['Мастерская в горах',0,8,'tools',4300],['Лес на экспорт',1,4,'logs',5100],
 ['Топливо для трактора',3,7,'fuel',3800],['Новая котельная',6,5,'steel',5700],
 ['Склад у гаража',2,0,'bricks',4700],['Полив полей',4,7,'water',6900]
].map(([title,from,to,cargo,reward],i)=>({title,from:sites[from],to:sites[to],cargo,reward,id:i,type:goods[cargo][1]}));
let contract=jobsHere[regionSave.contract]||null,selected=contract||jobsHere[0],money=regionSave.money||0,count=regionSave.count||0;
let pin=regionSave.pin||null,complete=regionSave.complete||[],saveAt=0,cancelFlag=false,saveOK=true;
const dist=(a,b=state)=>hypot(a.x-b.x,a.s-b.s),rub=n=>n.toLocaleString('ru-RU')+' ₽',meters=n=>n>=1000?(n/1000).toFixed(1).replace('.',',')+' км':Math.round(n)+' м';
function saveDrive(){
 if(recovery.active||!Number.isFinite(state.x)||!towing.list.length)return;
 try{localStorage.setItem(regionKey(mapIndex),JSON.stringify({x:state.x,s:state.s,yaw:state.yaw,contract:contract?.id??null,towing:towing.save(),pin,money,count,complete}))}
 catch{if(saveOK)pointText('Сохранения отключены в этом браузере',6);saveOK=false}
}
function needed(job=contract){return job&&towing.list.find(t=>t.type===job.type)}
function missionPoint(){
 if(!contract)return null;
 const trailer=needed();return towing.active!==trailer?trailer:trailer.cargo?contract.to:contract.from
}
const destination=()=>recovery.target||pin||missionPoint();
function actionLabel(){
 if(!contract)return 'Заказы';
 if(towing.active!==needed())return 'Нужен прицеп';
 return towing.active.cargo?'Разгрузить':'Загрузить'
}
function hitchAction(){if(recovery.active){recovery.control('KeyT');return}if(towing.toggle()){saveDrive();snap=true;refreshPath(true)}}
function operate(){
 if(recovery.active||recovery.shown){recovery.control('KeyX');return}
 if(state.rollover||state.stuck){recovery.control('KeyB');return}
 if(!contract){openBoard();return}
 const target=missionPoint();
 if(towing.active!==needed()){
  if(dist(sites[0])<14&&dist(target,sites[0])<17&&abs(state.speed)<.75){chooseAtGarage(needed());saveDrive();refreshPath(true);pointText('Прицеп · '+trailers[contract.type]);return}
  if(dist(target)<12&&!towing.active){hitchAction();return}
  pointText('Нужен прицеп · '+trailers[contract.type]+' · Выбор в гараже через Tab',4);return
 }
 if(dist(target)>12){pointText(target.name+' · '+meters(dist(target)));return}
 if(hypot(state.speed,state.side)>.62){pointText('Остановитесь в зоне · Пробел');return}
 if(!towing.active.cargo){
  towing.load(contract.cargo);sound.knock(1.3);
  pointText(goods[contract.cargo][0]+' на борту · '+contract.to.name,4)
 }else{
  towing.load(null);money+=contract.reward;count++;
  if(!complete.includes(contract.id))complete.push(contract.id);
  pointText('Доставлено  +'+rub(contract.reward)+'   ·   Tab  Новый заказ',6);
  sound.knock(2.8);contract=null
 }
 pin=null;saveDrive();refreshPath(true)
}
function moveTruck(x,s,yaw){
 keys.clear();resetCamera();streamWorld(x,s,true);spawn(s,x,yaw);
 state.awd=tune[0]==='AWD';state.speed=state.side=0;bank=0;previous=0
}
function baseReset(type){
 const data=towing.save();
 if(type)data.attached=type;
 moveTruck(0,0,0);towing.init(data);towing.reset();pin=null;
 saveDrive();refreshPath(true)
}
function returnToTrack(){
 const n=nearestNode(state),next=n.links[0][0];
 let angle=Math.atan2(next.x-n.x,next.s-n.s);
 if(cos(state.yaw-angle)<0)angle+=PI;
 const data=towing.save();
 if(data.attached){
  const t=data.list.find(t=>t.type===data.attached);
  Object.assign(t,{x:n.x-5.5*sin(angle),s:n.s-5.5*cos(angle),yaw:angle})
 }
 moveTruck(n.x,n.s,angle);towing.init(data);saveDrive();refreshPath(true);pointText('Машина возвращена на дорогу')
}
function openBoard(){
 if(paused||mode!=='drive'||recovery.active)return;
 setClean(false);keys.clear();drag=null;paused=true;board.hidden=false;sound.update();cancelFlag=false;
 selected=contract||jobsHere.find(j=>!complete.includes(j.id))||jobsHere[0];
 $('trailerChoice').hidden=true;showOrders();$('orderList').scrollTop=0;saveDrive()
}
function closeBoard(){
 board.hidden=true;paused=false;bank=previous=0;keys.clear();snap=true;refreshPath(true);sound.update()
}
function signContract(){
 if(contract){
  if(!cancelFlag){cancelFlag=true;$('accept').textContent='Подтвердить отмену';$('brief').textContent='При отмене груз вернётся отправителю. Прицеп останется на месте.';return}
  if(needed().cargo){const data=towing.save();data.list.find(t=>t.type===contract.type).cargo=null;towing.init(data)}
  contract=null;pin=null;cancelFlag=false;saveDrive();showOrders();return
 }
 contract=selected;pin=null;
 if(towing.active!==needed()&&dist(sites[0])<14&&abs(state.speed)<.75&&dist(needed(),sites[0])<17)chooseAtGarage(needed());
 closeBoard();saveDrive();sound.knock(1.8);
 pointText(towing.active!==needed()?'Сцепите прицеп · '+trailers[contract.type]:dist(contract.from)<=12?'Нажмите X для погрузки':'Заказ принят · '+contract.from.name,4)
}
function chooseAtGarage(t){
 const data=towing.save(),old=data.list.find(o=>o.type===data.attached);
 if(old&&old.type!==t.type)Object.assign(old,{x:({flat:-6,logs:6,tank:11})[old.type],s:-4,yaw:0});
 data.attached=t.type;Object.assign(data.list.find(o=>o.type===t.type),{x:0,s:-5.5,yaw:0});
 moveTruck(0,0,0);towing.init(data)
}
function showOrders(){
 $('payout').textContent=rub(money);$('regionName').textContent=courses[mapIndex][0]+'  /  5,76 км²';
 $('orderCount').textContent='Доставок · '+count;$('boardHeading').textContent=contract?'Текущий заказ':'Доступные заказы';
 const list=$('orderList');list.replaceChildren();
 for(const j of contract?[contract]:jobsHere){
  const b=document.createElement('button');b.className='orderRow'+(j===selected?' active':'');
  b.innerHTML='<div><strong>'+(complete.includes(j.id)?'✓ ':'')+j.title+'</strong><small>'+j.from.name+' → '+j.to.name+'</small></div><em>'+rub(j.reward)+'</em>';
  b.onclick=()=>{selected=j;cancelFlag=false;for(const el of list.children)el.classList.toggle('active',el===b);briefing()};list.append(b)
 }
 if(contract){
  const j=contract,hasTrailer=needed()===towing.active,loaded=!!needed().cargo;
  const panel=document.createElement('div');panel.className='itinerary';
  const trip=pathTo(j.from,j.to),km=trip.slice(1).reduce((a,p,i)=>a+dist(p,trip[i]),0);
  const tasks=[
   ['Сцепка',trailers[j.type],hasTrailer],
   [j.from.name,'Погрузка · '+goods[j.cargo][0],loaded],
   [j.to.name,'Доставка · '+goods[j.cargo][2],false]
  ];
  panel.innerHTML=tasks.map(([title,txt,done],n)=>'<div class="milestone '+(done?'passed':n===(!hasTrailer?0:loaded?2:1)?'current':'')+'"><i>'+(done?'✓':n+1)+'</i><div><b>'+title+'</b><small>'+txt+'</small></div></div>').join('')+'<div class="itineraryLength">От погрузки до разгрузки по дорогам · '+meters(km)+'</div>';
  list.append(panel)
 }
 const garage=dist(sites[0])<14&&abs(state.speed)<.75;
 $('replaceTrailer').hidden=!garage;$('evacuate').textContent='В гараж';
 $('evacuate').onclick=()=>{if($('evacuate').textContent==='В гараж'){$('evacuate').textContent='Вернуть весь парк?';return}
  baseReset();closeBoard();pointText('Машина и три прицепа в гараже')};
 $('trailerChoice').replaceChildren();
 for(const t of towing.list){
  const b=document.createElement('button');b.textContent=trailers[t.type]+(t===towing.active?' ✓':'');
  b.onclick=()=>{if(dist(t,sites[0])>18){$('brief').textContent='Прицеп остался на карте. Верните весь парк кнопкой «В гараж».';return}
   chooseAtGarage(t);closeBoard();saveDrive();pointText('Прицеп · '+trailers[t.type])};
  $('trailerChoice').append(b)
 }
 briefing()
}
function briefing(){
 const j=selected,[what,type,weight]=goods[j.cargo],focus=contract?missionPoint():j.from;
 $('brief').innerHTML='<b>'+what+' · '+weight+'</b> &nbsp; / &nbsp; '+trailers[type]+'<br><span>'+(contract?(focus.type?'Забрать прицеп':actionLabel()+' · '+focus.name):'Погрузка · '+focus.name)+'</span> &nbsp; '+meters(dist(focus))+'<br>'+(contract?'Остановитесь в зоне и нажмите X. Сцепка — T.':'Маршрут можно менять. Нажмите на карту, чтобы поставить метку.');
 $('accept').textContent=contract?'Отменить заказ':'Принять заказ';$('accept').classList.toggle('cancel',!!contract);
 drawChart()
}
$('closeMap').onclick=closeBoard;$('accept').onclick=signContract;
$('replaceTrailer').onclick=()=>{$('trailerChoice').hidden=!$('trailerChoice').hidden};
$('clearPin').onclick=()=>{pin=null;drawChart();saveDrive()};
$('chart').onclick=e=>{
 const r=$('chart').getBoundingClientRect();
 const p={x:clamp(((e.clientX-r.left)/r.width-.5)*2*LIMIT,-LIMIT,LIMIT),s:clamp((.5-(e.clientY-r.top)/r.height)*2*LIMIT,-LIMIT,LIMIT)};
 let near=nearestHub(p.x,p.s);pin=dist(near,p)<58?{x:near.x,s:near.s,name:near.name}:p;
 if(cancelFlag){cancelFlag=false;briefing()}
 drawChart();saveDrive();closeBoard();pointText('Метка установлена · '+meters(dist(pin)))
};
$('chart').oncontextmenu=e=>{e.preventDefault();$('clearPin').click()};
// Road network with metre lengths for suggested routes. Never constrains driving.
const nodes=region.spots.map(p=>({...p,links:[]}));
for(const r of roads){
 let prev=nodes[r.a];
 for(let i=1;i<r.pts.length;i++){
  const last=i===r.pts.length-1,next=last?nodes[r.b]:{...r.pts[i],links:[]};
  if(!last)nodes.push(next);
  const len=dist(prev,next);prev.links.push([next,len]);next.links.push([prev,len]);prev=next
 }
}
function nearestNode(p){
 let best=nodes[0],d=Infinity;for(let n of nodes){let q=(n.x-p.x)**2+(n.s-p.s)**2;if(q<d){best=n;d=q}}
 return best
}
function pathTo(a,b){
 if(!a||!b)return [];
 const first=nearestNode(a),last=nearestNode(b),queue=[first];
 for(let n of nodes){n.cost=Infinity;n.prev=null}
 first.cost=0;
 while(queue.length){
  queue.sort((a,b)=>b.cost-a.cost);
  const n=queue.pop();if(n===last)break;
  for(let [q,length] of n.links)if(n.cost+length<q.cost){
   q.prev=n;q.cost=n.cost+length;if(!queue.includes(q))queue.push(q)
  }
 }
 const pts=[b];for(let n=last;n;n=n.prev)pts.push(n);return pts.reverse()
}
let guidance=[],routedAt={x:1e6,s:1e6};
function refreshPath(force=false){
 if(force||dist(routedAt)>14){guidance=pathTo(state,destination());routedAt={x:state.x,s:state.s}}
}
const W=1152,unit=W/(LIMIT*2),mx=p=>W*.5+p.x*unit,my=p=>W*.5-p.s*unit;
function strokePath(g,points,color,w,dash=[]){
 if(!points.length)return;
 g.lineWidth=w;g.lineCap=g.lineJoin='round';g.strokeStyle=color;g.setLineDash(dash);g.beginPath();
 for(let p of points)g.lineTo(mx(p),my(p));g.stroke();g.setLineDash([])
}
function baseAtlas(){
 return canvas(W,W,g=>{
  const data=g.createImageData(W,W),pixels=data.data,col=new C(courses[mapIndex][3]),rgb=col.convertLinearToSRGB();
  for(let j=0,k=0;j<W;j++)for(let i=0;i<W;i++,k+=4){
   const x=(i-W/2)/unit,s=(W/2-j)/unit,h=highland(x,s),steps=h*14/heightRange;
   const tint=.46+.34*h/heightRange+.15*noise(i*.35,j*.35)+(steps-floor(steps)<.08?.21:0);
   pixels[k]=17+rgb.r*148*tint;pixels[k+1]=31+rgb.g*138*tint;pixels[k+2]=28+rgb.b*135*tint;pixels[k+3]=255
  }
  g.putImageData(data,0,0);
  for(const j of [0,1]){
   const pts=[];for(let x=-LIMIT;x<=LIMIT;x+=6)pts.push({x,s:region.river(x,j)});
   strokePath(g,pts,'#a0c5b775',20);strokePath(g,pts,'#36778e',16)
  }
  for(let z=0;z<=W;z+=W/12){brush(g,z,0,z,W,1.5,'#d4efdf27');brush(g,0,z,W,z,1.5,'#d4efdf27')}
  for(let [color,width] of [['#10191dbb',9],['#e6dec7',4]])for(let r of roads)strokePath(g,r.pts,r.kind&&width===4?r.ink:color,r.kind?width*.75:width)
  for(const b of region.spans){
   g.save();g.translate(mx(b),my(b));g.rotate(Math.atan2(b.fx,b.fs));g.fillStyle='#30271d';g.fillRect(-6,-14,12,28);
   g.fillStyle='#e3c495';for(let z=-13;z<14;z+=4)g.fillRect(-5,z,10,3);g.restore()
  }
 })
}
let atlas;
function arrow(g,x,y,r){
 g.save();g.translate(x,y);g.rotate(state.yaw);g.beginPath();g.moveTo(0,-r);g.lineTo(-r*.72,r*.69);g.lineTo(0,r*.43);g.lineTo(r*.72,r*.69);g.closePath();
 g.strokeStyle='#101719';g.lineWidth=r*.24;g.stroke();g.fillStyle='#6ce9e5';g.fill();g.restore()
}
function dot(g,p,c,n,rotation=0){
 g.save();g.translate(mx(p),my(p));g.rotate(rotation);g.fillStyle='#10191d';g.fillRect(-n-2,-n-2,2*n+4,2*n+4);g.fillStyle=c;g.fillRect(-n,-n,2*n,2*n);g.restore()
}
function drawChart(){
 const g=$('chart').getContext('2d');g.drawImage(atlas,0,0);
 const j=selected;
 strokePath(g,pathTo(j.from,j.to),'#ffae27',9);
 if(contract)strokePath(g,pathTo(state,missionPoint()),'#65f1e2',6,[10,8]);
 if(pin)strokePath(g,pathTo(state,pin),'#ff9470',5,[9,8]);
 g.font='600 24px Rubik,Arial';g.textAlign='center';
 let taken=[];
 for(const p of sites){
  const on=p===j.from||p===j.to,n=on?14:10;
  dot(g,p,on?'#ffb526':'#f5f1de',n,PI/4);
  const label=(on?(p===j.from?'1 · ':'2 · '):'')+p.name;
  const w=g.measureText(label).width+28,x=clamp(mx(p),w/2+6,W-w/2-6);
  let y=my(p)+(p.id===0?49:-36);
  if(taken.some(b=>abs(b.x-x)<(w+b.w)/2&&abs(b.y-y)<46))y=my(p)+48;
  taken.push({x,y,w});g.fillStyle='#071318ed';g.fillRect(x-w/2,y-25,w,38);g.fillStyle=on?'#ffbd3e':'#eff2ed';g.fillText(label,x,y+2)
 }
 for(const t of towing.list)if(t!==towing.active&&dist(t,sites[0])>20){
  dot(g,t,t===needed()?'#ffae27':'#f5efd3',9);
  if(t===needed()){g.fillStyle='#10191d';g.fillRect(mx(t)-99,my(t)-50,198,32);g.fillStyle='#ffb526';g.fillText(trailers[t.type],mx(t),my(t)-26)}
 }
 if(pin)dot(g,pin,'#ff7957',13,PI/4);arrow(g,mx(state),my(state),22);
 g.fillStyle='#081315c9';g.fillRect(15,15,74,80);g.fillStyle='#f4f1df';g.fillText('С',52,81);g.fillText('▲',52,48);
 g.fillStyle='#0a161cce';g.fillRect(16,W-61,166,47);g.fillStyle='#fff';g.fillText('200 м',100,W-28);
 $('clearPin').hidden=!pin
}
function localMap(){
 const c=$('routeMap'),g=c.getContext('2d'),x=mx(state),y=my(state),scale=3.25;
 g.fillStyle='#112328';g.fillRect(0,0,360,360);g.save();g.translate(180,180);g.scale(scale,scale);g.translate(-x,-y);
 g.drawImage(atlas,0,0);strokePath(g,guidance,'#ffb526',3);
 for(const p of sites)dot(g,p,'#fff5d9',4,PI/4);
 for(const t of towing.list)if(t!==towing.active)dot(g,t,'#f8ede3',2.7);
 if(destination())dot(g,destination(),'#ffad26',5,PI/4);
 g.restore();arrow(g,180,180,19);g.fillStyle='#fff';g.font='600 22px Rubik';g.fillText('С',170,28)
}
let arrivalShot=false;
function startRegion(){
 mode='drive';document.body.classList.add('expedition');sound.start();$('modal').hidden=$('menu').hidden=$('brand').hidden=true;$('hud').hidden=$('info').hidden=false;
 $('routeMap').width=$('routeMap').height=360;$('routeMap').onclick=openBoard;
 $('hud').insertAdjacentHTML('beforeend','<div id="haul"><b id="towName"></b><span id="cargoName"></span></div><div id="fieldButtons"><button id="couple"><kbd>T</kbd><span></span></button><button id="transfer"><kbd>X</kbd><span></span></button></div>');
 $('info').insertAdjacentHTML('beforebegin','<button id="openAtlas" title="Карта и заказы"><svg viewBox="0 0 24 24"><path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/></svg><span>Карта</span><kbd>Tab</kbd></button>');
 $('openAtlas').onclick=openBoard;recovery.initUI();$('couple').onclick=hitchAction;$('transfer').onclick=operate;
 $('home').onclick=()=>{saveDrive();save();location.reload()};
 window.addEventListener('pagehide',saveDrive);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)saveDrive()});
 buildHubs();buildCrossings();
 const rocks=[];
 for(const r of region.trails||[]){
  const ps=r.pts,n=ps.length;
  for(const [f,d,scale] of [[.27,12,2.2],[.47,-14,2.5],[.66,13,2.9],[.79,-12,1.8]]){
   const i=Math.floor((n-2)*f)+1,p=ps[i],a=ps[i-1],b=ps[i+1],dx=b.x-a.x,ds=b.s-a.s,l=hypot(dx,ds)||1;
   const x=p.x-ds/l*d,s=p.s+dx/l*d;
   if(roadGap(x,s)>8&&hubGap(x,s)>32)rocks.push([x,s,scale,r.kind===1?7:4])
  }
 }
 boulderClusters(scene,rocks,ground);atlas=baseAtlas();
 moveTruck(clamp(regionSave.x||0,-LIMIT,LIMIT),clamp(regionSave.s||0,-LIMIT,LIMIT),regionSave.yaw||0);
 towing.init(regionSave.towing);refreshPath(true);
 if(!regionSave.towing){orbit=-.74;elevation=-1.48;arrivalShot=true}
 pointText(contract?'Рейс продолжен  ·  Tab  Карта':'Три тропы от гаража  ·  Tab  Карта и заказы',6)
}
function race(dt){
 physics(dt);if(!state.rollover)towing.step(dt);recovery.update(dt);timer+=dt;flashTime-=dt;
 if(arrivalShot){
  if(drag||cam!==0)arrivalShot=false;
  else if(abs(state.speed)>.05||state.gas){orbit*=exp(-dt*3.6);elevation*=exp(-dt*3.6);if(abs(orbit)<.002){arrivalShot=false;orbit=elevation=0}}
 }
 if(timer>saveAt){saveAt=timer+3;saveDrive()}
}
function hud(){
 const v=state,target=destination(),a=towing.active,h=nearestHub(v.x,v.s);
 refreshPath();localMap();
 $('difficulty').textContent=recovery.active?'Эвакуация · '+recovery.title():contract?contract.title:courses[mapIndex][0];
 $('name').textContent=recovery.active?'Застрявшая машина':target?(pin?pin.name||'Своя метка':target.type?'Заберите прицеп':target.name):dist(h)<24?h.name:'Свободная езда';
 $('task').textContent=recovery.active?'До машины · '+meters(dist(target)):pin?'Метка · '+meters(dist(pin)):contract?actionLabel()+'  ·  '+meters(dist(target)):'Tab  Карта и заказы  ·  '+rub(money);
 $('speed').textContent=pad(Math.round(abs(v.speed)*3.6));$('gear').textContent=v.speed<-.1?'R':v.low?'L':v.speed<.1?'N':'D';
 $('rev').style.width=clamp(v.rpm/4220)*100+'%';$('deep').textContent=Math.round(100*v.mud)+' см';$('depth').style.width=clamp(v.mud/.52)*100+'%';
 for(let name of ['awd','diff','low','winch'])$(name).classList.toggle('on',name==='winch'?!!v.anchor:v[name]);
 $('towName').textContent=recovery.active?recovery.kit():a?trailers[a.type]:'Без прицепа';
 $('cargoName').textContent=a?(a.cargo?goods[a.cargo][0]+' · '+goods[a.cargo][2]:'Без груза'):'T  Сцепка';
 $('awd').title='Привод: '+driveLabel[tune[0]];
 $('awd').setAttribute('aria-disabled',String(tune[0]!=='AWD'));
 $('couple').lastElementChild.textContent=a?'Отцепить':'Сцепить';
 $('transfer').lastElementChild.textContent=recovery.active?'Спасение':state.rollover||state.stuck?'Вызов спасателей':contract&&a!==needed()?'К прицепу':actionLabel();
 const ready=contract&&a===needed()&&dist(missionPoint())<=12;
 $('transfer').classList.toggle('ready',!!ready);
 $('point').hidden=!target||dist(target)<10;
 if(target){
  const heading=Math.atan2(target.x-v.x,target.s-v.s)-v.yaw-orbit,angle=Math.atan2(sin(heading),cos(heading));
  $('point').style.left=clamp(50+angle*66,6,94)+'%';$('point').style.top=(abs(angle)>1.25?45:24)+'%';
  $('meters').textContent=(abs(angle)>1.25?angle>0?'↱ ':'↰ ':'')+meters(dist(target))
 }
 if(!recovery.active&&pin&&dist(pin)<9){pin=null;refreshPath(true);pointText('Вы у отметки')}
 if(flashTime<=0){
  let msg='';
  if(state.rollover)msg='Машина опрокинулась · B спасение';
  else if(v.stuck&&!recovery.active)msg='Колёса закопались · B спасение / F лебёдка';
  else if(ready&&!recovery.active)msg=abs(v.speed)>.62?'Остановитесь · Пробел':'X  '+actionLabel()+' · '+goods[contract.cargo][0];
  else if(max(abs(v.x),abs(v.s))>1145)msg='Граница региона · Поверните обратно';
  else if(v.anchor)msg='Тяга '+Math.round(v.tension*12.67)+' кН  ·  F отцепить';
  else if(v.gas&&abs(v.speed)<1.46&&v.mud>.1)msg=tune[0]==='AWD'&&!v.awd?'Q  Полный привод':!v.diff?'E  Блокировка дифференциала':!v.low?'Удерживайте Shift для тяги':'F  Лебёдка';
  else if(!a&&towing.list.some(t=>dist(t)<8))msg='T  Сцепить прицеп';
  $('msg').hidden=!msg;$('msg').textContent=msg
 }
}
