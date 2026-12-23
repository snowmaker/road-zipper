// Alcatraz is a separate, lightly compressed survey. Local +X runs from
// Model Industries to the parade ground. The dock is on the −Z shore.
import * as THREE from 'three';
import { clamp, mix, smooth, seeded } from './road.js';
import { BayForms, TAU } from './bay-forms.js';
import { Pavement } from './bay-ground.js';
import { islandHeight } from './bay-isle-height.js';

export const ISLAND={x:2858,z:-365,yaw:-.726,length:544,beam:258};
const {x:cx,z:cz,yaw}=ISLAND, c=Math.cos(yaw),s=Math.sin(yaw);
const place=(x,z)=>[cx+c*x+s*z,cz-s*x+c*z];
const cream=0xf1deb9, warm=0xd3b58e, white=0xfff0d2;
const dark=0x2c3841, roof=0x938579, slate=0x61717a, stone=0xa28369;
const seaWall=0x6b5b55, concrete=0xc2a788, steel=0xb8c2bf;
const N=67, M=29;

function relief(ground,coast) {
  const data=atob(islandHeight), heights=new Float32Array(N*M);
  const rand=seeded(1861);
  const color=new THREE.Color(), grass=new THREE.Color(0x819858);
  const buff=new THREE.Color(0xc19d76), shale=new THREE.Color(0x7f675d);
  const olive=new THREE.Color(0xb19f57), shadow=new THREE.Color(0x63505a);
  function grade(x,z,h) {
    // A few level benches support the buildings. Between them retain the
    // real steep slopes, garden gullies and low rocky points of the island.
    function terrace(u,v,w,d,y,fall) {
      const r=Math.max(Math.abs(x-u)-w/2,Math.abs(z-v)-d/2);
      return mix(h,y,1-smooth(-1,fall,r));
    }
    h=terrace(31,-1,108,39,40.86,9);
    h=terrace(-28,-5,28,24,37.93,8);
    h=terrace(-62,8,35,36,32.46,9);
    h=terrace(-92,-24,13,13,29.04,5);
    h=terrace(96,-3,15,15,39.78,6);
    h=terrace(171,-5,80,48,19.83,12);
    h=terrace(-143,-42,52,14,15.26,6);
    h=terrace(-219,7,26,19,12.08,6);
    if(x>34&&x<161&&z<-49) {
      h=mix(h,Math.min(h,3.97),smooth(-49,-58,z));
      if(z<-78) h=Math.min(h,.72);
    }
    return h;
  }
  for(let j=0;j<M;j++) for(let i=0;i<N;i++) {
    const k=i+j*N, x=(i-33)*8,z=(j-14)*8;
    const h=data.charCodeAt(k)/4;
    heights[k]=grade(x,z,h>.21 ? h : -3.3);
  }
  // Use the same split as the rendered quads. Trees, steps and building
  // footings then meet their local hillside rather than a smooth proxy.
  function sample(x,z) {
    const u=clamp(x/8+33,0,N-1.001),v=clamp(z/8+14,0,M-1.001);
    const i=Math.floor(u),j=Math.floor(v),k=i+j*N;
    const a=heights[k],b=heights[k+1],d=heights[k+N],e=heights[k+N+1];
    const p=u-i,q=v-j;
    return p+q<1 ? a+(b-a)*p+(d-a)*q : e+(d-e)*(1-p)+(b-e)*(1-q);
  }
  for(let j=0;j<M;j++) for(let i=0;i<N;i++) {
    const k=i+j*N,x=(i-33)*8,z=(j-14)*8,h=heights[k];
    const [u,v]=place(x,z);
    const dx=sample(x+5,z)-sample(x-5,z), dz=sample(x,z+5)-sample(x,z-5);
    const slope=Math.hypot(dx,dz)*.1;
    const mottling=.44+.15*Math.sin(.048*x+.66*h)+.29*rand();
    color.copy(grass).lerp(olive,.65*mottling);
    color.lerp(buff,smooth(.26,.84,slope+mottling*.19));
    color.lerp(shale,.48*smooth(.9,2,slope));
    color.lerp(shadow,1-smooth(-.9,6.6,h));
    color.multiplyScalar(.78+rand()*.34);
    ground.xyz.push(u,h,v);
    ground.norm.push(0,1,0);
    ground.rgb.push(color.r,color.g,color.b);
    if(!i||!j) continue;
    const a=k-N-1,b=k-N,d=k-1;
    if(Math.max(heights[a],heights[b],heights[d],h)>-.5) {
      ground.indices.push(a,d,b,b,d,k);
    }
  }
  return sample;
}

// Follow the surveyed waterline. Small outcrops interrupt the white line,
// leaving sheltered water on the lee side of the passenger wharf.
function wash(ground,coast,rand) {
  const p=ground.xyz,f=ground.indices;
  for(let i=0;i<f.length;i+=3) {
    const edge=[];
    for(let j=0;j<3;j++) {
      let a=3*f[i+j], b=3*f[i+(j+1)%3];
      if((p[a+1]>.12)===(p[b+1]>.12))continue;
      if(p[a+1]<p[b+1]) [a,b]=[b,a];
      const t=(.12-p[a+1])/(p[b+1]-p[a+1]);
      const x=mix(p[a],p[b],t), z=mix(p[a+2],p[b+2],t);
      const u=(x-cx)*c-(z-cz)*s, v=(x-cx)*s+(z-cz)*c;
      if(v<-71&&u>20&&u<165)continue;
      edge.push([x,z,p[b]-p[a],p[b+2]-p[a+2]]);
    }
    if(edge.length<2)continue;
    const [a,b]=edge;
    let nx=b[1]-a[1], nz=a[0]-b[0];
    const d=Math.hypot(nx,nz);
    if(d<.01)continue;
    const r=(nx*a[2]+nz*a[3]<0 ? -1 : 1)/d;
    nx*=r;nz*=r;
    coast.foam.push([[a[0],a[1],nx*8.73,nz*8.73],[b[0],b[1],nx*8.73,nz*8.73]]);
    if(d<1.25||rand()<.22) continue;
    const width=1.28+2.88*rand();
    coast.rocks.push([a[0]-.46*nx,.32,a[1]-.46*nz,width,.8+rand()*2.42,width*.69,
      Math.atan2(nx,nz),rand()<.4 ? 0x9a7a60 : 0x765f57,rand()*.69-.35]);
  }
}

// The gallery lens reaches the island in wet weather. Mark a few rooms
// along the terraces and the lantern without adding lights or draw calls.
function litMesh(forms,group,name,signal) {
  const m=forms.mesh(group,name);
  const level=new Uint8Array(forms.xyz.length/3);
  for(const [first,last,amount] of forms.lights) {
    level.fill(amount,first,last);
    if(last-first===4)level.fill(amount*.51,first+2,last);
  }
  m.geometry.setAttribute('bayLight',new THREE.BufferAttribute(level,1,true));
  m.material.onBeforeCompile=shader=>{
    shader.uniforms.islandSignal=signal;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        attribute float bayLight;
        varying float lamp;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        lamp=bayLight;`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform vec2 islandSignal;
        varying float lamp;`)
      .replace('#include <opaque_fragment>',`
        float lantern=smoothstep(.6,.95,lamp);
        vec3 amber=mix(vec3(3.22,1.29,.29),vec3(5.71,2.46,.39)*islandSignal.y,lantern);
        float glow=step(.01,lamp)*islandSignal.x;
        outgoingLight=mix(outgoingLight,outgoingLight*.18+amber*lamp,glow);
        #include <opaque_fragment>`);
  };
  return m;
}

// One-sided window recesses on the long façades. The glazing is a single
// quad per opening, with the darker sill and lintel painted into the light.
function row(b,n,width,y,w,h,color=dark,lit=null) {
  for(let i=0;i<n;i++) {
    const x=((i+.5)/n-.5)*width;
    const first=b.xyz.length/3;
    b.face(color,[[x-w/2,y,0,.93],[x+w/2,y,0,.93],
      [x+w/2,y+h,0,.49],[x-w/2,y+h,0,.49]]);
    if(lit?.includes(i))b.lights.push([first,first+4,48+(first%29)]);
  }
}

function building(b,q,g,x,y,z,width,h,d,levels,paint=cream,angle=0) {
  const a=b.at(x,y,z,angle), f=q.at(x,y,z,angle);
  a.box(stone,0,-10,0,width+1.1,10.57,d+1.1,concrete,.41);
  a.box(paint,0,.45,0,width,h-.45,d,roof,.56);
  a.box(white,0,h-.69,0,width+1.3,.81,d+1.3,roof);
  const lights=x===35 ? [
    [[6,7],[15],[]],[[6],[2,3],[]],[[1,2,18],[6,11,12],[19]],[[2],[6],[]]
  ] : x===-28 ? [[],[],[[3,4],[1]],[]] : null;
  for(let i=0;i<4;i++) {
    const w=i%2 ? d : width, depth=i%2 ? width : d;
    const face=f.at(0,0,0,TAU*i*.25).at(0,0,depth/2+.144);
    const unit=(h-1.16)/levels;
    for(let r=0;r<levels;r++) {
      row(face,Math.max(2,Math.floor(w/4.17)),w-2.96,1.12+r*unit,1.94,unit*.64,dark,lights?.[i][r]);
    }
  }
  g.at(x,0,z,angle).shadow(0,0,width,d,h,.68,3.93);
  return [a,f];
}

function summit(b,q,g) {
  // The ground floor follows the rock. The north wing steps down to the
  // recreation yard, with a low roof above the kitchens.
  const [cell,fine]=building(b,q,g,35,40.98,0,93,18.41,38,3,cream);
  building(b,q,g,-28,37.86,-5,34,17.8,27,3,0xe1c9ac);
  cell.box(cream,0,18.47,0,88,1.33,31.7,0xb6aa97);
  for(const side of [-1,1]) {
    cell.box(white,0,19.74,side*7.04,85,1.07,3.2,cream);
    for(let i=0;i<8;i++) {
      fine.box(steel,(i-3.5)*10.31,20.76,side*7.04,8.91,.17,1.93,slate);
    }
    for(let i=0;i<7;i++) {
      fine.box(0xdcbf94,(i-3)*14.18,.42,side*19.14,.66,17.1,.61);
    }
    fine.box(warm,0,14.89,side*19.1,93.4,.52,.68);
    fine.box(white,0,17.21,side*19.19,93.92,.37,.81);
  }
  cell.box(white,0,19.76,0,84,1.54,1.73);
  for(const x of [-39,-10,24,39]) fine.box(slate,x,20.67,0,1.74,.94,1.42);
  b.box(0xb6997e,-63,25,8,39,7.92,40,0xb79971,.45);
  for(const z of [-11,27]) {
    b.box(concrete,-64,32.81,z,39,5.96,1.09,cream,.6);
    g.shadow(-64,z,39,1.09,5.96,.62,1.37);
  }
  b.box(concrete,-82,32.84,8,1.23,5.94,38,cream);
  q.box(0x836652,-66,32.92,25.23,34,.68,2.43);
  q.box(stone,-66,33.58,25.86,34,.63,1.31);
  // Warden's cottage, with open roof and missing wall panels.
  const ruin=b.at(103,38.29,-17,-.22);
  ruin.box(stone,0,-8,0,17.8,8.39,14.1,concrete,.44);
  for(const side of [-1,1]) {
    for(let i=0;i<5;i++) {
      ruin.box(concrete,(i-2)*3.8,0,side*6.52,1.96,8.6-(i===2 ? .93 : 0),.83);
    }
    ruin.box(warm,0,3.91,side*6.52,16.9,1.12,.95);
    ruin.box(warm,0,7.66,side*6.52,16.9,.8,.97);
    ruin.box(concrete,side*8.18,0,0,.82,6.55,12.91);
    ruin.box(warm,side*5.61,0,2.76,1.13,10.72,1.18);
  }
  g.shadow(103,-17,18,14,9,.58,2.39);
}

function towers(b,q,g) {
  const lighthouse=b.at(94,39.91,-1),fine=q.at(94,39.91,-1);
  lighthouse.tube(concrete,0,-4,0,6.51,4.72,6.24,10);
  lighthouse.tube(white,0,.66,0,3.84,23.51,2.08,8,.69);
  lighthouse.tube(cream,0,23.81,0,2.13,1.51,3.67,8);
  lighthouse.tube(dark,0,25.21,0,3.67,.57,3.63,10);
  lighthouse.tube(white,0,25.69,0,2.12,2.25,2.13,8);
  lighthouse.tube(dark,0,27.89,0,2.74,.57,2.65,10);
  const lens=lighthouse.xyz.length/3;
  lighthouse.tube(0xffecb1,0,28.43,0,1.92,2.59,1.92,8);
  lighthouse.lights.push([lens,lighthouse.xyz.length/3,255]);
  lighthouse.tube(dark,0,30.93,0,2.61,1.86,0,10);
  fine.tube(dark,0,32.48,0,.14,1.71,.14,5);
  for(let i=0;i<10;i++) {
    const f=fine.at(0,0,0,TAU*i/10);
    f.tube(steel,0,25.67,3.51,.076,1.11,.076,4);
    f.rod(steel,[-1.13,26.74,3.34],[1.13,26.74,3.34],.064,.064,4);
    f.tube(dark,0,28.38,1.88,.127,2.62,.104,4);
  }
  g.shadow(94,-1,6,6,32.8,.68,2.88);
  // Splayed legs and crossed tension rods support the elevated tank.
  const tank=b.at(-93,29.13,-25), braces=q.at(-93,29.13,-25);
  tank.box(stone,0,-4.65,0,15.8,5.68,15.8,concrete,.46);
  const point=(i,h)=>[(9.47-h*.092)*Math.cos(i*TAU/6),h,(9.47-h*.092)*Math.sin(i*TAU/6)];
  for(let i=0;i<6;i++) {
    tank.rod(white,point(i,.11),point(i,22.04),.57,.42,5);
    for(const h of [2,12]) {
      braces.rod(steel,point(i,h),point(i+1,h+9.87),.155,.15,4);
      braces.rod(white,point(i+1,h),point(i,h+9.87),.156,.16,4);
      braces.rod(cream,point(i,h),point(i+1,h),.24,.23,4);
    }
  }
  tank.tube(slate,0,21.51,0,7.37,.92,8.16,14);
  tank.tube(0xbbc7c4,0,22.41,0,8.09,8.95,8.09,16,.62);
  tank.tube(steel,0,31.29,0,8.46,.47,8.46,16);
  tank.tube(white,0,31.68,0,8.52,2.78,.67,16);
  g.shadow(-93,-25,15.3,15.3,1.09,.64,2.6);
  g.shadow(-93,-25,14.9,14.9,32.97,.17,1.8,21.77);
}

function dock(b,q,g) {
  // The passenger landing projects from the low eastern shelf, with
  // a narrow float outside its timber pilings.
  const pier=b.at(95,3.99,-87,.078),fine=q.at(95,3.99,-87,.078);
  pier.box(seaWall,0,-6.18,0,117,6.18,24.3,concrete,.22);
  pier.box(stone,38,-6.12,-17.3,42,6.1,11.4,concrete,.23);
  pier.box(0x654b3d,-9,-2.82,-16.72,62,.81,6.73,0xb69071,.33);
  for(let i=0;i<17;i++) {
    const u=-39.4+i*3.83;
    fine.tube(0x644c3d,u,-4.92,-19.6,.35,4.16,.36,5);
    fine.tube(cream,u,-.88,-19.6,.36,.37,.35,5);
    if(i%3===0) fine.box(steel,u,-.16,-11.87,.63,.91,.59);
  }
  for(const x of [-30,8]) {
    fine.at(x,-1.12,-14.08,0,.53).box(slate,0,0,0,3.79,.44,5.41);
  }
  pier.box(cream,38,0,-11,15.6,5.4,7.4);
  pier.roof(0x916951,38,5.37,-11,16.4,2.04,8.12,.87);
  fine.box(dark,38,1.42,-14.85,11.3,2.63,.27);
  // A narrow watch platform on a braced frame at the end of the quay.
  for(const u of [-1,1]) for(const v of [-1,1]) {
    pier.rod(steel,[-48+u*2.4,0,-7+v*2.3],[-48+u*1.6,9.8,-7+v*1.6],.21,.16,4);
    fine.rod(steel,[-48+u*2.4,.3,-7+v*2.3],[-48-u*1.58,9.81,-7+v*1.59],.123,.11,4);
  }
  pier.box(cream,-48,9.81,-7,5.49,1.42,5.44);
  pier.box(slate,-48,11.19,-7,4.91,2.21,4.87);
  pier.roof(roof,-48,13.37,-7,6.61,1.35,6.45,0);

  const [barracks,front]=building(b,q,g,95,4.12,-67,72,23.55,18,4,cream,.083);
  barracks.roof(0xb0ac9e,0,23.58,0,73.91,3.89,19.53,.79);
  for(const h of [5.17,10.82,16.06]) {
    barracks.box(warm,0,h,-10.16,72.6,.41,3.43,white,.43,true);
    front.box(steel,0,h+1.29,-11.74,72.4,.16,.21);
  }
  for(let i=0;i<19;i++) front.box(white,-35.4+i*3.93,0,-11.55,.31,16.13,.36);
  front.box(0x746053,0,.17,-9.14,14.4,4.06,.33);
  const [club]=building(b,q,g,22,9.37,-62,31,10.87,15,2,0xd4c6ab,.18);
  club.roof(0xae5132,0,10.93,0,31.8,2.87,16.1,.8);
  club.box(white,11,8.1,-4.2,7.65,6.42,7.76);
  club.roof(0xad563d,11,14.47,-4.2,8.69,2.38,8.9,.14);
  const [store]=building(b,q,g,-142,16.22,-42,50,12.8,15,3,0xefddc1,.079);
  store.roof(0x8d946a,0,12.82,0,51.61,3.67,16.7,.99);
  const [power]=building(b,q,g,-181,12,-26,38,11,17,2,0xbcaa92,.63);
  power.box(0x766755,0,10.88,1,31,1.24,12.9);
  const stack=b.at(-168,10.7,-46);
  stack.box(stone,0,-6.92,0,8.74,10.12,8.71);
  stack.tube(0xd6bb8d,0,3.15,0,2.72,34.5,1.63,10,.71);
  stack.tube(0x907766,0,37.53,0,1.88,.72,1.92,10,.92,dark);
  g.shadow(-168,-46,4,4,37.7,.73,2.47);
  const [mill]=building(b,q,g,-219,13.79,6,29,15.2,21,3,0xa99783,-.09);
  for(const h of [4.1,8.8,13.41]) mill.box(0x534d47,0,h,0,29.68,1.7,21.88,roof);
  mill.box(0x98735b,-6.5,15.21,2.7,12,2.32,8);
  const [industries]=building(b,q,g,-142,15.66,21,90,9.79,19,2,0xb7a287,-.51);
  industries.box(0xb1a58a,0,9.86,0,86,.73,17,0x6e7473);
}

function road(b,q,sample,marks) {
  const line=new THREE.CatmullRomCurve3(marks.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
  const n=Math.ceil(line.getLength()/4.9);
  let last;
  for(let i=0;i<=n;i++) {
    const {x,z,y}=line.getPointAt(i/n), t=line.getTangentAt(i/n);
    const dx=-t.z*2.24,dz=t.x*2.24;
    const h=Math.max(y,sample(x,z)+.38,sample(x+dx,z+dz)+.22,sample(x-dx,z-dz)+.22);
    const a=[x-dx,h,z-dz],d=[x+dx,h,z+dz];
    const v=[x-dx,h-7,z-dz,.36],w=[x+dx,h-7,z+dz,.36];
    if(last) {
      b.face(0xc6ae8e,[last.a,last.d,d,a]);
      b.face(0x8f7b63,[last.a,a,v,last.v]);
      b.face(0x948068,[last.d,last.w,w,d]);
      if(i%3===0) q.tube(slate,a[0],a[1]-.06,a[2],.11,1.05,.11,4);
    }
    last={a,d,v,w};
  }
}

function grounds(b,q,g,sample,coast,rand) {
  road(b,q,sample,[[-184,14.4,-33],[-146,16,-53],[-106,17,-56],[-73,16,-58],
    [-45,16,-60],[-18,15,-63],[0,11,-67],[38,7,-78],[63,4.2,-82]]);
  road(b,q,sample,[[-98,17,-56],[-65,20,-52],[-45,24,-46],[-5,25,-46],[44,26,-44],
    [78,28,-41],[96,31,-31],[80,36,-25],[61,39,-24],[22,40,-23],[-12,38,-26]]);
  b.box(stone,167,12,0,78,8.15,52,0xb8a78a,.41);
  for(const [x,z] of [[185,23],[147,22],[203,-11]]) {
    q.box(warm,x,20.14,z,7.4,.42,3.53);
    q.box(0x967b5e,x,20.54,z,6.91,.31,3.04);
  }
  const greens=[0x3b6853,0x407055,0x5a8657,0x597646,0x74984d,0x829455];
  function crown(x,y,z,w,h,d,tint) {
    const [u,v]=place(x,z);
    coast.canopies.push([u,y,v,w,h,d,TAU*rand(),tint,(rand()-.51)*.27]);
  }
  // Windswept crowns above the old terraces. The lower garden plantings
  // cling to the steep lee slope beside the path up from the landing.
  for(const [x,z,h] of [[-47,-33,11.3],[-38,-35,14.6],[-32,-32,11.6],[14,-38,13],
    [32,-39,10.1],[69,-35,10.7],[109,-27,13.6],[130,-43,14.2],[141,-48,15.3],
    [156,-51,14.9],[159,-42,11],[213,-31,12.8],[-22,39,12.7],[33,36,15.8],
    [58,44,12.8],[89,51,12.5],[134,42,13.8],[169,50,12.2],[-76,49,10.5]]) {
    const y=sample(x,z);
    if(y<2) continue;
    const tint=greens[Math.floor(rand()*4)];
    b.rod(0x77523f,[x,y-.48,z],[x+.14*h,y+.82*h,z],.046*h,.023*h,4);
    for(let i=0;i<4;i++) {
      const a=i*2.23,r=i===3 ? .12 : .29;
      const u=x+h*(.13+r*Math.cos(a)), v=z+r*h*Math.sin(a);
      const j=y+h*(.63+i*.101);
      crown(u,j,v,h*(.31+.18*rand()),h*.27,h*.37,tint);
      if(i<3) q.rod(0x825643,[x+.04*h,y+h*.35,z],[u,j,v],.029*h,.013*h,4);
      g.shadow(u,v,h*.55,h*.62,j-y,.22,h*.36,j-y-h*.38);
    }
    g.shadow(x,z,2.75,2.72,.43,.62,1.94);
  }
  for(const [x,z,w,d,n] of [[-192,-24,18,9,7],[-143,-58,51,8,17],[-97,-41,23,9,11],
    [-61,-38,33,7,21],[11,-31,37,7,22],[1,-55,16,9,8],[77,-39,20,5,8],[122,-34,19,6,15],
    [174,-52,29,8,15],[213,-8,15,29,12],[141,46,43,11,23],[53,49,34,15,25],
    [-33,44,41,12,23],[-134,1,24,9,9],[-174,10,17,6,10]]) {
    for(let i=0;i<n;i++) {
      const a=x+(rand()+rand()-1)*w*1.29,v=z+(rand()+rand()-1)*d*1.45;
      const h=sample(a,v);
      if(h<1.6)continue;
      const r=1.71+rand()*3.63;
      crown(a,h+.11*r,v,r,r*.72,r*.86,greens[2+Math.floor(rand()*4)]);
      g.shadow(a,v,r*1.22,r,0,.53,2.19);
    }
  }
}

export function alcatraz(group,culling,sun) {
  const main=new BayForms(),near=new BayForms(), ground=new Pavement(cx-285,cz-285,570,sun);
  const signal={value:new THREE.Vector2(0,1)};
  main.lights=[];near.lights=[];
  const b=main.at(cx,0,cz,yaw),q=near.at(cx,0,cz,yaw),g=ground.at(cx,0,cz,yaw);
  const coast={rocks:[],canopies:[],foam:[]},rand=seeded(1909);
  const sample=relief(ground,coast);
  wash(ground,coast,rand);
  summit(b,q,g);
  towers(b,q,g);
  dock(b,q,g);
  grounds(b,q,g,sample,coast,rand);
  const surface=ground.mesh(group,'Alcatraz · garden terraces and cliff');
  surface.geometry.computeVertexNormals();
  culling.distant(surface);
  culling.distant(litMesh(main,group,'Alcatraz · cellhouse, water tower and light',signal));
  const detail=litMesh(near,group,'Alcatraz · façades and fittings',signal);
  detail.material.polygonOffset=true;
  detail.material.polygonOffsetFactor=-1;
  detail.material.polygonOffsetUnits=-1;
  culling.distant(detail,869);
  coast.animate=q=>{
    const flash=Math.max(0,Math.cos(q.time*1.31))**8;
    signal.value.set(q.lamps||0,.76+.86*flash);
  };
  coast.heightAt=(x,z)=>{
    const u=x-cx,v=z-cz;
    if(Math.abs(u)>284||Math.abs(v)>284)return -Infinity;
    return sample(c*u-s*v,s*u+c*v);
  };
  return coast;
}
