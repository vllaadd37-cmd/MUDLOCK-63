const freeRoamHubs = [];

function buildHubs() {
 if (freeRoamHubs.length) return;
 const {PI} = Math;
 const palette = {
  garage: ['#eeb85c', 'РЕМОНТ И СНАБЖЕНИЕ', 0x876541],
  lumber: ['#e7a85e', 'ЗАГОТОВКА ЛЕСА', 0x744c33],
  quarry: ['#f8c966', 'ДОБЫЧА КАМНЯ', 0xa08768],
  fuel: ['#e78b65', 'ЗАПРАВКА', 0x7f4c3f],
  port: ['#72c1ba', 'ПЕРЕВАЛКА ГРУЗОВ', 0x4d6d6f],
  town: ['#eab47b', 'СЛУЖЕБНЫЙ ПОСЁЛОК', 0x84523b],
  factory: ['#f3aa61', 'ПРОМЫШЛЕННАЯ ЗОНА', 0x6e5149],
  farm: ['#dfc575', 'ЗЕРНОВОЕ ХРАНИЛИЩЕ', 0x816750],
  camp: ['#95b58d', 'ПОЛЕВАЯ СТАНЦИЯ', 0x5d694b]
 };
 const unitBox = new T.BoxGeometry(1,1,1);
 const unitDrum = new T.CylinderGeometry(1,1,1,16);
 const unitTaper = new T.CylinderGeometry(.24,1,1,16);
 const unitRock = new T.IcosahedronGeometry(1,0);
 const unitPlane = new T.PlaneGeometry(1,1);
 const plate = pbr(0xffffff,{...steel, metalness:.16, roughness:.88, normalScale:new T.Vector2(.16,.16)});
 const timberMat = pbr(0xffffff,{...bark, roughness:.99, normalScale:new T.Vector2(.28,.28)});
 const solid = pbr(0xffffff,{roughness:.91});
 const glassMat = pbr(0x779493,{roughness:.35, metalness:.26, emissive:0x433019, emissiveIntensity:.1});
 const lampMat = flat(0xffdb94,{toneMapped:false});
 const shadeMat = flat(0x211b14);
 const outlineMat = flat(0xfabb59,{toneMapped:false});
 const polesMat = pbr(0xffffff,{metalness:.16, roughness:.82});
 const brown = 0x8c6750, rust = 0x82503a, black = 0x342f29, roof = 0x5a5149;
 const concrete = 0x888176, pale = 0xab9576, amber = 0xd7983f;
 const boards = sites.map(site => {
  const [accent, category] = palette[site.kind];
  return tex(canvas(768,196,(g,w,h) => {
   g.fillStyle='#242421';
   g.fillRect(0,0,w,h);
   g.strokeStyle=accent;
   g.lineWidth=6;
   g.strokeRect(10,10,w-20,h-20);
   g.fillStyle='#39352e';
   g.fillRect(15,132,w-30,48);
   g.fillStyle=accent;
   g.fillRect(31,31,11,86);
   g.fillRect(w-42,31,11,86);
   g.fillStyle='#f2e5cb';
   g.textAlign='center';
   g.textBaseline='middle';
   g.font='900 74px Arial, sans-serif';
   g.fillText(site.name.toUpperCase(),w/2,75,w-112);
   g.fillStyle=accent;
   g.font='700 28px Arial, sans-serif';
   g.fillText(category,w/2,157,w-80);
   for (let i=0;i<340;i++) {
    g.fillStyle=i%4 ? 'rgba(130,105,77,.16)' : 'rgba(26,18,11,.27)';
    g.fillRect((i*379+67)%w,(i*137+41)%h,1+(i*17)%5,1);
   }
  }),true,false);
 });

 for (const [index,site] of sites.entries()) {
  const [accent,,wall] = palette[site.kind];
  const baseY=ground(site.x,site.s), root=group(scene,site.x,baseY,-site.s);
  const batches=new Map();
  const height=(x,z) => ground(site.x+x,site.s-z)-baseY;
  function put(geometry,material,x,y,z,w,h,d,color,rx=0,ry=0,rz=0) {
   if (!batches.has(geometry)) batches.set(geometry,new Map());
   const sets=batches.get(geometry);
   if (!sets.has(material)) sets.set(material,[]);
   sets.get(material).push([x,y,z,w,h,d,rx,ry,rz,color]);
  }
  const box=(x,y,z,w,h,d,color,material=solid,rx=0,ry=0,rz=0) =>
   put(unitBox,material,x,y,z,w,h,d,color,rx,ry,rz);
  const drum=(x,y,z,r,h,color,material=plate,rx=0,rz=0) =>
   put(unitDrum,material,x,y,z,r,h,r,color,rx,0,rz);
  const cone=(x,y,z,r,h,color,rx=0,rz=0) =>
   put(unitTaper,plate,x,y,z,r,h,r,color,rx,0,rz);
  function beam(ax,ay,az,bx,by,bz,r,color) {
   const v=new T.Vector3(bx-ax,by-ay,bz-az);
   const length=v.length();
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
   const angle=new T.Euler().setFromQuaternion(q);
   box((ax+bx)/2,(ay+by)/2,(az+bz)/2,r,length,r,color,polesMat,angle.x,angle.y,angle.z);
  }
  function block(x,z,r) {
   staticObstacles.push({x:site.x+x,s:site.s-z,r});
  }
  function bollard(x,z,top=1.05) {
   const y=height(x,z);
   box(x,y+.07,z,.53,.14,.53,concrete);
   drum(x,y+.14+top/2,z,.14,top,amber);
   drum(x,y+.15+top*.56,z,.152,.24,black);
  }
  function lantern(x,z,h) {
   const y=height(x,z);
   drum(x,y+h/2,z,.11,h,black);
   beam(x,y+h,z,x+.63,y+h+.15,z,.11,black);
   box(x+.68,y+h+.13,z,.45,.15,.33,black);
   box(x+.68,y+h+.045,z,.36,.025,.24,undefined,lampMat);
   drum(x,y+.19,z,.22,.38,concrete);
  }
  function pallet(x,z,levels=2,color=brown) {
   const y=height(x,z);
   const w=1.34,d=1.06;
   for (let j=0;j<levels;j++) {
    const rise=y+.12+j*.69;
    box(x,rise,z,w+.16,.14,d+.12,0xa17a52,timberMat);
    box(x,rise+.33,z,w,.54,d,color,timberMat);
    for (const dz of [-.39,.39]) box(x+.017,rise+.33,z+dz,w+.05,.58,.082,pale,timberMat);
    box(x+w/2+.036,rise+.37,z,.048,.31,.063,black,solid,.52);
   }
   block(x,z,.59);
  }
  function office(x,z,w,d,h,materialColor,{doors=1,windows=2,brick=false}={}) {
   const y=height(x,z),front=x+w/2+.04;
   box(x,y+.13,z,w+.24,.35,d+.27,concrete);
   box(x,y+h/2+.2,z,w,h,d,materialColor,brick?solid:plate);
   box(x,y+.42,z,w+.065,.47,d+.071,0x534b41,solid);
   for (const side of [-1,1]) {
    box(x+side*w*.255,y+h+.61,z,w*.535,.15,d+.57,roof,plate,0,0,side*-.26);
    box(x+side*(w/2+.09),y+h+.27,z,.13,.15,d+.65,0x423d37);
    box(x+side*(w/2+.045),y+h*.65,z-d/2-.032,.11,h*.87,.084,0x675b4f,plate);
   }
   box(x,y+h+.982,z,.23,.13,d+.61,0x63574c,plate);
   for (const end of [-1,1]) {
    for (let j=1;j<Math.round(w/.47);j++) {
     box(x-w/2+j*.47,y+h*.56,z+end*(d/2+.022),.046,h*.88,.065,0x6d5748,plate);
    }
    const roofEnd=z+end*(d/2+.036);
    for (let j=-6;j<=6;j++) {
     const run=w*(j/13);
     const rise=.65*(1-Math.abs(j)/7);
     box(x+run,y+h+.21+rise/2,roofEnd,w/13+.012,rise,.062,materialColor,plate);
    }
   }
   for (let j=0;j<doors;j++) {
    const doorZ=z+(j-(doors-1)/2)*2.81;
    const doorW=doors>1?2.42:1.88, doorH=doors>1?Math.min(h-.52,2.77):2.02;
    box(front,y+.2+doorH/2,doorZ,.13,doorH+.15,doorW+.19,black);
    box(front+.09,y+.2+doorH/2,doorZ,.058,doorH,doorW,0x5a5e56,plate);
    for (let i=1;i<Math.round(doorH/.18);i++) {
     box(front+.129,y+.19+i*.18,doorZ,.025,.026,doorW,0x353a34);
    }
    box(front+.1,y+.22,doorZ,.53,.22,doorW+.28,concrete);
    box(front+.13,y+doorH+.4,doorZ,.28,.13,.59,black);
    box(front+.21,y+doorH+.34,doorZ,.18,.03,.45,undefined,lampMat);
   }
   for (let j=0;j<windows;j++) {
    const windowZ=z+(j%2?1:-1)*(d/2-1.0-Math.floor(j/2)*1.29);
    box(front,y+h*.59,windowZ,.14,.97,1.11,black);
    box(front+.076,y+h*.59,windowZ,.04,.78,.91,undefined,glassMat);
    box(front+.112,y+h*.59,windowZ,.05,.81,.08,pale);
    box(front+.112,y+h*.59,windowZ,.05,.075,.92,pale);
    box(front+.133,y+h*.59-.49,windowZ,.23,.082,1.17,concrete);
   }
   for (let row=-1;row<=1;row++) {
    for (const shift of [-1,1]) block(x+shift*(w/2-1.13),z+row*(d/2-1.26),1.19);
   }
  }
  function tank(x,z,r=1.36,len=4.5,color=0xb7ab94) {
   const y=height(x,z),middle=y+r+.44;
   for (const end of [-1,1]) {
    box(x,y+.22,z+end*(len*.32),r*1.8,.44,.69,concrete);
    cone(x,middle,z+end*(len/2+.23),r,.47,color,end*PI/2);
   }
   drum(x,middle,z,r,len,color,plate,PI/2);
   for (const end of [-1,1]) drum(x,middle,z+end*(len*.22),r+.038,.13,black,plate,PI/2);
   drum(x,middle+r+.14,z,.43,.28,black);
   drum(x,middle+r+.31,z,.47,.11,amber);
   for (const dz of [-len*.3,0,len*.3]) block(x,z+dz,r*.79);
  }
  function tankTower(x,z,r,h,color) {
   const y=height(x,z);
   box(x,y+.15,z,r*2.16,.30,r*2.16,concrete);
   drum(x,y+.31+h/2,z,r,h,color);
   cone(x,y+.31+h+.53,z,r,1.08,color);
   for (let i=1;i<4;i++) drum(x,y+.31+h*i/4,z,r+.035,.11,roof);
   for (const dz of [-.29,.29]) beam(x+r+.08,y,z+dz,x+r+.08,y+h+.84,z+dz,.073,black);
   for (let i=1;i<h/.3;i++) beam(x+r+.087,y+i*.3,z-.29,x+r+.087,y+i*.3,z+.29,.054,pale);
   block(x,z,r*.91);
  }
  function tower(x,z,h,arm) {
   const y=height(x,z);
   const a=.82, top=y+h;
   for (const dx of [-a,a]) for (const dz of [-a,a]) {
    box(x+dx,y+.18,z+dz,.56,.36,.56,concrete);
    beam(x+dx,y+.22,z+dz,x+dx,top,z+dz,.155,amber);
   }
   for (let i=0;i<h-1;i+=1.4) {
    for (const dx of [-a,a]) {
     beam(x+dx,y+i,z-a,x+dx,y+i+1.4,z+a,.081,amber);
     beam(x-a,y+i,z+dx,x+a,y+i+1.4,z+dx,.081,amber);
     beam(x+dx,y+i+1.4,z-a,x+dx,y+i+1.4,z+a,.087,roof);
    }
   }
   box(x,top,z,2.24,.28,2.18,black);
   if (arm) {
    const tip=x+arm;
    for (const dz of [-.47,.47]) {
     beam(x-1.8,top+1.28,z+dz,tip,top+1.28,z+dz,.154,amber);
     beam(x-1.8,top+.33,z+dz,tip,top+.33,z+dz,.141,amber);
     for (let i=-1.8;i<arm-1.1;i+=1.2) {
      beam(x+i,top+.33,z+dz,x+i+1.2,top+1.28,z+dz,.086,amber);
     }
    }
    box(x-1.1,top+.02,z,1.4,.83,1.34,concrete);
    beam(tip-.4,top+.4,z,tip-.4,top-2.93,z,.042,black);
    box(tip-.4,top-2.9,z,.33,.31,.28,amber);
   } else {
    box(x,top+.66,z,2.06,1.31,2.14,wall,plate);
    box(x+1.043,top+.9,z,.041,.46,1.62,undefined,glassMat);
    box(x,top+1.4,z,2.32,.19,2.36,roof,plate);
   }
   block(x,z,1.08);
  }
  function logs(x,z) {
   const y=height(x,z);
   for (let row=0;row<3;row++) {
    for (let j=0;j<4-row;j++) {
     const pos=x+(j-1.5+row*.5)*.71, rise=y+.43+row*.61, length=3.4+((j+row)%3)*.26;
     drum(pos,rise,z,.358,length,0xab8360,timberMat,PI/2);
     for (const side of [-1,1]) {
      const end=z+side*(length/2+.016);
      drum(pos,rise,end,.316,.036,0xad794b,solid,PI/2);
      drum(pos,rise,end+side*.021,.221,.019,0x9d673d,solid,PI/2);
      drum(pos,rise,end+side*.034,.122,.014,0xba8956,solid,PI/2);
     }
    }
   }
   block(x,z-.9,1.16);
   block(x,z+.9,1.16);
  }
  function container(x,z,color,level=0) {
   const y=height(x,z)+level*2.47;
   box(x,y+1.2,z,2.38,2.37,5.41,color,plate);
   for (const side of [-1,1]) {
    for (const lift of [.095,2.36]) box(x+side*1.203,y+lift,z,.14,.16,5.55,roof,plate);
    for (let j=0;j<=14;j++) box(x+side*1.194,y+1.22,z-2.64+j*.376,.12,2.24,.14,color,plate);
    for (const end of [-1,1]) box(x+side*1.164,y+1.19,z+end*2.71,.18,2.39,.18,roof,plate);
    box(x+side*.56,y+1.21,z+2.72,.019,2.06,.094,black,solid);
   }
   box(x,y+.31,z+2.746,2.14,.10,.047,roof,plate);
   if (!level) for (const dz of [-1.75,0,1.75]) block(x,z+dz,1.12);
  }
  function rubble(x,z) {
   const y=height(x,z);
   for (let i=0;i<22;i++) {
    const a=i*2.39996,r=2.12*Math.sqrt(i/22),w=.57+(i*17%19)/28;
    put(unitRock,solid,x+Math.cos(a)*r,y+w*(1.2-r*.38),z+Math.sin(a)*r,w,w*.7,w*.83,
     [0x958775,0x887c69,0xa1947c,0x70695e][i%4],i*.21,i*.43,i*.57);
   }
   block(x,z,1.66);
  }
  function barrels(x,z,color) {
   for (let i=0;i<3;i++) {
    const bx=x+(i-1)*.71,bz=z+(i%2)*.42,y=height(bx,bz);
    drum(bx,y+.46,bz,.325,.91,color);
    for (const lift of [.14,.73,.895]) drum(bx,y+lift,bz,.341,.052,black);
   }
   block(x,z,.82);
  }
  function fence(x,z0,z1) {
   for (let z=z0;z<=z1;z+=1.75) {
    const y=height(x,z);
    box(x,y+.75,z,.125,1.52,.125,black,plate);
    if (z+1.75<=z1) for (const lift of [.51,1.24]) box(x,y+lift,z+.875,.07,.092,1.8,0x6c6455,plate);
   }
  }
  function flag(x,z,h) {
   const y=height(x,z);
   drum(x,y+h/2,z,.073,h,black);
   for (let j=0;j<7;j++) {
    const a=j*.66,b=a+.66;
    const ax=x+j*.31,bx=x+(j+1)*.31;
    const az=z+Math.sin(a)*.15,bz=z+Math.sin(b)*.15;
    const rotation=-Math.atan2(bz-az,bx-ax);
    box((ax+bx)/2,y+h-.62-j*.052,(az+bz)/2,Math.hypot(bx-ax,bz-az)+.025,.97,.022,accent,solid,0,rotation);
    box((ax+bx)/2,y+h-.85-j*.052,(az+bz)/2,Math.hypot(bx-ax,bz-az)+.027,.18,.026,black,solid,0,rotation);
   }
  }

  let signZ=0, signX=-16.28, signY=4.0;
  switch (site.kind) {
   case 'garage':
    office(-20.5,0,7.1,12.6,4.5,wall,{doors:2});
    signY=4.42;
    pallet(-17.4,8.3,2,0x997258);
    barrels(-18.7,-8.4,0x975b38);
    box(-20,5.86,-3.1,2.5,.12,3.18,black,plate,0,0,-.26);
    flag(-17.1,-8.1,5.55);
    break;
   case 'lumber':
    office(-21.1,-3,6.1,8.3,3.94,wall,{doors:1});
    signX=-17.83; signZ=-3; signY=3.56;
    logs(-19.5,4.5);
    logs(-21.7,8.3);
    pallet(-16.7,7.9,2);
    break;
   case 'quarry':
    office(-21.6,-1.15,5.5,8.1,3.32,wall);
    signX=-18.57; signZ=-1.15; signY=3.21;
    tower(-22.8,6.1,7.4,6.4);
    rubble(-19.2,9.2);
    rubble(-22.3,-7.8);
    break;
   case 'fuel':
    office(-19.5,-4.2,5.45,7.3,3.28,wall);
    signX=-16.57; signZ=-4.2; signY=3.3;
    tank(-22.3,4.65,1.48,5.42,0x9b694b);
    tank(-18.8,5.79,1.14,3.94,0xb0a38c);
    barrels(-16.7,8.8,0x894936);
    break;
   case 'port':
    office(-20.5,-5.5,5.5,5.5,3.28,wall,{doors:0,windows:2});
    signX=-17.5; signZ=-5.5; signY=3.26;
    tower(-22.6,2.35,8.2,8.75);
    container(-18.7,6.2,0x42666a);
    container(-18.7,6.2,0x945541,1);
    container(-22.7,8.8,0x8c764d);
    break;
   case 'town':
    office(-20.9,-4.1,6.4,8.0,3.8,wall,{brick:true});
    signX=-17.39; signZ=-4.1; signY=3.65;
    office(-21.4,5.0,5.38,6.04,3.02,0x8b7860,{doors:1});
    pallet(-17.25,7.6,1,0x9a7350);
    box(-18.07,2.18,-4.11,.96,.12,2.4,0x675749,plate,0,0,-.1);
    break;
   case 'factory':
    office(-21.0,.69,6.4,10.1,5.31,wall,{doors:2,brick:true});
    signX=-17.55; signZ=.69; signY=4.46;
    for (const [z,h] of [[-6.4,10.6],[-8.3,8.3]]) {
     const x=-23.4,y=height(x,z);
     drum(x,y+h/2,z,.57,h,rust);
     drum(x,y+h,z,.65,.27,black);
     drum(x,y+h-1.24,z,.598,.85,0xa29483);
     block(x,z,.54);
    }
    pallet(-18.2,8.6,2,0x937d60);
    pallet(-21.2,8.6,3,0x82715b);
    break;
   case 'farm':
    office(-20.7,-4.6,6.0,7.3,4.08,wall,{doors:1});
    signX=-17.48; signZ=-4.6; signY=3.83;
    tankTower(-21.4,4.1,1.77,5.96,0x9e9078);
    tankTower(-21.4,8.25,1.77,5.03,0xa38c70);
    beam(-21.4,6.78,4.1,-22.75,7.2,8.19,.24,roof);
    for (const [x,z] of [[-17.7,5],[-17.9,7.1],[-18.2,8.6]]) {
     drum(x,height(x,z)+.52,z,.56,.96,0xb49b63,timberMat,PI/2);
     block(x,z,.55);
    }
    break;
   case 'camp':
    office(-20.5,-.6,5.35,7.3,3.34,wall,{doors:1});
    signX=-17.59; signZ=-.6; signY=3.32;
    tower(-21.9,-7.1,6.03,0);
    office(-21.1,6.75,4.48,3.92,2.6,0x78694b,{doors:0,windows:2});
    barrels(-17.7,7.8,0x7c8060);
    flag(-16.4,-7.3,5.3);
    break;
  }

  fence(-24.7,-9.7,9.7);
  lantern(-15.95,-9.02,4.9);
  lantern(-15.95,9.14,4.9);
  for (const z of [-7.65,7.65]) {
   bollard(-15.86,z,.79);
   block(-15.86,z,.2);
  }
  const banner=mesh(root,new T.PlaneGeometry(5.66,1.445),
   flat(0xffffff,{map:boards[index],toneMapped:false}),signX,height(signX,signZ)+signY,signZ,false);
  banner.rotation.y=PI/2;
  box(signX-.078,banner.position.y,signZ,.106,1.58,5.78,black);

  const smallSign=mesh(root,new T.PlaneGeometry(3.14,.801),
   flat(0xffffff,{map:boards[index],toneMapped:false}),-15.89,height(-15.89,-5.82)+1.48,-5.82,false);
  smallSign.rotation.y=PI*.28;
  box(-15.95,smallSign.position.y,-5.87,3.23,.88,.077,black,solid,0,smallSign.rotation.y);
  const signBase=height(-15.96,-5.82);
  drum(-16.5,signBase+.57,-5.38,.063,1.34,black);
  drum(-15.3,signBase+.57,-6.26,.063,1.34,black);

  const zoneLight=flat(accent,{toneMapped:false,transparent:true,opacity:.44,depthWrite:false});
  function paintedLine(x,z,w,d,material,radians=0,raise=.042) {
   put(unitPlane,material,x,height(x,z)+raise,z,w,d,1,undefined,-PI/2,0,radians);
  }
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
   const x=sx*4.75,z=sz*6.18;
   paintedLine(x,z-sz*.94,.29,2.16,outlineMat);
   paintedLine(x-sx*.94,z,2.16,.28,outlineMat);
   paintedLine(x-sx*.33,z-sz*1.17,.12,1.28,zoneLight,0,.052);
   paintedLine(x-sx*1.22,z-sz*.32,1.23,.1,zoneLight,0,.052);
   for (let j=0;j<5;j++) {
    const offset=j*.43;
    paintedLine(x-sx*(.43+offset),z-sz*.43,.28,.48,j%2?shadeMat:outlineMat,-.58);
   }
  }
  const guide=tex(canvas(384,256,(g,w,h) => {
   g.fillStyle='#edb455';
   g.textAlign='center';
   g.font='900 86px Arial, sans-serif';
   g.fillText('ГРУЗ',w/2,151);
   g.beginPath();
   g.moveTo(w/2,19);
   g.lineTo(w/2-45,62);
   g.lineTo(w/2+45,62);
   g.closePath();g.fill();
   for (let i=0;i<455;i++) {
    g.globalCompositeOperation='destination-out';
    g.globalAlpha=.19;
    g.fillRect((i*137+9)%w,(i*91+3)%h,(i%4)+1,2);
   }
  }),true,false);
  paintedLine(0,4.46,2.72,1.81,flat(0xffffff,{map:guide,transparent:true,alphaTest:.09,
   depthWrite:false,toneMapped:false}));
  for (const [geometry,sets] of batches) for (const [material,list] of sets) {
   instances(root,geometry,material,list,geometry!==unitPlane && material!==lampMat);
  }
  freeRoamHubs.push({root,site,zoneLight});
 }
}

function updateHubs(target) {
 for (const {root,site,zoneLight} of freeRoamHubs) {
  const dx=site.x-state.x, ds=site.s-state.s;
  root.visible=dx*dx+ds*ds<225*225;
  if (root.visible) {
   const selected=site===target || target?.x===site.x && target?.s===site.s;
   zoneLight.opacity=selected?.76+.23*Math.sin(clock.value*4.2):.42;
   zoneLight.color.set(selected?0xffd77a:0xb99157);
  }
 }
}
