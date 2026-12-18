const car=group(scene),body=group(car),rigid=group(body);
const enamel=new T.MeshPhysicalMaterial({color:0xf40c25,...paint,metalness:.31,roughness:.73,clearcoat:1,clearcoatRoughness:.086,envMapIntensity:1.87,normalScale:new T.Vector2(.22,.22)}),
 black=pbr(0x282b30,{metalness:.34,roughness:.44}),trim=pbr(0x303337,{...rubber,roughness:.78,normalScale:new T.Vector2(.12,.12)}),
 hardtop=pbr(0x323336,{...rubber,roughness:.81,normalScale:new T.Vector2(.09,.09)}),dark=pbr(0x090b0e,{roughness:.72}),
 iron=pbr(0x999d9e,{...steel,roughness:1.1,metalness:.72}),chrome=pbr(0xe3e6e9,{roughness:.24,metalness:.82,envMapIntensity:1.9}),
 machined=pbr(0xbcc0c5,{roughness:.3,metalness:.73,envMapIntensity:1.57}),onyx=pbr(0x191c20,{metalness:.53,roughness:.24}),
 glass=pbr(0x485762,{roughness:.105,metalness:.42,envMapIntensity:1.77,transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide}),
 tyre=pbr(0x292a2c,{...rubber,roughness:.91,normalScale:new T.Vector2(.31,.31)}),tread=pbr(0x333438,{...rubber,roughness:.9,normalScale:new T.Vector2(.18,.18)}),
 red=pbr(0xcd0c17,{metalness:.29,roughness:.34}),spring=pbr(0xff9a22,{...steel}),fabric=pbr(0x414044,{...rubber,roughness:1});
const running=flat(0xfff7dc,{toneMapped:false}),signal=flat(0xff971d,{toneMapped:false}),tail=pbr(0xe20706,{emissive:0xff0901,emissiveIntensity:.7}),reverse=pbr(0xffffff,{emissive:0xfff1de,emissiveIntensity:0});

// Droplet normals bend the canopy reflection on the windows.
glass.normalMap=tex(canvas(512,512,(g,w,h)=>{
 let saved=seed;g.fillStyle='rgb(128,128,255)';g.fillRect(0,0,w,h);
 for(let i=0;i<1580;i++){
  let r=.42+rand()**5*2.2,x=rand()*w,y=rand()*h;
  let b=g.createLinearGradient(x,y-r,x,y+r);b.addColorStop(0,'rgb(152,226,194)');b.addColorStop(.52,'rgb(130,131,255)');b.addColorStop(1,'rgb(98,49,188)');
  g.fillStyle=b;g.beginPath();g.ellipse(x,y,r*.84,r*range(.94,1.34),0,0,TAU);g.fill()
 }seed=saved
}),false);
glass.normalScale.set(.49,.49);
function label(p,can,w,h,x,y,z,ry=0,rx=0,basic=false){
 let m=(basic?flat:pbr)(0xffffff,{map:tex(can,true,false),transparent:true,alphaTest:.07,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 let o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z,false);o.rotation.order='YXZ';o.rotation.set(rx,ry,0,'YXZ');return o
}
const privacy=glass.clone();privacy.color.setHex(0x293943);privacy.opacity=.81;
const R=.465,TRACK=.914,BASE=1.332;
const roundRect=(x,y,w,h,r)=>[[x-w/2,y-h/2,r],[x+w/2,y-h/2,r],[x+w/2,y+h/2,r],[x-w/2,y+h/2,r]];
// Rolled hems and pressings. Fillets use a local radius at each corner.
function contour(points,n=5){
 let out=[];
 for(let i=0;i<points.length;i++){
  const [x,y,r=.02]=points[i];
  function delta(j){const [a,b]=points[(i+j+points.length)%points.length],dx=a-x,dy=b-y,k=min(.487,r/hypot(dx,dy));return [dx*k,dy*k]}
  const a=delta(-1),b=delta(1);
  if(!r){out.push(new T.Vector2(x,y));continue}
  for(let k=0;k<=n;k++){let t=k/n,u=(1-t)**2;out.push(new T.Vector2(x+u*a[0]+t*t*b[0],y+u*a[1]+t*t*b[1]))}
 }
 return out
}
function pressing(p,outline,holes,d,m,x=0,y=0,z=0,b=.004){
 const shape=new T.Shape(contour(outline));
 for(let inner of holes)shape.holes.push(inner.isPath||inner instanceof T.Path?inner:new T.Path(contour(inner)));
 const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:2,steps:1,curveSegments:24});
 g.translate(0,0,-d*.5);return mesh(p,g,m,x,y,z)
}
function flank(p,o,d,m,x,holes=[],bevel=.004){
 let b=pressing(p,o,holes,d,m,x,0,0,bevel);b.rotation.y=-PI/2;return b
}
// A succession of rounded cross sections gives the hood, cabin and doors their changing crown and tumblehome.
function shell(p,stations,mat){
 const pos=[],uv=[],ix=[],N=24;
 for(const [j,[z,x,y,w,h,r]] of stations.entries()){
  let section=contour(roundRect(x,y,w,h,r),5);
  for(let i=0;i<N;i++){
   let pt=section[i];pos.push(pt.x,pt.y,z);uv.push(i*3/N,z);
   let offset=pos.length/3-i-1,a=offset+i,b=offset+(i+1)%N;
   if(j){let stride=j===1?2*N+1:N;ix.push(a-stride,b-stride,a,a,b-stride,b)}
  }
  if(j===0||j===stations.length-1){
   let c=pos.length/3;pos.push(x,y,z);uv.push(.5,.5);
   for(let pt of section){pos.push(pt.x,pt.y,z);uv.push(pt.x,pt.y)}
   for(let i=0;i<N;i++){let a=c+1+i,b=c+1+(i+1)%N;ix.push(c,j?a:b,j?b:a)}

  }
 }

 return mesh(p,geometry(pos,ix,uv),mat)
}
function oval(p,x,y,z,w,h,d,m){
 const o=mesh(p,new T.SphereGeometry(1,24,12),m,x,y,z);
 o.scale.set(w,h,d);return o
}
function stamp(txt,w,h,style,color,edge){
 return canvas(w,h,(g,W,H)=>{
  g.font=style;g.textAlign='center';g.textBaseline='middle';
  g.translate(W*.5,H*.525);g.scale((W-14)/g.measureText(txt).width,1);
  if(edge){g.lineJoin='round';g.lineWidth=7;g.strokeStyle=edge;g.strokeText(txt,0,0)}
  g.fillStyle=color;g.fillText(txt,0,0)
 })
}
function buildWheel(){
 const p=new T.Group();
 const profile=[[.229,-.136],[.27,-.157],[.334,-.166],[.396,-.155],[.432,-.129],[.437,-.103],[.439,0],[.437,.103],[.432,.129],[.394,.155],[.333,.166],[.269,.157],[.23,.144],[.229,-.136]];
 mesh(p,new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),72),tyre).rotation.z=-PI/2;
 // Staggered split lugs, centre blocks and recessed sipes
 const blocks=[
  [[-.038,-.012],[-.014,-.017],[.038,-.013],[.041,.008],[.004,.016],[-.018,.012],[-.038,.017]],
  [[-.04,-.014],[.014,-.014],[.042,-.007],[.041,.015],[.006,.015],[-.01,.01],[-.038,.016]]
 ].map(shape=>{let o=panel(p,shape,.046,tread,0,0,0,.0036);o.removeFromParent();return o.geometry});
 for(let j=0;j<42;j++){
  const root=group(p);root.rotation.x=TAU*j/42;
  for(let i of [-1,0,1]){
   let o=mesh(root,blocks[(j+i+1)%2],tread,i*.091,.448,((j%2)-.5)*i*.022);
   o.rotation.y=.27*(i|| (j%2?1:-1));o.rotation.z=-i*.136;
   if(i){
    let edge=mesh(root,blocks[0],tyre,i*.142,.407,0);
    edge.rotation.z=-1.24*i;edge.rotation.x=i*.13;edge.scale.set(.73,.65,.82)
   }
  }
 }
 for(let r of [.251,.262,.275,.379,.389,.395])ring(p,r,.003,trim,r>.36?.156:.158,0,0,'x',56);
 const sidewall=canvas(768,768,g=>{
  g.translate(384,384);g.textAlign='center';g.font='bold 23px Arial';
  for(let [a,str] of [[0,'BFGoodrich'],[PI,'All-Terrain T/A'],[1.65,'KO2'],[-1.58,'LT285/70']]){
   for(let i=0;i<str.length;i++){
    g.save();g.rotate(a+(i-str.length/2)*.072);g.fillStyle='#111111';g.fillText(str[i],0,-228);
    g.fillStyle='#625f5a';g.fillText(str[i],0,-230);g.restore()
   }
  }
 });
 label(p,sidewall,1.04,1.04,.168,0,0,PI/2);
 // Machined five-split-spoke wheels with dark pockets, rotors and hub hardware
 cyl(p,.24,.286,onyx,0,0,0,'x',48);cyl(p,.225,.02,dark,.139,0,0,'x',48);
 cyl(p,.177,.019,iron,.15,0,0,'x',48);
 for(let r of [.13,.142,.156,.168])ring(p,r,.0025,black,.16,0,0,'x');
 ring(p,.235,.011,onyx,.155,0,0,'x',56);ring(p,.23,.004,machined,.167,0,0,'x',56);
 for(let i=0;i<5;i++){
  const arm=group(p);arm.rotation.x=TAU*i/5;
  let pattern=[[-.039,.044],[-.053,.139],[-.091,.204],[-.053,.217],[-.028,.187],[0,.139],[.028,.187],[.053,.217],[.091,.204],[.053,.139],[.039,.044]];
  for(let j=0;j<2;j++){
   let polish=[[-.026,.061],[-.049,.139],[-.075,.207],[-.059,.213],[-.026,.175],[0,.106],[.026,.175],[.059,.213],[.075,.207],[.049,.139],[.026,.061]];
   let face=panel(arm,j?polish:pattern,j?.003:.025,j?machined:onyx,.172+j*.019,0,0,j?.002:.005);
   face.rotation.y=PI/2;if(j)face.scale.set(.98,1,1)
  }
  panel(arm,[[-.024,.059],[0,.12],[.024,.059]],.004,onyx,.197,0,0,.002).rotation.y=PI/2;
  for(let z of [-.045,.045])cyl(arm,.006,.003,trim,.163,.148,z,'x',8)
 }
 cyl(p,.078,.05,onyx,.175,0,0,'x',20);ring(p,.041,.004,machined,.205,0,0,'x');
 for(let i=0;i<5;i++){
  let a=TAU*i/5;cyl(p,.011,.014,chrome,.206,.058*cos(a),.058*sin(a),'x',6)
 }
 label(p,stamp('Jeep',192,88,'bold 70px Arial','#e3e1d8'),.063,.029,.21,0,0,PI/2);
 bake(p);return p
}
const wheelPrototype=buildWheel();
const wheels=[];
for(let z of [-BASE,BASE])for(let x of [-TRACK,TRACK]){
 let pivot=group(car,x,0,z),spin=group(pivot),hub=add(spin,wheelPrototype.clone());
 if(x<0)hub.rotation.y=PI;
 wheels.push({pivot,spin,x,z,front:z<0,angle:0,w:0,depth:0,hit:false,load:0,slip:0,y:0,velocity:0})
}
// Wet mud builds up on the rotating wheels and lower body along the route.
const soilFilm={value:0};
for(let mat of [tyre,tread,enamel,black,trim]){
 mat.onBeforeCompile=shader=>{
  shader.uniforms.soilFilm=soilFilm;shader.uniforms.dirtPattern={value:soil.map};
  shader.vertexShader='varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;');
  const wheelMat=mat===tyre||mat===tread;
  shader.fragmentShader='uniform float soilFilm;uniform sampler2D dirtPattern;varying vec3 localP;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  vec2 duv=localP.xy*2.7+localP.zy*1.63;
  float gunk=texture2D(dirtPattern,duv).r;
  float cover=smoothstep(.15,.43,gunk)*soilFilm*`+(wheelMat?'0.92;':'(1.0-smoothstep(-.19,.43,localP.y+(gunk-.28)*.24));')+`
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.113,.06,.027)*(.53+1.3*gunk),cover);`)
  if(mat===enamel){
   // A narrow curved reflection of the wooded horizon across the pressed shoulder.
   shader.uniforms.canopy={value:scene.environment};
   shader.fragmentShader='uniform sampler2D canopy;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 nView=normalize(normal),eyeRay=normalize(vViewPosition);
    vec3 reflectedDir=inverseTransformDirection(reflect(-eyeRay,nView),viewMatrix);
    float sidePanel=smoothstep(.72,.87,abs(localP.x))*(1.-smoothstep(.495,.59,localP.y));
    float shoulder=smoothstep(.024,.225,localP.y+.023*sin(localP.z*4.4));
    reflectedDir.y+=sidePanel*(.16+.355*shoulder);
    vec2 uvSky=vec2(atan(reflectedDir.z,reflectedDir.x)*.15915494+.5,asin(clamp(reflectedDir.y,-1.,1.))*.31830988+.5);
    vec3 forestColour=texture2D(canopy,uvSky,2.4).rgb;
    float sheen=(.053+.155*pow(1.-clamp(dot(nView,eyeRay),0.,1.),2.))*(1.-cover);
    outgoingLight*=mix(.68+shoulder*.32,1.,1.-sidePanel);
    outgoingLight+=forestColour*sheen*${rigIndex===0?'vec3(1.,.51,.64)':'vec3(.8,.82,.84)'};
    #include <opaque_fragment>
   `);
  }
 };
 mat.customProgramCacheKey=()=>mat===enamel?'jl-clearcoat':mat===tyre||mat===tread?'wheel-grime':'body-grime'
}
const beams=[],flares=[];
const grilleMesh=pbr(0xc8cbcc,{map:tex(canvas(384,384,(g,W,H)=>{
 g.fillStyle='#07090c';g.fillRect(0,0,W,H);
 for(let i=0;i<32;i++)for(let j=0;j<24;j++){
  g.beginPath();for(let n=0;n<6;n++)g.lineTo(j*16+(i%2)*8+cos((n+.5)*PI/3)*8,12*i+sin((n+.5)*PI/3)*8);
  g.closePath();g.strokeStyle='#444549';g.lineWidth=2;g.stroke()
 }
})),metalness:.27,roughness:.48});
grilleMesh.map.repeat.set(2.36,2.4);
function frontClip(p){
 const slots=[];
 for(let i=-3;i<=3;i++)slots.push(roundRect(.12*i,.262,.102,.41,.045));
 for(let d of [-1,1])slots.push(new T.Path().absarc(d*.589,.29,.145,0,TAU,false));
 const face=pressing(p,[[-.734,-.015,.088],[.734,-.015,.088],[.775,.307,.14],[.758,.48,.104],[.69,.526,.082],[-.69,.526,.082],[-.758,.48,.104],[-.775,.307,.14]],slots,.095,enamel,0,0,-1.965,.011);
 const v=face.geometry.attributes.position;
 for(let i=0;i<v.count;i++){
  const h=v.getY(i),x=v.getX(i);v.setZ(i,v.getZ(i)+.053*(x/.768)**4+.039*(1-h/.54)**2)
 }
 face.geometry.computeVertexNormals();
 slab(p,.958,.478,.032,grilleMesh,0,.26,-1.912);
 for(let i=-3;i<=3;i++){
  const lining=pressing(p,roundRect(.12*i,.26,.102,.41,.045),[roundRect(.12*i,.26,.078,.385,.034)],.011,onyx,0,0,-2.015,.001);
  const b=lining.geometry.attributes.position;
  for(let j=0;j<b.count;j++)b.setZ(j,b.getZ(j)+.053*(b.getX(j)/.768)**4+.039*(1-b.getY(j)/.54)**2)
  const insert=pressing(p,roundRect(.12*i,.258,.092,.403,.043),[],.009,grilleMesh,0,0,-2.008,.001);
  const a=insert.geometry.attributes.position;
  for(let j=0;j<a.count;j++)a.setZ(j,a.getZ(j)+.053*(a.getX(j)/.768)**4+.039*(1-a.getY(j)/.54)**2)
 }
 // Radiused hood and twin heat extractors
 shell(p,[[-1.996,0,.508,1.371,.053,.025],[-1.954,0,.508,1.465,.113,.049],[-1.86,0,.49,1.523,.18,.059],[-1.62,0,.483,1.542,.228,.068],[-.913,0,.517,1.605,.205,.048],[-.815,0,.507,1.61,.2,.04]],enamel);
 shell(p,[[-1.813,0,.57,.353,.028,.012],[-1.68,0,.592,.687,.047,.021],[-1.42,0,.61,.812,.062,.025],[-.885,0,.628,.878,.064,.03],[-.81,0,.614,.906,.038,.015]],enamel);
 slab(p,1.582,.016,1.034,dark,0,.398,-1.331).rotation.x=-.023;
 slab(p,1.358,.38,1.145,dark,0,.201,-1.295,.047);
 slab(p,1.636,.149,.22,enamel,0,.536,-.686,.032);
 for(let i=-17;i<=17;i++)slab(p,.019,.01,.107,trim,i*.028,.611,-.686);
 const hoodTag=stamp('RUBICON',1024,176,'900 146px Arial Black','#252329','#111113');
 for(let sign of [-1,1]){
  const X=x=>x*sign,A=sign*PI/2;
  let tag=label(p,hoodTag,.821,.11,X(.791),.505,-1.322,A);
  tag.rotation.x=-.029;tag.rotation.y+=sign>0?.041:-.041;
  let vent=group(p,X(.276),.647,-1.238);vent.rotation.x=-.039;
  slab(vent,.164,.015,.327,red,0,-.008,0,.014);slab(vent,.14,.012,.311,trim,0,.004,0,.012);
  for(let i=0;i<8;i++)slab(vent,.102,.016,.018,black,0,.014,.036*i-.123);
  for(let z of [-.882,-.735])slab(p,.096,.018,.057,black,X(.566),.625,z);
  // Hood clasps and fender vents
  slab(p,.043,.144,.069,trim,X(.775),.424,-1.818,.012).rotation.x=-.21;
  for(let y of [.389,.463])cyl(p,.015,.09,black,X(.805),y,-1.815,'z',10);
  cyl(p,.013,.012,chrome,X(.803),.447,-1.79,'x',8);
  // Concentric optics, reflector, shield, lens and LED annulus
  let Xlamp=X(.589);
  cyl(p,.142,.082,dark,Xlamp,.29,-1.953,'z',48);
  cyl(p,.126,.029,chrome,Xlamp,.29,-1.987,'z',48);
  cyl(p,.114,.018,onyx,Xlamp,.29,-1.999,'z',48);
  ring(p,.13,.009,black,Xlamp,.29,-2.008);
  ring(p,.111,.008,running,Xlamp,.29,-2.013);
  ring(p,.078,.006,chrome,Xlamp,.29,-2.014);
  oval(p,Xlamp,.29,-2.013,.071,.071,.024,chrome);
  oval(p,Xlamp,.285,-2.028,.051,.041,.016,running);
  slab(p,.195,.012,.011,chrome,Xlamp,.303,-2.046);
  slab(p,.156,.009,.009,running,Xlamp,.311,-2.047);
 }
}
function frontBumper(p){
 const bevel=[[-1.01,.023,.034],[-.931,.089,.056],[-.529,.089,.052],[-.436,.051,.025],[.436,.051,.025],[.529,.089,.052],[.931,.089,.056],[1.01,.023,.034],[1.009,-.116,.038],[.897,-.189,.048],[.461,-.186,.066],[.333,-.209,.057],[-.333,-.209,.057],[-.461,-.186,.066],[-.897,-.189,.048],[-1.009,-.116,.038]];
 pressing(p,bevel,[],.22,trim,0,0,-2.102,.021);
 pressing(p,roundRect(0,-.071,.912,.222,.063),[],.148,black,0,0,-2.189,.019);
 pressing(p,[[-.62,-.161],[-.47,-.321],[.47,-.321],[.62,-.161]],[],.228,trim,0,0,-2.044,.019);
 slab(p,.432,.084,.058,iron,0,-.072,-2.263);
 slab(p,.363,.04,.019,dark,0,-.072,-2.297);
 for(let i=-3;i<=3;i++)slab(p,.052,.082,.012,black,.128*i,-.253,-2.165).rotation.z=.26;
 for(let d of [-1,1]){
  let s=group(p);
  let edge=[[.514,-.097,.044],[.515,.008,.036],[.566,.049,.036],[.924,.047,.039],[.94,-.057,.05],[.867,-.124,.043],[.622,-.137,.052]];
  let cut=edge.map(([a,b,r])=>[.719+(a-.719)*.887,-.04+(b+.04)*.782,r*.85]);
  const flip=path=>path.map(([x,y,r])=>[x*d,y,r]);
  pressing(s,flip(edge),[flip(cut)],.038,enamel,0,0,-2.233,.005);
  pressing(s,flip(cut),[],.013,grilleMesh,0,0,-2.231,.002);
  cyl(s,.071,.024,onyx,.625*d,-.045,-2.247,'z',24);
  ring(s,.052,.005,chrome,.625*d,-.045,-2.264);oval(s,.625*d,-.045,-2.268,.038,.038,.012,running);
  tube(s,[[.339*d,.042,-2.148],[.339*d,.115,-2.14],[.339*d,.132,-2.056],[.339*d,.095,-2.017]],.022,red,16);
  cyl(s,.011,.016,chrome,.19*d,-.072,-2.302,'z',6)
 }
}
function arches(p,d){
 let arch=(points,x,depth,m,r=.008)=>flank(p,points,depth,m,x*d,[],r);
 for(let z of [-BASE,BASE]){
  const front=z<0;
  let upper=front?[[-.684,.189,.03],[-.587,.302,.11],[-.315,.338,.094],[.303,.338,.14],[.471,.253,.095],[.637,-.218,.06],[.598,-.25,.04]]:[[-.702,-.202,.025],[-.492,.207,.087],[-.334,.307,.108],[.327,.307,.115],[.503,.22,.115],[.669,-.157,.068],[.589,-.177,.031]];
  let inner=[[.558,-.114,.035],[.428,.155,.095],[.331,.226,.083],[-.316,.226,.11],[-.428,.155,.102]];
  let profile=[...upper,...inner,...front?[[-.497,.083,.045],[-.654,.103,.03]]:[[-.62,-.231,.046]]];
  let shape=profile.map(([u,y,r])=>[z+u,y,r]);
  arch(shape,.889,.399,trim,.014);
  let lip=shape.map(([u,y,r],j)=>[u,y+(j>=upper.length?.017:-.013),r]);arch(lip,1.092,.014,black,.004);
  let innerWall=front?[[-.649,.305],[-.572,.363],[.753,.405],[.783,-.162],[.618,-.183],[.41,.2],[-.412,.2],[-.649,.138]]:[[-.727,-.115],[-.711,.564],[.625,.564],[.625,-.122],[.542,-.122],[.335,.172],[-.375,.207]];
  arch(innerWall.map(([u,y])=>[z+u,y]),.747,.113,enamel);
  if(!front)arch([[-.574,-.178],[-.405,.228],[.36,.23],[.552,-.117],[.482,-.153],[.329,.148],[-.363,.144],[-.534,-.201]].map(([u,y])=>[z+u,y]),.844,.164,dark,.004);
  let tub=front?[[-.628,.134],[-.414,.257],[.356,.258],[.441,.183],[.602,-.112],[.553,-.094],[.397,.144],[.281,.178],[-.292,.178],[-.445,.114]]:[[-.59,-.116],[-.411,.198],[-.302,.265],[.292,.265],[.422,.183],[.593,-.133],[.514,-.109],[.367,.135],[.271,.172],[-.279,.172],[-.4,.13],[-.536,-.139]];
  arch(tub.map(([u,y])=>[z+u,y]),.882,.354,dark,.004);
  if(!front)arch([[-.639,.597],[.591,.585],[.603,.203],[.505,.201],[.317,.3],[-.319,.3],[-.541,.199],[-.62,-.175],[-.712,-.195]].map(([u,y])=>[z+u,y]),.837,.077,enamel);
 }
 let lamp=group(p,d*.933,-.002,-.027);lamp.rotation.x=-.19;
 // Front side-markers sit flush with the sloping leading edge.
 lamp.position.set(d*.928,.209,-2.012);
 slab(lamp,.298,.071,.042,black,0,0,0);
 slab(lamp,.237,.037,.015,running,-d*.018,.006,-.03);
 slab(lamp,.041,.038,.012,signal,d*.12,.005,-.032);
 slab(p,.024,.044,.102,signal,d*1.103,.22,-1.944,.004).rotation.x=-.19;
}

// Window frames, rain gutters, detachable hardtop, exterior door skin and hinges
function greenhouse(p){
 const wind=group(p,0,.926,-.556);wind.rotation.x=.398;
 const outer=[[-.86,-.358,.05],[.86,-.358,.05],[.805,.361,.066],[-.805,.361,.066]];
 const inset=[[-.801,-.304,.063],[.801,-.304,.063],[.747,.308,.066],[-.747,.308,.066]];
 const pane=[[-.759,-.265,.046],[.759,-.265,.046],[.706,.278,.043],[-.706,.278,.043]];
 pressing(wind,outer,[inset],.065,enamel,0,0,0,.006);
 pressing(wind,inset,[pane],.042,trim,0,0,0,.004);
 pressing(wind,pane,[],.003,glass,0,0,-.013,0);
 for(let i=0;i<2;i++){
  const x=-.408+i*.727;
  cyl(wind,.026,.032,trim,x,-.323,-.071,'z');
  rod(wind,[x,-.32,-.079],[x+.178,-.229,-.072],.013,black);
  rod(wind,[x-.128,-.222,-.071],[x+.413,-.231,-.071],.013,dark)
 }
 shell(p,[[-.474,0,1.272,1.484,.044,.02],[-.399,0,1.285,1.624,.13,.06],[-.338,0,1.292,1.659,.141,.064],[.699,0,1.294,1.67,.147,.067],[1.807,0,1.28,1.677,.143,.062],[1.911,0,1.25,1.591,.113,.054],[1.938,0,1.216,1.542,.061,.029]],hardtop);
 for(let i=-3;i<=3;i++)slab(p,.058,.024,1.031,hardtop,i*.194,1.36,1.205,.01).rotation.x=.013;
 slab(p,.012,.014,1.043,trim,0,1.366,.122);
 slab(p,1.589,.013,.024,black,0,1.369,.664);
 for(let d of [-1,1]){
  const X=x=>d*x,A=d*PI/2;
  const door=[[-.526,-.171,.066],[-.437,-.234,.091],[.492,-.231,.118],[.638,-.127,.106],[.641,.567,.039],[-.519,.563,.036]];
  const surround=door.map(([u,y,r])=>[.06+(u-.06)*1.018,.164+(y-.164)*1.025,r]);
  flank(p,surround,.052,dark,X(.867));
  flank(p,door,.032,enamel,X(.884),[],.006);
  const sections=[[-.219,.447,.489,.909],[-.201,.473,.535,.919],[-.142,.498,.596,.925],[.049,.515,.627,.931],[.107,.517,.63,.933],[.133,.517,.63,.931],[.161,.517,.63,.932],[.309,.517,.63,.935],[.387,.517,.63,.932],[.482,.517,.63,.927],[.546,.505,.61,.914]];
  let skinPos=[],skinUV=[],skinIx=[];
  for(let [j,[y,left,right,x]] of sections.entries())for(let i=0;i<9;i++){
   let t=i/8,z=mix(-left,right,t),X0=mix(.904,x,1-Math.pow(2*t-1,8));
   skinPos.push(X(X0),y,z);skinUV.push(z,y);
   let k=9*j+i;if(i&&j)skinIx.push(...(d<0?[k-10,k-9,k-1,k-1,k-9,k]:[k-10,k-1,k-9,k-1,k,k-9]))
  }
  mesh(p,geometry(skinPos,skinIx,skinUV),enamel);
  flank(p,[[.632,.52],[.643,.52],[.643,-.123],[.618,-.157],[.625,-.123]],.008,trim,X(.915),[],.001);
  // Add a rolled shoulder and lower return to the flat stamping.
  shell(p,[[-.505,X(.9),.48,.013,.17,.006],[-.463,X(.903),.469,.031,.18,.015],[.579,X(.903),.469,.031,.18,.015],[.623,X(.898),.49,.018,.14,.008]],enamel);
  flank(p,[[-.856,.401],[-.812,.574],[-.542,.571],[-.54,-.227],[-.652,-.227]],.123,enamel,X(.821));
  const top=group(p,X(.885),.568,0);top.rotation.z=d*.091;
  function side(out,m,width,holes=[],off=0,b=.003){return flank(top,out,width,m,d*off,holes,b)}
  const frame=[[-.646,-.02,.04],[.65,-.02,.04],[.65,.72,.069],[-.335,.72,.057]];
  const gap=[[-.551,.042,.063],[.585,.042,.06],[.575,.653,.062],[-.298,.653,.067]];
  const glassShape=[[-.516,.066,.059],[.562,.066,.061],[.547,.625,.067],[-.285,.625,.064]];
  side(frame,enamel,.059,[gap]);side(gap,dark,.043,[glassShape]);side(glassShape,glass,.003,[],.011,0);
  const rear=[ [.656,.001,.012],[1.964,.001,.012],[1.908,.689,.089],[.66,.711,.048] ];
  const backLight=[[.759,.092,.064],[1.865,.092,.068],[1.817,.614,.071],[.759,.626,.057]];
  side(rear,hardtop,.064,[backLight]);side(backLight,privacy,.004,[],.012,0);
  side([[.708,.044],[1.919,.044],[1.862,.658],[.708,.673]],trim,.012,[backLight],.024);
  rod(p,[X(.835),1.283,-.385],[X(.843),1.283,1.825],.014,trim,12);
  for(let y of [-.092,.423]){
   slab(p,.023,.082,.157,red,X(.938),y,-.495,.014);slab(p,.038,.071,.149,enamel,X(.946),y,-.495,.014);cyl(p,.021,.129,enamel,X(.952),y,-.54);
   for(let z of [-.451,-.495])cyl(p,.008,.01,red,X(.97),y,z,'x',6)
  }
  cyl(p,.031,.027,black,X(.925),.426,.444,'x',20);slab(p,.058,.045,.244,black,X(.959),.426,.446);
  slab(p,.027,.063,.029,dark,X(.946),.426,.549);
  cyl(p,.017,.041,chrome,X(.938),.355,.538,'x');
  // Breakaway mirror and triangular mounting foot
  flank(p,[[-.576,.542],[-.486,.74],[-.398,.556]],.064,trim,X(.926));
  tube(p,[[X(.926),.58,-.489],[X(1.039),.621,-.487],[X(1.084),.713,-.493]],.03,trim,10);
  let mirror=group(p,X(1.096),.78,-.503);mirror.rotation.y=d*-.18;
  shell(mirror,[[-.076,0,0,.108,.107,.041],[-.055,0,0,.19,.177,.054],[.023,0,0,.235,.193,.054],[.06,0,0,.226,.183,.042]],trim);
  pressing(mirror,roundRect(0,0,.202,.16,.038),[],.009,chrome,0,0,.063,.003);
  rod(p,[X(.944),-.237,-.661],[X(.944),-.237,.709],.046,trim,12);
  slab(p,.171,.067,1.363,trim,X(.928),-.279,.031);
  let emblem=stamp('Jeep',256,134,'bold 104px Arial','#1e2021','#b86656');
  label(p,emblem,.149,.079,X(.907),.098,-.636,A);
  cyl(p,.038,.018,chrome,X(.894),.409,-.681,'x',24);cyl(p,.031,.014,red,X(.902),.409,-.681,'x',24);
  for(let i=0;i<3;i++)slab(p,.026,.012,.117,black,X(.899),.317+i*.022,-.725).rotation.x=.19;
  // Tubular rollover protection is inside the hardtop. Low intake on the passenger pillar.
  tube(p,[[X(.68),.077,-.479],[X(.69),.71,-.531],[X(.704),1.137,-.309],[X(.699),1.174,.731],[X(.701),1.095,1.571],[X(.693),.153,1.675]],.034,trim,40);
  rod(p,[X(.694),.213,.666],[X(.694),1.157,.666],.037,trim)
 }
 tube(p,[[.776,.411,-.91],[.85,.583,-.762],[.854,.735,-.652],[.812,1.179,-.458]],.047,black);
 slab(p,.109,.115,.137,trim,.828,1.18,-.483);
 for(let i=0;i<4;i++)slab(p,.093,.009,.012,black,.827,1.15+.02*i,-.556)
}
const steering=group(body,-.394,.67,-.271);
function cabin(p){
 slab(p,1.545,.177,2.025,trim,0,-.101,.261);
 slab(p,1.568,.29,.26,trim,0,.421,-.522,.058);
 slab(p,1.498,.159,.05,red,0,.44,-.374);
 slab(p,.321,.189,.04,dark,0,.461,-.338);
 for(let x of [-.671,.671,-.228,.228]){ring(p,.049,.008,chrome,x,.441,-.343);cyl(p,.044,.029,black,x,.441,-.352,'z')}
 slab(p,.239,.181,.881,black,0,.13,.088,.058);
 rod(p,[.06,.153,-.139],[.06,.346,-.108],.016,chrome);oval(p,.06,.346,-.108,.039,.037,.039,black);
 for(let sign of [-1,1]){
  let x=sign*.406;
  slab(p,.591,.161,.559,fabric,x,.151,.208,.072);
  slab(p,.537,.633,.143,fabric,x,.512,.438,.064).rotation.x=.12;
  for(let side of [-1,1]){
   oval(p,x+side*.231,.499,.376,.064,.31,.098,trim);
   rod(p,[x+side*.184,.278,.322],[x+side*.184,.767,.381],.008,red);
   cyl(p,.011,.158,chrome,x+side*.105,.853,.476)
  }
  slab(p,.322,.251,.161,trim,x,.977,.47,.061);
  slab(p,.35,.197,.133,trim,x,.881,1.514,.039);
  label(p,stamp('RUBICON',384,84,'bold 62px Arial','#ef4431'),.294,.047,x,.718,.361,PI);
  rod(p,[x,.25,1.198],[x,.813,1.54],.116,fabric)
 }
 slab(p,1.201,.554,.207,fabric,0,.489,1.459,.056);
 rod(p,[0,1.194,-.428],[0,1.071,-.389],.014,black);
 slab(p,.27,.078,.049,black,0,1.069,-.368,.017);
 steering.rotation.x=-.271;
 ring(steering,.197,.017,trim,0,0,0,'z',44);
 for(let i of [-1,1])rod(steering,[0,0,0],[.191*i,.003,0],.021,iron);
 rod(steering,[0,0,0],[0,-.183,0],.026,trim);cyl(steering,.077,.064,black,0,0,0,'z');
 bake(steering)
}

function tailgate(p){
 const back=group(p,0,.92,1.94);back.rotation.x=-.088;
 pressing(back,roundRect(0,0,1.737,.731,.066),[roundRect(0,.01,1.526,.602,.05)],.064,hardtop);
 pressing(back,roundRect(0,.01,1.526,.602,.05),[],.003,privacy,0,0,.023,0);
 for(let i=0;i<9;i++)rod(back,[-.751,.234-i*.054,.031],[.749,.234-i*.054,.031],.0013,trim,5);
 for(let x of [-.491,.491]){slab(back,.147,.079,.063,black,x,.298,.059);cyl(back,.021,.131,trim,x,.334,.086,'x')}
 rod(back,[.47,-.233,.063],[.128,-.101,.062],.015,trim);rod(back,[-.122,-.082,.071],[.427,-.135,.071],.011,dark);
 pressing(p,roundRect(0,.228,1.743,.696,.084),[],.26,enamel,0,0,1.854,.018);
 pressing(p,roundRect(0,.214,1.241,.644,.036),[],.049,trim,0,0,1.979);
 pressing(p,roundRect(0,.215,1.215,.626,.033),[],.058,enamel,0,0,1.983);
 for(let y of [.037,.417]){
  slab(p,.185,.063,.078,black,.536,y,2.053);
  cyl(p,.031,.123,trim,.604,y,2.072)
 }
 slab(p,.188,.041,.066,trim,-.505,.425,2.042);
 const lightshell=pbr(0x630611,{metalness:.15,roughness:.22});
 for(let d of [-1,1]){
  const lamp=group(p,d*.769,.284,2.046);
  pressing(lamp,roundRect(0,0,.248,.291,.051),[],.126,trim);
  pressing(lamp,roundRect(0,0,.211,.258,.039),[],.049,lightshell,0,0,.072);
  pressing(lamp,roundRect(0,0,.185,.222,.036),[roundRect(0,0,.137,.17,.025)],.01,tail,0,0,.102);
  slab(lamp,.115,.041,.016,reverse,0,-.041,.103);
  for(let i=0;i<3;i++)slab(lamp,.109,.011,.014,tail,0,.012+.022*i,.103);
  slab(lamp,.012,.128,.045,tail,d*.119,.018,.036)
 }
 cyl(p,.108,.264,black,-.747,.434,1.709,'x',36);cyl(p,.089,.014,onyx,-.883,.434,1.709,'x',32);
 // Spare carrier, centre brake lamp, rear camera
 slab(p,.57,.204,.117,black,0,.48,2.078);
 rod(p,[0,.582,2.079],[0,.987,2.079],.032,black);
 const spare=add(p,wheelPrototype.clone(),0,.47,2.217);spare.rotation.y=-PI/2;
 cyl(p,.046,.069,trim,0,.47,2.448,'z');cyl(p,.02,.012,chrome,0,.47,2.486,'z');cyl(p,.016,.009,dark,0,.47,2.498,'z');
 slab(p,.289,.076,.073,black,0,.984,2.128);slab(p,.247,.043,.012,tail,0,.986,2.174);
 // Molded three-piece rear bumper with tow eye
 pressing(p,[[-1.016,-.025,.044],[-.884,.054,.064],[-.573,.054,.048],[-.45,-.061,.077],[.45,-.061,.077],[.573,.054,.048],[.884,.054,.064],[1.016,-.025,.044],[.987,-.194,.047],[-.987,-.194,.047]],[],.197,trim,0,0,2.063,.024);
 for(let j=0;j<14;j++)slab(p,.032,.011,.091,black,j*.055-.353,-.029,2.115);
 for(let d of [-1,1])slab(p,.129,.036,.014,lightshell,d*.904,-.075,2.194);
 slab(p,.174,.094,.123,black,0,-.216,2.086);slab(p,.087,.058,.024,dark,0,-.211,2.153);
 ring(p,.051,.02,red,.605,-.199,2.173);
 cyl(p,.053,.286,iron,.774,-.244,1.975,'z');cyl(p,.042,.016,dark,.774,-.244,2.121,'z');
 const license=canvas(384,132,(g,w,h)=>{
  g.fillStyle='#ded9b8';g.fillRect(0,0,w,h);g.lineWidth=7;g.strokeStyle='#36382e';g.strokeRect(4,4,w-8,h-8);
  g.fillStyle='#171916';g.textAlign='center';g.font='bold 22px Arial';g.fillText('N O R T H L I N E',192,35);
  g.font='78px Impact';g.fillText('JL • 0063',192,110)
 });
 slab(p,.349,.144,.048,black,-.648,-.059,2.184);label(p,license,.32,.113,-.648,-.054,2.215)
}

const vehiclePaint=[0xd3192d,0xd78b29,0x788651,0x1683b3,0xd95922,0x316e67,0xcfc4a2,0x416faa,0xa84530,0xbf9a36,0x41634c,0x677c99];
const vehicleTall=rigIndex>=6;
const vehicleCockpit=rigIndex<4?[[-.343,1.02,-.743],[-.302,.537,-8.34]]:
 rigIndex<6?[[-.36,1.075,-.72],[-.30,.67,-8.34]]:
 rigIndex===6?[[-.36,1.47,-1.59],[-.30,.9,-8.34]]:
 [[-.385,1.50,-1.83],[-.30,.94,-8.34]];
const fleetNames=['EXPEDITION','RESCUE','FORESTRY','RALLY','RIDGETOP','TRAVERSE','WAYFARER','DROPSIDE','WATER SERVICE','RECOVERY','TIMBER','FIELD SERVICE','ISKRA MUNICIPAL','NORTH POST','STEPPE SPRINT','OUTPOST HAULER','WHITEOUT','BAR MOUNTAIN'];
const fleetNumber=String(vehicleIndex+1).padStart(2,'0');
enamel.color.setHex([0xeae2c6,0x677539,0xc85426,0x315980,0x277282,0x9a4238][vehicleIndex-12]??vehiclePaint[rigIndex]);
const ivory=pbr(0xb6b1a1,{roughness:.59,metalness:.13});
const cargoPaint=pbr(vehicleIndex>=12?enamel.color.getHex():(rigIndex===11?0xc4c7c8:vehiclePaint[rigIndex]),{...paint,roughness:.85,metalness:.19});
const railMetal=pbr(0x353e42,{roughness:.47,metalness:.66});
const canvasKhaki=pbr(0x817052,{...rubber,roughness:.92});
const woodHeart=pbr(0xaa8156,{...steel,roughness:.86});
const woodBark=pbr(0x514030,{...bark,roughness:1});
const hazard=pbr(0xe5ac53,{roughness:.52});
const cargoGlass=privacy.clone();cargoGlass.color.setHex(0x324856);cargoGlass.opacity=.88;
const redBrown=pbr(0x983523,{metalness:.4,roughness:.53});
const lightPositions={head:[.587,.29,-2.09],rear:[.768,.284,2.203],marker:[1.034,.215,-2.087]};
const stripeTexture=canvas(768,96,(g,w,h)=>{
 g.fillStyle='#252924';g.fillRect(0,0,w,h);
 for(let x=-h;x<w;x+=144){
  g.fillStyle='#ead19a';g.beginPath();g.moveTo(x+h,0);g.lineTo(x+h+72,0);
  g.lineTo(x+72,h);g.lineTo(x,h);g.closePath();g.fill();
 }
});
const identity=canvas(768,208,(g,w,h)=>{
 const lettering=rigIndex===3?'#263644':'#ede9dd';
 g.strokeStyle=lettering;g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);
 g.fillStyle=lettering;g.font='900 104px Arial';g.fillText(fleetNumber,30,126);
 g.fillRect(183,35,4,135);
 g.font='bold 41px Arial';g.textBaseline='middle';
 g.fillText('N O R T H L I N E',213,79);
 g.font='bold 27px Arial';g.fillText(fleetNames[rigIndex],215,143);
});
const newPlate=stamp('NL · '+fleetNumber+'63',448,120,'bold 94px Arial','#211f19');
const northlineMark=stamp('N O R T H L I N E',756,106,'bold 88px Arial','#d5d3c8');
function fleetSide(p,x,y,z,w=.51,h=.138){
 label(p,identity,w,h,-x,y,z,-PI/2);
 label(p,identity,w,h,x,y,z,PI/2);
}
function fleetPlate(p,x,y,z,front=false){
 slab(p,.347,.11,.027,ivory,x,y,z,.012);
 label(p,newPlate,.312,.095,x,y,z+(front?-.016:.016),front?PI:0);
}
function guard(p,z,y,rail,mid,mat=railMetal){
 tube(p,[[-rail,y-.1,z+.07],[-rail,y+.125,z],[-rail+.12,y+.18,z],
   [rail-.12,y+.18,z],[rail,y+.125,z],[rail,y-.1,z+.07]],.036,mat,28);
 for(const s of [-1,1])rod(p,[s*mid,y-.135,z+.085],[s*mid,y+.17,z],.033,mat);
}
function recoveryCan(p,x,y,z,mat=redBrown){
 slab(p,.142,.327,.278,mat,x,y,z,.018);
 for(const sign of [-1,1]){
  const k=x+sign*.074;
  rod(p,[k,y-.099,z-.079],[k,y+.07,z+.09],.006,black);
  rod(p,[k,y+.07,z-.08],[k,y-.099,z+.09],.006,black);
 }
 slab(p,.039,.035,.117,mat,x,y+.174,z-.011,.011);
 for(const s of [-1,1])slab(p,.042,.037,.023,mat,x,y+.153,z-.011+s*.052,.006);
 cyl(p,.026,.024,black,x,y+.171,z+.11);
}
function cargoCase(p,x,y,z,w,h,d,material=canvasKhaki){
 slab(p,w,h,d,material,x,y,z,.026);
 slab(p,w+.014,.043,d+.013,material,x,y+h/2,z,.014);
 for(const s of [-1,1]){
  slab(p,.029,h+.026,d+.015,trim,x+s*w*.28,y,z,.006);
  slab(p,.048,.042,.016,machined,x+s*w*.28,y+h*.04,z+d*.511,.002);
 }
}
function ledPod(p,x,y,z,w=.22){
 slab(p,w,.106,.082,onyx,x,y,z,.014);
 slab(p,w*.87,.064,.016,machined,x,y,z-.044,.008);
 for(const a of [-.26,0,.26])slab(p,w*.177,.043,.012,running,x+w*a,y,z-.055,.005);
}
function basket(p,y,z,wide=.78,length=1.85){
 const f=z-length/2,b=z+length/2;
 for(const s of [-1,1]){
  rod(p,[s*wide,y,f],[s*wide,y,b],.023,railMetal);
  tube(p,[[s*wide,y,f],[s*wide,y+.152,f+.06],[s*wide,y+.16,b-.08],[s*wide,y,b]],.021,railMetal,22);
  for(const u of [f+.32,z,b-.27])slab(p,.047,.157,.041,railMetal,s*wide,y+.072,u);
 }
 for(let i=0;i<8;i++){
  const a=f+length*i/7;
  rod(p,[-wide,y,a],[wide,y,a],i===0||i===7?.027:.018,black);
 }
}
function ladder(p,x,z,y0,y1){
 for(const s of [-1,1])rod(p,[x+s*.123,y0,z],[x+s*.123,y1,z],.018,railMetal);
 const n=Math.ceil((y1-y0)/.155);
 for(let i=0;i<=n;i++)rod(p,[x-.123,mix(y0,y1,i/n),z],[x+.123,mix(y0,y1,i/n),z],.012,machined);
}
function recoveryBoards(p,x,y,z,both=false){
 const root=group(p,x,y,z);
 root.rotation.z=PI/2;
 for(const s of both?[-1,1]:[1]){
  const k=s*.056;
  slab(root,1.18,.062,.263,hazard,0,k,0,.023);
  for(let i=-6;i<=6;i++)for(const v of [-1,1]){
   slab(root,.032,.025,.035,redBrown,i*.079,k+.034,v*.064,.005);
  }
  for(const a of [-.491,.491])slab(root,.034,.089,.267,trim,a,k,0,.005);
 }
}
function buildOriginal(p){
 for(const s of [-1,1]){
  slab(p,.129,.148,4.07,black,.48*s,-.196,0);
  arches(p,s);
 }
 frontClip(p);frontBumper(p);greenhouse(p);tailgate(p);cabin(p);
 if(rigIndex===0){
  basket(p,1.41,.72,.78,2.13);
  for(const x of [-.49,-.165,.165,.49])ledPod(p,x,1.572,-.337,.236);
  cargoCase(p,-.39,1.553,.83,.522,.247,1.23,railMetal);
  cargoCase(p,.29,1.513,1.016,.522,.164,.86);
  ladder(p,-.66,2.147,.72,1.567);
  recoveryCan(p,.668,.471,2.242);
 }else if(rigIndex===1){
  guard(p,-2.31,.193,.902,.405);
  basket(p,1.424,.71,.79,2.08);
  slab(p,1.463,.074,.232,onyx,0,1.525,-.244,.02);
  for(const s of [-1,1]){
   slab(p,.61,.058,.13,signal,s*.404,1.592,-.247,.009);
   slab(p,.874,.158,.02,ivory,s*.938,.093,.035).rotation.y=PI/2;
   ledPod(p,s*.679,.227,-2.258,.175);
  }
  cargoCase(p,0,1.566,1.11,1.33,.208,1.076,railMetal);
  ladder(p,.671,2.16,.70,1.59);
 }else if(rigIndex===2){
  const basketLength=1.85;
  basket(p,1.414,.84,.792,basketLength);
  cargoCase(p,0,1.618,.93,1.35,.295,1.42,canvasKhaki);
  for(const x of [-.678,.678])recoveryCan(p,x,.441,2.253);
  ledPod(p,0,1.552,-.114,.65);
  guard(p,-2.295,.16,.846,.502);
  tube(p,[[.89,.386,-1.02],[.93,.56,-.688],[.946,.98,-.611],[.905,1.34,-.503]],.06,railMetal);
  slab(p,.148,.122,.217,black,.908,1.346,-.514,.016);
 }else{
  guard(p,-2.309,.168,.813,.47,black);
  for(const x of [-.663,-.349,.349,.663])ledPod(p,x,.28,-2.309,.236);
  for(const s of [-1,1]){
   slab(p,.014,.226,1.025,ivory,s*.943,.235,.072,.008);
   rod(p,[s*.912,-.128,-.685],[s*1.024,-.194,-.43],.028,railMetal);
   rod(p,[s*1.024,-.194,-.43],[s*1.024,-.194,.532],.028,railMetal);
   rod(p,[s*1.024,-.194,.532],[s*.914,-.123,.718],.028,railMetal);
   slab(p,.053,.21,.057,trim,s*.923,-.261,1.861,.007);
  }
  slab(p,.876,.052,.17,railMetal,0,1.373,.153,.019);
  ledPod(p,0,1.447,.082,.832);
  rod(p,[-.62,1.34,1.58],[-.65,1.822,1.75],.009,trim,6,.004);
 }
 fleetSide(p,.955,rigIndex===1?.271:rigIndex===3?.251:.267,.043,
   rigIndex===3?.85:.492,rigIndex===3?.208:.127);
}
function truckFrame(p,heavy){
 const width=heavy?1.96:1.84;
 for(const s of [-1,1]){
  slab(p,.122,.171,4.36,black,s*.47,-.191,-.005,.009);
  slab(p,.27,.166,.66,railMetal,s*.727,-.114,.012,.019);
  slab(p,.313,.063,.764,trim,s*.863,-.261,.009,.012);
  for(let i=0;i<7;i++)slab(p,.235,.014,.04,railMetal,s*.879,-.224,.009+(i-3)*.099,.004);
  const face=s*(heavy?1.042:.994);
  for(const z of [-BASE,BASE]){
   const outline=[
    [-.703,-.198,.064],[-.602,.154,.129],[-.362,.329,.09],[.378,.329,.108],
    [.633,.137,.105],[.703,-.195,.058],[.563,-.202,.043],[.508,.097,.083],
    [.328,.212,.074],[-.308,.212,.075],[-.527,.084,.085],[-.56,-.199,.04]
   ].map(([k,y,r])=>[k+z,y,r]);
   flank(p,outline,.331,trim,s*.861,[],.013);
   flank(p,outline.map(([k,y,r])=>[k,y-.013,r]),.025,black,face,[],.005);
   slab(p,.284,.179,.057,trim,s*.884,-.257,z+.574,.009);
  }
 }
 for(const z of [-1.913,-.62,.62,1.93])slab(p,1.039,.13,.158,railMetal,0,-.16,z);
 slab(p,width,.216,.214,black,0,-.092,2.114,.036);
 slab(p,width*.618,.088,.241,railMetal,0,.017,2.124,.014);
 for (const s of [-1,1]){
  const x=s*(width*.413);
  slab(p,.284,.148,.08,onyx,x,.113,2.108,.016);
  slab(p,.224,.063,.015,tail,x,.141,2.156,.008);
  slab(p,.095,.023,.014,signal,x+s*.058,.09,2.154,.004);
  slab(p,.081,.023,.014,reverse,x-s*.059,.09,2.154,.004);
  ring(p,.04,.013,redBrown,s*.63,-.203,2.199);
  slab(p,.093,.04,.022,tail,s*.875,-.111,2.232,.005);
 }
 fleetPlate(p,0,-.062,2.239);
 slab(p,.177,.088,.135,black,0,-.24,2.169,.013);
 lightPositions.rear=[width*.413,.13,2.235];
}
function noseArmour(p,w,top,bottom){
 const outline=[
  [-w/2,top-.04,.043],[-w*.36,top,.071],[w*.36,top,.071],[w/2,top-.04,.043],
  [w/2,bottom+.044,.055],[w*.38,bottom,.035],[-w*.38,bottom,.035],[-w/2,bottom+.044,.055]
 ];
 pressing(p,outline,[],.191,trim,0,0,-2.155,.022);
 slab(p,w*.58,.115,.194,railMetal,0,.011,-2.212,.022);
 slab(p,.425,.084,.052,iron,0,-.072,-2.26,.012);
 slab(p,.359,.035,.019,onyx,0,-.072,-2.299,.006);
 slab(p,.83,.131,.31,black,0,-.208,-2.052,.023);
 for(const s of [-1,1]){
  ring(p,.047,.016,red,s*.53,-.144,-2.262);
  slab(p,.107,.056,.012,signal,s*.837,.008,-2.261,.008);
  for(const x of [.395,.904])cyl(p,.013,.011,machined,s*x,-.061,-2.263,'z',8);
 }
}
function lightModule(p,x,y,z,w,h,style){
 slab(p,w+.043,h+.039,.093,onyx,x,y,z,.018);
 slab(p,w,h,.048,railMetal,x,y,z-.051,.013);
 if(style===0){
  for(const sign of [-1,1]){
   cyl(p,h*.3,.027,chrome,x+sign*w*.22,y+.017,z-.079,'z',18);
   cyl(p,h*.21,.033,running,x+sign*w*.22,y+.017,z-.084,'z',18);
  }
  slab(p,w*.81,.021,.017,running,x,y-h*.282,z-.085,.003);
 }else{
  for(const sign of [-1,1])slab(p,w*.36,h*.53,.028,running,x+w*.228*sign,y+.012,z-.08,.008);
  slab(p,w*.89,.016,.012,signal,x,y-h*.369,z-.087,.003);
 }
}
function fleetGrille(p,w,h,y,z,style){
 slab(p,w+.075,h+.062,.068,railMetal,0,y,z,.025);
 slab(p,w,h,.036,grilleMesh,0,y,z-.045,.021);
 if(style===0){
  for(let i=-3;i<=3;i++)slab(p,.028,h*.82,.028,onyx,i*w/8,y,z-.067,.006);
 }else{
  for(let i=-1;i<=1;i++)slab(p,w*.94,.024,.034,railMetal,0,y+i*h*.209,z-.068,.005);
 }
 slab(p,w*.61,.054,.029,black,0,y+h*.11,z-.088,.009);
 label(p,northlineMark,w*.542,.049,0,y+h*.11,z-.106,PI);
}
function fleetWind(p,w,h,y,z,angle,divider){
 const frame=group(p,0,y,z);frame.rotation.x=angle;
 const profile=(a,b)=>[[-w*a,-h*b,.045],[w*a,-h*b,.045],[w*(a-.038),h*b,.056],[-w*(a-.038),h*b,.056]];
 const outer=profile(.5,.5),gap=profile(.467,.431),pane=profile(.448,.391);
 pressing(frame,outer,[gap],.075,enamel,0,0,0,.007);
 pressing(frame,gap,[pane],.046,trim,0,0,-.015,.005);
 pressing(frame,pane,[],.006,cargoGlass,0,0,-.026,0);
 if(divider)slab(frame,.035,h*.86,.027,black,0,0,-.047,.006);
 for(const x of [-.43,.318]){
  rod(frame,[x,-h*.39,-.067],[x+.186,-h*.23,-.058],.012,black);
  rod(frame,[x-.086,-h*.234,-.061],[x+.455,-h*.192,-.062],.011,black);
  cyl(frame,.021,.027,trim,x,-h*.396,-.056,'z',12);
 }
}
function fleetMirror(p,x,y,z){
 const s=Math.sign(x);
 tube(p,[[s*.797,y-.15,z],[s*.985,y-.147,z-.041],[x,y,z+.002]],.023,onyx,12);
 slab(p,.159,.239,.12,black,x,y,z,.022);
 slab(p,.129,.209,.012,chrome,x,y,z+.062,.014);
 slab(p,.118,.042,.04,signal,x,y-.142,z-.016,.011);
}
function fleetDoor(p,front,back,lower,belt,roof,rake,x){
 for(const s of [-1,1]){
  const xf=s*x;
  const top=[
   [front,belt,.045],[back,belt,.063],[back-.015,roof,.069],[front+rake,roof,.052]
  ];
  const pane=[
   [front+.081,belt+.071,.041],[back-.073,belt+.071,.05],
   [back-.082,roof-.074,.038],[front+rake+.05,roof-.073,.039]
  ];
  const frame=group(p,xf,belt,0);frame.rotation.z=s*.064;
  const rel=points=>points.map(([z,y,r])=>[z,y-belt,r]);
  flank(frame,rel(top),.06,enamel,0,[rel(pane)],.006);
  flank(frame,rel(pane),.01,cargoGlass,s*.008,[],0);
  const door=[[front,lower+.081,.058],[front+.09,lower,.063],[back-.036,lower,.056],[back,belt,.039],[front,belt,.04]];
  flank(p,door,.048,onyx,xf-s*.026,[],.006);
  flank(p,door.map(([z,y,r])=>[mix(z,(front+back)/2,.018),mix(y,(lower+belt)/2,.027),r]),.052,enamel,xf-s*.015,[],.007);
  slab(p,.038,.049,.172,trim,xf+s*.015,belt-.126,back-.182,.01);
  for(const y of [belt-.15,lower+.184])slab(p,.042,.058,.067,railMetal,xf+s*.007,y,front+.053,.009);
  fleetMirror(p,s*(x+.246),belt+.321,front+.059);
 }
 fleetSide(p,x+.019,(lower+belt)/2,front+(back-front)*.50,(back-front)*.59,(back-front)*.16);
}
function cockpitEnd(p,w,y,z,h,divided){
 pressing(p,roundRect(0,y,w,h,.087),[],.085,trim,0,0,z,.008);
 if(divided){
  for(const s of [-1,1]){
   pressing(p,roundRect(s*w*.243,y,w*.414,h*.68,.055),[],.015,cargoGlass,0,0,z+.046,.003);
  }
 }else pressing(p,roundRect(0,y,w*.875,h*.69,.055),[],.015,cargoGlass,0,0,z+.047,.003);
}
function utilityCabin(p,z,seatY,steeringZ,steeringY){
 for(const s of [-1,1]){
  const x=s*.438;
  slab(p,.495,.149,.385,trim,x,seatY,z,.055);
  slab(p,.468,.688,.166,fabric,x,seatY+.335,z+.143,.05).rotation.x=.14;
  slab(p,.254,.177,.114,trim,x,seatY+.737,z+.173,.044);
 }
 steering.position.set(-.417,steeringY,steeringZ);
 steering.rotation.x=-.73;
 ring(steering,.191,.016,trim,0,0,0,'z',34);
 rod(steering,[-.189,0,0],[.189,0,0],.015,iron);
 rod(steering,[0,0,0],[0,-.181,0],.019,iron);
 cyl(steering,.071,.058,black,0,0,0,'z');
 bake(steering);
}
function buildPickup(p){
 const expedition=rigIndex===5, roof=expedition?trim:enamel;
 truckFrame(p,false);
 noseArmour(p,1.922,.071,-.185);
 shell(p,[[-2.131,0,.38,1.665,.52,.077],[-2.032,0,.389,1.766,.551,.093],
  [-1.86,0,.446,1.783,.492,.082],[-1.058,0,.502,1.77,.393,.074],[-.71,0,.472,1.776,.416,.063]],enamel);
 shell(p,[[-2.008,0,.653,1.634,.054,.025],[-1.877,0,.691,1.669,.061,.026],
  [-1.522,0,.761,1.675,.052,.024],[-.751,0,.701,1.717,.066,.027]],enamel);
 shell(p,[[-1.976,0,.687,.442,.019,.009],[-1.793,0,.752,.571,.035,.017],
  [-1.41,0,.799,.676,.051,.021],[-.769,0,.74,.798,.038,.014]],expedition?trim:enamel);
 const headY=.397,headZ=-2.158;
 fleetGrille(p,.865,.266,.413,headZ-.005,expedition?1:0);
 for(const s of [-1,1]){
  lightModule(p,s*.655,headY,headZ,.336,.202,expedition?1:0);
  for(let k=0;k<4;k++){
   slab(p,.019,.049,.084,railMetal,s*.895,.396+k*.043,-.794,.005);
  }
  slab(p,.018,.035,.112,signal,s*.902,.312,-1.985,.006);
 }
 lightPositions.head=[.655,headY,headZ-.105];
 lightPositions.marker=[.834,.012,-2.271];
 fleetWind(p,1.728,.638,1.003,-.597,.41,false);
 shell(p,[[-.478,0,1.284,1.481,.113,.052],[-.358,0,1.328,1.609,.141,.064],
  [.287,0,1.328,1.674,.145,.065],[.417,0,1.292,1.644,.096,.042]],roof);
 fleetDoor(p,-.756,.416,-.181,.635,1.282,.32,.867);
 cockpitEnd(p,1.673,1.006,.417,.644,false);
 slab(p,1.523,.139,1.18,black,0,.014,-.144,.026);
 slab(p,1.62,.14,.25,trim,0,.619,-.623,.027);
 utilityCabin(p,-.042,.126,-.423,.698);
 slab(p,1.735,.551,.088,enamel,0,.412,.434,.024);
 slab(p,1.655,.092,1.586,black,0,.207,1.266,.016);
 for(let i=-6;i<=6;i++)slab(p,.026,.013,1.447,railMetal,i*.117,.26,1.258,.003);
 for(const s of [-1,1]){
  const x=s*.855;
  slab(p,.14,.436,1.682,enamel,x,.433,1.276,.022);
  slab(p,.157,.053,1.686,trim,x,.667,1.27,.011);
  slab(p,.017,.051,1.54,cargoPaint,s*.936,.57,1.253,.006);
  slab(p,.029,.237,.101,red,s*.929,.475,2.011,.008);
  slab(p,.016,.163,.013,tail,s*.936,.484,2.069,.005);
  slab(p,.112,.052,.18,tail,s*.843,.638,2.053,.013);
 }
 pressing(p,roundRect(0,.405,1.723,.432,.057),[],.102,enamel,0,0,2.069,.01);
 pressing(p,roundRect(0,.419,1.397,.291,.047),[],.025,expedition?trim:cargoPaint,0,0,2.128,.007);
 slab(p,.213,.047,.043,black,0,.543,2.153,.011);
 label(p,northlineMark,.545,.084,0,.397,2.148);
 if(expedition){
  basket(p,1.459,-.032,.749,.84);
  for(const x of [-.566,.566])ledPod(p,x,1.61,-.397,.232);
  cargoCase(p,0,.497,1.22,1.392,.45,1.326,railMetal);
  slab(p,1.247,.13,1.056,canvasKhaki,0,.808,1.31,.019);
  recoveryCan(p,-.661,.86,.693,redBrown);
  recoveryCan(p,.651,.86,.694,canvasKhaki);
  guard(p,-2.323,.199,.824,.423);
 }else{
  const hoop=group(p,0,.99,.645);
  for(const s of [-1,1])rod(p,[s*.728,-.375,.61],[s*.717,.253,.01],.031,railMetal);
  tube(hoop,[[-.724,-.368,0],[-.724,.251,0],[-.636,.326,0],[.636,.326,0],[.724,.251,0],[.724,-.368,0]],.041,railMetal,36);
  for(const x of [-.435,.435])ledPod(p,x,.268,-.027,.195);
  cargoCase(p,0,.407,1.003,1.58,.278,.62,railMetal);
  const spare=add(p,wheelPrototype.clone(),0,.446,1.599);spare.rotation.z=PI/2;
 }
}
function industrialCab(p,van){
 const y=van?1.445:1.469, z=van?-1.598:-1.842;
 const rear=van?-.354:-.426, front=van?-1.949:-1.982;
 const roof=van?1.804:1.855, belt=van?.962:.981;
 truckFrame(p,true);
 noseArmour(p,2.008,.084,-.189);
 shell(p,[[-2.201,0,.391,1.854,.612,.106],[-2.071,0,.491,1.909,.791,.119],
  [-1.643,0,.611,1.953,.694,.077],[rear,0,.617,1.907,.727,.068]],enamel);
 let height=van?.275:.414;
 let grilleY=van?.403:.529;
 let headY=van?.431:.367;
 fleetGrille(p,van?.871:1.051,height,grilleY,-2.191,1);
 for(const s of [-1,1]){
  lightModule(p,s*.692,headY,-2.202,.332,.216,1);
  slab(p,.077,.047,.073,signal,s*.905,.16,-2.111,.01);
  slab(p,.021,.193,.275,trim,s*.962,.47,-1.903,.013);
  for(const u of [0,.049,.098])slab(p,.016,.016,.198,railMetal,s*.977,.426+u,-1.903,.004);
 }
 if(van){
  shell(p,[[-2.124,0,.743,1.762,.132,.061],[-1.984,0,.807,1.823,.17,.078],
   [-1.768,0,.923,1.824,.135,.056],[-1.669,0,1.061,1.837,.091,.041]],enamel);
  fleetWind(p,1.835,.767,y-.088,z,.385,true);
  shell(p,[[-1.47,0,1.685,1.749,.124,.056],[-1.362,0,1.766,1.838,.187,.09],
   [-.38,0,1.785,1.882,.18,.081],[1.877,0,1.785,1.882,.18,.08],[2.034,0,1.716,1.792,.169,.075]],enamel);
 }else{
  slab(p,1.813,.242,.098,enamel,0,.884,-2.031,.038);
  fleetWind(p,1.899,.798,y-.076,z,.193,true);
  shell(p,[[-1.876,0,1.751,1.782,.102,.047],[-1.774,0,1.817,1.893,.185,.08],
   [-.58,0,1.817,1.932,.185,.077],[-.387,0,1.777,1.789,.149,.062]],enamel);
  slab(p,1.79,.082,.225,trim,0,1.768,-1.818,.02);
  for(const s of [-1,1]){
   slab(p,.174,.063,.047,signal,s*.708,1.768,-1.94,.011);
   rod(p,[s*.849,1.814,-1.442],[s*.9,1.983,-1.372],.009,railMetal);
  }
 }
 lightPositions.head=[.692,headY,-2.306];
 lightPositions.marker=[.906,.16,-2.157];
 fleetDoor(p,front,rear,.322,belt,roof-.013,van?.5:.232,.93);
 cockpitEnd(p,1.828,1.359,rear,.654,true);
 slab(p,1.703,.187,1.478,black,0,.33,(-2+rear)/2,.042);
 slab(p,1.712,.205,.278,trim,0,1.033,-1.826,.04);
 utilityCabin(p,-1.087,.515,van?-1.368:-1.641,1.105);
}
function vanBody(p){
 industrialCab(p,true);
 const bodyWall=[[-.393,.412],[2.083,.413],[2.083,1.63],[1.964,1.776],[-.393,1.816]];
 const window1=[[-.265,1.016,.051],[.73,1.016,.054],[.73,1.639,.064],[-.265,1.639,.065]];
 const window2=[[.841,1.016,.057],[1.826,1.016,.049],[1.826,1.639,.06],[.841,1.639,.065]];
 for(const s of [-1,1]){
  const vanWindows=vehicleIndex===12?[]:vehicleIndex===13?[window1]:[window1,window2];
  flank(p,bodyWall,.105,enamel,s*.881,vanWindows,.011);
  for(const window of vanWindows){
   flank(p,window,.036,trim,s*.904,[],.009);
   const pane=window.map(([z,y,r])=>[mix(z,(window[0][0]+window[1][0])/2,.09),mix(y,1.328,.12),r]);
   flank(p,pane,.009,cargoGlass,s*.933,[],.005);
  }
  slab(p,.035,.154,2.312,trim,s*.953,.544,.775,.007);
  slab(p,.031,.05,2.267,railMetal,s*.942,.646,.788,.008);
  slab(p,.043,.051,.176,black,s*.959,.829,.393,.01);
  slab(p,.039,.035,.227,signal,s*.944,.359,1.735,.009);
  slab(p,.053,.383,.076,tail,s*.929,.672,1.977,.012);
 }
 slab(p,1.742,.126,2.435,trim,0,.364,.823,.025);
 slab(p,1.835,.86,.126,enamel,0,.809,2.026,.021);
 cockpitEnd(p,1.815,1.388,2.063,.698,true);
 slab(p,.033,1.177,.019,railMetal,0,1.115,2.117,.003);
 for(const s of [-1,1]){
  for(const y of [.577,1.19])slab(p,.08,.071,.055,trim,s*.817,y,2.119,.012);
  slab(p,.157,.291,.054,onyx,s*.823,.678,2.137,.013);
  slab(p,.119,.196,.023,tail,s*.823,.714,2.17,.01);
  slab(p,.104,.04,.019,reverse,s*.823,.564,2.17,.009);
 }
 slab(p,.212,.047,.056,black,.138,.982,2.138,.01);
 label(p,northlineMark,.65,.095,0,.755,2.094);
 if(vehicleIndex<12){
  basket(p,1.898,.564,.794,2.435);
  cargoCase(p,-.263,2.023,1.032,.579,.158,1.138,canvasKhaki);
  cargoCase(p,.352,2,.479,.552,.156,1.437,railMetal);
  for(const x of [-.573,-.229,.229,.573])ledPod(p,x,2.041,-.6,.204);
  ladder(p,-.602,2.255,.529,2.041);
  recoveryCan(p,.49,.704,2.263,redBrown)
 }
 lightPositions.rear=[.823,.714,2.232];
}
function workDeck(p,w=1.918,y=.317,front=-.358,rear=2.098){
 const z=(rear+front)/2,d=rear-front;
 slab(p,w,.096,d,railMetal,0,y,z,.02);
 for(let i=-7;i<=7;i++)slab(p,w*.057,.018,d-.092,onyx,i*w*.064,y+.055,z,.004);
 for(const s of [-1,1]){
  slab(p,.117,.143,d,trim,s*w*.459,y-.019,z,.012);
  for(let i=0;i<7;i++){
   cyl(p,.015,.014,machined,s*w*.491,y+.001,mix(front+.1,rear-.11,i/6),'x',6);
  }
 }
 slab(p,w,.088,.127,railMetal,0,y-.012,rear-.008,.013);
}
function cabDunnage(p,y,z,h,material=railMetal,w=1.738){
 for(const s of [-1,1])slab(p,.071,h,.087,material,s*w*.458,y,z,.01);
 slab(p,w,.058,.078,material,0,y+h*.48,z,.01);
 for(let i=0;i<4;i++)slab(p,w*.91,.035,.064,material,0,y+h*(-.37+i*.22),z,.006);
}
function dropSide(p){
 workDeck(p);
 cabDunnage(p,.951,-.337,1.306,cargoPaint);
 for(const s of [-1,1]){
  slab(p,.096,.429,2.367,cargoPaint,s*.912,.591,.867,.017);
  for(const m of [-1,1])slab(p,.03,.075,2.268,enamel,s*.966,.589+m*.118,.874,.007);
  for(const a of [-.289,.864,1.997]){
   slab(p,.096,.49,.065,enamel,s*.933,.594,a,.013);
   slab(p,.042,.079,.069,machined,s*.987,.74,a,.007);
  }
  recoveryCan(p,s*.672,.577,.02,s<0?redBrown:canvasKhaki);
 }
 slab(p,1.818,.427,.101,cargoPaint,0,.59,2.048,.015);
 for(const y of [.459,.702])slab(p,1.756,.061,.039,enamel,0,y,2.113,.008);
 for(const s of [-1,1])slab(p,.043,.371,.037,railMetal,s*.575,.591,2.113,.006);
 label(p,northlineMark,.634,.084,0,.587,2.137);
 cargoCase(p,.165,.555,.86,1.2,.306,.76,canvasKhaki);
 cargoCase(p,-.245,.572,1.674,.884,.332,.625,railMetal);
}
function tanker(p){
 workDeck(p,1.86,.30,-.38,2.115);
 const y=1.025,z=.845,r=.643,z0=-.218,z1=1.916;
 cyl(p,r,z1-z0,machined,0,y,z,'z',44);
 oval(p,0,y,z0,r,r,.185,machined);oval(p,0,y,z1,r,r,.165,machined);
 for(const u of [.151,1.512]){
  cyl(p,r+.018,.089,railMetal,0,y,u,'z',48);
  for(const s of [-1,1])slab(p,.236,.116,.187,trim,s*.457,.395,u,.018);
 }
 for(const s of [-1,1]){
  slab(p,.044,.146,1.961,cargoPaint,s*.622,y,z,.011);
  label(p,stamp('ТЕХНИЧЕСКАЯ ВОДА',668,132,'bold 106px Arial','#f3eee1'),1.19,.116,s*.649,y,z,s*PI/2);
  const hose=[];
  for(let i=0;i<=43;i++){
   let a=i/43*TAU;hose.push([s*(.782+i*.00088),.555+cos(a)*.12,.876+sin(a)*.805]);
  }
  tube(p,hose,.035,trim,36);
  slab(p,.08,.056,1.981,railMetal,s*.808,.421,.847,.008);
  for(const a of [0,1.433])slab(p,.124,.134,.233,black,s*.811,.496,a,.016);
 }
 cyl(p,.206,.086,railMetal,0,1.68,.51);
 cyl(p,.17,.049,machined,0,1.724,.51);
 cyl(p,.045,.077,black,0,1.758,.51);
 for(const s of [-1,1])rod(p,[s*.249,1.686,-.037],[s*.249,1.686,1.711],.025,railMetal);
 ladder(p,-.294,2.144,.401,1.66);
 rod(p,[.41,.55,1.863],[.41,.55,2.179],.058,railMetal);
 cyl(p,.087,.043,machined,.41,.55,2.183,'z',22);
 ring(p,.073,.013,red,.41,.55,2.208);
 slab(p,.551,.097,.027,railMetal,.3,.786,2.012,.01);
 label(p,stripeTexture,.519,.082,.3,.786,2.03);
}
function recoveryDeck(p){
 workDeck(p,1.984,.323,-.402,2.183);
 cabDunnage(p,.78,-.363,.764,railMetal);
 for(const s of [-1,1]){
  slab(p,.077,.048,2.502,hazard,s*.943,.433,.881,.008);
  for(const z of [.126,1.121,1.949])ring(p,.049,.012,iron,s*.742,.443,z,'y',18);
  const ramp=group(p,s*.675,.438,1.63);
  ramp.rotation.x=-.068;
  slab(ramp,.358,.06,1.285,railMetal,0,0,0,.01);
  for(let i=0;i<10;i++)slab(ramp,.324,.017,.045,iron,0,.036,mix(-.54,.55,i/9),.004);
  slab(p,.32,.193,.459,trim,s*.665,.405,.123,.017);
  ledPod(p,s*.684,.971,-.385,.207);
 }
 slab(p,.467,.173,.407,onyx,0,.476,.011,.019);
 cyl(p,.093,.386,machined,0,.536,.011,'x');
 for(const s of [-1,1])cyl(p,.124,.035,railMetal,s*.193,.527,.011,'x');
 for(let i=-7;i<=7;i++)ring(p,.093,.006,black,i*.018,.537,.011,'x',24);
 const cable=[[0,.525,.19],[0,.383,.517],[.023,.39,.93],[.093,.393,1.433]];
 tube(p,cable,.015,railMetal,24);
 slab(p,1.484,.112,.023,railMetal,0,.35,2.238,.01);
 label(p,stripeTexture,1.416,.082,0,.35,2.253);
}
function timber(p){
 workDeck(p,1.89,.317,-.402,2.104);
 cabDunnage(p,1.016,-.338,1.334,railMetal);
 for(const s of [-1,1]){
  for(const z of [-.234,.811,1.857]){
   rod(p,[s*.864,.34,z],[s*.861,1.382,z],.05,railMetal,6);
   slab(p,.097,.063,.087,hazard,s*.861,1.401,z,.011);
   slab(p,.133,.106,.136,trim,s*.864,.402,z,.012);
  }
 }
 if(jobIndex===1)p=freight;
 const logs=[
  [-.575,.566,.006,1.982,.201],[-.186,.621,-.246,2.027,.244],[.27,.587,-.236,1.995,.201],[.65,.581,-.165,1.904,.174],
  [-.59,.939,-.17,2.092,.186],[-.238,1.015,-.152,1.868,.174],[.11,.997,-.004,2.127,.184],[.5,.966,-.298,1.995,.224],
  [-.404,1.308,-.179,1.894,.189],[-.031,1.361,-.273,2.047,.166],[.325,1.316,-.04,2.107,.172]
 ];
 for(const [x,y,a,b,r] of logs){
  cyl(p,r,b-a,woodBark,x,y,(a+b)/2,'z',10,r*.935);
  for(const s of [-1,1]){
   const z=s>0?b:a, k=s>0?r*.944:r;
   cyl(p,k*.92,.018,woodHeart,x,y,z,'z',14);
   for(const f of [.289,.471,.653,.82])ring(p,k*f,.0028,woodBark,x+.009*y,y+.004,z+s*.011,'z',22);
   rod(p,[x,y,z+s*.013],[x+.056,y+.042,z+s*.014],.003,woodBark,5);
  }
 }
 for(const z of [.047,1.443]){
  const belt=[[-.863,.447,z],[-.79,1.158,z],[-.515,1.496,z],[-.035,1.554,z],[.383,1.494,z],[.746,1.16,z],[.859,.442,z]];
  tube(p,belt,.024,hazard,24);
  slab(p,.069,.116,.061,machined,-.829,.687,z,.008);
 }
}
function serviceBody(p){
 workDeck(p,1.96,.354,-.345,2.1);
 const l=-.348,b=2.097,c=(l+b)/2;
 const serviceMark=stamp('NORTHLINE',644,124,'bold 99px Arial','#25343e');
 shell(p,[[l,0,1.12,1.87,1.459,.077],[l+.085,0,1.144,1.955,1.504,.077],
  [b-.08,0,1.144,1.955,1.504,.076],[b,0,1.115,1.898,1.469,.067]],cargoPaint);
 for(const s of [-1,1]){
  const x=s*.987;
  slab(p,.029,.106,2.324,railMetal,x,.549,c,.008);
  slab(p,.029,.045,2.323,cargoPaint,x,1.763,c,.009);
  for(const z of [-.246,.782,1.999])slab(p,.031,1.139,.049,railMetal,x,1.162,z,.009);
  slab(p,.031,.688,.811,trim,x,1.036,1.401,.009);
  slab(p,.03,.63,.768,cargoPaint,x+s*.02,1.038,1.401,.01);
  for(const y of [.825,1.219])slab(p,.064,.054,.085,railMetal,x+s*.023,y,1.737,.011);
  slab(p,.051,.101,.068,black,x+s*.023,1.075,1.078,.009);
  ledPod(p,s*.91,1.729,-.251,.16);
  slab(p,.036,.046,.125,signal,x,.535,.051,.006);
  slab(p,.036,.046,.125,signal,x,.535,1.749,.006);
  label(p,serviceMark,.825,.177,x+s*.025,1.305,.275,s*PI/2);
 }
 for(const s of [-1,1]){
  const x=s*.467;
  slab(p,.892,1.241,.061,trim,x,1.122,2.141,.01);
  slab(p,.855,1.192,.063,cargoPaint,x,1.122,2.164,.014);
  rod(p,[s*.163,.621,2.214],[s*.163,1.616,2.214],.012,machined);
  slab(p,.168,.036,.037,black,s*.217,1.019,2.222,.01);
  for(const y of [.728,1.214,1.548]){
   slab(p,.094,.052,.037,machined,s*.85,y,2.231,.008);
  }
  slab(p,.176,.046,.02,signal,s*.752,1.748,2.121,.009);
  slab(p,.12,.133,.033,tail,s*.897,.593,2.219,.01);
 }
 slab(p,1.744,.089,.048,railMetal,0,.475,2.155,.012);
 label(p,stripeTexture,1.68,.073,0,.476,2.183);
 slab(p,.793,.091,.474,railMetal,.269,1.926,1.26,.02);
 slab(p,.731,.037,.413,trim,.268,1.988,1.259,.007);
 for(let i=0;i<7;i++)slab(p,.613,.012,.024,iron,.269,2.012,1.095+i*.051,.003);
}
const freight=group(body);
if(jobIndex===1&&rigIndex!==10){
 if(rigIndex===8){
  slab(freight,.24,.36,.025,railMetal,.20,1.134,2.093,.02);
  for(let i=0;i<5;i++)slab(freight,.16,.043,.026,signal,.20,1.008+.062*i,2.11,.006)
 }else{
  const [y,z]=[[1.69,1.0],[1.68,1.10],[1.78,.89],[1.36,1.04],[.62,1.5],[.88,1.27],[2.11,1.12],[.76,1.00],[0,0],[.445,1.10],[0,0],[1.899,.329]][rigIndex];
  const width=rigIndex===9?1.32:1.04,ht=rigIndex===9?.77:.37;
  cargoCase(freight,0,y+ht/2,z,width,ht,.67,hazard);
  label(freight,stamp('63',156,90,'bold 88px Arial','#242322'),.248,.144,0,y+ht/2,z+.345);
 }
}
// These are coachbuilt variants: their donor wheelbases stay identical so that
// time-trial checkpoints, suspension hardpoints and cockpit framing stay stable.
function coachbuild(p,index){
 const labelIndex=index-12;
 const shortName=['ИСКРА 14','ПОЧТА 21','СТЕПНЯК 20','ФОРПОСТ 24','МЕТЕЛЬ 62','БАРС 29'][labelIndex];
 if(!shortName)return;
 const ink=pbr([0x25615c,0xf6d16e,0x263e48,0xb6b8a5,0xeed6aa,0xd7b383][labelIndex],{roughness:.65});
 const sign=stamp(shortName,260,70,'bold 38px sans-serif',labelIndex===1?'#eada9d':'#282f2c');
 for(const s of [-1,1]){
  const big=index<14||index===15,y=index===15?.935:big?1.062:.554;
  label(p,sign,big?.72:.497,big?.218:.126,s*(big?.977:1.04),y,big?.95:.438,s*PI/2)
 }
 switch(index){
 case 12: // Municipal panel van: blank flanks, narrow service hatches and low-profile marker.
  for(const s of [-1,1]){
   slab(p,.035,.20,1.92,ink,s*.949,1.151,.93);
   slab(p,.040,.364,.514,railMetal,s*.949,.775,1.29,.032);
   slab(p,.049,.309,.467,enamel,s*.973,.775,1.29,.021);
   slab(p,.055,.033,.15,machined,s*1.001,.83,1.36);
   for(const z of [.99,1.61])slab(p,.029,.064,.045,onyx,s*1.01,.71,z)
  }
  slab(p,.952,.082,.323,railMetal,0,1.925,.95);
  for(const s of [-1,1])slab(p,.182,.065,.150,signal,s*.235,2.008,.95);
  break;
 case 13: // Raised expedition-less postal box with ribbed sides and parcel bumper.
  shell(p,[[.20,0,1.797,1.50,.061,.03],[.474,0,1.905,1.69,.211,.055],
    [1.804,0,1.905,1.69,.211,.055],[2.083,0,1.816,1.44,.101,.03]],ink);
  for(const s of [-1,1]){
   slab(p,.027,.207,2.407,ink,s*.952,.851,.827);
   for(let z=1.07;z<1.88;z+=.17)slab(p,.024,.319,.033,cargoPaint,s*.968,1.31,z,.007)
  }
  slab(p,1.42,.156,.277,railMetal,0,.373,2.233,.034);
  for(const s of [-1,1])slab(p,.136,.083,.05,signal,s*.733,.422,2.341);
  break;
 case 14: // Fast, low pickup: tonneau, roof spoiler and two widely spaced tail pipes.
  slab(p,1.54,.085,1.10,trim,0,.728,1.45,.025);
  for(const s of [-1,1]){
   slab(p,.182,.216,.159,railMetal,s*.644,1.353,.292);
   slab(p,.183,.059,.051,tail,s*.624,.701,2.175);
   cyl(p,.05,.22,machined,s*.702,.025,2.117,'z',11)
  }
  slab(p,1.611,.072,.326,ink,0,1.466,.384,.029);
  slab(p,1.52,.04,.205,ink,0,.714,-1.647,.016);
  break;
 case 15: // Hauler conversion: short canopy with tie rails, heavy bumper and centre tow eye.
  shell(p,[[-.315,0.,.982,1.718,.771,.055],[-.191,0.,1.069,1.756,.859,.067],
    [1.412,0.,1.069,1.756,.859,.067],[1.656,0.,1.024,1.704,.726,.049]],ink);
  for(const s of [-1,1]){
   slab(p,.058,.401,1.431,railMetal,s*.902,1.097,.669,.036);
   slab(p,.062,.356,1.354,enamel,s*.929,1.097,.669,.032);
   for(const z of [-.148,1.472])slab(p,.076,.287,.089,railMetal,s*.89,1.458,z);
   rod(p,[s*.704,1.528,-.086],[s*.704,1.528,1.498],.044,railMetal)
  }
  slab(p,1.916,.203,.22,railMetal,0,.242,2.228,.039);
  ring(p,.089,.023,hazard,0,.258,2.352,'z',12);
  break;
 case 16: // Winter package: extended skid nose, side sandboards, rooftop ice beacons.
  slab(p,1.922,.212,.31,railMetal,0,-.071,-2.262,.055);
  for(const s of [-1,1]){
   for(let z=.26;z<1.44;z+=.194)slab(p,.042,.118,.098,ink,s*1.015,.668,z,.016);
   boxSnowPylon(s);
  }
  function boxSnowPylon(s){
   rod(p,[s*.77,.103,-2.30],[s*.91,.653,-2.365],.020,ink);
   ring(p,.070,.019,ink,s*.59,-.068,-2.447,'z',12);
   slab(p,.177,.054,.224,signal,s*.552,1.72,-.422,.024);
  }
  break;
 case 17: // Mountain pack: expedition rear rack, high exhaust and bush-cable bars.
  basket(p,1.615,.585,.713,1.219);
  cargoCase(p,-.281,1.754,.955,.49,.181,.548,ink);
  cargoCase(p,.231,1.729,.625,.405,.144,.559,railMetal);
  for(const s of [-1,1]){
   const x=s*.86;
   rod(p,[x,.07,-2.235],[x,.52,-2.265],.052,railMetal);
   rod(p,[x,.52,-2.265],[s*.61,1.391,-.39],.017,ink);
   rod(p,[x,.202,.695],[x,1.454,.678],.046,railMetal)
  }
  rod(p,[-.859,.52,-2.265],[.859,.52,-2.265],.047,railMetal);
  break;
 }
}
function buildTruck(){
 const p=rigid;
 if(rigIndex<4){
  buildOriginal(p);
 }else if(rigIndex<6){
  buildPickup(p);
 }else if(rigIndex===6){
  vanBody(p);
 }else{
  industrialCab(p,false);
  [dropSide,tanker,recoveryDeck,timber,serviceBody][rigIndex-7](p);
 }
 coachbuild(p,vehicleIndex);
 bake(p);
 for(const s of [-1,1]){
  const [headX,headY,headZ]=lightPositions.head;
  const [rearX,rearY,rearZ]=lightPositions.rear;
  const [markerX,markerY,markerZ]=lightPositions.marker;
  const x=s*headX;
  const lamp=add(body,new T.SpotLight(0xffe7b0,85,16,.415,.68,1.65),x,headY,-2.285);
  lamp.target=add(body,new T.Object3D(),x*1.83,-.923,-11);beams.push(lamp);
  const cone=mesh(body,new T.CylinderGeometry(.124,2.22,7,32,1,true),
   new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(1.,.79,.43,.045*pow(v.y,3.));}`}),x,headY-.44,-5.65,false);
  cone.rotation.x=PI/2-.143;beams.push(cone);
  flares.push(sprite(body,halo,0xffdb94,1.64,1.64,x,headY,headZ,.45),
   sprite(body,halo,0xfff6c6,2.75,.22,x,headY,headZ-.004,.26));
  flares.push(sprite(body,halo,0xffb542,.67,.67,s*markerX,markerY,markerZ,.31));
  const stop=sprite(body,halo,0xff2100,.86,.854,s*rearX,rearY,rearZ,.35);
  stop.name='stop';
 }
}
buildTruck();if(freight.children.length)bake(freight);
// Articulated live axles, telescopic dampers, coil springs and contact shadows
const suspension=group(car),axles=[],shafts=[];
slab(rigid,.526,.223,.97,black,0,-.191,0,.057);
for(let f of [-1,1]){
 let o=group(suspension);cyl(o,.055,1,iron,0,0,0);
 for(let y of [-.411,.411]){cyl(o,.079,.12,black,0,y,0);cyl(o,.027,.175,chrome,0,y,0,'x')}
 bake(o);shafts.push(o)
}
function link(a,b,obj){
 const dir=b.clone().sub(a);obj.scale.y=dir.length();obj.position.lerpVectors(a,b,.5);obj.quaternion.setFromUnitVectors(up,dir.normalize())
}
for(let i=0;i<2;i++){
 let a=group(suspension,0,0,i?BASE:-BASE);
 cyl(a,.076,2*TRACK,black,0,0,0,'x');
 let diff=mesh(a,new T.DodecahedronGeometry(.183,0),black);diff.scale.z=1.21;
 cyl(a,.146,.043,iron,0,0,i?.154:-.154,'z',10);
 for(let j=0;j<10;j++){let t=j*TAU/10;cyl(a,.013,.022,chrome,.124*sin(t),.124*cos(t),i?.18:-.18,'z',6)}
 bake(a);axles.push(a)
}
let coil=[];for(let i=0;i<=100;i++){let b=i/100;coil.push([cos(38*b)*.082,b-.5,sin(38*b)*.082])}
for(let w of wheels){
 let s=group(suspension);tube(s,coil,.014,spring,105);cyl(s,.031,1,chrome,0,0,0);cyl(s,.047,.55,red,0,-.224,0);
 for(let y of [-.47,.47])cyl(s,.107,.049,iron,0,y,0);
 bake(s);w.strut=s;w.arm=cyl(suspension,.043,1,iron,0,0,0);
 w.trackbar=cyl(suspension,.033,1,black,0,0,0)
}
const occlusion=group(scene);
function contactShadow(width,length,opacity){
 let g=new T.PlaneGeometry(width,length,10,14);g.rotateX(-PI/2);let o=mesh(occlusion,g,flat(0x060605,{transparent:true,map:shade,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),0,0,0,false);
 o.frustumCulled=false;o.renderOrder=1;return o
}
const under=contactShadow(3.23,5.54,.79);for(let w of wheels)w.patch=contactShadow(1.05,1.66,.91);
function layShadow(mesh,x,s,yaw){
 const p=mesh.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  let u=x+p.getX(i)*cos(yaw)-p.getZ(i)*sin(yaw),v=s-p.getX(i)*sin(yaw)-p.getZ(i)*cos(yaw);
  p.setY(i,max(.004,ground(u,v))+.024)
 }
 p.needsUpdate=true;mesh.rotation.y=-yaw;mesh.position.set(x,0,-s)
}
function rigPose(){
 car.updateMatrixWorld();let heading=-car.rotation.y;layShadow(under,car.position.x,-car.position.z,heading);
 for(let i=0;i<2;i++){
  let a=wheels[2*i],b=wheels[2*i+1],A=a.pivot.position.y,B=b.pivot.position.y;
  axles[i].position.y=(A+B)*.5;
  link(new V(0,-.225,i?.23:-.23).applyMatrix4(body.matrix),axles[i].position,shafts[i]);axles[i].rotation.z=Math.atan2(B-A,2*TRACK)
 }
 for(let w of wheels){
  let a=new V(w.x*.67,w.pivot.position.y,w.z);
  link(a,new V(w.x*.67,.147,w.z).applyMatrix4(body.matrix),w.strut);
  link(a,new V(w.x*.54,-.216,w.z*.34).applyMatrix4(body.matrix),w.arm);
  link(a,new V(-w.x*.56,-.27,w.z).applyMatrix4(body.matrix),w.trackbar);
  let u=w.pivot.getWorldPosition(new V());layShadow(w.patch,u.x,-u.z,heading);
  w.patch.material.opacity=clamp(1.05-(u.y-ground(u.x,-u.z)-R)*3,0,.91);
 }
}
const glow=sprite(scene,halo,0xffbd63,21,21,4.25,4.69,6.42,mapIndex===0?.82:0);
const flareSun=sprite(scene,halo,0xffe6aa,5.6,5.6,4.25,4.69,6.42,mapIndex===0?1:0);

// Route gates and recovery anchors
