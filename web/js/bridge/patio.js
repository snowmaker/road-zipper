import {TOLL} from './pavement.js';
import {Form,point as V,steel} from './form.js';
import {apronY as ground} from './plaza.js';
import {forecourtShade} from './forecourt-shade.js';
import {buildParking} from './parking.js';

const {red,cream,stone}=steel;
const iron=0x504743,oak=0xd18c55,ivory=0xffe5bd,brass=0xdca654;
const up=V(0,1,0),turn=2*Math.PI;
const at=(x,d,h=0)=>V(x,ground(d)+h,d-TOLL);
export const cafeSites=[
  [42.64,-10.17,-.38,'camera',4],
  [43.67,-9.72,-1.43,'friend',2],
  [47.48,-.84,1.32,'friend',1],
  [-40.64,22.1,1.73,'friend',5]
].map(([x,d,yaw,kind,style])=>({x,y:ground(d)+.007,z:d-TOLL,yaw,kind,style}));

function chair(f,shades,x,d,angle) {
  const radial=V(Math.cos(angle),0,Math.sin(angle));
  const tangent=V(-Math.sin(angle),0,Math.cos(angle));
  const base=at(x+.976*radial.x,d+.976*radial.z);
  shades.add(base.x,base.z+TOLL,.43,.43,.42);
  shades.add(base.x,base.z+TOLL,.354,.353,.29,.434,.66);
  const p=(u,h,v=0)=>base.clone().addScaledVector(radial,u).addScaledVector(tangent,v).addScaledVector(up,h);
  for(const v of [-.155,.155]) {
    f.rod(p(-.152,-.012,v),p(-.106,.442,v),.021,iron,5,.46,.89);
    f.rod(p(.141,-.019,v),p(.242,.868,v),.021,iron,5,.46,.89);
  }
  f.prism(p(0,.447),.458,.049,.458,oak,.67,.96,radial,up,tangent);
  f.prism(p(.226,.793),.046,.154,.464,oak,.59,.91,radial,up,tangent);
  f.prism(p(.218,.668),.033,.057,.464,oak,.68,.91,radial,up,tangent);
}

function umbrella(f,x,d,cloth) {
  const p=h=>at(x,d,h);
  const rings=[[.031,2.929],[.48,2.786],[1.02,2.554],[1.696,2.39]];
  const sample=(k,j,edge=false)=>{
    const [r,h]=rings[j],a=turn*k/20;
    return V(x+r*Math.cos(a),ground(d)+h-(edge?k%2?.17:.098:0),d-TOLL+r*Math.sin(a));
  };
  f.rod(p(.782),p(2.963),.036,brass,7,.61,.86);
  f.rod(p(2.888),p(3.034),.089,brass,8,.67,1,true,.051);
  f.rod(p(1.844),p(1.93),.083,iron,7,.72,.92,true);
  for(let k=0;k<20;k++) {
    const color=(k>>1)%2?cloth:ivory;
    if(k%2===0)f.rod(p(1.91),sample(k,3),.014,iron,4,.48,.69);
    for(let j=0;j<3;j++) {
      const a=sample(k,j),b=sample(k+1,j),c=sample(k+1,j+1),e=sample(k,j+1);
      const l=k%2?1:.88,r=k%2?.88:1;
      f.quad(a,b,c,e,color,l,r,r,l);
      f.quad(e,c,b,a,color,.56,.56,.39,.39);
    }
    const a=sample(k,3),b=sample(k+1,3),c=sample(k+1,3,true),e=sample(k,3,true);
    f.quad(a,b,c,e,color,.94,.94,.71,.71);
    f.quad(e,c,b,a,color,.54,.54,.67,.67);
  }
}

function table(f,shades,x,d,heading,cloth) {
  const p=h=>at(x,d,h);
  shades.add(x,d,.586,.586,.59);
  shades.add(x,d,1.56,1.56,.21);
  if(cloth)shades.add(x,d,1.98,1.98,.41,2.449);
  shades.add(x,d,.736,.736,.32,.814);
  shades.pole(x,d,.071,cloth?2.49:.78,.31);
  f.rod(p(-.012),p(.068),.358,iron,10,.41,.78,true,.28);
  f.rod(p(.063),p(.742),.061,iron,7,.57,.82);
  f.rod(p(.724),p(.778),.584,red,14,.54,.87,true);
  f.rod(p(.773),p(.824),.592,ivory,14,.67,.94,true);
  for(let k=0;k<3;k++)chair(f,shades,x,d,heading+k*turn/3);
  for(let i=0;i<2;i++) {
    const a=heading+i*turn/3;
    const cup=h=>V(x+.39*Math.cos(a),ground(d)+h,d-TOLL+.39*Math.sin(a));
    f.rod(cup(.82),cup(.956),.044,i?ivory:0x308483,8,.63,.91,true,.061);
    f.rod(cup(.95),cup(.96),.052,0x673a31,8,.64,.89,true);
  }
  if(cloth)umbrella(f,x,d,cloth);
}

function bed(f,shades,x,d,n) {
  const length=n*1.19,p=h=>at(x,d,h);
  shades.add(x,d,1.53,length*.5+.68,.51,0,.45);
  shades.add(x,d,1.04,length*.5+.21,.34,.56,.44);
  f.prism(p(.153),1.571,.488,length,stone,.51,.94);
  f.prism(p(.401),1.632,.113,length+.112,cream,.71,.98);
  f.prism(p(.449),1.437,.036,length-.11,0x715144,.44,.72);
  const greens=[0x658764,0x507b5f,0x59834e,0x557856,0x85a858,0x498162];
  for(let i=0;i<n;i++) {
    const seed=i*4.321+x*1.21,leaf=greens[(i+Math.round(Math.abs(x)))%greens.length];
    const radius=.689+.117*Math.sin(seed);
    const origin=p(.413);
    origin.z+=1.19*(i-(n-1)*.5);
    origin.x+=.095*Math.cos(seed);
    const h=.67+.327*Math.cos(seed*1.67);
    f.lathe(origin,up,[[0,.67*radius,leaf,.38],[.31*h,radius,leaf,.63],
      [.68*h,.82*radius,leaf,.88],[.94*h,.44*radius,leaf,1],[h,.003,leaf,1]],8);
    for(let j=0;j<3;j++) {
      const a=turn*j/3+seed;
      const bud=k=>V(origin.x+.53*Math.cos(a),origin.y+k,origin.z+.46*Math.sin(a));
      f.rod(bud(.374),bud(.528),.109,j%2?0xff9550:0xffcb50,5,.68,.97,true,.071);
    }
  }
}

function bench(f,shades,x,d,dir) {
  shades.add(x,d,.746,1.64,.48,0,.53);
  shades.add(x,d,.422,1.36,.34,.483,.54);
  const p=(u,h,z)=>at(x+dir*u,d+z,h);
  for(const z of [-.854,.854]) {
    f.prism(p(0,.231,z),.476,.488,.156,iron,.48,.87);
    f.beam(p(-.207,.43,z),p(-.31,.959,z),.074,.057,iron,.71,.92);
  }
  for(let i=-1;i<=1;i++) {
    f.beam(p(i*.178,.492,-1.207),p(i*.178,.492,1.207),.161,.067,oak,.79,.92);
    f.beam(p(-.281-i*.023,.791+i*.136,-1.207),p(-.281-i*.023,.791+i*.136,1.207),.068,.106,oak,.76,.93);
  }
}

export function buildPatio(root,material) {
  const east=new Form(),west=new Form();
  const shades=forecourtShade(root);
  table(east,shades,39.73,-7.42,.371,0xdc5035);
  table(east,shades,49.39,-6.28,1.718,0xd55334);
  table(east,shades,40.21,-1.18,-.594,0);
  table(east,shades,49.69,-.28,.223,0);
  for(const d of [-6.62,4.38,14.56]) {
    bed(east,shades,35.18,d,5);
    bench(east,shades,36.81,d,1);
  }
  bed(east,shades,53.264,.494,7);
  bench(east,shades,51.773,1.67,-1);
  bed(east,shades,53.264,13.685,6);
  for(const d of [-23.566,23.566])for(const x of [-50.11,-35.924]) {
    bed(west,shades,x,d,4);
    bench(west,shades,x+(x<-43?1:-1)*1.487,d,x<-43?1:-1);
  }
  shades.add(44.35,-25,11.34,11.34,.57);
  shades.add(44.35,-13.91,2.98,2.13,.31,2.831,.46);
  for(const side of [-1,1])shades.pole(44.35+side*2.312,-12.55,.133,2.818,.34);
  for(const {x,z} of cafeSites)shades.pole(x,z+TOLL,.238,1.53,.16);
  shades.add(-43,0,9.974,20.43,.54,0,.31);
  const parking=buildParking(root,material,shades);
  const shadows=shades.emit();
  const cafe=east.emit(root,material,'Round House patio');
  const office=west.emit(root,material,'office planters');
  return (eye,zoom=1)=>{
    parking(eye,zoom);
    shadows(eye,zoom);
    for(const mesh of [cafe,office]) {
      const bounds=mesh.geometry.boundingSphere;
      mesh.visible=!eye||bounds.center.distanceTo(eye)<181*zoom;
    }
  };
}
