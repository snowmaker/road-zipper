import * as T from 'three';
import {roadY} from '../road.js';
import {Form,point as V,steel} from './form.js';

const {red,dark,orange,lit,deep,cream}=steel;
const steelBlue=0x353741,brass=0xe0ac64;
const sides=[-1,1];

// Compressed-air horns. The curved inner wall catches light on the lower
// part of the bell, while the small opening recedes into the shadowed throat.
function horn(f,side,x,y,z,length,radius) {
  const p=(u,h=0,dz=0)=>V(x+side*u,y+h,z+dz);
  const profile=[
    [0,.286,.58],[.38,.269,.86],[.676,.304,.87],[.798,.373,.89],
    [.874,.485,.93],[.93,.667,.97],[.978,1,1],[.987,1.049,1.14],
    [1,1.034,1.09],[1,.937,.95],[.958,.699,.75],[.912,.521,.56],
    [.844,.382,.32],[.754,.28,.17],[.59,.205,.074],[.24,.172,.018]
  ];
  f.lathe(p(0),V(side,0,0),profile.map(([u,r,t],j)=>
    [u*length,r*radius,j===7||j===8?steel.edge:orange,t]),20);
  f.rod(p(.222*length),p(.25*length),.194*radius,deep,10,.33,.16,true);
  f.rod(p(-.109),p(.026),.53*radius,red,10,.64,.91,true);
  f.rod(p(-.072),p(-.072,.67*radius),.27*radius,orange,9,.68,.94,true);
  f.rod(p(-.072,.59*radius),p(-.072,.79*radius),.51*radius,red,10,.73,.89,true);
  f.rod(p(-.072,.79*radius),p(-.072,.87*radius),.537*radius,orange,10,.62,.98,true);
  f.rod(p(-.072,.314*radius),p(-.283,.314*radius),.041,red,6);
  f.rod(p(-.283,.314*radius),p(-.283,-.489),.043,orange,6,.89,.52);
  for(const k of [.07,.574]) {
    const a=k*length;
    f.prism(p(a,-.137),.094,.239,.12,red,.45,.78);
    f.prism(p(a,-.222),.136,.052,.19,orange,.42,.96);
    for(const dz of [-.069,.069])
      f.rod(p(a,-.197,dz),p(a,-.18,dz),.017,brass,6,.81,.96,true);
  }
}

// A service rack just below the deck. There are two larger bells to port
// of the northbound roadway, and a shorter one on the bay side.
function station(f,side,z) {
  const length=side>0?.622:.914, radius=side>0?.14:.229;
  const x=13.846*side,y=62.4;
  horn(f,side,x,y,z,length,radius);
  f.box(side*13.909,y-.268,z,1.242,.088,.684,red,.66,.95);
  f.box(side*13.934,y-.224,z,1.203,.048,.628,orange,.65,1);
  for(const dz of [-.258,.258]) {
    f.beam(V(side*13.429,y-.934,z+dz),V(side*14.357,y-.292,z+dz),.056,.061,red);
  }
  f.box(side*13.464,y-.142,z,.114,2,.516,red,.53,.97);
  f.box(side*13.437,y+.123,z,.11,1.107,1.76,red,.46,.85);
  for(const j of sides)for(let k=0;k<5;k++) {
    const yy=y-.318+k*.221;
    f.rod(V(side*13.479,yy,z+j*.785),V(side*13.53,yy,z+j*.785),.044,lit,6,.71,.89,true);
  }
  f.rod(V(side*13.563,y-.453,z),V(side*13.563,y-.453,0),.039,orange,7);
  f.rod(V(side*13.66,y+.094,z),V(side*13.915,y+.094,z),.069,red,8);
}

function navigationStack(f,optics,side) {
  const at=(x,y,z=0)=>V(side*x,y,z);
  f.box(13.79*side,62.959,0,.356,6.544,.598,red,.69,.97);
  for(const j of sides) f.box(14.0*side,62.966,j*.281,.17,6.42,.082,orange,.61,.91);
  for(let i=0;i<4;i++) {
    const h=65.227-i*1.487;
    const center=14.191;
    f.box(14.027*side,h,0,.235,.871,.716,dark,.48,.72);
    f.rod(at(14.08,h),at(center+.11,h),.353,steelBlue,12,.54,.81,true);
    f.rod(at(center+.082,h),at(center+.157,h),.351,red,12,.62,.97,true);
    optics.rod(at(center+.154,h),at(center+.223,h),.272,i===3?0x25fa91:0xffefd5,12,.87,1,true,.247);
    f.box(side*14.26,h+.432,0,.681,.062,.855,red,.62,.91);
    f.box(side*14.538,h+.427,0,.104,.099,.862,orange,.57,.92);
    for(const dz of sides) {
      f.rod(at(14.12,h-.347,dz*.296),at(14.159,h-.347,dz*.296),.031,brass,6,.72,.96,true);
    }
  }
}

function serviceBay(f) {
  // A longer crossmember carries all three horn brackets.
  for(const side of sides) {
    f.box(side*13.453,61.52,0,.197,.785,10.32,red,.61,.87);
    for(const y of [61.154,61.889])f.box(13.45*side,y,0,.312,.083,10.32,orange,.54,.92);
    for(const j of sides)f.box(13.45*side,62.563,j*5.017,.243,2.792,.186,red,.67,.89);
    // Overlapping gussets and button heads on the lower truss joints.
    for(let j=-3;j<=3;j++) {
      const s=j*640/84,y=roadY(s)-.121-(j%2?.93:7.46);
      const x=side*13.916;
      f.box(x,y,-s,.087,1.163,1.648,red,.61,.93);
      for(const a of sides) {
        for(let k=-2;k<=2;k++) {
          const point=V(x+side*.041,y+a*.421,-s+k*.326);
          f.rod(point,V(point.x+side*.044,point.y,point.z),.056,orange,6,.69,.94,true,.046);
        }
      }
    }
    for(const z of side>0?[1.71]:[-1.71,1.71])station(f,side,z);
    const line=side*11.84;
    f.rod(V(line,65.08,-640/21),V(line,65.08,640/21),.123,dark,8);
    for(let k=-4;k<=4;k++) {
      f.box(line,65.43,k*640/84,.43,.997,.25,red,.63,.86);
      f.box(line,64.98,k*640/84,.457,.148,.31,orange,.68,.89);
    }
  }
}

function fender(f,optics) {
  const z=640, tau=Math.PI*2;
  function radial(rx,rz,y,i) {
    return V(rx*Math.cos(tau*i/40),y,z+rz*Math.sin(tau*i/40));
  }
  // Salt-darkened tide line and evenly spaced coping joints.
  for(let j=0;j<40;j++) {
    f.quad(radial(33.028,20.028,-1,j),radial(33.028,20.028,.39,j),
      radial(33.028,20.028,.39,j+1),radial(33.028,20.028,-1,j+1),0x79594c,.37,.93,.93,.37);
    f.quad(radial(33.032,20.032,.39,j),radial(33.032,20.032,.59,j),
      radial(33.032,20.032,.59,j+1),radial(33.032,20.032,.39,j+1),0x91654f,.62,.91,.91,.62);
    f.beam(radial(32.996,19.996,2.211,j),radial(31.036,18.036,2.211,j),.053,.018,0x955b45,.6,.89);
    if(j%10!==0)continue;
    const a=radial(32,19,2.23,j),p=h=>V(a.x,a.y+h,a.z);
    f.prism(p(.04),.861,.182,.861,cream,.59,.9);
    f.rod(p(.114),p(.691),.193,red,10,.43,.93,true,.127);
    f.rod(p(.58),p(.731),.276,deep,10,.76,.98,true);
    optics.rod(p(.716),p(1.095),.216,0xff3c18,12,.92,1,true,.19);
    f.rod(p(1.096),p(1.166),.249,red,10,.62,.99,true,.207);
    for(const k of sides)f.rod(p(.224),V(a.x+k*.308,a.y+.113,a.z),.045,orange,6);
  }
}

function southHorns(f) {
  for(const side of sides) {
    const x=19.78*side,z=633.43,y=12.63;
    const at=(u,h,dz)=>V(x+side*u,y+h,z+dz);
    // Bell mouth 23.5 inches across. A small shelf and gussets hold the
    // diaphragm just clear of the coping on the San Francisco pier.
    f.prism(at(.127,.209,.369),2.145,1.675,.132,red,.64,.91);
    for(const u of [-.844,-.289,.541,1.084]) {
      f.prism(at(u,.205,.298),.084,1.663,.043,orange,.63,.91);
      for(let j=0;j<6;j++) {
        const h=j*.271-.468;
        f.rod(at(u,h,.263),at(u,h,.285),.028,lit,6,.71,.82,true);
      }
    }
    f.prism(at(.329,-.263,-.013),1.654,.106,.726,orange,.55,.93);
    for(const k of [-.217,.887])f.beam(at(k,-.536,.266),at(k,-.301,-.332),.054,.068,red);
    horn(f,side,x,y,z,1.219,.2985);
  }
}

function pierDetail(f,optics,s) {
  const z=-s,h=s<0?12:7;
  // Slender join lines and tide staining reveal the scale of the concrete.
  for(const face of sides) {
    const x=20.51*face;
    f.box(x,.33,z,.027,.87,17.98,0x825e4d,.36,.68);
    f.box(x,.87,z,.028,.256,17.96,0xa97451,.51,.67);
    for(let k=1;k*2.03<h-2;k++) f.box(x,k*2.03,z,.033,.049,17.97,0x9f6a53,.54,.74);
    for(let k=-2;k<=2;k++)f.box(x,(h-1.54)*.5,z+k*3.56,.032,h-3.13,.044,0x97674f,.49,.7);
    const g=z+face*10.084;
    for(const u of sides) {
      f.box(u*13.716,.351,g,7.98,.929,.05,0x775847,.36,.69);
      f.box(u*13.716,.904,g,7.98,.184,.05,0xa57052,.54,.66);
      // The formwork joints continue around each pilaster on the end
      // faces. Leave the lighter ends of the coping uninterrupted above.
      for(let k=1;k*2.03<h-1.34;k++) {
        const yy=k*2.03;
        for(let j=0;j<3;j++) {
          f.box(u*13.716,yy,z+face*(9.508+j*.285),11.98-2*j,.046,.027,0xa46f52,.55,.71);
        }
      }
      for(const k of [-2,0,2])f.box(u*13.716+k*1.462,(h-.7)*.5,g,.049,h-2.16,.027,0x936145,.47,.66);
    }
    // Railings around the raised gallery.
    const top=h+1.004;
    const a=V(20.11*face,top,z-4.69),b=V(20.11*face,top,z+5.87);
    f.rod(a,b,.041,red,7);
    f.rod(V(a.x,a.y-.421,a.z),V(b.x,b.y-.421,b.z),.025,red,6);
    for(let k=0;k<=8;k++) {
      const p=a.clone().lerp(b,k/8);
      f.rod(V(p.x,h,p.z),p,.041,red,7,.51,.94);
    }
  }
  const beacon=(x,y,zz,dx,dz)=>{
    const p=a=>V(x+a*dx,y,zz+a*dz);
    f.prism(p(-.125),.7,.755,.7,red,.45,.89);
    f.rod(p(.121),p(.397),.319,deep,10,.72,.87,true);
    optics.rod(p(.389),p(.52),.266,0xff4628,12,.93,1,true,.209);
  };
  if(s<0) {
    fender(f,optics);
    southHorns(f);
    beacon(0,h-.934,z-9.43,0,-1);
  } else {
    beacon(0,h-.934,z+9.43,0,1);
    for(const j of sides)beacon(20.641*j,h-.934,z,j,0);
  }
}

export function buildMarine(root,material) {
  const details=[],optics=new Form(),rack=new Form();
  for(const side of sides)navigationStack(rack,optics,side);
  details.push({s:0,limit:460,mesh:rack.emit(root,material,'channel markers')});
  const service=new Form();
  serviceBay(service);
  details.push({s:0,limit:290,mesh:service.emit(root,material,'midspan horns')});
  for(const s of [-640,640]) {
    const pier=new Form();
    pierDetail(pier,optics,s);
    details.push({s,limit:330,mesh:pier.emit(root,material,'pier equipment '+s)});
  }
  const glass=new T.MeshBasicMaterial({vertexColors:true});
  const lenses=optics.emit(root,glass,'navigation lights',false,false);
  return function updateMarine(eye,brightness,zoom=1) {
    const above=eye.y>roadY(-eye.z)-.78&&Math.abs(eye.x)<9.44;
    lenses.visible=!above;
    glass.color.setScalar(.88+1.07*brightness);
    for(const {s,limit,mesh} of details)
      mesh.visible=!above&&Math.hypot(eye.x,eye.z+s)<limit*zoom;
  };
}
