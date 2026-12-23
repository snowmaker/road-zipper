// A small fleet, shaped as connected rings rather than stacked solids.
// In the garage -Z points through the grille, +X points to the passenger seat.
import * as T from 'three';
import {Forge,H,clearStock} from './truck-forge.js';
import {mix,clamp} from './road.js';

const paint=0xff00ff, rubber=0x20202c, charcoal=0x313545, silver=0xc9c2b9, ivory=0xffefca;
const seat=0x533c3a, tint=0x273753;
export const models=[
  {kind:'hatch',half:1.85,w:.87,belt:.895,roof:1.55,axle:1.13,r:.316,front:-1.13,back:1.65,a:.49,c:.21},
  {kind:'sedan',half:2.29,w:.91,belt:.905,roof:1.53,axle:1.43,r:.324,front:-1.16,back:1.59,a:.65,c:.53},
  {kind:'wagon',half:2.19,w:.92,belt:.96,roof:1.65,axle:1.36,r:.354,front:-1.21,back:1.96,a:.54,c:.29},
  {kind:'mini',half:1.705,w:.836,belt:.853,roof:1.522,axle:1.067,r:.305,front:-1.07,back:1.42,a:.37,c:.196},
  {kind:'van',half:2.33,w:.941,belt:1.064,roof:1.981,axle:1.448,r:.358,front:-1.775,back:2.185,a:.53,c:.167},
];

// Join polygonal sections. Closed rings share normals so changing widths
// roll into soft shoulders. The two orientations cover Z and Y lofts.
function shell(f,color,rows,reverse=false) {
  const g=new T.BufferGeometry(), positions=[], indices=[];
  const size=rows[0].length;
  for(let j=0;j<rows.length;j++) {
    for(let k=0;k<size;k++) {
      positions.push(...rows[j][k]);
      if(j===0)continue;
      const a=(j-1)*size+k, b=(j-1)*size+(k+1)%size;
      if(reverse)indices.push(a,b+size,b, a,a+size,b+size);
      else indices.push(a,b,b+size,a,b+size,a+size);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
  g.setIndex(indices); g.computeVertexNormals(); f.add(g,color);
}

function rounded(w,front,back,y,r,count=3) {
  const pts=[];
  for(let corner=0;corner<4;corner++) {
    for(let k=0;k<=count;k++) {
      const a=(corner+k/count)*H;
      pts.push([(w-r)*[1,-1,-1,1][corner]+r*Math.cos(a),y,
        (corner<=1?back-r:front+r)+r*Math.sin(a)]);
    }
  }
  return pts;
}

function coachwork(f,m,detail,shadow=false) {
  const {half:z0,w,belt:y,axle,r}=m;
  const lower=(z,width,cut,fall=0)=>{
    const top=y+.039-fall;
    const foot=.225+fall*.21;
    const b=foot+(r+cut-foot)*(cut===0?0:1);
    const mid=top-b, chamfer=Math.min(1,width/.126);
    const half=[
      [width-.121*chamfer,foot,z],[width-.079*chamfer,b+.004,z],[width-.017*chamfer,b+mid*.039,z],
      [width,b+mid*.27,z],[width-.008*chamfer,b+mid*.634,z],[width-.038*chamfer,b+mid*.844,z],
      [width-.083*chamfer,top-.022,z],[width-.125*chamfer,top,z]
    ];
    if(!detail){half.splice(2,2);half.splice(3,1);}
    return half.concat([...half].reverse().map(([x,y,z])=>[-x,y,z]));
  };
  const faces=[];
  const cap=(s,front)=>{
    const end=z0*s;
    const list=[
      lower(end,.025,0,.126),
      lower(end,w-.16,0,.119),
      lower(end-.039*s,w-.066,0,.076),
      lower(end-.139*s,w-.005,0,.043),
    ];
    faces.push(...front?list:list.reverse());
  };
  cap(-1,true);
  for(const side of [-1,1]) {
    const n=detail?8:4;
    const rr=1.122*r;
    faces.push(lower(side*axle-rr-.038,w-.004,0,.029));
    for(let i=0;i<=n;i++) {
      const a=Math.PI*(i/n-.5),cut=Math.max(.001,Math.cos(a)*rr);
      faces.push(lower(side*axle+Math.sin(a)*rr,w+.024*Math.cos(a),cut,.013));
    }
    faces.push(lower(side*axle+rr+.038,w-.004,0,.013));
  }
  cap(1,false);
  shell(f,paint,faces);
  f.box(rubber,0,.26,0,2*w-.313,.13,2*z0-.33);
  const rv=m.kind==='van';
  for(const s of [-1,1]){
    const end=f.at(0,0,s*z0,0,s<0?Math.PI:0);
    const blackTrim=m.kind==='mini'||rv;
    end.box(blackTrim?charcoal:paint,0,.392,-.063,w*1.9,.193,.23,detail?.071:0);
    if(shadow)continue;
    end.box(blackTrim?silver:rubber,0,.33,-.044,w*1.756,.052,.217,detail?.025:0);
    if(s<0) {
      const round=m.kind==='mini'||m.kind==='hatch';
      end.box(charcoal,0,.601,-.007,round?w*.99:w*.92,.187,.061,detail?.03:0);
      const xLight=w*(round?.701:.683);
      for(const e of [-1,1]){
        const face=end.at(e*xLight,.647,-.014,0,.12*e);
        if(round&&detail){
          const rad=m.kind==='mini'?.143:.125;
          face.disc(silver,0,0,-.019,rad,.101,16);
          face.disc(ivory,0,0,.013,rad*.842,.086,16,rad*.766);
          face.disc(0xeb9725,e*.075,-.147,.052,.038,.026,8);
        } else {
          face.box(silver,0,0,-.025,.365,.176,.098,detail?.035:0);
          face.box(ivory,0,.019,.005,.315,.111,.086,detail?.031:0);
          if(detail)face.box(0xf8a42e,e*.12,-.05,.039,.091,.041,.024,.009);
        }
      }
      if(detail){
        for(let j=-1;j<=1;j++)end.box(0x69656b,0,.605+.043*j,.028,w*.87,.011,.015);
        end.disc(silver,0,.61,.046,.049,.023,8);
        end.disc(0x376887,0,.61,.06,.031,.007,8);
      }
    } else {
      const tall=m.kind==='hatch'||m.kind==='wagon'||rv;
      for(const e of [-1,1]){
        const h=tall?.227:.136, width=tall?.201:.442;
        const lamp=end.at(e*w*(tall?.769:.61),y-.237,-.007,0,.159*e);
        lamp.box(0x702531,0,0,-.026,width+.046,h+.036,.093,detail?.038:0);
        lamp.box(0xf03331,0,.015,0,width,h,.096,detail?.037:0);
        if(detail)lamp.box(0xffbc73,0,-h*.24,.047,width*.92,.043,.013);
      }
      if(detail) {
        end.box(0x64504a,0,.683,.009,.475,.037,.026);
        end.disc(silver,0,y-.104,.021,.044,.027,12);
      }
    }
    const z=s>0?.031:.074;
    if(detail)end.box(rubber,0,s>0?.56:.37,z,.389,.177,.033,.013);
    end.box(0xfff2d6,0,s>0?.56:.37,z+.01,.354,.147,.031,detail?.009:0);
    if(detail){
      end.box(0xc46148,0,(s>0?.56:.37)+.048,z+.027,.14,.015,.003);
      for(let j=0;j<6;j++)end.box(0x353952,-.098+j*.039,(s>0?.56:.37)-.012,z+.029,.019,.049,.003);
    }
  }
}

function greenhouse(f,glass,m,detail,shadow=false) {
  const {front,back,w,roof,belt,a,c,kind}=m;
  const tall=kind==='van', hat=kind==='mini'||tall;
  const panel=hat?0xfff0d5:paint;
  const base=belt+.023, top=roof-.101;
  function ring(t,dx=0,dy=0) {
    return rounded(w-.065-t*.108+dx,front+t*a-dx,back-c*t+dx,mix(base,top,t)+dy,.16,detail?3:1);
  }
  if(!shadow)shell(detail?glass:f,detail?0x465e70:tint,[ring(0),ring(.2,.008),ring(.87,.006),ring(1)],true);
  shell(f, rubber,[ring(0,.007,-.035),ring(0,.014),ring(.014,.009)],true);
  const roofTop=rounded(.009,mix(front+a,back-c,.5)-.01,mix(front+a,back-c,.5)+.01,roof,.006,detail?3:1);
  const roofRows=[ring(1,.006,-.037),ring(1,.026,-.009),ring(1,.013,.036),
    ring(1,-.067,.078),ring(1,-.195,.091),roofTop];
  shell(f,panel,roofRows,true);
  f.box(panel,0,roof-.045,(front+a+back-c)*.5,w*1.53,.045,back-c-(front+a)-.35);
  const waist=w-.136, upper=w-.239;
  for(const s of [-1,1]){
    f.rod(paint,[s*waist,base,front+.047],[s*upper,top,front+a+.041],.079,7,.064);
    f.rod(paint,[s*waist,base,back-.063],[s*upper,top,back-c-.056],kind==='sedan'?.122:.112,7,.084);
    const b=tall?-.035:.276;
    f.rod(charcoal,[s*(w-.058),base,b],[s*(w-.164),top,b+.018],.052,6,.049);
    if(tall)f.rod(panel,[s*(w-.063),base,1.175],[s*(w-.168),top,1.171],.071,6);
    if(detail) {
      f.rod(silver,[s*(w-.046),base+.009,front+.108],[s*(w-.046),base+.009,back-.113],.013,6);
      for(const z of [b-.192,back-c-.257]){
        f.box(0x42363b,s*(w-.013),belt-.127,z,.047,.053,.216,.017);
        f.box(silver,s*(w+.008),belt-.11,z,.034,.037,.183,.012);
      }
      const mirror=f.at(s*(w+.079),belt+.114,front+.325);
      mirror.rod(rubber,[0,0,0],[-s*.203,-.08,.02],.03,6);
      mirror.box(paint,0,0,0,.212,.133,.136,.052);
      mirror.box(0x758198,0,0,.073,.172,.094,.022,.02);
      f.box(silver,s*w,.32,0,.052,.056,(m.axle-m.r)*1.87,.016);
      f.box(rubber,s*(w-.004),.61,b,.009,.535,.009);
      if(kind==='wagon'){
        for(const z of [-.45,1.47])f.box(charcoal,s*.491,roof,z,.058,.13,.108,.02);
        f.box(silver,s*.491,roof+.072,.51,.061,.064,2.117,.021);
      }
    }
  }
  if(shadow){
    // Let sun through the windows. The silhouette includes seat backs,
    // wing mirrors and the soft case strapped to the roof of a van.
    for(const s of [-1,1]){
      f.box(0x30313b,s*(w+.079),belt+.114,front+.325,.212,.133,.136);
      f.box(0x30313b,s*.378,belt+.051,.082+(tall?-.325:0),.538,.57,.176);
      if(kind==='wagon')f.box(0x30313b,s*.491,roof+.072,.51,.061,.064,2.117);
    }
    if(tall)f.box(0x30313b,0,roof+.146,.51,1.21,.33,1.36);
  }
  if(!detail)return;
  f.box(charcoal,0,belt,(back+front)*.5,1.49,.065,back-front-.08);
  for(const s of [-1,1]){
    f.box(seat,s*.378,belt+.041,.082+(tall?-.325:0),.538,.56,.176,.08);
    f.box(seat,s*.378,belt+.274,.086+(tall?-.325:0),.323,.202,.165,.061);
    f.box(0x393339,s*.412,belt+.047,back-.53,.533,.26,.33,.115);
    const blade=[s*.348,base+.009,front-.029];
    f.rod(0x211f28,blade,[blade[0]+.291,base+.056,front+.015],.011,5);
  }
  f.box(rubber,0,belt+.01,front+.273,w*1.59,.122,.457,.053);
  f.at(-.38,belt+.076,front+.626,-.726).torus(rubber,0,0,0,.14,.019,20,6);
  if(tall) {
    f.box(0x995b35,0,roof+.146,.51,1.21,.33,1.36,.115);
    for(const s of [-1,1])f.box(0x573938,s*.337,roof+.15,.51,.057,.35,1.377,.024);
  }
}

export function carShadow(model) {
  const f=new Forge();
  coachwork(f,model,false,true);
  greenhouse(f,null,model,false,true);
  for(const s of [-1,1])for(const a of [-1,1]){
    const rim=f.at(s*(model.w-.092),model.r,a*model.axle,0,s*H);
    rim.disc(rubber,0,0,0,model.r,.205,10);
  }
  return f.geometry();
}

export function body(model,detail) {
  const f=new Forge(), glass=new Forge();
  coachwork(f,model,detail);
  greenhouse(f,glass,model,detail);
  if(!detail)for(const s of [-1,1])for(const a of [-1,1]){
    const rim=f.at(s*(model.w-.079),model.r,a*model.axle,0,s*H);
    rim.disc(rubber,0,0,0,model.r,.195,10);
    rim.disc(silver,0,0,.092,model.r*.579,.026,8);
  }
  const geo=f.geometry();
  const {position,color,normal}=geo.attributes;
  const mask=new Float32Array(position.count),lamp=new Float32Array(position.count);
  const head=new T.Color(ivory),tail=new T.Color(0xf03331),rgb=new T.Color();
  for(let i=0;i<position.count;i++){
    const y=position.getY(i);
    rgb.fromBufferAttribute(color,i);
    if(Math.abs(rgb.r-head.r)+Math.abs(rgb.g-head.g)+Math.abs(rgb.b-head.b)<.0001)lamp[i]=1;
    if(Math.abs(rgb.r-tail.r)+Math.abs(rgb.g-tail.g)+Math.abs(rgb.b-tail.b)<.0001)lamp[i]=-1;
    const ao=(.47+.53*clamp(y/.92))*(1+Math.min(0,normal.getY(i))*.26);
    if(color.getX(i)===1 && color.getY(i)===0 && color.getZ(i)===1){
      color.setXYZ(i,ao,ao,ao); mask[i]=1;
    } else color.setXYZ(i,color.getX(i)*ao,color.getY(i)*ao,color.getZ(i)*ao);
  }
  geo.setAttribute('paint',new T.BufferAttribute(mask,1));
  geo.setAttribute('lamp',new T.BufferAttribute(lamp,1));
  return {shell:geo, glass:detail?glass.geometry():null};
}

export function wheel() {
  const f=new Forge();
  // Face is local +Z. Rotate in the wheel plane before yawing outwards.
  f.at(0,0,0,H).profile(rubber,0,0,0,[[.18,-.35],[.89,-.35],[1,-.279],[1,.25],[.923,.32],[.717,.373],[.594,.369],[.542,.28],[.345,.23]],18);
  f.disc(0x555361,0,0,.24,.619,.121,16);
  f.disc(silver,0,0,.31,.58,.091,16,.527);
  f.disc(0x847879,0,0,.342,.392,.048,12);
  f.disc(0xddd1ba,0,0,.383,.24,.065,10);
  for(let i=0;i<6;i++) f.at(0,0,0,0,0,i*Math.PI/3).box(silver,0,.376,.367,.103,.217,.056);
  return f.geometry();
}

// The face and left forearm have separate pivots. A driver can glance at
// the work crew and wave without lifting the right hand from the wheel.
export function driver(i) {
  const f=new Forge();
  const skin=[0xf3b482,0x965438,0xe89e60,0xbc7658,0xffcea8][i%5];
  const hair=[0x422526,0x382630,0xc56839,0x25212a,0x9a8477][i%5];
  const shirt=[0xdb5747,0x5f91bd,0xe8c957,0x4c897d,0x98587a][i%5];
  f.ball(shirt,0,-.257,0,.231,.225,.132,10);
  f.rod(shirt,[.154,-.194,-.031],[.129,-.185,-.239],.055,7,.036);
  f.ball(skin,.127,-.18,-.257,.049,.052,.055,10);
  f.rod(shirt,[-.154,-.194,-.031],[-.195,-.185,-.083],.056,7,.048);
  f.rod(0x243249,[-.165,-.115,-.094],[.062,-.358,-.151],.021,7);
  const head=f.xyz.length/3;
  f.ball(skin,0,-.017,0,.145,.173,.145,16);
  f.ball(hair,0,.065,.035,.157,.141,.158,14);
  if(i%2) {
    f.ball(hair,-.067,.146,.087,.113,.072,.108,12);
    f.ball(hair,.097,.126,.02,.079,.09,.118,10);
  } else f.ball(hair,.056,.113,-.089,.116,.067,.077,12);
  f.ball(skin,0,-.031,-.145,.031,.026,.029,10);
  const smile=f.xyz.length;
  f.ball(0x6b2d2e,0,-.082,-.128,.048,.016,.019,14);
  f.ball(0xef8674,0,-.089,-.144,.027,.007,.005,10);
  for(let j=smile;j<f.xyz.length;j+=3)f.xyz[j+1]+=.017*(f.xyz[j]/.048)**2;
  for(const s of [-1,1]){
    f.ball(skin,s*.132,-.015,.001,.035,.051,.036,8);
    f.at(s*.056,.046,-.122,0,0,-s*.12).ball(hair,0,0,0,.029,.007,.012,8);
    if(i===3){
      f.ball(0x182632,s*.067,.004,-.147,.064,.047,.024,10);
      f.rod(0x7796a9,[s*.069,.033,-.168],[s*.096,.012,-.168],.0058,5);
    }
  }
  const eyes=f.xyz.length/3;
  if(i!==3)for(const s of [-1,1]){
    f.ball(0xffffe2,s*.058,.003,-.131,.025,.031,.015,12);
    f.ball(0x332025,s*.055,.004,-.143,.017,.021,.009,10);
    f.ball(0xfffcf1,s*.055-.006,.013,-.151,.005,.005,.003,6);
  }
  const arm=f.xyz.length/3;
  const elbow=f.at(-.195,-.185,-.083);
  elbow.rod(shirt,[0,0,0],[.036,0,-.123],.049,7,.038);
  elbow.ball(skin,.044,0,-.168,.055,.032,.051,10);
  for(let k=0;k<4;k++) {
    const x=(k-1.5)*.025;
    elbow.oval(skin,[.044+x,0,-.189],[.044+1.25*x,.004,-.239+Math.abs(x)*.42],.014,8);
  }
  elbow.oval(skin,[.079,0,-.15],[.114,0,-.182],.019,8);
  const g=f.geometry((x,y,z)=>clamp(1.38+y-z*.56, .64, 1.53));
  const joint=new Float32Array(g.attributes.position.count);
  joint.fill(1,head,eyes);joint.fill(5,eyes,arm);joint.fill(2,arm);
  g.setAttribute('joint',new T.BufferAttribute(joint,1));
  g.setAttribute('gesture',new T.InstancedBufferAttribute(new Float32Array(32*4),4).setUsage(T.DynamicDrawUsage));
  return g;
}

export function commuterMaterial(){
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=program=>{
    program.vertexShader=`
      attribute float joint;
      attribute vec4 gesture;
      mat2 around(float t){
        float c=cos(t),s=sin(t);
        return mat2(c,s,-s,c);
      }
      vec3 posed(vec3 v, float asPoint){
        if(joint>4.5){
          v.y=mix(v.y,asPoint*.003,gesture.w);
          v.xz=around(-gesture.x)*v.xz;
        }else if(joint>2.5){
          if(joint>3.5)v.y=mix(v.y,asPoint*.012,gesture.z);
          v.xy=around(gesture.y)*v.xy;
          v.xz=around(-gesture.x)*v.xz;
        }else if(joint>1.5){
          vec3 elbow=asPoint*vec3(-.195,-.185,-.083);
          v-=elbow;
          v.yz=around(gesture.y)*v.yz;
          v.xy=around(gesture.z+.162*gesture.y)*v.xy;
          v+=elbow;
          v+=asPoint*gesture.y*vec3(-.015,.032,-.062);
        }else if(joint>.5){
          v.xz=around(-gesture.x)*v.xz;
        }
        return v;
      }
    `+program.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=posed(objectNormal,0.);')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=posed(transformed,1.);');
  };
  return mat;
}

export function paintMaterial(daylight,distant=false) {
  const material=distant?new T.MeshLambertMaterial({vertexColors:true}):
    new T.MeshStandardMaterial({vertexColors:true,roughness:.395,metalness:.11});
  material.onBeforeCompile=shader=>{
    shader.uniforms.daylight=daylight;
    shader.vertexShader='attribute float paint,lamp; varying float lampSign,portal;\n'+shader.vertexShader.replace('#include <color_vertex>','lampSign=lamp; portal=smoothstep(2170.,2193.,abs(instanceMatrix[3].z));\n'+
      T.ShaderChunk.color_vertex.replace('vColor.xyz *= instanceColor.xyz;', 'vColor.xyz *= mix(vec3(1.),instanceColor.xyz,paint);'));
    shader.fragmentShader='uniform float daylight; varying float lampSign,portal;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight*=1.-.82*portal;
        outgoingLight+=max(daylight,portal)*(max(0.,lampSign)*vec3(4.2,3.3,2.2)+max(0.,-lampSign)*vec3(1.45,.047,.008));
        #include <opaque_fragment>
      `);
  };
  return material;
}
export function freeGarage(){clearStock();}

// Low-poly cars keep their own proportions and paint at telephoto distances.
// The glass wraps around the cabin in a single dark band.
export function commuter(m) {
  const positions=[], colors=[], paintMask=[], luminous=[];
  const {half:z,w,belt:y,roof,front,back,a,c,kind}=m;
  function quad(p,q,r,s,tint,shade=1,light=0){
    const color=new T.Color(tint===paint?0xffffff:tint).multiplyScalar(shade);
    for(const v of [p,q,r,p,r,s]){
      positions.push(...v);
      colors.push(color.r,color.g,color.b);
      paintMask.push(tint===paint?1:0);
      luminous.push(light);
    }
  }
  function band(bottom,top,tint,shade=1){
    for(let i=0;i<bottom.length;i++){
      const k=(i+1)%bottom.length;
      quad(bottom[i],top[i],top[k],bottom[k],tint,shade);
    }
  }
  function ring(half,xMin,xMax,h){
    return [[half,h,xMax],[-half,h,xMax],[-half,h,xMin],[half,h,xMin]];
  }
  const foot=ring(w*.947,-z+.17,z-.17,.043);
  const base=ring(w*.994,-z,z,.279);
  const shoulder=ring(w*.959,-z+.071,z-.069,y-.032);
  const glass=ring(w*.937,front,back,y+.022);
  const peak=ring(w*.832,front+a,back-c,roof-.093);
  const lid=ring(w*.769,front+a+.054,back-c-.049,roof);
  band(foot,base,rubber);
  band(base,shoulder,paint,.735);
  band(shoulder,glass,paint);
  band(glass,peak,0x31405a);
  const top=kind==='mini'||kind==='van'?0xffefcf:paint;
  band(peak,lid,top);quad(lid[3],lid[2],lid[1],lid[0],top);
  for(const d of [-1,1]) {
    const k=d*(z+.006),t=d<0?.635:y-.196;
    for(const side of [-1,1]){
      const l=side*w*.635-d*.178,r=l+d*.356;
      quad([l,t-.085,k],[r,t-.085,k],[r,t+.085,k],[l,t+.085,k],d<0?0xffedcc:0xcd3527,.88,-d);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('paint',new T.Float32BufferAttribute(paintMask,1));
  g.setAttribute('lamp',new T.Float32BufferAttribute(luminous,1));
  g.computeVertexNormals();
  return g;
}
