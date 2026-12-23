import * as T from 'three';
import {seeded} from './road.js';

// Trilinear filtering gives continuous values throughout the volume. Different
// pass directions use the same advected field in world coordinates.
export function makeNoiseVolume(){
  const n=64, bytes=new Uint8Array(n*n*n*2);
  const next=seeded(1884);
  for(let j=0;j<bytes.length;j++)bytes[j]=next()*256;
  const volume=new T.Data3DTexture(bytes,n,n,n);
  volume.format=T.RGFormat;
  volume.type=T.UnsignedByteType;
  volume.magFilter=volume.minFilter=T.LinearFilter;
  volume.wrapS=volume.wrapT=volume.wrapR=T.RepeatWrapping;
  volume.needsUpdate=true;
  return volume;
}

// Render the marine layer against opaque depth. Store mean extinction per
// meter separately so the final high-resolution depth can recover sharp edges.
export const march=steps=>`
  precision highp sampler3D;
  uniform sampler3D cloudSpace;
  uniform mat4 toWorld;
  uniform float seconds,roadBank;
  float waterline(vec3 p){
    return 110.+18.*sin(.00468*p.z+.00361*p.x)+17.*sin(p.x*.00511-p.z*.00235);
  }
  float mass(vec3 p,float detail) {
    vec3 q=p*vec3(.0066,.0128,.00584)*(1./64.);
    vec2 low=texture(cloudSpace,q).rg;
    vec2 mid=texture(cloudSpace,q.zxy*2.385+vec3(.21,.031,.53)).rg;
    vec2 high=texture(cloudSpace,q*6.7+vec3(.031,.51,.35)).rg;
    float f=low.x*.574+mid.x*.265+high.r*.161;
    f+=(high.y-.5)*.076*detail;
    float cap=waterline(p)+(low.y-.5)*118.+(mid.y-.5)*43.+(f-.5)*100.;
    float body=smoothstep(-27.,37.,cap-p.y);
    float edge=smoothstep(-10.,32.,p.y);
    return (.24+1.15*smoothstep(.32,.604,f))*body*edge;
  }
  void main() {
    // The depth at a single reduced-resolution pixel may come from one
    // strand of a cable. Integrate the bank *behind* it. The full-resolution
    // depth in the final pass still stops the light at the wire's surface.
    vec2 d=texel*1.26;
    vec2 d2=vec2(-d.x,d.y);
    float farthest=max(eyeDepth(vUv),max(max(eyeDepth(vUv+d),eyeDepth(vUv-d)),
                                          max(eyeDepth(vUv+d2),eyeDepth(vUv-d2))));
    vec3 local=vec3((vUv*2.-1.)*plane,-1.)*farthest;
    vec3 ray=mat3(toWorld)*normalize(local);
    vec3 start=toWorld[3].xyz;
    float reach=min(1760.,length(local));
    float end=reach;
    if(ray.y>.0001)end=min(end,max(0.,(220.-start.y)/ray.y));
    else if(ray.y<-.0001)end=min(end,max(0.,(-8.-start.y)/ray.y));
    float jitter=noise(gl_FragCoord.xy);
    float trans=1.;
    vec3 lit=vec3(0.);
    vec3 sun=normalize(vec3(.8,.45,-.31));
    float around=pow(max(.0,dot(ray,sun)),5.);
    vec3 flow=vec3(-13.47*seconds,-1.08*sin(seconds*.17),3.31*seconds);
    float optical=0.;
    float stepLength=end/${steps}.;
    for(int i=0;i<${steps};i++){
      if(trans<.007 || end<=0.)break;
      float along=(float(i)+.12+.76*jitter)*stepLength;
      vec3 loc=start+ray*along+flow;
      if(loc.y>213.)continue;
      float d=mass(loc,1.);
      if(d<.001)continue;
      float shade=mass(loc+sun*47.,0.);
      float sunlit=clamp(1.-.97*shade+.22*smoothstep(74.,142.,loc.y),.0,1.);
      // Wind shears the bank against the north headland, exposing the
      // nearest ledge to observers outside the dense strip over the road.
      float edge=smoothstep(48.,120.,abs(start.x))*smoothstep(1080.,1320.,-start.z);
      float density=d*.0112*(1.-.32*smoothstep(115.,200.,loc.y))*(1.-.73*edge);
      float tau=density*stepLength;
      float alpha=1.-exp(-tau);
      vec3 shadow=vec3(.337,.451,.522);
      vec3 silver=vec3(.878,.861,.79)+around*vec3(.37,.277,.16);
      vec3 scatter=mix(shadow,silver,sunlit);
      lit+=scatter*(trans*alpha);
      trans*=1.-alpha;
      optical+=tau;
    }
    // Weight the color before filtering. Clear air carries no light into
    // the average, even where the bank ends next to a foreground object.
    float extinction=min(.99,optical*96./max(reach,.01));
    // Small banks cross the roadway much faster than the high cloud.
    // Sample the leading edge in world space, so passing under an arch
    // or cutting to a second lens does not reset the turbulent pattern.
    float low=roadBank;
    vec3 average=lit/max(.00001,1.-trans);
    if(low>.001){
      vec3 gust=(start+flow*.41+ray*36.)*(.042/64.);
      vec2 wisp=texture(cloudSpace,gust).rg;
      float veil=.68*wisp.x+.32*texture(cloudSpace,2.73*gust+ray*.014).g;
      float daylight=smoothstep(-.32,.48,ray.y)+.45*around;
      vec3 pearl=mix(vec3(.402,.482,.545),vec3(.738,.811,.85),.44*daylight+.58*veil);
      pearl+=vec3(.073,.035,.0)*around;
      average=mix(average,pearl,low*(1.-.19*smoothstep(.1,.5,extinction)));
      extinction=mix(extinction,.32+.64*veil,low);
    }
    gl_FragColor=vec4(average*extinction,extinction);
  }
`;
