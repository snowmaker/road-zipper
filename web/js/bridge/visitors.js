import * as T from 'three';
import {roadPoint,roadSlope,seeded,clamp,mix,smooth} from '../road.js';
import {walkEdge} from './deck.js';
import {cafeSites} from './patio.js';
import {parkedBikes} from './parking.js';
import {visitorCameras,portraitStation} from './visitor-cameras.js';

const pi=Math.PI,turn=2*pi,faces=[-1,1];
const north=40*640/21,south=-44*640/21;

// The east sidewalk is the scenic walk. Riders use the west sidewalk.
// Passing lanes follow the corner radii around each pier. Both ends have
// continuous turning arcs in the gaps between the viaduct lamps.
export class SidewalkLoop {
  constructor(side) {
    const ride=side<0, nodes=[];
    const add=(s,x)=>{
      const p=roadPoint(s,x,.223);
      const arc=nodes.length ? nodes.at(-1).arc+nodes.at(-1).p.distanceTo(p) : 0;
      nodes.push({s,p,arc});
    };
    for(const dir of [1,-1]) {
      const outward=dir*side>0;
      const from=dir===1?south:north, to=dir===1?north:south;
      for(let j=0;j<to*dir-from*dir;j++) {
        const s=from+j*dir,w=walkEdge(s);
        const setback=ride?(outward?.88:2.09):(outward?1.47:2.28);
        const clear=mix(setback,outward?.65:1.65,smooth(13.16,16.5,w));
        const radius=mix(clear,1.48-.9*side*dir,smooth(12,0,Math.abs(to-s))+
          smooth(12,0,Math.abs(s-from)));
        add(s,side*(w-radius));
      }
      for(let j=0;j<28;j++) {
        const a=pi*j/28;
        add(to+dir*.9*Math.sin(a),side*(13.16-1.48)+dir*.9*Math.cos(a));
      }
    }
    const n=nodes.length;
    for(let j=0;j<n;j++) {
      const a=nodes[(j+n-1)%n],b=nodes[(j+1)%n];
      const f=b.p.clone().sub(a.p).normalize();
      nodes[j].yaw=Math.atan2(f.x,f.z);
      nodes[j].pitch=-Math.asin(f.y);
    }
    this.speed=ride?5.18:1.29;
    for(let j=0;j<n;j++) {
      const a=nodes[j],b=nodes[(j+1)%n];
      a.delta=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw));
      const curvature=a.delta/b.p.distanceTo(a.p);
      const turnLoad=Math.abs(curvature)*this.speed*this.speed;
      const corner=smooth(6.4,1.25,Math.min(a.s-south,north-a.s));
      a.rate=ride?Math.min(1-.71*corner,Math.sqrt(2.68/(turnLoad+.0001))):1-.19*corner;
      a.roll=-Math.atan(curvature*(this.speed*a.rate)**2/9.8);
    }
    add(nodes[0].s,side*(13.16-1.48)+.9);
    nodes[n]={...nodes[0],arc:nodes[n].arc};
    nodes[0].cost=0;
    for(let j=1;j<=n;j++) {
      const a=nodes[j-1],b=nodes[j];
      b.cost=a.cost+2*(b.arc-a.arc)/(a.rate+b.rate);
    }
    this.period=nodes[n].cost;
    this.length=nodes[n].arc;
    this.nodes=nodes;
  }

  station(s,dir) {
    let diff=Infinity, best=0;
    for(const n of this.nodes) {
      if(dir*Math.cos(n.yaw)>0)continue;
      if(Math.abs(s-n.s)<diff) {
        best=n.cost;diff=Math.abs(s-n.s);
      }
    }
    return best;
  }

  sample(start,seconds,out) {
    const distance=start+this.speed*seconds;
    const lap=Math.floor(distance/this.period), t=distance-lap*this.period;
    let lo=0,hi=this.nodes.length-1;
    while(lo+1<hi) {
      const j=(lo+hi)>>1;
      if(this.nodes[j].cost>t)hi=j;else lo=j;
    }
    const a=this.nodes[lo],b=this.nodes[hi],v=(t-a.cost)/(b.cost-a.cost);
    // Integrate the pace over each metre. The rider and the tracking
    // camera now enter and leave a bend at the same continuous velocity.
    const u=v*(2*a.rate+v*(b.rate-a.rate))/(a.rate+b.rate);
    out.p.lerpVectors(a.p,b.p,u);
    out.yaw=a.yaw+u*a.delta;
    out.pitch=mix(a.pitch,b.pitch,u);
    out.roll=mix(a.roll,b.roll,u);
    out.s=mix(a.s,b.s,u);
    out.arc=lap*this.length+mix(a.arc,b.arc,u);
  }
}

const skins=[
  [0xffc18d,0xe78259,0x5b362b],
  [0xbd714f,0x994839,0x35212b],
  [0xe89864,0xc86949,0x392234],
  [0xffcd9e,0xec9163,0x8d402c],
  [0x915337,0x803931,0x2c2332]
];
const outfits=[
  [0xe4523a,0x1c3548,0xfad365],
  [0xe79a27,0x274150,0x296384],
  [0x2a9994,0x344556,0xce4837],
  [0x3c6db9,0x3e3946,0xf1dfbf],
  [0xd55770,0x302b43,0xf0ad3f],
  [0x26747c,0x45353a,0xf9b448],
  [0x7b4e8b,0x253449,0xe16139]
];

function visitor(random,kind,style) {
  const [skin,blush,hair]=skins[Math.floor(random()*skins.length)];
  const [coat,pants,accent]=outfits[style??Math.floor(random()*outfits.length)];
  return {kind,skin,blush,hair,coat,pants,accent,
    cap:Math.floor(random()*4),phase:random()*turn,scale:.93+random()*.104};
}

// Fort Point and Vista Point can share the same figures and draw calls.
// A site supplies shoe contact in world coordinates and yaw (0 faces south).
const sitesByScene=new WeakMap();
export function setVisitorSites(scene,sites) {
  const random=seeded(15155);
  const visitors=sites.map(site=>{
    const a=visitor(random,site.kind??'friend',site.style);
    if(site.scale!==undefined)a.scale=site.scale;
    a.site=site;
    return a;
  });
  sitesByScene.set(scene,visitors);
}

function itinerary() {
  const random=seeded(1049),people=[];
  function add(path,start,kind,style) {
    people.push({...visitor(random,kind,style),path,start});
  }
  for(const side of faces) {
    const route=new SidewalkLoop(side),ride=side<0;
    // Equal pace with irregular gaps keeps the lanes clear over long Zen runs.
    const first=route.station(ride?-25:-4,-1);
    for(let u=0;u<route.period-130;u+=(ride?305:232)+random()*148)
      add(route,(first+u)%route.period,ride?'rider':'walker',u===0?0:undefined);
  }
  for(const s of [-1245,-834,-533,-262,portraitStation,183,427,698,912,1180])
    add(null,s,'camera',s===portraitStation?1:undefined);
  for(const s of [-834,portraitStation,427,912])
    add(null,s+1.16,'friend',s===portraitStation?2:undefined);
  for(const site of cafeSites)people.push({...visitor(random,site.kind,site.style),site});
  for(const site of parkedBikes)people.push({...visitor(random,'bike',site.style),scale:site.scale,site});
  return people;
}

function shadeTexture() {
  const width=32,data=new Uint8Array(width*width*4);
  for(let i=0;i<data.length;i+=4) {
    const r=Math.hypot((i/4%width+.5)/width-.5,(Math.floor(i/4/width)+.5)/width-.5);
    data[i]=data[i+1]=data[i+2]=255;
    data[i+3]=Math.round(255*smooth(.5,.02,r));
  }
  const texture=new T.DataTexture(data,width,width);
  texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// A few shared, dynamically updated primitive buffers draw everyone. Far
// silhouettes omit small joints, camera controls and facial features.
function figures(root) {
  const cloth=new T.MeshStandardMaterial({roughness:.78});
  const shadow=new T.MeshBasicMaterial({color:0x211e31,map:shadeTexture(),depthWrite:false,
    transparent:true,opacity:.48,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-2});
  const buffers=[];
  function pool(geometry,count,name,material=cloth) {
    const mesh=new T.InstancedMesh(geometry,material,count);
    mesh.name='Golden Gate / visitors '+name;
    mesh.frustumCulled=false;
    mesh.castShadow=mesh.receiveShadow=material===cloth;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0,new T.Color(0xffffff));
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    buffers.push(mesh);
    root.add(mesh);
    return mesh;
  }
  const balls=pool(new T.SphereGeometry(1,9,6),896,'jackets and faces');
  const facesNear=pool(new T.SphereGeometry(1,16,10),384,'close details');
  const rods=pool(new T.CylinderGeometry(1,1,1,10),928,'limbs and frames');
  const boxes=pool(new T.BoxGeometry(1,1,1),216,'accessories');
  const rims=pool(new T.TorusGeometry(1,.085,5,22).rotateY(pi*.5),32,'tyres');
  const shadows=pool(new T.PlaneGeometry(1,1).rotateX(-pi*.5),96,'shadows',shadow);
  const point=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3();
  const up=new T.Vector3(0,1,0),euler=new T.Euler(),pose=new T.Matrix4();
  const colorCache=new Map();
  function put(mesh,color) {
    pose.premultiply(frame);
    if(!colorCache.has(color))colorCache.set(color,new T.Color(color));
    mesh.setMatrixAt(mesh.count,pose);
    mesh.setColorAt(mesh.count++,colorCache.get(color));
  }
  function shape(mesh,color,x,y,z,w,h,d,pitch=0,yaw=0) {
    if(yaw)rotation.setFromEuler(euler.set(pitch,yaw,0,'YXZ'));
    else rotation.setFromAxisAngle(axisX,pitch);
    pose.compose(point.set(x,y,z),rotation,scale.set(w,h,d));
    put(mesh,color);
  }
  const axisX=new T.Vector3(1,0,0);
  const group=new T.Matrix4(),body=new T.Matrix4(),head=new T.Matrix4(),palm=new T.Matrix4();
  let frame=group;
  function anchor(x,y,z,rx,ry,rz,k,output,parent) {
    rotation.setFromEuler(euler.set(rx,ry,rz,'YXZ'));
    output.compose(point.set(x,y,z),rotation,scale.setScalar(k));
    if(parent)output.premultiply(parent);
    frame=output;
  }
  const ball=(c,x,y,z,w,h=w,d=w,a=0,b=0)=>
    shape(close&&w>.045?facesNear:balls,c,x,y,z,w,h,d,a,b);
  const box=(c,x,y,z,w,h,d,a=0)=>shape(boxes,c,x,y,z,w,h,d,a);
  function rod(color,x,y,z,a,b,c,r) {
    point.set(a-x,b-y,c-z);
    const length=point.length();
    rotation.setFromUnitVectors(up,point.multiplyScalar(1/length));
    pose.compose(point.set((x+a)*.5,(y+b)*.5,(z+c)*.5),rotation,scale.set(r,length,r));
    put(rods,color);
  }
  function shade(x,z,w,d) {
    shape(shadows,0xffffff,x,.003,z,w,1,d);
  }

  const white=0xffe8c5,night=0x2b2434,chrome=0xdad6c9;
  let close=false,near=false,mid=false;
  function cycle(a,mileage) {
    const spokes=mileage/.324;
    for(const side of faces) {
      const z=side*.514;
      shape(rims,0x292439,0,.325,z,.3,.3,.3);
      rod(a.coat,0,.325,z,0,.326,.047,.025);
      rod(a.coat,0,.325,z,0,.808,side>0?.353:-.159,.024);
      if(mid) {
        for(let i=0;i<4;i++) {
          const angle=spokes+i*pi/4;
          const y=.297*Math.cos(angle),dz=.297*Math.sin(angle);
          rod(chrome,0,.325-y,z-dz,0,.325+y,z+dz,.005);
          if(i===2)box(0xffbc59,0,.325+.67*y,z+dz*.67,.017,.064,.026,angle);
        }
        rod(night,-.055,.325,z,.055,.325,z,.032);
        shade(0,z,.39,.53);
      }
    }
    rod(a.coat,0,.812,-.159,0,.812,.353,.026);
    rod(a.coat,0,.816,.353,0,.326,.047,.029);
    rod(a.coat,0,.815,-.159,0,.326,.047,.029);
    rod(night,0,.826,-.159,0,.936,-.20,.023);
    rod(night,0,.804,.353,0,.954,.385,.025);
    rod(night,-.31,.954,.39,.31,.954,.39,.025);
    ball(0x4b3230,0,.939,-.177,.126,.045,.151);
    if(!mid)return;
    rod(chrome,-.06,.326,.047,.06,.326,.047,.109);
    rod(night,-.069,.326,.047,.069,.326,.047,.081);
    for(const side of faces) {
      rod(a.accent,.235*side,.954,.39,.319*side,.954,.39,.032);
      rod(0x383143,.069,.326+.094*side,.047,.041,.326+.044*side,-.52,.008);
    }
    box(0xf14221,0,.871,-.232,.077,.038,.037);
    box(white,0,.944,.442,.069,.071,.065);
  }

  // Knees are solved from the ankle and hip positions. One shoe stays put
  // during a walking step. Both shoes stay attached to the cranks on a bike.
  function leg(a,i,phase,hipY,hipZ) {
    const ride=a.kind==='rider',walk=a.kind==='walker';
    const x=i*(ride?.137:.102);
    let y=.102,z=.061*i;
    if(ride) {
      const crankY=.326+i*.158*Math.cos(turn*phase),crankZ=.047+i*.158*Math.sin(turn*phase);
      y=crankY+.078;z=crankZ-.033;
      if(mid) {
        rod(chrome,i*.084,.326,.047,i*.103,crankY,crankZ,.019);
        box(night,x,crankY,crankZ,.114,.033,.09);
      }
    } else if(walk) {
      const t=(phase+(i>0?.5:0))%1;
      const swing=clamp((t-.532)/.468);
      y+=.143*Math.sin(pi*swing);
      z=t<.532?.337-1.267*t:mix(-.337,.337,smooth(0,1,swing));
    }
    const dy=hipY-y,dz=z-hipZ;
    const len2=dy*dy+dz*dz;
    const knee=Math.sqrt(Math.max(.001,(ride?.185:.158)/len2-.25));
    const ky=(hipY+y)*.5+dz*knee,kz=(hipZ+z)*.5+dy*knee;
    const upper=ride?.081:.089,lower=ride?.065:.076;
    rod(a.pants,x,hipY,hipZ,x,ky,kz,upper);
    rod(a.pants,x,ky,kz,x,y,z,lower);
    if(!mid)return;
    ball(a.pants,x,ky,kz,upper);
    ball(ride?night:a.accent,x,y-.032,z+.033,.078,.068,.136);
    if(near) {
      ball(white,x,y-.074,z+.039,.08,.024,.139);
      if(!ride)shade(x,z+.024,.275,.453);
      if(ride)rod(a.accent,x,mix(y,ky,.221),mix(z,kz,.221),
        x,mix(y,ky,.341),mix(z,kz,.341),.069);
    }
  }

  // Raised hands open from the same grip used on the camera or handlebar.
  // A little wrist rotation carries the fingertips through the wave.
  const fingerLengths=[.047,.052,.048,.039],axisZ=new T.Vector3(0,0,1);
  function hand(a,i,x,y,z,open,lean,swing) {
    if(!open||!near) {
      ball(a.skin,i*x,y,z,.071,.077,.068);
      if(near)ball(a.skin,i*(x-.042),y+.014,z+.048,.029,.041,.029);
      return;
    }
    anchor(i*x,y,z,-lean*open,0,-i*.281*open*swing,1,palm,body);
    ball(a.skin,0,0,0,.071,.077-.007*open,.068-.024*open);
    rotation.setFromAxisAngle(axisZ,i*.71*open);
    point.set(-i*(.042+.024*open),.014+.004*open,.048-.027*open);
    pose.compose(point,rotation,scale.set(.029,.041+.008*open,.029));
    put(balls,a.skin);
    if(open>.044)for(let j=0;j<4;j++) {
      const spread=i*(j-1.5)*open,r=fingerLengths[j];
      rotation.setFromAxisAngle(axisZ,-.116*spread);
      point.set(.034*spread,.021+open*(.016+r),.007);
      pose.compose(point,rotation,scale.set(.02*open,r*open,.021*open));
      put(balls,a.skin);
    }
    frame=body;
  }

  function arms(a,i,gait,photo,wave,time,lean,hy,hz,wavingSide) {
    let ey=.161,ez=gait*.137, wy=-.042,wz=.112+gait*.244;
    let ex=.283,wx=.252;
    if(a.kind==='rider') {
      const dy=.954-hy,dz=.393-hz;
      wy=dy*Math.cos(lean)+dz*Math.sin(lean);
      wz=-dy*Math.sin(lean)+dz*Math.cos(lean);
      ey=.248;ez=.232;
    } else if(a.kind==='camera') {
      ex=.241;wx=.158;
      ey+=photo*.219;ez=.098+.08*photo;
      wy=.26+.37*photo;wz=.248+.076*photo;
    } else if(a.kind==='friend') {
      ez=.079;ey=.168;
      wx=.136;wy=.139;wz=.126;
    }
    const open=i===wavingSide?wave:0,swing=open?Math.sin(time*14+a.phase):0;
    if(open) {
      const close=a.kind==='walker',bike=a.kind==='rider';
      ey=mix(ey,bike?.497:.436,wave);
      ez=mix(ez,close?.254:.118,wave);
      ex=mix(ex,close?.284:bike?.397:.475,wave);
      wy=mix(wy,bike?.798:.699,wave);
      wz=mix(wz,close?.34:.157,wave);
      const reach=close?.247:bike?.419:.491;
      wx=mix(wx,reach+(close?.058:bike?.055:.106)*swing,wave);
    }
    const sleeve=a.kind==='rider'?a.pants:a.coat;
    rod(a.coat,i*.199,.427,.006,i*ex,ey,ez,.085);
    const end=mid?.747:1, tip=a.kind==='rider'?.184:0;
    rod(sleeve,i*mix(ex,wx,tip),mix(ey,wy,tip),mix(ez,wz,tip),
      i*mix(ex,wx,end),mix(ey,wy,end),mix(ez,wz,end),.069);
    hand(a,i,wx,wy,wz,open,lean,swing);
    if(mid) {
      ball(a.coat,i*.199,.427,.006,.094);
      ball(a.coat,i*ex,ey,ez,.088);
      rod(a.accent,i*mix(ex,wx,.642),mix(ey,wy,.642),mix(ez,wz,.642),
        i*mix(ex,wx,.818),mix(ey,wy,.818),mix(ez,wz,.818),.074);
    }
  }

  function coat(a,photo) {
    const ride=a.kind==='rider';
    ball(a.pants,0,.02,0,.192,.137,.141);
    ball(a.coat,0,.298,0,.253,.315,.174);
    if(!mid)return;
    ball(a.coat,0,.15,0,.236,.174,.165);
    ball(a.accent,0,.513,-.007,.173,.062,.164);
    if(near) {
      const zip=[[.134,.166],[.231,.173],[.341,.176],[.424,.161],[.48,.144]];
      for(let j=1;j<zip.length;j++)
        rod(white,0,...zip[j-1],0,...zip[j],.007);
      box(a.pants,.006,.427,.168,.016,.039,.013);
    }
    if(!ride) {
      ball(a.pants,0,.308,-.176,.196,.229,.099);
      ball(a.accent,0,.218,-.229,.177,.124,.081);
      for(const i of faces) {
        rod(a.pants,i*.184,.214,.105,i*.161,.374,.132,.021);
        rod(a.pants,i*.161,.374,.132,i*.127,.509,.093,.021);
      }
      if(near)box(white,0,.263,-.309,.069,.036,.008);
    } else {
      ball(a.accent,0,.25,0,.255,.053,.178);
      if(near)box(white,0,.429,-.155,.167,.051,.018);
    }
    if(a.kind==='camera') {
      const y=.27+photo*.377,z=.256+photo*.078;
      box(night,0,y,z,.249,.158,.111);
      box(chrome,0,y+.047,z+.002,.252,.039,.112);
      box(night,0,y+.076,z,.091,.044,.073);
      rod(night,0,y,z+.03,0,y,z+.141,.065);
      rod(0x34647c,0,y,z+.145,0,y,z+.153,.049);
      if(near) {
        ball(white,.011,y+.024,z+.151,.012,.012,.009);
        box(0xec5535,.093,y+.081,z,.023,.009,.021);
        for(const i of faces)rod(night,i*.122,.502,.088,i*.113,y+.019,z,.007);
      }
    }
  }

  function face(a,time,wave) {
    const {skin,blush,hair,accent}=a,ride=a.kind==='rider';
    ball(skin,0,0,0,.181,.199,.173);
    ball(hair,0,.067,-.053,.193,.154,.17);
    if(ride) {
      ball(night,0,.123,0,.207,.105,.217);
      ball(accent,0,.145,-.012,.216,.119,.234);
      if(mid) {
        for(const i of faces) {
          ball(night,i*.083,.245,-.01,.026,.018,.091);
          if(near) {
            // The straps pass around the ears and over the jaw.
            const p=[[.161,.116,.083],[.171,.01,.069],[.152,-.087,.073],
              [.114,-.149,.063],[0,-.205,.012]];
            for(let j=1;j<p.length;j++)
              rod(night,i*p[j-1][0],p[j-1][1],p[j-1][2],i*p[j][0],p[j][1],p[j][2],.009);
            rod(night,i*.151,.078,-.109,i*.172,-.061,-.065,.009);
            rod(night,i*.172,-.061,-.065,i*.152,-.087,.073,.009);
            ball(accent,i*.151,-.093,.074,.015);
          }
        }
        ball(accent,0,.102,.151,.174,.023,.109);
      }
    } else if(a.cap===0||a.cap===3) {
      ball(accent,0,.157,-.017,.198,.123,.197);
      if(mid) {
        ball(accent,0,.119,-.01,.211,.065,.206);
        if(a.cap===3)ball(white,0,.278,-.019,.069);
        else ball(accent,0,.102,.125,.192,.027,.167);
      }
    } else {
      ball(hair,-.076,.125,.092,.122,.073,.101);
      if(a.cap===1)ball(hair,0,.084,-.218,.125,.126,.103);
      if(a.cap===2)ball(hair,.108,.109,.066,.084,.093,.093);
    }
    if(!mid)return;
    const timing=time*.743+a.phase+.297+.087*Math.sin(time*.926);
    const blink=(1-wave)*(1-smooth(.004,.077,Math.abs(Math.sin(timing))));
    ball(blush,0,-.019,.168,.044,.035,.034);
    for(const i of faces) {
      ball(skin,i*.17,-.018,-.013,.04,.057,.046);
      ball(0x302536,.068*i,.013,.17,.022,.031-.025*blink,.014);
      if(!near)continue;
      if(blink<.97) {
        const open=1-blink;
        ball(0xfff2d5,i*.071,.012,.157,.033,.038*open,.017);
        ball(0xfffdf4,i*.067-.006,.013+.013*open,.184,.0065*open);
      }
      ball(blush,i*.106,-.032,.137,.029,.017,.006,0,i*.634);
      rod(hair,i*.048,.071+.008*wave,.156,i*.099,.064+.004*wave,.138,.009);
      rod(0x702f2c,i*.017,-.085,.155,i*(.046+.01*wave),-.072+.008*wave,.152,.007);
    }
    if(near)rod(0x702f2c,-.018,-.085,.155,.018,-.085,.155,.007);
  }

  function draw(a,poseData,state,distance,featured) {
    close=distance<14;near=distance<27;mid=distance<58;
    const {p,yaw,pitch,roll,s,arc}=poseData;
    if(a.kind==='bike') {
      anchor(p.x,p.y,p.z,pitch,yaw,0,a.scale,group);
      shade(0,0,.86,1.89);
      anchor(p.x,p.y,p.z,pitch,yaw,-.074,a.scale,group);
      cycle(a,0);
      return;
    }
    const ride=a.kind==='rider',walk=a.kind==='walker';
    const gap=s-state.s,interest=a.site?0:smooth(35,8,Math.abs(gap));
    const time=state.time,t=state.wave||0;
    const wave=smooth(.03,.23,t)*smooth(1,.78,t)*(featured?1:ride?0:interest);
    const wavingSide=featured&&a.kind==='camera'?-1:1;
    const wind=Math.sin(a.phase+time*1.25);
    const phase=arc/((ride?4.33:1.267)*a.scale);
    const bob=walk?-.024*Math.cos(2*turn*phase):.006*wind;
    const hy=(ride?1.014:walk?.85:.887)+bob,hz=ride?-.186:.0,lean=ride?.52:.037;
    const sway=walk?Math.cos(turn*phase):0;
    const photo=smooth(.18,.76,wind)*(1-wave);
    const direction=Math.atan2(1.525-p.x,gap)-yaw;
    const glance=clamp(Math.atan2(Math.sin(direction),Math.cos(direction)),-.91,.91);
    const look=((featured?0:glance*interest*(ride?.42:.91))+.094*wind)*(a.kind==='camera'?1-photo:1);
    anchor(p.x,p.y,p.z,pitch,yaw,0,a.scale,group);
    shade(0,0,ride?.85:.918,ride?1.9:.826);
    if(ride) {
      anchor(p.x,p.y,p.z,pitch,yaw,roll,a.scale,group);
      cycle(a,arc/a.scale);
    }
    for(const i of faces)leg(a,i,phase,hy,hz);
    anchor(0,hy,hz,lean,.09*sway,.016*wind,1,body,group);
    coat(a,photo);
    for(const i of faces)arms(a,i,sway*i,photo,wave,time,lean,hy,hz,wavingSide);
    anchor(0,.692,.021,-lean+.056*wind,look,.05*wind,1,head,body);
    face(a,time,wave);
  }

  return {
    start() {for(const mesh of buffers)mesh.count=0;},
    draw,
    finish(cast) {
      for(const mesh of buffers) {
        mesh.castShadow=cast&&mesh.material===cloth;
        mesh.visible=mesh.count!==0;
        if(mesh.visible)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(0,mesh.count*attr.itemSize);
          attr.needsUpdate=true;
        }
      }
    }
  };
}

export function buildVisitors(root) {
  const people=itinerary(),crew=figures(root);
  const rider=people.find(person=>person.kind==='rider');
  const cameras=visitorCameras(rider,south,north);
  const groups=[people,null],empty=[];
  const volume=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),1.4);
  const sample={p:new T.Vector3(),s:0,yaw:0,pitch:0,roll:0,arc:0};
  function update(state,dt,camera) {
    crew.start();
    const portrait=state.cam==='visitors';
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    volume.setFromProjectionMatrix(vp);
    const zoom=clamp(camera.projectionMatrix.elements[5]/2.45,.67,1.85);
    groups[1]=sitesByScene.get(root.parent)??empty;
    let cast=false;
    for(const crowd of groups)for(const person of crowd) {
      let featured=state.cam==='cyclist'&&person===rider;
      if(person.path)person.path.sample(person.start,state.time,sample);
      else if(person.site) {
        const {x,y,z,yaw}=person.site;
        sample.s=-z;
        sample.p.set(x,y,z);
        sample.yaw=yaw??0;
        sample.roll=sample.arc=0;
        sample.pitch=person.site.pitch??0;
      }
      else {
        sample.s=person.start;
        roadPoint(person.start,walkEdge(person.start)-.64,.223,sample.p);
        featured=portrait&&Math.abs(person.start-portraitStation)<2;
        sample.yaw=person.kind==='camera'?-1.23:featured?-1.071:-1.844;
        sample.pitch=roadSlope(person.start);
        sample.roll=sample.arc=0;
      }
      // Keep the lens clear for the posed shot beside the railing.
      if(portrait&&person.kind==='walker'&&Math.abs(sample.s-portraitStation)<8)continue;
      bounds.center.copy(sample.p).y+=.91;
      const distance=camera.position.distanceTo(bounds.center)/zoom;
      if(distance>177||!volume.intersectsSphere(bounds))continue;
      if(!person.site&&Math.abs(state.s-sample.s)<48)cast=true;
      crew.draw(person,sample,state,distance,featured);
    }
    crew.finish(cast);
  }
  return Object.assign(update,{riderView:cameras.riderView,visitorView:cameras.visitorView});
}
