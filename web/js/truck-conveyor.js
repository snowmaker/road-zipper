import * as T from 'three';
import {PITCH,zipX,zipLift,clamp,smooth} from './road.js';
import {ARRIVAL} from './drive.js';
import {Forge, H, paint as P, roundRect} from './truck-forge.js';
import {openCarrier} from './truck-section.js';

const pairs=[-1,1], radius=.115, camber=.158, hubY=.59, hubX=.163;
const n=28, width=15.18/n;

function bracketDetail(hang) {
    // Two recessed access bolts and two deeper inspection holes. The bevel
    // on the bores catches the light as each block travels beneath them.
    const plate=hang.at(.252,0,0,0,H),bores=[];
    for(const s of pairs)for(const [y,r,N] of [[.692,.031,16],[.804,.018,12]]) {
        bores.push(Array.from({length:N},(_,i)=>{
            const a=2*Math.PI*i/N;
            return [s*.124+r*Math.cos(a),y+r*Math.sin(a)];
        }));
    }
    plate.plate(P.yellow,roundRect(0,.817,.387,.36,.009,2),0,.065,.007,bores);
    // Turn the chamfer normals around the shaft. The face of the painted
    // plate stays flat while the narrow rolled edge gives a smooth glint.
    const {xyz,norm}=hang;
    for(let i=0;i<xyz.length;i+=3) {
        if(Math.abs(norm[i])>.95)continue;
        const y=xyz[i+1],z=xyz[i+2],r=y<.75?.031:.018;
        const dy=(y<.75?.692:.804)-y,dz=Math.sign(z)*.124-z;
        const dist=Math.hypot(dy,dz);
        if(dist>r+.0005||!dist)continue;
        const nx=Math.abs(norm[i])<.5?0:Math.sign(norm[i])*(dist>r-.002?.91:.42);
        const scale=Math.sqrt(1-nx*nx)/dist;
        norm[i]=nx;norm[i+1]=scale*dy;norm[i+2]=scale*dz;
    }
    hang.box(P.panel,.204,.971,0,.121,.087,.392);
    hang.box(P.ochre,.222,.815,0,.043,.269,.343);
    const outer=hang.at(.292,0,0,0,H);
    for(const s of pairs) {
        outer.disc(P.gold,s*.124,.692,-.019,.025,.005,12);
        outer.disc(P.yellow,s*.124,.692,-.011,.016,.012,6,.014);
        outer.disc(P.black,s*.124,.804,-.02,.014,.006,9);
        outer.cyl(P.gold,s*.139,1.027,-.065,.028,.087,8);
        outer.cyl(0x847972,s*.139,1.081,-.065,.028,.008,8);
        outer.cyl(P.metal,s*.139,1.094,-.065,.022,.021,6,.019);
        outer.cyl(0xc8bba1,s*.139,1.107,-.065,.011,.008,7);
        // Bearing bosses are pinned to the hanger. The tire and its painted
        // witness mark rotate about these shafts, leaving the nuts stationary.
        const face=hang.at(hubX,hubY,s*.124,0,0,camber);
        face.box(P.ochre,.078,.069,0,.027,.128,.069);
        const shaft=face.at(0,0,0,0,0,-H);
        shaft.cyl(0x5b5962,0,.073,0,.046,.029,16,.041);
        shaft.cyl(P.metal,0,.09,0,.034,.009,14);
        shaft.cyl(0x847972,0,.101,0,.025,.017,6,.022);
        shaft.cyl(P.dark,0,.111,0,.009,.009,8);
    }
    for(let i=0;i<4;++i) outer.disc(P.silver,(i-1.5)*.062,.923,.004,.008,.01,8,.006);
    hang.box(P.sun,.207,1.069,0,.181,.023,.455);
}

function tireDetail(roller) {
    const rim=roller.at(0,0,0,0,0,-H);
    rim.profile(0x403b45,0,0,0,[[.056,-.053],[.102,-.051],
        [radius,-.033],[radius,.034],[.11,.047],[.099,.055],[.059,.056]],36);
    rim.cyl(P.black,0,0,0,.064,.116,20);
}

// Inspection lamps, crossheads and chain tracks under the upper spine.
function throatDetail(tunnel,lamps,base,span,j) {
    const throat=Object.create(tunnel);
    throat.matrix=base.matrix;
    throat.box(0x534136,0,1.055,0,.34,.018,span-.022);
    throat.box(P.gold,0,1.037,.14,.404,.023,.047);
    throat.rod(P.metal,[-.176,1.002,-.104],[.176,1.002,-.104],.017,8);
    for(const d of pairs) {
        throat.box(P.shadow,d*.183,.918,0,.044,.211,.397,.007);
        throat.box(P.yellow,d*.164,.929,.121,.029,.154,.033,.004);
        throat.rod(P.black,[d*.112,1.038,-span*.506],[d*.112,1.038,span*.506],.011,6);
        throat.cyl(P.metal,d*.111,1.018,.14,.019,.027,6);
        throat.rod(P.dark,[d*.151,1.002,-.104],[d*.174,1.002,-.104],.036,10);
        throat.rod(0x786f67,[d*.119,1.002,-.104],[d*.151,1.002,-.104],.022,10,.027);
        throat.rod(P.silver,[d*.115,1.002,-.104],[d*.121,1.002,-.104],.023,10);
        throat.rod(P.ochre,[d*.146,.902,.121],[d*.156,.902,.121],.009,6);
    }
    if(j%3===0) {
        throat.box(P.black,0,1.026,.046,.163,.047,.071,.012);
        throat.box(0x85786a,0,1.004,.046,.149,.009,.061,.004);
        const light=Object.create(lamps);
        light.matrix=base.matrix;
        light.box(0xffdd8b,0,.997,.046,.135,.021,.046,.005);
    }
}

function mechanismLights(frame,lamps) {
    for(const s of pairs) {
        const plate=frame.at(s*1.699,1.273,s*6.457,0,s*H);
        const lit=lamps.at(s*1.699,1.273,s*6.457,0,s*H);
        plate.box(P.panel,0,0,0,.224,.219,.101,.011);
        plate.box(P.metal,0,0,.05,.135,.214,.036,.017);
        plate.box(P.ochre,0,0,-.163,.069,.305,.302);
        for(const e of pairs) {
            plate.disc(e>0?P.amber:P.red,-.091,e*.052,.057,.022,.01,10);
            plate.disc(P.black,0,e*.052,.08,.047,.031,14);
            lit.disc(e>0?P.amber:P.red,0,e*.052,.099,.036,.023,14,.031);
        }
    }
}

// Each station has two carriers and four rollers. Split whole stations
// between two batches by their apparent size, keeping just the close bank
// at full detail. The complete set of original transforms also serves the
// overhead inspection view and the offline contact bake.
function rollerLOD(parent,stations,fineParts,lowParts,open,throat,poses) {
    const [holders,tires]=fineParts,[plain,rubber]=lowParts;
    const fine=new T.Group(),coarse=new T.Group();
    fine.add(holders,tires,open,throat);
    coarse.add(plain,rubber);
    const lod=new T.LOD();
    lod.name='Roller detail';
    lod.addLevel(fine,0);
    lod.addLevel(coarse,12);
    parent.add(lod);
    const frame=holders.instanceMatrix.array.slice();
    const spans=stations.map((center,i)=>({
        bounds:new T.Sphere(center,.613),
        frame:frame.subarray(i*32,i*32+32),
        tires:poses.subarray(i*64,i*64+64),
        detail:false
    }));
    const bounds=new T.Sphere(new T.Vector3(0,.823,0),8.09);
    for(const mesh of [holders,tires,plain,rubber,open]) {
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.boundingSphere=bounds;
    }
    // Seed all slots before the first camera update, including bake mode.
    plain.instanceMatrix.array.set(frame);
    tires.instanceMatrix.array.set(poses);
    rubber.instanceMatrix.array.set(poses);
    coarse.visible=false;
    const eye=new T.Vector3(),matrix=new T.Matrix4(),frustum=new T.Frustum();
    lod.update=function(camera) {
        matrix.copy(this.matrixWorld).invert();
        eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(matrix);
        matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld);
        frustum.setFromProjectionMatrix(matrix);
        const size=1.92/Math.max(.01,camera.projectionMatrix.elements[5]);
        let near=0,far=0;
        for(const station of spans) {
            const distance=eye.distanceTo(station.bounds.center)*size;
            const threshold=station.detail?5.86:5.34;
            const high=open.visible||distance<threshold&&frustum.intersectsSphere(station.bounds);
            station.detail=high;
            const slot=high?near++:far++;
            (high?holders:plain).instanceMatrix.array.set(station.frame,slot*32);
            (high?tires:rubber).instanceMatrix.array.set(station.tires,slot*64);
        }
        fine.visible=near>0;
        coarse.visible=far>0;
        throat.visible=!open.visible&&eye.y<1.45;
        holders.count=near*2;
        tires.count=near*4;
        plain.count=far*2;
        rubber.count=far*4;
        if(near)holders.instanceMatrix.needsUpdate=tires.instanceMatrix.needsUpdate=true;
        if(far)plain.instanceMatrix.needsUpdate=rubber.instanceMatrix.needsUpdate=true;
    };
    return lod;
}

// Match the physical conveyor to the road spline. The small pitch at each
// end keeps the axles tangent to the four-inch lift. The paired rails on
// each side of a unit carry 112 independently phased wheels.
export function conveyor(root,frame,finish,lamps) {
    const hang=new Forge(), roller=new Forge();
    if(frame.charts)hang.charts=[];
    bracketDetail(hang);
    tireDetail(roller);
    mechanismLights(frame,lamps);
    const simplePlate=new Forge(), simpleRoller=new Forge();
    simplePlate.box(P.yellow,.252,.817,0,.079,.374,.401);
    simplePlate.box(P.shadow,.208,.988,0,.136,.159,.385);
    simplePlate.box(P.sun,.194,1.069,0,.204,.023,.455);
    for(const s of pairs) {
        simplePlate.box(P.gold,.293,.699,s*.124,.008,.036,.036);
        simplePlate.box(P.ochre,.243,.641,s*.124,.027,.106,.064);
    }
    simpleRoller.at(0,0,0,0,0,-H).cyl(P.rubber,0,0,0,radius,.126,10);
    const rubber=finish.clone();
    rubber.userData.capstan=true;
    const shaft=finish.clone();
    shaft.userData.throat=true;
    const holders=new T.InstancedMesh(hang.geometry((x,y)=>.74+.18*(y-.6)),shaft,n*2);
    const tires=new T.InstancedMesh(roller.geometry(),rubber,n*4);
    holders.name='Articulated conveyor hangers'; tires.name='Capstan rollers';
    holders.receiveShadow=tires.receiveShadow=true;
    holders.castShadow=true;
    const lowHolders=new T.InstancedMesh(simplePlate.geometry(()=>.786),shaft,n*2);
    const lowTires=new T.InstancedMesh(simpleRoller.geometry(),rubber,n*4);
    lowHolders.name='Conveyor hangers'; lowTires.name='Rubber rollers';
    lowHolders.receiveShadow=lowTires.receiveShadow=lowHolders.castShadow=true;
    const open=new T.InstancedMesh(openCarrier(),finish,n*2);
    open.name='Open bearing carriers';
    open.instanceMatrix=holders.instanceMatrix;
    open.userData.section=true;
    open.receiveShadow=open.castShadow=true;
    open.visible=false;
    tires.userData.shared=true;
    const axles=[],stations=[];
    const tunnel=new Forge();
    for(let j=0;j<n;++j) {
        const z=(j-(n-1)/2)*width, x=zipX(z), y=zipLift(z);
        stations.push(new T.Vector3(x,y+.814,z));
        const dx=(zipX(z+.05)-zipX(z-.05))*10;
        const dy=(zipLift(z+.05)-zipLift(z-.05))*10;
        const yaw=Math.atan(dx);
        const pitch=-Math.atan(dy*Math.cos(yaw));
        const ratio=Math.hypot(1,dx,dy);
        const span=width*ratio;
        const base=frame.at(x,y,z,0,yaw);
        // The two rows of hanger studs sit just outside this folded web.
        // Its top meets the flat chassis while the bottom follows the lift.
        base.box(P.shadow,0,1.109,0,.348,.075,span+.012);
        base.box(P.ochre,0,1.068,0,.386,.017,span+.01);
        base.box(P.shadow,0,1.274-.5*y,0,.208,.294-y,span-.036);
        if(j%3===0)base.box(P.panel,0,1.386-y,0,.302,.043,.241);
        throatDetail(tunnel,lamps,base,span,j);
        const mount=frame.at(x,y+hubY,z,pitch,yaw).at(0,-hubY,0);
        for(let k=0;k<2;++k) {
            const dir=k?-1:1;
            const side=mount.at(0,0,0,0,k*Math.PI);
            holders.setMatrixAt(j*2+k,side.matrix);
            for(const s of pairs) {
                const bearing=side.at(hubX,hubY,s*.124,0,0,camber);
                axles.push({matrix:bearing.matrix,dir,ratio,phase:j*1.674+s*dir*.62});
            }
        }
    }
    const throat=tunnel.mount(root,shaft,'Conveyor throat',null,false);
    throat.receiveShadow=true;
    const roll=new T.Matrix4();
    const poses=new Float32Array(n*64);
    function rotate(travel,state,stride=1) {
        const station=state.s??0;
        const flex=.0031+.0009*clamp(state.strain||0);
        for(let j=0;j<axles.length;++j) {
            const {matrix,dir,ratio,phase}=axles[j];
            const angle=(travel*ratio/radius-phase)%(2*Math.PI);
            roll.makeRotationX(dir*angle).premultiply(matrix);
            // A small amount of radial compliance where the chamfered end
            // of a block meets the next unit at a hinge.
            const u=(station-matrix.elements[14]/stride-ARRIVAL)/PITCH;
            const seam=smooth(.418,.49,Math.abs(u-Math.round(u)));
            roll.elements[13]-=flex*seam;
            roll.toArray(poses,j*16);
        }
    }
    rotate(0,{});
    const kit=rollerLOD(root,stations,[holders,tires],[lowHolders,lowTires],open,throat,poses);
    return function spin(travel,state,stride) {
        open.visible=!!state.cutaway;
        holders.visible=throat.visible=!open.visible;
        kit.visible=open.visible||state.cam!=='cab';
        if(kit.visible)rotate(travel,state,stride);
    };
}
