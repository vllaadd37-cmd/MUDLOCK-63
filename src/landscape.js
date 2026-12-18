const region=regionLayout(mapIndex),{sites,roads}=region,staticObstacles=[];
const tileSize=48,tiles=new Map(),roadBins=new Map(),tileKey=(u,v)=>(u+60)*128+v;
for(let {pts,kind=0} of roads)for(let i=1;i<pts.length;i++){
 const a=pts[i-1],b=pts[i],dx=b.x-a.x,ds=b.s-a.s;
 const inv=1/max(.001,dx*dx+ds*ds),il=sqrt(inv),e={x:a.x,s:a.s,dx,ds,inv,il,kind,f:(i-1)/(pts.length-1),step:1/(pts.length-1)};
 for(let u=floor((min(a.x,b.x)-15)/24);u<=floor((max(a.x,b.x)+15)/24);u++)
 for(let v=floor((min(a.s,b.s)-15)/24);v<=floor((max(a.s,b.s)+15)/24);v++){
  const id=tileKey(u,v);if(!roadBins.has(id))roadBins.set(id,[]);roadBins.get(id).push(e)
 }
}
// Reuse one sample for all terrain callers. Hot suspension queries allocate nothing.
const roadProbe={kind:0,f:0,offset:0,blend:0};
function roadGap(x,s,probe=null){
 let d=225,rival=225,cur=null,ct=0,offset=0,list=roadBins.get(tileKey(floor(x/24),floor(s/24)));
 if(list)for(let e of list){
  const a=x-e.x,b=s-e.s,t=clamp((a*e.dx+b*e.ds)*e.inv);
  const k=(a-e.dx*t)**2+(b-e.ds*t)**2;
  if(k<d){
   if(probe&&cur&&e.kind!==cur.kind)rival=d;
   d=k;cur=e;if(probe){ct=t;offset=(a*e.ds-b*e.dx)*e.il}
  }else if(probe&&cur&&e.kind!==cur.kind)rival=min(rival,k)
 }
 const distance=sqrt(d);
 if(probe){
  probe.kind=cur?.kind||0;probe.f=cur?cur.f+ct*cur.step:0;probe.offset=offset;
  probe.blend=probe.kind?smooth(.25,4.6,sqrt(rival)-distance):0
 }
 return distance
}
function nearestHub(x,s){
 let best=sites[0],d=Infinity;
 for(const q of sites){let z=(q.x-x)**2+(q.s-s)**2;if(z<d){d=z;best=q}}
 return best
}
function hubGap(x,s){const q=nearestHub(x,s);return sqrt((q.x-x)**2+(q.s-s)**2)}
function corridor(x,s){return min(roadGap(x,s),hubGap(x,s)-26)}
const riverGap=(x,s)=>abs(s-region.river(x,s<0?1:0));
const heightRange=[13,22,9,18,5,15,21,7,24][mapIndex],mudFactor=[.77,.5,.42,.31,1,.77,.46,.34,.46][mapIndex];
function highland(x,s){
 return .8+heightRange*(noise(x*.0041,s*.0043)*.71+noise(x*.009,s*.012)*.27)
}
for(let q of sites)q.y=highland(q.x,q.s);
const trailMix=(f,d)=>smooth(.09,.23,f)*(1-smooth(.77,.91,f))*(1-smooth(4.15,9.2,d));
function roughTrail(d,kind,f,offset){
 if(kind===0||d>=9.2)return 0;
 const t=trailMix(f,d),track=abs(offset-.19*sin(f*48));
 if(kind===1){
  const shelf=.36*bell(f-.38,.038)+.42*bell(f-.59,.044)-.30*bell(f-.70,.047);
  return t*(2.95*bell(f-.50,.30)+shelf+.19*sin(f*65)*cos(offset*.64))
 }
 if(kind===2){
  const rut=.33*bell(track-1.06,.63),dips=.43*bell(f-.36,.082)+.57*bell(f-.65,.112);
  return -t*(dips+rut+.13*(.5+.5*sin(f*94+offset*.64)))
 }
 return t*(1.70*bell(f-.50,.33)+.19*sin(f*55)+clamp(offset*.124,-.40,.40)*sin(f*13));
}
function sampleLand(x,s,d,hub,h){
 const bank=riverGap(x,s),outside=smooth(3,13,d),b=highland(x,s),q=noise(x*.38,s*.4);
 const rough=noise(x*.044,s*.044)-.5;
 let y=b+rough*(.78+outside*3.2)+(q-.5)*(.115+outside*.51);
 y-=.096*bell(d-1.1,.5);
 if(roadProbe.kind)y+=roadProbe.blend*roughTrail(d,roadProbe.kind,roadProbe.f,roadProbe.offset);
 const crossing=smooth(4,9,d);
 const stream=mapIndex===4?17:10.5;
 const bottom=mix(-.26,-.88,crossing)+.09*q;
 y=mix(bottom,y,smooth(stream,stream+52+heightRange*2,bank));
 const swamp=noise(x*.016+71,s*.019+5);
 if(mapIndex===4)y=mix(y,-.22+.27*q,smooth(.63,.94,swamp)*smooth(14,32,bank));
 y+=smooth(1148,1212,max(abs(x),abs(s)))*22;
 return approaches(mix(hub.y,y,smooth(30,86,h)),x,s)
}
function softness(x,s){
 if(spanSurface(x,s))return 0;
 const d=roadGap(x,s,roadProbe),r=riverGap(x,s),h=hubGap(x,s),kind=roadProbe.kind,f=roadProbe.f;
 const routeWet=kind?roadProbe.blend*trailMix(f,d)*(kind===2?.45+.2*bell(d-1.06,.77):kind===1?-.21:-.075):0;
 return clamp((.05+mudFactor*(.14+.66*smooth(.33,.86,noise(x*.016+71,s*.019+5))+.19*noise(.43*x,.47*s))
  +.12*bell(d-1,.65)+.14*smooth(4,10,d)+.28*(1-smooth(12,30,r))+routeWet)*smooth(24,42,h),0,.96)
}
const cells=lean?48:64,stride=cells+1,spacing=tileSize/cells;
const surfaceMat=pbr(0xffffff,{...soil,vertexColors:true,roughness:.87,normalScale:new T.Vector2(.68,.68)});
naturalGroundMaterial(surfaceMat);
const groundTints=biome.palette.map(c=>new C(c)),yardTint=new C(winter?0x9fadb4:0x837464),snowTint=new C(0xe4ebf3);
const gravelTint=new C(winter?0xa9a8a3:0xb49472),rockTint=new C(winter?0x78858e:0x8d7c68),loamTint=new C(winter?0x777f87:0x4d3829);
const tileIndices=[];
for(let j=1;j<=cells;j++)for(let i=1;i<=cells;i++){
 const k=j*stride+i;tileIndices.push(k-stride-1,k-stride,k-1,k-1,k-stride,k)
}
function ground(x,s){
 if(spanSurface(x,s))return .697;
 const u=floor(x/tileSize),v=floor(s/tileSize),tile=tiles.get(tileKey(u,v));
 if(!tile){
  const site=nearestHub(x,s);
  return sampleLand(x,s,roadGap(x,s,roadProbe),site,hypot(x-site.x,s-site.s))
 }
 const fx=(x-u*tileSize)/spacing,fs=(s-v*tileSize)/spacing,i=min(cells-1,floor(fx)),j=min(cells-1,floor(fs)),a=fx-i,b=fs-j;
 const p=tile.geo.attributes.position.array,k=(j*stride+i)*3+1,delta=3*stride;
 return a+b<=1?p[k]*(1-a-b)+p[k+3]*a+p[k+delta]*b:p[k+delta+3]*(a+b-1)+p[k+3]*(1-b)+p[k+delta]*(1-a)
}
// Sparse digging per streamed tile. Geometry, wheel-contact sampling and shading share heights.
const rutCache=new Map(), rutKeep=80;
function rutAt(x,s){
 const u=floor(x/tileSize),v=floor(s/tileSize),m=rutCache.get(tileKey(u,v));
 if(!m)return 0;
 const fx=(x-u*tileSize)/spacing,fs=(s-v*tileSize)/spacing,i=min(cells-1,floor(fx)),j=min(cells-1,floor(fs)),a=fx-i,b=fs-j;
 const k=j*stride+i,d=k=>m.get(k)||0;
 return a+b<=1?d(k)*(1-a-b)+d(k+1)*a+d(k+stride)*b:d(k+stride+1)*(a+b-1)+d(k+1)*(1-b)+d(k+stride)*(1-a)
}
function buildTile(u,v){
 const id=tileKey(u,v),x0=u*tileSize,s0=v*tileSize,root=group(scene),points=new Float32Array(stride*stride*3),uv=new Float32Array(stride*stride*2),colors=new Float32Array(stride*stride*3),obs=[];
 let seed=(biome.seed+Math.imul(id,0x9e3779b9))>>>0;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const col=new C(),[brown,grass,wet,dirt]=groundTints;
 for(let j=0;j<=cells;j++)for(let i=0;i<=cells;i++){
  const x=x0+i*spacing,s=s0+j*spacing,q=noise(x*.53,s*.41),d=roadGap(x,s,roadProbe),site=nearestHub(x,s),h=sqrt((site.x-x)**2+(site.s-s)**2);
  const kind=roadProbe.kind,along=roadProbe.f,blend=roadProbe.blend;
  const y=sampleLand(x,s,d,site,h),width=mix(3.15,kind===3?2.3:kind===2?3.7:3.15,blend);
  const long=noise(x*.045+44,s*.047+26),patch=noise(x*.172,s*.173),scuff=bell(d-1.10,kind===2?.75:.55);
  const outside=smooth(width,width+1.8,d+.76*(q-.5)),fade=1-outside;
  const ix=j*stride+i,p=ix*3,t=ix*2;
  points[p]=x;points[p+1]=y;points[p+2]=-s;uv[t]=x*.48;uv[t+1]=s*.45;
  col.copy(dirt).lerp(brown,q).lerp(wet,clamp(.71*scuff+.38*long));
  col.lerp(gravelTint,fade*(.20+.38*(1-scuff))*patch*(1-blend));
  if(kind===1)col.lerp(rockTint,fade*blend*(.4+.45*patch));
  else if(kind===2)col.lerp(loamTint,fade*blend*(.40+.46*trailMix(along,d)));
  col.lerp(grass,outside*(.54+.41*patch));
  if(winter)col.lerp(snowTint,.77*outside+(.09+.12*outside)*q);
  col.lerp(yardTint,(1-smooth(18,28,h))*.81);
  col.lerp(wet,.6*(1-smooth(-.2,.52,y)));
  col.multiplyScalar(.70+.26*q+.24*noise(x*1.91,s*2.1)+.13*long);colors[p]=col.r;colors[p+1]=col.g;colors[p+2]=col.b
 }
 const geo=geometry(points,tileIndices,uv,null,colors),land=mesh(root,geo,surfaceMat,0,0,0,false);
 const t={root,geo,obs,u,v,land,base:geo.attributes.position.array.slice(),tints:colors.slice(),changed:new Set()};
 tiles.set(id,t);
 const restore=rutCache.get(id);if(restore){for(const [k,depth] of restore)alterRut(t,k,depth);flushTrail()}
 dressTile(root,x0,s0,tileSize,rng,obs)
}
const dirty=new Set();
function alterRut(t,k,depth){
 const attrs=t.geo.attributes,p=k*3,shade=1-min(.65,depth*1.18);
 attrs.position.setY(k,t.base[p+1]-depth);
 attrs.color.setXYZ(k,t.tints[p]*shade,t.tints[p+1]*shade*.94,t.tints[p+2]*shade*.85);
 for(const j of [k,k-1,k+1,k-stride,k+stride])if(j>=0&&j<stride*stride)t.changed.add(j);
 dirty.add(t)
}
function stampWheel(w,amount=.01){
 if(w.depth<.07||spanSurface(w.X,w.S))return;
 const x=w.X,s=w.S,wx=Math.round(x/spacing),ws=Math.round(s/spacing);
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  const gx=wx+i,gs=ws+j,d=bell(gx*spacing-x,.68)*bell(gs*spacing-s,.76);
  if(d<.075)continue;
  const u=floor(gx/cells),v=floor(gs/cells),lx=gx-u*cells,lz=gs-v*cells;
  for(let dv=0;dv<=(lz===0?1:0);dv++)for(let du=0;du<=(lx===0?1:0);du++){
   const id=tileKey(u-du,v-dv),tile=tiles.get(id);if(!tile)continue;
   const k=(lz+dv*cells)*stride+lx+du*cells;
   let changes=rutCache.get(id);if(!changes){changes=new Map();rutCache.set(id,changes)}
   const before=changes.get(k)||0,cap=.45,next=min(cap,before+amount*d*(1-before/.49));
   if(next-before<.00014)continue;
   changes.set(k,next);alterRut(tile,k,next)
  }
 }
 if(rutCache.size>rutKeep)for(const k of rutCache.keys())if(!tiles.has(k)){rutCache.delete(k);break}
}
function flushTrail(){
 for(const t of dirty){
  const a=t.geo.attributes,p=a.position;
  let lo=Infinity,hi=0;
  for(const k of t.changed){
   const i=k%stride,j=floor(k/stride),l=i>0?k-1:k,r=i<cells?k+1:k,up=j>0?k-stride:k,dn=j<cells?k+stride:k;
   const nx=(p.getY(l)-p.getY(r))/((r-l)*spacing),nz=(p.getY(dn)-p.getY(up))/((dn-up)*spacing/stride),mag=hypot(nx,1,nz);
   a.normal.setXYZ(k,nx/mag,1/mag,nz/mag);lo=min(lo,k);hi=max(hi,k);
  }
  for(const attr of [p,a.normal,a.color]){attr.addUpdateRange(lo*3,(hi-lo+1)*3);attr.needsUpdate=true}
  t.changed.clear()
 }
 dirty.clear()
}
let lastTile=-1,pending=[];
function streamWorld(x,s,initial=false){
 const u=floor(x/tileSize),v=floor(s/tileSize),center=tileKey(u,v),rad=lean?2:3;
 let changed=false;
 if(lastTile!==center||initial){
  lastTile=center;pending=[];changed=true;
  for(let [id,t] of tiles){
   if(max(abs(u-t.u),abs(v-t.v))<=rad)continue;
   scene.remove(t.root);t.root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});t.geo.dispose();tiles.delete(id);dirty.delete(t)
  }
  for(let i=-rad;i<=rad;i++)for(let j=-rad;j<=rad;j++){
   if(!tiles.has(tileKey(u+i,v+j)))pending.push([u+i,v+j,i*i+j*j])
  }
  pending.sort((a,b)=>a[2]-b[2])
 }
 let n=0;
 // Load the 3×3 driveable neighborhood synchronously; stream outer tiles on subsequent frames.
 while(pending.length&&(n<1||pending[0][2]<=2)){
  const [a,b]=pending.shift();buildTile(a,b);changed=true;n++
 }
 if(changed){
  trees.length=blockers.length=0;
  for(let o of staticObstacles)if(abs(o.x-x)<118&&abs(o.s-s)<118)blockers.push(o);
  for(let t of tiles.values())if(abs(u-t.u)<=1&&abs(v-t.v)<=1)for(let o of t.obs){blockers.push(o);if(!o.low)trees.push(o)}
 }
}
scene.fog.density=(lean?.017:.0125)*(mapIndex===4?1.46:1);
const air={rain:precipitation()};
function reflectionDetail(b){}
function limitView(){
 for(let b of region.spans)b.root.visible=abs(b.x-state.x)<200&&abs(b.s-state.s)<200;
 for(let t of tiles.values()){
  const d=hypot((t.u+.5)*tileSize-state.x,(t.v+.5)*tileSize-state.s);
  t.root.visible=d<(lean?132:184)
 }
}
// Timber decks sit above the riverbed. The abutments use the same ramp as the tyre contact mesh.
function spanSurface(x,s){
 for(const b of region.spans){
  let dx=x-b.x,ds=s-b.s;
  if(abs(dx)>60||abs(ds)>60)continue;
  if(abs(dx*b.fs-ds*b.fx)<=3.72&&abs(dx*b.fx+ds*b.fs)<=b.half)return true
 }
 return false
}
function approaches(y,x,s){
 for(const b of region.spans){
  let dx=x-b.x,ds=s-b.s;
  if(abs(dx)>60||abs(ds)>60)continue;
  const across=abs(dx*b.fs-ds*b.fx),along=abs(dx*b.fx+ds*b.fs)-b.half;
  if(across>12||along>22)continue;
  const ramp=smooth(-7,-.6,along)*(1-smooth(2,21,along))*(1-smooth(4,11,across));
  y=mix(y,.68,ramp);
  if(along<0&&across<3.8)y=min(y,.65)
 }
 return y
}
function buildTrailMarkers(){
 const woodMark=pbr(0x63503c,{...bark,roughness:.87}),bolt=flat(0xbec7bd);
 for(const r of region.trails){
  const start=r.pts[0],next=r.pts[r.kind===3?11:3],x=(start.x+next.x)*.5,s=(start.s+next.s)*.5;
  const main=region.sites[1],len=hypot(main.x,main.s),a=r.lateral<0?-1:1;
  const fx=main.x/len,fs=main.s/len;
  let xx=x+a*fs*6.2,ss=s-a*fx*6.2,score=Infinity;
  // Place the sign between the verge and the tree line, not across another nearby fork.
  for(let j=-8;j<=8;j+=1)for(let k=4;k<=14;k+=.5){
   const tx=x+a*fs*k+fx*j,ts=s-a*fx*k+fs*j,d=roadGap(tx,ts);
   const cost=abs(d-5.12)*3+abs(k-6.2)*.035+abs(j)*.06;
   if(cost<score){score=cost;xx=tx;ss=ts}
  }
  const sign=group(scene,xx,ground(xx,ss),-ss);
  sign.rotation.y=-Math.atan2(fx,fs);
  slab(sign,.16,2.6,.15,woodMark,-1.29,1.28,0,.014);
  slab(sign,.16,2.6,.15,woodMark,1.29,1.28,0,.014);
  slab(sign,3,.94,.14,woodMark,0,2.01,0,.025);
  const signTexture=tex(canvas(512,160,(g,w,h)=>{
   g.fillStyle='#172220';g.fillRect(0,0,w,h);
   g.strokeStyle=r.ink;g.lineWidth=6;g.strokeRect(11,11,w-22,h-22);
   g.fillStyle=r.ink;g.font='bold 24px sans-serif';g.fillText('МАРШРУТ '+String(r.kind).padStart(2,'0'),36,52);
   g.fillStyle='#fff4db';g.font='bold 34px sans-serif';g.fillText(r.name,36,108);
   g.fillStyle=r.ink;g.font='bold 57px sans-serif';g.fillText(a<0?'‹':'›',430,106)
  }),true,false);
  mesh(sign,new T.PlaneGeometry(2.91,.87),flat(0xffffff,{map:signTexture}),0,2.01,.076,false);
  for(const vx of [-1.29,1.29])for(const vy of [1.62,2.39])slab(sign,.052,.052,.025,bolt,vx,vy,.09,.004);
  bake(sign);
  sign.visible=true;
  r.marker=sign;
 }
}
function buildCrossings(){
 buildTrailMarkers();
 const plank=pbr(0x92694a,{...bark,roughness:.84}),rail=pbr(0x574837,{...bark}),cap=flat(0xffbd30),band=flat(0x1e282b);
 for(const b of region.spans){
  const root=group(scene,b.x,0,-b.s);root.rotation.y=-Math.atan2(b.fx,b.fs);b.root=root;
  const n=Math.ceil(b.half*2/.34),step=2*b.half/n;
  for(let j=0;j<n;j++)slab(root,7.5,.19,step-.012,plank,0,.602+.008*sin(j*15),-b.half+step*(j+.5),0);
  for(let sign of [-1,1]){
   for(let y of [.35,.98])slab(root,.14,.19,2*b.half,rail,3.62*sign,y,0,0);
   const count=Math.ceil(2*b.half/4);
   for(let j=0;j<=count;j++){
    const z=-b.half+2*b.half*j/count,edge=j===0||j===count,dx=3.63*sign;
    slab(root,.28,3.2,.28,rail,dx,-.22,z,0);
    slab(root,.29,.16,.29,cap,dx,1.31,z,0);
    if(edge)for(let k=0;k<4;k++)slab(root,.4,.18,.32,k%2?band:cap,dx,1.45+k*.18,z,0);
    staticObstacles.push({x:b.x+dx*b.fs-z*b.fx,s:b.s-dx*b.fx-z*b.fs,r:.21,low:true})
   }
  }
  bake(root)
 }
}
