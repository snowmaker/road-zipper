// The road beyond each playable approach ends in twin bores. Keep the
// rainbow recess facing the bridge on Marin's side. The other end takes
// its lighter concrete and flatter elliptical hood from Presidio Parkway.
import { roadPoint, roadY, roadDX, smooth, mix, seeded } from './road.js';
import { BayForms } from './bay-forms.js';
import * as THREE from 'three';

const start=2170, length=33, half=5.69, radius=5.48, segments=24;
const stone=0xdac398, cream=0xece2c8, iron=0x574d47;
const bands=[0x875ca2,0x458db9,0x50a377,0xf3d555,0xf39842,0xd84e3f];
const leaves=[0x7f983f,0x547e48,0x4f8357,0x808b4b,0x9ba250];

function frame(b,sign) {
  const {x,y,z}=roadPoint(start*sign);
  return b.at(x,y,z,(sign<0?Math.PI:0)-Math.atan(roadDX(start*sign)));
}

function position(sign,u,y,d,gain=1) {
  const p=roadPoint(sign*(start+d),sign*u,y+Math.abs(u)*.009);
  return [p.x,p.y,p.z,gain];
}

function ledge(north) {return north ? 11.73 : 9.49;}

function stripe(arch,color,points,center) {
  // Clip the painted bands at the narrow divider between the two bores.
  const limit=Math.abs(center)-.172, side=Math.sign(center), ring=[];
  for(let i=0;i<points.length;i++) {
    const a=points[i],b=points[(i+1)%points.length];
    const d=limit+side*a[0],e=limit+side*b[0];
    if(d>=0) ring.push(a);
    if((d<0)!==(e<0)) {
      const t=d/(d-e);
      ring.push([-side*limit,mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)]);
    }
  }
  if(ring.length>=3)arch.face(color,ring);
}

// Barrel roof and tiled lower wall. Follow the road's grade and
// horizontal curvature past the entrance, including the center pier.
function lining(b,q,sign,u,spring,rise) {
  const at=(x,y,d,gain=1)=>position(sign,u+x,y,d,gain);
  const barrel=[[-radius,-.61,.32],[-radius,1.37,.78],[-radius,spring,.66]];
  for(let i=1;i<=12;i++) {
    const a=Math.PI*(1-i/12);
    barrel.push([radius*Math.cos(a),spring+radius*rise*Math.sin(a),.91-.28*Math.sin(a)]);
  }
  barrel.push([radius,1.37,.78],[radius,-.61,.32]);
  const slab=(d,f)=>barrel.map(([x,y,k])=>at(x,y,d,k*f));
  let previous=slab(0,1);
  for(const [d,k] of [[1.7,.79],[5.1,.39],[12,.17],[21,.094],[length,.033]]) {
    const row=slab(d,k);
    for(let i=0;i<row.length-1;i++) {
      const wall=i<2||i>=row.length-3;
      b.face(wall?0xa68e7a:0x9e7457,[previous[i],previous[i+1],row[i+1],row[i]]);
    }
    previous=row;
  }
  const back=slab(length,1);
  back.unshift(back.pop());
  b.face(0x0e0b18,back);
  // Diminishing amber lights retain a continuous vanishing point even
  // when the major traffic route wraps behind the dark end of the vault.
  const rail=4.37, level=spring+rise*2.98;
  for(const side of [-1,1]) {
    const x=rail*side;
    for(let j=0;j<3;j++) {
      const a=j*11;
      q.rod(iron,at(x,level+.247,a),at(x,level+.247,a+11),.096,.096,4);
      q.rod(0x756152,at(side*5.37,1.42,a),at(side*5.37,1.42,a+11),.066,.066,4);
    }
    for(let i=0;i<16;i++) {
      const d=.74+2.04*i,k=3.25-.058*i,r=.146;
      const p=(w,y,s)=>at(x+w,level+y,d+s,k);
      q.face(0xffbf55,[p(-r,0,-.33),p(r,0,-.33),p(r,0,.33),p(-r,0,.33)]);
      q.face(0xffce73,[p(-r,0,-.33),p(-r,.18,-.33),p(r,.18,-.33),p(r,0,-.33)]);
      const t=1-.912**(i+1),width=x*(1-t),a=level-(sign>0?.77:1.17)*t;
      const far=(w,y)=>at(width+w,a+y,length-.071,2.21-i*.105);
      const minor=.129-i*.005;
      q.face(0xffad47,[far(-minor,0),far(-minor,minor),far(minor,minor),far(minor,0)]);
    }
  }
}

function mouth(shell,fittings,sign,side) {
  const center=half*side,north=sign>0,spring=north?3.29:4.74,rise=north?1:.565;
  const b=frame(shell,sign).at(center,spring,0),q=frame(fittings,sign).at(center,spring,0);
  const concrete=north?0xc7cdb1:0xdbc9ae;
  const point=(i,r,z,gain=1)=>{
    const a=i*Math.PI/segments;
    return [Math.cos(a)*r,Math.sin(a)*r*rise,z,gain];
  };
  const outside=north ? radius+1.272 : radius+.59;
  const h=ledge(north)-spring;
  for(let i=0;i<segments;i++) {
    const u=point(i,radius,0),v=point(i+1,radius,0);
    b.face(concrete,[v,u,[u[0],h,0],[v[0],h,0]]);
    if(north)for(let j=0;j<bands.length;j++) {
      const r=radius+.212*j;
      const shade=1-.45*smooth(3.5,5.9,j);
      stripe(b,bands[j],[point(i,r,.054,shade),point(i,r+.212,.054,shade),
        point(i+1,r+.212,.054,shade),point(i+1,r,.054,shade)],center);
    }
    const z=north ? .67 : .48+1.21*Math.sin(i*Math.PI/segments);
    const t=north ? .67 : .48+1.21*Math.sin((i+1)*Math.PI/segments);
    const r=north ? outside : radius;
    stripe(b,north?0x7c846d:0x987f6a,[point(i,r,.026,.49),point(i,r,z),
      point(i+1,r,t),point(i+1,r,.026,.49)],center);
    const lip=north?.21:.59;
    stripe(b,north?0xd6d3b4:cream,[point(i,r,z),point(i,r+lip,z),
      point(i+1,r+lip,t),point(i+1,r,t)],center);
    stripe(q,0xbebba9,[point(i,r+lip,z),point(i,r+lip,0),
      point(i+1,r+lip,0),point(i+1,r+lip,t)],center);
  }
  if(north) {
    // Recessed tile curb beneath the rainbow.
    b.box(0xa5a080,side*(radius+.69),-spring-.3,.24,1.414,spring+.297,.78,stone,.39);
    q.box(cream,side*(radius+.72),-.29,.46,1.48,.21,.89);
  } else {
    b.box(cream,side*(radius+.295),-spring-.2,.22,.59,spring+.2,.57);
  }
  lining(shell,fittings,sign,center,spring,rise);
}

function hazard(q,width,base) {
  q.box(0x393438,0,base,0,width,1.71,.066);
  const w=width*.467;
  for(let i=0;i<4;i++) {
    const y=base+.06+i*.38;
    q.face(0xffca32,[[-w,y,.04],[w,y+.23,.04],[w,y+.417,.04],[-w,y+.187,.04]]);
  }
}

function flowers(q,rand,hue,width,height) {
  q.ellipsoid(0x617740,0,.04,0,width,.32*height,width*.7,6,2);
  for(let i=-4;i<=4;i++) {
    const x=(i*.186+.105*rand())*width,y=.18*height,z=(rand()-.5)*width;
    const h=height*(.74+.53*rand()-.051*Math.abs(i));
    q.face(hue,[[x-.13,y,z,.56],[x+.12,y,z,.56],[x+i*.05,h,z+.053,1.32]]);
  }
}

function gardenWall(q,side) {
  // The tapered retaining wall wraps a small planted bank outside the
  // portal. The return fills the gap between the foreground and roof.
  const rand=seeded(side>0?1987:1991);
  const line=[[12.71,3.24,.81],[14.47,3.16,1.31],[17.12,2.91,3.05],
    [20.16,2.59,5.58],[23.12,2.11,7.78],[28.88,1.68,8.79]];
  const point=(i,h,y,z,gain=1)=>{
    const [x,t,d]=line[i];
    return [x*side,h*t+y,z*d,gain];
  };
  for(let i=1;i<line.length;i++) {
    const strip=(tint,u,v)=>q.face(tint,[point(i-1,...u),point(i,...u),point(i,...v),point(i-1,...v)]);
    strip(0xa4aa8a,[0,-2,1,.32],[1,-.18,1]);
    strip(0xc8c7a1,[1,-.18,1],[1,0,1]);
    strip(0xe0d8b0,[1,0,1],[1,0,.92]);
    strip(0x738644,[1,0,.92],[1,1.46,0,.6]);
    const [x,t,d]=line[i];
    q.ellipsoid(0x6c864a,side*(x-1.3),t+.61,d*.46,1.79,.76,1.04,7,3,.11);
    flowers(q.at(side*(x-.69),t+.23,d*.72),rand,0x8272ba,.97,.98);
  }
}

function walls(shell,fittings,sign) {
  const north=sign>0,b=frame(shell,sign),q=frame(fittings,sign),height=ledge(north);
  const face=north?0xc7cdb1:0xdbc9ae, shoulder=north?0x9fa98c:0xa58d72;
  const coping=north?0xa9af8c:0xd8c2a1;
  b.box(face,0,-.57,.026,.423,height+.58,.152,cream,.42);
  b.box(0xaca987,0,-.41,.155,.361,3.37,.59,cream,.34);
  hazard(q.at(0,0,.479),.321,.58);
  for(const side of [-1,1]) {
    b.box(face,side*12.3,-1,-.31,2.302,height+1,.62,coping,.48);
    b.box(shoulder,side*26.98,-1,-1.41,27.17,height+1,2.24,coping,.41);
    b.box(coping,side*13.54,-1,.015,.431,height+1,.81,cream,.43);
    if(north) {
      // Pale service panels and a vertical drain on the taller headwall.
      q.box(0x718472,side*13.06,-.32,.012,.159,height+.21,.29);
      q.box(0xaab59e,side*13.06,-.32,.134,.093,height+.21,.113);
      for(let i=0;i<4;i++) {
        const x=side*(16.61+i*6);
        q.box(0xb6b999,x,1.16,-.232,5.88,8.94,.197,true,.63);
        q.box(0x89947e,x,10.06,-.18,5.9,.106,.26);
      }
      gardenWall(q,side);
    } else {
      for(let j=0;j<4;j++)q.box(0x8b735e,side*25.02,1.43+1.99*j,-.315,22.89,.114,.39);
    }
    hazard(q.at(side*11.52,0,.976),.413,.64);
  }
  b.box(coping,0,height-.22,-.56,81.18,.39,1.63,cream,.67);
}

// A second surface over the road reconnects the two slopes. The elevation
// survey itself stays low enough for the cars to continue underneath.
function overburden(sign,u,d,ground) {
  const north=sign>0, height=ledge(north);
  const rim=1-smooth(39,56,Math.abs(u));
  const crest=smooth(0,42,d);
  const top=roadY(sign*(start+d))+height+.083+.23*Math.min(d,44)
    +crest*((north?11:4)+2.84*Math.cos(.087*u+.037*d)+1.4*Math.sin(.147*u+.051*d));
  return mix(ground-1.75,top,rim*(1-smooth(44,91,d)));
}

// Keep the top surface independent of the road plane. The shared terrain
// material picks up the same moss, overcast tint and canopy occlusion.
function hillside(terrain) {
  const xyz=[],rgb=[],triangles=[],faces=[];
  const color=new THREE.Color(),meadow=new THREE.Color(0x95a860),summer=new THREE.Color(0xc0ac66);
  const sage=new THREE.Color(0x537d63),ridge=new THREE.Color(0x547978);
  function vertex([x,y,z]) {
    const i=xyz.length/3;
    xyz.push(x,y,z);
    const n=.43+.21*Math.sin(x*.009+z*.014)+.17*Math.sin(x*.021-z*.006+y*.021)
      +.093*Math.cos(x*.051+z*.031);
    color.copy(sage).lerp(meadow,smooth(.18,.81,n));
    if(z<0)color.lerp(summer,smooth(.63,1,n));
    color.lerp(ridge,.19).toArray(rgb,3*i);
    return i;
  }
  function face(i,j,k) {
    const a=3*i,b=3*j,c=3*k,x=xyz[a],z=xyz[a+2];
    const ux=xyz[b]-x,uz=xyz[b+2]-z,vx=xyz[c]-x,vz=xyz[c+2]-z;
    const r=1/(ux*vz-uz*vx);
    if(r<0)triangles.push(i,j,k);else triangles.push(i,k,j);
    faces.push({x,z,loX:x+Math.min(0,ux,vx),hiX:x+Math.max(0,ux,vx),
      loZ:z+Math.min(0,uz,vz),hiZ:z+Math.max(0,uz,vz),
      ax:vz*r,az:-vx*r,bx:-uz*r,bz:ux*r,
      y:xyz[a+1],dyA:xyz[b+1]-xyz[a+1],dyB:xyz[c+1]-xyz[a+1]});
  }
  function mesh(group) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    g.setIndex(triangles);
    g.computeVertexNormals();
    const m=new THREE.Mesh(g,terrain.mesh.material);
    m.name='Presidio and Marin · tunnel gardens';
    group.add(m);
    return m;
  }
  function heightAt(x,z,base) {
    if(Math.abs(x)>458||Math.abs(z)<2140||Math.abs(z)>2304)return base;
    for(const f of faces) {
      if(x<f.loX||x>f.hiX||z<f.loZ||z>f.hiZ)continue;
      const u=x-f.x,v=z-f.z;
      const a=f.ax*u+f.az*v,b=f.bx*u+f.bz*v;
      if(a>=0&&b>=0&&a+b<=1)return Math.max(base,f.y+f.dyA*a+f.dyB*b);
    }
    return base;
  }
  return {vertex,face,mesh,heightAt};
}

function hill(grass,q,land,terrain,sign) {
  const rand=seeded(sign===1?1953:2015);
  const ground=(u,d)=>{
    const [x,,z]=position(sign,u,0,d);
    return [x,overburden(sign,u,d,terrain.heightAt(x,z)),z];
  };
  let previous;
  for(const d of [.22,2,5,9,14,20,27,34,41,49,56,62,68,74,81,88,94]) {
    const row=[];
    for(let j=-14;j<=14;j++)row.push(grass.vertex(ground(j*4,d)));
    if(previous)for(let i=1;i<row.length;i++) {
      grass.face(previous[i-1],previous[i],row[i]);
      grass.face(previous[i-1],row[i],row[i-1]);
    }
    previous=row;
  }
  for(let k=0;k<74;k++) {
    const u=(rand()-.5)*66, d=3+rand()*32;
    const [x,y,z]=ground(u,d);
    const w=.89+rand()*Math.min(d*.32,4.15);
    const hue=leaves[Math.floor(rand()*leaves.length)];
    const h=w*(.47+.29*rand());
    land.canopies.push([x,y+.17*h,z,w,h,w*.76,6.28*rand(),hue,(rand()-.5)*.4]);
    // The occlusion atlas is addressed in plan view, including the
    // covered roadway in the height survey beneath the new surface.
    land.shadows.push([x,terrain.heightAt(x,z)+.36*h,z,w*.86,h*.73,w*.79]);
  }
  for(const side of [-1,1]) {
    const tints=sign>0 ? [0x7968aa,0x8a80ba,0x957db3] : [0xe1ae42,0xcc8536,0xe3ad43];
    const bloom=seeded(549+side);
    for(let j=0;j<17;j++) {
      const u=side*(2+rand()*24),d=.9+rand()*2.6,[x,y,z]=ground(u,d);
      const h=.44+rand()*.52,w=.51+rand()*.63;
      flowers(q.at(x,y,z),bloom,tints[j%3],w,h);
    }
    for(let i=0;i<37;i++) {
      const d=-5-rand()*128,u=side*(14.72+rand()*15.9);
      const [x,,z]=position(sign,u,0,d);
      const r=Math.min(.78*(Math.abs(u)-12.84),1.1+rand()*3.31);
      land.groves.push([x,z,r]);
    }
    for(const d of [-43,-127,-205]) {
      const [x,,z]=position(sign,side*(25+12*rand()),0,d+17*rand());
      land.trees.push([x,z,11+9*rand()]);
    }
  }
}

export function portals(group,terrain,culling) {
  const grass=hillside(terrain);
  const land={rocks:[],groves:[],canopies:[],trees:[],foam:[],shadows:[],heightAt:grass.heightAt};
  for(const sign of [-1,1]) {
    const shell=new BayForms(),fine=new BayForms();
    const name=sign>0?'Rainbow portal · Marin':'Presidio Parkway portal';
    for(const side of [-1,1])mouth(shell,fine,sign,side);
    walls(shell,fine,sign);
    hill(grass,fine,land,terrain,sign);
    culling.distant(shell.mesh(group,name,false,true));
    culling.distant(fine.mesh(group,name+' · amber lights and hillside',false,true),510);
  }
  culling.tiles(grass.mesh(group),97);
  return land;
}
