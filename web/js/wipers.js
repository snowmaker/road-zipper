// One oscillator drives both parallel linkages, the glass shader and the
// two strokes of the rubber blade. Simulation dt is capped at 160 ms.
export const WIPER_HZ=.736;
export function moveWipers(wet,dt,arm){
  arm.stroke=null;
  if(!dt||(!wet&&!arm.active))return;
  const before=arm.sweep;
  let next=before+dt*WIPER_HZ;
  if(next>=1){
    next=wet?next-1:0;
    arm.active=wet;
    if(wet)arm.stroke='sweep-out';
  }else if(!arm.active){
    arm.active=true;
    arm.stroke='sweep-out';
  }else if(before<.5&&next>=.5)arm.stroke='sweep-in';
  arm.sweep=next;
}
