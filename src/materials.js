let seed=biome.seed;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const range=(a,b)=>mix(a,b,rand()),pick=a=>a[floor(rand()*a.length)];
let noiseTable=Float32Array.from({length:65536},()=>rand());
function noise(x,y,n=256){
 let i=floor(x),j=floor(y),u=x-i,v=y-j; u=u*u*(3-2*u);v=v*v*(3-2*v);
 let a=i&(n-1),b=(i+1)&(n-1),c=(j&(n-1))*256,d=((j+1)&(n-1))*256;
 return mix(mix(noiseTable[a+c],noiseTable[b+c],u),mix(noiseTable[a+d],noiseTable[b+d],u),v)
}
const gl=new T.WebGLRenderer({canvas:$('world'),antialias:!lean,powerPreference:'high-performance',alpha:false});
gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=biome.exposure;gl.shadowMap.enabled=!lean;gl.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.045,245),clock={value:0};
scene.fog=new T.FogExp2(biome.fog,biome.fogDensity);
function canvas(w,h,paint){let c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d',{willReadFrequently:true}),w,h);return c}
function tex(c,color=true,repeat=true){let t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
function grad(stops){return tex(canvas(128,128,g=>{let r=g.createRadialGradient(64,64,0,64,64,64);for(let [s,a] of stops)r.addColorStop(s,'rgba(255,255,255,'+a+')');g.fillStyle=r;g.fillRect(0,0,128,128)}),false,false)}
const halo=grad([[0,1],[.08,.72],[.24,.26],[.55,.067],[1,0]]),shade=grad([[0,1],[.43,.95],[.8,.4],[1,0]]);
document.querySelector('h1').style.maskImage='url('+canvas(256,256,g=>{g.fillRect(0,0,256,256);g.globalCompositeOperation='destination-out';for(let i=0;i<3400;i++){g.globalAlpha=range(.1,.77);g.fillRect(rand()*256,rand()*256,rand()*2.2,rand()*1.7)}}).toDataURL()+')';

// Material workshop. Periodic height fields generate albedo, tangent normals and roughness.
function surface(kind,N,strength){
 let H=new Float32Array(N*N),rgb=new Uint8ClampedArray(N*N*4),rough=rgb.slice(),norm=rgb.slice();
 for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k++){
  let u=i/N,v=j/N,f=(s,r=s)=>noise(u*s,v*r,min(s,r)),grain=rand()-.5;
  let a=f(4),b=f(16),c=f(64),d=f(128),L=0,h=0,r=.65,R,G,B;
  switch(kind){
   case 'soil':{
    let t=.37*a+.28*b+.2*c+.15*d;
    let chips=smooth(.625,.915,.43*c+.37*d+.2*noise(u*128+13,v*128+7,128));
    h=t+.059*grain+.17*chips;
    const grit=smooth(.42,.83,.67*c+.33*d);
    L=67+185*t+grain*35+25*grit+31*chips;R=L*1.056;G=L;B=L*.938;r=.28+.62*t+.16*grain+.10*chips;break}
   case 'stone':{
    let bands=.5+.5*sin(TAU*(v*8+.24*a+.12*b)+b*1.35),chips=smooth(.53,.89,c*.52+d*.48);
    h=.41*b+.23*c+.23*chips+.13*bands+.047*grain;
    L=147+46*b+27*bands+35*chips+19*grain;
    R=L*1.015;G=L;B=L*.966;r=.72+.24*c;break}
   case 'bark':{
    let warp=.04*b+.025*a+.006*c;
    let q=noise((u+warp)*32,v*4,32),ridge=noise((u+warp)*128,v*16,128);
    h=.6*q+.26*ridge+.19*d+.08*grain;L=20+90*h+grain*31+29*c;
    R=L;G=.82*L;B=.68*L;r=.86;break}
   case 'steel':{
    let p=smooth(.55,.74,b*.6+c*.22+a*.18+grain*.16);
    h=.53+c*.07+grain*.085-.23*p;L=170+grain*53+d*20+a*43;
    R=L-p*54;G=L-p*127;B=L-p*166;r=.38+p*.52+grain*.17;break}
   case 'tread':{
    let groove=(abs((v*8+abs(u-.5)*2)%1-.5)<.055||abs(u-.5)<.035)?1:0;
    h=.5-.35*groove+.1*grain;L=130+b*41+c*61+grain*40-42*groove;R=L;G=L;B=L;r=.71+.18*grain;break}
   case 'paint':{
    let sp=smooth(.816,.909,.36*a+.23*b+.24*c+.17*d+.12*grain);
    h=.47+sp*.1+grain*.025;L=241+grain*11+d*12;
    R=L-sp*140;G=L-sp*88;B=L-sp*60;r=.26+sp*.51+grain*.08;break}
  }
  let m=k*4;rgb[m]=R;rgb[m+1]=G;rgb[m+2]=B;rgb[m+3]=255;
  rough[m]=rough[m+1]=rough[m+2]=255*r;rough[m+3]=255;H[k]=h
 }
 const at=(i,j)=>H[(i+N)%N+N*((j+N)%N)];
 for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k+=4){
  let x=(at(i-1,j)-at(i+1,j))*strength,y=(at(i,j+1)-at(i,j-1))*strength,z=127/sqrt(x*x+y*y+1);
  norm[k]=128+x*z;norm[k+1]=128+y*z;norm[k+2]=128+z;norm[k+3]=255
 }
 const from=(buf,s=false)=>tex(canvas(N,N,g=>g.putImageData(new ImageData(buf,N,N),0,0)),s);
 return {map:from(rgb,true),normalMap:from(norm),roughnessMap:from(rough)}
}
const soil=surface('soil',512,4.7),bark=surface('bark',256,4),steel=surface('steel',256,2),rubber=surface('tread',256,1.3),paint=surface('paint',lean?256:512,1),stoneGrain=surface('stone',lean?128:256,3.2);
// World-space twist suppresses the regular texture grid without another texture fetch.
function naturalGroundMaterial(m,water=false){
 m.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vec2 w=position.xz;
    vec2 uvWarp=vec2(sin(.23*w.y+.11*w.x)+.67*sin(.67*w.x-.22*w.y),sin(.21*w.x-.09*w.y)+.65*sin(.56*w.y+.25*w.x));
    uvWarp*=.57;
    #ifdef USE_MAP
      vMapUv+=uvWarp;
    #endif
    #ifdef USE_NORMALMAP
      vNormalMapUv+=uvWarp;
    #endif
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv+=uvWarp;
    #endif`);
  if(water){
   shader.vertexShader='varying float heightWS;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n heightWS=position.y;');
   shader.fragmentShader='varying float heightWS;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor *= mix(0.39,1.1,smoothstep(0.,0.24,heightWS));');
  }
 };
 m.customProgramCacheKey=()=>water?'trail-wet':'trail-land';
 return m;
}
function pbr(color,opt={}){return new T.MeshStandardMaterial({color,...opt})}
function flat(color,opt={}){return new T.MeshBasicMaterial({color,...opt})}
function add(parent,obj,x=0,y=0,z=0){parent.add(obj);obj.position.set(x,y,z);return obj}
function group(p,x,y,z){return add(p,new T.Group(),x,y,z)}
function mesh(p,geo,mat,x,y,z,cast=true){let o=add(p,new T.Mesh(geo,mat),x,y,z);o.castShadow=cast;o.receiveShadow=true;return o}
function sprite(p,map,color,w,h,x,y,z,opacity=1,blend=T.AdditiveBlending){
 let o=add(p,new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,opacity,depthWrite:false,blending:blend,fog:false,toneMapped:false})),x,y,z);o.scale.set(w,h,1);return o
}
function panel(p,points,thick,mat,x,y,z,bevel=.012){
 const shape=new T.Shape(points.map(([a,b])=>new T.Vector2(a,b)));
 let geo=new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1});
 geo.translate(0,0,-thick/2);return mesh(p,geo,mat,x,y,z)
}
function slab(p,w,h,d,m,x,y,z,r=.018){
 r=min(w*.21,h*.21,d*.21,r);let a=w/2-r,b=h/2-r;
 return panel(p,[[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]],d-2*r,m,x,y,z,r)
}
function cyl(p,r,h,m,x,y,z,axis='y',n=16,r2=r){
 let o=mesh(p,new T.CylinderGeometry(r,r2,h,n),m,x,y,z);
 if(axis==='x')o.rotation.z=PI/2;if(axis==='z')o.rotation.x=PI/2;return o
}
function rod(p,a,b,r,m,segments=8,r2=r){
 let A=new V(...a),B=new V(...b),v=B.clone().sub(A),o=cyl(p,r,v.length(),m,...A.lerp(B,.5).toArray(),'y',segments,r2);
 o.quaternion.setFromUnitVectors(up,v.normalize());return o
}
function ring(p,R,r,m,x,y,z,axis='z',segments=32){
 let o=mesh(p,new T.TorusGeometry(R,r,8,segments),m,x,y,z);
 if(axis==='x')o.rotation.y=PI/2;if(axis==='y')o.rotation.x=PI/2;return o
}
function tube(p,pts,r,m,steps=24){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new V(...a))),steps,r,8,false),m)}
// Collapse rigid parts per material while keeping the four wheel hubs independent.
function bake(p){
 let bins=new Map();p.updateWorldMatrix(true,true);let inv=p.matrixWorld.clone().invert();
 p.traverse(o=>{if(o.isMesh){let list=bins.get(o.material)||[];list.push(o);bins.set(o.material,list)}});
 for(let [m,list] of bins){
  if(list.length<2)continue;
  const pos=[],normal=[],uv=[],ix=[];
  for(let o of list){
   let g=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)),k=pos.length/3;
   for(let [att,data] of [['position',pos],['normal',normal],['uv',uv]]){let a=g.attributes[att].array;for(let i=0;i<a.length;i++)data.push(a[i])}
   let ind=g.index;for(let i=0,n=ind?ind.count:g.attributes.position.count;i<n;i++)ix.push(k+(ind?ind.array[i]:i));o.removeFromParent();g.dispose()
  }
  mesh(p,geometry(pos,ix,uv,normal),m)
 }
}
function geometry(pos,indices,uv,normals,colors){
 const g=new T.BufferGeometry(),attr=(k,v,n=3)=>g.setAttribute(k,new T.Float32BufferAttribute(v,n));
 attr('position',pos);if(indices)g.setIndex(indices);if(uv)attr('uv',uv,2);
 if(normals)attr('normal',normals);else g.computeVertexNormals();if(colors)attr('color',colors);return g
}
function instances(p,geo,material,list,cast=true){
 if(!list.length)return;
 if(lean&&list.length>300)list=list.filter((e,i)=>i%3===0||geo.type==="IcosahedronGeometry"&&e[3]>.38);
 if(list.length>580||list.length>94&&cast){
  let chunks=new Map();for(let elt of list){let k=floor(elt[2]/22);if(!chunks.has(k))chunks.set(k,[]);chunks.get(k).push(elt)}
  if(chunks.size>1){for(let chunk of chunks.values())instances(p,geo,material,chunk,cast);return}
 }
 let im=add(p,new T.InstancedMesh(geo,material,list.length)),tmp=new T.Object3D();
 if(geo.type==='IcosahedronGeometry'&&list.length>60&&geo.attributes.position.count===240){
  list.sort((a,b)=>b[3]-a[3]);im.userData.rocks=list.map(q=>q[3]);im.userData.full=geo
 }
 list.forEach(([x,y,z,w,h,d,rx=0,ry=0,rz=0,tint],i)=>{
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();im.setMatrixAt(i,tmp.matrix);if(tint!==undefined)im.setColorAt(i,new C(tint))
 });im.castShadow=cast;im.receiveShadow=true;return im
}
// A hand-painted HDR-like environment for wet metal and tinted glass.
function environment(){
 let c=canvas(1024,512,(g,w,h)=>{
  let gradient=g.createLinearGradient(0,0,0,h);
  for(let [a,b] of [0,.32,.48,.51,.54,1].map((stop,i)=>[stop,biome.reflectionSky[i]]))gradient.addColorStop(a,b);
  g.fillStyle=gradient;g.fillRect(0,0,w,h);
  for(let i=0;i<Math.round(115*biome.pines);i++){
   let x=rand()*w,H=range(42,172),y=h*.51-H;g.fillStyle=pick(['#29332e','#364646','#1f2826']);
   g.fillRect(x-1,y,2,H);for(let j=0;j<68;j++){let q=j/68,b=range(.5,1.2)*q*H*.16;g.fillRect(x-b,y+q*H,b*2,3)}
  }
 });
 let t=tex(c);t.mapping=T.EquirectangularReflectionMapping;return t
}
scene.environment=environment();scene.environmentIntensity=.86;
const sunDir=new V(...biome.sunDir).normalize(),sky=mesh(scene,new T.SphereGeometry(195,40,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{sun:{value:sunDir},horizon:{value:new V(...biome.sky[0])},zenith:{value:new V(...biome.sky[1])},
  clouds:{value:new V(...biome.sky[2])},radiance:{value:new V(...biome.sky[3])},cloudCover:{value:biome.sky[4]}},
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;uniform vec3 sun,horizon,zenith,clouds,radiance;uniform float cloudCover;
 float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(12.37,72.05)))*19237.4);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(v);float a=max(0.,dot(d,sun)),h=max(d.y,0.);
 vec2 q=d.xz/(h+.16)*3.;float cloud=n(q)*.55+n(q*2.7)*.29+n(q*6.)*.16;
 vec3 c=mix(horizon,zenith,smoothstep(.0,.68,h));
 c=mix(c,clouds,smoothstep(.4,.82,cloud)*cloudCover);
 c+=radiance*(pow(a,9.)*.8+pow(a,80.)*3.+pow(a,520.)*6.+45.*smoothstep(.99967,.99987,a));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
}),0,0,0,false);sky.renderOrder=-10;
const sun=add(scene,new T.DirectionalLight(biome.sunColor,biome.sunPower));
sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:.5,far:93});sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.setScalar(quality===2?2048:1024);sun.shadow.bias=-.00032;sun.shadow.normalBias=.027;scene.add(sun.target);
add(scene,new T.HemisphereLight(...biome.hemisphere));
add(scene,new T.DirectionalLight(...biome.bounce),-7,5,-4);
// Track, increasing in the -Z direction. The height field also supplies the wheel collision mesh.
