import {roadPoint,roadY,mix,smooth} from '../road.js';
import {TOLL,roadEdge} from './pavement.js';
import {point as V,steel} from './form.js';

// The two 1930s buildings flank a long, flared work apron.
const {red,orange,stone,cream,dark,lit}=steel;
const sides=[-1,1],windows=0x28475b,ivory=0xffdfb5;
const cafe=44.35;
const y=roadY(TOLL),z=-TOLL;
const point=(x,h,d)=>V(x,y+h,z+d);
const up=(p,h)=>V(p.x,p.y+h,p.z);
export function apronEdge(d) {
  return Math.min(roadEdge(TOLL-d)-.188,32.27-9.46*smooth(30,70,Math.abs(d)));
}
export const apronY=d=>roadY(TOLL-d)-.009*apronEdge(d)+.088;

function apron(f,trim,side) {
  // Meet the short gray freeway barriers just outside the widening.
  const nodes=[];
  for(let j=-24;j<=24;j++) {
    const d=3*j,s=TOLL-d,dist=Math.abs(d);
    const curb=apronEdge(d);
    const edge=Math.max(curb+.68,roadEdge(s)+.19,mix(55.75,21.5,smooth(33,71,dist)));
    const a=roadPoint(s,side*curb,.088),b=roadPoint(s,side*edge,.088);
    b.y=a.y;
    nodes.push({a,b,d});
  }
  const sideFace=(a,b,c,d,color,s0,s1,s2,s3)=>{
    if(side<0)f.quad(a,b,c,d,color,s0,s1,s2,s3);
    else f.quad(d,c,b,a,color,s3,s2,s1,s0);
  };
  for(let i=0;i<nodes.length-1;i++) {
    const {a,b,d}=nodes[i],{a:q,b:r}=nodes[i+1];
    const shade=.86+.025*Math.cos(i*5.27);
    sideFace(a,b,r,q,0xd9b394,shade,.72,.74,shade);
    sideFace(b,up(b,-.84),up(r,-.84),r,stone,.84,.47,.47,.84);
    if(side<0&&Math.abs(d+1.5)>30&&Math.abs(d+1.5)<39) {
      // Sloping vehicle access to the short staff-parking rows.
      const l=roadPoint(TOLL-d,a.x+1.49,.007),m=roadPoint(TOLL-d-3,q.x+1.49,.007);
      sideFace(l,a,q,m,0x787073,.79,.91,.91,.79);
      continue;
    }
    sideFace(a,q,up(q,-.23),up(a,-.23),stone,.82,.82,.45,.45);
    // Alternating red and warm white at the ends of the curb.
    const stripe=Math.abs(d)>30&&Math.abs(d)<57&&i%2===0;
    f.beam(up(a,.025),up(q,.025),.259,.229,stripe?red:ivory,.87,.93,.018);
    if(Math.abs(d)>57) {
      const h=.39*smooth(57,75,Math.abs(d+1.5));
      f.beam(up(a,h),up(q,h),.348,h*1.86,0xd9c9b2,.78,.9,.032);
    }
    const begin=a.clone().lerp(b,.012),end=b.clone().lerp(a,.012);
    trim.beam(up(begin,.002),up(end,.002),.024,.006,0x986b50,.69,.85);
  }
}

function office(f,trim) {
  const body=(x,h,d,w,t,l,c,lo=.57,hi=.97)=>f.prism(point(x-43,h,d),w,t,l,c,lo,hi);
  const detail=(x,h,d,w,t,l,c,lo=.63,hi=.92)=>trim.prism(point(x-43,h,d),w,t,l,c,lo,hi);
  body(0,2.16,0,18,8.29,38,cream,.53,.97);
  body(0,-.125,0,18.28,.464,38.35,stone,.41,.82);
  for(let j=0;j<2;j++) {
    const h=.985+3.32*j;
    body(0,h,0,18.26,1.566,38.31,windows,.54,1.07);
    body(0,h-.819,0,18.52,.136,38.63,ivory,.69,.96);
    for(let k=0;k<16;k++) {
      const d=k*2.3-17.25;
      body(0,h,d,18.52,1.86,.32,cream,.74,.91);
      if(k<15)detail(9.139,h+.34,d+1.15,.063,.118,1.977,0x679099,.67,.97);
    }
    for(const face of sides) {
      const dz=face*19.159;
      for(let k=-4;k<=4;k++) {
        const x=k*2.06;
        body(x,h,dz,k===0?.394:.318,1.76,.32,ivory,.73,.96);
        if(k===4)continue;
        for(const u of [-.288,.383]) {
          detail(x+1.03,h+u,dz+.018*face,1.775,.057,.067,0x86a09d,.61,.81);
        }
        detail(x+1.03,h,dz+.026*face,.053,1.566,.067,0xa3a798,.71,.94);
      }
      detail(0,h+.728,dz+.023*face,17.63,.115,.12,0x20394c,.64,.83);
    }
    body(0,h+1.143,0,18.72,.48,38.76,red,.69,.97);
    detail(0,h+1.406,0,18.83,.055,38.89,lit,.74,.98);
  }
  for(const face of sides) {
    for(const corner of sides) {
      body(corner*8.713,2.84,face*18.63,.789,6.31,1.37,cream,.77,.94);
      detail(corner*8.71,2.96,face*19.346,.201,5.57,.095,stone,.67,.91);
    }
    // Double doors and a shallow entrance hood under the middle bay.
    const at=(x,h,d)=>point(x-43,h,d*face);
    body(0,.893,19.33*face,3.88,2.95,.448,cream,.61,.96);
    body(0,.894,19.587*face,2.54,2.63,.097,windows,.61,.91);
    for(const k of [-1,0,1])detail(k*1.24,.932,19.656*face,.118,2.49,.119,red);
    for(const k of sides) {
      detail(k*.16,.93,19.729*face,.041,.48,.05,0xfdd682);
      trim.beam(at(k*1.799,1.43,19.612),at(k*1.799,2.32,20.605),.113,.116,red,.79,.92);
    }
    body(0,2.367,19.98*face,4.89,.22,1.887,red,.63,.93);
    body(0,2.517,19.99*face,5.014,.143,1.955,ivory,.69,.99);
    body(0,4.786,19.28*face,2.43,4.374,.455,cream,.72,.96);
    for(const k of [-2,-1,0,1,2]) {
      detail(k*.387,4.962,19.517*face,.203,3.33-.32*Math.abs(k),.084,red,.79,.95);
    }
  }
  body(0,6.46,0,19.18,.55,39.16,orange,.91,.99);
  body(0,6.84,0,18.7,.29,38.69,cream);
  body(0,6.985,0,17.591,.106,37.67,0x8f7e6e);
  // Small service cabinets, ventilation grilles and the coping.
  for(const side of sides) {
    body(side*9.117,7.108,0,.315,.35,38.411,ivory);
    body(0,7.108,side*19.064,18.478,.35,.298,ivory);
    for(const d of [-13,-5,6,13]) {
      const x=side*4.93;
      body(x,7.33,d,2.63,.72,1.83,0xb9a689);
      detail(x,7.749,d,2.777,.15,1.954,0xe6cfac);
      for(const k of [-1,0,1])detail(x,7.34+.154*k,d+.93,2.242,.073,.071,0x454251);
    }
  }
}

function pavilion(f,trim) {
  const center=h=>point(cafe,h,-25);
  const p=(a,r,h)=>point(cafe+r*Math.cos(a),h,-25+r*Math.sin(a));
  const round=(a,b,r,c)=>f.rod(center(a),center(b),r,c,40,.59,.97,true);
  round(-2,.916,10.3,cream);
  round(.866,1.022,10.41,red);
  round(1.018,3.26,9.99,windows);
  round(3.207,3.338,10.833,dark);
  round(3.325,3.84,11.3,red);
  round(3.84,4.07,10.87,ivory);
  round(4.067,4.174,10.397,0xbda48a);
  round(4.17,5.079,6.11,stone);
  round(5.07,5.232,6.37,cream);
  round(5.218,5.351,6.119,red);
  for(let j=0;j<20;j++) {
    const a=j*Math.PI/10,b=(j+1)*Math.PI/10;
    f.rod(p(a,10.028,.27),p(a,10.028,3.269),.157,cream,7,.69,.96);
    for(const v of [2.06,2.81]) {
      trim.beam(p(a,10.079,v),p(b,10.079,v),.064,.045,0x819598,.71,.89);
    }
    trim.beam(p(a,6.148,4.671),p(b,6.148,4.671),.107,.397,windows,.71,.94);
    trim.beam(p(a,10.568,3.18),p(a,9.969,2.795),.071,.083,red,.69,.81);
  }
  const door=point(cafe,1.278,-14.887);
  f.prism(door,3.657,2.782,.344,cream,.58,.95);
  trim.prism(point(cafe,1.324,-14.676),2.629,2.716,.106,windows,.64,.98);
  for(const k of [-1,0,1])trim.prism(point(cafe+k*1.255,1.335,-14.57),.117,2.71,.11,red,.62,.95);
  f.prism(point(cafe,2.823,-13.737),5.288,.238,2.962,red,.74,.96);
  f.prism(point(cafe,2.998,-13.731),5.366,.135,3.058,ivory,.71,.98);
  for(const k of sides)f.rod(point(cafe+k*2.312,-.57,-12.55),point(cafe+k*2.312,2.818,-12.55),.084,red,7,.51,.96);
}

function trafficCones(f,side) {
  // Spare booths remain available when the reversible lane changes.
  for(let j=side>0?2:3;j<5;j++)for(const offset of [-.638,.638]) {
    const x=side*(10.75+4.3*j)+offset,d=side*(10.632+.23*offset);
    const p=roadPoint(TOLL-d,x,.061);
    f.prism(p,.493,.147,.483,0x383138,.51,.86);
    f.lathe(p,V(0,1,0),[
      [.07,.179,0xff4518,.73],[.244,.143,0xff6320],[.251,.141,0xffecce],
      [.363,.117,0xffecd5],[.369,.115,0xf85620],[.527,.085,0xff6c22],
      [.534,.083,0xffebc7],[.611,.068,0xffebc7],[.616,.066,0xff5c18],[.719,.044,0xff4e0d]
    ],7);
  }
}

export function plazaFrontages(f,trim) {
  for(const side of sides) {
    apron(f,trim,side);
    trafficCones(trim,side);
  }
  office(f,trim);
  pavilion(f,trim);
}

// Keep the stepped outline and booth spacing from high or distant cameras.
export function distantPlaza(f) {
  f.prism(point(-43,2.98,0),18.28,7.1,38.46,cream,.63,.95);
  for(const h of [1.04,4.32]) {
    f.prism(point(-43,h,0),18.39,1.62,38.58,windows,.71,.92);
    f.prism(point(-43,h+1.113,0),18.86,.45,38.81,red,.65,.91);
  }
  f.prism(point(-43,6.64,0),19.18,.76,39.16,orange,.82,.96);
  const p=h=>point(cafe,h,-25);
  f.rod(p(-.52),p(1.04),10.34,cream,16,.61,.96);
  f.rod(p(1.04),p(3.24),10.05,windows,16,.66,.94);
  f.rod(p(3.23),p(4.13),11.29,red,16,.67,.94,true);
  f.rod(p(4.11),p(5.23),6.24,cream,12,.71,.98,true);
  for(const side of sides)for(let j=0;j<6;j++) {
    const x=side*(8.6+j*4.3);
    f.prism(point(x,-.145,0),1.31,.417,17.6,stone,.51,.87);
    f.prism(point(x,2.76,0),1.06,5.95,j?2.69:8.91,red,.67,.93);
    f.prism(point(x,1.446,0),1.19,3.078,4.52,orange,.68,.91);
    f.prism(point(x,2.104,0),1.31,1.298,4.679,windows,.63,.94);
  }
}
