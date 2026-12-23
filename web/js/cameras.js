import * as T from 'three';
import {GUIDE,BLOCKS,clamp,mix,roadPoint,roadStride,smooth} from './road.js';
import {createBeltFrame} from './transfer.js';
import {blockS,FLIP_AT,outletIndex} from './drive.js';
import {inspectionView} from './inspection.js';
import {photograph} from './director.js';
import {lookouts,isLookout,overlook} from './lookouts.js';
import {channelRig} from './channel.js';

const onRoad = [
  'chase','cab','pickup','driver',
  'block','macro','cutaway','guide',
  'laydown','trail','hero','roadside',
  'drone','tower','under-deck','gulls'
].map(name=>({name}));
const aroundBay=[
  ...lookouts.map(({name})=>({name})),
  ...['vista point','skyline','sailboat','freighter'].map(name=>({name}))
];
export const bayCamera=name=>isLookout(name)||['vista point','skyline','sailboat','freighter'].includes(name);
export const cameraGroups=[onRoad,aroundBay];
export const cameras=cameraGroups.flat();
export function nextView(q,step=1) {
  const list=q.mode==='shift'?onRoad.slice(0,2):cameraGroups[+bayCamera(q.cam)];
  const i=list.findIndex(v=>v.name===q.cam);
  return list[i<0?0:(i+step+list.length)%list.length];
}
const p=new T.Vector3(), l=new T.Vector3();
export function createRig(camera,truck,landscape,finishSign,gulls,bridge,traffic) {
  const channel=channelRig(landscape),mount=createBeltFrame();
  let track=null, custom=null, entered=0, tower=640;
  function set(q,preset) {
    if(typeof preset==='string') preset={name:preset};
    if(!preset) return;
    custom = preset.pos && preset.look ? preset : null;
    const follow=!q.cinematic&&q.mode==='zen'&&track!==null&&
      (q.cam==='block'&&preset.name==='cutaway'||q.cam==='cutaway'&&preset.name==='block')&&
      Math.abs(q.s-blockS(track))<14.5;
    q.cam=custom?'custom':preset.name || 'chase';
    if(q.cam==='passengers'&&q.shot?.name!=='passengers')q.cam='chase';
    if(q.cam==='tower')tower=q.s<0?-640:640;
    if(!follow)track=null;
    entered=q.time;channel.reset();
  }
  function update(q,dt) {
    const local=(pos,look,fov)=>{
      p.fromArray(pos).applyQuaternion(truck.root.quaternion).add(truck.root.position);
      l.fromArray(look).applyQuaternion(truck.root.quaternion).add(truck.root.position);
      camera.fov=fov;
    };
    q.cutaway=q.cam==='cutaway';
    q.watchBlock=-1;
    camera.near=.1;
    const move=q.time;
    const narrow=1-smooth(.51,1.075,camera.aspect);
    const split=!q.mobile&&!q.review&&q.mode==='shift'&&q.result==='complete'&&!q.history?.archive&&innerWidth>=1024&&camera.aspect>=1.2;
    const spare=split?.96-544/innerWidth:1;
    if(q.review){
      inspectionView(q,camera,p,l,narrow);
    } else if(q.mode==='shift'&&q.result==='complete'){
      const t=q.finishTime;
      if(t<3.45){
        // Establish the gantry, then cut on the instant the amber bulbs change.
        const wide=!q.flipped&&camera.aspect>1.29;
        const a=wide?smooth(-.43,2.4,t):smooth(FLIP_AT-.61,4.26,t);
        if(wide){
          roadPoint(1775.6+2.6*a,1.3-.65*a,5.43+.7*a,p);
          roadPoint(1802,.12,6.94,l);
        }else{
          roadPoint(1780.9+3.43*a,-4.84+.32*a,6.05+.37*a,p);
          l.copy(finishSign);l.x-=.18;l.y-=.53;
        }
        const width=wide?21.5-a*2.04:q.flipped?10.13-a*.65:12.1;
        const height=Math.max(q.mobile?6.58:5.87,width/(camera.aspect*spare));
        camera.fov=2*Math.atan(.5*height/p.distanceTo(l))*180/Math.PI;
      }else{
        const a=t-3.45;
        roadPoint(-765+a*5.5,-4.8+a*.43,13.6-a*1.56,p);
        roadPoint(-709+a*5,1.43,.52,l);
        camera.fov=39;
      }
    } else if(isLookout(q.cam)){
      overlook(q,bridge,camera,p,l,narrow,q.time-entered);
    } else switch(q.cam){
      case 'hero':
        // Keep the working end and pick-up arm between the title and the pier.
        if(camera.aspect < 1.05) {
          local([5.65,4.8,21.7],[.1,-1.1,2.0],58);
        } else {
          const pan=.14*Math.sin(move*.22);
          local([5.32+pan,3.67,18.12],[-2.22,1.75,4.26],39.4 * Math.max(1,1.69/camera.aspect));
        }
        break;
      case 'cab':
        camera.near=.035;
        local(truck.cab.pos,truck.cab.look,truck.cab.fov+12*narrow);
        if(q.mobile)l.y-=.26+.9*narrow;
        break;
      case 'driver':
        camera.near=.036;
        local([.175,2.905,9.795],[.46,2.609,6.543],32*Math.max(1,.89/camera.aspect));break;
      case 'passengers':
        camera.near=.05;
        camera.fov=traffic.passengers(q,dt,p,l,camera.aspect);
        break;
      case 'pickup':
        // The road anchors these low lenses. They should not veer into
        // an overtaking car when the driver corrects the steering.
        local([0,0,0],[-.374+.35*narrow,1.771,-6.75],43.6+22*narrow);
        roadPoint(q.s+(13.83+.95*narrow)/roadStride(q.s),-.391+.43*narrow,1.73+.43*narrow,p);
        break;
      case 'block':{
        if(track===null||q.s-blockS(track)>12.4) track=clamp(outletIndex(q.s)+21,0,BLOCKS-1);
        const z=(q.s-blockS(track))*roadStride(q.s), out=smooth(9.75,12.35,Math.abs(z));
        q.watchBlock=track;
        mount.prepare(q);
        const panel=mount.pose(q,track,true);
        p.set(0,.895+out*.69,-.17).applyQuaternion(panel.quaternion).add(panel.position);
        l.set(0,.861+out*.35,.65).applyQuaternion(panel.quaternion).add(panel.position);
        camera.near=.01;camera.fov=78;
        break;
      }
      case 'cutaway':{
        if(track===null)track=clamp(outletIndex(q.s)+(q.cinematic?16:8),0,BLOCKS-1);
        else if(q.s-blockS(track)>9.62)track=clamp(outletIndex(q.s)+17,0,BLOCKS-1);
        q.watchBlock=track;
        const s=Math.abs(q.s);
        const clearance=Math.min(Math.abs(s-1080),Math.abs(s-983),Math.abs(s-640));
        const tilt=smooth(20,44,clearance);
        if(camera.aspect<1.04)local([1.6,20,8.2],[0,.67,1.5],54);
        else local([2.96+9.04*tilt,22.4-3.4*tilt,.567+1.733*tilt],[0,.67,0],33*Math.max(1,1.72/camera.aspect));
        break;
      }
      case 'guide':
        camera.near=.026;
        local([-.747,2.26+.43*narrow,-8.04],[-.83+.014*narrow,.587,-9.29],55.5+31*narrow);break;
      case 'trail':
        camera.near=.046;
        local([1.02,1.96,8.16],[1.46,.803,11.85],53.2+18*narrow);break;
      case 'laydown':
        camera.near=.024;
        local([0,0,0],[.499+.43*narrow,1.127,7.12],29.6+24*narrow);
        roadPoint(q.s-16.12/roadStride(q.s),3.484,.937+.26*narrow,p);
        break;
      case 'roadside':{
        // Fixed lenses along the parapets. Pan to follow the actual machine
        // and cut as it crosses the midpoint between successive positions.
        const gap=1280/21,n=Math.round(q.s/gap);
        const gate=Math.abs(n*gap+1510)<47;
        const at=gate?-1510:n*gap,dz=q.s-at;
        roadPoint(at,gate?-7.31:(n%2?9.7:-9.7),gate?4.32:4.83+4.87*narrow,p);
        roadPoint(q.s-dz*.388/(1+(dz/10)**2),GUIDE+q.error,1.65,l);
        const half=Math.max(4.51,(11.8-4.87*Math.min(1,Math.abs(dz)/24))/camera.aspect);
        camera.fov=Math.min(110+18*narrow,2*Math.atan2(half,p.distanceTo(l))*180/Math.PI);
        break;
      }
      case 'macro':
        camera.near=.025;
        local([2.83,.566,3.51],[1.37,.515,5.53],34.5+13*narrow);break;
      case 'drone':{
        const a=move*.14+.47;
        const s=Math.abs(q.s);
        camera.near=1.75;
        const clearance=Math.min(Math.abs(s-1080),Math.abs(q.s-1802),Math.abs(s-640));
        const tight=Math.max(smooth(72,24,clearance),smooth(109,63,Math.abs(s-983)),
          smooth(45,112,s)*(1-smooth(255,325,s)));
        const distance=mix(32+11.2*narrow,7,tight);
        const high=(22.5+7.3*narrow)*(1-smooth(70,145,s));
        const y=Math.max(high,17+Math.cos(a*.6)*7);
        // Fly high over the low cable. Settle behind the cab ahead of the
        // toll roof, lifting through the turn so the camera clears the truck.
        const gate=smooth(105,54,Math.abs(q.s+1510));
        local([mix(Math.cos(a)*distance,4.87,gate),
            mix(y,3.42,gate)+11*Math.sin(Math.PI*gate),
            mix(Math.sin(a)*distance,18.8+3*narrow,gate)],
          [0,1.4,0],42+18.2*narrow);
        break;
      }
      case 'tower':{
        // Hold the chosen saddle through midspan. Sweep past its outer
        // edge, matching the machine's speed directly over the portal.
        const d=q.s-tower, reach=Math.abs(d);
        const swing=smooth(185,18,reach);
        const side=2*smooth(-45,45,d)-1;
        p.set(21+40*swing,242,-tower-(12+18*swing)*side);
        roadPoint(q.s,GUIDE+q.error,1.96,l);
        camera.fov=48-21*smooth(238,26,reach)-22*smooth(740,1540,reach);
        break;
      }
      case 'under-deck':{
        const s=clamp(q.s,-800,1180);
        p.set(78,landscape.safeHeight(78,182-s,5),182-s);
        l.set(-45,72,-s-142);camera.fov=48;break;
      }
      case 'gulls':
        gulls.frame(p,l);camera.fov=camera.aspect<1?47:34;camera.near=.032;break;
      case 'sailboat':case 'freighter':
        camera.fov=channel.follow(q,q.cam,p,l,camera.aspect);
        break;
      case 'skyline':p.set(36,106,-190);l.set(2800,96,900+1100*narrow);camera.fov=37-3*narrow;break;
      case 'vista point':
        p.set(120,62,-1340);l.set(15-63*narrow,89,0);camera.fov=26+2.5*narrow;break;
      case 'custom':
        if(custom){p.fromArray(custom.pos);l.fromArray(custom.look);camera.fov=custom.fov||48;break;}
      default:{
        const plaza=smooth(62,26,Math.abs(q.s+1510));
        local([mix(6.235,3.72,narrow)-1.61*plaza,mix(4.255+1.415*narrow,3.79,plaza),19.7+2.17*narrow],
          [.49-1.36*narrow,1.82-.3*narrow,-.56+.82*narrow],
          37.4+narrow*clamp(27/camera.aspect-37.4,13.6,28.6));
        break;
      }
    }
    if(q.thumb&&!q.result&&q.cam==='chase'){
      // Anchor to the roadway. If the lens rode on the chassis its movement
      // would cancel the very steering correction a thumb just made.
      const tall=1-smooth(.74,1.28,camera.aspect);
      const plaza=smooth(44,18,Math.abs(q.s+1510));
      roadPoint(q.s-19-tall*1.2,4.97-tall*1.19-plaza*.96,5.19+.94*tall-plaza*.71,p);
      roadPoint(q.s-5.66,2.92-tall*1.15,.87+tall*.28,l);
      camera.fov=43.4+tall*12.6;
    }
    if(q.lesson&&q.cam==='chase'){
      const {stage,age}=q.lesson;
      // The demonstration moves along the real line and the driver's
      // last few placements. Hold the eye steady while the truck turns.
      const toLine=stage===1?smooth(0,1.48,age):stage===2?1:stage===3?1-smooth(0,1.68,age):0;
      const toWall=stage===2?smooth(0,1.6,age):stage===3?1-smooth(0,1.61,age):0;
      if(toLine){
        const eye=roadPoint(q.s-18.1,3.52,5.04);
        const aim=roadPoint(q.s-7.23,2.13,1.33);
        eye.lerp(roadPoint(q.s-16.61,2.21,10.92),toWall);
        aim.lerp(roadPoint(q.s-11.8,2.23,.78),toWall);
        p.lerp(eye,toLine);
        l.lerp(aim,toLine);
        camera.fov=mix(camera.fov,39.2+12*narrow+toWall*11.5,toLine);
      }
    }
    if(q.bump>.006&&!q.result&&(q.cam==='chase'||q.cam==='cab')){
      const shock=q.bump*Math.sin(5.7*Math.log(q.bump));
      p.y+=shock*(q.cam==='cab'?.06:.164);
      l.y-=shock*.23;
    }
    if(q.cinematic&&q.shot)photograph(q,camera,p,l,local,landscape);
    camera.position.copy(p);
    camera.lookAt(l);
    camera.updateProjectionMatrix();
    if(q.mobile&&q.mode==='title'&&q.cam==='hero'){
      const tall=camera.aspect<1.05;
      camera.projectionMatrix.elements[9]=tall?-.208:0;
      camera.projectionMatrix.elements[8]=tall?.055:-.14;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    if(q.thumb&&!q.result&&q.cam==='chase'){
      // Leave the first stretch of completed wall visible above the grip
      // in portrait, or to its left in landscape.
      const wide=smooth(.88,1.6,camera.aspect);
      camera.projectionMatrix.elements[8]=.14*wide;
      camera.projectionMatrix.elements[9]=mix(-.133,.083,wide);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    if(split){
      camera.projectionMatrix.elements[8]=spare-1;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    camera.updateMatrixWorld();

  }
  return {set,update,target:l};
}
