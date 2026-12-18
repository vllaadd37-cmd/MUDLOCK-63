// Shared plant and rock meshes. Tile seeds only control placement and colour.
function makeTileFoliage(){
 const autumn=mapIndex===2, marsh=mapIndex===4;
 const pineColors=winter?[0xffffff,0xcde2ec,0xaecaca]:[0xc5d3b1,0xacc390,0xbdc9a5,0xa2b3a5];
 const broadColors=autumn?[0xffdf87,0xffb65e,0xffecaf,0xfbaa58]:[0xdce9a8,0xadc789,0xe1df8c,0xb4cc9a];
 const rockColors=winter?[0xafc3cf,0xc2d2df,0x8496a1]:desert?[0xb77c51,0xb06643,0xcb955b,0xd7a16f]:quarry?[0xaa7a5e,0x8d7566,0xb49b84]:[0x9a8b78,0x8a857b,0x7a8273,0xa39c88];
 const plantColors=winter?[0xc3b5a6,0xe1d6c6]:autumn?[0xffd789,0xf1c981,0xe4c98a]:desert||quarry?[0xf1d4ae,0xc0bc97,0xebc487]:[0xbcc996,0xcadaab,0xded2a1,0xadbfa2];
 const plantInk=winter?['#9d8b65','#b1a488','#c3b38e']:autumn?['#a58138','#a89143','#b49c54','#b8904c']:desert||quarry||coast?['#a18b52','#8e8e54','#b5a460','#baa673']:marsh?['#738746','#586e3a','#889956','#a69a55']:['#607c3c','#7e913f','#648237','#a0a448'];
 const leafInk=autumn?['#976020','#b17c28','#ca8b24','#d5a038','#d7b450','#b67a30']:['#4b692f','#63803c','#78974c','#8ca151','#a5ad59','#6f853a'];
 // Each bough is a folded cutout with its own yaw around the trunk.
 const pineP=[],pineUV=[],pineI=[];
 const tiers=lean?7:9,arms=lean?3:4;
 for(let tier=0;tier<tiers;tier++){
  const t=tier/tiers, height=.34+.62*t;
  const length=.139*(1-t)**.73+.020;
  for(let arm=0;arm<arms;arm++){
   const angle=TAU*arm/arms+tier*1.64;
   const x=cos(angle), z=sin(angle), lengthAtArm=length*(.73+.26*sin(arm*3.58+tier*2.7)**2);
   const start=pineP.length/3, pitch=(t-.47)*.13;
   const stagger=.037*sin(tier*3.14+arm*1.72);
   for(const [u,v] of [[0,0],[0,1],[.47,0],[.47,1],[1,0],[1,1]]){
    const across=(v-.5)*lengthAtArm*.94, along=u*lengthAtArm;
    const y=height+stagger+u*pitch+(u>.4?.012:0)+(v-.5)*.047*sin(arm+tier);
    pineP.push(x*along-z*across,y,z*along+x*across);
    pineUV.push(u*.365,.75+v*.25);
   }
   pineI.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4,start+3,start+5,start+4);
  }
 }
 // Crossed, gently curved sprays fill the canopy between the layered boughs.
 for(const angle of [0,PI/3,PI*2/3]){
  const x=cos(angle),z=sin(angle),start=pineP.length/3;
  for(const [across,v] of [[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]]){
   const span=across*.214,dip=.035*abs(across);
   pineP.push(x*span-z*dip,.22+v*.821,z*span+x*dip);
   pineUV.push(.5+((across+1)/2)*.375,.25+v*.75);
  }
  pineI.push(start,start+1,start+3,start+1,start+4,start+3,start+1,start+2,start+4,start+2,start+5,start+4);
 }
 const pineGeometry=geometry(pineP,pineI,pineUV);
 const pineMaterial=biome.pines?leafMat(tex(canvas(1024,1024,g=>{
  const bough=pineMap(false),core=pineMap(true);
  g.drawImage(bough.image,0,0);g.drawImage(core.image,512,0);
  bough.dispose();core.dispose();
 }),true,false),.36):null;
 const trunks=new T.CylinderGeometry(.19,1,1,7,1,false);
 trunks.translate(0,.5,0);
 const trunkUV=trunks.attributes.uv;
 for(let i=0;i<trunkUV.count;i++)trunkUV.setY(i,trunkUV.getY(i)*4);
 const broadMaterial=biome.aspen?leafMat(tex(canvas(256,256,(g,w,h)=>{
  // Colour, stems and individual leaves are baked into one crown spray.
  brush(g,128,h,133,71,3,'#635449');
  for(let spray=0;spray<16;spray++){
   const angle=spray*2.39996, reach=range(.45,1), centerX=128+cos(angle)*93*reach;
   const centerY=106+sin(angle)*84*reach;
   brush(g,130,range(141,237),centerX,centerY,range(.8,1.9),'#65563d');
   for(let i=0;i<34;i++){
    const r=sqrt(rand()), a=rand()*TAU;
    g.fillStyle=pick(leafInk);
    g.beginPath();
    g.ellipse(centerX+cos(a)*r*35,centerY+sin(a)*r*27,range(1.6,5.2),range(1.0,3.3),a,0,TAU);
    g.fill();
   }
  }
 }),true,false),.42):null;
 const broadP=[],broadUV=[],broadI=[];
 for(let spray=0;spray<8;spray++){
  const angle=spray*2.4, x=cos(angle), z=sin(angle), start=broadP.length/3;
  const high=spray>4, breadth=high?.103:.145, stretch=high?.17:.21;
  for(const [across,v] of [[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]]){
   const out=stretch*(.15+v*.85)+abs(across)*stretch*.28;
   broadP.push(x*out-z*across*breadth,(high?.62:.36)+v*(high?.41:.59)+.021*sin(spray*4),z*out+x*across*breadth);
   broadUV.push((across+1)/2,v);
  }
  broadI.push(start,start+1,start+3,start+1,start+4,start+3,start+1,start+2,start+4,start+2,start+5,start+4);
 }
 const broadGeometry=geometry(broadP,broadI,broadUV);
 const coverMap=tex(canvas(256,192,(g,w,h)=>{
  const dry=desert||quarry||winter;
  for(let leaf=0;leaf<(dry?42:68);leaf++){
   const roots=range(-.26,.26), fan=range(-.45,.45), height=range(.16,.88), base=w*(.5+roots);
   const end=w*(.5+fan), tip=h*(1-height), width=range(dry?1.7:2.1,dry?4.8:7.1);
   const mid=base+(end-base)*.21;
   g.fillStyle=pick(plantInk);
   g.beginPath();g.moveTo(base-width,h);
   g.quadraticCurveTo(mid-width,h*.6+tip*.4,end,tip);
   g.quadraticCurveTo(mid+width,h*.61+tip*.39,base+width,h);
   g.fill();
   if((alpine||coast||marsh)&&leaf%9===0){
    brush(g,base,h,end,tip-13,1.6,plantInk[1]);
    g.fillStyle=marsh?'#8f683d':coast?'#e5d298':leaf%2?'#ead588':'#d6c7df';
    g.beginPath();g.ellipse(end,tip-13,alpine?4.9:3.0,alpine?3.4:8.2,alpine?0:(end-base)*.014,0,TAU);g.fill();
   }
  }
 }),true,false);
 const coverP=[],coverUV=[],coverI=[];
 for(const a of [0,PI/2]){
  const x=cos(a),z=sin(a), start=coverP.length/3;
  for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
   const out=(u-.5)*(.7+v*.30), bow=v*.14;
   coverP.push(x*out+z*bow,v,z*out-x*bow);coverUV.push(u,v);
  }
  coverI.push(start,start+1,start+2,start+2,start+1,start+3);
 }
 const coverGeometry=geometry(coverP,coverI,coverUV);
 const coverMaterial=leafMat(coverMap,.47);
 const rockGeometry=new T.IcosahedronGeometry(1,1);
 const rockP=rockGeometry.attributes.position;
 const rockTone=[];
 const lowColor=new C(winter?0x586572:0x96928a),topColor=new C(winter?0xffffff:0xece9de),rockShade=new C();
 for(let i=0;i<rockP.count;i++){
  const x=rockP.getX(i),y=rockP.getY(i),z=rockP.getZ(i),k=.77+.39*noise(x*5+z*2,y*4-3*z);
  const shape=v=>Math.sign(v)*abs(v)**(quarry?.44:desert?.64:.79);
  rockP.setXYZ(i,k*shape(x),k*shape(y),k*shape(z));
  rockShade.copy(lowColor).lerp(topColor,smooth(-.4,.72,y+.18*noise(x*4,z*4)));
  rockTone.push(rockShade.r,rockShade.g,rockShade.b);
 }
 rockGeometry.computeVertexNormals();
 rockGeometry.setAttribute('color',new T.Float32BufferAttribute(rockTone,3));
 const rockMaterial=stone.clone();
 rockMaterial.vertexColors=true;
 if(winter)rockMaterial.normalScale.set(.59,.59);
 return {pineGeometry,pineMaterial,broadGeometry,broadMaterial,trunks,coverGeometry,coverMaterial,rockGeometry,rockMaterial,pineColors,broadColors,rockColors,plantColors};
}
const tileFoliage=makeTileFoliage();

function dressTile(parent,x0,s0,size,rng,obstacles){
 const {pineGeometry,pineMaterial,broadGeometry,broadMaterial,trunks,coverGeometry,coverMaterial,rockGeometry,rockMaterial,pineColors,broadColors,rockColors,plantColors}=tileFoliage;
 const pine=[],broad=[],bark=[],rocks=[],cover=[];
 const tmp=new T.Object3D(),color=new C();
 const choose=colors=>colors[floor(rng()*colors.length)];
 const dry=desert||quarry;
 const cellCount=Math.ceil(size/4.6),cell=size/cellCount;
 const pineRatio=biome.pines/max(.001,biome.pines+biome.aspen);
 const treeDensity=min(.77,.44*(biome.pines+.85*biome.aspen));
 for(let row=0;row<cellCount;row++)for(let column=0;column<cellCount;column++){
  const x=x0+(column+.17+.66*rng())*cell,s=s0+(row+.17+.66*rng())*cell;
  const grove=noise(x*.033+7,s*.033-28);
  if(rng()>=treeDensity*smooth(.18,.72,grove)||corridor(x,s)<5.6)continue;
  const y=ground(x,s);
  if(y<-.02&&coast)continue;
  const conifer=rng()<pineRatio, crown=rng(),angle=rng()*TAU;
  const height=(conifer?6.8+10.0*crown**.75:5.3+7.7*crown**.75)*(coast?.67:winter?.81:1);
  const radius=(.090+.014*height)*(conifer?1.04:.85),width=height*(.76+.48*rng());
  const trunkTint=conifer?choose([0xbaaa8b,0xae9c88,0xd5c5a7]):choose([0xe9e0cc,0xffecce,0xe5d1af]);
  bark.push([x,y-.10,-s,radius,height*(conifer?.83:.95),radius,angle,trunkTint]);
  (conifer?pine:broad).push([x,y,-s,width,height,width,angle,choose(conifer?pineColors:broadColors)]);
  obstacles.push({x,s,y,r:radius});
 }
 const rockCount=Math.round(size*size*(dry?.035:winter||alpine?.021:.012));
 for(let i=0;i<rockCount;i++){
  const x=x0+rng()*size,s=s0+rng()*size;
  const mass=.11+rng()**3.0*(dry?2.5:winter||alpine?1.78:1.16),depth=mass*(.65+.50*rng());
  if(corridor(x,s)<5.6+max(mass,depth))continue;
  const y=ground(x,s),height=mass*(quarry?.58+.3*rng():.48+.61*rng());
  rocks.push([x,y-.17*height,-s,mass,height,depth,rng()*TAU,choose(rockColors),.31*(rng()-.5),.46*(rng()-.5)]);
  if(mass>=.43)obstacles.push({x,s,y,r:.82*max(mass,depth),low:true});
 }
 const plantCount=Math.round(size*size*(lean?.19:.30)*biome.plants);
 for(let i=0;i<plantCount;i++){
  const x=x0+rng()*size,s=s0+rng()*size;
  const height=(.24+.96*rng()**1.55)*(winter?.60:mapIndex===4?1.23:1),width=height*(1.22+.62*rng());
  if(corridor(x,s)<4.3+width*.45)continue;
  if(rng()>smooth(.13,.62,noise(x*.12-32,s*.12+21)))continue;
  const y=ground(x,s);
  if(y<-.08&&coast)continue;
  cover.push([x,y-.055,-s,width,height,width,rng()*TAU,choose(plantColors)]);
 }
 function batch(geo,material,items,cast){
  if(!items.length)return;
  const mesh=new T.InstancedMesh(geo,material,items.length);
  items.forEach(([x,y,z,w,h,d,angle,tint,rx=0,rz=0],i)=>{
   tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,angle,rz);
   tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,color.setHex(tint));
  });
  mesh.instanceMatrix.needsUpdate=true;
  mesh.instanceColor.needsUpdate=true;
  mesh.castShadow=cast&&!lean;
  mesh.receiveShadow=true;
  mesh.computeBoundingSphere();
  parent.add(mesh);
 }
 batch(trunks,wood,bark,true);
 batch(pineGeometry,pineMaterial,pine,true);
 batch(broadGeometry,broadMaterial,broad,true);
 batch(rockGeometry,rockMaterial,rocks,true);
 batch(coverGeometry,coverMaterial,cover,false);
}
