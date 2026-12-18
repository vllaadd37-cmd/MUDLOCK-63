const courses=[
 ['Северный хребет',2,'Дождь · Колея, мост и глубокий брод','#566d4c'],
 ['Зимний перевал',3,'Снегопад · Крутые подъёмы и снежная колея','#98b4c4'],
 ['Золотая долина',1,'Ясно · Плавные повороты среди берёз','#c38c42'],
 ['Песчаный каньон',2,'Сухо · Рыхлый песок между отвесными скалами','#ac6542'],
 ['Туманные топи',3,'Дождь · Торфяники и затопленные низины','#41615c'],
 ['Сумеречный лес',2,'Сумерки · Извилистая дорога под кронами сосен','#4e566f'],
 ['Медный карьер',3,'Камни · Резкие повороты и уступы','#86543c'],
 ['Прибрежные дюны',1,'Ясно · Песок и пологие склоны у воды','#c1ac77'],
 ['Альпийские луга',2,'Ясно · Травянистые склоны и горные ручьи','#688652']
];
// Vehicle tuning: top speed in m/s, torque and grip multipliers, steering response.
const fleet=[
 ['Рубеж 63','Экспедиционный внедорожник',14.6,1.05,1.05,1.04],
 ['Рубеж МЧ','Спасательный внедорожник',13.5,1.13,1.12,.98],
 ['Егерь 41','Лесной патруль',12.4,1.18,1.19,1.01],
 ['Рубеж RS','Раллийный внедорожник',18.7,1.06,.96,1.18],
 ['Кряж 250','Утилитарный пикап',16,1.10,1,.98],
 ['Кряж Трофи','Туристический пикап',14.9,1.12,1.14,.97],
 ['Вектор 77','Экспедиционный фургон',13.1,1.15,1.03,.95],
 ['Бурлак 40','Бортовой грузовик',12.5,1.23,1.13,.92],
 ['Каскад 12','Автоцистерна',11.9,1.25,1.07,.89],
 ['Атлас Т','Грузовая платформа',13.8,1.20,1.10,.95],
 ['Кедр 54','Лесовоз',11.1,1.31,1.24,.86],
 ['Север 90','Мобильная мастерская',12.2,1.28,1.18,.91],
 ['Искра 14','Лёгкий переднеприводный фургон',19.2,.70,.84,1.15],
 ['Почта 21','Переднеприводный экспресс',21.1,.83,.91,1.18],
 ['Степняк 20','Заднеприводный пикап',19.3,.88,.92,1.08],
 ['Форпост 24','Заднеприводный тягач',13.4,1.25,1.04,.91],
 ['Метель 62','Вездеход с подключаемым мостом',15,1.33,1.32,1.03],
 ['Барс 29','Горный вездеход с подключаемым мостом',13,1.43,1.27,.89]
];
// Layout, curb mass (kg), spring and damping rate, tyre flotation.
const vehicleSpecs=[
 ['AWD',2060,1,1,1],['AWD',2350,1.13,.98,1.12],['AWD',2240,.98,1.05,1.21],['AWD',1710,.97,.83,.88],
 ['RWD',2140,.99,1.07,.98],['AWD',2310,1.06,1.07,1.15],['FWD',1930,1.08,.92,.92],['RWD',3390,1.56,1.38,1.04],
 ['RWD',3900,1.82,1.57,1.05],['AWD',3770,1.67,1.46,1.08],['AWD',4060,1.75,1.48,1.20],['AWD',3640,1.64,1.41,1.12],
 ['FWD',1480,.78,.84,.85],['FWD',1560,.88,.91,.91],['RWD',1780,.89,.86,.89],['RWD',3100,1.44,1.35,1.02],
 ['AWD',2390,1.09,1.18,1.39],['AWD',2680,1.21,1.22,1.34]
], chassisVariants=[6,6,4,7,2,0], driveLabel={FWD:'Передний',RWD:'Задний',AWD:'Задний ↔ полный'};
const jobs=[
 ['Разведка','Пройдите трое ворот по порядку. На сложных участках включайте полный привод и блокировку. Время не ограничено.'],
 ['Доставка груза','Остановитесь у первых ворот для погрузки, пересеките вторые и остановитесь на финише для разгрузки. Под грузом машина разгоняется медленнее.'],
 ['Срочный рейс','Пройдите маршрут до истечения времени. За каждые промежуточные ворота вы получите ещё 25 секунд.'],
 ['Открытый мир','Свободная езда по региону 2,4 × 2,4 км. Откройте карту клавишей Tab, выберите заказ и доставьте груз на прицепе.']
];
const profiles=[['Авто','Игра выбирает разрешение по мощности устройства и снижает его при падении частоты кадров.'],['Экономная','Для слабых компьютеров. Меньше деталей, без теней и зеркальных отражений.'],['Высокая','Чёткие тени, отражения в воде и высокая детализация растительности.']];
const storageKey='mudlock63.expeditions.v1';
let memory={},invitation=null;
try{memory=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
try{invitation=JSON.parse(rivalData)}catch{}
const index=(n,arr)=>Number.isInteger(n)&&arr[n]?n:0;
let mapIndex=index(invitation?.map??memory.map,courses),vehicleIndex=index(invitation?.car??memory.car,fleet),jobIndex=index(invitation?.job??memory.mode??3,jobs),quality=index(memory.quality,profiles),quiet=!!memory.quiet;
const records=memory.records||{},key=(m=mapIndex,j=jobIndex)=>m+'-'+j;
let chooser='',starting=false;
const timeText=t=>(Math.floor(t/60)+'').padStart(2,'0')+':'+String(Math.floor(t)%60).padStart(2,'0')+'.'+Math.floor(t*10)%10;
function save(){try{localStorage.setItem(storageKey,JSON.stringify({map:mapIndex,car:vehicleIndex,job:jobIndex,mode:jobIndex,records,quality,quiet}))}catch{}}
function rating(n){return [1,2,3].map(i=>'<i class="'+(i>n?'off':'')+'"></i>').join('')}
function invited(){return invitation&&mapIndex===invitation.map&&vehicleIndex===invitation.car&&jobIndex===invitation.job}
const regionKey=i=>'mudlock63.open.v2.'+i;
function loadRegion(i){try{return JSON.parse(localStorage.getItem(regionKey(i)))||{}}catch{return {}}}
function updateLobby(){
 const free=jobIndex===3,saveFile=loadRegion(mapIndex);
 document.body.classList.toggle('expedition',free);
 $('progress').title=free?'Заработано в регионе':'Выполнено заданий';
 $('progress').querySelector('svg').style.display=free?'none':'';
 if(!$('standardHelp')){const box=document.createElement('div');box.id='standardHelp';box.innerHTML=$('controls').innerHTML;$('controls').replaceChildren(box);
 $('controls').insertAdjacentHTML('beforeend','<div id="openHelp"><h2>Управление</h2>'+[
 ['Карта и контракты','Tab'],['Погрузка / выгрузка','X'],['Прицепить / отцепить','T'],['Движение','W A S D'],['Полный привод / блокировка','Q / E'],['Пониженная / ручной тормоз','Shift / Пробел'],['Лебёдка','F'],['Миссия спасателя / выезд','B → X'],['Опоры / выбор точки / захват','K / G / F'],['Камера / фары','C / L'],['Обзор / масштаб','Мышь / колесо'],['Вернуться на дорогу','Backspace'],['Пауза / звук','Esc / M']].map(a=>'<div class="line">'+a[0]+'<span>'+a[1]+'</span></div>').join('')+'</div>')}
 $('standardHelp').hidden=free;$('openHelp').hidden=!free;
 $('mapName').textContent=courses[mapIndex][0];$('grade').innerHTML=rating(courses[mapIndex][1]);
 $('carName').textContent=fleet[vehicleIndex][0];$('jobName').textContent=jobs[jobIndex][0];
 $('bestTime').textContent=free?'5,76 км²':records[key()]?timeText(records[key()]):'';
 $('completed').textContent=free?(saveFile.money||0).toLocaleString('ru-RU')+' ₽':Object.keys(records).length+' / 27';
 $('quality').textContent='Графика · '+profiles[quality][0];
 $('sound').classList.toggle('off',quiet);
 $('edition').textContent=invited()&&invitation.s?.[2]?'Вызов · '+timeText(invitation.s[2]):'Внедорожная экспедиция · ДИНАМИКА СПАСЕНИЯ';
}
const miniRoutes=(()=>{
 const smooth=(a,b,v)=>{let t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
 const roadBends=[
 [[2,21,3.8],[21,46,-7.7],[47,65,6.1],[83,111,-8.5],[112,144,10],[144,163,-2.5]],
 [[5,22,-5.4],[22,44,9.2],[45,63,-6.8],[84,105,9.7],[106,123,-5.9],[124,144,-6.3],[144,166,7.4]],
 [[5,24,6.5],[24,43,-5.7],[44,64,4.2],[84,102,-8.8],[105,125,-2.6],[126,149,10.2],[149,166,-5.9]],
 [[5,24,-5.8],[25,40,-1.9],[42,63,13.6],[84,109,-15.4],[111,138,10.5],[140,158,-3.4]],
 [[5,17,4.3],[18,34,-7.9],[34,49,4.2],[49,63,-3.3],[84,99,6.1],[99,118,-6.4],[118,138,5.7],[142,165,-5.2]],
 [[5,19,-4.9],[20,34,8.7],[35,52,1.9],[53,63,-4.2],[84,103,-7.3],[104,117,5.8],[118,137,4.9],[139,165,-9.6]],
 [[5,25,2.2],[26,43,5.9],[43,63,-14.6],[84,109,15],[110,135,-14.4],[137,163,12]],
 [[5,26,6.2],[27,46,3.6],[46,63,-5.2],[84,112,-12.9],[115,140,6.7],[140,165,4.8]],
 [[5,18,-4.3],[19,42,-3.6],[43,63,12.1],[84,105,1.9],[105,128,-11.3],[128,145,10.5],[146,167,-5.5]]
];
function road(s,index=mapIndex){
 const bends=roadBends[index]??roadBends[0];
 let x=0;
 for(const [from,to,shift] of bends)x+=shift*smooth(from,to,s);
 return x
}

 return road
})();
const trophyForks=[[8,36,9.0],[103,148,-10.5]];
function forkShift(s,i,id=mapIndex){
 const [a,b,d]=trophyForks[i];if(s<=a||s>=b)return 0;
 const t=(s-a)/(b-a),sn=Math.sin(Math.PI*t);
 return d*sn*(.56+.44*sn)*(id%3===1?-1:1);
}
function mapArt(c,id){
 const g=c.getContext('2d'),W=c.width=720,H=c.height=206;
 let seed=1421+id*157;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const {sin,cos,abs,floor}=Math,route=x=>H*.5+miniRoutes((x-54)/3.94,id)*6.2;
 g.fillStyle=courses[id][3];g.fillRect(0,0,W,H);
 const data=g.getImageData(0,0,W,H),p=data.data;
 for(let x=0;x<W;x++){
  const center=route(x),stream=337+25*sin(x*.019);
  for(let y=0;y<H;y++){
   const a=x*.013+id*.41,b=y*.024-id,dx=abs(y-center);
   const h=sin(a+b*.4)+cos(b-a*.6)*.91+sin(3.02*a+sin(b)*2)*.37+sin(b*2.5+a*2)*.27+sin(8*a-b*4)*.075+sin(14*a+b*7)*.036+dx*.017;
   const k=(x+y*W)*4,t=h*3.75,f=1.08-h*.078+(rand()-.5)*.13+(t-floor(t)<.14?.16:0);
   const river=abs(x-stream-18*sin(b*1.3)-7*cos(b*2.7))<10+7*cos(b)||(id===7&&y>155+18*sin(.02*x)+13*cos(.06*x));
   for(let z=0;z<3;z++)p[k+z]=(river?[47,109,129][z]:p[k+z])*f;
  }
 }
 g.putImageData(data,0,0);g.lineWidth=1;g.strokeStyle='#ffffff28';
 for(let i=0;i<W;i+=52){g.beginPath();g.moveTo(i,0);g.lineTo(i,H);g.moveTo(0,i);g.lineTo(W,i);g.stroke()}
 for(let i=0;i<1450;i++){let x=rand()*W,y=rand()*H;if(abs(y-route(x))<16||id===3||id===6||id===7)continue;g.fillStyle='#101f1d39';g.beginPath();g.arc(x,y,1+rand()*4,0,7);g.fill()}
 g.lineJoin='round';g.lineCap='round';
 for(let i=0;i<trophyForks.length;i++){
  const [a,b]=trophyForks[i];g.beginPath();for(let s=a;s<=b;s++){const x=54+s*3.94;g.lineTo(x,route(x)+forkShift(s,i,id)*6.2)}
  g.strokeStyle='#23211c';g.lineWidth=7;g.stroke();g.strokeStyle='#dfc68d';g.lineWidth=3;g.stroke();
 }
 g.beginPath();
 for(let s=0;s<=154;s++){let x=54+s*3.94;g.lineTo(x,route(x))}
 for(let [w,col] of [[12,'#191e24d9'],[6,'#ffbd3b']]){g.lineWidth=w;g.strokeStyle=col;g.stroke()}
 for(let s of [0,42,94,154]){let x=54+s*3.94;g.save();g.translate(x,route(x));g.rotate(.7854);g.fillStyle=s===154?'#ffb526':'#fff7df';g.strokeStyle='#162023';g.lineWidth=5;g.fillRect(-10,-10,20,20);g.strokeRect(-10,-10,20,20);g.restore()}
}
const thumbnails=["data:image/webp;base64,{{assets/car-00.webp}}", "data:image/webp;base64,{{assets/car-01.webp}}", "data:image/webp;base64,{{assets/car-02.webp}}", "data:image/webp;base64,{{assets/car-03.webp}}", "data:image/webp;base64,{{assets/car-04.webp}}", "data:image/webp;base64,{{assets/car-05.webp}}", "data:image/webp;base64,{{assets/car-06.webp}}", "data:image/webp;base64,{{assets/car-07.webp}}", "data:image/webp;base64,{{assets/car-08.webp}}", "data:image/webp;base64,{{assets/car-09.webp}}", "data:image/webp;base64,{{assets/car-10.webp}}", "data:image/webp;base64,{{assets/car-11.webp}}"];
function closePick(){chooser='';$('picker').hidden=true;$('menu').inert=$('chrome').inert=false}
function openPick(type){
 chooser=type;$('picker').className='full '+type;$('picker').hidden=false;$('menu').inert=$('chrome').inert=true;
 const [title,label,items,selected]={maps:['Выберите карту',jobIndex===3?'9 регионов · 5,76 км² каждый':'9 маршрутов',courses,mapIndex],garage:['Гараж',fleet.length+' машин',fleet,vehicleIndex],jobs:['Режим игры',courses[mapIndex][0],jobs,jobIndex],perf:['Графика','Параметры игры',profiles,quality]}[type];
 $('pickTitle').textContent=title;$('pickLabel').textContent=label;$('cards').replaceChildren();
 function describe(i){
  const [name,kind,speed,power,grip,handling]=items[i];
  const stat=(label,n)=>'<span class="stat">'+label+' <i style="--stat:'+Math.min(100,Math.round(n))+'%"></i></span>';
  $('details').innerHTML=type==='garage'?'<b>'+kind+'</b><span>'+driveLabel[vehicleSpecs[i][0]]+' · '+vehicleSpecs[i][1]+' кг</span>'+stat('Скорость',speed*5.3)+stat('Тяга',(power-.7)*158)+stat('Сцепление',(grip-.66)*165)+stat('Манёвренность',(handling-.59)*165):
  type==='maps'?'<b>'+['','Лёгкий','Средний','Сложный'][kind]+'</b><span>'+speed+'</span><span>'+(jobIndex===3?'Выполнено заказов · '+(loadRegion(i).count||0):'Выполнено заданий · '+jobs.filter((j,k)=>records[key(i,k)]).length+' / 3')+'</span>':
  type==='jobs'?'Выбрана машина · '+fleet[vehicleIndex][0]:'Изменения применятся при выезде.';
 }
 items.forEach(([name,kind],i)=>{
  const el=document.createElement('button');el.className='item'+(i===selected?' selected':'');el.setAttribute('aria-pressed',i===selected);
  const num='<span class="num">'+String(i+1).padStart(2,'0')+'</span>',check=i===selected?'<span class="tick">✓</span>':'';
  el.innerHTML=type==='maps'?num+check+'<canvas></canvas><strong>'+name+'<span class="rating">'+rating(kind)+'</span></strong>':
   type==='garage'?num+check+'<img alt="" src="'+(thumbnails[i]||thumbnails[chassisVariants[i-12]])+'" style="'+(i>=12?'filter:hue-rotate('+((i-10)*47)+'deg)':'')+'"><strong>'+name+'</strong>':
   '<small>'+(i===selected?'✓ Выбрано':type==='jobs'&&i===3?'Мир':'0'+(i+1))+'</small><strong>'+name+'</strong><p>'+kind+'</p>'+(type==='jobs'?'<div class="record">'+(i===3?'9 баз · 3 прицепа':records[key(mapIndex,i)]?'Рекорд · '+timeText(records[key(mapIndex,i)]):'Ещё не пройдено')+'</div>':'');
  if(type==='maps')(jobIndex===3?regionalPreview:mapArt)(el.querySelector('canvas'),i);
  el.onpointerenter=el.onfocus=()=>describe(i);
  el.onclick=()=>{if(type==='maps')mapIndex=i;else if(type==='garage')vehicleIndex=i;else if(type==='jobs')jobIndex=i;else quality=i;save();updateLobby();closePick()};
  if(type==='jobs'&&i===3)$('cards').prepend(el);else $('cards').append(el)
 });describe(selected);$('picker').scrollTop=0;
}
for(let id of ['maps','garage','jobs','perf'])$(id).onclick=()=>openPick(id);
$('cancel').onclick=closePick;
$('fs').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
$('sound').onclick=()=>{quiet=!quiet;save();updateLobby()};
function controls(){ $('modal').hidden=!$('modal').hidden;$('menu').inert=$('chrome').inert=!$('modal').hidden;$('home').hidden=true;$('back').textContent='Назад   [H]';$('caption').textContent='MUDLOCK 63'}
$('helpBtn').onclick=$('back').onclick=controls;
$('home').onclick=()=>{save();location.reload()};
window.addEventListener('keydown',e=>{
 if(starting||e.repeat)return;
 let k=e.code;
 if(chooser){if(k==='Escape')closePick();return}
 if(k==='KeyH'||!$('modal').hidden&&['Escape','Enter'].includes(k)){e.preventDefault();controls();return}
 if(!$('modal').hidden)return;
 if(k==='KeyM')$('sound').click();
 if(k==='Enter'||k==='Space'){if(e.target instanceof Element&&e.target.matches('button:focus-visible'))return;e.preventDefault();launch()}
});
function distress(){
 let c=document.createElement('canvas');c.width=c.height=256;let g=c.getContext('2d');g.fillRect(0,0,256,256);g.globalCompositeOperation='destination-out';
 for(let i=0;i<3200;i++){g.globalAlpha=.15+Math.random()*.8;g.fillRect(Math.random()*256,Math.random()*256,Math.random()*2.8,.15+Math.random()*1.9)}
 document.querySelector('h1').style.maskImage='url('+c.toDataURL()+')'
}
distress();updateLobby();$('start').onclick=launch;
async function launch(){
 if(starting)return;starting=true;save();
 $('loading').hidden=false;$('loading').innerHTML='<div><b>'+courses[mapIndex][0]+'</b><i></i>'+fleet[vehicleIndex][0]+' &nbsp; / &nbsp; '+jobs[jobIndex][0]+'<br>'+jobs[jobIndex][1]+'</div>';
 $('progress').hidden=true;$('home').hidden=false;
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 try{await boot()}catch(err){fail(err);console.error(err)}
}
