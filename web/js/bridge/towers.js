import {roadY} from '../road.js';
import {Form,point as V,steel as paint} from './form.js';
import {towerLights} from './illumination.js';
import {towerWalk} from './tower-walk.js';

const SPACING=13.716;
const sides=[-1,1];

// Deck, four horizontal portals and stepped saddle walls follow the tower's
// Art Deco profile. Vertical facets are real creases, readable at low sun.
function portal(f,z,level,width,height,depth,flutes) {
  const {orange,red,dark,lit}=paint;
  const y=level-height*.5;
  f.box(0,level,z,width,height,depth,orange,.57,1.04);
  f.box(0,y+height-.15,z,width+.24,.38,depth+.44,lit,.85,1);
  f.box(0,y+.19,z,width+.11,.42,depth+.52,orange,.64,.94);
  f.box(0,y-.16,z,width-.32,.27,depth+.18,dark,.62,.78);
  const step=(width-2.7)/flutes, base=y+height*.19, peak=y+height*.79;
  for(const face of sides) {
    const Z=z+face*(depth*.5+.016);
    for(let k=0;k<flutes;k++) {
      const left=(k-flutes*.5)*step, middle=left+step*.5, right=left+step;
      const crown=Z+face*.36;
      const panel=(a,h,b,j,c,oc)=>{
        if(face<0) [a,h,b,j]=[b,j,a,h];
        f.quad(V(a,base,h),V(b,base,j),V(b,peak,j),V(a,peak,h),c,oc,.93,1.05,.95);
      };
      panel(left,Z,middle,crown,orange,.65);
      panel(middle,crown,right,Z,orange,.69);
    }
    f.box(0,base+.018,Z-.03*face,width-2.08,.21,.72,red,.64,.83);
    f.box(0,peak,Z-.03*face,width-2.08,.19,.7,orange,.8,1);
  }
  for(const sign of sides) {
    const edge=sign*(width*.5+.1);
    for(let i=0;i<5;i++) {
      const size=[4.7,3.4,2.3,1.52,.83][i];
      const d=[.63,1.37,2.4,4.09,6.4][i];
      f.box(edge-sign*size*.5,y-d*.5-.02,z,size,d+.22,depth+.04-i*.34,red,.86,.57);
    }
    f.box(edge-sign*1.95,y+height+.11,z,4.2,.33,depth-.5,red,.74,.93);
    f.box(edge-sign*1.1,y+height+.45,z,2.6,.4,depth-.85,orange,.77,.98);
  }
}

function shaft(f,side,z,lower,upper,w,d,deck) {
  const x=SPACING*side,a=w*.5,b=d*.5;
  const {orange,lit,red}=paint;
  const low=lower<deck?.45:.77;
  // One continuous fluted profile keeps the stepped Morrow reveals.
  // Extrude its four quadrants without the inner walls of stacked boxes.
  let x0=0,z0=b+.325;
  function edge(x1,z1,c,shade) {
    for(const sx of sides)for(const sz of sides) {
      const A=V(x+sx*x0,lower,z+sz*z0),B=V(x+sx*x1,lower,z+sz*z1);
      const C=V(B.x,upper,B.z),D=V(A.x,upper,A.z);
      if(sx===sz)f.quad(A,B,C,D,c,low,low,shade,shade);
      else f.quad(B,A,D,C,c,low,low,shade,shade);
    }
    x0=x1;z0=z1;
  }
  function flute(mid,radius,offset,after,c,top,back,value) {
    edge(mid-radius,z0,back,value);
    edge(mid-radius,b+offset,c,top);
    edge(mid+radius,b+offset,c,top);
    edge(mid+radius,b+after,c,top);
  }
  flute(.147*w,.0275,.39,.325,red,.89,orange,1.12);
  flute(.247*w,.056,.38,.18,lit,.94,orange,1.12);
  flute(.36*w,.06,.327,0,lit,.99,orange,.96);
  flute(.412*w,.11,.235,0,red,.93,orange,.99);
  edge(a,b,orange,.99);
  for(const dz of [.39,.29]) {
    edge(a,d*dz+.105,orange,.99);
    edge(a+.215,d*dz+.105,orange,.97);
    edge(a+.215,d*dz-.105,orange,.97);
    edge(dz===.29?a+.1:a,d*dz-.105,orange,.97);
  }
  edge(a+.1,0,red,.91);
  // The two collars cap the open ends and lap each reveal by two centimetres.
  f.box(x,upper-.128,z,w+.47,.267,d+.83,lit,.83,.97);
  f.box(x,lower+.128,z,w+.47,.267,d+.83,red,.6,.88);
}

function pier(f,s,top) {
  const z=-s;
  const {stone,cream}=paint;
  f.box(0,top*.5-1,z,41,top+2,18,stone,.34,.94);
  f.box(0,top-.81,z,41.5,1.5,18.65,cream,.64,.91);
  f.box(0,top-2.05,z,41.34,.58,18.37,stone,.56,.83);
  for(const side of sides) {
    const x=side*SPACING;
    for(let j=0;j<3;j++) {
      f.box(x,top*.5,z,12-j*2,top,19+j*.57,j===0?stone:cream,.45,.91);
    }
    for(let k=0;k<9;k++) {
      f.box((k-4)*1.88,top*.5-.31,z+9.04*side,.81,top-2.5,.38,stone,.43,.91);
    }
    f.box(x,top+.41,z,10.18,1.04,13.3,stone,.64,.92);
  }
  if(s<0) {
    // The oblong south tower fender sits low in the tide.
    const segments=40;
    const at=(i,r,h)=> {
      const a=2*Math.PI*i/segments;
      return V(Math.cos(a)*(33+r),h,z+Math.sin(a)*(20+r));
    };
    for(let j=0;j<segments;j++) {
      f.quad(at(j,0,-2),at(j,0,2.2),at(j+1,0,2.2),at(j+1,0,-2),stone,.36,.95,.95,.36);
      f.quad(at(j,-2,-2),at(j+1,-2,-2),at(j+1,-2,2.2),at(j,-2,2.2),stone,.34,.34,.74,.74);
      f.quad(at(j,0,2.2),at(j,-2,2.2),at(j+1,-2,2.2),at(j+1,0,2.2),cream);
    }
  }
}

export function buildTowers(root,material,beacons,glass) {
  const fixtures=[];
  for(const station of [-640,640]) {
    const f=new Form(),z=-station,y=roadY(station),base=station<0?12:7;
    const {orange,lit,red,dark}=paint;
    pier(f,station,base);
    for(const side of sides) {
      const x=SPACING*side;
      shaft(f,side,z,base+.6,y-1.2,8.45,11.7,y);
      shaft(f,side,z,y-1.2,114,7.22,10.4,y);
      shaft(f,side,z,114,155,6.27,8.95,y);
      shaft(f,side,z,155,191,5.19,7.55,y);
      shaft(f,side,z,191,222.1,3.48,6.28,y);
      f.box(x,223.1,z,3.05,2.14,6.6,red,.76,.95);
      f.box(x,224.5,z,2.87,.85,5.82,lit,.84,1);
      f.box(x,225.06,z,2.52,.56,5.1,orange);
      for(const dz of [-1.87,1.87]) {
        f.box(x,225.81,z+dz,.92,1.18,.94,dark);
        beacons.rod(V(x,226.39,z+dz),V(x,227,z+dz),.36,0xff613a,8,1,1,true,.29);
      }
      // X-shaped diaphragms between pier and deck.
      const bottom=base+3.7, mid=(y+bottom-6.5)*.5;
      for(const [lo,hi] of [[bottom,mid],[mid,y-6.5]]) {
        f.beam(V(x*.8,lo,z),V(-x*.8,hi,z),3.27,2.06,red,.72,.92,.42);
      }
      if(side===1) {
        f.box(0,bottom,z,21,2.48,4.01,red,.62,.95);
        f.box(0,mid,z,21,2.6,4.3,orange,.66,.92);
        f.box(0,y-6.5,z,21,2.6,4.3,red,.68,.86);
      }
    }
    portal(f,z,104.65,21.28,11.65,7.54,9);
    portal(f,z,146.12,22.27,10.22,6.71,10);
    portal(f,z,183.89,23.42,9.29,5.81,11);
    portal(f,z,216.09,24.83,8.93,5.34,12);
    fixtures.push(towerWalk(root,material,f,station));
    const tower=f.emit(root,material,station>0?'Marin tower':'San Francisco tower',true);
    fixtures.push(towerLights(root,material,glass,tower,station));
  }
  return (eye,s,brightness,zoom)=>{
    for(const update of fixtures)update(eye,s,brightness,zoom);
  };
}
