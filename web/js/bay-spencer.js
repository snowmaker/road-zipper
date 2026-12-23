// The high western lookout and the sheltered cypress grove in Kirby Cove.
// The former battery is an open terrace. Visitors can see both towers from
// the pale concrete parapet, above the level of the suspension cables.
import * as THREE from 'three';
import { SPENCER } from './bay-terrain.js';
import { Waterfront } from './bay-waterfront.js';
import { Pavement, parked } from './bay-ground.js';
import { TAU } from './bay-forms.js';
import { smooth } from './road.js';

const sage=0x858d66,olive=0xa9ad7d,cap=0xc2b18f,slate=0x615f50;
const earth=0x967155,steel=0x9da9a4,patina=0x6a7659,brown=0x754f39;
const top=2.472;
const road=[
  [-278,-1750],[-331,-1659],[-336,-1589],[-328,-1464],[-348,-1397],[-389,-1311],
  [-402,-1244],[-393,-1206],[-360,-1174],[-341,-1136],[-367,-1116],[-414,-1115],
  [-486,-1123],[-521,-1114],[-570,-1068],[-598,-1061],[-657,-1109],[-661,-1158],
  [-652,-1269],[-685,-1344],[-707,-1419],[-755,-1479],[-779,-1517],[-822,-1529],
  [-871,-1502],[-913,-1522],[-956,-1535],[-993,-1499],[-1032,-1491],[-1068,-1516],
  [-1086,-1582],[-1151,-1624],[-1236,-1646],[-1310,-1691]
];

function rail(b,from,to,span=2.68) {
  const n=Math.ceil(Math.hypot(from[0]-to[0],from[2]-to[2])/span);
  const p=from.slice();
  for(let i=0;i<=n;i++) {
    for(let j=0;j<3;j++)p[j]=from[j]+(to[j]-from[j])*i/n;
    b.tube(steel,...p,.049,1.12,.047,5);
  }
  for(const h of [.57,1.065])b.rod(steel,[from[0],from[1]+h,from[2]],
    [to[0],to[1]+h,to[2]],h<1 ? .036 : .053);
}

// Recessed circular platforms are set into a single thick sloping wall.
function emplacement(b,f,g) {
  const radius=6.71,span=16;
  const outline=(x,y,z,gain)=>[x,y,z,gain];
  const edge=(i,y,k=1)=>{
    const a=Math.PI*i/span;
    return outline(-Math.cos(a)*radius,y,.7+Math.sin(a)*radius,k);
  };
  for(let i=0;i<span;i++) {
    const a=edge(i,top),c=edge(i+1,top);
    b.face(i%5 ? sage : 0x8c936e,[edge(i,-.02,.35),a,c,edge(i+1,-.02,.35)]);
    b.face(cap,[a,[a[0],top,8.34],[c[0],top,8.34],c]);
    const dx=c[0]-a[0],dz=c[2]-a[2],len=Math.hypot(dx,dz);
    const strip=f.at(a[0],0,a[2],Math.atan2(-dz,dx));
    strip.box(olive,len/2,top-.23,0,len+.18,.28,.25);
    g.at(a[0],0,a[2],Math.atan2(-dz,dx)).shadow(len/2,.14,len+.28,.67,top,.63,.64);
  }
  b.tube(0x867863,0,-.02,.46,3.64,.316,3.54,16,.41,0xb69c7d);
  f.tube(slate,0,.297,.46,2.21,.05,2.18,20);
  f.tube(0x837767,0,.347,.46,1.4,.31,1.23,17,.73,0xb9a078);
  g.shadow(0,.46,5.69,5.69,.53,.5,.82);
  for(let j=0;j<12;j++) {
    const a=TAU*j/12;
    f.tube(brown,Math.cos(a)*2.46,.292,.46+Math.sin(a)*2.46,.074,.117,.065,4);
  }
}

function stairs(f,g) {
  const depth=4.48;
  for(let i=0;i<13;i++) {
    f.box(0x98876d,0,-.014,.69-depth+(i+.5)*depth/13,2.16,(i+1)*top/13+.014,depth/13+.01,cap,.45);
  }
  for(const x of [-1.06,1.06])rail(f,[x,.18,.69-depth],[x,top,.69],1.57);
  g.shadow(0,-1.56,2.3,4.57,top,.54,.73);
}

function casement(b,f,g,w,doors) {
  const wall=2.94,depth=4.37;
  b.box(sage,0,-.1,0,w,wall+.1,depth,patina,.44);
  b.box(olive,0,wall-.13,0,w+.44,.36,depth+.39,cap);
  g.shadow(0,0,w+.23,depth+.19,wall,.71,1);
  for(let i=0;i<doors;i++) {
    const x=(i+.5-doors*.5)*(w-.57)/doors;
    const open=i%3===1;
    const door=f.at(x,.01,depth*.5);
    door.box(0x909a7a,0,0,.04,1.94,2.59,.16);
    door.box(open ? 0x272e32 : 0x5a614d,0,0,.13,1.56,2.44,.023);
    if(!open) {
      door.box(0x737b62,0,0,.157,1.43,2.33,.054);
      door.box(slate,.48,.98,.201,.24,.088,.041);
    }
    // Louvers and a rust-stained lintel on the side facing the footpath.
    const rear=f.at(x,0,-depth*.5,Math.PI);
    rear.box(0x656954,0,1.68,.042,1.49,.67,.19);
    rear.box(0x383f3c,0,1.74,.151,1.28,.51,.064);
    for(const y of [1.87,2.05])rear.box(0x929171,0,y,.18,1.21,.063,.057);
    rear.box(0xb3a17e,0,2.4,.043,1.92,.17,.32);
    if(i>0)rear.box(0x899368,w*.5/doors,0,.052,.217,2.83,.24);
  }
}

function terrace(upper,f,visitors,frame) {
  const slab=upper.at(SPENCER.x,SPENCER.height,SPENCER.z,SPENCER.yaw);
  slab.face(0xbd9978,[[-25,top,8.34],[-25,top,16.1],[25,top,16.1],[25,top,8.34]]);
  // Railing feet and the two pipe shadows cross the expansion joints.
  for(let i=0;i<=19;i++)slab.shadow(-24.51+i*49.02/19,15.79,.105,.105,1.13,.78,.24);
  for(const side of [-1,1])slab.shadow(24.56*side,12.19,.23,8.19,1.094,.67,.34);
  for(const h of [.57,1.065])slab.shadow(0,15.79,49.11,.132,h,.19,.28,h-.09);
  for(const [u,v,angle,style,kind] of [[-15.31,14.64,.54,3,'camera'],[-13.81,14.36,.36,0,'friend'],[9.7,14.71,.86,2,'camera']]) {
    const p=new THREE.Vector3(u,top+.004,v).applyMatrix4(frame);
    visitors.push({x:p.x,y:p.y,z:p.z,yaw:angle,style,kind,scale:.98});
    const stance=slab.at(u,0,v,angle-SPENCER.yaw);
    stance.shadow(0,0,.54,.29,1.46,.23,.54,.69);
    stance.shadow(0,0,.32,.21,1.74,.07,.32,1.37);
    for(const side of [-1,1])stance.shadow(side*.116,0,.167,.171,.79,.39,.31);
  }

  // A bronze relief shows the two towers, cable and anchorage in profile.
  const bronze=0x7a5a3d,etch=0xe2bc78;
  const plinth=f.at(-22.91,top,14.18,.14);
  for(const u of [-.49,.49]) {
    plinth.box(bronze,u,0,0,.107,.961,.146);
    plinth.box(0x594638,u,0,0,.218,.057,.301);
  }
  const guide=plinth.at(0,.95,0,0,-.52);
  guide.box(bronze,0,-.071,0,1.37,.092,.78);
  guide.box(0x365653,0,.021,0,1.29,.015,.711);
  guide.box(etch,0,.038,.023,1.09,.009,.018);
  for(const u of [-.303,.303]) {
    guide.box(etch,u,.037,.073,.039,.011,.292);
    guide.box(etch,u,.038,-.063,.064,.01,.042);
    guide.box(etch,u,.038,.212,.062,.011,.027);
  }
  let pre;
  for(let i=0;i<=12;i++) {
    const u=(i-6)*.089;
    const v=Math.abs(u)<.3 ? .058+1.56*u*u : .195-.746*(Math.abs(u)-.3);
    const p=[u,.046,v];
    if(i)guide.rod(etch,pre,p,.009,.009,3);
    pre=p;
  }
  for(let i=0;i<4;i++)guide.box(0xc99b64,0,.039,-.136-.034*i,.92-.066*(i%3),.009,.013);
  slab.shadow(-22.91,14.18,1.36,.62,1.18,.33,.37,.82);
}

function slabFinish(mesh) {
  const paint=mesh.material.onBeforeCompile;
  mesh.material.onBeforeCompile=shader=>{
    paint(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=(vMapUv-.5)*76.;
      vec2 local=mat2(.83094,.55636,-.55636,.83094)*p;
      vec2 grid=local/vec2(3.68,2.36)+vec2(.17,.28);
      vec2 a=max(fwidth(grid),vec2(.0003));
      vec2 d=abs(fract(grid+.5)-.5);
      vec2 lines=(1.-smoothstep(vec2(.001),vec2(.004)+.77*a,d))*min(vec2(1.),.009/a);
      float joint=max(lines.x,lines.y);
      float warm=fract(dot(floor(grid),vec2(.383,.847)));
      float variation=texture2D(map,fract(.29*vMapUv+.37)).a;
      diffuseColor.rgb*=(.902+.12*warm+.096*variation)*(1.-.62*joint);
    `);
  };
}

function battery(site,floor,upper,visitors) {
  const {x,z,height,yaw}=SPENCER;
  const b=site.main.at(x,height,z,yaw),f=site.fine.at(x,height,z,yaw),g=floor.at(x,height,z,yaw);
  const frame=b.frame;
  const boundary=[[-29,-13],[-26,-17],[25,-17],[29,-13],[29,11],[25,16.9],[-25,16.9],[-29,11]];
  const outline=(y,m,gain)=>boundary.map(([u,v])=>[u*m,y,v*m,gain]);
  g.loft(slate,outline(-3,1.05,.32),outline(0,1,1),0xb9a080);
  // The front rises above the open courtyard. Top and side color changes
  // follow the old poured layers so there is still depth from the water.
  b.box(sage,0,-.04,12.22,50,top+.04,7.76,false,.54);
  b.box(olive,0,top-.32,16.13,50.4,.34,.34);
  g.shadow(0,12.22,50,7.73,top,.78,.55);
  for(const x of [-16.17,0,16.17]) {
    emplacement(b.at(x,0,0),f.at(x,0,0),g.at(x,0,0));
  }
  for(const x of [-8.085,8.085]) {
    b.box(olive,x,-.03,4.52,2.75,top+.03,7.64,cap);
    stairs(f.at(x,0,0),g.at(x,0,0));
  }
  for(const side of [-1,1]) {
    b.box(olive,side*23.94,-.02,4.52,2.13,top+.02,7.64,cap);
    rail(f,[side*24.56,top,.91],[side*24.56,top,15.78]);
    f.box(0x89765a,side*24.58,top,8.34,.34,.11,15.24);
    const u=side*26.41;
    casement(b.at(u,0,-6.63,side*-Math.PI/2),f.at(u,0,-6.63,side*-Math.PI/2),
      g.at(u,0,-6.63,side*-Math.PI/2),9.72,3);
    for(let i=0;i<=7;i++) f.box(patina,side*(1.95+3.11*i),.039,16.115,.075,top-.39,.064);
  }
  f.box(earth,0,top,15.75,49.1,.13,.43);
  rail(f,[-24.51,top,15.79],[24.51,top,15.79]);
  casement(b.at(6,0,-14),f.at(6,0,-14),g.at(6,0,-14),27.61,8);
  casement(b.at(-13.26,0,-14),f.at(-13.26,0,-14),g.at(-13.26,0,-14),6.03,1);
  // The short ramp ties the graded trail to the back of the battery.
  b.face(0xba9e7c,[[-21.67,-1.24,-23],[-21.67,.005,-16.91],[-17.65,.005,-16.91],[-17.65,-1.24,-23]]);
  for(const u of [-21.6,-17.7])rail(f,[u,-.74,-20.67],[u,0,-16.89],2.44);
  terrace(upper,f,visitors,frame);
  const foot=new THREE.Vector3(-19.67,0,-21).applyMatrix4(frame);
  site.path([[-343,-1136],[-306,-1072],[-252,-1034],[-247,-965],[foot.x,foot.z]],3.46);
  site.ground(x,height-.52,z,yaw,54,1.35,24);
  const rand=site.rand;
  for(const side of [-1,1]) for(let i=0;i<14;i++) {
    const p=new THREE.Vector3(side*(26+rand()*12),0,rand()*46-19).applyMatrix4(frame);
    site.land.groves.push([p.x,p.z,1.91+rand()*2.41]);
  }
}

// Conzelman Road follows the contour, with a single turnout at the switchback.
// Fit the lane over the high side of the slope, limit the grade in both
// directions and run short retaining walls down the downhill edge.
function ridgeRoad(site) {
  const {main:b,fine:f}=site,{heightAt}=site.terrain;
  const curve=new THREE.CatmullRomCurve3(road.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const count=Math.ceil(curve.getLength()/7.25),step=curve.getLength()/count;
  const points=curve.getSpacedPoints(count);
  const track=points.map(({x,z},i)=>{
    const p=points[Math.max(0,i-1)],q=points[Math.min(count,i+1)];
    const d=p.distanceTo(q),vx=-(q.z-p.z)/d,vz=(q.x-p.x)/d;
    const shoulder=smooth(29,16,Math.abs(z+1115))*smooth(48,28,Math.abs(x+421));
    const left=-3.65-3.34*shoulder;
    const at=u=>heightAt(x+vx*u,z+vz*u);
    const y=.39+Math.max(at(left),at(-3.65),at(0),at(3.65));
    return {x,z,y,vx,vz,left,at};
  });
  // Make the minimum approach to a crest gradual, especially where the
  // elevation samples straddle the edge of an old road cut.
  for(let round=0;round<4;round++) {
    const y=track.map(p=>p.y);
    for(let i=2;i<count-1;i++) {
      const avg=(y[i-2]+3*y[i-1]+4*y[i]+3*y[i+1]+y[i+2])/12;
      track[i].y=Math.max(y[i],avg+.055);
    }
  }
  const rise=.164*step;
  for(let i=1;i<=count;i++)track[i].y=Math.max(track[i].y,track[i-1].y-rise);
  for(let i=count-1;i>=0;i--)track[i].y=Math.max(track[i].y,track[i+1].y-rise);
  for(let i=0;i<=count;i++) {
    const p=track[i];
    p.y-=8*smooth(5,0,Math.min(i,count-i));
    p.edge=(u,h=0,k=1)=>[p.x+u*p.vx,p.y+h,p.z+u*p.vz,k];
  }
  const cars=[0x40837a,0xb95434,0xe5dcc8,0x3d6783];
  let parkedAt=-1;
  for(let i=1;i<=count;i++) {
    const a=track[i-1],q=track[i],tint=0x797676;
    b.face(tint,[a.edge(a.left),a.edge(3.65),q.edge(3.65),q.edge(q.left)]);
    for(const side of [-1,1]) {
      const ua=side<0?a.left:3.65,ub=side<0?q.left:3.65;
      const toe=(p,u)=>{
        const l=u+1.47*side;
        return p.edge(l,Math.min(-.52,p.at(l)-p.y-.53),.54);
      };
      const outside=[toe(a,ua),toe(q,ub),q.edge(ub),a.edge(ua)];
      b.face(0x988168,side<0?outside.reverse():outside);
      const u=3.32*side;
      f.face(0xe4d6b5,[a.edge(u-.071,.022),a.edge(u+.071,.022),q.edge(u+.071,.022),q.edge(u-.071,.022)]);
    }
    f.face(0xe3a340,[a.edge(-.11,.024),a.edge(.11,.024),q.edge(.11,.024),q.edge(-.11,.024)]);
    if(a.left< -6.94 && q.left< -6.94 && cars.length && i-parkedAt>1) {
      const yaw=Math.atan2(a.z-q.z,q.x-a.x),tilt=Math.atan2(q.y-a.y,step);
      const pos=a.edge(-5.32,.04);
      const car=f.at(pos[0],pos[1],pos[2],yaw,0,tilt);
      car.face(0x534e50,[[-2.17,0,-.98],[-2.17,0,.98],[2.17,0,.98],[2.17,0,-.98]]);
      parked(car.at(0,0,0,Math.PI/2),cars.pop());
      parkedAt=i;
    }
    if(a.x>-618 && a.z>-1218 && a.x< -310) {
      const side=a.left-.16;
      f.rod(0x958471,a.edge(side,.72),q.edge(q.left-.16,.72),.119,.119,4);
      f.tube(0x89715e,...a.edge(side,-.36),.147,1.22,.137,4);
    }
  }
  return track;
}

function cove(site) {
  const rand=site.rand;
  site.path([[-584,-1071],[-635,-984],[-734,-1099],[-790,-1118],[-763,-1224],[-835,-1260],
    [-866,-1339],[-919,-1332],[-986,-1173],[-1073,-1184],[-1102,-1071],[-1058,-962],[-931,-930]],4.62);
  site.path([[-1041,-964],[-1070,-929],[-1058,-901],[-994,-878]],3.66);
  site.path([[-919,-929],[-869,-913],[-843,-884]],3.4);

  // Stand the tallest trees at the two ends of the beach. Irregular lower
  // clumps run up both side slopes with an open glade on the valley floor.
  for(const [x,z,h] of [[-1085,-862,19],[-1079,-885,24],[-1062,-876,17],[-1051,-904,19],
    [-1053,-926,23],[-1014,-938,19],[-990,-962,21],[-939,-942,18],[-902,-925,16],
    [-873,-897,18],[-845,-879,19],[-836,-892,25],[-816,-879,17],[-812,-912,23],[-774,-892,21],
    [-855,-916,18],[-798,-926,19],[-818,-943,23],[-830,-944,19],[-1068,-944,21],[-1125,-911,18],
    [-1119,-953,24],[-938,-980,21],[-988,-994,24],[-880,-984,21]]) {
    site.land.trees.push([x,z,h]);
  }
  for(const [x,z,w,d,n] of [[-1087,-931,72,65,17],[-1152,-919,62,101,17],[-1167,-828,49,86,13],
    [-1123,-1074,64,126,16],[-936,-963,81,46,14],[-839,-933,84,53,17],[-786,-885,57,38,11],
    [-823,-1034,56,89,16],[-882,-1138,94,44,13]]) {
    for(let i=0;i<n;i++) {
      const u=x+(rand()-.5)*w*1.83,v=z+(rand()-.5)*d*1.89;
      const y=site.terrain.heightAt(u,v);
      if(y<6.5)continue;
      const size=5.9+rand()*7.24;
      site.land.groves.push([u,v,size]);
      if(i%3===1)site.land.groves.push([u+size*.78,v-3.4,size*.73]);
    }
  }
  for(const [x,z] of [[-691,-762],[-693,-781],[-1094,-811],[-737,-824]]) {
    for(let i=0;i<8;i++) {
      const u=x+(rand()-.5)*17.6,v=z+(rand()-.5)*16.2;
      const r=1.81+rand()*3.67;
      site.land.rocks.push([u,0,v,r,r*.56,r*.77,TAU*rand(),0x69534b,rand()*.46]);
    }
  }
  // Muted canvas peaks just visible between the trees on the campground.
  for(const [x,z,yaw,color] of [[-977,-952,-.31,0x328480],[-970,-949,.21,0xcd782d],
    [-982,-971,.78,0xa78354],[-935,-979,-.4,0x2c6571]]) {
    const y=site.terrain.heightAt(x,z);
    const tent=site.fine.at(x,y,z,yaw);
    tent.roof(color,0,-.55,0,3.89,2.88,3.34,.74);
    tent.face(0x403537,[[1.951,-.3,.87],[1.951,-.3,-.87],[1.614,1.36,0]]);
    site.ground(x,y,z,yaw,3.8,1.66,3.32);
  }
}

export function batterySpencer(group,terrain,culling,sun,visitors) {
  const site=new Waterfront(terrain,1897);
  const {x,z,yaw}=SPENCER;
  const floor=new Pavement(x-46,z-46,92,sun,256);
  const upper=new Pavement(x-38,z-38,76,sun,256);
  battery(site,floor,upper,visitors);
  const plinth=upper.mesh(group,'Battery Spencer · lookout');
  slabFinish(plinth);
  culling.distant(plinth);
  culling.distant(floor.mesh(group,'Battery Spencer · terrace'));
  const track=ridgeRoad(site);
  cove(site);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  site.land.clear=(u,v,r)=>{
    if(u>-190||u< -1350||v> -812||v< -1810)return false;
    const a=u-x,b=v-z;
    if(Math.abs(c*a-s*b)<29+r && Math.abs(s*a+c*b)<16.9+r)return true;
    const reach=(6.7+r)**2;
    return track.some(p=>(p.x-u)**2+(p.z-v)**2<reach);
  };
  return site.finish(group,culling,'Battery Spencer · Conzelman Road and Kirby Cove',499);
}
