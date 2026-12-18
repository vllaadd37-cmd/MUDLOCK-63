const route=[{s:42,name:'Грязевая колея',level:'Лёгкий'},{s:94,name:'Бревенчатый мост',level:'Средний'},{s:154,name:'Болотный брод',level:'Тяжёлый'}];
if(biome.stages)for(const [i,cp] of route.entries())cp.name=biome.stages[i];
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

const angleAt=s=>Math.atan2(road(s+.5)-road(s-.5),1),zone=(s,a,b,w)=>smooth(a-w,a,s)*(1-smooth(b,b+w,s));
function shortFork(x,s,base=road(s)){
 const i=s<80?0:1,[a,b]=trophyForks[i];if(s<=a||s>=b)return 1e4;
 const offset=forkShift(s,i);if(abs(offset)<.025)return 1e4;
 return abs(x-base-offset);
}
function softness(x,s){
 const fork=shortFork(x,s);
 if(fork<2.7&&abs(x-road(s))>3){
  const trail=s<80?.21:.38;
  return clamp(mix(.26,trail+.16*noise(x*.19,s*.32),1-smooth(1.55,3,fork)));
 }
 if(mapIndex!==0){
  const d=abs(x-road(s)),margin=1-smooth(2.4,6,d);
  let grip=0;
  for(const [from,to,width,depth] of biome.mud)grip+=depth*zone(s,from,to,width);
  return clamp(grip*margin*(.85+.27*noise(x,s*.48))+.055*noise(x*1.4,s*.5))
 }
 let d=abs(x-road(s)),k=zone(s,15,34,6)*.52+zone(s,49,60,4)*.42+zone(s,99,114,5)*.81+zone(s,120,143,6)*.98;
 return clamp(k*(1-smooth(2.4,6,d))*(.81+.32*noise(x,s*.48))+.085*noise(x*1.4,s*.5))
}
const logs=biome.logs?biome.logs.map(([s,shift,r,a,l])=>({x:road(s)+shift,s,r,a,l})):[{x:road(9)-.6,s:9,r:.115,a:.27,l:4.7},{x:road(39)+1.2,s:39,r:.15,a:-.42,l:4.2},{x:road(55),s:55,r:.165,a:.32,l:5.5},{x:road(90),s:90,r:.17,a:-.24,l:5.4},{x:road(116),s:116,r:.18,a:.45,l:5.4},{x:road(149),s:149,r:.19,a:-.32,l:4.9}];

function profileLand(x,s,dx,d,edge,forest){
 const [wave,frequency,stoneStrength,rutDepth]=biome.terrain;
 const start=smooth(5,15,s),bridge=zone(s,63,85,7);
 let base=.29+wave*sin(s*frequency)*start;
 for(const [center,width,height] of biome.hills)base+=height*bell(s-center,width)*start;
 base=mix(base,.64,bridge);
 let flood=0;
 for(const [from,to,feather,bottom] of biome.pools){
  const part=zone(s,from,to,feather);
  base=mix(base,bottom,part);flood=max(part,flood);
 }
 const bridgeLanding=max(bell(s-63.75,1.6),bell(s-84.25,1.9))*(1-smooth(1.4,3.3,d));
 base=mix(base,.67,bridgeLanding);
 const roll=noise(x*.075+11,s*.07),stoneField=noise(x*.5+17,s*.52)-.5;
 const variation=smooth(3.2,14,d);
 const bankWeather=mapIndex===4?.15:.64;
 let banks=forest*biome.banks*(.23+.73*roll)*(1-bankWeather*flood);
 if(winter)banks+=smooth(8,35,d)*(5+8*noise(x*.09+5,s*.048));
 if(alpine)banks+=smooth(13,36,d)*(3+12*noise(x*.065+5,s*.036));
 if(desert||quarry){
  const wall=smooth(4.2,14,d)*(2.9+6.4*roll)*(1-.38*flood);
  banks+=wall;
  if(quarry)banks=mix(banks,Math.round(banks/.92)*.92,smooth(5,12,d)*.69);
 }
 if(coast){
  banks*=.52+.58*smooth(-5,9,dx);
  const tide=abs(min(0,dx));
  base=mix(base,-.72,smooth(6.8,17,tide));
  banks*=1-smooth(7.6,17,tide);
 }
 const open=smooth(-5.4,-17,dx)*(1-smooth(-4,13,abs(s-2)));
 banks*=1-.58*open;
 const bridgeBed=1-zone(s,64,84,4)*(1-smooth(2.1,4.5,d))*.92;
 banks*=bridgeBed;
 const ruts=bell(abs(dx+.12*sin(.75*s))-1.05,.33);
 const texture=stoneField*(.08+stoneStrength*.28*start*(.37+.63*variation))+.051*(noise(3.1*x,2.7*s)-.5);
 const flank=sin(.27*s+.43*dx)*smooth(1.2,3.6,d)*(desert||coast?.18:.095);
 return base+banks+texture*(1-.65*bridge)+flank*start-ruts*rutDepth*start
}

function mainLand(x,s){
 const dx=x-road(s),d=abs(dx),edge=smooth(2.35,7,d),forest=smooth(3.2,17,d),river=zone(s,123,136,9),gulf=zone(s,68,80,5);
 if(mapIndex!==0)return profileLand(x,s,dx,d,edge,forest);
 let base=.21+.28*sin(s*.151)*smooth(1,10,s)+.22*sin(s*.38)*smooth(36,48,s);
 base=mix(base,-.075,zone(s,17,31,8));base=mix(base,.68,zone(s,63,85,6));base=mix(base,-.13,zone(s,102,111,5));
 base=mix(base,-.59,river);base-=gulf*1.65;
 let rocky=noise(.19*x+17,.22*s)-.5,micro=noise(2.7*x,1.7*s)-.5,t=.42+1.6*zone(s,44,63,4)+1.95*zone(s,95,119,4);
 let h=base+rocky*(.22*t+.53*edge)+micro*(.047+.12*edge)+.036*(noise(x*9,s*7)-.5);
 h+=forest*(.47+noise(x*.072,s*.085)*4.3)*(1-river*.98)*(1-gulf*.94)+edge*.16;
 let rut=dx+.14*sin(.88*s)+.17*sin(1.47*x+s*.6);
 h-=(.095+.085*t)*bell(abs(rut)-1.04,.345);
 h+=.035*sin(s*3+x*2)*t*smooth(2,10,s)*(1-edge);
 h-=zone(s,-6,-2,2.4)*(.202+.117*noise(x,s));
 h-=.165*zone(s,-3,3,1.5)*bell(dx+1.8,.72);
 if(s>44&&s<64)h+=.21*zone(s,47,51,1.3)*smooth(-1.6,1.4,dx);
 return h
}
function land(x,s){
 const y=mainLand(x,s),base=road(s),d=shortFork(x,s,base);
 if(d>3.67)return y;
 const i=s<80?0:1,[a,b]=trophyForks[i],q=zone(s,a+2,b-2,2);
 const shoulder=smooth(2.2,3.65,d),grade=mainLand(base,s);
 // Alternate lanes are part of the collision height field, with different grades and cross sections.
 const center=grade+(i===0?(1.04*bell(s-22,7)-.31*bell(s-30,3.5)):(.67*bell(s-111,4)+1.31*bell(s-134,7)-.38*bell(s-123,3.8)))*q;
 const texture=.055*(noise(x*.61,s*.67)-.5)+.115*sin(s*(i===0?.71:1.12)+x*.7)*q;
 const grooves=(i===0?.074:.14)*bell(d-1.04,.35)*q;
 const bank=.063*(x-base-forkShift(s,i))*q;
 return mix(y,center+texture-grooves+bank,(1-shoulder)*q)
}
const xCoords=[];for(let x=-44;x<44;) {xCoords.push(x);x+=abs(x)>13?.8:.155}
const cols=xCoords.length,rows=1330,step=.16,begin=-28,grid=new Float32Array(cols*rows);
const groundTiles=[];
function reducedGrid(n,stride){
 // Always keep both boundary rows at full density so adjacent levels meet exactly.
 const out=[];
 for(let y=0;y<n;y+=stride)for(let x=0;x<cols-1;x+=stride){
  let j=min(stride,n-y),w=min(stride,cols-1-x);
  let a=y*cols+x,b=a+w,c=a+j*cols,d=c+w;
  if(y===0){for(let i=0;i<w;i++)out.push(a+i,a+i+1,c)}else out.push(a,b,c);
  if(y+j===n){for(let i=0;i<w;i++)out.push(c+i,b,c+i+1)}else out.push(c,b,d)
 }
 return new T.Uint16BufferAttribute(out,1)
}
function buildLand(){
 let pos=[],uv=[],ids=[],colors=[],col=new C(),[brown,grass,wet,dirt]=biome.palette.map(color=>new C(color));
 const bareNormal=winter?.38:desert?.63:coast?.59:.97,white=new C('#e8f0f4'),strata=new C(quarry?'#dfae8c':'#e8ad72');
 for(let j=0;j<rows;j++){
  const s=begin+j*step,center=road(s);
  for(let i=0;i<cols;i++){
   const k=i+j*cols,x=xCoords[i],h=land(x,s),d=min(abs(x-center),shortFork(x,s,center)),q=noise(x,s*.7);
   grid[k]=h;pos.push(x,h,-s);uv.push(x*.56,s*.48);
   col.copy(brown).lerp(dirt,q*.8).lerp(wet,clamp(softness(x,s)+.85*bell(d-1.08,.44)+.35*(1-smooth(-.1,.1,h))));
   col.lerp(grass,smooth(2.3,4.4,d+1.8*q-.7)*(.29+.7*noise(x*.6,s*.6)));
   if(winter){
    const powder=smooth(1.27,3.45,d+q)*(.73+.24*q);
    col.lerp(white,powder);
   }else if(desert||quarry){
    const layer=smooth(-.24,.25,sin(h*(quarry?5.6:3.9)+.03*s+.34*q));
    col.lerp(strata,layer*smooth(3.6,12,d)*.31);
   }
   if(mapIndex!==0)col.multiplyScalar((.77+.32*noise(x*2,s*2)+.33*noise(x*.44,s*.38))*(1-(winter?.08:desert||coast?.14:.28)*smooth(4,8,d)));
   else col.multiplyScalar((.54+.7*noise(x*2,s*2)+.55*noise(x*.44,s*.38))*(1-.41*smooth(4,8,d)));colors.push(col.r,col.g,col.b);
   if(i&&j)ids.push(k-cols-1,k-cols,k-1,k-1,k-cols,k)
  }
 }
 let m=pbr(0xffffff,{...soil,roughness:mapIndex===0?.83:.94,normalScale:new T.Vector2(bareNormal,bareNormal),vertexColors:true});
 naturalGroundMaterial(m,true);
 const g=geometry(pos,ids,uv,null,colors);for(let j=0;j<rows-1;j+=96){
  let chunk=new T.BufferGeometry(),lo=j*cols,hi=min(rows,j+97)*cols;
  for(let key in g.attributes){
   let a=g.attributes[key],n=a.itemSize;
   chunk.setAttribute(key,new T.BufferAttribute(a.array.slice(lo*n,hi*n),n))
  }
  chunk.setIndex(ids.slice(j*(cols-1)*6,(j+96)*(cols-1)*6).map(i=>i-lo));
  let tileMesh=mesh(scene,chunk,m,0,0,0,false);
  chunk.userData={tileMesh,levels:[chunk.index,reducedGrid((hi-lo)/cols-1,2),reducedGrid((hi-lo)/cols-1,4)],lo:Infinity,hi:-1};
  groundTiles.push(chunk)
 }return g
}
const terrain=buildLand();
// Deform the actual raycast surface, including both copies of a tile boundary.
const originalGrid=grid.slice(),disturbed=new Set(),dirtyTiles=new Set();
function updateVertex(k){
 const row=floor(k/cols),col=k%cols,layer=floor(row/96),h=grid[k];
 const n=new V((grid[k-1]-grid[k+1])/(xCoords[col+1]-xCoords[col-1]),1,(grid[k+cols]-grid[k-cols])/(2*step)).normalize();
 for(let t=layer;t>=layer-(row%96===0?1:0);t--){
  const i=k-t*cols*96,g=groundTiles[t],a=g.attributes;
  a.position.setY(i,h);a.normal.setXYZ(i,n.x,n.y,n.z);
  g.userData.lo=min(g.userData.lo,i);g.userData.hi=max(g.userData.hi,i);
  let darken=1-min(.55,(originalGrid[k]-h)*6.8),c=terrain.attributes.color;
  a.color.setXYZ(i,c.getX(k)*darken,c.getY(k)*darken,c.getZ(k)*darken);dirtyTiles.add(t)
 }
}
function rutAt(x,s){
 if(abs(x)>12||s>63&&s<85)return 0;
 let j=Math.round((s-begin)/step),i=0,r=cols-1;
 while(i<r){let m=(i+r)>>>1;if(xCoords[m]<x)i=m+1;else r=m}
 const k=j*cols+i;
 return max(0,(originalGrid[k]||0)-(grid[k]||0))
}
function stampWheel(w,amount=.01){
 if(w.depth<.066||abs(w.X)>12||w.S>63&&w.S<85)return;
 let j=Math.round((w.S-begin)/step),i=0;
 while(i<cols&&xCoords[i]<w.X)i++;
 
 for(let y=j-2;y<=j+2;y++)for(let x=i-3;x<=i+2;x++){
  let k=y*cols+x,d=bell(xCoords[x]-w.X,.226)*bell(begin+y*step-w.S,.222);
  if(d>.04&&grid[k]>originalGrid[k]-.42){
   let next=max(originalGrid[k]-.42,grid[k]-amount*d);director.rut(k,grid[k],next);grid[k]=next;disturbed.add(k)
  }
 }
 for(let y=j-3;y<=j+3;y++)for(let x=i-4;x<=i+3;x++)updateVertex(y*cols+x)
}
function restoreTrail(){
 grid.set(originalGrid);
 for(let k of disturbed)for(let i of [k,k-1,k+1,k-cols,k+cols])updateVertex(i);
 disturbed.clear()
}
function flushTrail(){
 for(let tile of dirtyTiles){
  const g=groundTiles[tile],u=g.userData;
  for(let attr of [g.attributes.position,g.attributes.normal,g.attributes.color]){
   const range=attr.updateRanges[0],lo=min(u.lo*3,range?.start??Infinity),hi=max(u.hi*3+3,range?range.start+range.count:0);
   attr.clearUpdateRanges();attr.addUpdateRange(lo,hi-lo);attr.needsUpdate=true
  }
  u.lo=Infinity;u.hi=-1
 }
 dirtyTiles.clear()
}
// Vertical ray intersection against the exact two triangles of each terrain cell.
function floorY(x,s){
 let l=0,r=cols-1;while(r-l>1){let i=(l+r)>>1;if(xCoords[i]>x)r=i;else l=i}
 let row=clamp((s-begin)/step,0,rows-1.001),k=l+floor(row)*cols;
 let a=clamp((x-xCoords[l])/(xCoords[r]-xCoords[l])),b=row%1;
 return a+b<=1?grid[k]*(1-a-b)+grid[k+1]*a+grid[k+cols]*b:grid[k+cols+1]*(a+b-1)+grid[k+1]*(1-b)+grid[k+cols]*(1-a)
}

// Forest nursery. Sprays of individual needles form the alpha cutouts of the boughs.
function brush(g,x,y,x2,y2,w,c){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()}
function pineMap(whole){
 return tex(canvas(whole?384:512,whole?768:256,(g,w,h)=>{
  g.lineCap='round';
  function twig(x,y,dx,dy,k,tint){
   brush(g,x,y,x+dx,y+dy,max(1,k*1.6),k>1?'#5c5140':tint);
   if(k===0)return;
   let n=k>1?11:7;
   for(let j=1;j<=n;j++){
    let t=j/n,q=range(.27,.58)*(1-.68*t);
    for(let side of [-1,1]){
     let bend=side*range(.44,.9),a=dx*q-dy*q*bend,b=dy*q+dx*q*bend;
     if(k===1){a*=1.24;b=b*1.15-(whole?.65:2)}
     twig(x+dx*t,y+dy*t,a,b,k-1,k===1&&rand()<.4?(winter?'#dfebef':'#a1a367'):tint)
    }
   }
  }
  if(whole){
   brush(g,w/2,36,w/2,h,7,'#463a30');
   for(let k=0;k<88;k++){
    let t=(k+1)/96,y=5+t*h*.87,d=(.06+Math.pow(t,.68))*range(50,119)*(k%2?1:-1);
    twig(w/2,y,d,range(1,46)*t-7,2,pick(winter?['#a7bfcb','#859fa7','#45605f','#6c8c8e']:['#566542','#4d5e43','#273f36','#374c39']))
   }
  }else{
   for(let k=0;k<3;k++)twig(2,123,range(215,284),range(-43,47),3,pick(winter?['#b9cad0','#82999e','#617b83','#a4bcc2']:['#3e522e','#526532','#6d7735','#283e29','#46592c']))
  }
 }),true,false)
}
const wood=pbr(0xc8b7a5,{...bark,roughness:1}),endWood=pbr(0xffffff,{map:tex(canvas(128,128,g=>{
 g.fillStyle='#bd9360';g.fillRect(0,0,128,128);for(let r=3;r<64;r+=range(1,4)){g.strokeStyle=pick(['#76563890','#dfb37d','#79532eaa']);g.beginPath();g.ellipse(62,68,r,r*.94,.3,0,TAU);g.stroke()}
}))}),stone=pbr(0xffffff,{...soil,roughness:1,normalScale:new T.Vector2(1.7,1.7)}),leafMat=(map,cut=.45)=>new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:cut});
const forest=group(scene),trees=[],blockers=[],woodGeo=new T.CylinderGeometry(.61,1,1,10,3,true);
function addPines(){
 let trunk=[],limbs=[],boughs=[],far=[],roots=[];
 function grow(x,s,H,r,near){
  if(shortFork(x,s)<2.8)return;
  let y=floorY(x,s)-.14;
  if(near){
   trees.push({x,s,y,r});blockers.push({x,s,r});
   trunk.push([x,y+H*.47,-s,r,H*.95,r,0,rand()*TAU,0,pick([0xc3b39c,0x928171,0x9e9387])]);
   let start=range(.23,.52),tiers=floor(H*.78);
   for(let j=0;j<tiers;j++){
    let t=j/tiers,h=H*(start+(1-start)*t),l=(1.03-t)**.65*H*range(.115,.2);
    for(let k=0;k<5;k++){
     let a=TAU*(k/5+j*.077)+rand()*.31;
     let incline=range(.06,.53)-t*.52,dy=-sin(incline)*l,dx=cos(a)*l,dz=-sin(a)*l;
     boughs.push([x+dx*.5,y+h+dy*.5,-s+dz*.5,l,l*.83,l*.81,0,a,-incline,pick(winter?[0xc5e4f4,0xc3d8df,0x98b7b5,0x779394]:[0x76a7b3,0x94b492,0xc0c991,0x71928c])])
    }
   }
   for(let j=0;j<11;j++){
    let a=rand()*TAU,h=range(H*.1,H*.57),l=range(.4,1.35);
    limbs.push([x+cos(a)*l*.43,y+h,-s-sin(a)*l*.43,.045,l,.045,0,a,range(-1.85,-1.08)])
   }
   for(let j=0;j<5;j++){
    let a=TAU*j/5;
    roots.push([x+cos(a)*r,y+.25,-s-sin(a)*r,r*.49,r*3.4,r*.51,0,a,.81])
   }
   far.push([x,y+H*.84,-s,H*.27,H*.42,H*.27,0,rand()*TAU,0])
  }else{
   far.push([x,y+H*.49,-s,H*range(.37,.54),H,H*.45,0,rand()*PI,0])
  }
 }
 for(let side of [-1,1]){
  for(let s=-22;s<175;s+=range(5,8)/biome.pines){
   if(s>65&&s<82||s>122&&s<136)continue;
   const d=range(4.5,6.6),h=range(11,21),r=range(.18,.4);
   if(biome.pines>=.45||s>9&&side===1)grow(road(s)+side*d,s,h*(winter?.81:coast?.52:1),r,true)
  }
  for(let j=0;j<100*biome.pines;j++){
   let s=range(-23,176);if(s>61&&s<84||s>121&&s<142)continue;
   let x=road(s)+side*range(7,15);if(trees.some(t=>hypot(t.x-x,t.s-s)<2))continue;
   grow(x,s,range(12,24)*(winter?.83:coast?.58:1),range(.15,.43),true)
  }
  for(let j=0;j<550*biome.pines;j++){
   let s=range(-26,181);const x=road(s)+side*range(12,38),height=range(10,30);
   if(!coast||floorY(x,s)>.15)grow(x,s,height*(winter?.78:coast?.52:1),.2,false)
  }
 }
 for(let x=-32;x<32;x+=1.7/biome.pines)for(let s of [-24,174])grow(x,s+rand()*5,range(12,27),.3,false);
 const barkGeo=woodGeo.clone(),uv=barkGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*5);
 instances(forest,barkGeo,wood,trunk);instances(forest,woodGeo,wood,limbs,false);instances(forest,woodGeo,wood,roots);
 // Two crossed, folded faces per branch. UVs follow the growth direction.
 let pos=[],uvs=[],ids=[];
 for(let a of [-.56,.74]){
  let k=pos.length/3;
  for(let j=0;j<=2;j++)for(let i of [0,1]){
   let t=j*.5,u=i-.5;pos.push(t-.5,u*sin(a)+.21*(t-.6)**2,cos(a)*u);uvs.push(t,i)
  }
  ids.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4,k+4,k+3,k+5)
 }
 instances(forest,geometry(pos,ids,uvs),leafMat(pineMap(false),.61),boughs,true);
 let cross=geometry([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0,0,-.5,-.5,0,-.5,.5,0,.5,.5,0,.5,-.5],[0,1,2,0,2,3,4,5,6,4,6,7],[0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1]);
 instances(forest,cross,leafMat(pineMap(true)),far,false);
}
function wildMap(reed){
 return tex(canvas(384,256,(g,w,h)=>{
  for(let i=0;i<(reed?70:38);i++){
   let x=range(42,w-42),H=range(38,202),wind=range(-54,54),c=pick(['#898b36','#5c7624','#c3ac44','#767920','#a59738','#6e832f']);
   if(reed){
    g.fillStyle=c;g.beginPath();g.moveTo(x-3,h);g.quadraticCurveTo(x+wind*.25,h-H*.68,x+wind,h-H);g.quadraticCurveTo(x+wind*.35,h-H*.55,x+4,h);g.fill();
    if(rand()<.15)brush(g,x+wind,h-H,x+wind*1.12,h-H-23,5,'#c59852')
   }else{
    let b=range(-1,1),y=range(72,206);
    g.strokeStyle=c;g.lineWidth=2;g.beginPath();g.moveTo(x,h);g.quadraticCurveTo(x,y-48,x+wind*1.36,y);g.stroke();
    for(let j=2;j<=20;j++){
     let t=j/20,X=x+wind*t*t*1.36,Y=h*(1-t)**2+2*t*(1-t)*(y-48)+t*t*y;
     for(let k of [-1,1])brush(g,X,Y,X+(wind*.24+k*22)*(1-t*.65),Y-14+8*t+b*3,3.8-2*t,c)
    }
   }
  }
 }),true,false)
}
// Lower storey: articulated fern leaves, curved outwards along a central stem.
function ferns(){
 const stems=[],P=[],uv=[],I=[],clr=[];
 for(let leaf=0;leaf<9;leaf++){
  const az=leaf*2.4,L=range(.62,1.3),A=range(.23,.66);
  function vertex(t,w,tilt,lit){
   let r=t*L+tilt,y=.02+sin(t*2.2)*A;
   P.push(cos(az)*r-sin(az)*w,y+abs(w)*.37,sin(az)*r+cos(az)*w);
   uv.push(t,w);let c=new C(0x627929).lerp(new C(0xb9c75a),t*.75).multiplyScalar(lit);clr.push(c.r,c.g,c.b)
  }
  for(let i=0;i<10;i++){
   let t=i/10,k=P.length/3;
   vertex(t,-.007,0,.7);vertex(t,.007,0,.7);vertex(t+.1,-.005,0,.82);vertex(t+.1,.005,0,.82);
   I.push(k,k+1,k+3,k,k+3,k+2);
   for(let f of [-1,1]){
    let w=f*.167*(1-t*.77),k=P.length/3;
    vertex(t,0,.008,.71);vertex(t,w*.62,.048,1);vertex(t,w,.158,1.25);vertex(t,w*.34,.132,1);
    I.push(k,k+1,k+2,k,k+2,k+3)
   }
  }
 }
 for(let j=0;j<320;j++){
  let s=range(-18,171),x=road(s)+pick([-1,1])*range(2.84,8.35),y=floorY(x,s),h=range(.38,.93);
  if(y>0)stems.push([x,y-.025,-s,h,h*1.24,h,0,rand()*TAU,0])
 }
 stems.sort((a,b)=>a[2]-b[2]);
 const geo=geometry(P,I,uv,null,clr),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 for(let i=0;i<stems.length;i+=40)instances(forest,geo,mat,stems.slice(i,i+40),false)
}
function groundCover(){
 let stones=[],blades=[],ferns=[],litter=[];
 for(let i=0;i<10600*biome.plants;i++){
  let s=range(-21,175),d=2.24+rand()**1.7*10,x=road(s)+(rand()<.5?-d:d),y=floorY(x,s);
  if(y<-.22||shortFork(x,s)<2.14||d<2.8&&noise(x,s)<.47)continue;
  let h=range(.21,.89)*smooth(2,3.8,d)*(y<.08?1.85:1),tint=pick([0xdfc885,0xa2af77,0x818f62,0xaabd8b,0xf4d896]);
  (i%4?blades:ferns).push([x,y+h*.42-.035,-s,h*1.6,h,h,0,rand()*TAU,0,tint])
 }
 for(let i=0;i<4200*(quarry?1.18:coast?.6:desert?.56:1);i++){
  let s=range(-18,171),d=rand()**1.4*9,x=road(s)+(rand()<.5?-d:d),y=floorY(x,s);
  let r=min(d,shortFork(x,s))<2.85?range(.02,.104):.069+rand()**3*.83;
  if(r>.49)blockers.push({x,s,r:r*.74,low:true});
  if(y>-.35)stones.push([x,y-.087*r,-s,r,range(.41,.94)*r,range(.76,1.52)*r,rand(),rand()*TAU,rand()*.55,pick([0x8c8070,0x857867,0x544e44,0xaea698,0x8e876d])])
 }
 let rock=new T.IcosahedronGeometry(1,1),attr=rock.attributes.position;
 for(let i=0;i<attr.count;i++){let x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),n=.7+.57*noise(x*5+z,y*4);attr.setXYZ(i,x*n,y*(n*.55+.45),z*n)}rock.computeVertexNormals();
 instances(forest,rock,stone,stones);
 let tuft=geometry([-.5,-.5,0,.5,-.5,0,.5,.5,.12,-.5,.5,.12,0,-.5,-.5,0,-.5,.5,.12,.5,.5,.12,.5,-.5],[0,1,2,0,2,3,4,5,6,4,6,7],[0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1]);
 function bankPlants(reed){
  let mat=leafMat(wildMap(reed));
  mat.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float clearance=length(instanceMatrix[3].xz-cameraPosition.xz);
    transformed.y-=1.35*(1.-smoothstep(1.6,3.8,clearance));`)
  };return mat
 }
 instances(forest,tuft,bankPlants(true),blades,false);instances(forest,tuft,bankPlants(false),ferns,false);
 for(let i=0;i<4850*(winter||desert||coast?.035:quarry?.25:alpine?.39:1);i++){
  let s=range(-16,168),x=road(s)+range(-5.5,5.5),y=floorY(x,s),r=range(.021,.071);
  if(y>.01)litter.push([x,y+.016,-s,r,r*.138,r*2,rand()*.14,rand()*TAU,.15,pick([0xc98528,0xae6526,0x713720,0xcea93b,0x775221])])
 }
 instances(forest,new T.OctahedronGeometry(1),pbr(0xffffff,{...soil}),litter,false)
}
if(biome.pines>0)addPines();
groundCover();

function landmarkRocks(){
 if(!(winter||desert||quarry||alpine))return;
 const rock=new T.IcosahedronGeometry(1,1),a=rock.attributes.position,slabs=[],caps=[];
 for(let i=0;i<a.count;i++){
  const [x,y,z]=[a.getX(i),a.getY(i),a.getZ(i)],k=.76+.4*noise(8*x+5*y,8*z+y);
  const fracture=t=>Math.sign(t)*abs(t)**(quarry?.52:.72);
  a.setXYZ(i,k*fracture(x),k*fracture(y),k*fracture(z))
 }
 rock.computeVertexNormals();
 for(let i=0;i<175;i++){
  const s=range(-14,173),side=pick([-1,1]),d=range(6.1,28),x=road(s)+side*d;
  if(shortFork(x,s)<3.6||abs(x)>39||s<9&&s>-8&&side===-1&&d<10)continue;
  const y=floorY(x,s);
  if(y<.03)continue;
  const r=range(.56,desert?3.8:2.8),h=r*range(.56,desert?2.1:1.32),a=rand()*TAU;
  slabs.push([x,y+h*.19,-s,r,h,r*.89,range(-.2,.2),a,range(-.2,.2),pick(winter?[0x778995,0xa9afb7,0x686f81]:desert?[0xae6949,0xc48657,0xa56047,0xe0a072]:quarry?[0x906956,0x977962,0x805d53,0xbc8f70]:[0x83867a,0x777c73,0xb2b5a5])]);
  if(winter&&i%3!==0)caps.push([x+.03,y+h*.83,-s,r*.76,h*.31,r*.67,0,a,0,0xc2d7e2]);
  if(d<8)blockers.push({x,s,r:r*.85});
 }
 const cliff=pbr(0xffffff,{...soil,roughness:.91,normalScale:new T.Vector2(.48,.48)});
 instances(forest,rock,cliff,slabs);
 if(caps.length)instances(forest,rock,pbr(0xe9f4ff,{roughness:.96}),caps,false)
}
function windSculptedGrass(){
 if(!(coast||alpine))return;
 const strips=[],uv=[],faces=[],clumps=[];
 for(let k=0;k<21;k++){
  const a=rand()*TAU,L=range(.23,.91),W=range(.019,.052),lean=range(.11,.65),offset=rand()*.21;
  const idx=strips.length/3;
  for(let j=0;j<5;j++){
   const t=j/4,u=offset+lean*t*t,v=L*t;
   for(let side of [-1,1]){
    const width=W*(1-.96*t)*side;
    strips.push(cos(a)*width+u,sin(t*1.41)*v,sin(a)*width+sin(a)*offset);
    uv.push(side,t)
   }
   if(j)faces.push(idx+j*2-2,idx+j*2-1,idx+j*2,idx+j*2,idx+j*2-1,idx+j*2+1)
  }
 }
 for(let i=0;i<(alpine?2200:1450);i++){
  const s=range(-18,174),d=range(2.7,coast?18:14),x=road(s)+pick([-1,1])*d,y=floorY(x,s);
  if(y<-.06||abs(x)>40)continue;
  const size=range(.43,1.25);
  clumps.push([x,y-.032,-s,size,size,size,0,range(-.32,.32),0,pick(coast?[0xc1b077,0xd5c184,0xa9ab61,0x9c9b6d]:[0x829b42,0x91ad53,0x9eaf5a,0x678536])])
 }
 const mat=pbr(0xffffff,{side:T.DoubleSide,roughness:.94});
 instances(forest,geometry(strips,faces,uv),mat,clumps,false);
 if(!alpine)return;
 const petals=[];
 for(let i=0;i<230;i++){
  const s=range(-15,171),x=road(s)+pick([-1,1])*range(2.9,9.5),y=floorY(x,s);
  if(y>.04)petals.push([x,y+range(.12,.23),-s,.052,.043,.052,0,rand()*TAU,0,pick([0xf7eee2,0xeed264,0x828ec8,0x9a97d3])])
 }
 instances(forest,new T.IcosahedronGeometry(1,0),mat,petals,false)
}

landmarkRocks();windSculptedGrass();
function fallen(p,x,y,s,r,l,a,tilt=0){
 let o=group(p,x,y,-s);o.rotation.order='YXZ';o.rotation.y=a;o.rotation.z=tilt;cyl(o,r,l,wood,0,0,0,'x',13,r*.94);
 for(let sign of [-1,1])cyl(o,r*.87,.012,endWood,l*.501*sign,0,0,'x');
}
const bridge=group(scene),bx=road(72);
for(let log of logs){
 let {x,s,r,l,a}=log;
 let heights=[-1,0,1].map(t=>floorY(x+t*l*.47*cos(a),s+t*l*.47*sin(a)));
 log.y=heights[1]+r*.43;log.tilt=(heights[2]-heights[0])/l;
 fallen(bridge,x,log.y,s,r,l,a,log.tilt)
}
for(let j=0;j<biome.deadwood;j++){
 let s=range(-15,170),x=road(s)+pick([-1,1])*range(5,10);fallen(bridge,x,floorY(x,s)+.1,s,range(.1,.3),range(2,6),range(-2,2),range(-.16,.16))
}
const deckY=i=>.565+.029*sin(i*.88)+.017*sin(i*3.9);
for(let sign of [-1,1]){
 fallen(bridge,bx+sign*1.41,.335,74,.215,20,PI/2);fallen(bridge,bx+sign*1.96,.79,74,.13,20,PI/2);
 for(let s of [65,70,75,80,83])cyl(bridge,.134,2.38,wood,bx+2.01*sign,-.04,-s)
}
for(let i=0;i<61;i++)fallen(bridge,bx,deckY(i),64+i/3,.169,range(4.1,4.54),range(-.015,.015));
if(desert||quarry||coast||alpine){
 for(const s of [17,31,48,59,88,103,118,132,146,160]){
  const side=s%2===0?1:-1,x=road(s)+side*3.9,y=floorY(x,s),r=.113;
  cyl(bridge,r,1.72,wood,x,y+.73,-s,'y',12);
  for(const h of [.48,.69,.9])ring(bridge,.122,.017,endWood,x,y+h,-s,'y',12);
  cyl(bridge,.134,.14,endWood,x,y+1.48,-s,'y',12);
  trees.push({x,s,y,r});blockers.push({x,s,r})
 }
}
bake(bridge);
function ground(x,s){
 let y=floorY(x,s);
 if(s>=63.84&&s<=84.16&&abs(x-bx)<2.06){
  let i=Math.round((s-64)*3);y=max(y,deckY(i)+sqrt(max(0,.17**2-(s-64-i/3)**2)));
  if(abs(x-bx)>1.82)y=max(y,.91)
 }
 for(let log of logs){
  if(abs(log.s-s)>3.1)continue;
  let dx=x-log.x,ds=s-log.s,u=dx*cos(log.a)+ds*sin(log.a),v=ds*cos(log.a)-dx*sin(log.a);
  if(abs(u)<log.l/2&&abs(v)<log.r)y=max(y,log.y+log.tilt*u+sqrt(log.r*log.r-v*v))
 }
 return y
}

const shortRockSpots=[14,24,33,47,55,89,106,114,128,141,153].map((s,i)=>{
 const side=i%2?1:-1,off=forkShift(s,s<80?0:1);
 return [road(s)+(Math.sign(off)===side?off:0)+side*(4.6+i%3),s,1.5+(i%4)*.43,5];
});
boulderClusters(forest,shortRockSpots,floorY);
const shortPosts=[[13,0],[31,0],[108,1],[142,1]].map(([s,i])=>{
 const o=forkShift(s,i),side=Math.sign(o);return [road(s)+o+side*2.48,s,side]
});
turnMarkers(forest,shortPosts,floorY);

// Planar mirror for the river and the puddles, with oblique near-plane clipping.
const hdrMirror=gl.extensions.has('EXT_color_buffer_float')||gl.extensions.has('EXT_color_buffer_half_float');
const reflection=new T.WebGLRenderTarget(quality===2?768:384,quality===2?448:224,{type:hdrMirror?T.HalfFloatType:T.UnsignedByteType}),mirror=new T.PerspectiveCamera(),reflectVP=new T.Matrix4(),wakes=Array.from({length:8},()=>new V(0,0,-12));
const waterMat=new T.ShaderMaterial({
 uniforms:{churn:{value:new T.Vector4()},wash:{value:0},clock,mirror:{value:reflection.texture},vp:{value:reflectVP},ripple:{value:soil.normalMap},wake:{value:wakes},sun:{value:sunDir},
  shallow:{value:new V(...biome.water[0])},stream:{value:new V(...biome.water[1])},distanceTint:{value:new V(...biome.water[2])},
  shine:{value:new V(...biome.water[3])},raindrops:{value:biome.water[4]}},
 vertexShader:`varying vec3 wp;varying vec4 ref;uniform mat4 vp;
 void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;ref=vp*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`uniform sampler2D mirror,ripple;uniform float clock,raindrops;uniform vec3 wake[8],sun,shallow,stream,distanceTint,shine;uniform vec4 churn;uniform float wash;varying vec4 ref;varying vec3 wp;
 vec2 rings(vec2 p,float t){
 vec2 cell=floor(p);float phase=fract(sin(dot(cell,vec2(73.25,92.63)))*7251.57);
 float age=fract(t+phase);vec2 d=fract(p)-.28-.42*vec2(phase,fract(phase*39.));
 float l=length(d);return d/(l+.001)*exp(-abs(l-.28*age)*48.)*(1.-age)*sin((l-age*.28)*150.);}
 void main(){
 vec2 p=wp.xz;vec3 eye=normalize(cameraPosition-wp);
 vec2 a=texture2D(ripple,p*.16+clock*vec2(.014,-.008)).xy-.5;
 vec2 b=texture2D(ripple,p*.56-clock*.021).xy-.5;
 float river=smoothstep(61.,68.,-wp.z)*(1.-smoothstep(80.,87.,-wp.z))+smoothstep(117.,126.,-wp.z);
 vec2 chop=texture2D(ripple,p*vec2(.11,.61)-vec2(.097,.024)*clock).xy-.5;
 vec2 n=(a*.76+b*.32)+river*(chop*.77+.047*vec2(sin(p.x*3.1+clock),sin(7.4*p.y+p.x*.74-clock*1.63)))+(rings(p*1.35,clock*.94)*.39+rings(p*2.7+.13,clock*1.74)*.27)*raindrops;
 float foam=0.;
 vec2 diff=p-churn.xy;
 if(wash>0.001&&dot(diff,diff)<20.0){
   vec2 local=vec2(dot(diff,vec2(-churn.w,churn.z)),dot(diff,churn.zw));
   vec2 q=vec2(abs(local.x),local.y);
   float trail=clamp(2.-q.y,0.,6.);
   float radius=length((q-vec2(.81,.0))*vec2(1.,.51));
   float bow=exp(-19.*abs(radius-1.11+.10*a.x))*smoothstep(.2,1.3,q.y);
   float wakeLine=abs(q.x-1.-.19*trail-.08*sin(trail*4.+clock*5.)-.09*a.y);
   float wakeMask=exp(-5.*wakeLine)*smoothstep(0.,1.,trail)*(1.-smoothstep(3.,5.6,trail));
   vec2 detail=texture2D(ripple,p*1.72-.17*clock*churn.zw).xy-.5;
   float flow=wash*(bow+wakeMask);
   n+=flow*(2.5*detail+vec2(.28*sin(23.*radius-clock*6.),.29*cos(28.*trail+clock*7.)));
   foam+=flow*(.075+.62*smoothstep(.12,.37,length(detail+b*.47)));
 }
 for(int i=0;i<8;i++){float age=clamp(clock-wake[i].z,0.,1.4);vec2 d=p-wake[i].xy;float l=length(d);
 float q=exp(-abs(l-age*1.47)*6.)*(1.4-age);n+=d/(l+.001)*sin(l*22.-age*34.)*q*.51;foam+=q*.14;}
 vec3 normal=normalize(vec3(n.x*.16,1.,n.y*.16));
 float f=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
 vec2 uv=ref.xy/ref.w*.5+.5+vec2(n.x,n.y*1.8)*.026;
 vec3 reflected=texture2D(mirror,clamp(uv,.002,.998)).rgb;
 vec3 tea=mix(shallow,stream,clamp(river,0.,1.));
 vec3 c=mix(tea,reflected*(.71+.28*f),.27+f*.68)+foam;
 float glint=pow(max(0.,dot(reflect(-eye,normal),sun)),260.);
 c+=shine*glint;c+=max(0.,length(n)-.21)*.35;
 c=mix(c,distanceTint,smoothstep(19.,76.,distance(cameraPosition,wp)));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
});
if(lean)waterMat.fragmentShader=waterMat.fragmentShader.replace('texture2D(mirror,clamp(uv,.002,.998)).rgb','distanceTint*(.42+.2*n.x)');
const water=mesh(scene,new T.PlaneGeometry(coast?164:74,coast?286:204),waterMat,coast?-45:0,0,-74,false);water.rotation.x=-PI/2;
function reflect(){
 mirror.position.copy(camera.position);mirror.position.y*=-1;
 let v=camera.getWorldDirection(new V());v.y*=-1;mirror.up.copy(up).applyQuaternion(camera.quaternion);mirror.up.y*=-1;
 mirror.lookAt(mirror.position.clone().add(v));mirror.updateMatrixWorld();mirror.projectionMatrix.copy(camera.projectionMatrix);
 let plane=new T.Plane(up.clone(),-.004).applyMatrix4(mirror.matrixWorldInverse),cp=new T.Vector4(...plane.normal.toArray(),plane.constant);
 const m=mirror.projectionMatrix.elements,q=new T.Vector4((Math.sign(cp.x)+m[8])/m[0],(Math.sign(cp.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
 cp.multiplyScalar(2/cp.dot(q));m[2]=cp.x;m[6]=cp.y;m[10]=cp.z+1;m[14]=cp.w;
 reflectVP.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
 water.visible=false;gl.shadowMap.autoUpdate=false;reflectionDetail(true);
 gl.setRenderTarget(reflection);gl.render(scene,mirror);gl.setRenderTarget(null);
 reflectionDetail(false);gl.shadowMap.autoUpdate=true;water.visible=true
}
// Airborne mist, shafts and rain

function precipitation(){
 if(biome.weather==='clear')return group(scene);
 if(biome.weather==='snow'||biome.weather==='dust'){
  const snow=biome.weather==='snow',count=snow?1350:340,points=[];
  for(let i=0;i<count;i++)points.push(range(-13,13),range(0,15),range(-13,13));
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock,snow:{value:snow?1:0},tint:{value:new C(snow?0xe3f4ff:0xffe0ae)}},
   vertexShader:`uniform float clock,snow;varying float haze;
    void main(){vec3 p=position;float phase=position.z*.55+position.y;
    p.x=mod(p.x+13.+clock*mix(1.98,.39,snow),26.)-13.+.41*sin(phase+clock*.87);
    p.y=mod(p.y-clock*mix(-.13,.94,snow),15.)-1.3;
    p+=vec3(cameraPosition.x,max(-.2,cameraPosition.y-3.),cameraPosition.z);
    vec4 eye=viewMatrix*vec4(p,1.);
    float d=length(eye.xyz);
    haze=smoothstep(.34,1.7,d)*(1.-smoothstep(12.,18.,d))*mix(.15,.64,snow);
    gl_PointSize=clamp(mix(8.,18.,snow)/max(1.,d),1.,6.);
    gl_Position=projectionMatrix*eye;}`,
   fragmentShader:`uniform vec3 tint;varying float haze;
    void main(){float edge=1.-smoothstep(.17,.48,length(gl_PointCoord-.5));
    gl_FragColor=vec4(tint,haze*edge);
    #include <colorspace_fragment>
    }`});
  const flakes=add(scene,new T.Points(geometry,material));flakes.frustumCulled=false;return flakes
 }
 let count=1950,g=new T.BufferGeometry(),pts=[];
 for(let i=0;i<count;i++){let x=range(-12,12),y=range(0,13),z=range(-12,12);pts.push(x,y,z,x+.017,y+.18,z+.008)}
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 let rain=add(scene,new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock},
 vertexShader:`uniform float clock;varying float fade;void main(){vec3 p=position;float end=mod(float(gl_VertexID),2.);p.y=mod(p.y-floor(end)*.18-clock*12.,13.)+end*.18;p.x-=mod(clock*.68,2.);p+=vec3(cameraPosition.x,-.4,cameraPosition.z);fade=smoothstep(.15,1.8,length(p-cameraPosition))*.22;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying float fade;void main(){gl_FragColor=vec4(.8,.87,.94,fade);}`})));rain.frustumCulled=false;
 return rain
}

function atmosphere(){
 const rain=precipitation();
 let mist=group(scene);
 for(let i=0;i<(mapIndex===4?112:biome.weather==='clear'||desert?30:84);i++){
  let s=range(-18,171),x=road(s)+pick([-1,1])*range(7,22);
  sprite(mist,shade,biome.airColor,range(10,26),range(2,7),x,floorY(x,s)+range(1,4),-s,range(.035,.12)*(mapIndex===4?1.17:biome.weather==='clear'||desert?.46:1))
 }
 const beam=tex(canvas(128,256,g=>{for(let i=0;i<128;i++){g.fillStyle='rgba(255,255,255,'+(.82*bell(i-64,28)*(.65+.35*noise(i*.12,5)))+')';g.fillRect(i,0,1,256)}}),false,false);
 let shafts=[];for(let i=0;i<90;i++)shafts.push([range(-10,14),7,-range(-15,158),range(.5,4),31,1,1.12,0,-.16]);
 instances(mist,new T.PlaneGeometry(),flat(0xffdf96,{map:beam,transparent:true,opacity:biome.shafts,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),shafts,false);
 return {rain,mist}
}
const air=atmosphere();
const oldSeed=seed;if(biome.plants>.65&&!coast)ferns();seed=oldSeed;
// Distinct forest, gorge and floodplain plant communities.
function seasonalGrowth(){
 const saved=seed;seed=315021;
 function canopyTexture(){
  return tex(canvas(512,512,g=>{
   function fork(x,y,a,l,k){
    let u=x+sin(a)*l,v=y-cos(a)*l;
    brush(g,x,y,u,v,k*1.35+.9,k>1?'#504332':'#836a33');
    if(k>0)for(let f of [-1,0,1])fork(u,v,a+f*range(.44,.89)+range(-.17,.17),l*range(.46,.79),k-1);
    else for(let j=0;j<19;j++){
     let t=rand()*TAU,r=rand()**.59*range(20,46);
     let L=clamp(.85-v/784+range(-.37,.38));
     const b=floor(82+170*L);
     g.fillStyle='rgb('+b+','+floor(b*.98)+','+floor(.82*b)+')';
     g.beginPath();g.ellipse(u+cos(t)*r,v+sin(t)*r*.9,range(2.3,4.55),range(3.6,8.1),t,0,TAU);g.fill()
    }
   }
   for(let i=-1;i<=1;i++)fork(256,483,i*.62,101,4)
  }),true,false)
 }
 const leaves=leafMat(canopyTexture(),.42);
 leaves.emissive.setHex(0x0d0e08);
 leaves.onBeforeCompile=shader=>{
  shader.uniforms.windTime=clock;
  shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec2 root=instanceMatrix[3].xz;
   transformed.x+=.025*uv.y*uv.y*(sin(root.y*.7+windTime*1.7)+sin(root.x*.81+windTime*.93));
   transformed.z+=.017*uv.y*sin(windTime*2.7+root.x+uv.y);
   transformed.y-=2.2*(1.-smoothstep(1.4,3.5,length(root-cameraPosition.xz)));
  `)
 };
 const aspen=tex(canvas(384,512,g=>{
  g.fillStyle='#ccc6a9';g.fillRect(0,0,384,512);
  for(let i=0;i<3300;i++){
   let x=rand()*384,y=rand()*512;
   g.fillStyle=pick(['#292724bf','#60533a92','#fffade8a','#f7f2e7ba','#64543967']);
   g.fillRect(x,y,rand()**3*29,rand()*1.8);
   if(i%70===0)for(let j=0;j<20;j++)g.fillRect(x+range(-16,14),y+range(-6,6),range(7,40),rand()*6)
  }
 }));
 aspen.repeat.set(1,3);
 const grove=[],trunks=[],bushes=[],branches=[],outcrops=[];
 const tones=mapIndex===2?[0xecb84a,0xe88a36,0xffd167,0xc97039,0xb55430,0xebaa51]:mapIndex===4||mapIndex===5?
  [0x526743,0x667644,0x6a6854,0x858057,0x626a56,0x828847]:[0xe59a33,0xbc6c25,0xe4bd4a,0xac511a,0xc4ad45,0xa6b743];
 function tree(x,s,H,r,shade){
  let y=floorY(x,s);if(y<-.1||shortFork(x,s)<2.7)return;
  trunks.push([x,y+H*.47,-s,r,H,r,0,rand()*TAU,0]);
  blockers.push({x,s,r});
  for(let i=0;i<19;i++){
   let a=i*2.4,t=i/19,spread=H*(.118-.081*t),z=y+H*(.31+t*.625);
   let X=x+spread*cos(a),Z=-s-spread*sin(a),h=H*range(.244,.39);
   branches.push([x+(X-x)*.47,z+spread*.32,-s+(Z+s)*.47,r*.21,spread*1.32,r*.21,0,a,-1.018]);
   grove.push([X,z+spread*.39+h*.355,Z,h*.98,h,h,range(-.34,.34),a+range(-.83,.83),range(-.43,.43),shade]);
   grove.push([X,z+spread*.37+h*.309,Z,h,h*.91,h,range(-.27,.27),a+1.6,range(-.55,.55),shade])
  }
 }
 for(let side of [-1,1])for(let s=-22;s<175;s+=range(4.3,9.3)/biome.aspen){
  if(s<82&&s>64||s>119&&s<142)continue;
  let x=road(s)+side*range(6.7,14),tone=pick(tones);
  for(let i=0;i<2;i++)tree(x+range(-1.3,1.3),s+range(-1,1),range(5,9),range(.058,.136),tone)
 }
 if(mapIndex===0||mapIndex===2){tree(6.37,1.91,6.8,.112,0xfba32a);tree(4.17,-10.11,7.53,.129,0xffbb29);
 tree(mapIndex===0?-3.45:road(14.61)-5.8,14.61,8.3,.114,0xe68c1b);tree(mapIndex===0?8.68:road(22.72)+5.4,22.72,7.6,.096,0xdf7112);}
 for(let i=0;i<570*biome.aspen;i++){
  let s=range(-19,166),x=road(s)+pick([-1,1])*range(3.41,12.4),h=range(.43,1.92),y=floorY(x,s);
  if(y<.02||shortFork(x,s)<2.45||s<0&&s>-10&&x<-2.5)continue;
  let tone=pick([0x63833b,0x668730,0x6d8b42,0x557431,0x35663a,0xb5752b,0x97ad47,0x728631]);
  for(let j=0;j<4;j++)bushes.push([x+range(-.29,.29),y+h*.41,-s+range(-.3,.3),h*1.28,h*1.06,h,range(-.61,.61),rand()*TAU,range(-.46,.46),tone])
 }
 instances(forest,woodGeo,pbr(0xc9c1b1,{map:aspen,normalMap:bark.normalMap,normalScale:new T.Vector2(.29,.29)}),trunks);
 instances(forest,woodGeo,wood,branches,false);
 instances(forest,new T.PlaneGeometry(1,1,1,2),leaves,grove,false);
 instances(forest,new T.PlaneGeometry(),leaves,bushes,false);
 // Fractured, moss-covered granite bluffs rising around the log crossing.
 let g=new T.IcosahedronGeometry(1,2),a=g.attributes.position;
 for(let i=0;i<a.count;i++){
  let x=a.getX(i),y=a.getY(i),z=a.getZ(i),j=.83+noise(x*5,y*4+z*2)*.27;
  let cube=t=>Math.sign(t)*abs(t)**.54;
  a.setXYZ(i,cube(x)*j,cube(y)*j,cube(z)*j)
 }
 g.computeVertexNormals();
 for(let side of [-1,1])for(let s of (mapIndex===0?[42,51,59,86,94]:mapIndex===4?[51,87]:[42,89,115])){
  for(let k=0;k<15;k++){
   let d=range(5.5,15),x=road(s)+side*d,t=s+range(-4.3,4.3),y=floorY(x,t);
   if(shortFork(x,t)<4.3)continue;
   let r=range(.63,2.45),height=r*(.25+.81*smooth(5.7,14,d));
   outcrops.push([x,y+height*.09,-t,r,height,r*range(.67,1.52),range(-.18,.18),range(-.51,.51),range(-.2,.2),pick([0x888684,0x686661,0x969185])]);
   blockers.push({x,s:t,r:r*.9})
  }
 }
 instances(forest,g,stone,outcrops);
 seed=saved
}
function lichen(mat){
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 rockP;varying float slope;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    rockP=(instanceMatrix*vec4(position,1.)).xyz;
    slope=normalize(mat3(instanceMatrix)*normal).y;`);
  shader.fragmentShader='varying vec3 rockP;varying float slope;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 l=rockP.xz+.35*rockP.y;
    float noiseM=texture2D(map,.69*l).r+texture2D(map,l*2.58).g;
    float moss=smoothstep(.75,1.34,.68*slope+noiseM*1.14)*smoothstep(.0,.56,rockP.y);
    diffuseColor.rgb*=mix(vec3(.85,.91,1.),vec3(.49,.81,.21),moss);
    diffuseColor.rgb*=.5+.55*smoothstep(-.05,.48,rockP.y);`)
 };
}
function floodplain(){
 const saved=seed;seed=6320007;
 const pads=[],stems=[],tips=[],trunks=[],branches=[],blossoms=[];
 for(let j=0;j<170;j++){
  const s=pick([range(14.5,32),range(65,83),range(101,114),range(121,142)]),d=pick([-1,1])*range(2.74,11.5);
  let x=road(s)+d;
  for(let k=0;k<18;k++){
   let X=x+range(-1,.98),q=s+range(-1,1),y=floorY(X,q);
   if(y<-.1&&abs(X-road(q))>2.65){
    let r=range(.057,.187),a=rand()*TAU;
    pads.push([X,range(.008,.025),-q,r,r*.733,r,-PI/2,range(-.028,.028),a,pick([0x859e36,0x65852d,0x889833,0x72973d,0xb08434])]);
    if(rand()<.067)for(let i=0;i<7;i++)blossoms.push([X+.043*cos(i*.898),.034,-q-.043*sin(i*.898),.047,.019,.02,.2,i*.898,range(.2,.6),i%3?0xffefcf:0xffcb74])
   }
   if(y>-.38&&y<.113&&abs(X-road(q))>2.6){
    let h=range(.52,1.39),a=range(-.21,.21),r=range(.006,.011);
    stems.push([X,y+h*.5,-q,r,h,r,0,0,a]);
    if(k%2===0)tips.push([X-sin(a)*h*.48,y+h*.96,-q,.023,h*.1864,.023,0,0,a])
   }
  }
 }
 instances(forest,new T.CircleGeometry(1,14,.18,TAU-.35),pbr(0xffffff,{...soil,roughness:.48,side:T.DoubleSide}),pads,false);
 instances(forest,new T.OctahedronGeometry(1,0),pbr(0xffffff),blossoms,false);
 // Keep close-up tracking shots clear of stalks at the lens. One shared
 // distance to the base keeps each seed head and stem moving together.
 const reed=(mat,tip)=>{
  mat.customProgramCacheKey=()=>tip?'head':'stem';
  mat.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
    vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
    vec3 base=instanceMatrix[3].xyz-instanceMatrix[1].xyz*`+(tip?'5.15':'0.5')+`;
    float heightFactor=smoothstep(1.7,3.8,length(base.xz-cameraPosition.xz));
    mvPosition.y-=1.7*(1.-heightFactor);
    mvPosition=modelViewMatrix*mvPosition;
    gl_Position=projectionMatrix*mvPosition;`)
  };return mat
 };
 instances(forest,new T.CylinderGeometry(.56,1,1,5),reed(pbr(0x80903d),false),stems,false);
 instances(forest,new T.CapsuleGeometry(.91,.8,2,6).scale(1,.38,1),reed(pbr(0x955335,{...bark}),true),tips,false);
 for(let j=0;j<29;j++){
  let s=range(122,138),x=road(s)+pick([-1,1])*range(5.1,18.3),r=range(.086,.202),h=range(1.37,6.7),lean=range(-.23,.23),y=floorY(x,s);
  if(shortFork(x,s)<3)continue;
  trunks.push([x,y+h*.5,-s,r,h,r,0,0,lean]);
  blockers.push({x,s,r});
  for(let k=0;k<5;k++){
   let a=k*2.4,t=range(.47,.885),length=range(.37,1.46);
   branches.push([x+cos(a)*length*.43-h*(t-.5)*sin(lean),y+h*t,-s-sin(a)*length*.43,.049,length,.049,0,a,-1.1])
  }
 }
 instances(forest,woodGeo,wood,trunks);
 instances(forest,woodGeo,wood,branches,false);
 seed=saved
}
function timberPass(){
 const rail=group(scene),hemp=pbr(0xa18655,{...bark,roughness:.85}),ironBand=pbr(0x4e4641,{...steel,metalness:.61});
 let reflector=flat(0xffae24,{toneMapped:false}),painted=pbr(0x21211a,{...steel});
 for(let side of [-1,1]){
  const x=bx+2.01*side;
  for(let [a,b] of [[65,70],[70,75],[75,80],[80,83]]){
   tube(rail,[[x,1.065,-a],[x,.902,-(a+b)*.5],[x,1.065,-b]],.027,hemp,14)
  }
  for(let t of [65,70,75,80,83]){
   for(let j=0;j<4;j++)ring(rail,.139,.017,hemp,x,.984+j*.038,-t,'y',14);
   cyl(rail,.145,.045,ironBand,x,1.16,-t);
   if(t!==65&&t!==83)continue;
   cyl(rail,.062,.76,wood,x,1.512,-t);cyl(rail,.073,.102,reflector,x,1.862,-t);
   slab(rail,.264,.571,.056,painted,x,1.504,-t);
   for(let j=0;j<3;j++)slab(rail,.254,.086,.061,reflector,x,1.332+j*.17,-t+.006).rotation.z=side*.473;
   sprite(scene,halo,0xff9322,1.36,1.36,x,1.897,-t,.81)
  }
 }
 bake(rail)
}
if(mapIndex===0||mapIndex===2||mapIndex===4||mapIndex===5)lichen(stone);
if(biome.aspen>=.15)seasonalGrowth();
timberPass();
if(mapIndex===0||mapIndex===4||mapIndex===5)floodplain();

// Coarse indices reuse the same terrain positions, normals, mud deformation and edge vertices.
const smallRock=new T.IcosahedronGeometry(1,0),viewFrustum=new T.Frustum(),vpFull=new T.Matrix4();
const visibleTiles=[],mirrorCull=[];
function limitView(){
 viewFrustum.setFromProjectionMatrix(vpFull.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 visibleTiles.length=0;mirrorCull.length=0;
 for(let part of forest.children){
  if(!part.isInstancedMesh)continue;
  if(!part.boundingBox)part.computeBoundingBox();
  const b=part.boundingBox,dist=b.distanceToPoint(camera.position),u=part.userData;
  // Do not discard off-screen trees whose shadows fall into the frame.
  const relevant=dist<35||viewFrustum.intersectsBox(b)||b.max.y>5;
  part.visible=dist<(lean?38:80)&&relevant;
  if(!part.visible)continue;
  if(u.rocks){
   const cutoff=dist*.00075;
   let n=u.rocks.length;
   while(n&&u.rocks[n-1]<cutoff)n--;
   part.count=n;part.geometry=dist>29?smallRock:u.full
  }
  if(dist>54&&b.max.y<6||dist>27&&u.rocks)mirrorCull.push(part)
 }
 for(let tile of groundTiles){
  if(!tile.boundingBox)tile.computeBoundingBox();
  const u=tile.userData,dist=tile.boundingBox.distanceToPoint(camera.position);
  u.tileMesh.visible=dist<(lean?43:82);
  if(!u.tileMesh.visible)continue;
  u.level=lean?(dist<12?1:2):dist<20?0:dist<43?1:2;
  tile.setIndex(u.levels[u.level]);visibleTiles.push(tile)
 }
}
function reflectionDetail(mirrorPass){
 for(const g of visibleTiles){
  const u=g.userData;
  g.setIndex(u.levels[mirrorPass?min(2,u.level+1):u.level])
 }
 for(const o of mirrorCull)o.visible=!mirrorPass
}

// Two-door Wrangler. Every dimension here is in vehicle space, nose pointing along -Z.
