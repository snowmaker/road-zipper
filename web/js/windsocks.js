import * as T from 'three';
import {Form,point} from './bridge/form.js';
import {mix,roadPoint,smooth} from './road.js';
import {windAt} from './drive.js';

// Post locations are the same half-bays used for the lamps. Each small
// swivel carries three stays and a fabric cone, open at both ends.
const stations=[-25,-18,-13,-8,-3,2,7,12,17,24].map(j=>(j+.5)*640/21);
const TAU=2*Math.PI, sides=14, intervals=20, length=1.68, mouth=.235;
const sine=Array.from({length:sides},(_,j)=>Math.sin(j*TAU/sides));
const cosine=Array.from({length:sides},(_,j)=>Math.cos(j*TAU/sides));
function mount(){
  const bracket=new Form(),swivel=new Form(),v=point;
  bracket.rod(v(0,.066,-.445),v(0,.066,0),.028,0xa43f2c,8,1,.96,true);
  bracket.rod(v(0,-.17,-.445),v(0,.066,-.09),.019,0xb44b32);
  bracket.rod(v(0,.105,0),v(0,-.06,0),.024,0x464254,8,1,.89,true);
  for(const h of [-.17,.066]){
    bracket.rod(v(0,h-.043,-.49),v(0,h+.043,-.49),.11,0x9a422d,12,.8,1,true);
  }
  swivel.rod(v(0,.042,0),v(0,-.042,0),.042,0xdba86a,12,1,.75,true);
  const axis=v(0,0,1);
  swivel.lathe(v(0,0,.315),axis,[[-.008,.209,0x803632],[-.023,.226,0x963e22],
    [-.017,.244,0xe06c33],[.011,.247,0xe85b2c],[.037,.234,0xc04418]],18);
  for(let j=0;j<3;j++){
    const a=TAU*j/3;
    swivel.rod(v(0,0,0),v(.225*Math.sin(a),.225*Math.cos(a),.308),.006,0xe5dfc2,5);
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.18});
  const dummy=new T.Group();
  return [bracket.emit(dummy,mat,'windsock bracket'),swivel.emit(dummy,mat,'windsock swivel')];
}
function cloth(mat){
  const geo=new T.BufferGeometry();
  // Duplicate the rings at each stitch to keep the stripes crisp.
  const rows=[],faces=[],colors=[];
  const orange=new T.Color(0xff531e),ivory=new T.Color(0xfff3dd);
  for(let strip=0;strip<5;strip++){
    const c=strip%2?ivory:orange;
    for(let j=0;j<=4;j++) {
      const base=rows.length*sides;
      rows.push(4*strip+j);
      for(let i=0;i<sides;i++){
        const shade=(j===0?.89:1)*(.93+.07*sine[i]);
        colors.push(c.r*shade,c.g*shade,c.b*shade);
        if(j===4) continue;
        const a=base+i,b=base+(i+1)%sides;
        faces.push(a,b,b+sides,a,b+sides,a+sides);
      }
    }
  }
  const dynam=()=>new T.BufferAttribute(new Float32Array(colors.length),3).setUsage(T.DynamicDrawUsage);
  const pos=dynam(),normal=dynam();
  geo.setAttribute('position',pos);
  geo.setAttribute('normal',normal);
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,-.34,1),1.66);
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Golden Gate / cloth sleeve';
  mesh.castShadow=mesh.receiveShadow=true;
  function bend(strength,seconds,phase){
    const lift=smooth(.02,.91,strength), speed=5.85+3.6*lift;
    let h=0,z=.315,prev=0,x=0;
    for(let i=0;i<rows.length;i++){
      const step=rows[i],u=step/intervals;
      const wave=seconds*speed-8.34*u+phase;
      const angle=mix(1.38,.061,lift)*(1-Math.exp(-4.03*u))+
        u*(.081+.078*lift)*Math.sin(wave)+u*.062*Math.sin(1.63*wave);
      const dy=Math.cos(angle),dz=Math.sin(angle);
      if(step>prev){
        h-=dz*length/intervals;
        z+=dy*length/intervals;
        x+=.14*u*Math.sin(.72*wave+2)*length/intervals;
      }
      prev=step;
      const r=mix(mouth,.121,u);
      for(let j=0;j<sides;j++){
        const sn=sine[j],cs=cosine[j],k=i*sides+j;
        const ripple=r*(1+u*(.052*Math.sin(wave+j*5*TAU/sides)+.034*Math.sin(wave*1.45+j*3*TAU/sides)));
        pos.setXYZ(k,x+cs*ripple,h+sn*dy*ripple,z+sn*dz*ripple);
        normal.setXYZ(k,cs,sn*dy-.06*dz,sn*dz+.06*dy);
      }
    }
    pos.needsUpdate=normal.needsUpdate=true;
  }
  return {mesh,bend};
}

export function createWindsocks(scene){
  const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide});
  const [bracket,swivel]=mount();
  const sleeves=stations.map(s=>{
    const root=bracket.clone(),joint=swivel.clone(),sock=cloth(fabric);
    roadPoint(s,10.255,4.56,root.position);
    root.position.z+=.49;
    root.add(joint);joint.add(sock.mesh);scene.add(root);
    return {s,root,joint,bend:sock.bend};
  });
  function update(q,camera){
    const strength=q.weather==='rain'?1.24:1;
    for(const item of sleeves){
      const {s,root,joint}=item;
      const range=root.position.distanceToSquared(camera.position);
      root.visible=range<300*300&&!(q.cutaway&&Math.abs(q.s-s)<23);
      if(!root.visible)continue;
      // Read exactly the same air field as the steering force. Give the
      // cloth time to settle behind each change of direction at the hub.
      const field=windAt(s,q.elapsed-.12)*strength,phase=s*.057;
      joint.rotation.y=Math.atan2(field,.083+.026*Math.sin(q.time+phase))+
        .044*Math.sin(q.time*3.24+phase);
      item.bend(Math.abs(field),q.time,phase);
    }
  }
  return {update};
}
