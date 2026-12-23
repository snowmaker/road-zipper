import { seeded } from './road.js';
import { Vessel, ivory, enamel, brass, steel, seal, rail, windowBlue, alert } from './bay-marine.js';

// The same manifest drives both construction distances. Keep the container
// silhouettes and colors stable as the camera comes alongside the ship.
function manifest(alternate) {
  const colors=[0x37989b,0xd56945,0x3f627c,0x295366,0x8db7ad,0xd38d46,0xa34e3d,0xe4b159,0xdee0cc];
  const feeder=alternate==='green';
  const rand=seeded(feeder ? 587 : alternate ? 981 : 340), stacks=[];
  for(let i=-3;i<=3;i++) {
    for(let j=0;j<6;j++) {
      const colorsAt=[], count=feeder ? (Math.abs(i)===2 ? 0 : 1+Math.floor(rand()*2)) : 2+Math.floor(rand()*3);
      for (let k=0;k<count;k++) colorsAt.push(colors[(rand()*colors.length)|0]);
      stacks.push({i,j,x:.3+i*13,z:(j-2.5)*3.56,colors:colorsAt});
    }
  }
  return stacks;
}

function containers(b,alternate) {
  const stacks=manifest(alternate), variation=seeded(6484);
  // Interior walls between neighboring stacks are never visible through
  // the narrow loading gaps. Show only the corrugated outside panels.
  for(const [s,{x,z,i,j,colors}] of stacks.entries()) {
    const h=colors.length;
    if(!h)continue;
    b.box(0x413c3f,x,10.588,z,12.77,h*3.07-.021,3.46,false);
    for(let k=0;k<h;k++) {
      const y=10.71+3.07*k, tint=colors[k], mark=variation();
      for(const side of [-1,1]) {
        const point=(dx,r,dz,gain=1)=>[x+dx*side,y+2.997*r,z+dz*side,gain];
        if((side<0 ? j===0 : j===5) || k>=stacks[s+side].colors.length) {
          const sidewall=[point(-6.31,0,1.795,.65),point(-6.31,1,1.795),
            point(6.31,1,1.795),point(6.31,0,1.795,.65)];
          b.panel(tint,sidewall,1,mark);
        }
        if(i===side*3 || k>=stacks[s+side*6].colors.length) {
          const end=[point(6.48,0,-1.756,.61),point(6.48,1,-1.756),
            point(6.48,1,1.756),point(6.48,0,1.756,.61)];
          b.panel(tint,end,2,mark);
        }
      }
      if(k===h-1) {
        b.panel(tint,[[x-6.41,y+2.997,z-1.761],[x-6.41,y+2.997,z+1.761],
          [x+6.41,y+2.997,z+1.761],[x+6.41,y+2.997,z-1.761]],3,mark);
      }
    }
  }
}

// A small sign-painter alphabet. The central, straight portion of the hull
// is a convenient place for a single block of cream enamel lettering.
const letters={
  A:[[[0,0],[.26,1],[.48,1],[.76,0]],[[.11,.36],[.64,.36]]],
  C:[[[.7,.8],[.53,.975],[.19,.975],[.04,.808],[.04,.19],[.213,.026],[.53,.026],[.7,.2]]],
  E:[[[.69,.972],[.052,.972],[.052,.029],[.69,.029]],[[.058,.51],[.59,.51]]],
  F:[[[.69,.973],[.058,.973],[.058,0]],[[.06,.52],[.59,.52]]],
  I:[[[.33,.978],[.33,.018]],[[.071,.971],[.59,.971]],[[.071,.029],[.59,.029]]],
  O:[[[.15,.975],[.54,.975],[.695,.811],[.695,.19],[.55,.026],[.15,.026],[.011,.19],[.011,.81],[.15,.975]]],
  P:[[[.047,0],[.047,.971],[.551,.971],[.693,.836],[.693,.606],[.551,.458],[.047,.458]]],
  S:[[[.67,.855],[.534,.975],[.177,.975],[.03,.824],[.03,.677],[.18,.539],[.546,.461],[.69,.319],[.69,.173],[.535,.026],[.166,.026],[.032,.157]]],
  U:[[[.025,1],[.025,.196],[.184,.026],[.535,.026],[.695,.196],[.695,1]]]
};
letters.Q=[...letters.O,[[.4,.269],[.795,-.078]]];

function nameplate(b,text) {
  const mark=b.vertex;
  const size=4.61,space=6.38,thick=.421;
  for(let i=0;i<text.length;i++) {
    const center=space*(i-(text.length-1)*.5);
    for(const path of letters[text[i]]) {
      for(let j=1;j<path.length;j++) {
        const [x,y]=path[j-1],[a,c]=path[j],len=Math.hypot(a-x,c-y);
        const dx=(a-x)/len, dy=(c-y)/len;
        const point=(u,v,t,s)=>[
          center+size*(u-.35)+thick*(dx*t-dy*s),
          3.047+size*v+thick*(dy*t+dx*s),.054
        ];
        b.face(ivory,[point(x,y,-.41,-1),point(a,c,.41,-1),point(a,c,.41,1),point(x,y,-.41,1)]);
      }
    }
  }
  for(const sign of [-1,1]) {
    b.box(0xefa94b,sign*34,5.47,0,16.86,.238,.065);
    b.box(ivory,sign*34,5.907,0,16.86,.094,.064);
  }
  b.decal(mark);
}

// Draw a gull on the funnel band. Its wings remain legible at a distance.
function wing(b) {
  b.face(ivory,[[-2.37,.28,.011],[-.62,.61,.011],[.19,-.17,.011],[-.64,.24,.011]]);
  b.face(ivory,[[-.42,-.08,.011],[.87,.64,.011],[2.42,.31,.011],[.96,.27,.011],[.11,-.52,.011]]);
}

const stations=[
  [-76.1,8.227,0],[-75.64,9.95,0],[-73.54,11.5,0],[-69,12.52,0],
  [-62,12.96,0],[-56,13,0],[0,13,0],[43,13,0],[49,12.93,.04],[55,12.31,.26],
  [61.4,11.25,.53],[67.5,9.42,.98],[72.2,7.04,1.36],[75.1,4.31,1.65],
  [76.38,2.09,1.87],[76.72,.39,1.99]
];

function hull(b,paint,caption) {
  const path=[];
  for(const [x,w,h] of stations) path.push([x,-w,h]);
  for(const [x,w,h] of stations.slice().reverse()) path.push([x,w,h]);
  const ring=(y,beam,stern,prow,curve,ao)=>path.map(([x,z,r])=>[
    x<0 ? x+stern*Math.max(0,-x-54)/22.1 : x-prow*Math.max(0,x-45)/31.72,
    y+r*curve,z*beam,ao]);
  let prev=ring(-5.11,.781,7.9,6.1,0,.41);
  for(const [tint,y,w,stern,bow,rise,ao] of [
    [0x96493b,-.16,.964,5.8,3.87,0,.67],
    [0xba4d3a,1.76,1,4.22,3.12,0,1],[0xc6533d,2.18,1,3.6,2.92,0,.98],
    [paint,7.95,1,.82,.813,.69,1],[paint,9.3,1,.32,.27,.87,.91],
    [0xb54f31,9.74,1.002,.23,.19,.93,.81],[0xe68140,10.47,1.003,0,0,1,1],
    [brass,10.599,1.004,0,0,1,1]
  ]) {
    const top=ring(y,w,stern,bow,rise,ao);
    b.skin(tint,prev,top);
    prev=top;
  }
  for(let i=1;i<stations.length;i++) {
    const [x,w,h]=stations[i-1],[a,d,c]=stations[i];
    b.face(0xab6951,[[x,10.594+h,-w],[x,10.594+h,w],[a,10.594+c,d],[a,10.594+c,-d]]);
  }
  for(const side of [-1,1]) {
    nameplate(b.at(0,0,side*13,side<0 ? Math.PI:0),caption);
    // Waterline draft marks and the load line near the bow.
    const draught=b.at(46,0,side*13.06,side<0 ? Math.PI:0);
    for(let i=0;i<12;i++) draught.box(ivory,0,.56+.47*i,0,i%3 ? .46 : .91,.128,.067);
    draught.at(.234,6.32,0).ring(enamel,.465,.074,false,11,4);
    draught.box(enamel,.234,6.25,0,1.47,.123,.106);
    b.box(0x533c39,-69.4,10.42,side*9.8,7.31,.27,1.88);
  }
}

function guardrail(b,points,spacing=5,tint=ivory) {
  for(let i=1;i<points.length;i++) {
    const from=points[i-1],to=points[i];
    const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
    const count=Math.ceil(Math.hypot(dx,dz)/spacing);
    for(let j=0;j<count;j++) {
      b.tube(tint,from[0]+dx*j/count,from[1]+dy*j/count-.04,from[2]+dz*j/count,.066,1.19,.064,4);
    }
    for(const h of [.57,1.07]) b.rod(tint,[from[0],from[1]+h,from[2]],
      [to[0],to[1]+h,to[2]],h<1 ? .045 : .077,undefined,4);
  }
}

function anchors(b,deck) {
  for(const side of [-1,1]) {
    const chain=b.at(63.21,7.56,side*10.706,side<0 ? Math.PI-.291 : .291);
    chain.rod(seal,[0,0,-.19],[0,0,.17],1.24,1.24,13);
    chain.at(0,0,.201).ring(0xb9b3a2,1.18,.142,false,13,4);
    chain.rod(rail,[0,.42,.33],[0,-2.31,.368],.231,.205,8);
    chain.rod(rail,[-.88,.01,.296],[.88,.01,.296],.148,.149,6);
    for(const s of [-1,1]) {
      chain.rod(rail,[0,-2.31,.364],[s*1.03,-1.463,.42],.226,.158,6);
      chain.rod(steel,[s*.89,-1.581,.42],[s*1.13,-1.185,.46],.416,.015,4);
    }
    const line=[];
    for(const [x,w,y] of stations) line.push([x,10.594+y,(w-.227)*side]);
    guardrail(b,line);
    for(const x of [56,62.7]) {
      const z=side*(x===56 ? 6.78 : 5.97);
      b.box(deck,x,12.673,z,4.18,.213,2.3);
      for(const d of [-1.04,1.04]) {
        b.tube(seal,x+d,12.86,z,.468,1.16,.425);
        b.tube(steel,x+d,14,z,.603,.196,.59);
      }
    }
    b.tube(seal,67.8,12.635,side*2.63,1.021,1.74,1.03,11);
    b.tube(rail,67.8,14.36,side*2.63,1.17,.227,1.17,11);
    for(let i=0;i<5;i++) b.tube(0x765341,67.8,13.036+i*.187,side*2.63,1.055,.153,1.055,10);
  }
  guardrail(b,[[-76.1,10.59,-8.01],[-76.1,10.59,8.01]],4.2);
}

function wheelhouse(b,paint) {
  // Accommodation block. Recess the panes into ivory borders and let the
  // decks overhang them, then step out to the broad navigation bridge.
  const house=b.at(-57,10.59,0);
  house.plate(0xe9cdac,0,0,0,17.36,15.76,19.64,.47);
  for(let i=0;i<4;i++) {
    const y=i*3.8;
    house.plate(0xb29276,0,y,0,17.45,.41,19.73,.44);
    house.plate(enamel,0,y+3.37,0,18.53,.38,21.36,.68,true,.81,true);
    for(let j=-2;j<=2;j++) {
      const x=j*3.11;
      house.box(0x857262,x,y+1.045,0,1.538,1.34,19.72);
      house.box(windowBlue,x,y+1.193,0,1.228,1.055,19.91,true,1.28);
      house.box(ivory,x,y+2.27,0,1.621,.148,20.18);
      if(i>1) {
        house.box(0x846a58,0,y+1.013,x,17.61,1.228,1.861);
        house.box(windowBlue,0,y+1.131,x,17.82,.992,1.652,true,1.26);
      }
    }
    for(const s of [-1,1]) {
      if(!i) continue;
      guardrail(house,[[-8.81,y,s*10.461],[8.94,y,s*10.461]],3.6);
      house.box(0xd9b795,s*8.3,y+.123,0,.774,3.69,20.17);
      if(i===2) house.at(5.35,8.744,10.574*s).ring(alert,.471,.13,true,12,4);
    }
  }
  // Wide bridge wings and angled glazing.
  house.plate(ivory,1,15.487,0,19.77,.986,27.229,.71,0xc8a887,.63,true);
  house.plate(seal,1,16.46,0,15.686,2.418,24.27,.54);
  house.plate(windowBlue,1,16.684,0,15.78,1.861,24.36,.491,seal,1.56);
  house.plate(enamel,1,18.789,0,18.51,.879,26.86,.889,true,.76,true);
  house.plate(0xd9c7ad,1,19.615,0,17.6,.143,25.69,.851,0xae6043);
  for(const side of [-1,1]) {
    for(let i=-3;i<=3;i++) {
      house.box(ivory,1+i*2.325,16.42,12.2*side,.178,2.46,.223);
    }
    for(let i=-5;i<=5;i++) {
      house.box(ivory,1+side*7.913,16.42,i*2.229,.183,2.46,.171);
    }
    for(const x of [-7.68,8.66]) {
      house.rod(ivory,[x,11.876,9.24*side],[x,15.79,13.091*side],.36,.528,4);
    }
    house.box(paint,5.931,15.68,13.576*side,5.799,.721,.307);
    house.tube(side>0 ? 0x2bcc98 : 0xf84830,7.68,16.396,13*side,.291,.508,.274);
    guardrail(house,[[-7.289,19.75,12.377*side],[9.088,19.75,12.377*side]],3.4);
    house.tube(rail,-4.48,19.676,6.761*side,.419,1.475,.414);
    house.ellipsoid(enamel,-4.48,21.845,6.761*side,1.36,1.34,1.36,10,5);
    house.tube(steel,2,19.62,3.617*side,.153,5.56,.11,6);
  }
  // One radar mast, two antennae and a large rotating-array silhouette.
  house.tube(enamel,2,19.62,0,.537,8.475,.266,8);
  house.box(steel,2,24.707,0,1.23,.37,10.101);
  house.box(ivory,2,27.089,0,1.28,.46,6.747);
  house.tube(brass,2,27.861,0,.406,.473,.334);
  house.burgee(0xe15736,2,28.21,.1,3.07,1.426);
  // Red rescue launches set under hooked davits on the promenade.
  for(const s of [-1,1]) {
    const launch=house.at(-3.36,8.697,s*11.791);
    launch.ellipsoid(0xb44426,0,0,0,3.77,1.007,1.401,12,5);
    launch.ellipsoid(0xfd792e,-.06,.361,0,3.748,1.071,1.338,14,5);
    launch.plate(alert,.42,.961,0,3.05,1.136,1.643,.466);
    launch.plate(seal,.42,1.354,0,3.09,.493,1.69,.246);
    launch.plate(enamel,.42,2.066,0,3.172,.184,1.761,.33);
    for(const d of [-1,1]) {
      launch.rod(steel,[d*2.431,-.636,-s*1.276],[d*2.431,2.994,-s*1.276],.17);
      launch.rod(enamel,[d*2.431,2.997,-s*1.276],[d*2.431,2.597,s*.417],.236,.16);
      launch.rod(seal,[d*2.431,2.654,0],[d*2.431,.75,0],.063);
    }
  }
}

function funnel(b,alternate) {
  const stack=b.at(-69.68,10.6,0);
  const body=alternate ? 0x218384 : 0xd35035;
  stack.plate(0x614341,0,0,0,7.906,1.103,9.131,.77);
  stack.plate(body,0,.786,0,6.218,15.79,8.27,.68);
  stack.plate(0xf2b15f,0,16.559,0,6.229,.731,8.318,.56);
  stack.plate(seal,0,17.19,0,6.424,2.479,8.361,.43,0x26313c);
  for(const s of [-1,1]) {
    stack.tube(seal,-1,19.47,s*1.726,1.242,1.51,1.252,8,.72,0x141b24);
    stack.tube(rail,-1,20.94,s*1.726,1.307,.151,1.312,8,1,0x111a21);
    wing(stack.at(.02,13.223,s*4.18,s<0 ? Math.PI:0));
    for(let i=0;i<7;i++) stack.box(0x424349,-.09,3.91+i*.478,s*4.166,4.432,.224,.101);
  }
}

function forecastle(b,paint) {
  const fore=b.at(0,0,0);
  const bottom=[[49,10.48,-11.77],[61.8,10.48,-10.92],[68,10.48,-8.56],[74.53,10.48,-4.38],
    [76.39,10.48,-.31],[76.39,10.48,.31],[74.53,10.48,4.38],[68,10.48,8.56],
    [61.8,10.48,10.92],[49,10.48,11.77]];
  const crest=bottom.map(([x,y,z])=>[x,12.727,z]);
  fore.loft(paint,bottom,crest,0x9c5c42);
  fore.tube(seal,61.72,12.72,0,.861,.446,.861);
  fore.tube(ivory,61.72,13.16,0,.454,8.19,.257,8);
  fore.box(enamel,61.72,19.54,0,1.091,.34,7.31);
  fore.tube(brass,61.72,21.216,0,.32,.628,.298);
  for(const s of [-1,1]) {
    fore.rod(steel,[58.993,12.739,s*2.191],[61.72,19.571,0],.117,.103,5);
    fore.rod(steel,[73,12.739,s*1.68],[61.72,20.17,0],.046,.036,4);
    fore.tube(rail,61.72,19.88,3.38*s,.254,.42,.211,6);
    fore.rod(ivory,[49.047,12.83,10.86*s],[49.047,12.83,2.99*s],.162);
  }
  for(let i=0;i<8;i++) fore.box(steel,47.968+i*.137,10.781+i*.226,0,.338,.142,1.81);
  fore.burgee(0xf5a730,61.72,21.161,0,2.47,1.308);
}

// Acacia carries her own cranes for ports with smaller facilities. Both
// booms are secured fore and aft over the lower container stacks.
function cranes(b,near=false) {
  const paint=0xe6a231, trim=0xf9cc59, joint=0x554945;
  for(const side of [-1,1]) {
    const crane=b.at(.3+26*side,10.59,0,side<0 ? Math.PI:0);
    crane.tube(0xb46c22,0,0,0,2.82,1.21,2.74,8);
    crane.tube(paint,0,.94,0,2.578,9.7,1.91,8);
    crane.box(paint,-1.721,10.14,0,5.88,4.719,5.11);
    crane.box(windowBlue,.931,11.198,0,2.536,2.66,5.64);
    crane.box(trim,.733,13.845,0,3.254,.379,5.907);
    crane.rod(paint,[.19,10.777,0],[16.91,19.13,0],1.198,.663,4);
    crane.rod(trim,[-2.14,14.396,0],[-3.08,21.201,0],.86,.633,4);
    crane.rod(joint,[-3.036,21.211,0],[16.94,19.41,0],.096,.098,4);
    if(!near)continue;
    for(const d of [-1,1]) {
      crane.rod(joint,[-3.04,21.299,.46*d],[6.977,14.81,.57*d],.072,.067,4);
      crane.rod(paint,[-3.04,21.122,.441*d],[.213,14.48,.53*d],.311,.273,4);
      crane.rod(joint,[16.893,19.301,.418*d],[16.89,13.38,.09*d],.053,.048,4);
      crane.box(enamel,.49,11.139,d*2.824,.158,2.804,.1);
      crane.box(rail,-2.44,.89,d*1.087,.163,9.32,.152);
    }
    crane.box(joint,16.89,12.56,0,.836,.94,.74);
    for(let i=0;i<13;i++) crane.box(steel,-2.57,1.36+i*.727,0,.144,.127,2.17);
    crane.tube(joint,0,9.743,0,2.027,.463,2.19);
    crane.rod(brass,[-3.106,21.2,-.93],[-3.106,21.2,.93],.596,.596,9);
    crane.rod(brass,[16.924,19.206,-.88],[16.924,19.206,.88],.689,.689,9);
  }
}

function distantSuperstructure(b,paint,blueFunnel) {
  const house=b.at(-57,10.59,0);
  house.box(0xe6c8a5,0,0,0,17.36,15.76,19.64);
  for(let i=0;i<4;i++) {
    house.box(enamel,0,i*3.8+3.37,0,18.53,.38,21.36);
    for(let j=-2;j<=2;j++)house.box(windowBlue,j*3.11,i*3.8+1.12,0,1.51,1.18,20.13);
  }
  house.box(ivory,1,15.487,0,19.77,.986,27.229,true,.77,true);
  house.box(windowBlue,1,16.46,0,15.786,2.418,24.27);
  house.box(enamel,1,18.789,0,18.51,.879,26.86,true,.76,true);
  house.tube(enamel,2,19.62,0,.537,8.475,.266,5);
  house.box(steel,2,24.707,0,1.23,.37,10.101);
  for(const s of [-1,1]) {
    house.ellipsoid(enamel,-4.48,21.845,s*6.761,1.36,1.34,1.36,6,3);
    house.ellipsoid(alert,-3.36,9.153,s*11.791,3.77,1.33,1.374,7,3);
    house.box(seal,-3.23,10.05,s*11.791,3.06,.61,1.673);
    house.tube(rail,-4.48,19.676,6.761*s,.419,1.475,.414,4);
  }
  b.box(blueFunnel ? 0x218384 : 0xd35035,-69.68,10.6,0,6.218,16.79,8.27);
  b.box(seal,-69.68,27.39,0,6.424,2.78,8.361);
  b.box(paint,59,10.54,0,19.94,2.19,16.43,0x9c5c42);
  b.tube(ivory,61.72,12.71,0,.53,9.14,.257,5);
  b.box(enamel,61.72,19.54,0,1.091,.34,7.31);
}

export function freighter(alternate) {
  const b=new Vessel();
  const feeder=alternate==='green';
  const paint=feeder ? 0x257060 : alternate ? 0x216975 : 0x28436a;
  hull(b,paint,feeder ? 'ACACIA' : alternate ? 'SEQUOIA' : 'PACIFIC');
  containers(b,alternate);
  return b.levels(()=>{
    if(feeder)cranes(b);
    distantSuperstructure(b,paint,alternate && !feeder);
  },()=>{
    if(feeder)cranes(b,true);
    forecastle(b,paint);
    anchors(b,0xb9855f);
    wheelhouse(b,paint);
    funnel(b,alternate && !feeder);
  });
}
