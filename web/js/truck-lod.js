import * as T from 'three';
import {Forge, H, paint as P} from './truck-forge.js';
import {touch} from './device.js';

// Keep a long static assembly in one draw. Sort its triangles into contiguous
// half-metre bands once, with a conservative box spanning each entire band.
// A close lens seldom sees both ends of the truck at the same time.
function banded(mesh) {
    const geo=mesh.geometry,p=geo.attributes.position,index=geo.index.array;
    const bands=Array.from({length:40},()=>({bounds:new T.Box3(),start:0,end:0}));
    const order=new Uint8Array(index.length/3);
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
    const shadow=touch&&mesh.castShadow?[]:null;
    for(let i=0;i<index.length;i+=3) {
        a.fromBufferAttribute(p,index[i]);
        b.fromBufferAttribute(p,index[i+1]);
        c.fromBufferAttribute(p,index[i+2]);
        const j=Math.max(0,Math.min(39,Math.floor(20+(a.z+b.z+c.z)*2/3)));
        const group=bands[j];
        group.bounds.expandByPoint(a).expandByPoint(b).expandByPoint(c);
        group.end+=3;
        order[i/3]=j;
        // A sun texel spans 45 mm on the phone. Keep little bolt heads and
        // highlights in the paint pass, skip sub-texel facets in the depth pass.
        if(shadow&&b.sub(a).cross(c.sub(a)).lengthSq()>1.9e-6)
            shadow.push(index[i],index[i+1],index[i+2]);
    }
    const copy=index.slice();
    let offset=0;
    for(const group of bands) {
        group.start=offset;
        offset+=group.end;
        group.end=group.start;
    }
    for(let i=0;i<copy.length;i+=3) {
        const group=bands[order[i/3]];
        index[group.end++]=copy[i];
        index[group.end++]=copy[i+1];
        index[group.end++]=copy[i+2];
    }
    const pieces=bands.filter(g=>g.end>g.start);
    for(const g of pieces)g.bounds.expandByScalar(.003);
    const frustum=new T.Frustum(),matrix=new T.Matrix4();
    mesh.onBeforeRender=function(renderer,scene,camera) {
        matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld);
        frustum.setFromProjectionMatrix(matrix);
        let i=0,j=pieces.length-1;
        while(i<=j&&!frustum.intersectsBox(pieces[i].bounds))i++;
        while(j>i&&!frustum.intersectsBox(pieces[j].bounds))j--;
        if(i>j)geo.setDrawRange(0,0);
        else geo.setDrawRange(pieces[i].start,pieces[j].end-pieces[i].start);
    };
    // Always restore the original range for the cab portrait and reflections.
    mesh.onAfterRender=()=>geo.setDrawRange(0,shadow?index.length:Infinity);
    if(shadow){
        const packed=new index.constructor(index.length+shadow.length);
        packed.set(index);
        packed.set(shadow,index.length);
        geo.setIndex(new T.BufferAttribute(packed,1));
        geo.setDrawRange(0,index.length);
        mesh.onBeforeShadow=()=>geo.setDrawRange(index.length,shadow.length);
        mesh.onAfterShadow=mesh.onAfterRender;
    }
}
export function bandAssemblies(root) {
    for(const name of ['Safety yellow body and controls','Conveyor throat',
        'Caster forks and shoe supports','Open section girders and drives']) {
        const mesh=root.getObjectByName(name);
        if(mesh)banded(mesh);
    }
}

// Keep all four wheel poses for shadows. Pack the wheels inside the
// current lens first, then limit the draw to this prefix for the color pass.
export function wheelVisibility(mesh,poses,shell) {
    const frustum=new T.Frustum(),matrix=new T.Matrix4(),eye=new T.Vector3();
    const bounds=new T.Sphere(new T.Vector3(),.749);
    let visible=poses.length;
    mesh.onBeforeRender=()=>{mesh.count=visible;};
    mesh.onAfterRender=()=>{mesh.count=poses.length;};
    return (camera,world)=>{
        if(!mesh.visible)return;
        matrix.copy(world).invert();
        eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(matrix);
        matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(world);
        frustum.setFromProjectionMatrix(matrix);
        // Every tire fits beneath the solid sill at y=1.495. From above,
        // project its lowest footprint through that plane towards the eye.
        // The higher slices lie inside the same envelope by convexity.
        const overhead=shell.visible&&eye.y>2.7+4*camera.near;
        let last=poses.length-1;
        visible=0;
        for(const {turn} of poses) {
            const p=bounds.center.setFromMatrixPosition(turn);
            let keep=frustum.intersectsSphere(bounds);
            if(keep&&overhead) {
                const bottom=p.y-.702,t=(1.51-bottom)/(eye.y-bottom);
                const steer=Math.abs(turn.elements[10]);
                const side=.277+.702*steer;
                const x=Math.abs(p.x+t*(eye.x-p.x))+side*(1-t);
                const z=Math.abs(p.z+t*(eye.z-p.z))+(.702+.277*steer)*(1-t);
                if(Math.abs(p.x)+side<1.68&&x<1.68&&z<7.72)keep=false;
            }
            mesh.setMatrixAt(keep?visible++:last--,turn);
        }
        mesh.instanceMatrix.needsUpdate=true;
    };
}

// The same truck may fill the screen at 10 m in a 70° lens or 80 m in a
// telephoto shot from a tower. Scale detail by apparent size in both cases.
export function truckLOD(parent,near,lower,threshold,name) {
    const lod=new T.LOD();
    lod.name=name;
    lod.addLevel(near,0);
    lod.addLevel(lower,threshold,.08);
    lower.visible=false;
    const distance0 = new T.Vector3(),distance1 = new T.Vector3();
    lod.update=function(camera) {
        distance0.setFromMatrixPosition(camera.matrixWorld);
        distance1.setFromMatrixPosition(this.matrixWorld);
        const at = distance0.distanceTo(distance1)*1.92 / Math.max(.01,camera.projectionMatrix.elements[5]);
        lower.visible = at>threshold*(lower.visible?.92:1);
        near.visible = !lower.visible;
    };
    parent.add(lod);
    return lod;
}

// The two operators are usually facing away from one another, behind
// a solid 11 m casing. Only present a cab interior to the renderer if a ray
// from the lens can reach it through the windscreen or a side aperture.
// Each volume is projected onto the side window from the actual eye point.
const volumes=[
    [-.41,1.28,1.49,3.45,5.72,7.77],   // operator and monitor
    [.78,1.56,1.53,2.68,6.15,7.62],    // hydraulic controls
    [-1.35,-.44,1.52,2.65,5.42,6.36]   // passenger seat
];
function sideSight(x,y,z) {
    const d=Math.abs(x);
    if(d<1.47)return false;
    const a=d-1.47;
    for(const [left,right,bottom,top,back,front] of volumes) {
        const near=x>0?right:-left;
        const far=x>0?left:-right;
        const t=a/(d-far),u=near>=1.47?1:a/(d-near);
        if(y+(top-y)*(top>y?u:t)<2.698)continue;
        if(y+(bottom-y)*(bottom<y?u:t)>3.819)continue;
        if(z+(front-z)*(front>z?u:t)<6.324)continue;
        if(z+(back-z)*(back<z?u:t)>7.592)continue;
        return true;
    }
    return false;
}
function canSeeCab(x,y,z) {
    if(Math.abs(x)<1.6&&z>5.32&&z<7.86&&y>1.45&&y<4.08)return true;
    if(z-.137*(y-2.543)>7.56)return true;
    return sideSight(x,y,z);
}
export function cabVisibility(ends) {
    const inverse=new T.Matrix4(),where=new T.Vector3();
    return (camera,world)=>{
        inverse.copy(world).invert();
        where.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
        for(const {end,interior,sign} of ends) {
            const x=sign*where.x,y=where.y,z=sign*where.z;
            const open=canSeeCab(x,y,z);
            interior.visible=open;
            end.visible=open||z>5.32||Math.abs(x)>1.44+(7.34-z)*.175||y>3.25+(7.34-z)*.55;
        }
    };
}

// A reduced shell for long views from Vista Point, the bay and tower tops.
// It preserves the twin brows, the staggered wheels, the diagonal throat
// and the actual location of every window and side badge.
export function distantTruck(finish) {
    const shell=new Forge();
    shell.box(P.yellow,0,2.681,0,3.454,2.532,11.892,.049);
    shell.box(P.panel,0,1.483,0,3.543,.158,15.524);
    for (const end of [-1,1]) {
        const g=shell.at(0,0,0,0,end<0?Math.PI:0);
        const face=g.at(0,2.543,7.703,.136);
        face.box(P.yellow,0,0,-.859,3.112,1.849,1.859,.034);
        face.box(0x293748,-.861,.028,.092,.785,1.423,.087);
        face.box(0x314259,.543,.028,.092,1.486,1.423,.087);
        g.at(0,3.686,7.677,-.596).box(P.yellow,0,0,-.014,3.069,.624,.116);
        g.box(P.sun,0,3.693,6.664,3.139,.545,1.629);
        g.box(P.black,.557,3.718,7.804,1.53,.148,.13);
        for(const side of [-1,1]) {
            const panel=g.at(side*1.727,0,0,0,side*H);
            panel.plate(P.yellow,[[-side*5.925,1.418],[-side*5.925,3.934],[-side*6.118,3.934],[-side*7.743,1.427]],0);
            const win=g.at(1.562*side,0,0,0,side*H);
            win.plate(0x2b3b4b,[[6.343,2.712],[7.472,2.712],[7.58,3.341],[7.313,3.807],[6.343,3.807]].map(([z,y])=>[-z*side,y]),0);
            g.cyl(P.amber,side*1.289,4.119,7.179,.132,.228,8);
        }
        g.box(P.panel,-1.067,.981,1.421,1.348,.932,5.652);
        g.box(P.shadow,-.667,1.021,7.351,2.166,.839,1.047);
        g.box(P.yellow,1.512,.935,7.957,.57,.386,1.107);
        g.rod(P.yellow,[1.111,1.187,7.809],[.745,.35,8.533],.055,5);
        g.rod(P.yellow,[.745,.35,8.533],[.043,.347,8.812],.037,5);
        const drive=g.at(-1.408,.69,5.253,0,-H);
        drive.disc(P.rubber,0,0,0,.712,.551,12);
        drive.disc(P.shadow,0,0,.318,.349,.118,10);
        g.box(P.silver,0,4.052,4.23,1.509,.202,1.078);
        g.at(1.341,1.078,5.292,0,.152).box(P.ochre,0,0,0,.53,.397,4.726);
    }
    const far=new T.Group();
    shell.mount(far,finish,'District 471 • long shot',null,true);
    return far;
}
