async function boot(){
const openWorld=jobIndex===3;
let machine=fleet[vehicleIndex],tune=vehicleSpecs[vehicleIndex];
const rigIndex=chassisVariants[vehicleIndex-12]??vehicleIndex;
const poweredWheel=(v,w)=>tune[0]==='FWD'?w.front:!w.front||v.awd&&tune[0]==='AWD';
let lean=quality===1,autoScale=1,slowFrames=0;
if(quality===0){
 const probe=document.createElement('canvas').getContext('webgl2');
 if(probe){const dbg=probe.getExtension('WEBGL_debug_renderer_info');
 lean=!!dbg&&/swiftshader|llvmpipe|software|softpipe/i.test(probe.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
 probe.getExtension('WEBGL_lose_context')?.loseContext()}
}

const T=await loadThree();
const {sin,cos,abs,min,max,sqrt,PI,exp,floor,hypot}=Math,TAU=PI*2,V=T.Vector3,C=T.Color,up=new V(0,1,0);
const clamp=(v,l=0,h=1)=>max(l,min(h,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)},bell=(d,w)=>exp(-d*d/(w*w));

