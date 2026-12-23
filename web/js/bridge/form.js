import * as THREE from 'three';

// Static architecture is batched by span to keep render cost independent of the
// number of plates, curb sections and hangers. Local occlusion is baked into the
// steel as soft gradients, leaving direct and bounce light to the world.
const palette = new Map();
export const point = (x,y,z) => new THREE.Vector3(x,y,z);
const axisX=point(1,0,0), axisY=point(0,1,0), axisZ=point(0,0,1);
const norm=point(0,0,0), edge=point(0,0,0);
function swatch(hex) {
  if (hex?.isColor) return hex;
  let c=palette.get(hex);
  if (!c) { c=new THREE.Color(hex); palette.set(hex,c); }
  return c;
}
export class Form {
  constructor() {
    this.vertices=[];
    this.normals=[];
    this.colors=[];
    this.indices=[];
  }
  append(source) {
    const start=this.vertices.length/3;
    for(const value of source.vertices)this.vertices.push(value);
    for(const value of source.normals)this.normals.push(value);
    for(const value of source.colors)this.colors.push(value);
    for(const i of source.indices)this.indices.push(i+start);
  }
  vertex(p,n,c,t=1) {
    this.vertices.push(p.x,p.y,p.z);
    this.normals.push(Math.round(n.x*127),Math.round(n.y*127),Math.round(n.z*127));
    this.colors.push(Math.min(255,Math.round(c.r*t*255)),Math.min(255,Math.round(c.g*t*255)),Math.min(255,Math.round(c.b*t*255)));
  }
  quad(a,b,c,d,hex,ta=1,tb=ta,tc=ta,td=tb) {
    const i=this.vertices.length/3,col=swatch(hex);
    norm.subVectors(b,a).cross(edge.subVectors(d,a)).normalize();
    this.vertex(a,norm,col,ta); this.vertex(b,norm,col,tb);
    this.vertex(c,norm,col,tc); this.vertex(d,norm,col,td);
    this.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Rectangular section in its own right-handed basis. The gradient is along
  // local y, usually bottom -> top or the long axis of a beam.
  prism(p,dx,dy,dz,hex,t0=1,t1=1,x=axisX,y=axisY,z=axisZ,caps=true) {
    const v=(a,b,c)=>p.clone().addScaledVector(x,a*dx*.5).addScaledVector(y,b*dy*.5).addScaledVector(z,c*dz*.5);
    const a=v(-1,-1,-1),b=v(1,-1,-1),c=v(1,1,-1),d=v(-1,1,-1);
    const e=v(-1,-1,1),f=v(1,-1,1),g=v(1,1,1),h=v(-1,1,1);
    this.quad(e,f,g,h,hex,t0,t0,t1,t1);
    this.quad(b,a,d,c,hex,t0,t0,t1,t1);
    this.quad(a,e,h,d,hex,t0,t0,t1,t1);
    this.quad(f,b,c,g,hex,t0,t0,t1,t1);
    if(!caps)return;
    this.quad(h,g,c,d,hex,t1);
    this.quad(a,b,f,e,hex,t0*.85);
  }
  box(x,y,z,w,h,d,c,t0,t1) { this.prism(point(x,y,z),w,h,d,c,t0,t1); }
  beam(a,b,width,height,c,ta=1,tb=1,extend=0,caps=true) {
    const y=b.clone().sub(a),l=y.length();
    if (l<.001) return;
    y.multiplyScalar(1/l);
    const x=point(0,0,0).crossVectors(y,Math.abs(y.y)>.98?axisZ:axisY).normalize();
    const z=point(0,0,0).crossVectors(x,y);
    this.prism(a.clone().lerp(b,.5),width,l+extend,height,c,ta,tb,x,y,z,caps);
  }
  // Longitudinal elements join with no interior end caps, using a warm
  // highlight on the top lip and a cool, darker rolled edge beneath.
  rail(a,b,w,h,c,top=1,bottom=.54,bevel=0) {
    const v=(p,i,j)=>point(p.x+i*w*.5,p.y+j*h*.5,p.z);
    const la=v(a,-1,1),lb=v(b,-1,1),ra=v(a,1,1),rb=v(b,1,1);
    if(bevel>0) {
      const q=1-2*bevel/w;
      const l=v(a,-q,1),m=v(b,-q,1),r=v(a,q,1),s=v(b,q,1);
      la.y-=bevel;lb.y-=bevel;ra.y-=bevel;rb.y-=bevel;
      this.quad(l,r,s,m,c,top);
      this.quad(la,l,m,lb,c,top*.91,top*1.12,top*1.12,top*.91);
      this.quad(r,ra,rb,s,c,top*1.12,top*.91,top*.91,top*1.12);
    } else this.quad(la,ra,rb,lb,c,top);
    this.quad(la,lb,v(b,-1,-1),v(a,-1,-1),c,top,top,bottom,bottom);
    this.quad(rb,ra,v(a,1,-1),v(b,1,-1),c,top,top,bottom,bottom);
  }
  // Elements under one pixel wide retain their silhouette as a double-sided strip.
  strip(a,b,r,c,n=axisX) {
    const span=point(0,0,0).subVectors(b,a).cross(n).normalize().multiplyScalar(r*.5);
    const p=a.clone().sub(span),q=a.clone().add(span),u=b.clone().add(span),v=b.clone().sub(span);
    this.quad(p,q,u,v,c,.75,.81,.98,.88);
    this.quad(q,p,v,u,c,.81,.75,.88,.98);
  }
  // Continuous swept bend. Per-ring normals use a centered tangent so the
  // paired lamp arms catch an unbroken reflected highlight across the bend.
  tube(path,radius,hex,sides=6) {
    const col=swatch(hex);
    for(let i=0;i<path.length;i++) {
      const a=path[Math.max(0,i-1)], b=path[Math.min(path.length-1,i+1)];
      const tangent=b.clone().sub(a).normalize();
      const x=tangent.clone().cross(axisZ).normalize(),z=x.clone().cross(tangent);
      const offset=this.vertices.length/3;
      for(let j=0;j<sides;j++) {
        const angle=j*2*Math.PI/sides;
        const n=x.clone().multiplyScalar(Math.cos(angle)).addScaledVector(z,Math.sin(angle));
        this.vertex(path[i].clone().addScaledVector(n,radius),n,col,.95+.08*n.y);
        if(i) {
          const q=offset+j,k=offset+(j+1)%sides;
          this.indices.push(q-sides,q,k,k,k-sides,q-sides);
        }
      }
    }
  }
  // Turn an open profile of [axial offset, radius, paint, shade] rings.
  // A centered normal continues across each join and around the inner lip.
  lathe(origin,axis,profile,sides=12) {
    const y=axis.clone().normalize();
    const x=point(0,0,0).crossVectors(y,Math.abs(y.y)>.98?axisZ:axisY).normalize();
    const z=point(0,0,0).crossVectors(x,y);
    const rays=[];
    for(let j=0;j<sides;j++) {
      const ang=Math.PI*2*j/sides;
      rays.push(x.clone().multiplyScalar(Math.cos(ang)).addScaledVector(z,Math.sin(ang)));
    }
    for(let k=0;k<profile.length;k++) {
      const [h,r,hex,shade=1]=profile[k],col=swatch(hex);
      const a=profile[Math.max(0,k-1)],b=profile[Math.min(profile.length-1,k+1)];
      const center=origin.clone().addScaledVector(y,h),offset=this.vertices.length/3;
      for(let j=0;j<sides;j++) {
        const n=rays[j].clone().multiplyScalar(b[0]-a[0]).addScaledVector(y,a[1]-b[1]).normalize();
        this.vertex(center.clone().addScaledVector(rays[j],r),n,col,shade);
        if(k) {
          const i=offset+j,next=offset+(j+1)%sides;
          this.indices.push(i-sides,i,next,i-sides,next,next-sides);
        }
      }
    }
  }
  rod(a,b,r,c,sides=8,t0=1,t1=1,cap=false,r2=r) {
    const y=b.clone().sub(a).normalize();
    const x=point(0,0,0).crossVectors(y,Math.abs(y.y)>.98?axisZ:axisY).normalize();
    const z=point(0,0,0).crossVectors(x,y);
    const col=swatch(c),offset=this.vertices.length/3;
    for(let j=0;j<sides;j++) {
      const ang=Math.PI*2*j/sides;
      const n=x.clone().multiplyScalar(Math.cos(ang)).addScaledVector(z,Math.sin(ang));
      this.vertex(a.clone().addScaledVector(n,r),n,col,t0);
      this.vertex(b.clone().addScaledVector(n,r2),n,col,t1);
      const i=offset+2*j,k=offset+2*((j+1)%sides);
      this.indices.push(i,i+1,k+1,i,k+1,k);
    }
    if(cap) {
      const down=y.clone().negate();
      const base=this.vertices.length/3;
      for(let j=0;j<sides;j++) {
        const ang=Math.PI*2*j/sides;
        const n=x.clone().multiplyScalar(Math.cos(ang)).addScaledVector(z,Math.sin(ang));
        this.vertex(a.clone().addScaledVector(n,r),down,col,t0);
        this.vertex(b.clone().addScaledVector(n,r2),y,col,t1);
        if(j>=2) this.indices.push(base,base+j*2-2,base+j*2,base+1,base+j*2+1,base+j*2-1);
      }
    }
  }
  emit(root,mat,name,cast=false,receive=true) {
    if(!this.indices.length) return null;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.vertices,3));
    geo.setAttribute('normal',new THREE.Int8BufferAttribute(this.normals,3,true));
    geo.setAttribute('color',new THREE.Uint8BufferAttribute(this.colors,3,true));
    geo.setIndex(this.indices);
    geo.computeBoundingSphere();
    this.vertices=this.indices=this.colors=this.normals=null;
    const mesh=new THREE.Mesh(geo,mat);
    mesh.name='Golden Gate / '+name;
    mesh.castShadow=cast; mesh.receiveShadow=receive;
    root.add(mesh); return mesh;
  }
}

export const steel = {
  orange: 0xe4572f,
  lit: 0xf87949,
  edge: 0xff9663,
  red: 0xb63e28,
  dark: 0x702d29,
  deep: 0x55232c,
  stone: 0xc99871,
  cream: 0xefcca1
};

// Most near sections form a single interval. An independent camera can see
// an additional detailed section inside the truck's local shadow map.
// Keep all distant ranges on a single set of attribute and index buffers.
export function silhouettes(root,form,material,name) {
  const first=form.emit(root,material,name);
  const copies=[first];
  function addRange() {
    const geo=new THREE.BufferGeometry();
    for(const [key,a] of Object.entries(first.geometry.attributes))geo.setAttribute(key,a);
    geo.setIndex(first.geometry.index);
    geo.boundingSphere=first.geometry.boundingSphere;
    const mesh=new THREE.Mesh(geo,material);
    mesh.name=first.name;
    mesh.receiveShadow=true;
    root.add(mesh);
    copies.push(mesh);
    return mesh;
  }
  addRange();
  return function ranges(sections,view,enabled=true) {
    for(const mesh of copies)mesh.visible=false;
    if(!enabled)return;
    let batch=null,count=0,from=0;
    for(const {near,low,high,hidden,bounds} of sections) {
      if(near.visible||hidden) {batch=null;continue;}
      if(!(bounds?view.intersectsBox(bounds):view.intersectsObject(near)))continue;
      if(!batch) {
        batch=copies[count++]??addRange();
        batch.visible=true;
        from=low;
      }
      batch.geometry.setDrawRange(from,high-from);
    }
  };
}
