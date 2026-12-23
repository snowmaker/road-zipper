import * as THREE from 'three';
import {roadPoint,roadX,roadDX,roadY,seeded,smooth,GUIDE} from '../road.js';
import {rainUniforms,wetFilm} from './reflections.js';

export const VIADUCT_SOUTH = -1407;
export const VIADUCT_NORTH = 1330;
export const TOLL = -1510;
// Both traffic and paint follow the same fan into the toll booths.
// The 1.525 m reversible lane stays clear until the fourth SB lane opens.
export function tollLaneX(s,x,flipped=false) {
  const d=Math.abs(s-TOLL);
  if(d>=102)return x;
  if(x>=0&&x<3.05)return flipped?x+(-3.55-x)*smooth(102,17,d):x;
  const destination=x<0 ? (x<-6.1 ? -19.35 : x<-3.05 ? -15.05 : -10.75)
                        : x<6.1 ? 10.75 : 15.05;
  return x + (destination-x)*smooth(102,17,d);
}
export function roadEdge(s) {
  const shoulder = Math.max(smooth(-1395,-1440,s),smooth(1260,1325,s));
  return 9.52 + 1.48*shoulder + 31*smooth(102,30,Math.abs(s-TOLL));
}

// All lane paint and joints use the road's own meter coordinates, so there is
// no floating geometry, depth fighting or drift on the banked approaches.
function grainTexture() {
  const n=256, data=new Uint8Array(n*n*4), rng=seeded(481);
  for(let i=0;i<n*n;i++) {
    data[i*4]=rng()*255;
    data[i*4+1]=rng()*255;
    data[i*4+2]=rng()*255;
    data[i*4+3]=255;
  }
  const grain=new THREE.DataTexture(data,n,n);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.minFilter=THREE.LinearMipmapLinearFilter;
  grain.magFilter=THREE.LinearFilter;
  grain.generateMipmaps=true;
  grain.needsUpdate=true;
  return grain;
}

// The main joints use two opposing rows of round-ended steel fingers.
// Fade the slots and bolt heads into the average steel tone at distance.
const hardware = /* glsl */`
  float roadLampAt(float row) {
    return step(95.,abs(row+1510.))*step(35.,abs(row-1345.))*
           step(16.,abs(row-1802.))*step(6.7,abs(abs(row)-1080.))*
           step(abs(row-15.238),2050.);
  }
  vec3 fingerPlate(float x,float d,vec2 fw,float grain,float track) {
    float z=abs(d);
    float u=abs(mod(x+.081,.162)-.081);
    float cap=min(length(vec2(u,max(d-.364,0.))),
                  length(vec2(.081-u,max(-d-.364,0.))));
    float aa=clamp(.52*fw.x,.001,.026);
    float slot=1.-smoothstep(.032-aa,.032+aa,cap);
    float groove=band(abs(mod(d+.057,.114)-.057),.006,fw.y);
    float bevel=band(cap-.028,.0027,fw.x);
    float mean=1.-smoothstep(.026,.073,fw.x);
    float fine=1.-smoothstep(.028,.107,fw.y);
    float bright=mix(.78,slot,mean)*(1.-.54*groove*fine);
    vec3 metal=vec3(.171,.176,.184)*(1.+.26*grain+.16*track);
    vec3 steel=mix(vec3(.014,.014,.023),metal,bright)+.081*bevel*mean;
    vec3 lip=metal*(1.235+.28*sign(d));
    float bolt=length(vec2(d>0.?.081-u:u,z-.487));
    float rim=band(z-.552,.012,fw.y);
    lip=mix(lip,vec3(.038,.034,.033),band(bolt,.026,max(fw.x,fw.y))*mean*fine);
    lip+=.29*band(bolt,.017,max(fw.x,fw.y))*mean*fine+.115*rim;
    vec3 seal=vec3(.046,.036,.044);
    vec3 plate=mix(seal,lip,band(z,.561,fw.y));
    plate=mix(plate,steel,band(z,.412,fw.y));
    float seam=band(abs(mod(x+.0405,.81)-.405),.007,fw.x);
    return plate*(1.-.63*seam)*(1.-.29*roadWet);
  }
`;

const surface = /* glsl */`
  vec2 p = roadUV;
  vec2 filterWidth = max(vec2(.001), fwidth(p));
  float x = abs(p.x);
  float laneDistance = abs(mod(p.x + 1.525, 3.05) - 1.525);
  float plazaS=abs(p.y+1510.);
  float fan=1.-smoothstep(17.,102.,plazaS);
  float shoulder=9.15;
  if(fan>0.) {
    // The through lanes spread to four-metre booths either side of the cab.
    float offset=p.x<0.?4.30:0.;
    float inner=mix(3.05,8.60+offset,fan);
    float outer=mix(6.10,12.90+offset,fan);
    float center=p.x<0.?8.60*fan:0.;
    shoulder=mix(9.15,17.20+offset,fan);
    laneDistance=min(abs(x-center),min(abs(x-inner),abs(x-outer)));
  }
  float grit = texture2D(roadGrain, p*.14).r - .5;
  float dust = texture2D(roadGrain, p*.58).b - .5;
  float track = texture2D(roadGrain, p*vec2(.023,.0035)).g - .5;
  float stone = texture2D(roadGrain, p*.005).b - .5;
  float broad = texture2D(roadGrain, p*.0016).r - .5;
  float dist = length(vViewPosition);
  float wear = 1.0 - smoothstep(.04,.58,abs(laneDistance-.76+.055*broad));
  float polished = 1.0-smoothstep(.0,.31,abs(laneDistance-.79));
  float puddle=smoothstep(-.24,.28,.83*broad-.24*track+.46*stone+.15*wear);
  float variance = .34*grit + .23*dust + .18*track + .135*stone + .106*broad;
  vec3 asphalt = vec3(.177,.152,.161) * (1.0+variance - .13*wear - .03*polished);
  asphalt += vec3(.025,.010,.006)*broad;
  // Old patch seams on the less-traveled outer lanes never cross the guide.
  float seamOffset=.16*track+.16*stone+.07*grit;
  float tarJoint=band(abs(x-6.29+seamOffset),.03,filterWidth.x)*smoothstep(-.17,.25,broad);
  asphalt *= 1.-.29*tarJoint*(1.-fan);
  asphalt *= mix(vec3(1.0),vec3(.46,.52,.63),roadWet);
  float dashOffset=abs(mod(p.y+6.,12.)-6.);
  float dash = band(dashOffset,1.56,filterWidth.y);
  float interior = smoothstep(.6,1.75,shoulder-x);
  float width=.068+.006*grit;
  float line = band(laneDistance,width,filterWidth.x) * dash * interior;
  line = max(line,band(abs(x-shoulder),.077,filterWidth.x));
  if (fan>.1) {
    float through=band(abs(x-8.60*fan),.081,filterWidth.x);
    line=max(line,through*smoothstep(.26,.67,fan));
    // The hatched work apron leaves a generous margin for the guide arms.
    float apron=smoothstep(5.28,5.36,x)*(1.-smoothstep(8.6*fan-.15,8.6*fan-.065,x));
    float hatch=band(abs(mod(plazaS+x*.87,3.15)-1.575),.16,filterWidth.x+filterWidth.y);
    float rim=band(abs(x-5.32),.065,filterWidth.x)*smoothstep(.633,.67,fan);
    line=max(line,.74*max(hatch*apron,rim));
    float booth=abs(mod(x+2.15,4.30)-2.15);
    float island=(1.-smoothstep(.55,1.58,booth))*smoothstep(7.,8.57,x)*(1.-smoothstep(30.6,31.7,x));
    // Older dashes continue into the spare booths. A broad concrete pad
    // runs across the canopy, with a sealed edge at each end.
    float reserve=smoothstep(shoulder+.21,shoulder+.61,x)*(1.-smoothstep(30.05,30.29,x));
    float shortDash=band(abs(mod(plazaS+1.6,5.)-2.5),.66,filterWidth.y);
    line=max(line,.64*reserve*shortDash*band(booth,.082,filterWidth.x)*(1.-smoothstep(29.,51.,plazaS)));
    float pad=1.-smoothstep(12.64-filterWidth.y,12.64+filterWidth.y,plazaS);
    float edgeSeal=band(abs(plazaS-12.64),.041,filterWidth.y);
    asphalt*=mix(vec3(1.),vec3(1.42,1.46,1.38),pad)*(1.-.36*edgeSeal);
    asphalt *= 1.-.54*island*(1.-smoothstep(8.4,9.65,plazaS));
  }
  // Outside the transfer run, a pair of yellow stripes separates the
  // directions. The former centerline becomes an ordinary dashed lane.
  float yellow=0.;
  if(abs(p.y)>1774.) {
    float start=smoothstep(1783.-.5*filterWidth.y,1783.12+.5*filterWidth.y,abs(p.y));
    float center=p.x-3.05*roadGates.x;
    line*=1.-start*(1.-smoothstep(.23,.35,abs(center)));
    yellow=start*(band(center-.115,.055,filterWidth.x)+band(center+.115,.055,filterWidth.x));
  }
  vec3 paint = vec3(.78,.748,.67) * (1. + variance*.59 - .15*roadWet);
  float paintReach=1.-smoothstep(135.,370.,dist);
  asphalt = mix(asphalt,paint,.93*line*paintReach);
  asphalt = mix(asphalt,paint*vec3(1.095,.664,.086),yellow*paintReach);
  // A short pearl of reflected sky on raised pavement markers between dashes.
  float marker = band(laneDistance,.052,filterWidth.x)*band(dashOffset-6.,.063,filterWidth.y);
  float glint = band(laneDistance,.042,filterWidth.x)*band(dashOffset-5.972,.034,filterWidth.y);
  asphalt = mix(asphalt,mix(vec3(.061),vec3(.94,.884,.716),glint),marker*interior);
  // The caster runs between two painted strips. At driving distance the
  // pair resolves into the single strong blue reference used for steering.
  float eyeHeight=abs(dot(vViewPosition,vNormal));
  float casterGap=(1.-smoothstep(5.81,8.08,dist))*(1.-smoothstep(2.21,2.76,eyeHeight));
  float offset=abs(p.x-1.525);
  float outerPaint=.084+.004*track+casterGap*(.060+.002*grit);
  float inset=.026+casterGap*.038+.002*stone;
  float blue=band(offset,outerPaint,filterWidth.x)-casterGap*band(offset,inset,filterWidth.x);
  blue*=1.-smoothstep(1778.,1784.,abs(p.y));
  vec3 guide = vec3(.026,.36,.82) * (1. + variance*.66);
  asphalt = mix(asphalt,guide,blue);
  // Expansion plates are darker at the rubber seal and polished on both lips.
  float jointX = abs(mod(p.y+40.,80.)-40.);
  float joint = band(jointX,.098,filterWidth.y) * step(-1361.,p.y) * step(p.y,1281.);
  vec3 expansion = mix(vec3(.28,.263,.249),vec3(.034,.026,.035),band(jointX,.065,filterWidth.y));
  float teeth = band(abs(mod(p.x,.18)-.09),.03,filterWidth.x);
  expansion += vec3(.028+.069*teeth)*band(jointX,.05,filterWidth.y);
  asphalt = mix(asphalt,expansion,.91*joint);
  float station=abs(p.y);
  float gate=station-(station<811.5?640.:station<1031.5?983.:1080.);
  float portal=abs(gate);
  float plate=band(portal,.591,filterWidth.y)*(1.-smoothstep(72.,166.,dist));
  if(plate>.001) {
    vec3 iron=fingerPlate(p.x,gate,filterWidth,grit,track);
    asphalt=mix(asphalt,mix(iron,guide,.58*blue),plate);
  }

  // Broad indirect shade under the curb and a cool falloff where the walkway
  // blocks the sky. Directional shadows still come from the actual railings.
  float edgeDistance=max(0.,roadMargin-x);
  float gutter = 1.-smoothstep(.0,.86,edgeDistance);
  float shelf = 1.-smoothstep(0.,3.1,edgeDistance);
  float relief = .7+.3*sign(p.x)*roadSunSide;
  float gateShadow=(1.-smoothstep(3.,14.,portal))*(.27+.73*smoothstep(.0,9.7,x));
  float lampZ=mod(p.y,30.47619)-15.238095;
  float activePole=roadLampAt(p.y-lampZ);
  float foot = (1.-smoothstep(.54,2.22,length(vec2(edgeDistance+.53,lampZ)))) * activePole;
  float toll = (1.-smoothstep(3.88,8.95,plazaS))*(1.-smoothstep(31.,34.,x));
  float indirect=clamp(.44*gutter+.39*shelf*relief+.24*gateShadow+.14*foot+.51*toll,0.,1.);
  asphalt *= mix(vec3(1.),vec3(.32,.40,.57),indirect);
  float pool = 1. - smoothstep(.20,5.8,length(vec2(edgeDistance-.88,lampZ*.76)));
  asphalt += vec3(.162,.103,.044)*roadLamps*activePole*pool*pool;
  diffuseColor.rgb = asphalt;
`;

export function makePavement(parent) {
  const positions=[],coords=[],edges=[],index=[];
  const bands=[-1,-.38,0,.38,1],stride=bands.length;
  for(let s=-2250;s<=2250;s+=5) {
    const w=roadEdge(s);
    for(let i=0;i<stride;i++) {
      const x=bands[i]*w,t=positions.length/3;
      const p=roadPoint(s,x);
      positions.push(p.x,p.y,p.z); coords.push(x,s); edges.push(w);
      if(i>0 && s>-2250) index.push(t-stride-1,t-stride,t-1, t-1,t-stride,t);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));
  geo.setAttribute('roadEdge',new THREE.Float32BufferAttribute(edges,1));
  geo.setIndex(index);
  geo.computeVertexNormals();
  // The camera rarely sees more than half the approaches at once.
  const sections=[],rows=positions.length/(stride*3)-1;
  for(let row=0;row<rows;row+=40) {
    const end=Math.min(row+40,rows);
    const bounds=new THREE.Box3().setFromArray(
      geo.attributes.position.array.subarray(row*stride*3,(end+1)*stride*3));
    sections.push({bounds,start:row*(stride-1)*6,end:end*(stride-1)*6});
  }
  const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.89,metalness:0});
  const wet={value:0}, lamps={value:0}, sunSide={value:1}, texture=grainTexture();
  const eye={value:new THREE.Vector3()},truck={value:new THREE.Vector3()},time={value:0};
  const gates={value:new THREE.Vector3()},board={value:null};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.roadGrain={value:texture};
    shader.uniforms.roadWet=wet;
    shader.uniforms.roadLamps=lamps;
    shader.uniforms.roadSunSide=sunSide;
    shader.uniforms.roadEye=eye;
    shader.uniforms.roadTruck=truck;
    shader.uniforms.roadSeconds=time;
    shader.uniforms.roadGates=gates;
    shader.uniforms.roadBoard=board;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`
      #include <common>
      attribute float roadEdge;
      varying vec2 roadUV;
      varying float roadMargin;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      roadUV=uv;
      roadMargin=roadEdge;
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      varying vec2 roadUV;
      varying float roadMargin;
      uniform sampler2D roadGrain;
      uniform float roadWet,roadLamps,roadSunSide;
      ${rainUniforms}
      float band(float d,float halfWidth,float footprint) {
        float w=footprint*.5;
        return clamp((min(w,d+halfWidth) - max(-w,d-halfWidth))/footprint,0.,1.);
      }
      ${hardware}
    `).replace('#include <color_fragment>',surface)
    .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-roadWet*(.43+.17*puddle+.1*stone+.08*grit)-.065*polished+.06*track-.28*plate,.205,.99);
    `).replace('#include <opaque_fragment>',wetFilm+`
      // The far approach tunnels remove the sky even from wet asphalt.
      // Match the lining gradient, including the recessed portal lip.
      float portalDepth=abs(roadUV.y)-2170.;
      outgoingLight*=mix(vec3(1.),vec3(.115,.099,.089),smoothstep(-3.,5.5,portalDepth));
      outgoingLight*=1.-.76*smoothstep(5.5,22.,portalDepth);
      #include <opaque_fragment>
    `);
  };
  const mesh=new THREE.Mesh(geo,mat);
  mesh.name='Route 101 / six-lane asphalt';
  mesh.receiveShadow=true;
  mesh.renderOrder=-2;
  parent.add(mesh);
  return function updateSurface(state,dt,camera,view,display) {
    let low=Infinity,high=0;
    for(const section of sections)if(view.intersectsBox(section.bounds)) {
      low=Math.min(low,section.start);
      high=section.end;
    }
    mesh.visible=high>low;
    if(mesh.visible)geo.setDrawRange(low,high-low);
    wet.value=state.wet;
    lamps.value=state.lamps;
    gates.value.set(state.flipped?1:0,state.cutaway?0:1,display.color.r);
    if(state.wet>.005) {
      const p=camera.position;
      const dx=roadDX(-p.z);
      const s=-p.z+(p.x-roadX(-p.z))*dx/(1+dx*dx);
      const x=(p.x-roadX(s))*Math.sqrt(1+dx*dx);
      eye.value.set(x,s,p.y-roadY(s)+Math.abs(x)*.009);
      truck.value.set(GUIDE+(state.error||0),state.s,state.heading||0);
      board.value=display.map;
      time.value=state.time;
    }
    const side=state.weather==='golden'?-1:1;
    sunSide.value+=(side-sunSide.value)*(dt?1-Math.exp(-dt*3.4):1);
  };
}
