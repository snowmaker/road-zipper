import * as T from 'three';
import {touch} from './device.js';
import {makeNoiseVolume,march} from './karl.js';
import {glass,meter} from './optics.js';
import {rainLens} from './wet-lens.js';

// Analytical sky/road reflection for the painted metal and glass. The
// reflection lobe widens along the horizon as the finish gets rougher.
// The engine is pinned in web/vendor. Install once before compiling materials.
export function prepareLight() {
  T.ShaderChunk.lights_fragment_maps+=`
    #if defined(STANDARD) && defined(RE_IndirectSpecular) && !defined(USE_ENVMAP)
      float roadRough=material.roughness;
      vec3 reflected=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);
      float roadSky=smoothstep(-.06-roadRough*.58,.16+roadRough*.58,reflected.y);
      vec3 roadHorizon=mix(vec3(.095,.068,.074),vec3(.52,.70,.89),roadSky);
      roadHorizon+=vec3(.37,.24,.12)*exp(-abs(reflected.y-.13)*4.);
      float roadSpec=1.-smoothstep(.32,.96,roadRough);
      #if NUM_DIR_LIGHTS > 0
        vec3 rimDir=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
        float streak=max(0.,dot(rimDir,reflected));
        roadHorizon+=directionalLights[0].color*.19*pow(streak,9.);
        roadHorizon*=min(1.,.25+directionalLights[0].color.g*.38);
      #endif
      radiance+=roadHorizon*(.028+.65*roadSpec);
    #endif
  `;
  // A thin, sunlit layer over the hills. The middle of the channel
  // stays clear so the far pier keeps its International Orange silhouette.
  // Compute optical falloff once per vertex, including in mirrored views.
  for(const key of ['fog_pars_vertex','fog_pars_fragment'])
    T.ShaderChunk[key]=T.ShaderChunk[key].replace('varying float vFogDepth;', 'varying float vFogDepth,vShoreLight;');
  T.ShaderChunk.fog_pars_vertex+='\n#ifdef USE_FOG\n  uniform float fogDensity;\n#endif\n';
  T.ShaderChunk.fog_vertex+=`
    #ifdef USE_FOG
      float lateral=abs(cameraPosition.x+dot(mvPosition.xyz,viewMatrix[0].xyz));
      float shore=smoothstep(42.,672.,lateral);
      float reach=vFogDepth*(1./1330.);
      float sunlit=1.-smoothstep(.00021,.000455,fogDensity);
      vShoreLight=sunlit*(.095+1.34*shore)/(1.+reach*reach*(1.+.167*reach*reach));
    #endif
  `;
  T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace(
    'fogDensity * fogDensity * vFogDepth * vFogDepth',
    'fogDensity * vFogDepth * (.61 + vShoreLight + .565 * fogDensity * vFogDepth)'
  );
}

const vertex=`
  varying vec2 vUv;
  void main() {
    gl_Position=vec4(position.xy,0.,1.);
    vUv=position.xy*.5+.5;
  }
`;
const common=`
  uniform sampler2D picture,depth,surface,glow;
  uniform float nearPlane,farPlane;
  uniform vec2 texel,plane;
  varying vec2 vUv;
  float eyeDepth(vec2 uv) {
    float z=texture2D(depth,uv).r;
    return nearPlane*farPlane / (mix(farPlane,nearPlane,z));
  }
  vec3 viewAt(vec2 uv) {
    // Depth is nearest-filtered. Reconstruct along the same pixel ray,
    // including half-size contact samples and their off-center neighbors.
    uv=(floor(uv/texel)+.5)*texel;
    return vec3((uv*2.-1.)*plane,-1.)*eyeDepth(uv);
  }
  float noise(vec2 v) {return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
`;

// Estimate the fraction of obscured sky from depth on a rotating spiral.
// The same half-size pass extracts warm highlights for the soft glow.
const contact=samples=>common+`
  void main() {
    vec3 p=viewAt(vUv);
    vec3 dx=dFdx(p),dy=dFdy(p);
    vec3 normal=normalize(cross(dx,dy));
    float occ=0.;
    float dist=-p.z;
    if(dist<110. && abs(dx.z)+abs(dy.z)<.17*dist){
      float spin=noise(gl_FragCoord.xy)*6.2831853;
      vec2 ray=vec2(cos(spin),sin(spin));
      float radius=clamp(dist*.105,.045,1.72);
      vec2 limit=.5*radius/(dist*plane);
      for(int j=0; j<${samples}; ++j) {
        float u=(float(j)+1.)/${samples}.;
        ray=mat2(-.7374,.6755,-.6755,-.7374)*ray;
        vec3 v=viewAt(vUv+limit*ray*(.045+.92*u*u))-p;
        float len=length(v);
        float horizon=max(0.,(dot(normal,v)-.0012*dist)/(len+.001)-.072);
        occ+=horizon*(1.-smoothstep(radius*.12,radius,len));
      }
      occ=clamp(${(2.422/samples).toFixed(3)}*occ,0.,.58)*(1.-smoothstep(35.,110.,dist));
    }
    vec3 c=texture2D(picture,vUv).rgb;
    float lum=dot(c,vec3(.33,.52,.15));
    gl_FragColor=vec4(c*smoothstep(.46,1.28,lum),occ);
  }
`;
const blur=common+`
  uniform vec2 stepVec;
  void main(){
    vec3 c=vec3(0.);
    c+=texture2D(surface,vUv).rgb*.207;
    c+=(texture2D(surface,vUv-stepVec*1.378).rgb+texture2D(surface,vUv+stepVec*1.378).rgb)*.26;
    c+=(texture2D(surface,vUv-stepVec*3.171).rgb+texture2D(surface,vUv+stepVec*3.171).rgb)*.104;
    c+=(texture2D(surface,vUv-stepVec*5.22).rgb+texture2D(surface,vUv+stepVec*5.22).rgb)*.0325;
    gl_FragColor=vec4(c,1.);
  }
`;
// Smooth subpixel lamps and suspension cables in the final color pass.
// Follow the local edge to preserve contrast across the operator and cab.
const edges=`
  float lightness(vec3 color){return dot(min(color,vec3(1.)),vec3(.24,.69,.07));}
  vec3 softenEdge(vec3 c){
    vec2 d=texel*.61;
    vec3 nw=texture2D(picture,vUv+vec2(-d.x,d.y)).rgb;
    vec3 ne=texture2D(picture,vUv+d).rgb;
    vec3 sw=texture2D(picture,vUv-d).rgb;
    vec3 se=texture2D(picture,vUv+vec2(d.x,-d.y)).rgb;
    float a=lightness(nw),b=lightness(ne),e=lightness(sw),f=lightness(se);
    float high=max(max(a,b),max(e,f)),low=min(min(a,b),min(e,f));
    float mixIn=smoothstep(.035,.165,high-low);
    if(mixIn<.01)return c;
    vec2 along=vec2(a+b-e-f,a+e-b-f);
    along*=texel*.77/(max(abs(along.x),abs(along.y))+.052);
    vec3 mid=.5*(texture2D(picture,vUv+along).rgb+texture2D(picture,vUv-along).rgb);
    return mix(c,mid*.7+(nw+ne+sw+se)*.075,.78*mixIn);
  }
`;
const finish=common+`
  #ifdef PHONE
    ${edges}
  #endif
  ${rainLens}
  #ifdef FINITE_APERTURE
  ${glass}
  #endif
  uniform float brightness,marine,lowFog,squall;
  uniform sampler2D vapor;
  vec4 mist(vec2 uv){
    return texture2D(vapor,uv);
  }
  float tap(vec2 offset) {
    return texture2D(surface,vUv+offset*texel*1.42).a;
  }
  void main(){
    vec3 c=texture2D(picture,vUv).rgb;
    #ifdef PHONE
      c=softenEdge(c);
    #endif
    float occlusion=.34*tap(vec2(0.))+.165*(tap(vec2(1.,0.))+tap(vec2(-1.,0.))+tap(vec2(0.,1.))+tap(vec2(0.,-1.)));
    #ifdef FINITE_APERTURE
      float blend;
      c=photograph(c,blend);
      occlusion*=1.-.86*blend;
    #endif
    c*=1.-vec3(1.,1.02,1.08)*occlusion;
    vec3 bloom=texture2D(glow,vUv).rgb;
    c+=.11*min(bloom,vec3(1.85));
    if(squall>.002){
      // Fine spray catches the light on both sides of the lens. Keep a
      // longer sight line here than in Karl, but lose the far landmarks.
      float mist=squall*smoothstep(73.,194.,eyeDepth(vUv));
      vec3 steel=mix(vec3(.22,.314,.43),vec3(.137,.198,.299),smoothstep(.39,1.17,vUv.y));
      c=mix(c,steel,mist*.88);
      vec2 ray=vec2(.008,.001);
      vec3 glare=texture2D(glow,vUv+ray).rgb+texture2D(glow,vUv-ray).rgb;
      c+=squall*(.11*bloom+.073*glare)*(1.-.74*mist);
    }
    if(marine>.002){
      vec2 d=texel*1.51;
      vec4 bank=.36*mist(vUv)+.16*(mist(vUv+d)+mist(vUv-d)+mist(vUv+vec2(-d.x,d.y))+mist(vUv+vec2(d.x,-d.y)));
      float lengthToEye=min(length(viewAt(vUv)),1760.);
      float veil=1.-exp(-lengthToEye*bank.w*marine/96.);
      // Do this with the resolved depth too. Otherwise distant cables,
      // custom glass, water and the skydome can show through the fog.
      float nearBank=smoothstep(19.,79.-24.*bank.w,lengthToEye);
      veil=mix(veil,nearBank,lowFog);
      vec3 scatter=bank.xyz/max(.00001,bank.a);
      // Headlight cores travel further than diffuse vehicle paint.
      vec3 core=max(c-vec3(.98),vec3(0.));
      c=mix(c,scatter,veil)+.59*core*veil*lowFog*(1.-smoothstep(54.,87.,lengthToEye));
    }
    if(lensWet.y>.004)c=wetCamera(c,bloom);
    // A gentle shoulder preserves the warm paint through sun and shade.
    #ifdef FINITE_APERTURE
      c*=exp2(vec3(.36*tint,.016*tint,-.47*tint));
    #endif
    c=max(c*brightness,vec3(0.));
    float peak=max(.0001,max(max(c.r,c.g),c.b));
    float compressed=peak<.715?peak:.715+.285*(1.-exp(-3.51*(peak-.715)));
    c*=compressed/peak;
    c=mix(c,vec3(compressed),.26*(1.-exp(-.5*max(peak-.93,0.))));
    float lum=dot(c,vec3(.24,.69,.07));
    c=mix(c,vec3(lum),.036);
    c+=vec3(.003,.005,.011)*(1.-smoothstep(.0,.21,lum));
    c*=mix(vec3(.976,.97,1.),vec3(1.036,1.014,.992),smoothstep(.0,.69,lum));
    vec2 offset=vUv-.5;
    c*=1.-.28*dot(offset,offset);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(noise(gl_FragCoord.xy)-.5)*.009;
  }
`;

export function createFilm(renderer) {
  const gl=renderer.getContext();
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const formats=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES);
  const samples=!touch&&formats.length?Math.min(4,formats[0]):0;
  const type=hdr?T.HalfFloatType:T.UnsignedByteType;
  const buffer=new T.WebGLRenderTarget(2,2,{
    samples,type,depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType)
  });
  const makeSmall=()=>new T.WebGLRenderTarget(2,2,{type,depthBuffer:false});
  const surface=makeSmall(),glowA=makeSmall(),glowB=makeSmall(),vapor=makeSmall();
  const size=new T.Vector2(),internal=new T.Vector2();
  const lens=new T.Camera(),geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  function pass(fragmentShader) {
    const uniforms={
      picture:{value:buffer.texture},depth:{value:buffer.depthTexture},
      surface:{value:surface.texture},glow:{value:glowB.texture},
      texel:{value:new T.Vector2()},plane:{value:new T.Vector2()},stepVec:{value:new T.Vector2()},
      nearPlane:{value:.1},farPlane:{value:8400},brightness:{value:1}
    };
    const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader,uniforms,depthTest:false,depthWrite:false});
    const triangle=new T.Mesh(geo,material);
    triangle.frustumCulled=false;
    return {uniforms,dispose(){material.dispose()},run(target){
      renderer.setRenderTarget(target);
      renderer.render(triangle,lens);
    }};
  }
  let aoPass=pass(contact(touch?7:14));
  const soften=pass(blur), screen=pass((touch?'#define PHONE 1\n':'')+finish);
  const reading=pass(common+meter);
  const spot=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const bytes=new Uint8Array(4);
  reading.uniforms.spot={value:new T.Vector2()};
  function depthAt(x,y){
    const u=reading.uniforms;
    u.nearPlane.value=aoPass.uniforms.nearPlane.value;
    u.farPlane.value=aoPass.uniforms.farPlane.value;
    u.spot.value.set(x,y);
    const previous=renderer.getRenderTarget();
    reading.run(spot);
    renderer.readRenderTargetPixels(spot,0,0,1,1,bytes);
    renderer.setRenderTarget(previous);
    return 2**((bytes[0]*256+bytes[1])/65535*21-7);
  }
  const photo=pass('#define FINITE_APERTURE 1\n'+finish);
  Object.assign(photo.uniforms,{focusDistance:{value:10},iris:{value:0},tint:{value:0}});
  const bank=pass(common+march(touch?26:42));
  Object.assign(bank.uniforms,{cloudSpace:{value:null},toWorld:{value:new T.Matrix4()},seconds:{value:0},roadBank:{value:0}});
  for(const print of [screen,photo])Object.assign(print.uniforms,{vapor:{value:vapor.texture},marine:{value:0},
    lowFog:{value:0},squall:{value:0},lensWet:{value:new T.Vector3()},eyeToCab:{value:new T.Matrix4()}});
  renderer.info.autoReset=false;
  function render(scene,camera,q,reflect) {
    renderer.info.reset();
    reflect(camera);
    if(touch&&internal.x>0)size.copy(internal);
    else renderer.getDrawingBufferSize(size);
    const w=size.x,h=size.y;
    const switchToTouch=touch&&buffer.samples>0;
    if(switchToTouch){
      buffer.dispose();buffer.samples=0;
      aoPass.dispose();aoPass=pass(contact(7));
    }
    if(switchToTouch||buffer.width!==w||buffer.height!==h){
      buffer.setSize(w,h);
      const half=touch?.4:.5, mist=touch?.20:.31;
      surface.setSize(Math.ceil(w*half),Math.ceil(h*half));
      glowA.setSize(Math.ceil(w*half*.5),Math.ceil(h*half*.5));
      glowB.setSize(glowA.width,glowA.height);
      vapor.setSize(Math.ceil(w*mist),Math.ceil(h*mist));
    }
    renderer.setRenderTarget(buffer);
    renderer.render(scene,camera);
    const print=q.optics?photo:screen;
    if(q.optics) {
      print.uniforms.focusDistance.value=q.optics.distance;
      print.uniforms.iris.value=q.optics.iris;
      print.uniforms.tint.value=q.optics.tint;
    }
    for (const layer of [aoPass,print,bank]){
      const u=layer.uniforms;
      u.texel.value.set(1/w,1/h);
      u.nearPlane.value=camera.near;u.farPlane.value=camera.far;
      u.plane.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
    }
    aoPass.run(surface);
    soften.uniforms.surface.value=surface.texture;
    soften.uniforms.stepVec.value.set(.005/camera.aspect,0);
    soften.run(glowA);
    soften.uniforms.surface.value=glowA.texture;
    soften.uniforms.stepVec.value.set(0,.005);
    soften.run(glowB);
    if(q.marine>.002){
      bank.uniforms.cloudSpace.value??=makeNoiseVolume();
      bank.uniforms.toWorld.value.copy(camera.matrixWorld);
      bank.uniforms.seconds.value=q.time;
      bank.uniforms.roadBank.value=q.lowFog;
      bank.run(vapor);
    }
    print.uniforms.marine.value=q.marine||0;
    print.uniforms.lowFog.value=q.lowFog||0;
    print.uniforms.squall.value=q.squall||0;
    const phase=camera.userData.windowPhase??-1;
    const wetLens=phase>=0||q.cam==='chase'||q.cam==='hero'||q.cam==='roadside'||q.cam==='pickup';
    print.uniforms.lensWet.value.set(q.time,wetLens?q.wet:0,phase);
    if(phase>=0)print.uniforms.eyeToCab.value.copy(camera.userData.toCab);
    print.uniforms.brightness.value=(q.exposure||1.024)*2**(q.optics?.ev||0);
    print.run(null);
  }
  return {render,depthAt,sceneSize:(w,h)=>internal.set(w,h)};
}
