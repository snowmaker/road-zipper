// Palace of Fine Arts and the sheltered lagoon at the Presidio boundary.
import * as THREE from 'three';
import { TAU } from './bay-forms.js';
import { Pavement } from './bay-ground.js';
import { gardens } from './bay-gardens.js';

const trim=0xf1d6ab,cream=0xffe8c1;
const origin=[1734,2.45,2082,.085];

// Eight radial arches sit below the stepped drum. Their outer faces and
// inner soffits are both visible through the openings from over the bay.
function rotunda(b,q,g) {
  const peach=0xda976e, sandstone=0xd2a371, ochre=0x995f48;
  // Keep the paving on the garden atlas so that the drum and the eight
  // piers cast into the archways. A second, inset ring forms a rosette.
  g.tube(sandstone,0,-1.6,0,29.8,2.09,28.8,24,.58,trim);
  g.tube(0xbc875f,0,.482,0,16.24,.045,16.24,24);
  g.tube(0xddae85,0,.52,0,15.28,.049,15.28,24);
  g.tube(0xad805d,0,.56,0,6.09,.035,6.09,16);
  g.tube(trim,0,.59,0,5.64,.039,5.64,16);
  for(let i=0;i<8;i++) {
    const phi=TAU*i/8, post=b.at(0,0,0,phi+TAU/16).at(0,0,21.48);
    const arch=b.at(0,0,0,phi).at(0,0,19.85);
    const ornament=q.at(0,0,0,phi+TAU/16).at(0,0,21.48);
    post.box(peach,0,.39,0,5.28,27.2,8.17);
    post.box(sandstone,0,.39,0,7.06,2.3,9.34,trim);
    ornament.tube(0xcd8e64,0,2.53,4.26,1.93,20.76,1.56,7,.58);
    ornament.box(trim,0,22.82,4.16,4.59,1.47,4.28);
    ornament.tube(sandstone,0,24.24,4.1,1.61,3.1,1.36,6);
    ornament.tube(cream,0,27.16,4.08,1.98,.78,1.84,6);
    const relief=q.at(0,0,0,phi).at(0,0,19.85);
    let prev;
    for(let j=0;j<=10;j++) {
      const a=Math.PI*j/10, u=-6.83*Math.cos(a), h=18.67+6.29*Math.sin(a);
      const edge=[[u,h,3.91,.76],[u,28,3.91],[u,h,-3.27,.47],[u,28,-3.27,.65],
        [u,h,3.96],[u*1.16,h+1.31*Math.sin(a),3.96]];
      if(prev) {
        arch.face(sandstone,[prev[0],edge[0],edge[1],prev[1]]);
        arch.face(ochre,[prev[2],prev[3],edge[3],edge[2]]);
        arch.face(ochre,[prev[2],edge[2],edge[0],prev[0]]);
        relief.face(j===5||j===6?cream:trim,[prev[4],edge[4],edge[5],prev[5]]);
      }
      prev=edge;
    }
    relief.box(ochre,0,26.77,3.94,16.1,.38,.49);
    relief.box(trim,0,27.19,3.99,17.34,.82,.67);
    relief.box(0xab7451,0,30.24,3.61,6.59,2.68,.67);
    relief.box(0xd5ad80,0,30.52,3.97,6.17,2.11,.2);
    relief.ellipsoid(0xf0c795,0,31.53,4.08,1.03,.92,.35,7,3);
    for(const s of [-1,1])relief.box(trim,s*1.9,31.21,4.09,1.44,.63,.26);
    ornament.box(trim,0,28.12,2.6,6.2,1.37,5.97);
    for(const side of [-1,1]) {
      ornament.tube(cream,2.02*side,29.42,2.5,.82,4.01,.66,6);
      ornament.tube(sandstone,2.02*side,33.32,2.5,.96,1.13,.76,6);
    }
  }
  b.tube(ochre,0,27.47,0,25.62,1.32,26,16,.61,trim);
  b.tube(sandstone,0,28.73,0,24.15,5.93,23.91,16,.52,trim);
  // Sloped reveals seal the underside of the projecting eave.
  b.tube(0xb27c56,0,34.37,0,23.37,.31,24.33,16);
  b.tube(cream,0,34.68,0,24.33,1.07,24.68,16);
  b.tube(ochre,0,35.71,0,22.89,.89,22.31,24);
  b.tube(0xefbd8d,0,36.4,0,22.47,.36,22.24,24);
  // Successive radii produce the shallow, light-colored dome.
  const profile=[[36.5,21.9],[40.4,19.42],[44.32,15.04],[47.28,10.02],[48.96,5.11],[49.41,0]];
  for(let i=1;i<profile.length;i++) {
    const [y,r]=profile[i-1],[h,s]=profile[i];
    b.tube(0xffdbb6,0,y,0,r,h-y,s,32,.99,false);
  }
}

function colonnade(b,q,g) {
  for(const side of [-1,1]) {
    let previous=[-8,side*22];
    for(let i=1;i<=9;i++) {
      const u=i/9,point=[-8-15*Math.sin(Math.PI*u)+29*u*u,side*(22+67*u)];
      const dx=point[0]-previous[0],dz=point[1]-previous[1],l=Math.hypot(dx,dz);
      const frame=[point[0],0,point[1],Math.atan2(-dz,dx)];
      const arm=b.at(...frame),close=q.at(...frame),base=g.at(...frame);
      arm.tube(trim,0,.03,0,1.37,16.2,1.06,7,.57);
      arm.box(0xdca876,-l/2,15.98,0,l+.59,2.26,5.76,cream,.6,true);
      arm.box(0xd2ad83,-l/2,-1.04,0,l+.41,1.53,6.31,trim);
      const x=-l/2;
      base.shadow(x,0,l+.22,6.34,.59,.45,.73);
      base.shadow(0,0,2.45,2.54,17.6,.43,.53);
      base.shadow(x,0,l+.43,5.66,18.21,0,.57,15.99);
      close.box(0xb97758,x,15.716,0,l+.68,.43,4.88);
      close.box(trim,x,18.19,0,l+1.19,.72,6.04);
      if(i===9||i===5||i===1) {
        arm.box(0xd69965,0,.26,0,4.68,21.51,5.73,cream,.54);
        base.shadow(0,0,5.43,5.44,22.1,.61,.92);
        close.box(trim,0,21.63,0,5.47,.94,6.51);
        close.box(0xb37958,0,18.98,-side*2.85,3.67,2.23,.19);
        close.tube(0xb97955,0,22.62,0,.76,1.58,1.17,6);
        close.tube(cream,0,24.19,0,1.22,.18,1.27,6);
      } else {
        close.tube(0xddac7c,0,.46,-side*1.99,.93,15.61,.76,7);
        close.box(0xcb9264,0,.48,-side*.88,3.05,1.46,4.14);
        close.box(trim,0,14.89,-side*.89,3.04,1.23,4.38);
      }
      previous=point;
    }
  }
}

// A continuous curve gives the exhibition hall a clean elliptical cornice
// from the skyline lens. Each segment has a recessed clerestory.
function hall(b,q,g) {
  const at=(t,u,y,c=1)=>[-74+28*t*t+u,y,t*108,c];
  for(let i=-9;i<9;i++) {
    const a=i/9,c=(i+1)/9;
    b.face(0xcca27b,[at(a,15,-1,.41),at(a,15,12.79),at(c,15,12.79),at(c,15,-1,.41)]);
    b.face(0xc6a179,[at(c,-15,-1,.47),at(c,-15,12.79),at(a,-15,12.79),at(a,-15,-1,.47)]);
    b.face(0x877a73,[at(a,-15,12.79),at(c,-15,12.79),at(c,15,12.79),at(a,15,12.79)]);
    const p=at(a,0,0),r=at(c,0,0),d=Math.hypot(r[0]-p[0],r[2]-p[2]);
    const segment=q.at(p[0],0,p[2],Math.atan2(p[2]-r[2],r[0]-p[0]));
    g.shadow(p[0],p[2],31.2,13.61,13.21,.61,1.62);
    segment.box(0xa68466,d/2,12.51,0,d+1.1,.82,31,0xbd986f);
    segment.box(0x82786b,d/2,13.27,0,d+.96,.23,27.11);
    if(i%3===0)segment.box(0x6f767a,d/2,13.49,0,5.74,.41,11.14,0xa4b5b7);
    q.face(0x644d42,[at(a,15.23,7.44),at(a,15.23,11.28),at(c,15.23,11.28),at(c,15.23,7.44)]);
    q.box(0xe0bc8d,p[0]+15,-.45,p[2],1.37,13.27,1.68);
    if(i%4===1||i%4===-1) {
      q.face(0x473f3b,[at(a+.024,15.17,-.43),at(a+.024,15.17,6.19),at(c-.024,15.17,6.19),at(c-.024,15.17,-.43)]);
    }
  }
  for(const t of [-1,1]) {
    const face=[at(t,-15,-1,.49),at(t,15,-1,.49),at(t,15,12.79),at(t,-15,12.79)];
    b.face(0xba966d,t>0?face:face.reverse());
    q.box(0x493938,-46,-.5,108*t,11.8,8.68,.34);
  }
}

// The lagoon is separate from the sea. Estimate the dome reflected in it
// with a short ray against the drum. Modulating the ray with local ripples
// avoids rendering another camera for this small part of the landscape.
function lagoonMesh(park,group,culling,first,last,weather) {
  const mesh=park.mesh(group,'Palace of Fine Arts · lagoon and walks');
  const water=new Uint8Array(park.xyz.length/3);
  water.fill(1,first,last);
  mesh.geometry.setAttribute('lagoon',new THREE.BufferAttribute(water,1));
  const paint=mesh.material.onBeforeCompile;
  mesh.material.onBeforeCompile=shader=>{
    paint(shader);
    shader.uniforms.gardenWeather=weather;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        attribute float lagoon;
        varying vec4 lake;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        lake=vec4(position,lagoon);`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform vec2 gardenWeather;
        varying vec4 lake;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(lake.w>.5) {
          vec2 p=lake.xz-vec2(1734.,2082.);
          float pattern=texture2D(map,.73*vMapUv).a-.5;
          float wave=sin(.26*p.x+.81*p.y+1.6*cos(p.x*.134)-1.42*gardenWeather.x)
            +.41*sin(1.43*p.y+.159*p.x-1.87*gardenWeather.x)+1.24*pattern;
          wave*=1.+.72*gardenWeather.y;
          vec3 ripple=normalize(vec3(.017*wave,1.,.026*sin(p.y*.39+wave)));
          vec3 ray=reflect(normalize(lake.xyz-cameraPosition),ripple);
          float len=max(.001,length(ray.xz));
          vec2 d=ray.xz/len;
          float travel=-dot(p,d);
          float axis=max(.0,dot(p,p)-travel*travel);
          float yAtAxis=travel*ray.y/len;
          float column=24.7*24.7-axis;
          float height=(travel-sqrt(max(.0,column)))*ray.y/len;
          float dome=length(vec2(sqrt(axis),yAtAxis-27.2));
          float shape=max(1.-smoothstep(21.2,23.8,dome),
            smoothstep(-2.,1.,column)*(1.-smoothstep(34.,37.,height)));
          float pier=.24+.76*smoothstep(.39,.76,abs(sin(.151*sqrt(axis)+.27*wave)));
          float arch=mix(pier,1.,smoothstep(16.,24.,height));
          float reflected=shape*arch*step(.0,travel);
          vec3 waterTint=vec3(.061,.214,.236)*(.87+.032*wave+.082*pattern);
          vec3 shadeTint=mix(vec3(.229,.148,.115),vec3(.473,.337,.206),smoothstep(22.,47.,height));
          diffuseColor.rgb=mix(waterTint,shadeTint,.69*reflected);
        }`);
  };
  culling.distant(mesh);
}

function lagoon(coast,sun,b) {
  const park=new Pavement(1574,1922,332,sun,256);
  const g=park.at(...origin);
  const grass=0x819952;
  const radius=v=>Math.sign(v)*Math.abs(v)**.55;
  const corner=Array.from({length:32},(_,i)=>{
    const a=(i+.5)*TAU/32;
    return [9+105*radius(Math.cos(a)),112*radius(Math.sin(a))];
  });
  const firstEdge=g.rgb.length;
  g.loft(grass,corner.map(([x,z])=>[x*1.23,-.83,z*1.13]),corner.map(([x,z])=>[x,-.303,z]),0x879e59);
  const outer=new THREE.Color(0x9c9970);
  for(let i=0;i<corner.length;i++) {
    outer.toArray(g.rgb,firstEdge+i*12);
    outer.toArray(g.rgb,firstEdge+i*12+9);
  }
  const shore=[[94,0],[84,24],[89,52],[72,76],[64,96],[42,101],[32,87],[27,68],
    [5,63],[-4,42],[12,34],[29,25],[35,-1],[30,-24],[7,-39],[-1,-56],
    [12,-71],[23,-76],[36,-95],[52,-91],[63,-76],[76,-66],[84,-38],[79,-23]];
  const path=new THREE.CatmullRomCurve3(shore.map(([x,z])=>new THREE.Vector3(x,0,z)),true);
  const n=80,inner=path.getSpacedPoints(n).slice(0,n);
  const offset=(i,r,h,gain=1)=>{
    const p=inner[i],a=inner[(i+n-1)%n],b=inner[(i+1)%n];
    const k=r/Math.hypot(b.x-a.x,b.z-a.z);
    return [p.x+(b.z-a.z)*k,h,p.z-(b.x-a.x)*k,gain];
  };
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    const band=(color,r,s,y,h,gain=1)=>g.face(color,[offset(i,r,y,gain),offset(j,r,y,gain),offset(j,s,h),offset(i,s,h)]);
    band(0x8e805e,-.18,.48,-.234,-.04,.45);
    band(grass,.48,2.81,-.04,.09);
    band(0xd3b78e,2.81,5.6,.09,.09);
    band(grass,5.6,8.41,.09,-.333);
  }
  const first=park.xyz.length/3;
  const triangles=THREE.ShapeUtils.triangulateShape(inner.map(p=>new THREE.Vector2(p.x,p.z)),[]);
  for(const tri of triangles) g.face(0x3d8777,tri.reverse().map(i=>offset(i,0,-.17)));
  const last=park.xyz.length/3;
  for(let i=0;i<8;i++) {
    const post=g.at(0,0,0,i*TAU/8+TAU/16);
    post.shadow(0,21.48,6.63,9.52,27.62,.56,1.93);
  }
  g.shadow(0,0,38.21,38.21,44.7,.34,1.78,27.69);
  // Leave a continuous band for the pedestrian loop. The nearest edge
  // is measured against the same smoothed polygon used for the water.
  const bank=(x,z)=>{
    let clearance=Infinity;
    for(let i=0;i<n;i++) {
      const p=inner[i],q=inner[(i+1)%n],dx=q.x-p.x,dz=q.z-p.z;
      const t=Math.max(0,Math.min(1,((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz)));
      const d=Math.hypot(x-p.x-dx*t,z-p.z-dz*t);
      if(d<Math.abs(clearance))clearance=d*Math.sign((x-p.x)*dz-(z-p.z)*dx);
    }
    return clearance;
  };
  const add=(x,z,h,tree=false)=>{
    const width=bank(x,z)-5.84;
    if(tree&&width<.68)return;
    if(!tree) {
      h=Math.min(h,width);
      if(h<1.46)return;
    }
    const p=new THREE.Vector3(x,0,z).applyMatrix4(b.frame);
    (tree?coast.land.trees:coast.land.groves).push([p.x,p.z,h]);
    const shade=tree ? .47*h : .87*h;
    g.shadow(x,z,shade,shade,tree?h:.53*h,.57,1.61);
  };
  for(const [x,z,h] of [[-24,-23,15],[-43,-31,19],[10,-28,11],[24,-20,8],[15,26,9],[-19,39,14],
    [3,73,18],[22,92,16],[-38,62,17],[68,-95,17],[85,-76,14],[96,47,13],[76,85,14]])add(x,z,h,true);
  const rand=coast.rand;
  for(const [x,z] of [[-27,-34],[-19,-53],[-32,11],[-45,34],[-3,77],[16,98],[58,107],
    [73,-87],[89,-80],[97,-33],[1,-86],[-4,-69],[75,-100],[96,70],[6,35],[18,-27]]) {
    for(let i=0;i<4;i++)add(x+(rand()-.5)*12,z+(rand()-.5)*14,2.61+rand()*4.33);
  }
  for(let i=0;i<19;i++) {
    const a=-1.12+i*.125;
    add(Math.cos(a)*29.8,Math.sin(a)*29.8,1.8+rand()*2.41);
  }
  return {g,park,first,last,add};
}

export function palace(coast,group,culling,sun) {
  const b=coast.main.at(...origin),q=coast.fine.at(...origin);
  const {g,park,first,last,add}=lagoon(coast,sun,b);
  gardens(q,g,add);
  colonnade(b,q,g);
  hall(b,q,g);
  rotunda(b,q,g);
  const weather={value:new THREE.Vector2()};
  coast.land.animate=q=>weather.value.set(q.time,q.wet||0);
  lagoonMesh(park,group,culling,first,last,weather);
}
