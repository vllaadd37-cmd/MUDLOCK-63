// Fixed-step sprung trailer model. Wheels carry independent contact height,
// vertical inertia and spin; the frame has damped heave, pitch and roll.
function createTrailerDynamics({track,axles,radius,reach,hitchY=0,clearance=0}){
 const wheels=[];
 for(const z of axles)for(const x of [-track,track])wheels.push({x,z,y:0,velocity:0,compression:0,angle:0});
 const offset=min(.26,radius*.73),curve=sqrt(radius*radius-offset*offset)-radius,
  axleSpacing=axles.length>1?max(.5,axles.at(-1)-axles[0]):1;
 const d={y:0,pitch:0,roll:0,wheels,vel:0,pVel:0,rVel:0,horizontalReach:reach,settled:false};
 let fresh=true,lastX=0,lastS=0,lastSpeed=0;
 function reset(){fresh=true;d.settled=false;return d}
 function step(dt,{x,s,yaw,hitchY:hook=null,mass=900,braced=false}){
  dt=clamp(dt,0,1/30);
  const f=sin(yaw),c=cos(yaw),dx=x-lastX,ds=s-lastS,jump=fresh||dx*dx+ds*ds>49;
  const speed=dt&&!jump?(dx*f+ds*c)/dt:0,acc=dt&&!jump?clamp((speed-lastSpeed)/dt,-8,8):0;
  let left=0,right=0,front=0,rear=0;
  const load=clamp((mass-650)/5500,0,1),ride=clearance-load*.11;
  for(let i=0;i<wheels.length;i++){
   const w=wheels[i],X=x+w.x*c-w.z*f,S=s-w.x*f-w.z*c;
   const hit=max(ground(X,S),ground(X+f*offset,S+c*offset)+curve,ground(X-f*offset,S-c*offset)+curve)+radius;
   if(jump){w.y=hit;w.velocity=0;w.lastX=X;w.lastS=S;w.angle=0}
   else if(dt){
    const mount=d.y+ride*.06+w.x*sin(d.roll)-w.z*sin(d.pitch)+radius-ride;
    const free=mount-(.21+load*.06);
    w.velocity+=dt*(-18+(max(free,w.y)-w.y)*130);
    w.y+=w.velocity*dt;
    if(w.y<=hit){w.y=hit;w.velocity=max(-dt*12,w.velocity)*.06}
    // Avoid driving a wheel straight through a crest or letting it hang in space.
    if(w.y<free){w.y=free;w.velocity=max(0,w.velocity)}
    w.angle=(w.angle-clamp((X-w.lastX)*f+(S-w.lastS)*c,-.65,.65)/radius)%TAU;
    w.lastX=X;w.lastS=S;
   }
   if(w.x<0)left+=w.y/axles.length;else right+=w.y/axles.length;
   if(w.z===axles[0])front+=w.y*.5;
   if(w.z===axles.at(-1))rear+=w.y*.5;
  }
  const support=(left+right)*.5-radius+ride;
  const slope=Math.atan2(front-rear,axleSpacing);
  const tilted=clamp(Math.atan2(right-left,2*track),-.69,.69);
  const pivot=hook==null?null:clamp((hook-support-hitchY)/reach,-.72,.72);
  const ridePitch=clamp(pivot==null?slope:pivot*.90+slope*.10,-.58,.58);
  if(jump){
   d.y=support;d.pitch=ridePitch;d.roll=tilted;d.vel=d.pVel=d.rVel=0;
  }else if(dt&&!braced){
   const k=112-30*load;
   d.vel+=(k*(support-d.y)-(13-2*load)*d.vel)*dt;d.y+=d.vel*dt;
   // The tongue constrains pitch but permits compliant bounce around the hitch.
   const linked=hook==null?ridePitch:Math.asin(clamp((hook-d.y-hitchY)/reach,-.54,.54));
   const target=clamp(linked+.11*slope-.015*acc*load,-.59,.59);
   d.pVel+=((target-d.pitch)*99-14.4*d.pVel)*dt;d.pitch+=d.pVel*dt;
   d.rVel+=((tilted-d.roll)*126-12.1*d.rVel)*dt;d.roll+=d.rVel*dt;
  }else if(braced){d.vel=d.pVel=d.rVel=0}
  for(const w of wheels)w.compression=clamp(w.y-(d.y+w.x*sin(d.roll)-w.z*sin(d.pitch)+radius-ride),-.30,.37);
  d.horizontalReach=reach*cos(d.pitch)+hitchY*sin(d.pitch);
  d.settled=abs(d.vel)+abs(d.pVel)+abs(d.rVel)<.006&&dx*dx+ds*ds<.00000004&&wheels.every(w=>abs(w.velocity)<.09);
  fresh=false;lastX=x;lastS=s;lastSpeed=speed;
  return d
 }
 return Object.assign(d,{step,reset});
}
