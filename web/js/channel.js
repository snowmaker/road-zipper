import {clamp, smooth} from './road.js';

// Sail with a single hull until it has cleared the strait. Keep a steady
// horizon on the camera boat, independent of the subject's roll and heave.
export function channelRig(landscape) {
  let target=null,side=1,since=0,kind='';
  function choose(q,name){
    const sail=name==='sailboat';
    let best=Infinity;
    for(const boat of landscape.boats){
      const {mesh,length}=boat;
      if(!mesh.visible || (sail?length>=23:length<=110))continue;
      const {x,z}=mesh.position;
      // One returning sloop always lies within 870 m. A far boat that
      // happens to line up with the truck would reset the pan every tick.
      if(sail&&Math.abs(x)>958)continue;
      const score=sail?Math.abs(Math.abs(x)-174)+.47*Math.abs(z+clamp(q.s,-356,356))+(x<0?37:0):Math.abs(x);
      if(score<best){best=score;target=boat;}
    }
    side=target.mesh.position.x<0?-1:1;
    since=q.time;kind=name;
  }
  function follow(q,name,p,l,aspect) {
    const sail=name==='sailboat';
    if(!target||name!==kind||!target.mesh.visible||Math.abs(target.mesh.position.x)>(sail?958:1844)||
        q.time<since)choose(q,name);
    const {mesh,length,scale}=target;
    const {x,y,z}=mesh.position;
    const t=q.time-since;
    const azimuth=sail?1.02+.44*Math.sin(.093*t):1.1+.498*Math.sin(.064*t);
    const distance=length*(sail?2.28:1.161)*Math.max(1,(sail?.729:1.31)/aspect);
    const altitude=sail?(5.28+2.11*Math.sin(t*.15))*scale:(25.9+8.47*Math.sin(t*.093))*scale;
    p.set(x+side*distance*Math.cos(azimuth),altitude,z+side*distance*Math.sin(azimuth));
    p.y=landscape.safeHeight(p.x,p.z,p.y,mesh);
    l.set(x,y*.45+(sail?8.81:14.53)*scale,z);
    // Ease the boat toward the camera rather than changing the perspective
    // abruptly as a higher craft crosses in front.
    const rise=smooth(3,22,p.y-altitude);
    return (sail?39.8:35.8)+(sail?0:3.6*smooth(1.32,.85,aspect))+rise*4;
  }
  return {follow,reset(){target=null;}};
}
