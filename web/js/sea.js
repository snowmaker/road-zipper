import * as T from 'three';
import {touch} from './device.js';
import {seeded, smooth} from './road.js';

// An original periodic wave spectrum, stored as two slopes and a height.
// Integer wave numbers tile across all mip levels. The sine lookup keeps
// building this on the client cheaper than a second image download.
function capillaryWaves() {
  const n=256, cells=n*n, random=seeded(408);
  const values=new Float32Array(cells*3), angles=new Float32Array(n);
  for(let i=0;i<n;i++) angles[i]=Math.sin(i*Math.PI*2/n);
  for(let k=0;k<46;k++){
    const bearing=(random()-.5)*Math.PI;
    const frequency=3+random()**1.32*29;
    const dx=Math.round(Math.cos(bearing)*frequency);
    const dz=Math.round(Math.sin(bearing)*frequency*.76);
    const sx=dx/frequency, sz=dz/frequency, scale=8/(5+frequency);
    const phase=Math.floor(random()*n);
    for(let j=0;j<cells;j++){
      const a=(phase+dx*(j&255)+dz*(j>>8))&255;
      values[j*3]+=angles[a]*sx;
      values[j*3+1]+=angles[a]*sz;
      values[j*3+2]+=angles[(a+64)&255]*scale;
    }
  }
  const bytes=new Uint8ClampedArray(cells*4);
  for(let j=0;j<cells;j++){
    bytes[j*4]=127.5+18.5*values[j*3];
    bytes[j*4+1]=127.5+18.5*values[j*3+1];
    bytes[j*4+2]=127.5+23*values[j*3+2];
    bytes[j*4+3]=255;
  }
  const tex=new T.DataTexture(new Uint8Array(bytes.buffer),n,n,T.RGBAFormat);
  tex.name='Wind waves';
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipMapLinearFilter; tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}

function patch(){
  // Small facets near a water-level camera. The sparse outer ring reaches
  // the same sea horizon as the view from a tower.
  const size=touch?56:96, g=new T.PlaneGeometry(2,2,size,size).rotateX(-Math.PI/2);
  const xy=g.getAttribute('position');
  const spread=x=>x*(21.+x*x*(198.+6720.*x*x*x*x));
  for(let i=0;i<xy.count;i++)xy.setXYZ(i,spread(xy.getX(i)),0,spread(xy.getZ(i)));
  return g;
}

const waves=/* glsl */`
  uniform float seconds,weather;
  varying vec3 world;
  varying vec3 mirror;
  void main() {
    vec2 p=position.xz+cameraPosition.xz;
    float h=.033*sin(dot(p,vec2(1.11,.32))-seconds*2.5)
           +.019*sin(dot(p,vec2(.41,-1.92))-seconds*3.11)
           +.011*sin(dot(p,vec2(2.43,1.58))-seconds*4.36);
    h*=1.-smoothstep(16.,42.,length(position.xz));
    world=vec3(p.x,h,p.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    mirror=vec3(gl_Position.x,-gl_Position.y,gl_Position.w);
  }
`;

const color=/* glsl */`
  uniform sampler2D reflectedBay,waves;
  uniform float reflection;
  varying vec3 mirror;
  float shadowOfBridge(vec2 p) {
    vec2 ray=sunDir.xz/max(.12,sunDir.y);
    vec2 deck=p+ray*(63.-.0000075*p.y*p.y);
    float shadow=(1.-smoothstep(11.,19.,abs(deck.x)))*(1.-smoothstep(974.,1112.,abs(deck.y)));
    float t=clamp(-p.x/(abs(ray.x)<.001?.001:ray.x),3.,226.);
    float span=abs(abs(p.y+t*ray.y)-640.);
    float tower=(1.-smoothstep(5.,13.5,span))*(1.-smoothstep(15.,24.,abs(p.x+ray.x*t)));
    return max(.89*shadow,tower);
  }
  void main() {
    vec3 eye=cameraPosition-world;
    float range=length(eye);
    vec3 v=eye/max(.01,range);
    vec2 p=world.xz, flow=vec2(seconds*.97,seconds*.24);
    mat2 spin=mat2(.732,.681,-.681,.732);
    // Different gravity waves and choppy capillary ripples cross one another
    // and travel at different speeds. Mipmaps smooth the distant glints.
    // Irregular currents bend every crest on the broad offshore surface.
    // The two periods are incommensurate with the four wave patches.
    vec2 warp=(texture2D(noiseMap,(p-flow*.51)*.000057).rg-.5)*31.
              +(texture2D(noiseMap,(p-flow*.44)*.000231).ba-.5)*6.2;
    vec3 a=texture2D(waves,(p+warp-flow*1.4)*.042).rgb*2.-1.;
    vec3 b=texture2D(waves,spin*(p-warp.yx*.39-flow*.68)*.123).rgb*2.-1.;
    vec3 c=texture2D(waves,(p-flow*.35+warp*.26)*.434).rgb*2.-1.;
    vec3 d=texture2D(waves,spin*(p+warp.yx*.83-flow*1.96)*.0096).rgb*2.-1.;
    vec2 slope=a.xy*.076+vec2(.7*b.x+.7*b.y,.7*b.y-.7*b.x)*.078+c.xy*.052+d.xy*.046;
    slope*=1.+weather*.31;
    vec3 normal=normalize(vec3(slope.x,1.,slope.y));
    vec3 r=reflect(-v,normal);
    float angle=clamp(dot(v,normal),0.,1.);
    float froth=.51*a.z+.25*b.z+.17*c.z+.21*d.z;
    float undulation=.53*n(p*.009)+.47*n(p*.023+flow*.003);
    vec3 body=sea*(.66+.51*undulation+.27*froth+dot(normal.xz,sunDir.xz)*1.03);
    body+=vec3(.002,.039,.027)*smoothstep(.12,.65,froth)*(1.-weather);
    vec3 sky=mix(band,zenith,1.-exp(-5.1*max(.01,r.y)));
    sky=mix(sky,haze,.25+.57*weather);
    if(reflection>.001){
      vec2 coord=mirror.xy/mirror.z*.5+.5;
      vec3 shift=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
      vec2 bend=vec2(shift.x,shift.z);
      bend.y*=1.27;
      vec2 offset=bend*mix(.22,.69,smoothstep(.0,.26,v.y));
      vec3 scene=texture2D(reflectedBay,clamp(coord+offset,vec2(.0001),vec2(.9999))).rgb;
      sky=mix(sky,scene,reflection);
    }
    float fresnel=.029+mix(.264,.625,reflection)*pow(1.-angle,3.64);
    float shadow=shadowOfBridge(p);
    vec3 tint=mix(vec3(.48,.67,.8),vec3(.62,.81,.92),weather);
    body*=mix(vec3(1.),tint,shadow);
    vec3 bay=mix(body,sky*vec3(.76,.89,.98),fresnel);
    // A dark lip under the piers ties the fenders to the surface.
    vec2 pier=vec2(p.x,abs(p.y)-640.);
    float radius=length(pier*vec2(.71,1.));
    float base=1.-smoothstep(13.,22.,radius+.53*froth);
    bay*=mix(vec3(1.),vec3(.37,.49,.6),base);
    float shine=max(0.,dot(r,sunDir));
    float glints=pow(shine,41.)*.17+pow(shine,416.)*.38+pow(shine,1200.)*2.26;
    float luminous=smoothstep(.43,.69,froth)*(.071+pow(shine,8.)*.68);
    bay+=sunColor*(glints+luminous)*(1.-weather*.98)*(1.-shadow*.98);
    float optical=density*range;
    float hazeFactor=1.-exp(-optical*(.3+optical*.89));
    gl_FragColor=vec4(mix(bay,haze,hazeFactor),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Water-level shots get the actual trusses, shore and boats mirrored in
// the bay. Oblique near clipping discards the seafloor. At driving height
// the reflection tends to sky, avoiding an extra render of the bridge.
export function createSea(scene,renderer,uniforms,common) {
  const target=new T.WebGLRenderTarget(2,2,{depthBuffer:true});
  target.texture.name='Water reflection';
  const u={...uniforms,reflectedBay:{value:target.texture},reflection:{value:0},
    waves:{value:capillaryWaves()}};
  const surface=new T.Mesh(patch(),new T.ShaderMaterial({
    uniforms:u,vertexShader:waves,fragmentShader:common+color
  }));
  surface.frustumCulled=false;
  surface.name='Golden Gate Strait';
  scene.add(surface);
  const reflected=new T.PerspectiveCamera(),direction=new T.Vector3();
  const clip=new T.Plane(),y=new T.Vector3(0,1,0);
  const coefficients=new T.Vector4(),corner=new T.Vector4(),size=new T.Vector2();
  const view=new T.Vector3();
  function prepare(camera) {
    const {x,y:altitude,z}=camera.position;
    const waterLevel=1.-smooth(21,43,altitude);
    const offBridge=smooth(20,72,Math.abs(x))*(1.-smooth(1360,1450,Math.abs(z)));
    u.reflection.value=Math.max(waterLevel,offBridge*(1.-smooth(73,153,altitude)));
    camera.getWorldDirection(direction);
    if(u.reflection.value<=.001||direction.y>Math.sin(camera.fov*Math.PI/360)+.05)return;
    const eye=reflected.position.copy(camera.position);
    eye.y=-eye.y;
    direction.y*=-1;
    view.copy(direction).add(eye);
    const up=reflected.up.set(0,1,0).applyQuaternion(camera.quaternion);
    up.x*=-1;up.z*=-1;
    reflected.lookAt(view);
    reflected.updateMatrixWorld();
    reflected.fov=camera.fov;
    reflected.aspect=camera.aspect;
    const proj=reflected.projectionMatrix.copy(camera.projectionMatrix);
    const e=proj.elements;
    clip.set(y,-.025).applyMatrix4(reflected.matrixWorldInverse);
    coefficients.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
    corner.set((Math.sign(coefficients.x)+e[8])/e[0],(Math.sign(coefficients.y)+e[9])/e[5],
      -1,(1+e[10])/e[14]);
    coefficients.multiplyScalar(2/coefficients.dot(corner));
    e[2]=coefficients.x; e[6]=coefficients.y; e[10]=coefficients.z+1; e[14]=coefficients.w;
    reflected.projectionMatrixInverse.copy(proj).invert();

    renderer.getDrawingBufferSize(size);
    const scale=touch?Math.min(.32,375/size.x):Math.min(.47,780/size.x);
    target.setSize(Math.max(2,Math.round(size.x*scale)),Math.max(2,Math.round(size.y*scale)));
    const shadowUpdate=renderer.shadowMap.autoUpdate,prev=renderer.getRenderTarget();
    renderer.shadowMap.autoUpdate=false;
    surface.visible=false;
    renderer.setRenderTarget(target);
    renderer.render(scene,reflected);
    renderer.setRenderTarget(prev);
    surface.visible=true;
    renderer.shadowMap.autoUpdate=shadowUpdate;
  }
  return {prepare};
}
