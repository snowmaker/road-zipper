import * as T from 'three';
import {clamp} from '../road.js';
import {TOLL} from './pavement.js';
import {apronEdge,apronY} from './plaza.js';

// The plaza reaches well outside the compact shadow map around the truck.
// Project soft contact pads and the canopy shade onto its graded surface.
export function forecourtShade(root) {
  const points=[],indices=[],baseAlpha=[],lateral=[];
  function add(x,d,rx,rz,alpha,h=0,power=1) {
    const start=points.length/3,steps=12;
    points.push(x,d,h);baseAlpha.push(alpha);
    const shape=v=>Math.sign(v)*Math.abs(v)**power;
    for(let i=0;i<steps;i++) {
      const theta=i*2*Math.PI/steps;
      const u=shape(Math.cos(theta))*rx,v=shape(Math.sin(theta))*rz;
      const m=h?.81:.47,k=start+1+i*2,n=start+1+(i+1)%steps*2;
      points.push(x+m*u,d+m*v,h,x+u,d+v,h);
      baseAlpha.push(alpha*(h?.91:.66),0);
      indices.push(start,n,k,k,n,n+1,k,n+1,k+1);
    }
  }
  // Carry shade between the foot of each support and the moving shade of
  // its canopy. The width stays perpendicular to the projected sunlight.
  function pole(x,d,radius,height,alpha) {
    const start=baseAlpha.length;
    for(const h of [0,height])for(const offset of [-1,-.38,.38,1]) {
      const i=baseAlpha.length;
      lateral[i]=offset*radius*(h?1.33:1);
      points.push(x,d,h);
      baseAlpha.push(Math.abs(offset)<1?alpha:0);
    }
    for(let i=start;i<start+3;i++)indices.push(i,i+4,i+5,i,i+5,i+1);
  }
  function emit() {
    const scene=root.parent;
    const sun=scene?.children.find(o=>o.isDirectionalLight&&o.castShadow);
    const dir=new T.Vector3(.85,.61,.165);
    const geometry=new T.BufferGeometry();
    const positions=new T.BufferAttribute(new Float32Array(points.length),3);
    const colors=new T.BufferAttribute(new Uint8Array(baseAlpha.length*4).fill(255),4,true);
    geometry.setAttribute('position',positions.setUsage(T.DynamicDrawUsage));
    geometry.setAttribute('color',colors.setUsage(T.DynamicDrawUsage));
    geometry.setIndex(indices);
    geometry.boundingSphere=new T.Sphere(new T.Vector3(0,52,-TOLL),78);
    const material=new T.MeshBasicMaterial({color:0x2a1e2b,vertexColors:true,transparent:true,
      depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    const mesh=new T.Mesh(geometry,material);
    mesh.name='Golden Gate / forecourt shade';
    mesh.renderOrder=-1;
    root.add(mesh);
    let lastX=Infinity,lastZ=Infinity,lastLight=Infinity;
    return (eye,zoom=1)=>{
      mesh.visible=!eye||geometry.boundingSphere.center.distanceTo(eye)<218*zoom;
      if(!mesh.visible)return;
      if(sun)dir.subVectors(sun.position,sun.target.position).normalize();
      const dx=clamp(-dir.x/Math.max(.21,dir.y),-2.62,2.62);
      const dz=clamp(-dir.z/Math.max(.21,dir.y),-2.62,2.62);
      const light=clamp(((sun?.intensity??3.09)-.24)/2.85,.11,1);
      if(Math.abs(dx-lastX)+Math.abs(dz-lastZ)+Math.abs(light-lastLight)<.005)return;
      lastX=dx;lastZ=dz;lastLight=light;
      const stretch=Math.max(.01,Math.hypot(dx,dz));
      for(let i=0;i<baseAlpha.length;i++) {
        const h=points[3*i+2],width=(lateral[i]||0)/stretch;
        const x=points[3*i]+dx*h+dz*width,d=points[3*i+1]+dz*h-dx*width;
        const onLot=x<-31&&Math.abs(d)>26.9;
        const fade=clamp((Math.abs(x)-apronEdge(d)-.03)*2)*clamp((55.48-Math.abs(x))*2);
        positions.setXYZ(i,x,apronY(d)+(onLot?.022:.009),d-TOLL);
        colors.setW(i,baseAlpha[i]*fade*(h||width?light:1));
      }
      positions.needsUpdate=colors.needsUpdate=true;
    };
  }
  return {add,pole,emit};
}
