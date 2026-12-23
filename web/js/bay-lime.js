// Lime Point lies on a narrow shelf immediately east of the Marin tower.
// Follow the shore northward along the old service road to Horseshoe Cove.
import * as THREE from 'three';
import { seeded } from './road.js';
import { BayForms, TAU } from './bay-forms.js';

const access=[[38,-672],[38,-688],[40,-701],[42,-727],[41,-744],[36,-757],
  [30,-774],[29,-803],[31,-849],[32,-866],[29,-891],[29,-907],[37,-920],
  [45,-938],[42,-955],[44,-985],[47,-1032],[42,-1060],[35,-1077],[30,-1090],
  [27,-1112],[24,-1141],[29,-1162],[48,-1197],[72,-1226],[89,-1254],[101,-1270],
  [124,-1280],[158,-1288],[179,-1293],[196,-1315],[198,-1360],[198,-1428],[194,-1501]];

export function shorePath(terrain) {
  const line=new THREE.CatmullRomCurve3(access.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const raw=line.getSpacedPoints(178), route=[];
  for(let i=0;i<raw.length;i++) {
    const {x,z}=raw[i], prev=raw[Math.max(0,i-1)], next=raw[Math.min(raw.length-1,i+1)];
    const len=Math.hypot(prev.z-next.z,prev.x-next.x);
    const dx=(prev.z-next.z)/len, dz=(next.x-prev.x)/len;
    const y=Math.max(3.61,.26+terrain.heightAt(x-dx*1.92,z-dz*1.92),.21+terrain.heightAt(x,z));
    route.push({x,y,z,dx,dz});
  }
  // Preserve a gentle grade over small ledges in the survey.
  for (let i=1;i<route.length;i++)route[i].y=Math.max(route[i].y,route[i-1].y-.55);
  for (let i=route.length-2;i>=0;i--)route[i].y=Math.max(route[i].y,route[i+1].y-.55);
  return route;
}

const baseStone=0x877263, plaster=0xe7d6b7, trim=0xc5ab90, roof=0xae543c;
const iron=0x4a4344, basalt=0x655958, quarry=0xae866e, bayGlass=0x2a4147;

function station(outer,detail) {
  const b=outer.at(38,3.04,-663,-.16), q=detail.at(38,3.04,-663,-.16);
  b.box(0xb1957c,0,-4.4,-.86,16.2,4.95,23.7,0xbaa88f,.32);
  b.box(0xdac7ad,.11,-.21,.08,10.79,1.54,18.43);
  b.box(plaster,0,.51,0,10.1,6.64,17.74,0x664638,.51);
  b.at(0,0,0,Math.PI/2).roof(roof,0,7.18,0,18.67,2.54,11.34,1);
  for(const sign of [-1,1]) {
    const end=b.at(0,0,8.9*sign,sign>0 ? 0 : Math.PI);
    end.face(plaster,[[-5.061,7.067,.022],[5.061,7.067,.022],[0,9.65,.022]]);
    end.box(0xc2aa91,0,.42,.043,10.21,.56,.35);
    for(const side of [-1,1]) {
      end.box(trim,side*4.76,.86,.036,.63,6.31,.285);
      end.rod(0x603f34,[0,9.56,.392],[side*5.57,7.109,.392],.118);
      end.box(0x9c755d,side*2.68,2.37,.044,1.94,3.62,.29);
      end.box(bayGlass,side*2.68,2.49,.199,1.61,3.29,.16);
    }
    end.box(0x8d6d58,0,.58,.032,2.26,3.68,.41);
    end.box(0x694c41,0,.57,.226,1.96,3.35,.22);
    end.box(iron,0,6.19,.037,1.07,.78,.31);
    const face=b.at(5.13*sign,0,0,sign*Math.PI/2);
    face.box(sign>0 ? 0xb98165 : 0xa16a55,0,1.31,.028,17.46,5.45,.196);
    face.box(0x784d40,0,6.66,.052,18.32,.58,.414);
    for(let i=-2;i<=2;i++) {
      const x=i*3.31;
      face.box(0x925941,x,1.91,.103,1.84,4.23,.18);
      face.box(0x392f31,x,2.03,.181,1.49,3.95,.12);
      face.box(0xc79a71,x,1.86,.201,1.95,.171,.31);
      face.box(trim,x,5.92,.201,1.91,.25,.33);
    }
  }
  // Small machinery room and its molded cornice.
  b.box(0xdcc4a5,-6.51,.32,-2.18,5.44,7.61,10.73,0x7b6356,.62);
  b.box(trim,-6.51,7.63,-2.18,5.92,.419,11.07,0xd5c8ae);
  b.box(plaster,-6.51,8,-2.39,4.7,1.2,7.26);
  b.box(0xad947f,-6.51,9.19,-2.39,5.19,.214,7.65);
  // Signal and access ladder at the far gable.
  q.box(iron,.38,3.63,10.04,2.92,.27,2.14,true,.6,true);
  for(const side of [-1,1]) {
    q.tube(iron,.58+.38*side,3.69,9.61,.052,7.98,.052,5);
    q.rod(iron,[.38+side*1.28,3.71,9.2],[.38+side*1.28,3.71,11.04],.067);
    q.rod(iron,[.38+side*1.28,4.81,9.2],[.38+side*1.28,4.81,11.04],.052);
    q.tube(iron,.38+side*1.28,3.68,11.03,.066,1.14,.066,5);
  }
  for(let i=0;i<19;i++) q.box(iron,.58,3.82+i*.39,9.61,.79,.067,.071);
  q.rod(iron,[-.93,4.81,11.05],[1.69,4.81,11.05],.065);
  q.box(iron,.58,10.01,9.61,1.96,.23,1.79,true,.63,true);
  q.tube(iron,.58,10.23,9.61,.49,.41,.47);
  q.tube(0xffefac,.58,10.62,9.61,.372,.63,.367);
  q.tube(iron,.58,11.24,9.61,.48,.286,.12);
  for(const side of [-1,1]) {
    const horn=q.at(.52+side*.44,4.56,10.51,0,Math.PI/2);
    horn.tube(0x7a6658,0,-.29,0,.126,.73,.279);
    horn.tube(iron,0,.433,0,.249,.035);
  }
  q.tube(iron,-.36,9.61,2,.038,4.27,.029,5);
  q.box(0x906d59,0,.19,-10.15,3.61,.42,2.86);
}

function stone(root,x,z,w,h,d,angle,rand,tint,crest) {
  // Dark band at the tide mark, then a raked, fractured top.
  const b=root.at(x,0,z,angle);
  const outline=[];
  for(let i=0;i<8;i++) {
    const a=i*TAU/8, r=.79+.34*rand();
    outline.push([Math.cos(a)*w*r,Math.sin(a)*d*r,.77+.27*rand()]);
  }
  const ring=(y,r,falloff=1) => outline.map(([px,pz,lift]) =>
    [px*r+y*.17,y*lift,pz*r-y*.084,falloff]);
  const foot=ring(-1.63,1.31,.47);
  const wash=ring(.16*h+.21,1.02,.69);
  const cut=ring(.69*h,.88,.91);
  const peak=ring(h,.52);
  b.loft(0x4b4648,foot,wash,false);
  b.loft(tint,wash,cut,false);
  b.loft(crest,cut,peak,crest);
}

function skerries(b,foam,rocks,rand) {
  // Pull individual blocks from the two-cell island in the DEM so that
  // this near piece of coast reads as stone in the Vista Point photograph.
  stone(b,104,-1043,8.3,10.64,10.9,.5,rand,0x786059,quarry);
  stone(b,99,-1034,5.2,7.69,7.2,.33,rand,0x76605a,0x9e8167);
  stone(b,110,-1038,7.2,6.17,6.9,.81,rand,0x6d5751,0x937564);
  stone(b,103,-1050,6.4,6.76,7.72,.41,rand,0x675454,0xb19378);
  stone(b,111,-1048,6.4,5.34,6.1,.28,rand,basalt,0x907665);
  for(let j=0;j<2;j++) {
    const c=j===0 ? [105,-1041,12.7,15.2] : [40,-659,15.5,18.4];
    const shoreline=[];
    for(let i=0;i<25;i++) {
      const a=i*TAU/24, u=Math.cos(a),v=Math.sin(a);
      const x=c[0]+c[2]*u, z=c[1]+c[3]*v;
      shoreline.push([x,z,u*8.7,v*8.7]);
      if(i===24)continue;
      const depth=1.48+rand()*1.71;
      rocks.push([x,-.29,z,depth,1.04+rand()*1.63,depth*.82,rand()*TAU,
        rand()<.35 ? 0x685352 : 0x84685c,(rand()-.5)*.84]);
    }
    foam.push(shoreline);
  }
  for(let i=0;i<14;i++) {
    const a=(i-2.4)*Math.PI/11;
    const x=38+Math.cos(a)*11.2, z=-663+Math.sin(a)*11.37;
    stone(b,x,z,2.81+rand()*1.88,2.09+rand()*2.29,3.2+rand(),a,rand,
      rand()>.5 ? 0x79584d : 0x645252,rand()>.6 ? 0xa98265 : 0x866650);
  }
}

function causeway(b,q,terrain,rocks,foam,rand) {
  const road=shorePath(terrain);
  let prev,prevPost;
  const fringe=[];
  for(let i=0;i<road.length;i++) {
    const {x,y,z,dx,dz}=road[i];
    const point=(u,h,gain=1)=>[x+dx*u,h,z+dz*u,gain];
    const west=point(-1.97,y),east=point(1.97,y);
    const rail=point(1.91,y+1.04);
    if(prev) {
      b.face(0xafa084,[prev.west,prev.east,east,west]);
      b.face(baseStone,[prev.east,prev.low,point(2.35,-1.37,.28),east]);
      b.face(0x7f6d5e,[prev.heel,prev.west,west,point(-1.96,-1.13,.28)]);
      b.face(0xdbbd8a,[prev.brink,prev.east,east,point(1.65,y+.046)]);
      if(i%7<5) {
        q.tube(iron,rail[0],y-.18,rail[2],.075,1.26,.075,4);
        if(prevPost)q.rod(iron,prevPost,rail,.057,.057,4);
        prevPost=rail;
      } else prevPost=null;
    }
    prev={west,east,heel:point(-1.96,-1.13,.28),brink:point(1.65,y+.046),low:point(2.35,-1.37,.28)};
    if(i<5)continue;
    let offset=3.34;
    while(offset<21 && terrain.heightAt(x+dx*offset,z+dz*offset)>.19) offset+=1.16;
    const u=x+dx*offset,v=z+dz*offset;
    const vein=0.5+.5*Math.sin(i*.49);
    const width=1.18+1.57*rand()+vein;
    const shard=Math.atan2(dx,dz)+.37*(rand()-.5);
    const dark=[0x654e4d,0x6d5a55,0x82635a,0x73584b,0x806556];
    const tint=dark[(rand()*dark.length)|0];
    rocks.push([u,-.26,v,width,.95+rand()*1.63,width*.772,shard,tint,(rand()-.5)*.79]);
    if(rand()<.52)rocks.push([u+dx*1.91,-.14,v+dz*1.91,width*.68,.49+rand()*1.01,width*.52,shard-.5,basalt]);
    if(offset>6.8 && rand()<.76) {
      const r=2.14+rand();
      rocks.push([x+dx*4.91,.94,z+dz*4.91,r,1.41,r*.73,shard,tint,.25]);
    }
    fringe.push([u+.58*dx,v+.58*dz,dx*(7.1+2.89*vein),dz*(7.1+2.89*vein)]);
  }
  foam.push(fringe);
}

export function limePoint(group,terrain,culling) {
  const body=new BayForms(), detail=new BayForms();
  const rocks=[],foam=[],rand=seeded(1883);
  station(body,detail);
  skerries(body,foam,rocks,rand);
  causeway(body,detail,terrain,rocks,foam,rand);
  culling.tiles(body.mesh(group,'Lime Point · fog station and coastal road'),94);
  const near=detail.mesh(group,'Lime Point · signal platform and rail',false,true);
  culling.tiles(near,45,479);
  return {rocks,foam};
}
