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
const water=mesh(scene,new T.PlaneGeometry(3000,3000),waterMat,0,0,0,false);water.rotation.x=-PI/2;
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
 vertexShader:`uniform float clock;varying float fade;void main(){vec3 p=position;float end=mod(float(gl_VertexID),2.);p.y=mod(p.y-floor(end)*.18-clock*12.,13.)+end*.18;p.x-=mod(clock*.68,2.);p+=vec3(cameraPosition.x,cameraPosition.y-5.,cameraPosition.z);fade=smoothstep(.15,1.8,length(p-cameraPosition))*.22;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying float fade;void main(){gl_FragColor=vec4(.8,.87,.94,fade);}`})));rain.frustumCulled=false;
 return rain
}

