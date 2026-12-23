import * as THREE from 'three';
import { mix, seeded, smooth } from './road.js';
import { BayForms } from './bay-forms.js';
import { mainViewOnly } from './bay-cull.js';
import { deckFinish } from './bay-marine.js';
import { sloop } from './bay-sloops.js';
import { freighter } from './bay-freighters.js';

const porcelain = 0xffefd2, cabin = 0xfffcf0, navy = 0x233d5e, glass = 0x34647a;
const rust = 0xc35338, life = 0xf88634, dark = 0x352f38;
const transit = 6960;

// +X points to the bow. Blend from the square stern into a pinched prow.
function hull(b, length, beam, y, color, trim, deck) {
  const section = [[-.49, -.29], [-.35, -.46], [-.1, -.5], [.16, -.46], [.35, -.3],
      [.5, 0], [.35, .3], [.16, .46], [-.1, .5], [-.35, .46], [-.49, .29]];
  const ring = (v, sx, sz, ao = 1) => section.map(([u, w]) => [
    u * length * sx, y * (v + .19 * smooth(.28, .52, u)), w * beam * sz, ao]);
  const bottom = ring(-.48, .9, .8, .4);
  let current = ring(.19, .96, .93, .73);
  b.loft(rust, bottom, current, false);
  for (const [v, sx, sz, tint, ao, cap] of [[.86, 1, 1, color, .96, false], [1, 1, 1, trim, 1, deck]]) {
    const next = ring(v, sx, sz, ao);
    b.loft(tint, current, next, cap);
    current = next;
  }
}

function tug(b) {
  hull(b, 24, 8.2, 3.76, 0x315262, dark, 0xb07149);
  b.box(life, 0, 3.63, 0, 11, 3.08, 6);
  b.box(porcelain, 1.2, 6.72, 0, 9, .68, 6.7, true, 1, true);
  b.box(glass, 1.6, 7.4, 0, 6.4, 2.1, 5.5);
  b.box(cabin, 1.6, 9.5, 0, 7.65, .54, 6.7, true, 1, true);
  for (const z of [-2.15, 2.15]) {
    b.tube(rust, -4.3, 6.7, z, .81, 3.8, .77);
    b.tube(dark, -4.3, 10.49, z, .8, 1.5, .84);
    for (let i = -2; i <= 2; i++) {
      const tire = b.at(3.32 * i - 1, 2.97, 1.87 * z, 0, Math.PI / 2);
      tire.tube(dark, 0, -.4, 0, .94, .8, .94, 9);
      tire.tube(0x5d5b59, 0, -.44, 0, .47, .88, .47, 9);
    }
  }
  b.rod(cabin, [3.1, 9.6, 0], [3.1, 14.1, 0], .13, .074);
  b.box(cabin, 3.1, 12.95, 0, .44, .19, 3.85);
}

function ferry(b) {
  const jade = 0x308179;
  hull(b, 42, 11, 3.3, jade, 0xcc9f52, 0xc89c69);
  for (let deck = 0; deck < 2; deck++) {
    const y = 3.29 + deck * 3.1;
    const w = 31 - deck * 6.6;
    b.box(cabin, -.5, y, 0, w, 1.14, 9);
    b.box(glass, -.5, y + 1.14, 0, w, 1.48, 9);
    b.box(porcelain, -.5, y + 2.6, 0, w + 1.1, .49, 10.5, true, .82, true);
    for (let i = -4; i <= 4; i++) b.box(cabin, -.5 + i * w / 8, y + 1.12, 0, .24, 1.57, 9.1);
  }
  b.box(glass, 8, 9.4, 0, 5.1, 1.79, 7.3);
  b.box(jade, 8, 11, 0, 6.1, .47, 8);
  b.tube(cabin, 2, 9, 0, .23, 5.6);
  b.tube(jade, -6, 9.4, 0, 1.52, 3.7);
  b.tube(navy, -6, 13.1, 0, 1.56, .85);
}

function wakes(group, boats) {
  // A tapered patch follows each vessel. The boat moves over the water
  // while individual foam cells trail aft at a fraction of hull speed.
  const geo=new THREE.BufferGeometry(), pos=[], faces=[];
  for(const [u,width] of [[0,.155],[.32,.32],[1,.47],[4,1.08]]) {
    const i=pos.length/3;
    pos.push(.5-.25*u,0,-width/2.16,.5-.25*u,0,width/2.16);
    if(i)faces.push(i-2,i,i-1,i-1,i,i+1);
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setIndex(faces);
  const noise=new Uint8Array(128*128*4),rand=seeded(1925);
  for(let i=0;i<noise.length;i++) noise[i]=rand()*256;
  const texture=new THREE.DataTexture(noise,128,128);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  const dimensions = new Float32Array(boats.length * 3);
  boats.forEach(({ speed, length, beam }, i) => dimensions.set([beam / length, Math.abs(speed) / length, i * 4.4], i * 3));
  geo.setAttribute('wakeData', new THREE.InstancedBufferAttribute(dimensions, 3));
  const clock = {value: 0};
  const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true,
    polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = shader => {
    shader.uniforms.bayTime = clock;
    shader.uniforms.bubbles = {value:texture};
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 wakeData;
        varying vec4 downWake;
        uniform float bayTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        downWake = vec4((.5 - position.x) * 4., position.z * 2.16, wakeData.x, wakeData.y * bayTime + wakeData.z);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D bubbles;
        varying vec4 downWake;`)
      .replace('#include <color_fragment>', `
        float u=downWake.x, side=abs(downWake.y), beam=downWake.z;
        float small=smoothstep(.172,.257,beam);
        float t=downWake.w;
        vec2 drift=vec2(u-.86*t,downWake.y);
        float grain=mix(1.83,.91,small);
        vec3 swash=texture2D(bubbles,drift*vec2(.117,.274)*grain).rgb;
        vec3 cell=texture2D(bubbles,(drift+.021*swash.gb)*vec2(.439,.61)*grain).rgb;
        vec3 fizz=texture2D(bubbles,(drift+.008*cell.rg)*vec2(1.67,2.39)*grain).rgb;
        float breakup=dot(vec3(swash.r,cell.b,fizz.g),vec3(.42,.35,.23));
        float pulse=sin(26.*u-18.*t+14.*downWake.y);
        float nose=mix(.194,.367,small);
        float width=beam*.513*sqrt(smoothstep(.013,nose,u));
        float fan=.198*max(0.,u-nose+.047);
        float crest=width+fan;
        float reach=mix(.013,.021,small)+u*.0121;
        float swirl=(swash.b-.5)+.5*(cell.g-.5)+pulse*.127;
        float forward=smoothstep(.018,.063,u)*(1.-smoothstep(.51,3.93,u));
        float delta=side-crest+swirl*reach;
        float ridge=1.-smoothstep(.0,reach*(1.+.88*cell.r),abs(delta));
        float echo=1.-smoothstep(.0,reach,abs(delta+fan*.23+.019));
        float bow=smoothstep(.019,.058,u)*(1.-smoothstep(.11,.56,u));
        float surge=(1.-smoothstep(.0,reach*2.7,abs(delta)))*bow;
        float peel=smoothstep(.23,.71,breakup+.054*pulse);
        float spray=(ridge*.78+echo*.46+surge*.69)*forward*(.24+.85*peel);
        float washEnd=1.-smoothstep(.959,3.24+.34*swirl,u);
        float wakeWidth=.24*beam+.069*u;
        float churn=(1.-smoothstep(.01,wakeWidth,side+.023*swirl))*
          smoothstep(.876,1.092,u)*washEnd;
        float wake=churn*(.31+.82*smoothstep(.297,.68,.51*swash.g+.49*cell.r));
        float nearHull=1.-smoothstep(.819,1.173,u);
        float shadow=nearHull*smoothstep(.012,.087,u)*
          (1.-smoothstep(width*.71,width+.044+.192*beam,side));
        float foam=clamp(spray+wake,0.,1.);
        vec3 seaFoam=mix(vec3(.103,.564,.56),vec3(.87,.995,.947),smoothstep(.1,.66,foam));
        float alpha=clamp(.384*shadow+.81*foam+.139*churn,0.,.94);
        diffuseColor=vec4(mix(vec3(.009,.052,.062),seaFoam,smoothstep(.014,.313,foam)),alpha);
      `);
  };
  const mesh = mainViewOnly(new THREE.InstancedMesh(geo, mat, boats.length));
  mesh.name = 'Foam and wakes';
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);
  return {mesh, clock};
}

function lane(x, z) {
  return z + 696 * smooth(920, 2450, -x) + 617 * smooth(1330, 2620, x)
    + 11 * Math.sin(.00235 * x + .03 * z);
}

export function shipping(group) {
  const models = new Map(), boats = [], close=deckFinish();
  const finish=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  function basic(build) {
    const b=new BayForms();
    build(b);
    return {base:b.geometry(),finish};
  }
  function vessel(kind, build, x, z, speed, length, beam, scale=1) {
    let model = models.get(kind);
    if (!model) {
      model=build();
      model.finish??=close.material;
      model.base.computeBoundingBox();
      models.set(kind,model);
    }
    const mesh=new THREE.Mesh(model.base,model.finish);
    mesh.name=kind;
    group.add(mesh);
    const height=Math.max(mesh.geometry.boundingBox.max.y,model.near?.boundingBox.max.y||0);
    boats.push({mesh, model, x, z, speed, length: scale * length, beam: scale * beam, scale, height});
  }
  // The channel bends around Point Bonita and the south side of Alcatraz.
  vessel('Pacific freighter', ()=>freighter(false), 475, 164, -6.15, 156, 26);
  vessel('Bay freighter', ()=>freighter(true), -1410, -88, 6.33, 156, 26, 1.08);
  vessel('Ferry', ()=>basic(ferry), -386, 361, 10.8, 42, 11);
  vessel('Ferry', ()=>basic(ferry), 1341, -271, -9.71, 42, 11);
  vessel('Tug', ()=>basic(tug), -117, -452, 4.22, 24, 8.2);
  vessel('Tug', ()=>basic(tug), 288, 505, -4.5, 24, 8.2);
  const fleet = [[-19,-354,3.55,1.23],[-146,-210,3.93,1.08],[228,-149,-3.12,.95],
    [697,-488,-3.95,1.41],[153,24,-3.51,1.27],[261,51,-3.75,.93],[-91,281,3.36,1.06],
    [667,432,-4.2,1.21],[-652,228,3.44,.9],[-291,-13,3.25,1.37],
    [1193,-319,-3.16,1.34],[-1163,74,3.31,1.05],[-736,-381,3.04,1.16]];
  const sails = [0xd96743, 0x215c87, 0x218373, 0xe09e38];
  for (let i = 0; i < fleet.length; i++) {
    const [x,z,speed,scale] = fleet[i], color = sails[i % sails.length];
    vessel('Sloop '+i % sails.length, ()=>sloop(color,i%sails.length),
      x,z,speed,14,4.32,scale);
  }
  // Half a transit apart and travelling in opposite directions, Pacific
  // and Acacia meet 1,740 m from the span. At least one remains in reach
  // of the freighter camera for the duration of a long Zen session.
  vessel('Acacia feeder', ()=>freighter('green'),3005,-179,6.15,156,26,.84);
  // Stagger three returning sloops by a quarter transit from the lead.
  // Their signed distances keep one sail within 870 m of the span even
  // after the opening fleet has dispersed. Reuse the existing hulls.
  const [lead,,pace] = fleet[0], quarter = transit * .25;
  const returning = [[lead+quarter,397,pace,1.09],[-lead-2*quarter,-238,-pace,1.19],
    [lead-quarter,115,pace,.97]];
  for (let i = 0; i < returning.length; i++) {
    const [x,z,speed,scale] = returning[i], kind = i+1;
    vessel('Sloop '+kind, ()=>sloop(sails[kind],kind), x,z,speed,14,4.32,scale);
  }
  const wake = wakes(group, boats);
  const transform = new THREE.Object3D();
  function update(state) {
    const t = state.time;
    close.update(state);
    for (let i = 0; i < boats.length; i++) {
      const {mesh, speed, x:origin, z:track, length, scale} = boats[i];
      const x = THREE.MathUtils.euclideanModulo(origin + speed * t + transit/2, transit) - transit/2;
      const z = lane(x, track);
      const dir = Math.sign(speed);
      const angle = Math.atan2(-dir * .5 * (lane(x + 1, track) - lane(x - 1, track)), dir);
      const small = length < 23;
      const motion = (.45 + .4 * state.wet) * Math.sqrt(16 / length);
      const swing = t * (.37 + .15 * motion) + i * 5.13;
      // Ease hulls below the horizon at the outer edge of the shipping lanes.
      const fade = 1 - smooth(3030, 3470, Math.abs(x));
      mesh.visible = fade > .001;
      mesh.scale.setScalar(fade * scale);
      // Swap tack when sailing in the opposite direction. Canvas bellies
      // and mast heel consistently point toward the leeward shore.
      if(small) mesh.scale.z*=-dir;
      mesh.position.set(x, fade * motion * .25 * Math.sin(swing), z);
      mesh.rotation.set((small ? -.129 * dir : 0) + motion * .061 * Math.sin(.78 * swing),
        angle, .027 * motion * Math.cos(swing), 'YXZ');
      transform.position.set(x, .085, z);
      transform.rotation.set(0, angle, 0);
      transform.translateX(-1.5 * length * fade);
      transform.scale.set(4 * length * fade, 1, 2.16 * length * fade);
      transform.updateMatrix();
      wake.mesh.setMatrixAt(i, transform.matrix);
    }
    wake.mesh.instanceMatrix.needsUpdate = true;
    wake.clock.value = t;
  }
  function detail(camera) {
    const zoom=2.31/camera.projectionMatrix.elements[5];
    for(const {mesh,model,length} of boats) {
      if(!model.near)continue;
      const far=mesh.geometry===model.near ? 1.07 : .97;
      const threshold=Math.min(545,149+length*4.9)*far;
      const near=mesh.position.distanceTo(camera.position)*zoom<threshold;
      mesh.geometry=near ? model.near : model.base;
      mesh.material=near ? close.material : model.finish;
    }
  }
  // A low camera rides up over a crossing ship and returns gently to the bay.
  // The envelope includes the full turning hull and the roll of tall masts.
  function safeHeight(x,z,y,ignore) {
    let eye = y;
    const a=ignore ? x-ignore.position.x : 0, b=ignore ? z-ignore.position.z : 0;
    const rangeToBoat=Math.hypot(a,b);
    for (const {mesh,scale,length,beam,height} of boats) {
      if (!mesh.visible || mesh===ignore) continue;
      const dx=x-mesh.position.x, dz=z-mesh.position.z;
      // In portrait the camera can be 500 m from its freighter. Another
      // ship passing midway could hide it even when the lens is clear.
      // Lift gently across that sightline, staying below the bridge.
      if (length>110 && rangeToBoat>301) {
        const u=1-(a*dx+b*dz)/(rangeToBoat*rangeToBoat);
        if (u>.18 && u<1.11) {
          const side=Math.abs(a*dz-b*dx)/rangeToBoat;
          const approach=smooth(.18,.42,u)*smooth(1.11,.87,u)*smooth(301,363,rangeToBoat);
          const cross=smooth(length*1.68,length*.43,side);
          const cap=43+29*smooth(47,182,Math.abs(x));
          const heightOverShip=Math.min(cap,5+(height*mesh.scale.x-3)/u);
          eye=Math.max(eye,mix(y,heightOverShip,cross*approach));
        }
      }
      if (Math.abs(dx)>234 || Math.abs(dz)>234) continue;
      const size=mesh.scale.x, half=size*.5/scale;
      const high=height*size;
      const c=Math.cos(mesh.rotation.y), s=Math.sin(mesh.rotation.y);
      const along=Math.abs(dx*c-dz*s) - half*length - high*Math.abs(Math.sin(mesh.rotation.z));
      const across=Math.abs(dx*s+dz*c) - half*beam - high*Math.abs(Math.sin(mesh.rotation.x));
      const range=Math.hypot(Math.max(0,along),Math.max(0,across));
      const lift=smooth(38+2.16*high,5,range);
      eye=Math.max(eye,mix(y,high+3.39+mesh.position.y,lift));
    }
    return eye;
  }
  return {boats, update, detail, safeHeight};
}
