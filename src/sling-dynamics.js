// A suspension point takes tension, not a fixed orientation. Over time the COM
// seeks directly beneath the resultant pick point; the moving head excites lag.
function createSuspendedLoad(localCenter,points,yaw,initialPose){
 const center=new V(...localCenter),anchor=new V();
 for(const p of points)anchor.add(new V(p.x,p.y,p.z));
 anchor.multiplyScalar(1/points.length);
 const weightArm=anchor.clone().sub(center),current=initialPose.clone();
 const yawQ=new T.Quaternion().setFromAxisAngle(up,-yaw);
 const align=new T.Quaternion().setFromUnitVectors(weightArm.clone().normalize().applyQuaternion(yawQ),up);
 const target=align.multiply(yawQ),offset=new V(),velocity=new V(),desired=new V();
 const getAnchor=()=>anchor.clone().applyQuaternion(current);
 let tracked=false;
 return {
  q:current,anchor,angle:()=>current.angleTo(target),
  step(dt,hook,origin,tension=1){
   const rate=(3+.7*weightArm.length())*clamp(tension);
   current.slerp(target,1-exp(-rate*dt));
   desired.copy(hook).sub(getAnchor());
   if(!tracked){offset.copy(origin);tracked=true}
   velocity.addScaledVector(desired.sub(offset),dt*29*clamp(tension)).multiplyScalar(exp(-dt*5.7));
   offset.addScaledVector(velocity,dt);return offset;
  },
  bottom(spanX,spanZ,height){
   const m=new T.Matrix4().makeRotationFromQuaternion(current).elements;return abs(m[1])*spanX+abs(m[9])*spanZ+abs(m[5])*height;
  }
 };
}
