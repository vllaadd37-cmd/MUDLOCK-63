// Browser view of simplified mesh data authored/exported in Blender.
const hwGeometry=new Map();
const hwBytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer;
function hardwareMesh(parent,asset,materials,x=0,y=0,z=0){
 const g=group(parent,x,y,z),src=recoveryBlender[asset];
 for(const [kind,d] of Object.entries(src)){
  const key=asset+'-'+kind;
  if(!hwGeometry.has(key)){
   const samples=new Int16Array(hwBytes(d.s));
   const size=samples.length/6,pos=new Float32Array(size*3),normal=new Float32Array(size*3),uv=new Float32Array(size*2);
   for(let i=0;i<size;i++){
    for(let k=0;k<3;k++){pos[i*3+k]=samples[i*6+k]/10000;normal[i*3+k]=samples[i*6+3+k]/10000}
    uv[i*2]=Math.atan2(pos[i*3+2],pos[i*3+1])/6.2831853+.5;uv[i*2+1]=pos[i*3]*2+.5;
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(pos,3));
   geo.setAttribute('normal',new T.BufferAttribute(normal,3));
   geo.setAttribute('uv',new T.BufferAttribute(uv,2));
   geo.setIndex(new T.BufferAttribute(new Uint16Array(hwBytes(d.i)),1));hwGeometry.set(key,geo);
  }
  mesh(g,hwGeometry.get(key),materials[kind]);
 }
 return g
}
function buildRecoveryWheel(parent){
 return hardwareMesh(parent,'wheel',{tyre,track:tread,hub:railMetal,nut:machined,bracket:black})
}
// Northline workshop fleet. Local +Z points toward the hitch.
// Rigid details are batched by material; suspension wheels remain independent.
function buildRecoveryTruck(parent,rail,paintBody,amber){
 const graphite=pbr(0x263035,{...rubber,roughness:.78});
 const grey=pbr(0x788085,{...steel,metalness:.53,roughness:.62});
 const white=pbr(0xe4ddca,{...paint,roughness:.48});
 const lens=pbr(0x547686,{metalness:.44,roughness:.19});
 const blackWell=pbr(0x0d1318,{roughness:.87});
 const colored=[paintBody,paintBody,paintBody];
 const built=[],doorPivots=[],marks=['MЧ-06','ATLAS-24','СЕВЕР-90'],codes=['СЛУЖБА СПАСЕНИЯ','СЕВЕРНАЯ ЭВАКУАЦИЯ','ПОЛЕВАЯ РЕМБАЗА'];
 const box=(p,w,h,d,m,x,y,z,r=.018)=>slab(p,w,h,d,m,x,y,z,r);
 function face(p,ps,m){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(ps.flat(),3));
   g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
   g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return mesh(p,g,m)
 }
 const skin=paintBody.clone();skin.side=T.DoubleSide;
 lens.side=T.DoubleSide;
 for(let i=0;i<3;i++){
  const root=group(parent),ch=group(root),cab=group(root),bed=group(root),wings=[];
  built.push(root);
  const xw=i===0?.85:i===1?.90:.95,top=i===0?1.27:i===1?1.49:1.55,
   front=i===0?-1.42:i===1?-1.66:-1.50,rear=i===0?.44:i===1?.18:.34;
  // Ladder chassis, crossmembers, diff housing, rear drop hitch.
  for(const s of [-1,1]){
   box(ch,.15,.25,4.52,rail,s*.58,-.16,.06);
   box(ch,.135,.17,.91,grey,s*.53,-.23,-.03);
  }
  for(const z of [-1.77,-.49,.65,1.94])box(ch,1.22,.14,.13,rail,0,-.25,z);
  for(const z of [-1.32,1.32]){cyl(ch,.085,1.56,rail,0,-.42,z,'x',9);cyl(ch,.145,.16,grey,0,-.42,z,'x',10)}
  cyl(ch,.10,.045,grey,0,-.09,2.25,'z',11);
  box(ch,.57,.13,.28,rail,0,-.14,2.10);
  box(ch,1.82,.198,.26,graphite,0,.022,-2.14,.043);
  box(ch,1.54,.085,.275,grey,0,-.062,-2.16,.022);
  for(const s of [-1,1]){
   ring(ch,.074,.025,amber,s*.54,-.055,-2.32,'z',12);
   box(ch,.155,.106,.025,white,s*.73,.036,-2.284);
   box(ch,.122,.079,.03,signal,s*.755,.04,2.16);
  }
  // Arched side fenders are independent of the cabin’s slab sides.
  for(const z of [-1.33,1.33])for(const s of [-1,1]){
   for(let j=0;j<9;j++){
    const a=PI*j/8,o=box(ch,.266,.072,.153,graphite,s*.895,-.32+.489*sin(a),z+.53*cos(a),.024);o.rotation.x=-a
   }
   const end=z>0?1:-1;
   box(ch,.36,.35,.052,graphite,s*.94,-.36,z+end*.47); // splash guard
  }
  box(ch,.54,.24,.63,grey,-.58,-.24,.54,.062);
  box(ch,.50,.241,.624,rail,.58,-.24,.52,.044);
  rod(ch,[.79,-.08,.46],[.82,-.08,1.0],.035,grey);
  // Cut the corners inward toward the roof and rake the windshield.
  const belt=.62,roofFront=front+(i===1?.18:.30),roofRear=rear-.13,lo=.08,shoulder=xw-.095,roofW=xw-.16;
  const frontWall=(m,z,y,w,h)=>box(cab,w,h,.064,m,0,y,z,.032);
  hardwareMesh(cab,'cab'+i,{body:paintBody,bracket:graphite,nut:grey});
  frontWall(graphite,front-.071,.365,xw*1.23,.398);
  for(let k=0;k<8;k++)box(cab,xw*1.12,.025,.026,k%3===0?grey:rail,0,.203+k*.044,front-.116);
  face(cab,[[-shoulder,belt,front],[shoulder,belt,front],[roofW,top-.08,roofFront],[-roofW,top-.08,roofFront]],graphite);
  for(const s of [-1,1]){
   face(cab,[[s*.035,belt+.054,front-.008],[s*(shoulder-.071),belt+.047,front-.008],[s*(roofW-.049),top-.125,roofFront-.022],[s*.035,top-.125,roofFront-.022]],lens);
   rod(cab,[s*.052,belt+.035,front-.033],[s*.44,belt+.151,front+.011],.018,graphite);
  }
  face(cab,[[-shoulder,.35,rear],[shoulder,.35,rear],[roofW,top-.085,roofRear],[-roofW,top-.085,roofRear]],skin);
  box(cab,roofW*2+.145,.116,roofRear-roofFront+.18,colored[i],0,top-.012,(roofRear+roofFront)/2,.049);
  hardwareMesh(cab,'light',{bracket:graphite,reflector:amber,nut:grey},0,top+.064,roofFront+.23);
  hardwareMesh(ch,'armour',{bracket:graphite,nut:grey});
  for(const s of [-1,1]){
   const x=xw*s,door=group(root,x,.0,front+.10),panelRoot=group(door,-x,0,-front-.10);
   if(s<0)doorPivots[i]=door;
   face(panelRoot,[[x,lo,front+.12],[x,lo,rear],[s*shoulder,belt,rear],[s*shoulder,belt,front]],skin);
   face(panelRoot,[[s*shoulder,belt,front],[s*shoulder,belt,rear],[s*roofW,top-.08,roofRear],[s*roofW,top-.08,roofFront]],graphite);
   face(panelRoot,[[s*(shoulder+.004),belt+.048,front+.104],[s*(shoulder+.004),belt+.048,rear-.101],[s*(roofW+.007),top-.161,roofRear-.04],[s*(roofW+.007),top-.161,roofFront+.12]],lens);
   rod(panelRoot,[s*(shoulder+.010),belt+.02,rear-.28],[s*(roofW+.012),top-.112,rear-.31],.022,rail);
   box(panelRoot,.034,.15,rear-front-.19,white,s*(xw+.003),.385,(front+rear)/2,.010);
   box(panelRoot,.043,.049,.153,graphite,s*(xw+.024),.538,rear-.314);
   rod(cab,[x,.661,front+.205],[s*1.15,.864,front+.14],.032,graphite);
   box(cab,.115,.259,.175,graphite,s*1.17,.876,front+.14,.034);
   box(cab,.11,.203,.024,lens,s*1.17,.880,front+.237,.018);
   const cx=s*(xw-.157);
   box(cab,.248,.197,.082,graphite,cx,.432,front-.073,.03);
   box(cab,.183,.095,.067,running,cx,.453,front-.124,.016);
   box(cab,.175,.038,.045,signal,cx,.365,front-.116,.013);
   bake(panelRoot);door.removeFromParent();wings.push(door);
   box(cab,.235,.093,.43,grey,s*.94,-.003,rear-.37,.02);
   box(cab,.237,.071,.42,graphite,s*.96,-.153,rear-.38,.02);
   box(cab,.138,.059,.02,amber,s*.95,.191,rear+.049,.01)
  }
  // Interior exposed when the operator opens the left door.
  box(cab,1.58,.096,Math.max(1.05,rear-front-.13),blackWell,0,.115,(front+rear)/2,.023);
  box(cab,1.46,.228,.273,graphite,0,.546,front+.23,.037);
  box(cab,.406,.113,.269,rail,-.463,.634,front+.291,.029);
  for(const s of [-1,1]){
   const x=s*.48;
   box(cab,.439,.132,.468,graphite,x,.279,rear-.53,.036);
   const cushion=box(cab,.414,.518,.128,graphite,x,.516,rear-.302,.034);cushion.rotation.x=-.14;
   box(cab,.199,.157,.128,graphite,x,.812,rear-.307,.028);
   box(cab,.061,.123,.039,amber,x+s*.212,.351,rear-.555,.011);
  }
  rod(cab,[-.447,.495,front+.231],[-.447,.662,front+.430],.024,grey);
  const controlWheel=ring(cab,.147,.024,graphite,-.447,.662,front+.430,'z',22);controlWheel.rotation.x=.64;
  rod(cab,[-.59,.66,front+.419],[-.303,.66,front+.419],.017,graphite);
  box(cab,.12,.068,.011,grey,-.467,.623,front+.352,.012);
  for(const x of [-.501,-.468,-.434])cyl(cab,.017,.007,lens,x,.641,front+.380,'z',9);
  // Different equipment silhouettes, not merely paint swaps.
  if(i===0){

   for(const s of [-1,1]){
    rod(cab,[s*.77,.15,-2.23],[s*.77,.62,-2.23],.042,grey);
    box(bed,.61,.41,.82,graphite,s*.56,.22,1.55,.058)
   }
   rod(cab,[-.77,.62,-2.23],[.77,.62,-2.23],.042,grey);
   box(bed,1.56,.120,1.24,grey,0,.026,1.24,.025);
  }else if(i===1){
   box(bed,1.82,.159,1.84,grey,0,.055,1.24,.036);
   for(let z=.42;z<2.1;z+=.15)box(bed,1.65,.018,.036,rail,0,.143,z);
   for(const s of [-1,1]){
    box(bed,.144,.247,1.80,rail,s*.88,.137,1.23);
    for(const z of [.72,1.37,1.95])box(bed,.036,.082,.132,amber,s*.952,.158,z,.008)
   }
   cyl(bed,.194,.62,grey,0,.33,.57,'x',16);
   cyl(bed,.157,.49,graphite,0,.332,.59,'x',16);
   for(const x of [-.35,.35])box(bed,.155,.38,.36,rail,x,.259,.58)
  }else{
   box(bed,1.76,.92,1.60,colored[i],0,.528,1.22,.051);
   box(bed,1.64,.177,1.68,graphite,0,1.045,1.24,.037);
   for(const s of [-1,1]){
    for(const z of [.84,1.53]){
     box(bed,.048,.654,.593,graphite,s*.887,.508,z,.025);
     box(bed,.050,.605,.535,grey,s*.916,.504,z,.022);
     for(let y=.32;y<.70;y+=.078)box(bed,.060,.019,.459,rail,s*.937,y,z,.003);
     box(bed,.046,.039,.127,machined,s*.959,.703,z+.16);
    }
    for(const z of [.53,1.96])rod(bed,[s*.72,1.03,z],[s*.72,1.23,z],.030,grey);
    rod(bed,[s*.72,1.23,.53],[s*.72,1.23,1.96],.029,grey)
   }
  }
  box(bed,1.76,.18,.11,rail,0,.012,2.14,.029);
  for(const s of [-1,1])box(bed,.26,.092,.055,red,s*.68,.055,2.21);
  const signage=canvas(256,96,(ctx,w,h)=>{
   ctx.fillStyle='#252c31';ctx.fillRect(0,0,w,h);ctx.fillStyle='#edbf5c';ctx.fillRect(5,5,246,7);
   ctx.font='bold 43px sans-serif';ctx.textAlign='center';ctx.fillText(marks[i],w/2,58);
   ctx.font='bold 12px sans-serif';ctx.fillStyle='#eee8d7';ctx.fillText(codes[i],w/2,79);
  });
  // Applied after baking: preserve label's own material / texture.
  bake(root);wings.forEach(door=>root.add(door));
  label(root,signage,.542,.204,0,.35,front-.162,PI);
  label(root,signage,.51,.19,0,.186,2.207);
  root.visible=i===1;
 }
 parent.userData.setDoor=amt=>doorPivots.forEach(d=>d.rotation.y=-clamp(amt)*1.13);
 return i=>{built.forEach((g,k)=>g.visible=k===i);skin.color.copy(paintBody.color)};
}
