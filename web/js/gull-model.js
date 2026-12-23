import * as T from 'three';
import {Forge, H, clearStock} from './truck-forge.js';
import {smooth, mix} from './road.js';

const cream=0xfff6dd, white=0xfffcf3, pearl=0xe2e6e8, slate=0x8194ac;
const smoke=0x57708c, ink=0x253149, orange=0xef8331;
const sides=[-1,1];

// A single tapered contour from keel to neck gives a soft transition
// into the head. The same contour builder works along the beak axis.
function loft(f,color,sections,n,along=false){
  const g=new T.BufferGeometry(), pos=[],idx=[];
  for(let row=0;row<sections.length;row++){
    const [y,xRadius,zRadius,off]=sections[row];
    for(let j=0;j<n;j++){
      const t=j*2*Math.PI/n, x=Math.sin(t)*xRadius;
      const z=off+Math.cos(t)*zRadius;
      if(along)pos.push(x,z,-y);
      else pos.push(x,y,z);
      if(!row)continue;
      const a=(row-1)*n+j,b=(row-1)*n+((j+1)%n);
      idx.push(a,b,b+n,a,b+n,a+n);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length*2/3),2));
  g.setIndex(idx);g.computeVertexNormals();f.add(g,color);
}

// The body frame is centered at the shoulders, facing down local -Z.
// Broad roots and individually curved primaries give the wings a tapered
// silhouette from the road as well as the low camera on the water.
function shapeWing(f,side,tip,fine) {
  if(!tip){
    f.at(side*.153,.01,.035,0,side*.075).ball(slate,0,0,0,.206,.042,.135,fine?14:6);
    f.at(side*.168,-.012,.041,0,side*.077).ball(pearl,0,0,0,.184,.034,.131,fine?12:6);
    if(fine){
      for(let k=0;k<5;k++){
        const t=k/4;
        f.at(side*(.05+.057*k),-.001,.123-t*.018,0,-side*.15)
          .ball(k<3?0xb0bdcc:0x92a4ba,0,0,0,.052,.016,.067,8);
      }
    }
    return;
  }
  f.at(side*.127,0,.046,0,-side*.285).ball(smoke,0,0,0,.195,.029,.102,fine?12:6);
  if(!fine){
    f.at(side*.239,-.014,.101,0,-side*.33).ball(ink,0,0,0,.169,.021,.071,6);
    return;
  }
  f.at(side*.113,.007,.037,0,-side*.33)
    .ball(0x849bb5,0,0,0,.175,.028,.094,12);
  for(let i=0;i<5;i++){
    const x=side*(.239-.022*i);
    const feather=f.at(x,-.008+.0017*i,.042+i*.034,0,-side*(.28+i*.055),side*(.021-.019*i));
    const span=.182-.013*i;
    feather.ball(i<3?ink:smoke,0,0,0,span,.016,.035,10);
    feather.ball(white,side*span*.864,.003,0,.026,.011,.018,8);
  }
}

function parts(fine) {
  const body=new Forge(), head=new Forge(), feet=new Forge(), eyes=new Forge(), bill=new Forge();
  const args={body,head,feet,eyes,bill}, n=fine?16:8;
  if(fine){
    loft(body,0xfff8e6,[
      [-.15,.0004,.0007,-.045],[-.142,.051,.084,-.039],[-.125,.086,.146,-.031],
      [-.093,.119,.195,-.018],[-.046,.141,.227,-.009],[.001,.148,.251,-.003],
      [.048,.146,.254,-.007],[.081,.14,.227,-.042],[.108,.131,.184,-.082],
      [.139,.125,.145,-.119],[.164,.116,.125,-.132],[.194,.093,.091,-.141],
      [.22,.047,.05,-.141],[.23,.0004,.0007,-.141]],22);
  }else{
    body.at(0,0,0,-.11).ball(cream,0,0,0,.147,.149,.25,n);
    body.ball(white,0,.074,-.118,.128,.146,.144,n);
  }
  body.at(0,.06,.078,-.12).ball(slate,0,0,0,.14,.091,.2,n);
  if(fine){
    for(let i=-2;i<=2;i++)body.at(i*.033,.055,.274,-.06,i*.132)
      .ball(i===0?pearl:white,0,0,0,.036,.017,.126,10);
  } else body.at(0,.054,.276,-.06).ball(pearl,0,0,0,.09,.028,.112,6);
  if(fine)loft(head,0xfffcf1,[
    [-.093,.002,.002,-.029],[-.083,.059,.07,-.033],[-.061,.098,.106,-.027],
    [-.031,.122,.127,-.015],[.007,.131,.134,-.006],[.044,.128,.127,-.002],
    [.079,.119,.118,.001],[.11,.098,.098,.003],[.136,.071,.074,.008],
    [.154,.036,.042,.009],[.159,.002,.002,.012]],22);
  else head.ball(white,0,.028,0,.131,.137,.13,n);
  if(fine){
    // Soft swept crest, visible especially in the seaward quarter view.
    head.at(.019,.143,.034,-.27,.27).ball(0xfcf7eb,0,0,0,.036,.023,.079,12);
    head.at(-.012,.138,.041,-.16,-.11).ball(0xfdfaf3,0,0,0,.039,.019,.073,12);
    loft(head,0xffae20,[
      [.078,.042,.02,-.005],[.115,.054,.028,.003],[.139,.052,.03,.005],
      [.163,.048,.026,.003],[.202,.039,.022,.001],[.225,.032,.023,-.003],
      [.241,.019,.019,-.013],[.246,.012,.012,-.023],[.246,.001,.003,-.032]],16,true);
    bill.at(0,-.028,-.158,-.035).ball(0xf09126,0,0,0,.046,.018,.075,12);
    bill.ball(0xaf481f,0,-.018,-.165,.044,.009,.073,12);
    bill.ball(0xea5328,0,-.034,-.207,.033,.013,.023,10);
    for(const s of sides){
      const face=eyes.at(.073*s,0,-.096,0,-.615*s);
      face.ball(0xf1c773,0,0,0,.034,.04,.016,12);
      face.ball(0x222035,0,0,-.009,.03,.036,.019,14);
      face.ball(0xfffefa,-.01,.014,-.024,.0083,.0083,.004,8);
      face.ball(0xc5d8f1,.009,-.012,-.027,.004,.004,.003,8);
      head.at(.068*s,.095,-.087,0,-.59*s,.19*s)
        .ball(0x7c7e8c,0,0,0,.024,.006,.007,10);
      head.ball(0xb66626,s*.034,.022,-.165,.005,.003,.011,8);
      head.ball(0xfac4aa,s*.088,-.006,-.102,.016,.008,.009,10);
      const leg=feet.at(.05*s,0,0);
      leg.rod(orange,[0,.021,0],[0,-.089,.021],.013,8,.011);
      leg.ball(0xfa9a3c,0,-.089,.021,.013,.016,.015,8);
      leg.rod(orange,[0,-.089,.021],[0,-.162,-.006],.011);
      leg.ball(0xff982c,0,-.164,-.023,.034,.012,.052,10);
      for(let k=-1;k<=1;k++)leg.oval(0xffab36,[0,-.166,-.02],[k*.028,-.166,-.077+.01*Math.abs(k)],.01,8);
    }
  } else {
    head.ball(0xffab2d,0,-.013,-.165,.054,.043,.088,6);
    for(const s of sides)eyes.ball(ink,.081*s,0,-.107,.032,.037,.024,6);
    for(const s of sides)feet.rod(orange,[s*.051,.005,0],[s*.051,-.169,-.018],.018,4);
  }
  for(const s of sides){
    const arm=new Forge(),primary=new Forge();
    shapeWing(arm,s,false,fine);
    shapeWing(primary,s,true,fine);
    args['arm'+s]=arm;args['tip'+s]=primary;
  }
  return args;
}

const root=new T.Matrix4(), temp=new T.Matrix4(), neck=new T.Matrix4(), arm=new T.Matrix4();
const r=new T.Euler(0,0,0,'YXZ'), size=new T.Vector3();
function joint(parent,x,y,z,pitch=0,yaw=0,roll=0,scale=1,sy=scale,sz=scale){
  temp.makeRotationFromEuler(r.set(pitch,yaw,roll)).setPosition(x,y,z);
  if(scale!==1||sy!==1||sz!==1)temp.scale(size.set(scale,sy,sz));
  return temp.premultiply(parent);
}

export function flockModel(scene,fine,maximum) {
  const plumage=new T.MeshStandardMaterial({roughness:.78,metalness:0,vertexColors:true});
  const models={};
  for(const [name,f] of Object.entries(parts(fine))){
    if(f.indices.length===0)continue;
    const mesh=new T.InstancedMesh(f.geometry((x,y,z,nx,ny)=>.926+.07*ny),plumage,maximum);
    mesh.count=0;mesh.frustumCulled=false;
    mesh.castShadow=mesh.receiveShadow=fine;
    mesh.name='Western gull · '+name;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    models[name]=mesh;scene.add(mesh);
  }
  clearStock();
  let slot=0;
  function draw(bird) {
    if(slot>=maximum)return;
    const {position:p,pitch,yaw,bank,flight,beat,phase,turn,blink,scale,squash,call}=bird;
    const ruffle=.018*flight*beat;
    root.makeRotationFromEuler(r.set(pitch,yaw,bank))
      .scale(size.setScalar(scale)).setPosition(p.x,p.y+(.272+ruffle-.057*squash)*scale,p.z);
    models.body.setMatrixAt(slot,root);
    neck.copy(joint(root,0,.153-.064*flight,-.152-.068*flight,-pitch*.62+.073*Math.sin(phase*.42)+call*.21,
      turn,.077*Math.sin(phase*.16)-.26*bank));
    models.head.setMatrixAt(slot,neck);
    if(fine)models.bill.setMatrixAt(slot,joint(neck,0,0,0,-call*.23));
    models.eyes.setMatrixAt(slot,joint(neck,0,.041,0,0,0,0,1,1-blink*.94,1));
    models.feet.setMatrixAt(slot,joint(root,0,-.096,.024,-flight*1.53,0,0,1,1-squash*.34,1));
    for(const side of sides){
      const fold=1-flight;
      arm.copy(joint(root,side*(.082+fold*.032),.044-.012*fold,-.089+.059*flight,
        fold*1.21,-side*(1.485*fold+.04*flight),side*(.144*fold+(.18+.81*beat)*flight),
        mix(.703,1,flight),1,mix(.86,1,flight)));
      models['arm'+side].setMatrixAt(slot,arm);
      const flex=(-.258+.383*Math.sin(phase-.88)*Math.min(1,.17+Math.abs(beat)))*flight;
      models['tip'+side].setMatrixAt(slot,joint(arm,side*.302,0,.011,
        -.06*flight,-side*(.252*fold+.115*flight),side*(flex-.099*fold),mix(.673,1,flight),1,1));
    }
    slot++;
  }
  const all=Object.values(models);
  function finish(){
    for(const mesh of all){
      mesh.visible=slot>0;mesh.count=slot;
      if(slot){
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0,slot*16);
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
    slot=0;
  }
  return {draw,finish};
}
