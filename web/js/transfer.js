import * as T from 'three';
import {BLOCKS,LANE,GUIDE,PITCH,roadPoint,roadX,roadDX,roadSlope,roadPitch,roadStride,zipLift,zipX,smooth} from './road.js';
import {blockS} from './drive.js';

export function wallAt(q,i) {
  const s = blockS(i), z = q.s - s;
  if(i<q.blocks) return LANE + q.deposits[i];
  if(z < -12.6) return 0;
  return GUIDE + zipX(z) + (q.error-q.heading*z) * smooth(-12.6,-8.1,z);
}

// A station step is a little longer than a metre on the curved approaches.
// The rollers are fixed to a frame measured in local metres.
export function createBeltFrame() {
  const machine=new T.Object3D(), inverse=new T.Matrix4();
  const tangent=new T.Euler(0,0,0,'YXZ'),align=new T.Quaternion(),center=new T.Vector3();
  let stride=1,lifted=0;
  function prepare(q) {
    const dx=roadDX(q.s);
    stride=roadStride(q.s);
    roadPoint(q.s,GUIDE+q.error,0,machine.position);
    machine.rotation.set(roadPitch(q.s),-Math.atan(dx)-q.heading,-.009,'YXZ');
    machine.updateMatrix();
    inverse.copy(machine.matrix).invert();
  }
  function fit(object,z) {
    if(Math.abs(z)>8.1)return;
    const at=z*stride;
    const weight=smooth(8.1,7.46,Math.abs(z));
    if(!weight)return;
    const span=PITCH*stride;
    const d=.433*span,lo=at-d,hi=at+d;
    const x0=zipX(lo),x1=zipX(hi),y0=zipLift(lo),y1=zipLift(hi);
    // Fit the straight flange to the two ends and the middle. Splitting
    // the curvature error keeps both sections of each roller in contact.
    center.set(.5*zipX(at)+.25*(x0+x1),.5*zipLift(at)+.25*(y0+y1),at);
    lifted+=(center.y-lifted)*weight;
    center.applyMatrix4(machine.matrix);
    object.position.lerp(center,weight);
    const x=(x1-x0)/(2*d),y=(y1-y0)/(2*d);
    tangent.set(-Math.atan2(y,Math.hypot(1,x)),Math.atan(x),0,'YXZ');
    align.setFromEuler(tangent).premultiply(machine.quaternion);
    object.quaternion.slerp(align,weight);
    object.scale.z+=(span*Math.hypot(1,x,y)-object.scale.z)*weight;
  }
  // The camera and visible block sample the same six-degree-of-freedom pose.
  // A free hinge follows its neighbors, a captured one follows the rollers.
  const object=new T.Object3D(),point=new T.Vector3();
  function pose(q,i,fine,feet,j) {
    const s=blockS(i), z=q.s-s, x=wallAt(q,i);
    const lift=zipLift(z);
    lifted=lift;
    roadPoint(s,x,lift,point);
    object.position.copy(point);
    const dx = (wallAt(q,Math.min(BLOCKS-1,i+1))-wallAt(q,Math.max(0,i-1)))/(2*PITCH);
    const dy = (zipLift(z-PITCH)-zipLift(z+PITCH))/(2*PITCH);
    const bend=roadDX(s),run=Math.sqrt(1+bend*bend);
    const horizontal=Math.sqrt(run*run+dx*dx),rise=roadSlope(s)+dy;
    const pitch=Math.atan2(rise,horizontal);
    object.rotation.set(pitch, -Math.atan(bend)-Math.atan2(dx,run), 0, 'YXZ');
    object.scale.z = Math.sqrt(horizontal*horizontal+rise*rise) * PITCH;
    if(fine){
      if(feet){
        object.position.y=point.y-lift+.013;
        object.rotation.x=Math.atan2(roadSlope(s),run);
        object.updateMatrix();
        feet.set(j,object.matrix,lift);
        object.position.y=point.y;
        object.rotation.x=pitch;
      }
      fit(object,z);
    }
    object.updateMatrix();
    return object;
  }
  // Read the selected panel after fitting it to the belt. Its travel
  // is measured perpendicular to the original unshifted wall.
  function measure(q,i){
    const s=blockS(i),dx=roadDX(s),p=object.position;
    q.blockAcross=(p.x-roadX(s)+(p.z+s)*dx)/Math.hypot(1,dx);
    q.blockLift=lifted;
  }
  return {prepare,fit,pose,measure,inverse};
}
