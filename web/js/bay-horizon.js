// Shapes on the eastern horizon. Their distance and horizontal spans are
// compressed to sit behind Alcatraz without competing with the Golden Gate.
import { seeded } from './road.js';
import { BayForms, TAU } from './bay-forms.js';

function ridges(b,rand) {
  // Two rolling profiles, a foreshortened East Bay shoreline and a hazier
  // backing ridge. A little contrast at the crest keeps them legible.
  for (let layer=0;layer<2;layer++) {
    let last;
    for (let i=-42;i<=42;i++) {
      const z=i*150, u=z+layer*3474;
      const x=5150+layer*650+91*Math.cos(u*.003)+75*Math.sin(u*.0009);
      const rough=29*Math.sin(u*.0067)+16*Math.cos(u*.014)+27*(rand()-.5);
      const top=155+layer*110+rough+33*Math.cos(u*.0031)+44*Math.sin(u*.0017);
      const column=[[x,-8,z,1.21],[x+124,top*.29+rough*.21,z],[x+429,top,z,.8]];
      if (last) {
        b.face(0x7494a1,[last[0],column[0],column[1],last[1]]);
        b.face(layer ? 0x637b9b : 0x486882,[last[1],column[1],column[2],last[2]]);
      }
      last=column;
    }
  }
}

function islands(b,rand) {
  // Low, wooded Yerba Buena Island and the flat Treasure Island apron.
  const hill=b.at(4622,0,1050,.14);
  const beach=[], grove=[], crown=[];
  for(let i=0;i<26;i++) {
    const a=i*TAU/26;
    const x=(311+52*rand())*Math.cos(a), z=(258+48*rand())*Math.sin(a);
    beach.push([x,-4,z,.73]);
    grove.push([x*.87,23+21*rand(),z*.91]);
    crown.push([x*.46+43,104+16*Math.cos(a)+14*rand(),z*.49+7]);
  }
  hill.loft(0x677f79,beach,grove,false);
  hill.loft(0x466d67,grove,crown,0x5e7d71);
  for(let i=0;i<31;i++) {
    const a=TAU*rand(), x=144*Math.cos(a), z=115*Math.sin(a);
    hill.tube(0x395d61,43+x,80,7+z,13+rand()*14,43+16*Math.cos(a)+14*rand(),9,5);
  }
  const base=b.at(4308,0,275,.24);
  base.box(0x697d79,0,-3,0,397,9,1054);
  base.box(0x637469,49,-3,473,168,9,461);
  for(let i=0;i<22;i++) {
    base.box(i%2 ? 0xabc2bc : 0x8f9fa4,287*(rand()-.5),6,875*(rand()-.5),52,10+rand()*11,79);
  }
  base.box(0x708593,-95,5,187,56,91,47);
  base.box(0x617687,-91,5,128,49,49,46);
}

// At this distance a cable is roughly one pixel wide. Use thin triangular
// strips on the bay side. Both elevated roads remain solid from all angles.
function suspension(frame,from,to,count,height,road,paint) {
  let x=from, y=height(0);
  for(let i=1;i<=count;i++) {
    const t=i/count, next=from+(to-from)*t, h=height(t);
    frame.face(paint,[[x,y-2.3,-15],[x,y+2.3,-15],[next,h+2.3,-15],[next,h-2.3,-15]]);
    if (i<count && h>road+5) {
      frame.face(0x667a90,[[next-1,road,-15],[next-1,h,-15],[next+1,h,-15],[next+1,road,-15]]);
    }
    x=next;
    y=h;
  }
}

function bayBridge(b) {
  const steel=0x39526b, silver=0x688392;
  const west=b.at(3890,0,2800,Math.atan2(1660,728));
  const length=Math.hypot(1660,728), eighth=length/8;
  west.box(steel,length*.5,64,0,length,15,31,silver,.59,true);
  west.box(0x5f7181,length*.5,-2,0,54,93,46);
  for(let i=1;i<8;i+=2) {
    const x=i*eighth;
    west.box(steel,x,-3,0,21,17,53);
    for(const z of [-16,16]) west.box(steel,x,14,z,12,148,11);
    for(const h of [43,109,149]) west.box(steel,x,h,0,10,8,36);
  }
  for(let i=0;i<8;i++) {
    const sag=i%4===0 || i%4===3 ? 77 : 67;
    const profile=t=>155-sag+sag*(i%2 ? 1-t : t)**2;
    suspension(west,i*eighth,(i+1)*eighth,8,profile,78,steel);
  }
  // Single mast on the newer span. The rest of the skyway dips gently
  // towards the rows of cranes along the Oakland waterfront.
  const east=b.at(4668,0,1020,Math.atan2(1340,711));
  east.box(silver,393,64,0,786,10,57,true,.72,true);
  east.box(0xa4b6bc,338,-5,0,18,167,19);
  for(const x of [190,338,642,783]) east.box(steel,x,-2,0,14,68,42);
  suspension(east,190,338,7,t=>74+79*t**1.42,74,silver);
  suspension(east,338,750,12,t=>74+79*(1-t)**2.25,74,silver);
  for(let i=0;i<8;i++) {
    const x=786+i*93, y=64-i*6;
    east.at(x,y,0,0,0,-.064).box(silver,47,0,0,94,9,52,true,.8,true);
    east.box(steel,x+93,-2,0,13,y,34);
  }
  for(let i=0;i<9;i++) {
    const crane=b.at(5175-59*Math.cos(i*.51),0,136+i*89+(i>4 ? 151 : 0));
    crane.box(steel,0,-2,0,55,38,22);
    crane.box(steel,0,36,0,15,36,16);
    crane.rod(steel,[29,42,0],[-43-i%3*9,92+i%4*5,0],6,4,4);
  }
}

export function easternBay(group) {
  const b=new BayForms(), rand=seeded(1936);
  ridges(b,rand);
  islands(b,rand);
  bayBridge(b);
  return b.mesh(group,'Yerba Buena · Bay Bridge · East Bay hills');
}
