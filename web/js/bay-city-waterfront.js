// Only the nearest strip of the Marina and the public waterfront are
// built at street scale. Keep recognizable roof lines over the bay.
import { EMBARCADERO } from './bay-terrain.js';
import { HOUSE, WAREHOUSE, LIMESTONE } from './bay-city-forms.js';
import { parked } from './bay-ground.js';
import { seeded } from './road.js';
import * as THREE from 'three';

const copper=0x788b82, ochre=0xbe8866, cream=0xf0d7b2, blue=0x456878;
const iron=0x3f4650,slate=0x756358,brick=0xab5135;
const houses=[0xe8c59d,0xb88173,0x949f9a,0xe6d8c2,0xb49687,0x91b3a1,0xdbac84];

// Two short drives lead to the garden entrances. Carry the outer bank
// down through the turf on both sides, including at the curved margins.
function drive(b,q,street,points) {
  const path=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,street,z)));
  const count=Math.ceil(path.getLength()/9);
  let previous;
  for(let i=0;i<=count;i++) {
    const t=i/count,p=path.getPoint(t),v=path.getTangent(t);
    const at=(r,y)=>[p.x+r*v.z,street+y,p.z-r*v.x];
    const row=[at(-7.57,-1),at(-6.93,.14),at(-5.36,.14),at(-5.35,0),
      at(5.35,0),at(5.36,.14),at(6.93,.14),at(7.57,-1)];
    if(previous)for(let j=0;j<7;j++) {
      b.face(j===3 ? 0x797776 : 0xbda78e,[previous[j],row[j],row[j+1],previous[j+1]]);
    }
    previous=row;
  }
  const {x,z}=path.getPoint(1);
  b.tube(0x716659,x,street-1,z,11.4,1.061,11.4,16,.51,0x797776);
  b.tube(0xb39e84,x,street+.05,z,5.12,.34,5.09,16,.61,0x8b964e);
  q.ellipsoid(0x627d42,x,street+.57,z,4.62,1.11,4.36,7,3,.06);
}

// A low row of bay windows faces the park across the lagoon.
export function marinaHouses(b,q,terrain) {
  const rand=seeded(1924);
  const west=-Math.PI/2;
  const street=terrain.heightAt(1860,2070)+.36;
  b.box(0x706e6e,1862.9,-1,2081,12.1,street+1,286.7,0x797776);
  b.box(0xb4a48f,1854.98,-1,2081,3.74,street+1.22,265.3,0xc5b199);
  b.box(0x706e6e,1905.8,-1,2081,9.2,street+1,286.7,0x797776);
  drive(b,q,street,[[1856.85,1943],[1828,1943],[1765,1953],[1681,1965],[1637,1975],[1604,1991]]);
  drive(b,q,street,[[1856.85,2219],[1831,2219],[1806,2219],[1772,2219]]);
  // Cross streets between the rows. The inbound stripes sit just off
  // the curb, independent of the slope beneath the buildings.
  for(const z of [1943,2035,2127,2219]) {
    b.box(0x706e6e,1885.075,-1,z,32.25,street+1,10.7,0x797776);
    for(let i=-3;i<=3;i++) q.box(0xbdb397,1863+i*1.37,street,z+6.8,.72,.052,2.53);
  }
  for(let row=0;row<3;row++) {
    const start=1951+92*row;
    const x=1883;
    const pavement=street+.22;
    const base=b.at(x,pavement,start,west),trim=q.at(x,pavement,start,west);
    base.box(0xa8a090,37.5,-2.47,10.63,81,2.47,6.88,0xc5b199);
    base.box(0xa8a090,37.5,-2.47,-13.13,81,2.47,10,0xc5b199);
    for(let i=0;i<7;i++) {
      const w=10.7,u=i*10.9+3;
      const tint=houses[(i+row*5)%houses.length];
      const h=7.37+3.27*Math.floor(rand()*3);
      const block=base.facades(HOUSE,u,0,0);
      block.box(tint,0,-2.7,0,w,h+2.7,18.64,0xaa9d8c,.58);
      const face=trim.at(u,0,0);
      const trimColor=i%2?0xf5e7ce:0xe4cbab;
      face.box(trimColor,0,h-.41,0,w,.73,19.49,0xaf9c8f);
      face.box(0x806855,0,.08,9.42,w-.21,.88,.49);
      face.box(0x6d5447,3.81,.06,9.36,1.48,2.96,.27);
      face.box(trimColor,3.81,2.84,9.57,1.88,.34,.62);
      if(i%4===0) {
        face.roof(brick,0,h+.33,0,w+.74,2.21,19.86,.93);
      } else {
        face.box(0x947965,1.44,h+.34,-3.72,2.35,.86,3.69);
      }
      for(const k of (i%3===1?[-3,1.1]:[-1.42])) {
        face.facades(HOUSE).box(tint,k,2.95,9.97,3.88,h-3.27,1.78);
        face.box(trimColor,k,h-.68,10.01,4.09,.38,1.99);
        face.box(trimColor,k,3.06,10.01,4.09,.33,1.99);
      }
      if(i%3===1) {
        const car=trim.at(u,-.204,16.87,Math.PI/2);
        parked(car,[0xd98654,0xa9c0b9,0xdbddcf,0x4b6875][(i+row)%4]);
        car.face(0x554f49,[[-1,-.003,-2.1],[-1,-.003,2.1],[1,-.003,2.1],[1,-.003,-2.1]]);
      }
    }
  }
}

function deck(b,from,to,width,h=3.34) {
  const [x,z]=from,dx=to[0]-x,dz=to[1]-z;
  const d=Math.hypot(dx,dz);
  const p=b.at(x,h,z,Math.atan2(dx,dz));
  p.box(0x7b6759,0,-h-1,d/2,width,h+1,d,0xb69676,.36);
  return {p,d};
}

function sheds(b,q) {
  // Concrete apron along the Embarcadero. The long sheds extend in the
  // surveyed direction of each pier and share a deck with the shoreline.
  for(let i=2;i<EMBARCADERO.length;i++) {
    const from=EMBARCADERO[i-1],to=EMBARCADERO[i];
    const {p,d}=deck(b,from,to,37,3.38);
    p.box(0x8b8175,0,0,d/2,22,.23,d+3);
  }
  const piers=[
    [[3082,1652],[2901,1343],45,0xb96047,0xdeb389],
    [[3446,1919],[3449,1597],39,0x718087,0x9c9c91],
    [[3484,1974],[3544,1738],29,0xc17754,0xdab691],
    [[3542,2068],[3602,1861],34,0x9c7863,0xe1c9a5],
    [[3572,2157],[3668,1928],46,0x799398,0xd5bb9b],
    [[3636,2338],[3760,2268],26,0xc77951,0xe3bd94],
    [[3678,2374],[3783,2326],31,0xad6350,0xcaa083],
    [[3694,2404],[3808,2352],24,0xae8062,0xe8ca92],
    [[3720,2428],[3837,2387],24,0x807074,0xc1a580],
    [[3751,2465],[3865,2422],26,0x82756e,0xd0b38e],
    [[3795,2520],[3903,2469],6,null,null]
  ];
  for(const [from,to,width,roof,tint] of piers) {
    const {p,d}=deck(b,from,to,width);
    if(!roof)continue;
    const w=width*.78,h=width*.26+3.6,l=d-56;
    const block=p.facades(WAREHOUSE,0,0,d*.5+3);
    block.box(tint,0,-.12,0,w,h+.12,l);
    p.at(0,h,d*.5+3,Math.PI/2).roof(roof,0,0,0,l+2.32,w*.176,w+1.67,.97);
    p.box(blue,0,.12,(d+l)*.5+3,w*.57,h*.71,.65);
    const frame=q.at(...p.frame.elements.slice(12,15),Math.atan2(to[0]-from[0],to[1]-from[1]));
    for(const side of [-1,1]) {
      frame.box(cream,w*.51*side,h-.45,d*.5+3,.81,.47,l+1.45);
      for(let i=0;i<6;i++) frame.box(cream,w*.51*side,.24,d*.5+3+l*(i-2.5)/5.6,.86,h-.77,1.06);
    }
  }
}

// Short gables and the marina mark Pier 39. The playing bridge is more
// than three kilometres away so each moored launch uses a single hull.
function wharf(b) {
  const {p}=deck(b,[3289,1737],[3268,1442],41);
  const rand=seeded(1939);
  for(let i=0;i<11;i++) for(const side of [-1,1]) {
    const h=6.5+Math.floor(rand()*3)*2.8,w=12+rand()*3.23;
    const tint=houses[Math.floor(rand()*houses.length)];
    const building=p.at(10.4*side,0,27+23.4*i);
    building.facades(HOUSE).box(tint,0,-.18,0,w,h+.18,20.93);
    building.roof(i%3===0?slate:brick,0,h,0,w+1.26,3.09,21.45,.54);
  }
  deck(b,[3214,1639],[3188,1501],4,1.9);
  deck(b,[3188,1501],[3267,1439],5,1.91);
  deck(b,[3267,1439],[3382,1463],5,1.91);
  deck(b,[3382,1463],[3402,1724],4,1.9);
  for(let i=0;i<7;i++) {
    const z=1484+31*i,x=3299+2.56*i;
    deck(b,[x,z],[x+73,z+12],3.68,1.24);
    for(let j=0;j<4;j++) {
      if(rand()<.2)continue;
      const dock=b.at(x+j*16+9,0,z+9+j*2.68,.14);
      dock.box(0xf6ebcd,0,-.74,0,4.87,2.58,12.87,0xd5b184);
      dock.box(blue,0,1.81,.44,3.38,1.21,6.32,cream);
      if(j%2===0)dock.box(cream,0,2.97,0,.33,14,.33);
    }
  }
  // A tall-masted museum ship beside the curving municipal pier.
  const ship=b.at(2862,0,1553,.76);
  const outline=[[-46,0],[-36,-6.83],[25,-7.64],[45,-4.81],[46,4.81],[25,7.64],[-36,6.83]];
  const ring=(y,gain=1)=>outline.map(([x,z])=>[x,y,z,gain]);
  ship.loft(iron,ring(-2,.38),ring(6.7),ochre);
  ship.loft(cream,ring(6.7),ring(7.13),ochre);
  ship.box(cream,26,7,0,19,4.38,12,slate);
  for(let i=-1;i<=1;i++) {
    const x=24*i,h=46-6*Math.abs(i);
    ship.tube(ochre,x,7.08,0,.82,h,.41,4);
    for(let j=0;j<3;j++)ship.box(slate,x,7+h*.43+h*.19*j,0,.78,.74,22-3.44*j);
    ship.rod(iron,[x,6.99+h,0],[i===-1?-48:x-24,7.,1],.205,.15,3);
  }
}

function ferryBuilding(b,q) {
  const s=b.at(3908,3.8,2653,-.762);
  s.box(0x816d5e,0,-5.36,0,166,5.36,62,0xc6b798,.37);
  s.facades(LIMESTONE).box(cream,0,0,0,159,17.56,31);
  s.roof(copper,0,17.51,0,163,5.47,33,.89);
  s.facades(WAREHOUSE).box(cream,0,13,-7,18.84,39.81,18.84);
  s.box(ochre,0,52.78,-7,21.01,1.77,21.1);
  s.box(cream,0,54.48,-7,19.47,17.18,19.47);
  s.box(0x886f5c,0,71.62,-7,20.32,1.52,20.47);
  s.box(copper,0,73.12,-7,16.4,7.11,16.4);
  s.roof(copper,0,80.12,-7,18.1,14.16,18.1,0);
  const clock=q.at(3908,3.8,2653,-.762).at(0,0,-7);
  for(let i=0;i<4;i++) {
    const dial=clock.at(0,62.87,0,i*Math.PI*.5).at(0,0,9.9,0,Math.PI/2);
    dial.tube(iron,0,0,0,5.78,.71,5.78,14,1,cream);
    dial.box(iron,0,.71,1.88,.42,.22,4.1);
    dial.box(iron,1.34,.71,0,2.94,.22,.42);
  }
}

export function waterfront(b,q) {
  sheds(b,q);
  wharf(b);
  ferryBuilding(b,q);
}
