import { smooth, mix } from './road.js';
import { TAU } from './bay-forms.js';
import { Vessel, ivory, enamel, brass, steel, seal, rail, teak, windowBlue, alert } from './bay-marine.js';

// Forward is local +X. The transom, bilge and sheer are laid out from a
// set of boat stations. The third value is the rise at the bow and stern.
const offsets=[
  [-6.86,1.19,.112],[-6.46,1.45,.064],[-5.92,1.67,0],[-5.32,1.84,0],
  [-4.6,1.99,0],[-3.91,2.08,0],[-3.18,2.144,0],[-2,2.186,0],[-.73,2.17,0],
  [.77,2.119,0],[1.82,2.016,.011],[3.08,1.816,.047],[4.29,1.493,.107],
  [5.3,1.079,.165],[6.11,.663,.231],[6.68,.271,.301],[7,.016,.342]
];

function hull(b,paint,distant=false) {
  const keel=0x883e34;
  const path=[];
  const stations=distant?offsets.filter((p,i)=>i%2===0):offsets;
  for(const [x,w,h] of stations) path.push([x,-w,h]);
  for(const [x,w,h] of stations.slice().reverse()) path.push([x,w,h]);
  const ring=(y,w,l,curve,gain)=>path.map(([x,z,rise])=>[x*l,y+curve*rise,z*w,gain]);
  let prev=ring(-1.23,.58,.84,0,.36);
  if(distant) {
    const base=ring(.115,.926,.962,.05,.86);
    const rim=ring(1.534,1,1,.97,1),deck=ring(1.73,1,1,1,1);
    b.skin(keel,prev,base);
    b.skin(paint,base,rim);
    b.skin(ivory,rim,deck);
    b.face(teak,deck.reverse());
    return;
  }
  for(const [tint,y,w,l,curve,gain] of [
    [keel,-.33,.836,.936,0,.65],[keel,.074,.921,.962,.05,.87],
    [ivory,.158,.931,.964,.074,.92],[paint,.46,.96,.973,.31,.78],
    [paint,1.3,.994,.992,.84,1],[brass,1.356,.996,.993,.85,1],
    [paint,1.534,1,1,.97,.9],[ivory,1.66,1.013,1.002,1,1],
    [0x834b36,1.697,1.012,1.002,1,1],[teak,1.73,1,1,1,1]
  ]) {
    const next=ring(y,w,l,curve,gain);
    b.skin(tint,prev,next);
    prev=next;
  }
  for(let i=0;i<offsets.length-1;i++) {
    const [x,w,h]=offsets[i], [a,d,k]=offsets[i+1];
    const inset=x>=-5.92 && x< -3.18 ? 1.025 : 0;
    for(const sign of [-1,1]) {
      const deck=[[x,1.73+h,sign*inset,.63],[x,1.73+h,sign*w,1.02],
        [a,1.73+k,sign*d,1.02],[a,1.73+k,sign*inset,.63]];
      b.face(0xdebb87,sign===1 ? deck : deck.reverse());
    }
  }
  // Teak cockpit below deck, steps down to the companionway and two
  // curved sea-green cushions sheltered below the lifelines.
  b.box(0x875138,-4.55,1.03,0,2.77,.21,2.06,0xbb865b);
  for(const z of [-1.01,1.01]) {
    b.box(teak,-4.55,1.21,z,2.77,.55,.109,0xcd9e68);
    b.plate(ivory,-4.59,1.746,z*1.23,2.53,.17,.54,.131);
    b.plate(0x269490,-4.59,1.912,z*1.23,2.44,.117,.51,.123);
    b.plate(0x1b6566,-4.61,1.91,z*1.43,2.49,.168,.11,.048);
    b.tube(seal,-3.34,1.677,z*1.683,.173,.153);
    b.tube(steel,-3.34,1.831,z*1.683,.117,.187);
    b.tube(rail,-3.34,2.014,z*1.683,.157,.04);
  }
  for(let i=-5;i<=5;i++) b.box(0x815036,-4.55,1.24,.171*i,2.77,.009,.017);
  for(const x of [-5.91,-3.17]) b.box(0x935732,x,1.17,0,.08,.572,2.12,0xe2a268);
}

function cabin(b,paint) {
  b.plate(0xb08766,-.13,1.714,0,6.34,.092,2.89,.31);
  b.plate(ivory,-.16,1.8,0,6.06,.323,2.74,.33);
  b.plate(seal,-.19,2.12,0,5.81,.389,2.51,.29);
  b.plate(windowBlue,-.19,2.164,0,5.82,.301,2.53,.29,0x375d72,1.31);
  b.plate(enamel,-.22,2.498,0,6.02,.176,2.71,.42,true,.67,true);
  b.plate(ivory,-.22,2.67,0,5.84,.037,2.5,.34);
  b.plate(seal,1.873,2.707,0,1.03,.081,1.24,.12,windowBlue);
  b.plate(0x8d543b,-2.34,2.707,0,1.26,.086,1.31,.14,teak);
  b.box(seal,-3.19,1.534,0,.114,.95,.98);
  b.box(teak,-3.257,1.54,0,.036,.914,.879);
  for(let i=0;i<6;i++) b.box(0x805037,-3.283,1.62+i*.125,0,.028,.032,.816);
  for(const z of [-1,1]) {
    for(const x of [-2.617,-1.50,-.39,.74,1.85]) {
      const pillar=b.at(x,2.12,1.267*z,0,0,.13);
      pillar.box(ivory,0,-.03,0,.077,.44,.07);
      pillar.box(paint,0,-.18,-.095*z,.83,.054,.037);
    }
    const handleZ=.963*z;
    b.rod(teak,[-1.28,2.823,handleZ],[.42,2.823,handleZ],.042);
    for(const x of [-1.28,.42]) b.tube(brass,x,2.705,handleZ,.047,.135,.032,5);
  }
}

function lines(b) {
  // Stanchions and lifelines. The lower wire thins at the bow.
  for(const side of [-1,1]) {
    let prev;
    for (const i of [0,2,4,6,8,10,12,14,16]) {
      const [x,width,rise]=offsets[i];
      const y=1.72+rise, z=side*Math.max(.031,width-.107);
      const high=i===16 ? .73 : .62;
      const top=[x,y+high,z], middle=[x,y+high*.54,z];
      b.rod(steel,[x,y-.02,z],top,.026,.021,5);
      if(prev) {
        b.rod(steel,prev.top,top,i>12 || i<3 ? .027 : .017,undefined,4);
        b.rod(rail,prev.middle,middle,.012,.012,3);
      }
      prev={top,middle};
    }
    for(const [x,y,z] of [[-6.37,1.807,1.02],[5.83,1.951,.49]]) {
      b.rod(rail,[x-.12,y,z*side],[x-.12,y+.118,z*side],.048);
      b.rod(rail,[x+.12,y,z*side],[x+.12,y+.118,z*side],.048);
      b.rod(steel,[x-.23,y+.12,z*side],[x+.23,y+.12,z*side],.046,.046,5);
    }
    b.tube(side>0 ? 0x42bb94 : 0xd24b2b,6.11,2.468,side*.56,.084,.139,.082);
  }
  b.rod(steel,[-6.86,2.451,-1.089],[-6.86,2.451,1.089],.031);
  b.rod(rail,[-6.86,2.154,-1.089],[-6.86,2.154,1.089],.019);
  // A life ring to port and bathing ladder astern.
  b.at(-6.929,2.093,-.622,Math.PI/2).ring(alert,.302,.079,true,20,6);
  for(const z of [.32,.931]) {
    b.rod(steel,[-6.93,.36,z],[-6.93,1.819,z],.042);
    b.rod(steel,[-6.93,1.819,z],[-6.61,1.819,z],.042);
  }
  for(let i=0;i<4;i++) b.box(teak,-6.95,.433+.369*i,.623,.163,.051,.614);
  b.tube(steel,-6.84,1.81,.106,.034,1.34,.028,6);
  b.burgee(0x337c95,-6.84,3.15,.11,.83,.476);
}

function stays(b) {
  b.tube(steel,.821,2.69,0,.193,.312,.16,8);
  b.rod(rail,[.82,17.91,0],[-6.43,1.91,-.81],.017,.017,4);
  for(const s of [-1,1]) {
    b.rod(steel,[.832,9.16,0],[.901,9.12,1.47*s],.047,.041,5);
    b.rod(rail,[.83,17.63,0],[.901,9.12,1.47*s],.016,.016,4);
    b.rod(rail,[.901,9.12,1.47*s],[.618,1.743,2.013*s],.019,.019,4);
    b.rod(rail,[.97,9.12,1.47*s],[1.77,1.763,1.938*s],.016,.016,4);
  }
  b.rod(brass,[-2.1,3.21,.44],[-1.18,2.74,.93],.022);
  b.rod(0x814636,[-4.78,3.211,.88],[-3.37,1.846,1.59],.021);
}

// The two levels sample the same curved cloth, including the colored stripe
// and the changing wind load. This keeps both sails on the same tack when
// a different boat slides through the camera's focus distance.
function canvas(b,paint,distant=false) {
  for(const jib of [false,true]) {
    const base=jib ? 2.419 : 3.368;
    const height=jib ? 13.97 : 14.35;
    const arc=(u,v) => {
      const fore=jib ? mix(1.223,1.469,v) : .675;
      const chord=jib ? 5.411*(1-v)+.067 : -5.924*(1-v)-.159;
      const curvature=Math.max(0,Math.sin(Math.PI*u));
      const lift=1-.73*v;
      const belly=curvature*lift*(jib ? .76 : .947*smooth(0,.24,v));
      const twist=jib ? .47*(1-u) : .932*u;
      return [fore+u*chord,base+v*height+(jib ? .42*(1-v)*(1-u):0),
        (twist+belly)*(1-v),.82+.19*v+.069*u];
    };
    const strips=distant?[0,.24,.51,.689,.826,1]:[0,.014,.081,.169,.176,.343,.35,.518,.525,.677,.689,.826,.841,.96,1];
    const width=distant?4:9;
    const edge=v=>Array.from({length:width+1},(_,j)=>arc(j/width,v));
    let lower=edge(0);
    for(let i=1;i<strips.length;i++) {
      const v=strips[i], upper=edge(v);
      const tint=v===.826 ? (jib ? 0xe7ae62 : paint) : distant ? 0xfff8e8
        : i===1 || i===14 || i===10 || i===12 ? 0xe3a54e
        : i===4 || i===6 || i===8 ? 0xe7ddc4 : 0xfff8e8;
      b.skin(tint,lower,upper,false,(j,top)=>{
        const u=j/width, k=top ? v : strips[i-1];
        const weight=(1-k)*Math.sin(Math.PI*k)*Math.sin(Math.PI*u);
        return [weight*2.66,u+k*.44,0,0];
      });
      lower=upper;
    }
    if(distant)continue;
    for(const u of [0,1]) b.rod(0xddcbb1,arc(u,0),arc(u,1),.037,.031,5);
    if(jib) b.rod(0xab744b,arc(0,0),[-2.21,1.76,1.84],.018,.018,4);
  }
}

function helm(b,index,distant=false) {
  const skin=[0xdf9967,0x995337,0xffc492,0xbe7347][index];
  const hair=[0x653c36,0x392632,0x935037,0x3a2b33][index];
  const cap=[enamel,0xf8b44f,enamel,0x397b85][index];
  const shirt=[0x247486,ivory,0x2b5777,0x258080][index];
  const pants=0x374556;
  if(distant) {
    b.tube(pants,-5.22,1.68,-.21,.217,.48,.189,4);
    b.tube(alert,-5.26,2.12,-.21,.241,.48,.319,5);
    b.tube(skin,-5.17,2.59,-.21,.205,.34,.219,5);
    b.tube(cap,-5.17,2.92,-.21,.243,.216,.151,5);
    return;
  }
  const wheel=b.at(-4.763,2.172,-.21,Math.PI/2);
  wheel.ring(teak,.39,.031,false,20);
  for(let i=0;i<6;i++) {
    const a=i*TAU/6;
    wheel.rod(steel,[0,0,0],[.39*Math.cos(a),.39*Math.sin(a),0],.018);
  }
  wheel.rod(brass,[0,0,-.067],[0,0,.246],.084,.074,8);
  b.tube(rail,-4.547,1.24,-.21,.093,1.044,.103,8);
  b.tube(enamel,-4.547,2.231,-.21,.182,.169,.164,9,1,seal);
  b.tube(brass,-4.547,2.404,-.21,.15,.018,.15,8,1,windowBlue);

  // Wide stance, soft knees and one hand kept on the wheel during a wave.
  for(const s of [-1,1]) {
    const x=-5.27+.087*s, z=-.21+s*.178;
    b.ellipsoid(0x6b493a,x+.03,1.258,z,.21,.012,.129,7,3);
    b.ellipsoid(ivory,x+.019,1.312,z,.167,.071,.11,8,4);
    b.rod(pants,[x,1.333,z],[-5.181,1.677,z],.091,.115,7);
    b.rod(pants,[-5.181,1.659,z],[-5.26,2.087,z-.061*s],.113,.149,7);
  }
  b.ellipsoid(pants,-5.251,2.068,-.21,.196,.167,.275,9,4);
  b.tube(shirt,-5.232,2.046,-.21,.217,.496,.26,9);
  b.ellipsoid(shirt,-5.222,2.484,-.21,.212,.144,.314,10,4);
  b.ellipsoid(alert,-5.277,2.317,-.21,.252,.335,.319,12,6);
  b.tube(seal,-5.284,2.166,-.21,.279,.069,.297,10);
  b.ellipsoid(0xff812d,-5.311,2.536,-.21,.197,.139,.288,10,4);
  b.box(0xffec98,-5.51,2.371,-.21,.045,.073,.31);

  for(const s of [-1,1]) {
    const start=b.vertex;
    const shoulder=[-5.224,2.475,-.21+.256*s];
    const elbow=[-5.035,2.244,-.21+.38*s];
    const hand=[-4.776,2.35,-.21+.345*s];
    b.ellipsoid(shirt,...shoulder,.118,.128,.115,7,4);
    b.rod(shirt,shoulder,elbow,.111,.095,8);
    b.ellipsoid(shirt,...elbow,.096,.094,.093,7,3);
    b.rod(shirt,elbow,hand,.084,.063,7);
    b.rod(ivory,[-4.879,2.307,-.21+.364*s],[-4.838,2.323,-.21+.357*s],.078,.074,7);
    b.ellipsoid(skin,...hand,.084,.073,.061,8,4);
    if(s===1) b.articulate(start,true);
  }
  const neck=b.vertex;
  b.tube(skin,-5.2,2.537,-.21,.122,.168,.128,8);
  b.ellipsoid(skin,-5.172,2.815,-.21,.216,.238,.222,12,6);
  b.ellipsoid(hair,-5.268,2.853,-.21,.181,.211,.237,10,5,.041);
  b.ellipsoid(skin,-4.967,2.775,-.21,.063,.048,.057,8,4);
  for(const s of [-1,1]) {
    b.ellipsoid(skin,-5.217,2.798,-.21+s*.217,.046,.058,.036,6,4);
    b.ellipsoid(seal,-4.99,2.857,-.21+s*.097,.041,.068,.094,9,4);
    b.ellipsoid(0x39687c,-4.962,2.861,-.21+s*.097,.021,.044,.069,7,3);
    b.rod(seal,[-5.199,2.852,-.21+s*.207],[-4.988,2.859,-.21+s*.171],.019,.021);
    b.rod(0x9d5138,[-4.98,2.705,-.21],[-5.001,2.725,-.21+s*.075],.009);
  }
  b.ellipsoid(cap,-5.213,2.984,-.21,.245,.156,.244,12,5);
  b.ellipsoid(cap,-5.009,2.965,-.21,.24,.034,.211,12,4);
  b.ellipsoid(0x215875,-5.214,3.128,-.21,.041,.026,.041);
  b.articulate(neck);
}

export function sloop(paint,index) {
  const b=new Vessel();
  b.tube(enamel,.821,2.668,0,.122,15.52,.091,8);
  b.tube(brass,.821,18.17,0,.112,.126,.107);
  b.rod(teak,[.86,3.24,0],[-5.37,3.24,.976],.117,.096,7);
  b.rod(rail,[.91,17.85,0],[6.831,2.1,0],.019,.019,4);
  b.burgee(alert,.799,18.205,.003,1.14,.629);
  return b.levels(()=>{
    hull(b,paint,true);
    b.box(ivory,-.16,1.72,0,6.12,.4,2.74);
    b.box(windowBlue,-.19,2.12,0,5.82,.39,2.53);
    b.box(enamel,-.22,2.498,0,6.02,.21,2.71);
    canvas(b,paint,true);
    helm(b,index,true);
  },()=>{
    hull(b,paint);
    cabin(b,paint);
    lines(b);
    stays(b);
    canvas(b,paint);
    helm(b,index);
  });
}
