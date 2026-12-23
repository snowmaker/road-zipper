import * as T from 'three';
import {seeded,roadY,roadX} from './road.js';
import {createLamps} from './lamps.js';

const mistVertex=`
  attribute vec3 scatter;
  varying vec3 vMist;
  varying vec2 vUv;
  uniform float seconds,wet;
  void main(){
    float start=dot(instanceMatrix[3].xz,vec2(.002,.003));
    float t=fract(seconds*2.22+scatter.x+start);
    float radius=.39+t*1.04;
    float a=scatter.y;
    float x=(a-.5)*(.13+1.5*t);
    float y=.114+sin(t*2.6)*(.36+scatter.z*.63);
    float z=.19+6.07*t;
    vec4 point=modelViewMatrix*instanceMatrix*vec4(x,y,z,1.);
    vUv=uv;
    vMist=vec3(scatter.y+.4*t,scatter.z,
      wet*(1.-smoothstep(38.,88.,-point.z))*(.235+.061*scatter.y)*smoothstep(.0,.13,t)*(1.-smoothstep(.18,1.,t)));
    point.xy+=position.xy*vec2(radius*2.19,radius*1.39);
    gl_Position=projectionMatrix*point;
  }
`;
const mistFragment=`
  varying vec3 vMist;
  varying vec2 vUv;
  uniform sampler2D grain;
  void main(){
    vec2 p=2.*vUv-1.;
    float density=1.-smoothstep(.0,1.,dot(p,p));
    vec2 field=texture2D(grain,vMist.xy+vUv*.018).rg;
    float alpha=vMist.z*density*(.45+.56*field.g+.18*field.r);
    gl_FragColor=vec4(.43,.51,.596,alpha);
  }
`;

const dropVertex=`
  attribute vec4 seed;
  uniform float seconds, amount, deckLevel, roadMid, cab;
  uniform vec3 flow;
  uniform vec2 inverseSize;
  varying float vWeight;
  varying vec2 vUv;
  void main(){
    // Wrap particles in two camera-centered volumes while their trajectories
    // remain in world space. A shutter samples the length of each wet streak.
    float k=seed.w;
    float span=k<.53?16.:44.;
    vec3 box=vec3(span,span*.76,span);
    vec3 rate=vec3(2.91+seed.y*1.4,-(10.8+k*6.6),1.24);
    vec3 delta=rate*seconds+vec3(flow.x,0.,flow.z);
    vec3 eye=cameraPosition;
    vec3 d=(fract(seed.xyz+(delta-eye)/box+.5)-.5)*box;
    vec3 place=eye+d;
    float depth=length(d);
    float shutter=(.012+.015*seed.z);
    vec4 point=viewMatrix*vec4(place,1.);
    vec3 v=mat3(viewMatrix)*rate;
    vec4 head=projectionMatrix*point;
    vec4 tail=projectionMatrix*vec4(point.xyz-v*shutter,1.);
    vec2 dir=tail.xy/max(tail.w,.01)-head.xy/max(head.w,.01);
    vec2 axis=normalize(dir/inverseSize+vec2(1.e-5,0.));
    vec2 side=vec2(-axis.y,axis.x);
    float fat=1.26+.74*k+2.18*(1.-smoothstep(0.,4.,depth));
    vUv=uv;
    vec4 c=mix(head,tail,uv.y);
    c.xy+=inverseSize*side*(2.*uv.x-1.)*fat*c.w;
    float atten=smoothstep(.5+cab*.75,1.9+cab*.58,depth)*(1.-smoothstep(span*.32,span*.51,depth));
    atten*=smoothstep(0.,2.2,-point.z);
    if(place.y<deckLevel && abs(place.x-roadMid)<13.)atten=0.;
    if(abs(place.z-1510.)<5.4 && abs(place.x)<34. && place.y<deckLevel+7.)atten=0.;
    vWeight=amount*atten*(.32+.14*seed.x)*(1.-.08*cab);
    gl_Position=c;
  }
`;
const dropFragment=`
  varying float vWeight;
  varying vec2 vUv;
  void main(){
    float stroke=1.-smoothstep(.02,.51,abs(vUv.x-.5));
    float taper=smoothstep(0.,.12,vUv.y)*(1.-smoothstep(.28,1.,vUv.y));
    gl_FragColor=vec4(.924,1.038,1.18,vWeight*stroke*taper);
  }
`;

function rainVolume(scene,uniforms) {
  const shape=new T.InstancedBufferGeometry();
  shape.copy(new T.PlaneGeometry(1,1));
  const n=14600,data=new Float32Array(n*4),random=seeded(950);
  for(let i=0;i<data.length;i++)data[i]=random();
  shape.setAttribute('seed',new T.InstancedBufferAttribute(data,4));
  shape.instanceCount=n;
  const mat=new T.ShaderMaterial({uniforms,vertexShader:dropVertex,fragmentShader:dropFragment,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  const streaks=new T.Mesh(shape,mat);
  streaks.name='Pacific rain · individual drops';
  streaks.renderOrder=6;streaks.frustumCulled=false;scene.add(streaks);
  return streaks;
}
function wisps(){
  const geo=new T.BufferGeometry(),rand=seeded(451),pos=[],uv=[],noise=[];
  const cell=new T.PlaneGeometry(1,1).toNonIndexed();
  for(let j=0;j<8;j++){
    const offset=[j/8,rand(),rand()];
    pos.push(...cell.attributes.position.array);
    uv.push(...cell.attributes.uv.array);
    for(let v=0;v<6;v++)noise.push(...offset);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('scatter',new T.Float32BufferAttribute(noise,3));
  return geo;
}
export function createSpray(scene,renderer,noise) {
  const u={
    seconds:{value:0},wet:{value:0},amount:{value:0},deckLevel:{value:0},roadMid:{value:0},cab:{value:0},
    flow:{value:new T.Vector3()},inverseSize:{value:new T.Vector2()},grain:{value:noise}
  };
  const drops=rainVolume(scene,u);
  const mist=new T.ShaderMaterial({
    vertexShader:mistVertex,fragmentShader:mistFragment,uniforms:u,transparent:true,depthWrite:false
  });
  const lift=new T.InstancedMesh(wisps(),mist,156);
  lift.name='Weather · tire spray';
  lift.frustumCulled=false;
  lift.instanceMatrix.setUsage(T.DynamicDrawUsage);
  lift.renderOrder=2;
  scene.add(lift);
  const lamps=createLamps(scene,u);
  const dim=new T.Vector2(),arm=new T.Matrix4();
  let q;
  function emitter(frame,x,z){
    if(lift.count>=lift.instanceMatrix.count)return;
    arm.makeTranslation(x,.05,z).premultiply(frame);
    lift.setMatrixAt(lift.count++,arm);
  }
  function begin(state,eye,dt,truck) {
    q=state;
    lamps.begin(q,eye);
    lift.count=0;
    const active=q.wet>.006;
    if(q.mobile)drops.geometry.instanceCount=6800;
    drops.visible=active;
    if(!active&&q.lamps<.04)return;
    u.seconds.value=q.time;
    u.wet.value=q.wet;
    u.amount.value=q.wet;
    u.cab.value=q.cam==='cab'?1:0;
    const station=-eye.position.z;
    u.roadMid.value=roadX(station);
    u.deckLevel.value=roadY(station);
    u.flow.value.x+=dt*q.wind*2.63;
    renderer.getDrawingBufferSize(dim);
    u.inverseSize.value.set(1/dim.x,1/dim.y);
    if(active&&q.mph>1.2) {
      truck.updateMatrix();
      for(const side of [-1,1])for(const x of [-1.394,-.213])emitter(truck.matrix,x*side,5.253*side);
    }
  }
  function illuminate(matrix,m,range) {
    if(q.lamps<.04)return;
    if(q.wet>.006&&range<83){
      emitter(matrix,m.w-.09,m.axle);
      emitter(matrix,.09-m.w,m.axle);
    }
    lamps.illuminate(matrix,m,range);
  }
  function finish(){
    lamps.finish();
    lift.visible=lift.count>0;
    if(lift.visible)lift.instanceMatrix.needsUpdate=true;
  }
  return {begin,illuminate,finish};
}
