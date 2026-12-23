import * as THREE from 'three';
import { roadPoint, roadDX, mix, smooth, seeded } from './road.js';
import { BayForms, TAU } from './bay-forms.js';
import { visitor } from './bay-people.js';
import { Pavement, parked } from './bay-ground.js';

const floor = 54.68, asphalt = 0x807777, stone = 0xb28d74, granite = 0xd5ae8c;
const brass = 0xe3af55, copper = 0x407771, porcelain = 0xf6e7c9, brown = 0x73452f;
const glass = 0x222f3a, silver = 0xc2c5bf, paint = 0xeecca2;

function telescope(b) {
  b.tube(0x8a6a5f,0,.02,0,.48,.018,.46,14);
  b.tube(glass,0,.04,0,.35,.061,.32,14);
  b.tube(copper,0,.11,0,.288,.09,.21,12);
  b.tube(copper,0,.19,0,.156,.93,.095,12);
  b.tube(brass,0,1.12,0,.117,.051,.117,12);
  b.tube(copper,0,1.16,0,.15,.11,.18,12);
  const scope = b.at(0,1.52,0,0,-.067);
  scope.box(copper,0,-.26,0,.32,.27,.24);
  scope.box(brass,0,-.209,-.13,.132,.145,.024);
  scope.box(glass,0,-.167,-.147,.079,.014,.016);
  for (const side of [-1,1]) {
    const turret = scope.at(side*.099,0,0,0,-Math.PI/2);
    turret.tube(0x899b99,0,-.19,0,.119,.39,.132,12);
    turret.tube(silver,0,.198,0,.132,.06,.106,12);
    turret.tube(glass,0,.256,0,.069,.054,.073,10);
    turret.tube(0x171b28,0,.31,0,.064,.014,.06,10);
    turret.tube(0x6a928e,0,.324,0,.038,.007,.037,10);
    turret.tube(porcelain,-.014,.331,.012,.009,.005,.009,6);
    const knob = scope.at(side*.229,0,0,0,0,side*-Math.PI/2);
    knob.tube(brass,0,-.05,0,.089,.075,.089,10);
    knob.tube(glass,0,.02,0,.065,.035,.059,8);
    b.rod(0x76635a,[.093*side,1.17,0],[.215*side,1.5,0],.032);
  }
}

function bench(b) {
  for (const side of [-1,1]) {
    b.box(glass,.75*side,0,0,.084,.455,.44);
    b.box(glass,.75*side,.38,-.25,.073,.55,.074);
  }
  for (let j=0; j<5; j++) {
    b.box(0xa06443,0,.43,-.258+j*.11,2.05,.068,.105);
    b.box(0x985d3d,0,.5+j*.1,-.25,2.05,.084,.067);
  }
}

function garden(b, length, rand) {
  b.box(stone,0,.01,0,length,.28,.74,0x554337);
  for (let i=0; i<Math.round(4*length); i++) {
    const x = (rand()-.5) * length, z = (rand()-.5) * .42;
    const height = .24 + .32*rand();
    const stem = b.at(x,.235,z,rand()*TAU);
    for (let j=0; j<6; j++) {
      const leaf = stem.at(0,0,0,j*TAU/6);
      const h = height * (.72+.41*rand());
      leaf.face(j%2===0?0x527256:0x81a05f,[[0,0,0,.53],[.094,h*.57,.14],[0,h,.28],[-.094,h*.57,.14]]);
    }
    const bloom = stem.at(.08,height*.95,0,0,-.2,.44);
    bloom.tube(0x517051,0,-.24,0,.012,.35,.009,3);
    bloom.tube(i%3 ? 0xff8821 : 0xffca3a,0,.108,0,.028,.112,.104,6,.7,0xffb524);
  }
}


function boardText(group,point,bearing) {
  if (!globalThis.document) return;
  const canvas = document.createElement('canvas');
  canvas.width=576; canvas.height=166;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#744334'; ctx.fillRect(0,0,576,166);
  ctx.strokeStyle='#fff0ca'; ctx.lineWidth=7;
  ctx.beginPath(); ctx.roundRect(6,6,564,154,18); ctx.stroke();
  ctx.fillStyle='#fff0ca'; ctx.font='bold 57px sans-serif';
  ctx.fillText('VISTA POINT',27,104,395);
  ctx.beginPath(); ctx.moveTo(455,126);ctx.lineTo(531,49);
  ctx.moveTo(471,49);ctx.lineTo(531,49);ctx.lineTo(531,109);
  ctx.lineJoin='round';ctx.lineWidth=16;ctx.stroke();
  const map = new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.71,1.63),new THREE.MeshLambertMaterial({map}));
  sign.name='Vista Point · turnoff';
  sign.position.copy(point);
  sign.rotation.y=bearing;
  sign.translateY(3.11);
  sign.translateZ(.123);
  group.add(sign);
  return sign;
}

// Rounded coastal paving, curb and planted island. Footprints run clockwise
// in XZ so the loft sides face outwards.
function outline(x,z,y,w,d,r,gain=1,steps=5) {
  const pts=[];
  for(let i=0;i<4;i++) {
    const cx=x+(i===1||i===2 ? 1 : -1)*(w/2-r), cz=z+(i<2 ? -1 : 1)*(d/2-r);
    for(let k=0;k<=steps;k++) {
      const a=(i-2+k/steps)*Math.PI/2;
      pts.push([cx+r*Math.cos(a),y,cz+r*Math.sin(a),gain]);
    }
  }
  return pts;
}
function pad(b,x,z,w,d,r,y,h,side,cap) {
  b.loft(side,outline(x,z,y-h,w,d,r,.4),outline(x,z,y,w,d,r),cap);
}
function curbLine(b,tint,x,z,w,d,r,y,t=.18) {
  const edge=outline(x,z,y,w,d,r);
  const inner=outline(x,z,y,w-t*2,d-t*2,r-t);
  for(let i=0;i<edge.length;i++) {
    const j=(i+1)%edge.length;
    b.face(tint,[edge[i],inner[i],inner[j],edge[j]]);
  }
}

function direction(b) {
  const line = [[-.19,0,-2.37],[-.19,0,.52],[.19,0,.52],[.19,0,-2.37]];
  const tip = [[-1.08,0,.39],[0,0,2.29],[1.08,0,.39]];
  b.face(paint,line);
  b.face(paint,tip);
}

function shrub(b,g,x,y,z,r,rand) {
  const leaf = [0x76914f,0x788f54,0x559164,0x477e60,0x507968][Math.floor(rand()*5)];
  const h=r*(.44+rand()*.35);
  b.ellipsoid(leaf,x,y+r*.37,z,r,h,r*.78,7,4,.119);
  b.distant.ellipsoid(leaf,x,y+r*.37,z,r*1.12,h,r*.91,4,2);
  g.shadow(x,z,1.51*r,1.27*r,.98*r,.72,r*.94);
}
function smallTree(b,g,x,z,height,rand) {
  const angle=rand()*TAU;
  const tree=b.at(x,.17,z,angle);
  const trunk=0x6b4838;
  const h=height;
  const stem=[.56,h*.44,.15];
  tree.rod(trunk,[0,-.47,0],[.03,h*.21,.04],h*.058,h*.04,6);
  tree.rod(trunk,[.03,h*.21,.04],stem,h*.041,h*.03,6);
  for(let j=0;j<4;j++) {
    const t=j*TAU/4+rand()*.65;
    const tip=[.79+h*.31*Math.cos(t),h*(.58+rand()*.14),h*.29*Math.sin(t)];
    tree.rod(0x75493c,stem,tip,h*.029,h*.014,5);
    tree.ellipsoid(j%2 ? 0x4c7858 : 0x527f54,tip[0],tip[1]+.56,tip[2],h*.288,h*.171,h*.263,8,4,.13);
  }
  tree.ellipsoid(0x60885c,.78,h*.81,.02,h*.367,h*.194,h*.369,9,5,.14);
  const silhouette=b.distant.at(x,.17,z,angle);
  silhouette.tube(trunk,0,-.14,0,h*.056,h*.58,h*.04,4);
  silhouette.ellipsoid(0x538158,.78,h*.72,.02,h*.608,h*.306,h*.56,7,3,.1);
  g.shadow(x,z,h*.091,h*.091,h*.65,.86,h*.22);
  g.shadow(x,z,h*.81,h*.71,h*.95,.31,h*.39,h*.53);
}

function turnout(group,b,pavement,rand) {
  const lane = (u,v,offset=0) => {
    const start = roadPoint(1326+48*v,10.98);
    const k = smooth(0,1,u);
    return [mix(start.x,44,u),mix(start.y-.003,54.56,k)+.079*Math.sin(Math.PI*u)+offset,
      mix(start.z,-1360-v*34,k)];
  };
  for(let j=0;j<12;j++) {
    const t=j/12, t1=(j+1)/12;
    for(let i=0;i<6;i++) {
      const v=i/6,v1=(i+1)/6;
      pavement.face(asphalt,[lane(t,v),lane(t1,v),lane(t1,v1),lane(t,v1)]);
    }
    for(const side of [0,1]) {
      const p=lane(t,side),q=lane(t1,side);
      const edging=[p,q,[q[0],50,q[2],.53],[p[0],50,p[2],.53]];
      b.face(stone,side?edging:edging.reverse());
      b.rod(granite,p,q,.18,.18,5);
      const line=side ? .975 : .024;
      pavement.face(paint,[lane(t,line,.03),lane(t1,line,.03),
        lane(t1,line+.005,.03),lane(t,line+.005,.03)]);
    }
  }
  const garden=[], soil=[];
  for(let i=0;i<32;i++) {
    const a=-i*TAU/32, u=.49+.427*Math.cos(a), v=.51+.284*Math.sin(a);
    garden.push(lane(u,v,-.18));
    soil.push(lane(u,v,.19));
  }
  b.loft(stone,garden,soil,0x898d53);
  for(let i=0;i<24;i++) {
    const [x,y,z]=lane(.49+(rand()-.5)*.61,.51+(rand()-.5)*.33,.21);
    shrub(b,pavement,x,y,z,.68+rand()*1.69,rand);
  }
  for(const [u,v,angle] of [[.42,.101,2.29],[.69,.913,-.973]]) {
    const [x,y,z]=lane(u,v,.058);
    direction(b.at(x,y,z,angle));
  }
  const station=1349, [x,y,z]=lane(.139,.487,.19);
  const bearing=-Math.atan(roadDX(station))-.211;
  const board=b.at(x,y,z,bearing);
  const area=pavement.at(x,y,z,bearing);
  for(const post of [-1.6,1.6]) {
    board.box(0x73543c,post,-.82,0,.18,3.65,.18);
    area.shadow(post,0,.22,.22,2.89);
  }
  board.box(brown,0,2.28,0,5.75,1.67,.21);
  b.distant.at(x,y,z,bearing).box(brown,0,2.28,0,5.75,1.67,.21);
  area.shadow(0,0,5.75,.21,3.95,.23,.66,2.29);
  const point=roadPoint(station).set(x,y,z);
  return boardText(group,point,bearing);
}

function standard(b,g,x,z) {
  const lamp=b.at(x,0,z);
  lamp.tube(0x404047,0,-.15,0,.213,.75,.149);
  lamp.tube(0x335850,0,.6,0,.126,5.43,.081);
  lamp.tube(copper,0,6,0,.128,.133,.239);
  lamp.tube(0xffedbb,0,6.13,0,.237,.52,.33);
  lamp.tube(0x385759,0,6.65,0,.46,.38,.04);
  g.shadow(x,z,.24,.24,6.42,.64,.52);
}
function compass(b,g,x,z) {
  const ring=g.at(x,0,z), bronze=0x556a63;
  ring.tube(0x9f785e,0,.018,0,8.17,.074,8.17,32,.64,0xca9964);
  ring.tube(0x956d53,0,.083,0,7.78,.033,7.78,32,.76,0xe3cba0);
  for(let i=0;i<16;i++) {
    const arm=ring.at(0,.13,0,i*TAU/16);
    const len=i%2===1 ? 4.59 : i%4===2 ? 5.65 : 7.19;
    arm.face(bronze,[[0,0,1.49],[-.55,0,2.9],[0,0,len]]);
    arm.face(0x9f7353,[[0,0,1.49],[0,0,len],[.55,0,2.9]]);
  }
  ring.tube(stone,0,.115,0,1.86,.47,1.79,12);
  ring.tube(granite,0,.59,0,1.89,.12,1.89,12);
  b.tube(0x986953,x,.71,z,1.34,.66,1.29,8);
  b.tube(0xbc9b77,x,1.35,z,1.39,.17,1.39,8);
  visitor(b.at(x,1.52,z,-.29),0,'point',bronze);
  g.shadow(x,z,3.46,3.46,1.45,.75,.88);
  g.shadow(x,z,.52,.47,3.25,.19,.31,1.5);
}

function terrace(b,fine,g,rand,visitors) {
  pad(g,94,-1345,111,29.4,7.1,0,7.8,stone,0xd2b596);
  curbLine(g,0x9c7059,94,-1345,108.6,27.05,6.16,.016,.39);
  b.box(stone,94,-.07,-1331.29,98,.76,.84,granite);
  b.box(0x805f51,94,.64,-1331.29,98,.075,.91);
  b.box(granite,94,.716,-1331.29,98,.121,1.02);
  b.distant.box(stone,94,-.07,-1331.29,98,.91,1.02,granite);
  g.shadow(94,-1331.29,98,.84,.81,.55,1.31);
  for(const side of [-1,1]) {
    const x=94+48.7*side;
    const wall=b.at(x,0,-1337.81);
    for(let i=0;i<9;i++) {
      const a=(i+.5)*Math.PI/18, r=6.6;
      const block=wall.at(side*r*Math.sin(a),0,r*Math.cos(a),side*a);
      block.box(stone,0,-.05,0,1.249,.76,.84);
      block.box(granite,0,.71,0,1.29,.129,1.02);
    }
    // A pedestrian spur from the bridge enters the west parapet beside
    // the turnout. Keep the full walkway clear between the capstones.
    const lengths=side<0 ? [[-1350.25,-1346.36],[-1343.64,-1337.75]] : [[-1350.25,-1337.75]];
    for(const [start,end] of lengths) {
      const z=(start+end)/2, span=end-start;
      b.box(stone,x+side*6.56,-.08,z,1.02,.92,span,granite);
      g.shadow(x+side*6.56,z,1.04,span,.92,.6,1.25);
    }
    if(side<0) for(const sign of [-1,1]) {
      b.box(stone,x-6.56,0,-1345+1.82*sign,1.13,.98,.93,granite);
      b.box(granite,x-6.56,.963,-1345+1.82*sign,1.19,.112,1.02);
    }
  }
  for(let i=0;i<58;i++) {
    const slab=fine.at(46+i*1.681,0,-1331.29);
    slab.box(i%2 ? 0xb88869 : 0xb4896d,0,.04,-.16,1.63,.54,.64);
    slab.box(0xbb977c,0,.56,-.15,1.64,.07,.67);
  }
  for(let i=0; i<15; i++) g.box(0xa78774,47+i*6.71,.002,-1345,.027,.009,27.1);
  for(let i=0; i<5; i++) g.box(0xb99b7d,94,.002,-1332-i*6.4,95,.009,.027);
  // The paired binoculars frame the bridge from pedestrian eye height.
  for(const [x,yaw] of [[72,-.41],[91,-.19],[113.68,-.225],[120.75,.28],[139,.45]]) {
    telescope(fine.at(x,.008,-1332.55,yaw));
    g.shadow(x,-1332.55,.54,.53,1.61,.56,.47);
  }
  for(const x of [52,72,92,128,142]) {
    bench(fine.at(x,0,-1341));
    g.shadow(x,-1341,2.22,.61,.87,.68,.64);
  }
  for(const x of [63,101,111.25,123.1,134.5]) {
    garden(fine.at(x,.008,-1332.15),3.52,rand);
    g.shadow(x,-1332.15,3.81,.79,.82,.68,.43);
  }
  for(const [x,z,id,yaw,pose] of [[62,-1333.96,1,-.38,'look'],[90,-1334,0,-.11,'point'],
    [91.2,-1333.49,3,-.09,'look'],[101,-1336.4,2,.47,'photo'],[143,-1334.42,4,-.68,'photo'],
    [98,-1343,0,-2.03,'look'],[99.2,-1344,1,-.61,'look'],[58,-1348,3,1.89,'point']]) {
    visitors.push({x,y:floor+.005,z,yaw,kind:pose==='photo' ? 'camera' : 'friend',style:id});
    g.shadow(x,z,.51,.47,1.7,.41,.46);
  }
  for(const x of [53,78,106,131]) {
    pad(g,x,-1351,16,7.1,3.29,.23,.27,stone,0x789353);
    for(let i=0;i<7;i++) shrub(b,g,x+(rand()-.5)*13,.21,-1351+(rand()-.5)*3.84,1.04+rand()*1.27,rand);
    if (x!==106) smallTree(b,g,x+2,-1351,7.22+rand()*2.13,rand);
  }
  for(const x of [46,68,92,117,142]) standard(b,g,x,-1355);
}

function restArea(b,near,g,rand) {
  // A one-way loop around the central shelter and compass, with short
  // crossings to the public terrace.
  pad(g,94,-1404,132,98,33,-.13,5.7,stone,asphalt);
  curbLine(g,0xc49e83,94,-1404,130.7,96.7,32.4,-.113,.72);
  pad(g,96,-1404,77,24,11.9,.017,.241,stone,0xc8ae8e);
  curbLine(g,0xdfb283,96,-1404,76.65,23.7,11.74,.024,.47);
  g.shadow(96,-1404,72,21,.23,.34,3.52);

  const house=b.at(85,0,-1404);
  for(const form of [house,b.distant.at(85,0,-1404)]) {
    form.box(0xddb489,0,-.23,0,23,4.09,10,0x754c3e);
    form.roof(0xb15740,0,3.93,0,25,2.76,12,.72);
    form.box(0x94513c,0,3.49,0,24.3,.47,11.4,0xa35f49,.59,true);
    form.box(0x995038,0,2.98,6,22.8,.42,4.69,true,.61,true);
  }
  for(let j=0;j<6;j++) {
    house.box(glass,-9.7+j*3.87,1.64,-5.06,2.46,1.21,.15);
    house.box(glass,-9.7+j*3.87,1.47,5.06,2.81,1.23,.15);
    house.tube(0x76463b,-10.8+j*4.31,0,8,.143,3.16);
  }
  for(const side of [-1,1]) {
    house.box(brown,side*11.49,0,1.28,.42,3.16,3.83);
    house.box(0x553732,side*11.67,.03,1.28,.29,2.94,3.41);
  }
  g.shadow(85,-1404,24,11,5.63,.77,2.2);
  g.shadow(85,-1397.9,22.7,4.18,3.32,.51,1.73);
  compass(near,g,115,-1404);
  pad(g,67.2,-1404,9.67,14.45,4.66,.28,.41,stone,0x738456);
  pad(g,128.1,-1404,7.48,10.56,3.52,.28,.41,stone,0x788d52);
  for(const x of [66.8,127.6]) {
    smallTree(b,g,x,-1404,7.74+rand()*1.61,rand);
    for(let i=0;i<11;i++) {
      const a=TAU*i/11;
      shrub(b,g,x+Math.cos(a)*2.35,.27,-1404+3.57*Math.sin(a),.85+rand()*1.29,rand);
    }
  }
  for(const x of [63,76,88,102,116,129]) {
    pad(g,x,-1448,11.92,5.1,2.33,.18,.42,stone,0x6e8a55);
    for(let i=0;i<5;i++) shrub(b,g,x+(rand()-.5)*9,.12,-1448+(rand()-.5)*2.43,.96+rand(),rand);
    if(x%2===0) smallTree(b,g,x-1.23,-1448,6.75+rand()*3.8,rand);
  }
  for(const [x,z] of [[66,-1393.7],[104,-1394.1],[105,-1414],[130,-1411],[44,-1422],[148,-1400]]) {
    standard(b,g,x,z);
  }
  for(const [x,z,a] of [[45,-1413,Math.PI],[46,-1400,Math.PI],[73,-1430,Math.PI/2],
    [110,-1430,Math.PI/2],[146,-1403,.03],[121,-1378,-Math.PI/2],[74,-1378,-Math.PI/2]]) {
    direction(g.at(x,-.089,z,a));
  }
  for(let j=0;j<14;j++) {
    const z=-1360.8-j*2.17;
    g.box(0xd1bb9c,100,-.101,z,4.48,.022,.81);
  }
  for(let j=0;j<7;j++) g.box(paint,47,-.105,-1409+j*1.99,12,.021,.759);

  const palette=[0x438e8d,0xe2c1a4,0xb95c46,0xd7d8c9,0x547191,0x35445d,0xc79041];
  const carRand=seeded(1822);
  for(const [row,start,n,dir] of [[-1438,57.2,23,1],[-1420,70,16,-1],[-1387,70,16,1],[-1366,54,24,-1]]) {
    for(let i=0;i<n;i++) {
      const x=start+i*3.22;
      if(Math.abs(x+1.61-100)<3.44) continue;
      const stripe=(row===-1366 && Math.abs(x-91)<4) ? 0x4a9ecf : 0xe1ceab;
      g.box(stripe,x,-.121,row,.121,.027,5.8);
      if(i===n-1 || carRand()>.58) continue;
      const yaw=(carRand()>.28 ? 0 : Math.PI)+dir*.046;
      const car=near.at(x+1.65,-.123,row,yaw);
      const base=g.at(x+1.65,-.123,row,yaw);
      parked(car,palette[Math.floor(carRand()*palette.length)],base,Math.floor(carRand()*3));
    }
  }
}

export function vistaPoint(group,sun,visitors,culling) {
  const rand=seeded(1962);
  const b=new BayForms(), details=new BayForms(), micro=new BayForms();
  const distant=new BayForms();
  b.distant=distant;
  const pavement=new Pavement(-18,-1481,189,sun);
  const sign=turnout(group,b,pavement,rand);
  const main=b.at(0,floor,0), near=details.at(0,floor,0), g=pavement.at(0,floor,0);
  main.distant=distant.at(0,floor,0);
  restArea(main,near,g,rand);
  terrace(main,micro.at(0,floor,0),g,rand,visitors);
  culling.tiles(pavement.mesh(group,'Vista Point · paths and traffic loop'),27);
  const gardens=b.mesh(group,'Vista Point · shelter and gardens');
  const panorama=distant.mesh(group,'Vista Point · from the bridge');
  const parkedCars=details.mesh(group,'Vista Point · car park and compass');
  const close=micro.mesh(group,'Vista Point · viewing scopes, visitors and poppies',false,true);
  culling.tiles(gardens,26);
  culling.tiles(panorama,39);
  culling.tiles(parkedCars,26,650);
  culling.tiles(close,17,261);
  return camera => {
    const eye=camera.position;
    const d=Math.hypot(eye.x-95,eye.z+1380,eye.y-floor)*2.36/camera.projectionMatrix.elements[5];
    gardens.visible=d<815 && gardens.geometry.drawRange.count>0;
    panorama.visible=d>=815 && panorama.geometry.drawRange.count>0;
    if(sign) sign.visible=d<520;
  };
}
