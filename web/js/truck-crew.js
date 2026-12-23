import * as T from 'three';
import {Forge, H, paint as P} from './truck-forge.js';
import {smooth} from './road.js';
import {decals} from './truck-paint.js';
import {monitor} from './truck-monitor.js';
import {buildFace} from './truck-face.js';
import {buildArms} from './truck-hands.js';
import {buildOperator,fits} from './truck-operators.js';
import {jumpsuit} from './truck-spots.js';
import {buildRex} from './truck-rex.js';
import {operator} from './drivers.js';

const steel=0x827f81, jacket=0xd3e745, stripe=0xff7a2d, navy=0x293349;
const sides=[-1,1];
const waveEase=t=>smooth(0,.17,t)*smooth(1,.84,t);
// Keep the rear face of the padding fixed to its mount. Leave room for
// a turn toward the mirrors, including a long braid or the cap brim.
export const seatBack=[.64,2.195,6.036,.796,1.172,.213,.095];
export const headRest=[.617,2.766,6.063,.61,.397,.195,.084];

// The small luminous index marks on WIPERS, LIGHTS and FLASHERS follow
// their real controls. In the cab the driver cannot see the roof beacons.
function pilotLamps(parent,axes) {
    const lens=new Forge();
    lens.box(0xf9fbff,0,.011,.062,.0075,.031,.004,.0018);
    lens.disc(0xe9f4ff,0,.026,.063,.005,.003,10);
    lens.add(new T.RingGeometry(.038,.042,28),0x89949e,0,0,.0306);
    const lights=new T.InstancedMesh(lens.geometry(),new T.MeshBasicMaterial({vertexColors:true}),3);
    lights.name='Wipers, lights and flashers';
    lights.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(lights);
    const matrix=new T.Matrix4(),tint=new T.Color(),off=new T.Color(.389,.398,.415);
    function index(i,value,r,g,b) {
        matrix.makeRotationZ(.78-1.56*value).premultiply(axes[i]);
        lights.setMatrixAt(i,matrix);
        lights.setColorAt(i,tint.setRGB(r,g,b).lerp(off,1-value));
    }
    function set(state) {
        index(0,state.wet??(state.weather==='rain'?1:0),.26,1.48,2.28);
        index(1,state.lamps||0,1.89,1.52,.68);
        const flash=1.13+1.61*smooth(-.22,.37,Math.cos(state.time*7.67));
        index(2,state.beacons?1:0,flash,.47*flash,.062*flash);
        lights.instanceMatrix.needsUpdate=lights.instanceColor.needsUpdate=true;
    }
    set({time:0});
    return set;
}

function controls(parent,cabin,shell,ink,finish,front) {
    // The hydraulic controls in the ride-along sit to the operator's left.
    // Leave a sight line between the wheel and hatch to the guide wheel.
    shell.box(0x455161,1.383,1.844,6.896,.189,.461,1.221,.036);
    const base=shell.at(1.473,2.134,6.965,0,-H);
    const bank=base.at(0,0,.15,-.385);
    const axes=[];
    bank.box(0x253143,0,0,0,1.092,.575,.168,.037);
    bank.box(0x19222f,0,0,.083,1.009,.501,.011,.004);
    ink.at(1.473,2.134,6.965,0,-H).at(0,0,.15,-.385).badge(0,0,.092,1.012,.507,decals.controls);
    for(let j=0; j<2; ++j) for(let k=0; k<6; ++k) {
        const x=(k-2.5)*.161, y=.124-j*.169;
        const knob = bank.at(x,y,.091,0,0,.35-((k+j)%3)*.49);
        if(k===5&&j===1) {
            knob.disc(P.yellow,0,0,0,.064,.027,20);
            knob.disc(P.silver,0,0,.025,.046,.033,20);
            knob.disc(P.red,0,0,.057,.037,.049,20);
        } else {
            knob.disc(steel,0,0,.009,.049,.028,20);
            knob.disc(P.silver,0,0,.021,.044,.017,20);
            knob.disc(k===4&&j===1?0xee5823:P.dark,0,0,.04,.036,.039,20);
            if(k>=4)axes.push(bank.at(x,y,.091).matrix);
            else knob.box(P.silver,0,.012,.062,.006,.038,.006);
        }
        for(let d=-1; d<=1; ++d) bank.at(x,y,.092,0,0,d*.78).box(P.silver,0,.061,.001,.004,.012,.003);
    }
    const cup=shell.at(1.347,2.437,7.217);
    cup.cyl(P.rubber,.054,-.044,0,.042,.078,20);
    cup.profile(P.black,0,0,0,[[0,-.023],[.096,-.023],[.103,-.014],
        [.103,.014],[.099,.019],[.092,.019],[.087,.012],[0,.012]],28);
    cup.cyl(0xffd69a,0,.105,0,.061,.192,28,.082);
    cup.cyl(0xb8613c,0,.104,0,.07,.074,28,.079);
    cup.cyl(0x342e37,0,.212,0,.089,.022,28);
    cup.cyl(P.black,0,.229,0,.081,.024,28,.077);
    cup.cyl(0x45424a,0,.243,0,.062,.006,28);
    cup.cyl(0x302e38,0,.246,0,.051,.003,28);
    cup.box(0x161523,-.027,.25,-.043,.031,.009,.015,.004);
    const crest=ink.at(1.347,2.541,7.217,0,-2.36);
    crest.badge(0,0,.078,.074,.074,decals.seal);
    const column=shell.at(parent.position.x,0,0);
    column.box(0x364458,.593,1.794,7.314,1.354,.347,.296,.043);
    column.box(0x202737,.583,1.979,7.368,1.397,.081,.197,.037);
    column.cyl(P.black,.614,1.84,7.184,.063,.593);
    column.rod(P.black,[.614,2.053,7.184],[.614,2.294,7.094],.067);
    // Rubber accordion boot around the steering column.
    for(let k=0;k<5;++k) column.cyl(P.rubber,.614,1.997+k*.031,7.179-k*.008,.124-k*.008,.028);
    const wheel=new Forge();
    wheel.torus(0x242736,0,0,0,.274,.026,36,8);
    wheel.disc(0x3c404a,0,0,.019,.091,.064,22);
    const firstPad=wheel.xyz.length;
    wheel.disc(0x1c2230,0,0,.056,.069,.026,24);
    wheel.disc(0x9aaab7,0,0,.071,.043,.012,24);
    wheel.disc(0x37485c,0,0,.078,.036,.009,24);
    // Raised bridge emblem on the spring-loaded horn button.
    for(const s of sides) {
        wheel.box(P.sun,s*.01,-.002,.084,.0044,.046,.003);
        wheel.rod(P.sun,[s*.01,-.021,.084],[s*.027,.01,.084],.0015,6);
    }
    for(let j=0;j<3;j++)wheel.box(P.sun,0,.001-j*.009,.084,.02,.003,.003);
    wheel.box(P.sun,0,.011,.084,.056,.004,.003);
    const endPad=wheel.xyz.length;
    for (let j=0; j<3; ++j) {
        const spoke=wheel.at(0,0,0,0,0,j*Math.PI*2/3);
        spoke.box(0x3c404a,0,.152,0,.049,.238,.032,.009);
        spoke.box(steel,0,.162,.017,.013,.144,.006);
    }
    const steering=wheel.mount(parent,finish,'Hydrostatic steering wheel');
    steering.position.set(.614,2.294,7.094);
    steering.rotation.x=-1.955;
    if(front) {
        const pad=steering.geometry.attributes.position.clone();
        for(let i=firstPad+2;i<endPad;i+=3)pad.array[i]-=.006;
        steering.geometry.morphAttributes.position=[pad];
        steering.updateMorphTargets();
    }
    // Short joystick with an amber thumb switch on the opposite side.
    shell.box(0x394052,-.128,1.894,6.867,.273,.191,.377,.047);
    shell.cyl(P.rubber,-.132,2.068,6.971,.037,.244,12);
    shell.cyl(P.dark,-.132,2.203,6.971,.056,.17,12,.069);
    shell.ball(P.rubber,-.132,2.28,6.971,.069,.056,.069);
    shell.cyl(P.amber,-.132,2.33,6.971,.034,.018);
    shell.box(0x253143,-.891,1.796,5.966,.799,.248,.641,.069);
    shell.box(0x455161,-.899,2.101,5.633,.799,.81,.166,.069);
    return {steering,indicate:pilotLamps(cabin,axes)};
}

// Drape the reflective bands over the chest and shoulder seams. The same
// ellipsoids form the jacket below. The central tape carries a pocket zip.
function tape(g,colour,s,width,layer) {
    const rows=16,columns=4;
    const xyz=[],uv=[],index=[];
    for(let r=0;r<=rows;r++) {
        const v=r/rows,y=.249-v*.414;
        for(let c=0;c<=columns;c++) {
            const u=c/columns,x=s*(.125+.095*v)+(u-.5)*width;
            const z=-.027+.249*Math.sqrt(Math.max(0,1-(x/.364)**2-((y+.013)/.355)**2));
            const arm=-.015+.172*Math.sqrt(Math.max(0,1-((Math.abs(x)-.284)/.156)**2-((y-.063)/.165)**2));
            xyz.push(x,y,Math.max(z,arm)+layer);
            uv.push(u,1-v);
            if(c<columns&&r<rows) {
                const a=r*(columns+1)+c,b=a+columns+1;
                index.push(a,b,a+1,b,b+1,a+1);
            }
        }
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geom.setIndex(index);
    geom.computeVertexNormals();
    g.add(geom,colour);
}

function uniform(parent,finish,fit) {
    const g=new Forge();
    g.box(navy,0,-.264,-.067,.538,.205,.467,.081);
    g.ball(jacket,0,-.013,-.027,.364,.355,.249,24);
    g.cyl(fit?new T.Color(fit.skin).multiplyScalar(.61):0xa15b3b,0,.29,0,.119,.181+(fit?.height||0));
    g.cyl(navy,0,.243,0,.184,.048,28);
    g.cyl(0x49556a,0,.267,0,.181,.009,28,.178);
    tape(g,0x809330,0,.021,.003);
    tape(g,0xeff590,0,.006,.005);
    const pull=g.at(0,.166,.195,-.43);
    pull.box(navy,0,0,0,.023,.036,.012,.004);
    pull.box(P.silver,0,-.014,.008,.015,.025,.009,.003);
    for (const s of sides) {
        // Reflective safety bands follow the drape of the jacket.
        g.ball(jacket,s*.284,.063,-.015,.156,.165,.172,18);
        tape(g,stripe,s,.077,.004);
        tape(g,0xfff3c6,s,.034,.006);
        g.rod(navy,[s*.154,-.273,.016],[s*.146,-.276,.453],.119,10);
        g.rod(navy,[s*.146,-.276,.453],[s*.135,-.571,.529],.104,10);
    }
    const torso=g.mount(parent,finish,'Reflective jacket');
    torso.position.set(.598,2.234+(fit?.height||0)*.68,6.519);
    torso.scale.x=fit?.build||1;
    return torso;
}

// Only the requested operator is built. Keep the control panel, wheel,
// horn linkage and seat in place when the player changes the occupant.
export function occupant(group,paint,front,id) {
    if(id==='rex')return buildRex(group,paint,front);
    const fit=fits[id],skin=fit?.skin??0xffc28b;
    const torso=id==='hannah'?jumpsuit(group,paint,fit):uniform(group,paint,fit);
    const turn=fit?buildOperator(group,paint,front,id):buildFace(group,paint,front,skin);
    const pose=buildArms(group,paint,skin,front,fit);
    return (wheel,state,inside,wave,jolt)=>{
        torso.visible=!inside;
        torso.scale.y=1+.011*Math.sin(state.time*2.1+(front?0:1));
        turn(state,inside,wave,jolt);
        pose(wheel,state,wave);
    };
}

export function buildCrew(parent,shell,ink,finish,front) {
    const paint=finish.clone();
    paint.userData.operator=true;
    paint.color.setRGB(1.145,1.109,1.086);
    paint.metalness=.015;
    paint.roughness=.725;
    const seat=new T.Group();
    seat.position.x=front?-.027:-.135;
    seat.name=front?'Pickup operator':'Laydown operator';
    parent.add(seat);
    const chair=shell.at(seat.position.x,0,0);
    chair.box(0x313b4a,.612,1.835,6.285,.783,.233,.81,.09);
    chair.box(0x273141,...seatBack);
    chair.box(0x394253,...headRest);
    const {steering,indicate}=controls(seat,parent,shell,ink,paint,front);
    const display=monitor(parent,shell,front);
    const cast=new Map();
    function load(id) {
        const group=new T.Group();
        group.name=operator(id).name;
        seat.add(group);
        const rig={id,group,animate:occupant(group,paint,front,id)};
        cast.set(id,rig);
        return rig;
    }
    // Preserve the original mesh traversal for the baked cab shadows.
    let current=load('walt');
    return function update(state,jolt) {
        const inside=state.seatView===undefined?front&&state.cam==='cab':state.seatView===(front?-1:1);
        if(display)display(state);
        indicate(state);
        const id=operator(state.driver).id;
        if(current.id!==id) {
            current.group.visible=false;
            current=cast.get(id)||load(id);
            current.group.visible=true;
        }
        steering.rotation.z=(front?-1:1)*.658*(state.steer||0);
        steering.position.y=2.294+.0018*jolt;
        const wave=waveEase(state.wave||0);
        current.animate(steering,state,inside,wave,jolt);
    };
}
