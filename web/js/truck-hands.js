import * as T from 'three';
import {Forge,paint as P} from './truck-forge.js';
import {printSleeves} from './truck-spots.js';
import {smooth} from './road.js';

const navy=0x29364b;
const up=new T.Vector3(0,1,0),toward=new T.Vector3(0,0,1);
const contact=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI);

// Loft the palm and each curved finger as a single rounded surface. The
// varying radii soften the knuckles while leaving a defined pad at each tip.
function loft(g,skin,sides) {
    const positions=[],indices=[];
    function ring(center,u,v,rx,ry=rx) {
        const p=new T.Vector3();
        const start=positions.length/3;
        for(let j=0;j<sides;++j) {
            const angle=j*2*Math.PI/sides;
            p.copy(center).addScaledVector(u,rx*Math.cos(angle)).addScaledVector(v,ry*Math.sin(angle));
            positions.push(p.x,p.y,p.z);
            if(!start)continue;
            const a=start+j,b=start+(j+1)%sides;
            indices.push(a-sides,b-sides,a,b-sides,b,a);
        }
    }
    function finish(first,last) {
        const n=positions.length/3;
        positions.push(...first.toArray(),...last.toArray());
        for(let j=0;j<sides;++j) {
            const k=(j+1)%sides;
            indices.push(k,j,n,n-sides+j,n-sides+k,n+1);
        }
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geo.setAttribute('uv',new T.BufferAttribute(new Float32Array((n+2)*2),2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        g.add(geo,skin);
    }
    return {ring,finish};
}

function palm(g,skin,s,open) {
    const surface=loft(g,skin,20);
    const right=new T.Vector3(1,0,0),back=new T.Vector3(0,0,-1);
    // Carry the back of the hand into the cuff. As the grip closes the
    // wrist rolls back from the rim while the fingers stay in contact.
    const shape=open?[
        [-.109,0,-.006,.024,.019],[-.097,0,-.006,.036,.03],[-.086,0,-.004,.042,.034],
        [-.075,0,-.002,.045,.034],[-.064,-.001,-.001,.049,.033],
        [-.048,-.003,0,.054,.032],[-.027,-.006,.001,.062,.034],[-.006,-.006,0,.066,.034],
        [.019,-.004,-.002,.067,.032],[.038,-.002,-.001,.064,.026],[.05,0,0,.059,.021],
        [.056,0,0,.049,.015],[.059,0,0,.032,.008]
    ]:[
        [-.109,0,-.088,.024,.02],[-.098,0,-.088,.036,.03],[-.085,0,-.084,.043,.036],
        [-.071,-.003,-.074,.048,.041],[-.057,-.004,-.063,.053,.042],
        [-.044,-.006,-.054,.058,.039],[-.031,-.008,-.05,.061,.037],[-.008,-.007,-.05,.062,.036],
        [.016,-.007,-.049,.061,.035],[.033,-.006,-.048,.058,.033],[.05,-.004,-.047,.05,.029],
        [.063,-.003,-.046,.038,.022],[.071,-.001,-.044,.024,.014]
    ];
    for(const [y,x,z,w,d] of shape) {
        const flatten=open?0:Math.max(0,z+d+.024);
        surface.ring(new T.Vector3(x*s,y,z-flatten*.57),right,back,w,d-flatten*.43);
    }
    surface.finish(new T.Vector3(0,-.114,open?-.006:-.088),new T.Vector3(0,open?.061:.075,open?0:-.044));
}

function digit(g,skin,points,across,radii) {
    const surface=loft(g,skin,10);
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const p=new T.Vector3(),tangent=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
    let first;
    for(let i=0;i<=10;++i) {
        const t=i*.1;
        curve.getPoint(t,p);
        curve.getTangent(t,tangent);
        u.copy(across).addScaledVector(tangent,-tangent.dot(across)).normalize();
        v.crossVectors(tangent,u);
        if(i===0)first=p.clone().addScaledVector(tangent,-.008);
        const r=i%2?.5*(radii[(i-1)/2]+radii[(i+1)/2]):radii[i/2];
        surface.ring(p,u,v,r);
    }
    const cap=radii[5];
    for(const a of [.5,1.04])
        surface.ring(p.clone().addScaledVector(tangent,cap*Math.sin(a)),u,v,cap*Math.cos(a));
    surface.finish(first,p.addScaledVector(tangent,cap));
}

// Matching topology lets the fingers uncurl before the palm leaves the
// steering rim. Local Y runs through the circle of curled fingers.
function handShape(skin,s,open,release=false) {
    const g=new Forge();
    palm(g,skin,s,open);
    const across=open?new T.Vector3(1,0,0):new T.Vector3(0,-s,0);
    for(let j=0;j<4;++j) {
        const index=j-1.5;
        const scale=[.925,1,1,.973][j];
        const radii=[.015,.019,.018,.017,.016,.0155].map(r=>r*scale);
        if(open) {
            const x=-s*index*.031;
            const h=[.106,.127,.136,.125][j];
            digit(g,skin,[[x*.94,.029,-.002],[x,.047,-.002],[x*1.065,.063,.001],
                [x*1.18,.45*h+.038,.006],[x*1.307,.796*h+.014,.014],[x*1.422,h,.021]],
                across,radii);
        } else {
            const y=index*.032;
            const curve=s*(Math.sqrt(.274**2-y*y)-.274);
            const point=(x,z)=>[s*x+curve,y,z];
            digit(g,skin,[point(-.003,-.063),point(.022,-.067*scale),point(.043,-.049),
                point(.051,-.015),point(release?.058:.044,.018),
                release?point(.06,.052):point(.015,.038)],across,radii);
        }
    }
    const thumb=open?
        [[-s*.019,-.041,.008],[-s*.043,-.024,.019],[-s*.061,-.009,.024],
            [-s*.074,.01,.028],[-s*.086,.026,.028],[-s*.092,.041,.025]]:
        [[-s*.024,-.055,-.048],[-s*.043,-.042,-.051],[-s*.066,-.024,-.044],
            [-s*.072,.003,-.031],[-s*.064,.023,-.019],[-s*.049,.036,-.007]];
    digit(g,skin,thumb,toward,[.018,.027,.025,.023,.02,.018]);
    return g.geometry((x,y,z,nx,ny,nz)=>skin===0xffc28b?1.126:1.29+.225*ny+.37*Math.abs(nx));
}

function hand(parent,paint,skin,s) {
    const closed=handShape(skin,s,false);
    if(s<0) {
        const open=handShape(skin,s,true).attributes;
        const release=handShape(skin,s,false,true).attributes;
        closed.morphAttributes.position=[open.position,release.position];
        closed.morphAttributes.normal=[open.normal,release.normal];
    }
    const part=new T.Mesh(closed,paint);
    part.name='Operator grip';
    part.castShadow=part.receiveShadow=true;
    parent.add(part);
    return part;
}

function sleeves(parent,paint,skin,fit) {
    const fabric=fit?.sleeve??navy;
    const upper=new Forge(),fore=new Forge();
    upper.cyl(fabric,0,.5,0,.104,1,16,.089);
    upper.cyl(fit?.cuff??0x37465d,0,.464,0,.103,.11,16,.101);
    upper.cyl(0xffb33f,0,.489,0,.103,.031,16);
    upper.ball(fabric,0,1,0,.089,.274,.089,16);
    fore.profile(fabric,0,0,0,[[.084,-.018],[.089,.017],[.091,.218],[.085,.431],
        [.08,.588],[.083,.651],[.077,.707],[.072,.751]],18);
    fore.profile(fit?.sleeve??0x223046,0,0,0,[[.071,.714],[.078,.724],[.079,.749],[.074,.782]],18);
    fore.profile(fit?.cuff??0x485365,0,0,0,[[.073,.754],[.079,.773],[.076,.813],
        [.067,.897],[.062,.926]],18);
    fore.profile(fit?.sleeve??0x213044,0,0,0,[[.06,.887],[.068,.911],[.067,.937],
        [.063,.952],[.041,.952],[.034,.944]],18);
    fore.ball(skin,0,.949,0,.036,.098,.035,16);
    function pair(shape,label) {
        const mesh=new T.InstancedMesh(shape.geometry(),paint,2);
        mesh.name=label;
        mesh.boundingSphere=new T.Sphere(new T.Vector3(.61,2.4,6.832),1.12);
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.castShadow=mesh.receiveShadow=true;
        parent.add(mesh);
        return mesh;
    }
    const arms=pair(upper,'Uniform sleeves');
    if(fit?.print)printSleeves(parent,paint,arms);
    return [arms,pair(fore,'Uniform cuffs')];
}

function arm(parent,paint,skin,s,front,fit) {
    const build=fit?.build??1,thickness=1+.66*(build-1);
    const grip=hand(parent,paint,skin,s);
    const shoulder=new T.Vector3(.598+s*.31*build,2.288+(fit?.height||0)*.68,6.526);
    const reach=new T.Vector3(),bend=new T.Vector3(),elbow=new T.Vector3(),wrist=new T.Vector3();
    const origin=new T.Vector3(),axis=new T.Vector3(),scale=new T.Vector3();
    const q=new T.Quaternion(),pose=new T.Euler(),matrix=new T.Matrix4();
    const upper=.327,lower=.356;
    function sleeve(mesh,base,tip) {
        axis.subVectors(tip,base);
        scale.set(thickness,axis.length(),thickness);
        q.setFromUnitVectors(up,axis.normalize());
        mesh.setMatrixAt(s<0?0:1,matrix.compose(base,q,scale));
    }
    return function update(wheel,state,wave,pair) {
        const t=state.wave||0;
        const lift=s<0?wave:0;
        const at=(state.time+(front?2.246:0)+(s>0?6.13:0))%14.77;
        const adjust=smooth(3.26,3.54,at)*smooth(5.43,5.14,at)*(1-Math.abs(state.steer||0));
        const angle=.151+.068*adjust;
        q.setFromAxisAngle(toward,-s*angle).premultiply(wheel.quaternion);
        grip.position.set(s*.274,0,0).applyQuaternion(q).add(wheel.position);
        grip.quaternion.copy(q).multiply(contact);
        let spread=0,tap=0,press=0;
        // Keep one hand around the rim. The other opens and reaches across
        // to depress the sprung horn pad in the center of the steering wheel.
        if(s<0) {
            const age=state.time-(state.lastHorn??-1);
            tap=smooth(0,.184,age)*smooth(.48,.267,age);
            press=smooth(.157,.197,age)*smooth(.298,.247,age)*(1-smooth(.27,.43,lift));
            if(front)wheel.morphTargetInfluences[0]=press;
        }
        const open=tap+lift*(1-tap),reachPad=smooth(.33,.95,tap),raise=smooth(.33,.95,lift);
        if(reachPad>0) {
            q.setFromEuler(pose.set(wheel.rotation.x,0,.94));
            origin.set(0,.035,.114-.006*press).applyQuaternion(q).add(wheel.position);
            grip.position.lerp(origin,reachPad);
            grip.quaternion.slerp(q.multiply(contact),reachPad);
        }
        if(raise>0) {
            const swing=t*22.72;
            origin.set(.14+.068*Math.sin(swing),2.698+.038*Math.cos(swing),6.972+.018*Math.cos(t*9));
            grip.position.lerp(origin,raise);
            grip.position.y+=.186*raise*(1-raise);
            grip.position.z-=.149*raise*(1-raise);
            pose.set(.096,-.133,.216+.389*Math.cos(swing),'YXZ');
            grip.quaternion.slerp(q.setFromEuler(pose),raise);
        }
        if(s<0) {
            const clear=smooth(.081,.51,open),move=reachPad+raise*(1-reachPad);
            const height=.161*(clear-move)+.019*Math.sin(move*Math.PI);
            grip.position.addScaledVector(origin.copy(toward).applyQuaternion(wheel.quaternion),height);
            spread=smooth(.36,.72,open);
            grip.morphTargetInfluences[0]=spread;
            grip.morphTargetInfluences[1]=smooth(0,.105,open)*(1-spread);
        }
        wrist.set(0,-.07,-.088+.082*spread).applyQuaternion(grip.quaternion).add(grip.position);

        // Solve the elbow from the current hand target. Projection into the
        // plane normal to the reach keeps both elbows pitched slightly out.
        reach.subVectors(wrist,shoulder);
        const length=reach.length();
        reach.normalize();
        const stretch=Math.max(1,(length+.006)/(upper+lower));
        const a=upper*stretch,b=lower*stretch;
        const along=.5*(length+(a*a-b*b)/Math.max(.001,length));
        const tuck=(1-smooth(.24,.64,Math.abs(state.steer||0)))*(1-reachPad);
        bend.set(s*.98,-.12-.2*tuck*(1-raise)-.55*raise,-.354);
        bend.addScaledVector(reach,-bend.dot(reach)).normalize();
        elbow.copy(shoulder).addScaledVector(reach,along)
            .addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
        sleeve(pair[0],shoulder,elbow);
        sleeve(pair[1],elbow,wrist);
    };
}

export function buildArms(parent,paint,skin,front,fit) {
    const pair=sleeves(parent,paint,skin,fit);
    const motion=[-1,1].map(s=>arm(parent,paint,skin,s,front,fit));
    return function update(wheel,state,wave) {
        for(const move of motion)move(wheel,state,wave,pair);
        for(const mesh of pair)mesh.instanceMatrix.needsUpdate=true;
    };
}
