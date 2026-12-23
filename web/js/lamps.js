import * as T from 'three';
import {smooth,mix} from './road.js';

// Vehicle paint carries the actual bulbs. These depth-tested quads describe
// the scattered light around them, with separate ranges for fog and rain.
const haloVertex=`
  varying vec2 vUv;
  varying vec3 lamp;
  void main(){
    vec4 p=modelViewMatrix*instanceMatrix[3];
    p.xy+=position.xy*vec2(1.09,1.)*length(instanceMatrix[0].xyz);
    vUv=uv;lamp=instanceColor;
    gl_Position=projectionMatrix*p;
  }
`;
const haloFragment=`
  varying vec2 vUv;
  varying vec3 lamp;
  uniform float storm;
  void main(){
    vec2 p=2.*vUv-1.;
    float r=length(p);
    float g=exp(-3.7*r)*(1.-smoothstep(.57,1.,r));
    if(storm>.001){
      float core=exp(-148.*r*r);
      float streak=exp(-4.*abs(p.x)-31.*abs(p.y));
      float halo=.19*exp(-4.51*r*r)+.54*exp(-22.*r*r);
      vec3 filament=lamp.g>.29*lamp.r?lamp.r*vec3(2.79,2.57,2.29):.94*lamp;
      vec3 hot=(core*filament+lamp*(.57*streak+halo))*(1.-smoothstep(.71,1.,r));
      gl_FragColor=vec4(mix(lamp*g,hot,storm),1.);
      return;
    }
    gl_FragColor=vec4(lamp,g);
  }
`;

// A short cone of light in front of an oncoming car, brightest as it turns
// into profile. Face its ribbon to the eye and let the deck clip the rest.
const beamVertex=`
  varying vec2 vUv;
  varying vec3 lamp;
  void main(){
    vec4 light=viewMatrix*instanceMatrix[3];
    vec3 axis=mat3(viewMatrix)*instanceMatrix[2].xyz;
    vec3 side=cross(light.xyz,axis);
    side*=inversesqrt(dot(side,side)+.0001);
    light.xyz+=axis*uv.y+side*position.x*(.33+1.41*uv.y);
    lamp=instanceColor;
    vUv=uv;
    gl_Position=projectionMatrix*light;
  }
`;
const beamFragment=`
  varying vec2 vUv;
  varying vec3 lamp;
  void main(){
    float v=1.-vUv.y;
    float x=2.*vUv.x-1.;
    float energy=v*v*exp(-5.*x*x);
    gl_FragColor=vec4(lamp,energy);
  }
`;

const gleamVertex=`
  varying vec2 vUv;
  varying vec2 ground;
  varying vec3 lamp;
  void main(){
    vec4 w=instanceMatrix*vec4(position,1.);
    ground=w.xz;
    gl_Position=projectionMatrix*viewMatrix*w;
    vUv=uv;lamp=instanceColor;
  }
`;
const gleamFragment=`
  varying vec2 vUv;
  varying vec2 ground;
  varying vec3 lamp;
  uniform sampler2D grain;
  uniform float seconds;
  void main(){
    vec2 flow=vec2(.003,-.018)*seconds;
    vec2 p=2.*vUv-1.;
    vec2 large=texture2D(grain,ground*.014+flow).gb-.5;
    vec2 fine=texture2D(grain,ground*vec2(.039,.111)).ra;
    vec2 v=p+vec2(.48,.193)*(large+.51*(fine-.5));
    float drop=(1.-smoothstep(.04,1.,dot(v,v)))*(.37+.63*fine.y);
    float streak=(1.-smoothstep(.0,.41,abs(v.x)))*max(.0,1.-abs(v.y))*(.13+1.37*fine.y*fine.y);
    float window=1.-smoothstep(.73,1.,max(abs(p.x),abs(p.y)));
    gl_FragColor=vec4(lamp*(.75*drop+1.1*streak)*window*(.66+.72*large.x),1.);
  }
`;

export function createLamps(scene,{seconds,grain}){
  const uniforms={seconds,grain,storm:{value:0}};
  function batch(label,vertexShader,fragmentShader,order){
    const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true});
    const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,374);
    mesh.name='Weather · '+label;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.renderOrder=order;
    scene.add(mesh);
    return mesh;
  }
  const halo=batch('lamp bloom',haloVertex,haloFragment,4);
  const gleam=batch('lamp reflection',gleamVertex,gleamFragment,1);
  const beam=batch('low beams',beamVertex,beamFragment,3);
  const field=[halo,gleam,beam];
  const mat=new T.Matrix4(),pos=new T.Vector3(),bulb=new T.Vector3(),ray=new T.Vector3();
  const color=new T.Color(),reflected=new T.Color(),up=new T.Vector3(),right=new T.Vector3();
  const forward=new T.Vector3(),axis=new T.Vector3(),reflection=new T.Vector3(),aim=new T.Vector3();
  let camera,q,fog,storm,limit;
  function begin(state,eye){
    camera=eye;q=state;
    fog=q.marine||0;
    storm=uniforms.storm.value=Math.min(1,fog+q.wet);
    limit=115-30*fog+55*q.wet;
    for(const mesh of field)mesh.count=0;
  }
  function illuminate(matrix,m,range){
    if(range>=limit||q.lamps<.04||halo.count+2>halo.instanceMatrix.count)return;
    pos.setFromMatrixPosition(matrix);
    up.setFromMatrixColumn(matrix,1);
    forward.setFromMatrixColumn(matrix,2);
    ray.subVectors(camera.position,pos);
    const eye=up.dot(ray);
    const axial=forward.dot(ray),facing=Math.abs(axial)/Math.max(range,.1);
    if(facing<.07)return;
    const front=axial<0, sign=front?-1:1;
    const small=m.kind==='mini'||m.kind==='hatch';
    const tall=m.kind==='hatch'||m.kind==='wagon'||m.kind==='van';
    const dx=m.w*(front ? (small ? .701 : .683) : (tall ? .769 : .61));
    const h=front ? .65 : m.belt-.227;
    const reach=limit*(front?1:1-.133*storm);
    if(range>=reach)return;
    // The bumper hides the lens as a passing vehicle draws abreast.
    // Keep the distant pair bright after its body has faded into the fog.
    const nearness=mix(1,smooth(-.13,.53,Math.abs(axial)-m.half),storm);
    if(!nearness)return;
    const damp=smooth(reach,58-9*fog+6*q.wet,range);
    const strength=.87*q.lamps*smooth(.07,.87,facing)*damp*nearness;
    const drift=smooth(7,39,range);
    if(front)color.setRGB(1.2+.65*fog*drift,.806+.186*fog,.407-.086*storm);
    else color.setRGB(1.01-.26*storm+.22*fog*drift,.11-.052*storm,.017);
    color.multiplyScalar(strength);
    const clear=(front?1.19:.994)+range*.014;
    const spread=mix(clear,(front?1.71:1.27)+Math.min(1.83,range*.023),storm);
    for(let side=-1;side<=1;side+=2){
      bulb.set(dx*side,h,(m.half+.095)*sign).applyMatrix4(matrix);
      mat.makeScale(spread,spread,spread).setPosition(bulb);
      halo.setColorAt(halo.count,color);
      halo.setMatrixAt(halo.count++,mat);
      if(front&&storm>.01&&range<55&&facing<.997){
        aim.copy(forward).multiplyScalar(-4.91).addScaledVector(up,-.37);
        mat.makeBasis(right.setFromMatrixColumn(matrix,0),up,aim).setPosition(bulb);
        reflected.copy(color).multiplyScalar((.34*fog+.183*q.wet)*smooth(55,25,range)*smooth(.997,.78,facing));
        beam.setColorAt(beam.count,reflected);
        beam.setMatrixAt(beam.count++,mat);
      }
      if(eye<=.19||q.wet<.025||range>115)continue;
      // Mirror the bulb across the crowned deck and intersect the sight
      // line back to the eye with the asphalt. Ripples break up the streak.
      const ratio=h/(eye+h);
      reflection.copy(bulb).addScaledVector(up,-h*2).lerp(camera.position,ratio).addScaledVector(up,.026);
      axis.subVectors(reflection,bulb).addScaledVector(up,h-.026);
      const span=axis.length();
      if(span<.02)continue;
      axis.normalize();
      right.crossVectors(axis,up).multiplyScalar(.48+Math.min(.85,span*.096));
      axis.multiplyScalar(Math.max(1.1,Math.min(span*2.19,19.7)));
      mat.makeBasis(right,axis,up).setPosition(reflection);
      reflected.copy(color).multiplyScalar(q.wet*.84*smooth(21,4,eye)*smooth(115,65,range));
      gleam.setColorAt(gleam.count,reflected);
      gleam.setMatrixAt(gleam.count++,mat);
    }
  }
  function finish(){
    for(const mesh of field){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  return {begin,illuminate,finish};
}
