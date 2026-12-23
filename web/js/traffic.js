import * as T from 'three';
import {tollLaneX} from './bridge/pavement.js';
import {passenger,watch} from './passenger.js';
import {greetings} from './greetings.js';
import {squeeze} from './challenges.js';
import {Forge} from './truck-forge.js';
import {models,body,wheel,driver,commuterMaterial,paintMaterial,freeGarage,commuter,carShadow} from './vehicles.js';
import {LANE,GUIDE,roadPoint,roadDX,roadPitch,seeded,smooth,clamp} from './road.js';

const paint = [0xc74836,0x24818c,0xf3e3c4,0x3d5778,0x96bed6,0xd58c61,0x8dba83,0x5f6378,
  0x513f4c,0x679493,0xf0cb85,0xe3e1dc,0xedebde,0x934532,0x413e47,0x6388ae].map(hex=>new T.Color(hex));
const lanes=[-2.5,-1.5,-.57,1.57,2.5,.5];

// A little raised camera pod for the fleet cars. The painted rim, rubber
// mount and recessed lenses share a single instanced draw.
function scanner(){
  const g=new Forge();
  for(const s of [-1,1]){
    g.box(0x203443,s*.36,.018,0,.113,.15,.46,.037);
    g.box(0x29b6b5,s*.38,.114,0,.176,.093,.327,.038);
    g.disc(0x173343,s*.38,.112,.17,.041,.023,9);
  }
  g.box(0xe7f9f9,0,.086,0,.91,.096,.539,.042);
  g.cyl(0x1e3851,0,.154,0,.231,.09,16);
  g.cyl(0x09b3b6,0,.216,0,.259,.052,18);
  g.cyl(0x193045,0,.294,0,.237,.123,18);
  g.cyl(0xf0fff7,0,.392,0,.264,.105,18,.211);
  for(let j=0;j<8;j++){
    const eye=g.at(0,.294,0,0,j*.25*Math.PI);
    eye.disc(0x597d9e,0,0,.236,.041,.019,8);
    eye.disc(0x092433,0,0,.248,.026,.013,8);
  }
  return g.geometry();
}

function contact() {
  const w=112,h=224, pixels=new Uint8Array(w*h*4);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    const u=Math.abs(2*x/w-1),v=Math.abs(2*y/h-1);
    const outer=Math.hypot(Math.max(0,u-.32)*1.75, Math.max(0,v-.45)*1.9);
    const tire=Math.hypot((u-.52)*1.5,(v-.423)*2.04);
    const opacity=.53*smooth(1.07,.23,outer)+.39*smooth(.32,0,tire);
    pixels[i]=pixels[i+1]=pixels[i+2]=255;pixels[i+3]=Math.round(opacity*255);
  }
  const map=new T.DataTexture(pixels,w,h);map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipMapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return new T.MeshBasicMaterial({map,color:0x131623,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
}

export function createTraffic(scene,spray) {
  const seed=seeded(471), cars=[], batches=[], daylight={value:0}, mat=paintMaterial(daylight), distant=paintMaterial(daylight,true);
  const glazing=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.389,metalness:.14,roughness:.248,depthWrite:false});
  const trim=new T.MeshStandardMaterial({vertexColors:true,roughness:.61});
  const skin=commuterMaterial();
  const hello=greetings(cars);
  let companion=null;
  const silhouette=new T.MeshBasicMaterial({depthWrite:false,colorWrite:false});
  function batch(name,geo,m,count,casts=false) {
    const inst=new T.InstancedMesh(geo,m,count);
    inst.name='Commute / '+name; inst.frustumCulled=false;
    inst.castShadow=casts;inst.receiveShadow=!casts;
    if(casts){
      // Submit the simple hull only while the sun records depth. Restoring
      // a zero count omits this batch from the color and reflection passes.
      inst.layers.set(1);
      inst.onBeforeShadow=()=>inst.count=inst.userData.casters;
      inst.onAfterShadow=()=>inst.count=0;
    }
    inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batches.push(inst);scene.add(inst);return inst;
  }
  const types=models.map((model,i)=>{
    const fine=body(model,true),coarse=body(model,false);
    return {
      model,
      shadow:batch(model.kind+' shadows',carShadow(model),silhouette,32,true),
      close:batch(model.kind,fine.shell,mat,32),
      windows:batch(model.kind+' glass',fine.glass,glazing,32),
      low:batch(model.kind+' middle',coarse.shell,mat,72),
      far:batch(model.kind+' distant',commuter(model),distant,384),
      driver:batch('driver '+i,driver(i),skin,32)
    };
  });
  const puppies=batch('passengers',passenger(),skin,32);
  const tires=batch('tires',wheel(),trim,168);
  const contactPatch=batch('contact',new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),contact(),192);
  contactPatch.renderOrder=-1;
  const pods=batch('fleet camera',scanner(),trim,20);
  const fleetWhite=new T.Color(0xf3fcfa);
  let convoy;
  freeGarage();

  // Constant headway within a lane prevents rear-ending while overtaking.
  // A small lateral weave makes every mirror pass at a different clearance.
  for(let j=0;j<lanes.length;j++)for(let i=0;i<124;i++){
    const s=(i+.1+.65*seed())*36-2232;
    const type=[0,0,1,1,2,2,3,0,4][Math.floor(seed()*9)];
    cars.push({s,j,dir:j<3||j===5?-1:1,x:lanes[j]*LANE,offset:seed()*6.28,v:[17,20,22,21,18,22][j],
      passenger:(i+4*j+7)%13===0,
      type, color:paint[Math.floor(seed()*paint.length)], person:Math.floor(seed()*types.length), angle:0});
  }
  // Open on the beat between two overtakes, keeping the working end in view.
  // These are initial positions only. The lane stays open throughout the drive.
  for(const [lane,index,s,tint] of [
    [1,60,-47,8],[2,60,-54,6],
    [0,63,48,5],[1,63,53,1],[2,63,46,2],
    [3,58,-146,9],[3,59,-99,15],[3,60,-43,8],[3,61,-23,10],
    [4,58,-144,3],[4,59,-104,1],[4,60,-51,12],[4,61,-16,5],
  ])Object.assign(cars[lane*124+index],{s,color:paint[tint]});
  const obj=new T.Object3D(),piece=new T.Object3D(),frustum=new T.Frustum(),vp=new T.Matrix4();
  const volume=new T.Sphere();
  function part(mesh,x,y,z,rx,ry,rz,scale=1) {
    piece.position.set(x,y,z);piece.rotation.set(rx,ry,rz,'YXZ');piece.scale.setScalar(scale);
    piece.updateMatrix();piece.matrix.premultiply(obj.matrix);
    mesh.setMatrixAt(mesh.count++,piece.matrix);
  }
  function add(mesh,matrix,color) {
    if(color)mesh.setColorAt(mesh.count,color);
    mesh.setMatrixAt(mesh.count++,matrix);
  }
  function lateral(c,s,q){
    const lane=tollLaneX(s,c.x,q.flipped);
    const sway=.082*Math.sin(q.time*.84+c.offset);
    if((c.j!==2&&c.j!==3)||!q.dispatch)return lane+sway;
    const gap=GUIDE+c.dir*(2.07+models[c.type].w+.14);
    return lane+sway+squeeze(q)*(gap-lane-sway);
  }
  function orient(c,s,x,q) {
    const turn=.5*(tollLaneX(s+1,c.x,q.flipped)-tollLaneX(s-1,c.x,q.flipped));
    obj.rotation.set(roadPitch(s)*c.dir,-Math.atan(roadDX(s)+turn)+(c.dir===1?0:Math.PI),-.009*Math.sign(x)*c.dir,'YXZ');
    obj.updateMatrix();
  }
  // A reverse angle on the same live passing lane. The camera is set up
  // before traffic advances, so sample the driver's upcoming position.
  function passengers(q,dt,p,l,aspect) {
    const shot=q.shot;
    if(!shot.car) {
      let best=Infinity;
      for(const c of cars)if(c.j===2){
        const arrival=(c.s-c.v*dt-q.s)/(c.v+q.speed);
        const cost=Math.abs(arrival+shot.age-1.43)+(c.type===4?.12:0);
        if(cost<best){shot.car=c;best=cost;}
      }
      companion=shot.car;
      const pass=shot.age+(shot.car.s-shot.car.v*dt-q.s)/(shot.car.v+q.speed);
      shot.reply=clamp(pass-.54,.43,1.27);
      hello.respond(q,shot.car,q.time-shot.age+shot.reply);
    }
    const c=shot.car,m=types[c.type].model,s=c.s-c.v*dt,x=lateral(c,s,q);
    roadPoint(s,x,0,obj.position);
    orient(c,s,x,q);
    const u=smooth(0,1,shot.t);
    p.set(-.26+.51*u,m.belt+.427-.083*u,m.front-2.54+.69*u).applyMatrix4(obj.matrix);
    l.set(.005+.105*u,m.belt+.247,m.front+.829).applyMatrix4(obj.matrix);
    const h=Math.max(1.1-.145*u,1.948/aspect);
    return 360/Math.PI*Math.atan(h*.5/p.distanceTo(l));
  }
  function update(q,dt,camera,onEvent) {
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    daylight.value=q.lamps;
    hello.update(q,onEvent);
    // Keep the passenger in the car if the viewer returns to chase mid-wave.
    if(companion&&!q.shot?.car&&Math.abs(companion.s-q.s)>55)companion=null;
    const zoom=clamp(.364/Math.tan(camera.fov*Math.PI/360),1,1.91);
    const job=q.dispatch?.job;
    const call=job?.kind==='convoy'?job:null;
    // Select actual approaching cars once, while they are in the distance.
    // No fixed-time spawning beside the truck or switching models mid-pass.
    if(call&&call!==convoy){
      convoy=call;
      for(const c of cars)if(c.j===2||c.j===3){
        const speed=c.dir===1?c.v+10-q.speed:c.v+q.speed;
        const arrival=(q.s-c.s)*c.dir/speed;
        if(arrival>(c.dir===1?1.84:2.51)&&arrival<8.43)c.fleet=q.dispatch;
      }
    }
    for(const m of batches)m.count=0;
    for(const c of cars){
      if(c.j===5 && (!q.flipped||c.s>q.s-18))continue;
      const old=c.s;
      const rate=c.v+(q.mode==='shift' && c.dir===1?(q.thumb?q.speed*.74:10):0);
      c.s+=c.dir*dt*rate;
      if(c.s>2232)c.s-=4464;
      if(c.s< -2232)c.s+=4464;
      const d=c.s-q.s;
      if(c.fleet&&(c.fleet!==q.dispatch||d*c.dir>116))c.fleet=null;
      const set=types[c.type],m=set.model;
      const x=lateral(c,c.s,q);
      c.lateral=x;
      c.angle=(c.angle+dt*rate/m.r)%(Math.PI*2);
      if((c.j===2||c.j===3)&&dt>0&&Math.abs(d)<50){
        const relative=rate*c.dir-q.speed;
        const lead=c.dir<0?.84:1.16;
        if((old-q.prevS+relative*lead)*c.dir<0&&(d+relative*lead)*c.dir>=0)onEvent('approach',c);
      }
      if((c.j===2||c.j===3) && Math.abs(d)<10 && (old-q.prevS)*d<=0 && dt>0) {
        if(Math.abs(x-GUIDE-q.error)<2.07+m.w && !q.result && !q.lesson && q.mode==='shift')onEvent('mirror',c);
        else onEvent('pass',c);
      }
      const reach=q.mobile?670:1160;
      if(Math.abs(d)>reach && Math.abs(c.s+camera.position.z)>reach) continue;
      roadPoint(c.s,x,0,obj.position);
      const dist=obj.position.distanceTo(camera.position);
      volume.center.copy(obj.position);volume.center.y+=m.roof*.5;
      volume.radius=m.half+.64;
      const seen=frustum.intersectsSphere(volume);
      // Off-camera neighbors can still cast a shadow or light up a puddle.
      volume.radius+=6.34;
      const shadow=Math.abs(c.s-(q.review?.s??q.s))<44&&dist<102*zoom&&(seen||frustum.intersectsSphere(volume));
      if(!seen&&!shadow&&!(dist<65&&q.lamps>.03))continue;
      orient(c,c.s,x,q);
      if(q.lamps>.03)spray.illuminate(obj.matrix,m,dist);
      if(shadow)add(set.shadow,obj.matrix);
      if(!seen)continue;
      // A cross-section through the wheel bank puts this one lens in
      // the next lane. Keep that lane's moving shadows and lamps. Exclude
      // the foreground body across the whole field, even at the edge.
      if(q.cam==='macro'&&c.j===3&&dist<20)continue;
      const tint=c.fleet?fleetWhite:c.color;
      if(dist>(q.mobile?72:113)*zoom) {
        add(set.far,obj.matrix,tint);continue;
      }
      if(c.fleet)part(pods,0,m.roof-.008,.088,0,0,0);
      if(dist<(q.mobile?24:30)*Math.min(zoom,1.44)) {
        add(set.close,obj.matrix,tint);
        add(set.windows,obj.matrix);
        for(const sign of [-1,1])for(const axle of [-1,1]){
          part(tires,sign*(m.w-.092),m.r,axle*m.axle,0,sign*Math.PI*.5,-sign*c.angle,m.r);
        }
        const person=types[c.person].driver;
        hello.pose(person.geometry.attributes.gesture,person.count,c,q,d);
        part(person,-.373,m.belt+.287,m.front+.875,0,0,0);
        if((c.passenger||companion===c)&&dist<22*zoom){
          const rise=watch(puppies,c,q,d);
          part(puppies,.375,m.belt+rise,m.front+.823,0,0,0);
        }
      } else add(set.low,obj.matrix,tint);
      piece.position.set(0,.017,0);piece.scale.set(m.w*3.48,1,m.half*3.05);
      piece.rotation.set(0,0,0);piece.updateMatrix();
      add(contactPatch,piece.matrix.premultiply(obj.matrix));
    }
    for(const mesh of batches){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      if(mesh.castShadow){mesh.userData.casters=mesh.count;mesh.count=0;}
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      if(mesh.count&&mesh.geometry.attributes.gesture)mesh.geometry.attributes.gesture.needsUpdate=true;
    }
  }
  return {update,cars,greet:hello.call,passengers};
}
