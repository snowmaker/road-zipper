import * as T from 'three';
import {Forge, H, paint as P} from './truck-forge.js';
import {roadX,roadDX,roadY,smooth,clamp} from './road.js';
import {armLength,home,arc,blade,hingeX,hingeY,rake} from './truck-rain.js';
import {convexMirror} from './truck-mirror.js';

// A steering correction moves the two ends of the long machine on
// different arcs. Resolve each axle's actual motion in the current frame.
// This also accounts for the approach curves and the two wheel tracks.
export function axlePaths(root) {
    const previous=new T.Matrix4(),step=new T.Matrix4();
    let lastS,elapsed=0,advance=0,valid=false,reset=false;
    function move(q,dt,distance) {
        root.updateMatrix();
        elapsed=dt;
        advance=distance;
        const ds=q.s-lastS;
        reset=lastS==null||ds<0||ds>dt*32+.02||(ds>0&&Math.abs(q.prevS-lastS)>.01);
        valid=!reset&&ds>1e-5&&dt>0;
        if(valid) {
            step.copy(root.matrix).invert().multiply(previous);
            const center=Math.hypot(step.elements[12],step.elements[14]);
            valid=center>.76*distance&&center<1.35*distance;
        }
        previous.copy(root.matrix);
        lastS=q.s;
    }
    function tire(x,y,z,radius,stop) {
        const pose={angle:0,yaw:0};
        return ()=>{
            if(reset)pose.yaw=0;
            if(!advance)return pose;
            let distance=advance,track=0,dx=0,dz=advance;
            if(valid) {
                const m=step.elements;
                dx=(m[0]-1)*x+m[4]*y+m[8]*z+m[12];
                dz=m[2]*x+m[6]*y+(m[10]-1)*z+m[14];
                track=clamp(Math.atan2(dx,dz),-stop,stop)*smooth(.03,.32,advance/elapsed);
            }
            // Damp the steering knuckles through a quick reversal. Rolling
            // distance is the component parallel to the turned tread.
            pose.yaw+=(track-pose.yaw)*(1-Math.exp(-12*elapsed-9*advance));
            if(valid)distance=clamp(dz*Math.cos(pose.yaw)+dx*Math.sin(pose.yaw),.8*advance,1.2*advance);
            pose.angle=(pose.angle+distance/radius)%(Math.PI*2);
            return pose;
        };
    }
    return {move,tire};
}

export function groundShadow(parent) {
    // A short-range sky-occlusion term under the heavy frame, with a second
    // softer contact per tire. The texture is in the truck's deck plane.
    const c=document.createElement('canvas');
    c.width=256; c.height=768;
    const ctx=c.getContext('2d'), im=ctx.createImageData(c.width,c.height);
    for(let i=0;i<c.width;i++) for(let j=0; j<c.height;j++) {
        const x=6.4*((i+.5)/c.width-.5), z=19.78*((j+.5)/c.height-.5);
        const a=Math.abs(x),b=Math.abs(z);
        const body=smooth(2.974,.341,a)*smooth(9.331,6.209,b);
        const belly=smooth(2.171,1.124,a)*smooth(8.749,6.877,b);
        let tire=0,cabinet=0;
        for(const sign of [-1,1]) {
            // The solid end cabinet hangs just above the deck. Its shadow
            // stops short of the open throat and follows the wheel well.
            cabinet+=smooth(1.727,.824,Math.abs(x+sign*.484))
                *smooth(1.371,.465,Math.abs(z-sign*7.395));
            const k=Math.abs(x+sign*.811);
            tire+=smooth(1.567,.567,k)*smooth(1.601,.449,Math.abs(z-sign*5.253));
            for(const u of [-1.394,-.213]) {
                const r=(x-sign*u)**2*14+(z-sign*5.253)**2*8;
                tire+=2.08*Math.exp(-r);
            }
        }
        const caster=Math.exp(-x*x*32-(b-8.821)**2*23);
        const patch=Math.exp(-x*x*158-(b-8.821)**2*143);
        const alpha=1-(1-.39*body)*(1-.27*belly)*(1-.28*tire)*(1-.63*caster)
            *(1-.39*cabinet)*(1-.57*patch);
        const o=(i+j*c.width)*4;
        im.data[o]=im.data[o+1]=im.data[o+2]=255;
        im.data[o+3]=Math.min(255,alpha*255);
    }
    ctx.putImageData(im,0,0);
    const geo=new T.PlaneGeometry(6.4,19.78,8,12).rotateX(-H);
    const field=geo.attributes.position;
    field.setUsage(T.DynamicDrawUsage);
    const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0x181b29,transparent:true,depthWrite:false});
    const shade=new T.Mesh(geo,mat);
    shade.name='Soft ground contact';
    shade.position.y=.012;
    shade.renderOrder=-1;
    parent.add(shade);
    // One Newton step projects onto the local route. The few millimetres
    // of height variation matter at the crown and on the north approach.
    // Share the resulting deck height with all six ground wheels.
    const frame=new T.Matrix4();
    let aligned=false;
    function height(x,z) {
        if(!aligned)return 0;
        const m=frame.elements;
        const east=m[12]+m[0]*x+m[8]*z,north=-m[14]-m[2]*x-m[10]*z;
        const tangent=roadDX(north);
        const s=north+(east-roadX(north))*tangent/(1+tangent*tangent);
        const offset=(east-roadX(s))*Math.sqrt(1+roadDX(s)**2);
        return (roadY(s)-.009*Math.abs(offset)-m[13]-m[1]*x-m[9]*z)/m[5];
    }
    function follow(state) {
        parent.updateWorldMatrix(true,false);
        if(frame.equals(parent.matrixWorld))return;
        frame.copy(parent.matrixWorld);
        aligned=Number.isFinite(state.s)&&Math.abs(frame.elements[13]-roadY(state.s))<.1;
        for(let j=0;j<field.count;j++)field.setY(j,height(field.getX(j),field.getZ(j)));
        field.needsUpdate=true;
    }
    return {shade,follow,height};
}

export function mirrorRig(parent,frame,finish) {
    const arm=new Forge();
    const fixture=arm.at(.163,0,-.066,0,.267);
    fixture.box(P.rubber,0,0,0,.238,.433,.128,.054);
    fixture.box(P.panel,0,0,.052,.209,.391,.068,.031);
    fixture.box(P.black,0,0,-.06,.209,.402,.018,.008);
    fixture.box(0x91a6ad,0,0,-.068,.184,.364,.012,.005);
    for(const side of [-1,1]) {
        arm.rod(P.rubber,[0,side*.184,0],[.113,side*.184,.003],.026);
        arm.cyl(P.dark,0,side*.183,0,.039,.064,12);
        arm.cyl(P.metal,0,side*.195,0,.0394,.009,12);
    }
    const mirrors=new T.InstancedMesh(arm.geometry(),finish,4);
    mirrors.name='Spring-mounted traffic mirrors';
    mirrors.castShadow=mirrors.receiveShadow=true;
    parent.add(mirrors);
    const reflect=convexMirror(parent,fixture);
    const groups=[];
    for (const end of [-1,1]) for (const side of [-1,1]) {
        const x=1.756*side, y=2.968, z=7.935*end;
        const hinge=frame.at(x,y,z,0,side>0?0:Math.PI);
        hinge.cyl(P.black,0,0,0,.023,.477,12);
        for(const s of [-1,1]) {
            const d=side*end;
            const h=.236*s;
            hinge.box(P.rubber,-.184,h,-.795*d,.108,.106,.192,.026);
            hinge.bend(P.dark,[[-.197,h,-.795*d],[-.043,h,-.754*d],
                [-.017,h,-.472*d],[-.013,h,-.133*d],[0,h,0]],.019,10,8);
            hinge.cyl(P.black,0,h,0,.033,.052,10);
            hinge.cyl(P.metal,0,h+s*.033,0,.017,.019,6);
        }
        groups.push({side,end,matrix:hinge.matrix});
    }
    const orientation=new T.Matrix4(),flip=new T.Matrix4().makeRotationX(Math.PI);
    function update(state,dt,cars,jolt=0) {
        for(let i=0; i<groups.length; ++i) {
            const g=groups[i];
            const k=g.side===state.impactSide ? state.impact||0 : 0;
            const hit=(1-Math.exp(-32*(1-k)))*Math.pow(k,.67)*(1.148+.481*Math.sin(14.4*k))+.0041*jolt;
            orientation.makeRotationY(-g.side*g.end*hit).premultiply(g.matrix);
            if(g.end!==g.side)orientation.multiply(flip);
            mirrors.setMatrixAt(i,orientation);
            if(g.end===-1&&g.side===-1)reflect(state,dt,cars,orientation,hit);
        }
        mirrors.instanceMatrix.needsUpdate=true;
    }
    update({});
    return update;
}

// The blade follows a parallel linkage, keeping the rubber vertical while
// its crank sweeps across the glass. In dry weather it parks on the left.
export function wiperRig(parent,finish) {
    const parts=new Forge();
    parts.box(P.rubber,0,0,0,.027,blade,.019,.008);
    parts.box(P.black,0,0,.012,.036,.659,.018,.008);
    parts.disc(0x555662,0,0,.028,.029,.027,10);
    const arm=new Forge();
    arm.box(P.black,0,armLength*.5,0,.025,armLength,.024);
    arm.box(0x343038,.037,.301,.002,.013,.607,.015);
    arm.rod(P.black,[.037,.603,.002],[0,.874,.002],.007,6);
    const rubber=parts.mount(parent,finish,'Rain blade',null,false);
    const crank=arm.mount(parent,finish,'Wiper crank',null,false);
    const pivot=new T.Vector3(hingeX,hingeY,.109);
    const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),rake);
    const normal=new T.Vector3(0,0,1);
    const pane=new T.Vector3(0,2.543,7.703);
    const swivel=new T.Quaternion();
    crank.position.copy(pivot).applyQuaternion(tilt).add(pane);
    rubber.quaternion.copy(tilt);
    function update(sweep) {
        const turn=home-arc*(.5-.5*Math.cos(2*Math.PI*sweep));
        swivel.setFromAxisAngle(normal,-turn);
        crank.quaternion.multiplyQuaternions(tilt,swivel);
        rubber.position.set(0,armLength,-.043).applyQuaternion(crank.quaternion).add(crank.position);
    }
    update(0);
    return {update,blade:rubber};
}
