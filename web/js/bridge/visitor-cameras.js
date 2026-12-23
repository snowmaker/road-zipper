import {Vector3} from 'three';
import {mix,smooth,roadPoint} from '../road.js';
import {walkEdge} from './deck.js';

// Leave sky on either side of their hats, clear of the nearest hanger.
export const portraitStation=-29.42;

// Use the exact path clock of the red-coated rider. A spot between the two
// sidewalk lanes keeps the other bikes beside the shot as they ride past.
export function visitorCameras(rider,south,north) {
  const pose={p:new Vector3()},turnEye=new Vector3(),dolly=new Vector3();
  const viewAngle=(degrees,width,aspect)=>
    Math.max(degrees,Math.atan(width/Math.max(.43,aspect))*360/Math.PI);

  function track(time,eye) {
    rider.path.sample(rider.start,time,pose);
    const {p,s,yaw}=pose,forward=Math.cos(yaw);
    const ahead=s-3.76*forward;
    const edge=walkEdge(ahead),bend=smooth(13.16,16.5,edge);
    // On the bends the passing cyclist leans nearly half a metre inward.
    // Move the lens over our own wheel track until both riders straighten.
    const inset=mix(1.485+.145*forward,1.15-.5*forward,bend);
    roadPoint(ahead,inset-edge,1.74,eye);

    // Each turnaround is a ninety-centimetre radius. Rise above the rail
    // and begin the pan before the tight bend instead of swinging sideways
    // at the wheel's steering rate.
    const clearance=Math.min(s-south,north-s);
    if(clearance<9) {
      const sign=s>0?-1:1;
      const phase=.5-sign*forward*(.151+.349*smooth(0,9,clearance));
      const a=Math.PI*(phase+(s>0?1:0)),c=Math.cos(a),u=Math.sin(a);
      turnEye.set(-11.68+1.58*u+.37*c,p.y+3.74+.23*u*u,p.z+3.1*c-.48*u);
      eye.lerp(turnEye,smooth(9,1.55,clearance));
    }
  }
  function riderView(time,eye,look,aspect=16/9) {
    // A centered filter damps abrupt lateral accelerations around the
    // steel piers and makes the framing repeatable when paused or seeking.
    eye.set(0,0,0);
    let bend;
    for(let i=-2;i<=2;i++) {
      track(time+.123*i,dolly);
      eye.addScaledVector(dolly,(3-Math.abs(i))/9);
      if(!i) {
        look.copy(pose.p);
        bend=smooth(9,1.55,Math.min(pose.s-south,north-pose.s));
      }
    }
    look.y+=.965*rider.scale;
    // In portrait, leave the waving hand room as the rider leans into a turn.
    return viewAngle(44.5+5.5*bend,.329+.124*bend,aspect);
  }

  function visitorView(time,eye,look,aspect=16/9) {
    eye.set(10.05,68.46,.7-portraitStation);
    look.set(12.52,67.919,-.49-portraitStation);
    return viewAngle(50.5,.407,aspect);
  }
  return {riderView,visitorView};
}
