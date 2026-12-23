// A little fabrication bench. Build parts in their own coordinate frames,
// then bake the transforms, paint and occlusion into one draw per finish.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const H = Math.PI/2;
export const paint = {
    yellow: 0xffd638, sun: 0xffe165, shadow: 0xe79e13, panel: 0xf3b41d,
    gold: 0xd38a17, ochre: 0xab681a, seam: 0x945215, dark: 0x242533,
    rubber: 0x35313a, metal: 0xa19e95, silver: 0xeae4ce, black: 0x171c26,
    red: 0xa92a1c, amber: 0xff7d0c
};

const stock = new Map();
function shape(id, make) {
    if (!stock.has(id)) stock.set(id, make());
    return stock.get(id);
}

// Pressed plates and the stock bevelled box arrive as triangle soup. Reuse
// matching vertices within each part. Flat faces keep their own corners at
// the bevel seam because they receive the charted part of the contact map.
function indexed(geo,bevel=false) {
    const {position:p,normal:n,uv:t}=geo.attributes;
    const xyz=[],norm=[],uv=[],ids=[],lookup=new Map();
    const indices=geo.index?.array;
    let planar=false;
    const count=indices?indices.length:p.count;
    for(let i=0;i<count;i++) {
        const o=indices?indices[i]:i;
        const x=p.getX(o),y=p.getY(o),z=p.getZ(o);
        const a=n.getX(o),b=n.getY(o),c=n.getZ(o);
        if(bevel&&i%3===0) {
            const dot=j=>a*n.getX(j)+b*n.getY(j)+c*n.getZ(j);
            planar=dot(i+1)>.9999&&dot(i+2)>.9999;
        }
        const key=[x,y,z,a,b,c,+planar].join(',');
        let id=lookup.get(key);
        if(id===undefined) {
            id=xyz.length/3;
            xyz.push(x,y,z);
            norm.push(a,b,c);
            uv.push(t.getX(o),t.getY(o));
            lookup.set(key,id);
        }
        ids.push(id);
    }
    const result=new T.BufferGeometry();
    result.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    result.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    result.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    result.setIndex(ids);
    return result;
}

// The same rounded box topology fits every guard, seat and sill. Scale its
// straight spans independently, keeping a constant physical bevel radius.
const stockBox=indexed(new RoundedBoxGeometry(1,1,1,1,.125),true);
function roundedBox(w,h,d,r) {
    r=Math.min(w*.5,h*.5,d*.5,r);
    const g=new T.BufferGeometry();
    const {position,normal,uv}=stockBox.attributes;
    const points=position.clone(),a=points.array,n=normal.array;
    for(let j=0;j<a.length;j+=3) {
        a[j]=Math.sign(a[j])*(w*.5-r)+n[j]*r;
        a[j+1]=Math.sign(a[j+1])*(h*.5-r)+n[j+1]*r;
        a[j+2]=Math.sign(a[j+2])*(d*.5-r)+n[j+2]*r;
    }
    g.setAttribute('position',points);
    g.setAttribute('normal',normal);
    g.setAttribute('uv',uv);
    g.setIndex(stockBox.index);
    return g;
}

const v = new T.Vector3(), n = new T.Vector3(), c = new T.Color(), m = new T.Matrix4(), nm = new T.Matrix3();
const a = new T.Vector3(), b = new T.Vector3(), axis = new T.Vector3(0,1,0), q = new T.Quaternion();
const eq = new T.Euler(), sc = new T.Vector3();

export function roundRect(x,y,w,h,r,count=3) {
    const out = [];
    for (let j=0; j<4; ++j) {
        const x0 = x+(j===0 || j===3 ? 1 : -1)*(w/2-r);
        const y0 = y+(j<2 ? 1 : -1)*(h/2-r);
        for (let i=0; i<=count; ++i) out.push([x0+r*Math.cos((j+i/count)*H), y0+r*Math.sin((j+i/count)*H)]);
    }
    return out;
}

export class Forge {
    constructor() {
        this.xyz = []; this.norm = []; this.rgb = []; this.uv = []; this.indices = [];
        this.matrix = new T.Matrix4();
    }
    // All angles use Three's YXZ order. Sign yaw is chosen by which end of
    // the double-ended machine is being built.
    at(x,y,z,rx=0,ry=0,rz=0) {
        const local = Object.create(this);
        local.matrix = this.matrix.clone().multiply(
            m.makeRotationFromEuler(eq.set(rx,ry,rz,'YXZ')).setPosition(x,y,z));
        return local;
    }
    add(geo,tint,x=0,y=0,z=0,sx=1,sy=1,sz=1,quat=null) {
        const {position,normal,uv} = geo.attributes;
        if(this.charts)this.charts.push(this.indices.length);
        const base = this.xyz.length/3;
        if (quat) m.makeRotationFromQuaternion(quat); else m.identity();
        m.setPosition(x,y,z).scale(sc.set(sx,sy,sz)).premultiply(this.matrix);
        nm.getNormalMatrix(m);
        c.set(tint);
        for (let i=0; i<position.count; ++i) {
            v.fromBufferAttribute(position,i).applyMatrix4(m);
            n.fromBufferAttribute(normal,i).applyMatrix3(nm).normalize();
            this.xyz.push(v.x,v.y,v.z);
            this.norm.push(n.x,n.y,n.z);
            this.rgb.push(c.r,c.g,c.b);
            this.uv.push(uv.getX(i),uv.getY(i));
        }
        if (geo.index) {
            for (const j of geo.index.array) this.indices.push(base+j);
        } else {
            for (let j=0; j<position.count; ++j) this.indices.push(base+j);
        }
        return this;
    }
    box(tint,x,y,z,w,h,d,r=0) {
        if (r>0) {
            const g = shape('box'+[w,h,d,r], () => roundedBox(w,h,d,r));
            return this.add(g,tint,x,y,z);
        }
        return this.add(shape('box',()=>new T.BoxGeometry()),tint,x,y,z,w,h,d);
    }
    ball(tint,x,y,z,rx,ry=rx,rz=rx,seg=12) {
        return this.add(shape('sp'+seg,()=>new T.SphereGeometry(1,seg,seg/2)),tint,x,y,z,rx,ry,rz);
    }
    cyl(tint,x,y,z,r,h,N=12,rTop=r) {
        const k = rTop/r;
        return this.add(shape('cl'+[N,k],()=>indexed(new T.CylinderGeometry(k,1,1,N))),tint,x,y,z,r,h,r);
    }
    disc(tint,x,y,z,r,h,N=12,rTop=r) {
        return this.at(x,y,z,H).cyl(tint,0,0,0,r,h,N,rTop);
    }
    rod(tint,p1,p2,r,N=8,rTop=r) {
        a.fromArray(p1); b.fromArray(p2).sub(a);
        const len=b.length(), k=rTop/r;
        if (len<1e-7) return;
        a.addScaledVector(b,.5);
        q.setFromUnitVectors(axis,b.normalize());
        return this.add(shape('cl'+[N,k],()=>indexed(new T.CylinderGeometry(k,1,1,N))),tint,a.x,a.y,a.z,r,len,r,q);
    }
    oval(tint,p1,p2,r,seg=10) {
        a.fromArray(p1); b.fromArray(p2).sub(a);
        const len=b.length();
        a.addScaledVector(b,.5);
        q.setFromUnitVectors(axis,b.normalize());
        const sphere=shape('sp'+seg,()=>new T.SphereGeometry(1,seg,seg/2));
        return this.add(sphere,tint,a.x,a.y,a.z,r,len*.5+r*.87,r,q);
    }
    bend(tint,path,r,steps=12,sides=6) {
        const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3().fromArray(p)));
        return this.add(new T.TubeGeometry(curve,steps,r,sides,false),tint);
    }
    torus(tint,x,y,z,r,rr,n=24,sides=6) {
        return this.add(shape('tr'+[r,rr,n,sides],()=>new T.TorusGeometry(r,rr,sides,n)),tint,x,y,z);
    }
    profile(tint,x,y,z,path,n=24) {
        const g = new T.LatheGeometry(path.map(([r,h])=>new T.Vector2(r,h)),n);
        return this.add(g,tint,x,y,z);
    }
    // XY patch with optional holes. Depth is centered on z. A bevel adds
    // its width to each edge, and shrinks each aperture by the same amount.
    plate(tint,outline,z,d=0,r=0,holes=[]) {
        const asVectors = path => path.map(([x,y])=>new T.Vector2(x,y));
        const path = new T.Shape(asVectors(outline));
        for (const p of holes) path.holes.push(new T.Path(asVectors(p)));
        const geo = d>0 ? new T.ExtrudeGeometry(path,{
            depth:d, steps:1, bevelEnabled:r>0, bevelSize:r,
            bevelThickness:r, bevelSegments:1
        }) : new T.ShapeGeometry(path);
        return this.add(d>0?indexed(geo):geo,tint,0,0,z-d/2);
    }
    badge(x,y,z,w,h,rect=[0,0,1,1]) {
        const base = this.uv.length;
        this.add(shape('badge',()=>new T.PlaneGeometry()),0xffffff,x,y,z,w,h,1);
        const [left,top,width,height]=rect;
        for (let i=base; i<this.uv.length; i+=2) {
            this.uv[i]=left+width*this.uv[i];
            this.uv[i+1]=1-top-height*(1-this.uv[i+1]);
        }
        return this;
    }
    geometry(shade,uvs=false) {
        if (shade) {
            for (let i=0; i<this.xyz.length; i+=3) {
                const f = shade(this.xyz[i],this.xyz[i+1],this.xyz[i+2],this.norm[i],this.norm[i+1],this.norm[i+2]);
                this.rgb[i]*=f; this.rgb[i+1]*=f; this.rgb[i+2]*=f;
            }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3));
        g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
        if (uvs) g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
        g.setIndex(this.indices);
        if(this.charts)g.userData.chartStarts=this.charts;
        return g;
    }
    mount(parent,material,name,shade=null,shadows=true) {
        const mesh = new T.Mesh(this.geometry(shade,!!material.map),material);
        mesh.castShadow = mesh.receiveShadow = shadows;
        mesh.name = name;
        parent.add(mesh);
        return mesh;
    }
}

export function clearStock() { stock.clear(); }
