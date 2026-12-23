import * as T from 'three';
import {roadPoint,seeded,mix,clamp,smooth} from './road.js';
import {roadEdge} from './bridge/pavement.js';
import {walkEdge} from './bridge/deck.js';
import {flockModel} from './gull-model.js';

const V=T.Vector3, circle=2*Math.PI;
const fwd=new V(),eye=new V();
const view=new T.Frustum(),proj=new T.Matrix4(),bubble=new T.Sphere(new V(),1.24);
function gull(position,id,random) {
  return {id,position,scale:.94+.269*random(),seed:random()*circle,
    yaw:0,pitch:0,bank:0,phase:0,flight:0,beat:0,turn:0,blink:0,call:0,squash:0,
    cried:-1000,soundAt:0};
}
function pose(b,t,flight,force){
  const wobble=t*(.82+.04*Math.sin(b.seed))+b.seed;
  b.phase=t*(14.2+.69*Math.cos(b.seed))+b.seed*2.;
  b.flight=flight;b.beat=Math.sin(b.phase)*force;
  b.turn=(.36*Math.tanh(4*Math.sin(wobble*1.72))+.26*Math.cos(wobble))*(1.-.88*flight);
  b.blink=smooth(.994,1,Math.sin(wobble*1.53));
  const age=t-b.cried;
  b.call=smooth(0,.13,age)*(1.-smooth(.24,.49,age));
}
// Flight accelerates through the turn and decelerates at both ends of a lap.
// The first downstroke puts the bird above the roofs before a lane crossing.
function perch(b,t) {
  const age=t-b.launch;
  const duration=14.6+b.seed*.49;
  const elapsed=age-.185,left=duration-elapsed;
  const lift=smooth(.018,.36,age)*smooth(-.04,.38,left);
  const spurt=1-smooth(.21,2.7,Math.min(age,left));
  const yaw=b.side*(1.976+.167*Math.sin(b.seed));
  const p=b.position.copy(b.home);
  b.squash=.96*smooth(0,.132,age)*smooth(.32,.153,age);
  pose(b,t,lift,.96*spurt+.46*smooth(-.17,.84,Math.cos(t*1.12+b.seed)));
  if(elapsed<=0||left<=0) {
    b.bank=0;b.yaw=yaw;b.pitch=-.057*b.squash;
    return;
  }
  const u=elapsed/duration, rise=Math.min(elapsed,left);
  const a=u*circle-.059*Math.sin(2*circle*u), radius=18.4+b.seed*.74;
  const dive=1.-Math.exp(-rise*1.93);
  const dx=-b.side*radius*Math.cos(a), dz=-27*Math.sin(a);
  p.x-=b.side*radius*Math.sin(a);
  p.z-=27*(1-Math.cos(a));
  p.y+=dive*(2.56+(.73+.18*Math.cos(b.seed))*rise)
        +.34*Math.sin(2*a)+.082*b.beat*lift;
  b.yaw=Math.atan2(-dx,-dz);
  b.yaw+=Math.atan2(Math.sin(yaw-b.yaw),Math.cos(yaw-b.yaw))*(1-smooth(.02,.62,rise));
  b.pitch=(.11+.41*Math.exp(-rise*1.62))*Math.cos(a)*lift;
  b.bank=b.side*(.26+.086*Math.sin(a))*smooth(.47,1.65,rise);
}

export function createGulls(scene) {
  const close=flockModel(scene,true,20),distant=flockModel(scene,false,84);
  const random=seeded(723), birds=[],flocks=[],sailors=[],swarm=[];
  let watch=null,state=null,viewing=false,cloud=-999,callAt=7,station=0;
  for(let row=-28;row<30;row++){
    const start=-50.95+44*row+(row?random()*11:0);
    const d=Math.abs(start);
    if(d>1285||[640,983,1080].some(v=>Math.abs(d-v)<30))continue;
    const side=row%3===1?-1:1,outer=row%4===1;
    const group=[];
    for(let j=0;j<(row%4===0?3:2);j++){
      const s=start+j*(1.69+.53*random());
      const x=(outer?walkEdge(s):roadEdge(s)+.3)*side;
      const home=roadPoint(s,x,outer?1.48:1.466);
      const b=gull(home.clone(),birds.length,random);
      Object.assign(b,{s,side,home,launch:-999,group,outer});
      group.push(b);birds.push(b);
    }
    flocks.push(group);
  }
  for(let i=0;i<31;i++){
    const b=gull(new V(),birds.length+i,random);
    const sign=i%2===0?1:-1;
    b.scale*=1.04;
    b.orbit={x:(57+random()*151)*sign,y:12+random()*113,z:-847+random()*1749,
      r:25+random()*56,rate:sign*(.074+random()*.146)};
    sailors.push(b);
  }
  for(let i=0;i<6;i++)swarm.push(gull(new V(),177+i,random));
  // A pair rides the two wiper housings. Both exist in truck coordinates
  // throughout the encounter, including when the driver switches seats.
  const visitors=[gull(new V(),190,random),gull(new V(),191,random)];
  function hitchhikers(q,event,truck){
    const a=q.dispatch?.job;
    for(const b of visitors)b.visible=false;
    if(!truck||q.result||a?.kind!=='gull')return;
    truck.updateMatrix();
    const departure=a.done?q.time-a.end:0;
    const elapsed=a.age-departure;
    for(let i=0;i<2;i++){
      const b=visitors[i],side=i?1:-1;
      const dir=i?1:a.dir;
      const t=elapsed-a.lead+.18*i;
      const land=smooth(-2.82,.03,t);
      const leave=smooth(0,.9,departure);
      b.visible=elapsed>0&&departure<1.88;
      b.scale=i?1.48:1.36;
      const flare=1-smooth(-.1,.52,t);
      const flight=Math.max(flare,smooth(.02,.32,departure));
      pose(b,q.time,flight,.54+.45*smooth(-1.3,-.21,t));
      b.squash=.61*smooth(-.15,.08,t)*smooth(.34,.09,t)+.38*smooth(0,.12,departure)*smooth(.31,.12,departure);
      const approach=1-land;
      const dx=i?(12*approach+2.5*Math.sin(Math.PI*land)):dir*14*approach;
      const dz=i?9.64*approach+4.1*Math.sin(Math.PI*land):21.5*approach;
      const bounce=flight*.098*b.beat;
      b.position.set(
        .507*side+dx+(i?-1:dir)*departure*departure*7,
        1.78+approach*(i?5.16:6.7)+bounce+departure*(2.12+2.12*departure),
        side*(8.08+dz+.25*flare+departure*2.8)
      ).applyMatrix4(truck.matrix);
      const target=i?3.85:2.18;
      const heading=i?1.03:Math.PI+.59*dir;
      b.yaw=truck.rotation.y+mix(heading,target,smooth(-1.23,.53,t))+(i?-1.64:1.8*dir)*leave;
      b.bank=flight*(.32*Math.sin(4.5*t)+.25*dir*leave);
      b.pitch=mix(-.13,.31,smooth(-1.42,-.3,t))*flare+.52*leave;
      if(a!==b.visit){b.visit=a;b.cried=-100;b.callStage=0}
      if(!i&&!a.done&&b.callStage<2&&t>[-1.65,.66][b.callStage]){
        b.cried=q.time;b.callStage++;
        event('gull',{i:b.callStage,pos:b.position,rate:b.callStage===1?1.06:.9});
      }
    }
  }

  function nearest(s) {
    let score=Infinity,bird=birds[0];
    for(const group of flocks) {
      const b=group[0],d=b.s-s;
      const loss=Math.abs(d-10)+Math.max(0,-d-6)*1.6+(b.outer?8:0);
      if(loss<score){score=loss;bird=b;}
    }
    return bird;
  }
  function startle(q,event,signal='gulls'){
    const who=watch||nearest(q.s);
    const few=signal==='horn';
    const radius=few?25:signal==='foghorn'?180:84;
    let cry=0;
    for(const group of flocks){
      if(group!==who.group && (watch||group[0].s-q.s>radius||group[0].s-q.s< -14))continue;
      if(Math.abs(group[0].s-q.s)>radius&&!watch)continue;
      for(let i=0;i<group.length;i++){
        const b=group[i];
        if(q.time-b.launch<18.1)continue;
        b.launch=q.time+i*.146+.04*Math.sin(b.seed);
        if(cry++<3){
          b.cried=b.launch+.073;
          event('gull',{i:b.id,rate:1.01+.1*Math.sin(b.seed),pos:b.position,delay:Math.max(0,b.cried-q.time)});
        }
      }
    }
    // G also calls up a passing group, so the interaction stays visible
    // on the approach where there are no pedestrian railings.
    if(signal==='gulls' && !watch && q.time-cloud>4.6) {
      station=q.s;cloud=q.time;
      if(cry===0)event('gull',{i:1,pos:roadPoint(q.s+17,8,5),rate:1.03});
    }
  }
  function update(q,dt,event,truck) {
    if(q!==state){
      state=q;viewing=false;cloud=-999;watch=null;callAt=6.9;
      for(const b of birds)b.launch=b.cried=-999;
      for(const b of swarm)b.visible=false;
    }
    if(q.cam==='gulls'&&!viewing)watch=nearest(q.s);
    viewing=q.cam==='gulls';
    if(!viewing)watch=null;
    hitchhikers(q,event,truck);
    for(const b of birds){
      perch(b,q.time);
      if(q.driving&&q.s>=b.s-2.3 && q.prevS<b.s-2.3 && b.id%11===2 &&
          q.time-b.launch>19 && !viewing) b.launch=q.time;
    }
    for(const b of sailors){
      const t=q.time,{x,y,z,r,rate}=b.orbit,a=b.seed+t*rate;
      pose(b,t,1,.68*smooth(.06,.79,Math.sin(t*.76+b.seed)));
      b.position.set(x+r*Math.cos(a),y+6*Math.sin(.62*a)+b.beat*.07,z+r*Math.sin(a));
      b.yaw=Math.atan2(rate*Math.sin(a),-rate*Math.cos(a));
      b.bank=.32*Math.sign(rate);b.pitch=.054*Math.cos(.62*a);
    }
    for(let i=0;i<swarm.length;i++){
      const b=swarm[i],age=q.time-cloud-i*.182;
      b.visible=age>0&&age<15;
      if(!b.visible)continue;
      const s=station+18+3*age+Math.cos(b.seed)*4;
      const x=15.1-age*(7.1+.61*Math.sin(b.seed))+.78*Math.sin(age*1.01+i);
      const side=1+Math.sin(i+1);
      const h=3.1+3.9*smooth(0,2.42,age)+side*1.59+age*.53+3.*smooth(7,12,age);
      roadPoint(s,x,h,b.position);
      pose(b,q.time,1,mix(.96,.35,smooth(1.5,3,age)));
      b.yaw=1.16;b.bank=-.13*Math.sin(age*1.9+i);
      b.pitch=mix(.41,.06,smooth(.7,2.19,age));
      b.position.y+=.082*b.beat;
    }
    if(!q.paused&&dt&&q.time>=callAt){
      const b=watch||nearest(q.s);
      callAt=q.time+11+8*(1.+Math.sin(callAt*1.13));
      b.cried=q.time;
      event('gull',{i:b.id,pos:b.position,rate:.94+.085*Math.sin(b.seed)});
    }
  }
  function frame(p,l) {
    if(!watch)return false;
    const b=watch;
    const h=b.position;
    const flying=state.time-b.launch;
    const flight=smooth(.076,.878,flying)*smooth(-.12,.77,14.785+b.seed*.49-flying);
    // Three-quarter portrait on the rail, easing back as the wings open.
    l.copy(h);l.y+=b.scale*(.293+.071*flight);
    eye.set(-b.side*.881,.607,1.429);
    fwd.set(-b.side*1.37,1.57,4.22);
    p.copy(h).add(eye.lerp(fwd,flight));
    return true;
  }
  function draw(camera){
    view.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const scale=Math.tan(camera.fov*Math.PI/360)*2.2;
    function bird(b){
      const distance=b.position.distanceTo(camera.position)*scale;
      if(distance>380)return;
      bubble.center.copy(b.position);
      if(view.intersectsSphere(bubble))(distance<22?close:distant).draw(b);
    }
    for(const b of visitors)if(b.visible)bird(b);
    for(const b of birds)bird(b);
    for(const b of sailors)bird(b);
    for(const b of swarm)if(b.visible)bird(b);
    close.finish();distant.finish();
  }
  return {frame,update,draw,startle};
}
