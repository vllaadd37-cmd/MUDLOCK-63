const gates=[],gold=flat(0xffbe24,{toneMapped:false}),paintWhite=pbr(0xfff6d2,{...steel});
for(let [n,cp] of route.entries()){
 let x=road(cp.s),s=cp.s,y=ground(x,s),g=group(scene,x,y,-s);cp.x=x;cp.y=y;gates.push(g);
 for(let f of [-1,1]){
  let x=f*3.23;
  cyl(g,.053,4.14,iron,x,1.12,0);
  for(let j=0;j<4;j++)cyl(g,.064,.26,j%2?gold:trim,x,.16+j*.26,0);
  let banner=canvas(128,512,(g,w,h)=>{
   g.fillStyle='#ffae13';g.fillRect(0,0,w,h);g.fillStyle='#181f1c';g.font='86px Impact';g.textAlign='center';g.fillText('0'+(n+1),64,123);
   for(let j=0;j<4;j++){g.beginPath();let y=173+j*69;g.moveTo(12,y+41);g.lineTo(64,y);g.lineTo(116,y+41);g.lineTo(116,y+66);g.lineTo(64,y+26);g.lineTo(12,y+66);g.fill()}
  });
  let flag=label(g,banner,.48,1.921,x+f*.245,2.14,0,0,0,true);flag.material.side=T.DoubleSide;
  sprite(g,halo,0xffa614,2.3,2.3,x,3.21,0,.98);
  mesh(g,new T.SphereGeometry(.104,10,8),gold,x,3.23,0);
  let post=mesh(g,new T.CylinderGeometry(.075,.28,4.6,12,1,true),flat(0xffad21,{transparent:true,opacity:.091,blending:T.AdditiveBlending,depthWrite:false}),x,1.67,0,false)
 }
 let arc=ring(g,3.27,.043,gold,0,.065,0,'y',64);arc.scale.y=.48;
}
if(jobIndex===1){
 for(let [i,cp] of route.entries()){
  if(i===1)continue;
  const g=group(gates[i],0,3.53,0);
  slab(g,6.57,.15,.14,railMetal,0,0,0);
  slab(g,3.52,.67,.13,trim,0,.13,.08);
  label(g,stamp(i?'ВЫГРУЗКА':'ПОГРУЗКА',780,124,'bold 93px Arial','#ffbf36'),3.10,.49,0,.14,.152);
  for(let side of [-1,1])for(let k=0;k<5;k++)slab(g,.124,.24,.16,hazard,side*(2.02+.229*k),0,.02,.005).rotation.z=-.35;
  bake(g)
 }
}
const anchors=Array.from({length:3},(_,i)=>{
 const o=group(scene);let m=flat(i?0xffbe50:0x97ffbc,{transparent:true,opacity:i?.66:1,toneMapped:false});
 for(let j of [-1,1])ring(o,.41,.026,m,0,j*.103,0,'y');
 sprite(o,halo,i?0xffc32b:0x79ff9e,1.63,1.63,0,0,0,.66);
 return o
});
let rope=group(scene),wire=cyl(rope,.023,1,chrome,0,0,0,'y',9);
for(let f of [-1,1]){let h=group(wire);h.rotation.y=PI*f*.5;cyl(h,.007,1,black,.016,0,0,'y',5)}
const lineGlow=cyl(rope,.033,1,flat(0xfdd48b,{transparent:true,opacity:.29,blending:T.AdditiveBlending}),0,0,0);
// Recycled 3D droplets, clods, sparks and wet tread prints
const debris=Array.from({length:440},()=>({life:0,p:new V(),vel:new V(),q:new T.Quaternion(),scale:new V()}));
const flecks=add(scene,new T.InstancedMesh(new T.IcosahedronGeometry(1,0),pbr(0xffffff,{roughness:.43}),debris.length));flecks.frustumCulled=false;
// Water, unlike opaque clods, catches a thin crescent of sky light. A
// cluster of small refractive-looking beads follows each ballistic trajectory.
const beadMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
 vertexShader:`
  varying vec2 uvDrop;varying float strength;
  void main(){
   vec4 center=modelViewMatrix*instanceMatrix*vec4(position,1.);
   vec3 speed=mat3(modelViewMatrix)*instanceMatrix[1].xyz;
   vec2 along=normalize(speed.xy+vec2(.0001));
   float r=length(instanceMatrix[0].xyz)*.83;
   uvDrop=uv;
   float central=step(length(position),.01);
   float stretch=1.32+clamp(length(speed.xy)/max(r,.0001)*.47,0.,1.56);
   vec2 shift=vec2(-along.y,along.x)*uv.x+along*uv.y*stretch;
   center.xy+=shift*r*mix(.29,.54,central);
   strength=mix(.73,1.,central);
   gl_Position=projectionMatrix*center;
  }`,
 fragmentShader:`
  varying vec2 uvDrop;varying float strength;
  void main(){
   float d=dot(uvDrop,uvDrop);if(d>1.)discard;
   float shine=pow(max(0.,1.-1.9*length(uvDrop-vec2(-.26,.39))),2.);
   float rim=max(.0,uvDrop.x*.7+uvDrop.y*.34);
   vec3 col=mix(vec3(.48,.65,.71),vec3(.99,.97,.88),clamp(.24+rim*.68+shine*1.6,0.,1.));
   gl_FragColor=vec4(col,strength*(.63+rim*.42+shine*1.5)*(1.-smoothstep(.19,1.,d)));
  }`});
function sprayGeometry(){
 const p=[],ix=[],uv=[];
 for(let i=0;i<12;i++){
  const n=4*i,t=i*2.4,r=i?.92+i*.42:0;
  for(let u of [-1,1])for(let v of [-1,1]){
   p.push(r*cos(t),sin(t)*r*.44,r*sin(2.64*t));uv.push(u,v)
  }
  ix.push(n,n+2,n+1,n+1,n+2,n+3)
 }
 return geometry(p,ix,uv)
}
const drops=add(scene,new T.InstancedMesh(sprayGeometry(),beadMat,debris.length));drops.frustumCulled=false;
const sprayMatrix=new T.Object3D(),sprayVelocity=new V(),soilColor=new C();
const treadPrint=tex(canvas(128,128,(g,w,h)=>{
 for(let j=0;j<4;j++)for(let i=0;i<2;i++)brush(g,i*w,32*j+4,w*.5,32*j+21,13,'#fff')
}));
const marks=add(scene,new T.InstancedMesh(new T.PlaneGeometry(.306,.311),flat(0x1e0e08,{map:treadPrint,transparent:true,opacity:.56,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),230));
marks.frustumCulled=false;marks.count=0;let traceIdx=0;
const sparkMesh=add(scene,new T.InstancedMesh(new T.OctahedronGeometry(1),flat(0xffd365,{toneMapped:false}),60));sparkMesh.frustumCulled=false;
let nextParticle=0,wakeIndex=0,cleanMode=false;
function emit(p,v,size,color,kind){
 let a=debris[nextParticle++%debris.length];a.p.copy(p);a.vel.copy(v);a.size=size;a.color=color;a.kind=kind;
 a.life=kind===2?.22:range(.34,.84);director.launch(a)
}
function updateFX(dt){
 let A=0,B=0,D=0,dummy=sprayMatrix;
 for(let a of debris){
  if((a.life-=dt)<=0)continue;
  a.vel.y-=dt*9.81;a.p.addScaledVector(a.vel,dt);
  if(a.p.y<-.024)continue;
  let r=a.size*min(1,a.life*6);
  dummy.position.copy(a.p);dummy.scale.set(r,r*(a.kind===2?6:a.kind?2.45:1.28),r*.81);
  dummy.quaternion.setFromUnitVectors(up,sprayVelocity.copy(a.vel).normalize());dummy.updateMatrix();
  if(a.kind===2){if(B<60)sparkMesh.setMatrixAt(B++,dummy.matrix)}
  else if(a.kind===1)drops.setMatrixAt(D++,dummy.matrix);
  else{flecks.setColorAt(A,soilColor.setHex(a.color));flecks.setMatrixAt(A++,dummy.matrix)}
 }
 
 for(let [batch,count] of [[drops,D],[flecks,A],[sparkMesh,B]]){
  batch.count=count;if(!count)continue;
  const m=batch.instanceMatrix;m.clearUpdateRanges();m.addUpdateRange(0,count*16);m.needsUpdate=true;
  const c=batch.instanceColor;if(c){c.clearUpdateRanges();c.addUpdateRange(0,count*3);c.needsUpdate=true}
 }
 
}
// Fixed-step vehicle dynamics. Units are metres, seconds, newtons and radians.
