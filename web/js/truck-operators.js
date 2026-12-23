// Faces in the seat's local frame. All contours, expressions and accessories
// are actual geometry, including the lenses in front of the brow.
import * as T from 'three';
import {Forge,H,paint as P} from './truck-forge.js';
import {animateFace} from './truck-face.js';
import {styles} from './truck-styles.js';
import {smooth,clamp,mix} from './road.js';

export const fits={
  hannah:{
    name:'Hannah',print:true,skin:0xf8b79c,rose:0xe0645e,lip:0xab4c4a,hair:0x7d5139,brow:0x714035,iris:0x657c70,
    width:.246,length:.298,chin:.15,eye:.098,eyeWidth:.051,eyeHeight:.0365,nose:1.1,
    build:.94,height:.002,tilt:-.068,yaw:.078,pitch:.103,sleeve:0x191a26,cuff:0x353340
  },
  luis:{
    name:'Luis',skin:0xd88d59,rose:0xb45138,lip:0x8e4835,hair:0xb9b7ad,brow:0xb6abad,iris:0x8f522d,
    width:.268,length:.289,chin:-.01,eye:.103,eyeWidth:.048,eyeHeight:.039,nose:1.25,
    build:1.06,height:.006,tilt:.008,sleeve:0x254553,cuff:0x43717b
  },
  mei:{
    name:'Mei',skin:0xf1ab77,rose:0xdd614b,lip:0xac483f,hair:0x27192a,brow:0x432432,iris:0x78402a,
    width:.259,length:.264,chin:.081,eye:.1,eyeWidth:.055,eyeHeight:.043,nose:.91,
    build:.889,height:-.024,tilt:.029,pitch:-.02,sleeve:0x333559,cuff:0x61638a
  },
  andre:{
    name:'Andre',skin:0xa9603f,rose:0x893a2b,lip:0x733028,hair:0x27191e,brow:0x2b1c20,iris:0x623722,
    width:.272,length:.301,chin:-.119,eye:.106,eyeWidth:.049,eyeHeight:.047,nose:1.35,
    build:1.195,height:.043,tilt:-.013,sleeve:0x213349,cuff:0x496079
  }
};
const sides=[-1,1],sq=x=>x*x;
const weight=(x,y)=>Math.exp(-x*x-y*y);
const noseY=-.042;
function widthAt(y,f){
  const v=y/f.length;
  return f.width*Math.sqrt(Math.max(0,1-v*v))*(1-f.chin*smooth(-.026,-.252,y)
    +.018*weight((y+.066)/.054,0));
}
// Cheekbones, brow line, lips and nose are all continuous with the face.
// Sample this same surface for lip movements and the roots of the brows.
function contour(x,y,f){
  const u=Math.abs(x),n=f.nose,dx=u-f.eye;
  const base=.247*Math.sqrt(Math.max(0,1-sq(y/f.length)-sq(u/Math.max(.001,widthAt(y,f)))*(1-sq(y/f.length))));
  const cheeks=.017*weight((u-.127)/.069,(y+.066)/.061);
  const brow=.01*weight(dx/.073,(y-.099)/.041)-.013*weight(dx/.056,(y-.021)/.041);
  const muzzle=.022*weight(u/.121,(y+.147)/.087);
  const bridge=(f===fits.hannah?.035:.024)*weight(u/(.026*n),(y-.001)/.077);
  const tip=(f===fits.hannah?.059:.054)*weight(u/(.033*n),(y-noseY)/.031);
  const wing=.022*weight((u-.032*n)/(.018*n),(y+.055)/.016);
  return base+cheeks+brow+muzzle+bridge+tip+wing;
}
function cheeks(g,f){
  const geo=new T.SphereGeometry(1,96,60);
  const p=geo.attributes.position;
  const skin=new T.Color(f.skin),rose=new T.Color(f.rose),flush=skin.clone(),shade=new T.Color(f.brow);
  const colors=[];
  for(let i=0;i<p.count;i++){
    const y=f.length*p.getY(i),x=widthAt(y,f)*Math.cos((1-geo.attributes.uv.getX(i))*Math.PI*2)*-1;
    const u=Math.abs(x),h=p.getZ(i),z=h<=0?.25*h:contour(x,y,f);
    const cf=smooth(.03,.36,h);
    const color=cf*(.57*weight((u-.148)/.057,(y+.06)/.04)+.52*weight(u/(.049*f.nose),(y+.049)/.037)
      +.25*weight((u-f.eye)/.066,(y-.048)/.067));
    const under=weight((u-f.eye)/.063,(y-.026)/.047);
    const cheek=weight((u-.118)/.064,(y+.048)/.023);
    const dark=clamp(.95+.116*cf-.25*smooth(.054,.193,y)-.215*smooth(-.134,-f.length,y)-.132*cf*under+.051*cheek,0,1.15);
    flush.copy(skin).lerp(rose,color).multiplyScalar(dark);
    if(f===fits.andre)flush.lerp(shade,.26*smooth(-.142,-.23,y));
    colors.push(flush.r,flush.g,flush.b);
    p.setXYZ(i,x,y,z);
  }
  geo.computeVertexNormals();
  g.add(geo,0xffffff);
  for(let i=0;i<colors.length;i++)g.rgb[i]=colors[i];
  for(const s of sides){
    g.ball(f.skin,s*(f.width-.002),-.017,-.007,.051,.071,.052,18);
    g.ball(f.rose,s*(f.width+.017),-.017,.024,.019,.041,.017,16);
    const nx=.024*f.nose,ny=-.062;
    g.at(s*nx,ny,contour(nx,ny,f)+.0001,.71,.08*s,.27*s)
      .ball(new T.Color(f.lip).multiplyScalar(.76),0,0,0,.007*f.nose,.0039,.0025,12);
  }
  g.ball(new T.Color(f.skin).lerp(new T.Color(0xffecd7),.44),-.006,-.036,contour(-.006,-.036,f),.0071,.004,.0017,12);
}

// A tapered round brush running along a space curve. Forehead locks,
// eyebrows and the edge of the smile all need soft, narrowing ends.
export function lock(g,tint,points,radii,depth=.76,steps=18,sides=10,shine=0){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'catmullrom',.47);
  const vertices=[],triangles=[],uv=[];
  const p=new T.Vector3(),t=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3();
  let old;
  for(let j=0;j<=steps;j++){
    const a=j/steps,idx=Math.min(radii.length-2,Math.floor(a*(radii.length-1)));
    const r=mix(radii[idx],radii[idx+1],a*(radii.length-1)-idx);
    curve.getPoint(a,p);
    curve.getTangent(a,t);
    // A fixed depth axis keeps the bright strand following the outermost
    // face of a curl, even when the path crosses a point of inflection.
    u.set(-t.y,t.x,0);
    if(u.length()<.001)u.copy(old||new T.Vector3(1,0,0));
    u.normalize();
    if(old&&u.dot(old)<0)u.negate();
    old=u.clone();
    v.crossVectors(t,u).normalize();
    for(let k=0;k<sides;k++){
      const theta=k*Math.PI*2/sides;
      n.copy(p).addScaledVector(u,r*Math.cos(theta)).addScaledVector(v,r*depth*Math.sin(theta));
      vertices.push(n.x,n.y,n.z);uv.push(k/sides,a);
      const i=j*sides+k,h=j*sides+(k+1)%sides;
      if(j>0)triangles.push(i-sides,h-sides,i,i,h-sides,h);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(triangles);geo.computeVertexNormals();
  const start=g.xyz.length;
  g.add(geo,tint);
  if(shine){
    for(let i=start;i<g.xyz.length;i+=3){
      const angle=((i-start)/3%sides)*Math.PI*2/sides;
      const a=(i-start)/vertices.length;
      const value=.82+.25*a+shine*(Math.pow(Math.max(0,Math.sin(angle-.42)),11)*.8+Math.pow(Math.max(0,Math.sin(angle+.84)),8)*.53);
      for(let k=0;k<3;k++)g.rgb[i+k]*=value;
    }
  }
}

function eyes(g,f,part) {
  const mei=f===fits.mei,luis=f===fits.luis,andre=f===fits.andre,hannah=f===fits.hannah;
  const w=f.eyeWidth,h=f.eyeHeight;
  part('brows',()=>{
    for(const s of sides) {
      const up=hannah?(s===1?.003:-.007):0;
      const y=.086+(luis?.019:up);
      const shape=[[.042,y-(hannah?-.001:.006)],[.074,y+.005],[.124,y+.011],[.157,y+.006],[.181,y-.007]];
      const path=shape.map(([x,y])=>[s*x,y,contour(x,y,f)+.004]);
      const b=luis?.019:andre?.018:mei?.012:.0077;
      lock(g,f.brow,path,[.001,b*.84,b,b*.91,b*.56,.0002],.8,18,10,.19);
    }
  });
  const eye=(s,fn)=>fn(g.at(s*f.eye,.017,contour(f.eye,.017,f)+.008,0,s*.286,s*(mei?.102:.04)));
  part('eyes',()=>{
    for(const s of sides)eye(s,l=>{
      l.ball(0xfff9e9,0,0,0,w,h,.03,28);
    });
  });
  part('irises',()=>{
    for(const s of sides)eye(s,l=>{
      const x=-s*.008,rx=mei?.0315:.029,ry=Math.min(.035,h*.825);
      const iris=l.at(x,.0038,.019,0,-s*.116);
      iris.ball(0x30202a,0,0,0,rx,ry,.017,24);
      iris.ball(f.iris,0,0,.006,rx*.884,ry*.884,.014,24);
      iris.ball(new T.Color(f.iris).multiplyScalar(1.47),0,-.016,.013,.016,.009,.005,14);
      iris.ball(0x211723,0,.004,.013,rx*.659,ry*.738,.011,20);
      iris.ball(0xfffcf2,-.009,.014,.023,.0084,.0088,.0035,12);
      iris.ball(0xffebb8,.01,-.009,.022,.0039,.0039,.0021,10);
    });
  });
  part('lids',()=>{
    for(const s of sides)eye(s,l=>{
      const lash=mei||hannah;
      const line=lash?0x40242b:f.brow;
      lock(l,line,[[-s*.93*w,.19*h,.009],[-s*.57*w,.79*h,.014],[0,.949*h,.012],
        [s*.6*w,.78*h,.012],[s*.96*w,.31*h,.009],[s*(lash?1.26:1.04)*w,(lash?.42:.06)*h,.004]],
        [.0005,.004,.005,.0055,lash?.0057:.003,.0002],.74,15,8);
      if(lash)lock(l,line,[[s*.72*w,.62*h,.009],[s*.95*w,.655*h,.008],[s*1.105*w,.849*h,.004]],
        [.004,.003,.0002],.85,7,6);
    });
  });
}

function mouth(g,f,part){
  const hannah=f===fits.hannah,luis=f===fits.luis,mei=f===fits.mei;
  const wide=hannah?.073:mei?.091:luis?.073:.094;
  const y0=hannah?-.131:mei?-.115:-.14;
  const path=[];
  for(let i=-4;i<=4;i++){
    const a=i/4,x=wide*a;
    const y=y0+((hannah?.018:.025)+(hannah?-.006*a:0))*sq(a)+(hannah?.001*Math.sin(i*2):0);
    path.push([x,y,contour(x,y,f)+.005]);
  }
  part('smile',()=>{
    const dark=0x57212a;
    const profile=[.0002,.005,.008,.009,.009,.009,.007,.005,.0002];
    const lower=hannah?.006:mei?.013:.012;
    const extra=path.map(([x,y,z])=>[x,y-lower*(1-sq(x/wide)),z-.001]);
    lock(g,f.lip,extra,profile,.58,30,10);
    lock(g,dark,path,[.002,.004,.0044,.0045,.0044,.0045,.004,.0036,.001],.79,30,8);
    if(!hannah){
      const lip=path.map(([x,y,z])=>[x,y-.005*(1-sq(x/wide)),z+.001]);
      lock(g,0xffedce,lip,[0,.0007,.004,.005,.005,.005,.004,.001,0],.62,25,8);
    }else{
      lock(g,0xf69780,extra.slice(3,6).map(([x,y,z])=>[x,y-.003,z+.004]),[0,.002,0],1,10,6);
    }
    for(const i of [0,8]){
      const [x,y,z]=path[i];
      g.ball(f.lip,x,y,z-.002,.0053,.005,.0035,12);
    }
  });
}

function expression(head,paint,f){
  const g=new Forge(),ranges={};
  function part(name,draw){
    const start=g.xyz.length;
    draw();
    ranges[name]=[start,g.xyz.length];
  }
  eyes(g,f,part);
  mouth(g,f,part);
  const mesh=g.mount(head,paint,'Operator expression',()=>1.088,false);
  mesh.receiveShadow=true;
  const geo=mesh.geometry;
  function morph(fn){
    const attr=geo.attributes.position.clone(),a=attr.array;
    fn((key,op)=>{
      const [begin,end]=ranges[key];
      for(let i=begin;i<end;i+=3){
        const v=op(a[i],a[i+1],a[i+2]);
        a[i]=v[0];a[i+1]=v[1];a[i+2]=v[2];
      }
    });
    return attr;
  }
  const slide=(x,y,z,nx,ny)=>[nx,ny,z+contour(nx,ny,f)-contour(x,y,f)];
  geo.morphAttributes.position=[
    morph(edit=>{
      const shut=(x,y,z)=>[x,.013+(y-.016)*.013,z-.049];
      edit('eyes',shut);
      edit('irises',shut);
      edit('lids',(x,y,z)=>[x,.016-(y-.017)*.183,contour(x,.016,f)+.007+(z-.22)*.079]);
      edit('brows',(x,y,z)=>slide(x,y,z,x,y-.006));
    }),
    morph(edit=>{
      edit('brows',(x,y,z)=>slide(x,y,z,x,y+.009));
      edit('smile',(x,y,z)=>slide(x,y,z,x*1.083,y+1.18*x*x-.0014));
    }),
    morph(edit=>{
      edit('brows',(x,y,z)=>slide(x,y,z,x,y+.032-.293*Math.abs(x)));
      edit('smile',(x,y,z)=>slide(x,y,z,x*.94,y+.004-4.5*x*x));
    }),
    morph(edit=>edit('irises',(x,y,z)=>[x+.008,y,z-.0022*Math.sign(x)])),
    morph(edit=>edit('irises',(x,y,z)=>[x,y-.007,z-.0006]))
  ];
  mesh.updateMorphTargets();
  return mesh.morphTargetInfluences;
}

function earpiece(g,f) {
  const x=f.width+(f===fits.hannah||f===fits.mei?.061:.033);
  const ear=g.at(x,0,0,0,H);
  ear.disc(0x1e293c,0,0,0,.076,.04,22);
  ear.disc(0xb4a590,0,0,.022,.057,.016,22);
  ear.disc(0x24334b,0,0,.036,.047,.015,20);
  g.bend(0x172235,[[x+.018,-.03,.03],[x+.003,-.079,.129],
    [.239,-.126,.204],[.174,-.13,.24]],.0072,19,8);
  g.at(.158,-.13,.241,0,.25).ball(0x182233,0,0,0,.033,.017,.016,16);
}
export function buildOperator(parent,paint,front,id) {
  const f=fits[id],g=new Forge();
  cheeks(g,f);
  styles(g,f,id,lock,contour);
  earpiece(g,f);
  const head=g.mount(parent,paint,(front?'North':'South')+' cab • '+f.name,
    (x,y,z,nx,ny,nz)=>(.865+.31*smooth(-.15,.185,z))*(.91+.09*ny+.16*smooth(-.064,.123,z)));
  return animateFace(head,expression(head,paint,f),front,f);
}
