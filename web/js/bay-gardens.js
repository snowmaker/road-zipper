// The grounds beside the Palace lagoon. The approaches, lawns and walks
// share the same shadow map as the colonnades.
import * as THREE from 'three';
import { seeded } from './road.js';

const stone=0xd1b894, edge=0xae937a, evergreen=0x487250;
const iron=0x3b4842, teak=0x9e6641, peach=0xdb8564;

function walk(g,points,width,y=.036) {
  const arc=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const n=Math.max(2,Math.ceil(arc.getLength()/5));
  let previous;
  for(let i=0;i<=n;i++) {
    const p=arc.getPoint(i/n),t=arc.getTangent(i/n);
    const at=(r,h)=>[p.x+t.z*r,h,p.z-t.x*r];
    const w=width*.5;
    const row=[at(-w-.7,-.58),at(-w,y),at(w,y),at(w+.7,-.58)];
    if(previous) for(let j=0;j<3;j++) {
      g.face(j===1 ? stone : edge,[previous[j],row[j],row[j+1],previous[j+1]]);
    }
    previous=row;
  }
}

function bench(b,g,x,z,yaw) {
  const q=b.at(x,0,z,yaw);
  q.box(teak,0,.29,0,2.84,.19,.74);
  q.box(teak,0,.57,-.31,2.84,.49,.19);
  for(const side of [-1,1]) q.box(iron,side*1.09,-.4,0,.17,.84,.62);
  g.at(x,0,z,yaw).shadow(0,0,2.98,.91,1.03,.78,.29);
}

function lamp(b,g,x,z) {
  const q=b.at(x,0,z);
  q.tube(iron,0,-.39,0,.19,3.91,.085,5);
  q.tube(iron,0,3.44,0,.11,.39,.38,6);
  q.ellipsoid(0xffefce,0,4.02,0,.319,.437,.319,6,3);
  q.tube(iron,0,4.29,0,.39,.32,.057,6);
  g.shadow(x,z,.44,.44,4.17,.64,.34);
}

// A pair of swans, just visible against the darker patch of water by
// the west bank. Thin broken highlights mark each bird's wake.
function swan(b,x,z,yaw) {
  const q=b.at(x,-.159,z,yaw),white=0xfff3df;
  q.ellipsoid(white,0,.14,0,.84,.39,.459,7,3);
  q.ellipsoid(white,-.2,.34,-.21,.68,.34,.286,6,3);
  q.ellipsoid(white,-.2,.34,.21,.68,.34,.286,6,3);
  q.rod(white,[.5,.26,0],[.416,.97,0],.23,.134);
  q.rod(white,[.416,.96,0],[.67,1.25,0],.14,.138);
  q.ellipsoid(white,.738,1.22,0,.218,.16,.16,6,3);
  q.rod(0xe36d26,[.86,1.21,0],[1.154,1.11,0],.11,.038);
  for(const side of [-1,1]) {
    const points=[[.35,.013,.4*side],[-.49,.013,.568*side],[-1.8,.013,1.02*side],[-.52,.013,.704*side]];
    q.face(0x97b9ac,side<0 ? points.reverse() : points);
  }
}

// Separate pockets of pink and yellow among the low green borders. The
// shaded base sits below the turf all the way out to the garden gates.
function hedge(b,g,rand,x,z,yaw,length) {
  const q=b.at(x,0,z,yaw);
  const tint=rand()>.42 ? peach : 0xeab65c;
  q.ellipsoid(evergreen,0,-.24,0,length*.58,1.81,1.97,8,3,.062);
  g.at(x,0,z,yaw).shadow(0,0,length,2.48,1.47,.65,.93);
  for(let i=-2;i<=2;i++) {
    const u=i*length*.186;
    q.ellipsoid(tint,u,1.08-i*i*.125,-.85+rand()*.57,.65+rand()*.44,.38+rand()*.31,.77,5,2,.06);
  }
}

export function gardens(q,g,add) {
  const rand=seeded(1915);
  walk(g,[[-60,0],[-42,0],[-24,0]],11.8);
  for(const end of [-1,1]) {
    const strip=points=>points.map(([x,z])=>[x,z*end]);
    walk(g,strip([[-48,107],[-36,111],[-17,104],[-1,97],[8,89],[18,88]]),5.46);
    walk(g,strip([[-43,0],[-38,23],[-29,53],[-13,79],[-6,95]]),4.36,.06);
    walk(g,strip([[-18,103],[-5,111],[15,113],[37,107],[47,97]]),3.88,.073);
    bench(q,g,-16,end*100,.53*end);
    lamp(q,g,-2,end*100);
    lamp(q,g,-32,end*56);
    lamp(q,g,8,end*95);
    lamp(q,g,-41,end*26);
  }
  walk(g,[[92,61],[103,59],[116,56]],3.31);
  walk(g,[[98,0],[112,-6],[123,-24]],3.89);
  walk(g,[[80,-69],[104,-71],[128,-78]],3.41);
  bench(q,g,100,41,-1.75);
  bench(q,g,94,-48,-1.3);
  bench(q,g,60,-95,-.56);
  lamp(q,g,94,28);
  lamp(q,g,89,-52);
  lamp(q,g,56,-101);

  for(const [x,z,yaw,len] of [[-17,-90,-.34,12],[3,-102,.067,13],[-36,-49,-1.17,12],
    [-25,34,-1.36,14],[20,103,.12,9],[99,13,-1.04,10],[85,-60,-.21,9],
    [101,-38,-1.19,9],[47,-105,.46,14]])hedge(q,g,rand,x,z,yaw,len);

  for(const [x,z,h] of [[-25,-111,15],[-20,-83,16],[-30,-67,16],[-25,89,13],
    [12,106,14],[98,76,15],[110,39,17],[105,8,12],[109,-42,15],[94,-75,13],
    [72,-110,15],[24,-106,15],[-22,-95,11],[-39,45,11]])add(x,z,h,true);
  for(const [x,z] of [[-36,-79],[-18,-84],[-23,-72],[-28,-29],[-9,-87],[7,-105],
    [37,-111],[87,-96],[107,-56],[110,-29],[110,23],[98,74],[9,97],[-12,85],[-30,39]]) {
    for(let i=0;i<3;i++)add(x+(rand()-.5)*6,z+(rand()-.5)*6,1.61+rand()*2.44);
  }
  swan(q,42,-28,-.35);
  swan(q,47,-23,.63);
}
