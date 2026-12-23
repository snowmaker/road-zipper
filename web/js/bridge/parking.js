import * as T from 'three';
import {body,models} from '../vehicles.js';
import {roadSlope} from '../road.js';
import {TOLL} from './pavement.js';
import {apronEdge,apronY} from './plaza.js';
import {Form,point as V,steel} from './form.js';

const lanes=[-1,1],stamp=x=>35+x*2.83;
const p=(x,d,h=0)=>V(x,apronY(d)+h,d-TOLL);

// Bake the same empty, parked vehicle bodies as the moving traffic uses
// into a single mesh. Only the tinted panels receive the fleet paint.
function parked(f,shades,model,side,k,tint,turn) {
  const m=models[model];
  const x=-stamp(k+.5),d=side*(30.052+.156*Math.sin(k*2.7));
  const {shell}=body(m,false);
  const {position,normal,color,paint}=shell.attributes;
  const first=f.vertices.length/3;
  const origin=p(x,d,.013),rgb=new T.Color(),coat=new T.Color(tint);
  const axis=new T.Quaternion().setFromEuler(new T.Euler(
    Math.atan(roadSlope(TOLL-d)),(side<0?Math.PI:0)+turn,0));
  const v=new T.Vector3(),n=new T.Vector3();
  for(let j=0;j<position.count;j++) {
    v.fromBufferAttribute(position,j).applyQuaternion(axis).add(origin);
    n.fromBufferAttribute(normal,j).applyQuaternion(axis);
    rgb.fromBufferAttribute(color,j);
    if(paint.getX(j))rgb.multiply(coat);
    f.vertex(v,n,rgb);
  }
  for(const i of shell.index.array)f.indices.push(first+i);
  shell.dispose();
  shades.add(x,d,m.w+.45,m.half+.39,.64,0,.48);
  shades.add(x,d,m.w+.17,m.half+.28,.39,m.roof*.59,.52);
  for(const j of lanes)for(const l of lanes)
    shades.add(x+j*(m.w-.098),d+l*m.axle,.249,.379,.66);
}

function stalls(f,side) {
  const edge=d=>-apronEdge(d)-(Math.abs(d)<30?.19:.012);
  for(let i=0;i<4;i++) {
    const a=side>0?27+3*i:-39+3*i,b=a+3;
    const u=p(edge(a),a,.008),v=p(-52.462,a,.008),w=p(-52.462,b,.008),x=p(edge(b),b,.008);
    f.quad(u,v,w,x,0x827675,.89,.78,.78,.89);
  }
  for(let i=0;i<=6;i++) {
    const x=-stamp(i),end=side*32.72;
    f.beam(p(x,side*27.553,.013),p(x,end,.013),.082,.007,0xeedebf,.83,.94);
    if(i===6)continue;
    f.prism(p(x-1.415,side*27.877,.07),1.634,.139,.218,steel.stone,.63,.91);
    f.prism(p(x-1.415,side*27.877,.145),1.667,.042,.24,0xffbd4e,.72,.91);
  }
  for(const d of [30,39]) {
    const x=edge(side*d)-.12;
    f.rod(p(x,d*side),p(x,d*side,.79),.081,steel.red,7,.57,.96,true);
    f.rod(p(x,d*side,.467),p(x,d*side,.636),.085,steel.cream,7,.81,.98);
  }
}

export const parkedBikes=[
  [37.55,-11.69,.061,0],[38.53,-11.83,-.047,2],[40.51,-11.73,.008,1]
].map(([x,d,yaw,style])=>({x,y:apronY(d)+.002,z:d-TOLL,yaw,pitch:.011,style,scale:.989,kind:'bike'}));

function bikeRack(f,shades) {
  for(let j=0;j<4;j++) {
    const x=37.673+j*.99,d=-11.78;
    const a=(h,z)=>p(x,d+z,h);
    f.rod(a(-.01,-.267),a(.653,-.267),.031,0x706362,6,.62,.91);
    f.rod(a(.653,-.267),a(.653,.267),.031,0x706362,6,.81,.95,true);
    f.rod(a(.653,.267),a(-.01,.267),.031,0x706362,6,.91,.62);
    for(const off of [-.267,.267])f.prism(a(.027,off),.142,.063,.158,steel.red,.71,.89);
    shades.add(x,d,.204,.722,.32);
  }
}

export function buildParking(root,material,shades) {
  const cars=new Form(),rack=new Form();
  for(const sign of lanes)stalls(cars,sign);
  parked(cars,shades,0,1,0,0x36828b,-.026);
  parked(cars,shades,1,1,2,0xc9523c,.013);
  parked(cars,shades,4,1,5,0xe0d1ac,.008);
  parked(cars,shades,3,-1,1,0xe58c47,.024);
  parked(cars,shades,2,-1,4,0x527595,-.014);
  bikeRack(rack,shades);
  // Keep narrow body seams in plaza-local coordinates before conversion to
  // Float32. World-space rounding at z=1510 would invert tiny edge bevels.
  const origin=p(-43,0);
  for(let i=0;i<cars.vertices.length;i+=3) {
    cars.vertices[i]-=origin.x;
    cars.vertices[i+1]-=origin.y;
    cars.vertices[i+2]-=origin.z;
  }
  const lot=cars.emit(root,material,'staff parking');
  lot.position.copy(origin);
  const center=lot.geometry.boundingSphere.center.clone().add(origin);
  const stands=rack.emit(root,material,'cycle stands');
  return (eye,zoom=1)=>{
    lot.visible=!eye||center.distanceTo(eye)<248*zoom;
    stands.visible=!eye||stands.geometry.boundingSphere.center.distanceTo(eye)<148*zoom;
  };
}
