// Rebuild after editing truck geometry. Uses only Node, g++, and the local
// Three build. The parked machine is the casting geometry for a short
// cosine-weighted hemisphere at each vertex and panel texel.
import './harness.mjs';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {crc32,deflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
const T=await import('three');
const {createTruck}=await import('../../web/js/truck.js');
const {bakeParts}=await import('../../web/js/truck-occlusion.js');
const base=dirname(fileURLToPath(import.meta.url));
const dir=resolve(base,'.cache');
const stage=process.argv.includes('--stage');
const output=stage?resolve(base,'stage'):resolve(base,'../../web/js');
const pic=stage?resolve(base,'stage'):resolve(base,'../../web/assets');
mkdirSync(dir,{recursive:true});mkdirSync(pic,{recursive:true});
const args=Object.fromEntries(process.argv.slice(2).map(a=>a.split('=')));
const samples=Number(args.spp || 112), scale=Number(args.scale || .621);
const machine=createTruck({bake:true});
machine.update({speed:0,time:0,cam:'block',beacons:true,steer:0},0);
machine.root.updateMatrixWorld(true);
const parts=bakeParts(machine.root);
let panel;
const world=new T.Matrix4();
const v=new T.Vector3(),n=new T.Vector3();
const p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3();
const indexAt=(g,i)=>g.index?g.index.getX(i):i;
function pose(m,i=0) {
    if(m.isInstancedMesh) {
        m.getMatrixAt(i,world);
        world.premultiply(m.matrixWorld);
    } else world.copy(m.matrixWorld);
    // Place the open display beside the normal truck for baking. The body
    // must not cast a shadow on hardware revealed only with its cover off.
    if(m.userData.section)world.elements[12]+=24;
    return world;
}

// The panel grouping runs only offline. A vertex belongs to a chart only
// if its normal is the exact normal of that plate. Curved details use the
// smaller vertex bake and therefore need no UV seams.
function chartsFor(m) {
    const g=m.geometry;
    const small=m.name==='Articulated conveyor hangers';
    const {position,normal}=g.attributes;
    const starts=[...g.userData.chartStarts,g.index.count];
    const charts=[];
    // The fabrication step separates plate vertices from each bevel.
    // Group by these connected islands before deciding which are planar.
    // Rounding a geometric normal can break off the long, thin triangles
    // beside the corner arcs and interpolate their UVs across the atlas.
    const parents=Int32Array.from({length:position.count},(_,i)=>i);
    const find=k=>{
        while(parents[k]!==k) {
            parents[k]=parents[parents[k]];
            k=parents[k];
        }
        return k;
    };
    for(let i=0;i<g.index.count;i+=3) {
        const a=find(indexAt(g,i));
        parents[find(indexAt(g,i+1))]=a;
        parents[find(indexAt(g,i+2))]=a;
    }
    for(let j=1; j<starts.length; ++j) {
        const byFace=new Map();
        for(let i=starts[j-1]; i<starts[j]; i+=3) {
            const ids=[indexAt(g,i),indexAt(g,i+1),indexAt(g,i+2)];
            p.fromBufferAttribute(position,ids[0]);
            q.fromBufferAttribute(position,ids[1]);
            r.fromBufferAttribute(position,ids[2]);
            n.crossVectors(q.sub(p),r.sub(p));
            const island=find(ids[0]);
            if(!byFace.has(island))byFace.set(island,{N:new T.Vector3(),ids:new Set(),area:0});
            const face=byFace.get(island);
            face.N.add(n);
            face.area+=n.length()*.5;
            for(const k of ids)face.ids.add(k);
        }
        for(const face of byFace.values()) {
            if(face.area<(small?.012:.066))continue;
            const {N,ids}=face;
            if(N.length()<face.area*1.99998)continue;
            N.normalize();
            const depth=N.dot(p.fromBufferAttribute(position,ids.values().next().value));
            if([...ids].some(k=>v.fromBufferAttribute(normal,k).dot(N)<.99998||
                Math.abs(N.dot(p.fromBufferAttribute(position,k))-depth)>.00002))continue;
            face.depth=depth;
            const u=Math.abs(N.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
            u.cross(N).normalize();
            const w=new T.Vector3().crossVectors(N,u);
            let x=Infinity,y=Infinity,a=-Infinity,b=-Infinity;
            for(const k of ids) {
                p.fromBufferAttribute(position,k);
                x=Math.min(x,p.dot(u)); a=Math.max(a,p.dot(u));
                y=Math.min(y,p.dot(w)); b=Math.max(b,p.dot(w));
            }
            if(a-x<.049||b-y<.049)continue;
            const center=N.clone().multiplyScalar(depth).addScaledVector(u,(x+a)*.5).addScaledVector(w,(y+b)*.5);
            const lx=Math.abs(center.x),lz=Math.abs(center.z);
            const interior=lx<1.57 && lz>5.26 && lz<7.94 && center.y>1.55;
            const inside=lx<1.59 && lz<5.47 && center.y>1.553 && center.y<3.779;
            if(inside)continue;
            if(lz<5.5 && center.y>1.6 && center.y<3.6 && center.x*N.x<-.6)continue;
            if(lz<5.3 && center.y>3.71 && N.y<-.78)continue;
            let density=small ? 338 : interior ? 102 : center.y<1.41 ? 55 : lz>6.11 ? 89 : 42;
            if(face.area>(interior?3:20))density*=.84;
            const units=density*scale;
            const w0=Math.ceil(units*(a-x))+1, h0=Math.ceil(units*(b-y))+1;
            // Keep the long edge horizontal in the atlas.
            const rotate=h0>w0;
            Object.assign(face,{u:rotate?w:u,w:rotate?u:w,x:rotate?y:x,y:rotate?x:y,
                du:rotate?b-y:a-x,dv:rotate?a-x:b-y,nx:rotate?h0:w0,ny:rotate?w0:h0,
                center, interior, radius:small?.279:interior?.421:.689, mesh:m});
            charts.push(face);
        }
    }
    return charts;
}
const owners=parts.filter(m=>m.geometry.userData.chartStarts);
assert(owners.length,'Expected the static panel batch');
const all=owners.flatMap(m=>chartsFor(m));
const lookup=new Map(),charts=[];
for(const c of all) {
    const key=sign=>[c.center.x*sign,c.center.y,c.center.z*sign,c.N.x*sign,c.N.y,c.N.z*sign,c.du,c.dv,c.area].map(f=>Math.round(f*1000)).join();
    const mirror=lookup.get(key(-1));
    if(mirror && mirror.mesh===c.mesh) c.mirror=mirror;
    else {
        lookup.set(key(1),c);
        charts.push(c);
    }
}
const padding=4;
function pack(W) {
    const heights=Array(W).fill(0);
    heights.fill(64,0,64); // flat white swatch for unmapped vertices
    for(const c of [...charts].sort((a,b)=>b.ny-a.ny||b.nx-a.nx)) {
        const w=c.nx+padding*2,h=c.ny+padding*2;
        let left=0,top=1e9;
        for(let x=0; x<=W-w; ++x) {
            let y=0;
            for(let k=x;k<x+w;++k) y=Math.max(y,heights[k]);
            if(y<top){left=x;top=y;}
        }
        assert(top<1e9,'Atlas width exceeded');
        heights.fill(top+h,left,left+w);
        c.left=left+padding;
        c.top=top+padding;
    }
    return Math.max(...heights);
}
const W=Number(args.width||2048);
const H=Math.ceil(pack(W)/32)*32;
const active=charts.reduce((n,c)=>n+c.nx*c.ny,0);
console.log('Charts',charts.length,'texels',active,'atlas',W,H,'packing',Math.round(100*active/W/H)+'%');
if(args.layout) {
    for(const c of charts.sort((a,b)=>b.nx*b.ny-a.nx*a.ny).slice(0,25)) console.log(c.nx,c.ny,[...c.center.toArray(),...c.N.toArray()].map(v=>v.toFixed(1)).join(' '));
    process.exit(0);
}

const casters=[];
for(const m of parts) {
    if(['Conveyor hangers','Rubber rollers','Rain blade','Wiper crank','Uniform sleeves','Uniform cuffs','Operator grip'].includes(m.name))continue;
    const g=m.geometry;
    for(let i=0;i<(m.count||1);++i) {
        pose(m,i);
        const pos=g.attributes.position;
        for(let k=0;k<g.index.count;++k) {
            p.fromBufferAttribute(pos,indexAt(g,k)).applyMatrix4(world);
            casters.push(p.x,p.y,p.z);
        }
        if(m.userData.shared) {
            for(let k=0;k<g.index.count;++k) {
                p.fromBufferAttribute(pos,indexAt(g,k)).applyMatrix4(world);
                casters.push(p.x+24,p.y,p.z);
            }
        }
    }
}
const maps=new Map(owners.map(m=>[m,new Map()]));
for(const face of all) {
    const c=face.mirror||face;
    const uv=maps.get(c.mesh);
    for(const k of face.ids) {
        p.fromBufferAttribute(c.mesh.geometry.attributes.position,k);
        if(face.mirror){p.x=-p.x;p.z=-p.z;}
        const x=(p.dot(c.u)-c.x)/c.du*(c.nx-1);
        const y=(p.dot(c.w)-c.y)/c.dv*(c.ny-1);
        assert(x>=-.1&&x<=c.nx-.9&&y>=-.1&&y<=c.ny-.9,'Outside UV island');
        assert(!uv.has(k),'Vertex shared across chart islands');
        uv.set(k,[(c.left+.5+x)/W,(c.top+.5+y)/H]);
    }
}
const header=Buffer.alloc(8);
header.writeUInt32LE(casters.length/9,0);
const objects=Buffer.from(new Float32Array(casters).buffer);
const count=parts.reduce((sum,m)=>sum+m.geometry.attributes.position.count,0);
const points=new Float32Array(7*(active+count));
let total=0;
function request(pt,normal,radius) {
    const id=total++;
    const k=7*id;
    points[k]=pt.x;points[k+1]=pt.y;points[k+2]=pt.z;
    points[k+3]=normal.x;points[k+4]=normal.y;points[k+5]=normal.z;
    points[k+6]=radius;
    return id;
}
const references=[];
for (const m of parts) {
    const uv=maps.get(m);
    const pos=m.geometry.attributes.position,norm=m.geometry.attributes.normal;
    const sampleIds=new Int32Array(pos.count);
    sampleIds.fill(-1);
    const cache=new Map();
    const which=m.count>8 ? m.count-5 : 0;
    pose(m,which);
    const nm=new T.Matrix3().getNormalMatrix(world);
    for(let k=0;k<pos.count;++k) {
        if(uv && uv.has(k))continue;
        p.fromBufferAttribute(pos,k).applyMatrix4(world);
        n.fromBufferAttribute(norm,k).applyMatrix3(nm).normalize();
        if(n.lengthSq()<.6)continue;
        const radius = m.name==='Safety yellow body and controls' ? p.y>1.5?.34:.478 :
            /cab|cuff|grip|jacket|wheel|tire|blade|crank/i.test(m.name) ? .106 : .241;
        const key=[p.x,p.y,p.z,n.x,n.y,n.z].map(v=>Math.round(v*2000)).join();
        if(!cache.has(key))cache.set(key,request(p,n,radius));
        sampleIds[k]=cache.get(key);
    }
    references.push({m,sampleIds});
}
console.log('Vertex probes',total,'for',count,'vertices');
for(const c of charts) {
    c.start=total;
    pose(c.mesh,c.mesh.count>8?c.mesh.count-5:0);
    n.copy(c.N).transformDirection(world);
    for(let y=0;y<c.ny;++y) for(let x=0;x<c.nx;++x) {
        p.copy(c.N).multiplyScalar(c.depth)
            .addScaledVector(c.u,c.x+c.du*x/(c.nx-1)).addScaledVector(c.w,c.y+c.dv*y/(c.ny-1));
        request(p.applyMatrix4(world),n,c.radius);
    }
}
header.writeUInt32LE(total,4);
const src=resolve(dir,'truck.bin'),dst=resolve(dir,'truck.bake'),bin=resolve(dir,'bake');
if(!args.reuse) {
    writeFileSync(src,Buffer.concat([header,objects,Buffer.from(points.buffer,0,7*total*4)]));
    if(!existsSync(bin)||args.compile) {
        execFileSync('g++',['-std=c++17','-fopenmp','-O3','-march=native','-ffast-math',resolve(base,'bake.cpp'),'-o',bin],{stdio:'inherit'});
    }
    execFileSync('nice',['-n','16',bin,src,dst,String(samples)],{stdio:'inherit',env:{...process.env,OMP_NUM_THREADS:String(args.threads||2)}});
}
const data=readFileSync(dst);
assert.equal(data.length,total,'Mismatched bake data');
const bakes=[];
for(const ref of references) {
    const {m,sampleIds}=ref;
    const raw=Buffer.alloc(sampleIds.length);
    for(let k=0;k<raw.length;++k) raw[k]=sampleIds[k]<0 ? 0 : data[sampleIds[k]];
    const info={label:m.name,n:raw.length,data:raw.toString('base64')};
    const uv=maps.get(m);
    if (uv) {
        const bytes=Buffer.alloc(8*uv.size);
        let i=0;
        for(const [k,[s,t]] of uv) {
            bytes.writeUInt32LE(k,i);
            bytes.writeUInt16LE(Math.round(65535*s),i+4);
            bytes.writeUInt16LE(Math.round(65535*t),i+6);
            i+=8;
        }
        info.charts=bytes.toString('base64');
    }
    bakes.push(info);
}
const out='// Generated by tools/truck/bake.mjs.\nexport const bakes = '+JSON.stringify(bakes)+';\n';
writeFileSync(resolve(output,'truck-occlusion-data.js'),out);
const image=Buffer.alloc(W*H,255);
for(const c of charts) {
    const val=(x,y)=>data[c.start+c.nx*Math.min(c.ny-1,Math.max(0,y))+Math.min(c.nx-1,Math.max(0,x))];
    for(let j=-padding;j<c.ny+padding;++j)for(let i=-padding;i<c.nx+padding;++i) {
        const center=val(i,j);
        let sum=0,wt=0;
        for(let y=-1;y<=1;++y) for(let x=-1;x<=1;++x) {
            const shade=val(i+x,j+y),d=(shade-center)/35;
            const w=(x===0?2:1)*(y===0?2:1)/(1+d*d);
            wt+=w;sum+=w*shade;
        }
        const weight=.68*sum/wt;
        image[c.left+i+W*(c.top+j)]=255-2*Math.round(weight*.5);
    }
}
function chunk(name,bytes) {
    const out=Buffer.alloc(12+bytes.length);
    out.writeUInt32BE(bytes.length,0);
    out.write(name,4);
    bytes.copy(out,8);
    out.writeUInt32BE(crc32(out.subarray(4,bytes.length+8)),bytes.length+8);
    return out;
}
// Lossless monochrome, bytewise Sub filter.
const metadata=Buffer.alloc(13);
metadata.writeUInt32BE(W,0);metadata.writeUInt32BE(H,4);metadata[8]=8;
const raw=Buffer.alloc((W+1)*H);
for(let y=0;y<H;++y) {
    const k=y*(W+1);
    raw[k]=1;
    for(let x=0;x<W;++x) raw[k+x+1]=image[x+W*y]-(x?image[x-1+W*y]:0);
}
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',metadata),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
writeFileSync(resolve(pic,'truck-contact.png'),png);
console.log('Saved',out.length,'bytes of vertex information and',png.length,'bytes of texture');
