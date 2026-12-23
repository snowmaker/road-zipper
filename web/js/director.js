import {clamp, mix, smooth,roadPoint,roadStride} from './road.js';

// Each section is measured in bars of the original 80 bpm score. The camera
// runs on the simulation clock, so a still photo also stops the edit.
export const clips=[
  ['approach', 'chase',       2],
  ['pickup',   'pickup',    1.5],
  ['rollers',  'macro',     1.5],
  ['transfer', 'cutaway',     2],
  ['ride',     'block',       3],
  ['hands',    'cab',       1.5],
  ['crew',     'driver',      1, .42, 'wave'],
  ['passengers','passengers', 1],
  ['release',  'macro',     1.5],
  ['takeoff',  'gulls',       2, 1.12, 'gulls'],
  ['wake',     'sailboat',    2],
  ['span',     'under-deck',  2],
  ['cargo',    'freighter',   2],
  ['city',     'skyline',     1],
  ['steel',    'tower',     1.5],
  ['orbit',    'drone',       2],
  ['profile',  'hero',      1.5],
  ['trail',    'chase',     1.5],
  ['crossing', 'vista point', 1.5]
].map(([name,cam,bars,cue,signal])=>({name,cam,seconds:3*bars,cue,signal}));

export function createDirector(rig,action) {
  let index=0,began=0,signaled=false,before=null;
  function cut(q,i,at=q.time){
    index=(i+clips.length)%clips.length;
    began=at;signaled=false;
    const next=clips[index];
    // Pick the lens on the cut. Changing the sky midway through a shot
    // should leave the current camera on its rail.
    const lowVisibility=q.weather==='fog'||q.weather==='rain';
    q.shot={...next,index,age:0,t:0,overPlaza:Math.abs(q.s+1510)<86,lowVisibility};
    q.optics=null;
    rig.set(q,next.cam);
  }
  function begin(q,name){
    if(q.mode!=='zen'||q.paused||q.photo)return;
    if(!q.cinematic)before={cam:q.cam,auto:q.auto};
    q.auto=true;
    q.cinematic=true;
    cut(q,Math.max(0,clips.findIndex(clip=>clip.name===name)));
  }
  function leave(q){
    if(!q.cinematic)return;
    q.cinematic=false;
    q.auto=before?.auto??true;
    q.shot=q.optics=null;
    rig.set(q,before?.cam&&before.cam!=='custom'?before.cam:'chase');
    before=null;
  }
  function step(q,by=1) {
    if(q.cinematic&&!q.photo)cut(q,index+by);
  }
  function update(q){
    if(!q.cinematic||q.photo)return;
    // Reacquire after a completed Zen crossing moves to the Presidio.
    if(!q.shot)cut(q,0);
    while(q.time-began>=q.shot.seconds-1e-7)cut(q,index+1,began+q.shot.seconds);
    const shot=q.shot;
    shot.age=Math.max(0,q.time-began);
    shot.t=clamp(shot.age/shot.seconds);
    if(shot.signal&&!signaled&&shot.age>=shot.cue){
      signaled=true;
      action(shot.signal);
    }
  }
  return {begin,leave,step,update};
}

// The camera is already at its named rig when a cut begins. Local shots use
// the live vehicle transform. Bay shots keep a level horizon as the ship rolls.
export function photograph(q,camera,p,l,local,landscape) {
  const clip=q.shot;
  const t=mix(clip.t,smooth(0,1,clip.t),.38);
  const portrait=1-smooth(.59,1.23,camera.aspect);
  const room=clamp((1.76-camera.aspect)*.88,0,1);
  let iris=0,distance=0;
  const toll=smooth(63,24,Math.abs(q.s+1510));
  const landmark=Math.min(...[640,983,1080].map(s=>Math.abs(Math.abs(q.s)-s)));
  const nearPier=smooth(72,26,landmark);
  const station=Math.abs(q.s);
  const lowCable=.945*smooth(22,75,station)*(1-smooth(215,278,station));
  const sideLimit=Math.max(nearPier,toll,lowCable);
  switch(clip.name) {
    case 'approach':{
      const y=6.94-t*3.88;
      local([5.89+t*.22-1.64*room, mix(y,3.91,toll)+portrait,24.8-8*t+room*4.1],
        [.09-.36*room,1.354+.42*t,1.18+t*1.73],32+7*t+18.4*room);
      iris=.0022;distance=p.distanceTo(l)-3.28;
      break;
    }
    case 'pickup':
      local([0,0,0],[-.473-.49*t+.44*room,1.685-.712*t,-7.04-.66*t],39.4+8.6*t+15*room);
      roadPoint(q.s+(14.13-2.725*t+.74*room)/roadStride(q.s),-.397+.41*room,1.54-.657*t,p);
      iris=.0031;distance=p.distanceTo(l)-.42;
      break;
    case 'rollers':
      local([2.96+.42*t,.713-.202*t,3.81+1.64*t],[1.36+.15*t,.537,5.371+.229*t],35.6+8*room);
      distance=p.distanceTo(l)-.19;iris=.0034;
      break;
    case 'transfer':{
      const angle=(1-room)*.35*(.5-t);
      const x=p.x-l.x,z=p.z-l.z;
      p.x=l.x+Math.cos(angle)*x-Math.sin(angle)*z;
      p.z=l.z+Math.sin(angle)*x+Math.cos(angle)*z;
      camera.fov+=2.8-3.35*t;
      break;
    }
    case 'ride':camera.fov=72+5*Math.sin(Math.PI*t);break;
    case 'hands':
      // Follow the guide arm from the instrument panel to the road.
      local([-.542-.064*t,2.856+.026*t,-6.44-.043*t],
        [.736-1.58*t,.711+1.239*t,-13.72],69.8-4.2*t+12*room);
      break;
    case 'crew':
      local([.273-.21*t,2.887+.048*t,9.81-.266*t],[.457,2.624,6.545],33.5-t*2+15*room);
      iris=.0028;distance=2.81-.249*t;
      break;
    case 'passengers':
      iris=.00135;distance=p.distanceTo(l)-.075;
      break;
    case 'release':
      local([2.642+.071*t,.56-.25*t,6.83+1.358*t],
        [1.26+.164*t,.535-.089*t,5.37+1.065*t],36.6+6*room);
      iris=.0032;distance=p.distanceTo(l)-.156;
      break;
    case 'takeoff':
      camera.fov+=-3+5.4*t;
      iris=.006*(1.-smooth(.17,.7,t));distance=p.distanceTo(l)-.064;
      break;
    case 'wake':
      camera.fov+=3.4-3.86*t;
      break;
    case 'span':{
      const x=89-61*t,z=604-143*t;
      p.set(x,landscape.safeHeight(x,z,9.5+8.65*t),z);
      l.set(-33-48*t,61+11*t,709+74*t);
      camera.fov=54+room*6;
      break;
    }
    case 'cargo':camera.fov+=2.7*(1-t);break;
    case 'city':
      if(clip.lowVisibility){
        p.set(3060-35*t,102-13*t,-462+74*t);
        l.set(2886+30*t+13*portrait,48+9*t,-335+15*t);
        camera.fov=41-5*t+10*room;
        break;
      }
      p.set(2802+111*t-81*t*portrait,94+28*t,-1097+69*t-62*portrait);
      l.set(3100+34*t-121*room-50*t*portrait,83-33*t,695);
      camera.fov=29+1.56*t+room*9+portrait;
      break;
    case 'steel':
      p.set(213-97*t,174+62*t,858-115*t);
      l.set(-82+35*t,103+14*t,174-300*t);
      camera.fov=42+8*room;
      break;
    case 'orbit':{
      // Close in above the traffic before a portal would mask the truck.
      const a=.895-1.868*t;
      const radius=(25.3+7*portrait)*(1-.79*sideLimit);
      local([radius*Math.cos(a),mix(22.3-5.38*t,16.3,sideLimit),
          radius*Math.sin(a)+sideLimit*11],[.05,1.5,0],39+15*room);
      if(clip.overPlaza)local([4.867,3.42,20.7-4*t],[.513,1.75,1.23],37+18*room);
      break;
    }
    case 'profile':
      local([mix(7.865-.514*t,4.87,toll),mix(3.26-.94*t,3.44,toll),16.8+1.59*t+3*room],
        [1.117-.966*t,1.742,3.08-.41*t],34.8+21.2*room);
      iris=.00275;distance=p.distanceTo(l)-1.83;
      break;
    case 'trail':
      local([2.713+.71*t,1.21+.54*t,13.15+6.29*t+3*room],
        [1.038-.702*t,1.496+.22*t,7.75-5.2*t],40.8-5.2*t+25*room);
      iris=.0025;distance=p.distanceTo(l)-.38;
      break;
    case 'crossing':
      if(clip.lowVisibility){
        p.set(147-25*t,170+41*t,-956+64*t);
        l.set(12-45*t+22*room*t,132+25*t,-600-12*t);
        camera.fov=43-5*t+4*room;
        break;
      }
      p.set(129+37*t,72+30*t,-1328+68*t);
      l.set(33+12*t-69*room,94+9*t,0);
      camera.fov=26.9+4.1*t+2.54*portrait;
      break;
  }
  if(iris>.00015){
    q.optics??={ev:0,tint:0};
    q.optics.iris=iris;
    q.optics.distance=Math.max(.111,distance);
  } else q.optics=null;
}
