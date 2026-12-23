// The inspection view keeps the live wheels, end sensors and concrete.
// Exposed girders, pumps and reservoirs are an illustrative section.
// Every crossmember stops outside the path of the moving flanges.
import * as T from 'three';
import {zipLift,zipX} from './road.js';
import {Forge,paint as P,H} from './truck-forge.js';
import {decals} from './truck-paint.js';

const both=[-1,1], oilBlue=0x427182, slate=0x344255;
const fanX=-.954,fanY=1.209,fanZ=2.344;

// Remove the top of each wheel carrier in section, keeping its pivot.
export function openCarrier() {
    const h=new Forge();
    h.box(P.yellow,.279,.728,0,.085,.052,.454,.012);
    h.box(P.shadow,.294,.66,0,.047,.12,.337);
    for(const s of both) {
        h.box(P.panel,.267,.663,s*.124,.047,.119,.067,.01);
        h.cyl(P.silver,.269,.761,s*.124,.018,.027,6);
        h.rod(slate,[.216,.599,s*.124],[.278,.608,s*.124],.036,12,.029);
    }
    return h.geometry();
}

function tracks(g) {
    for(const side of both) {
        const path=(x,height)=>Array.from({length:33},(_,j)=>{
            const z=(j-16)*.479;
            const d=(zipX(z+.05)-zipX(z-.05))*10;
            return [zipX(z)+side*x*Math.hypot(1,d),zipLift(z)+height,z];
        });
        g.bend(P.gold,path(.321,.723),.025,54,8);
        g.bend(P.dark,path(.329,.677),.016,54,6);
        g.bend(P.sun,path(.317,.751),.013,54,6);
    }
}

function girders(g) {
    // The two staggered axles leave a clear route for the diagonal conveyor.
    g.box(P.yellow,-1.683,.842,.372,.168,.261,7.817,.042);
    g.box(P.sun,-1.681,.969,.372,.099,.024,7.648,.009);
    g.box(P.yellow,-1.73,.842,5.283,.104,.235,2.204,.023);
    g.box(P.panel,-1.683,.854,7.039,.171,.374,1.602,.037);
    g.box(P.yellow,-.256,.941,7.596,2.922,.437,.389,.062);
    g.box(P.gold,-.285,.572,7.616,2.816,.204,.362,.043);
    for(const z of [-3.42,-2.371,-1.168,.093,1.279,2.42,3.719,4.232,6.244,7.317]) {
        const edge=zipX(z)-.348;
        const span=edge+1.678;
        const h=.747+zipLift(z);
        const beam=g.at(edge-.5*span,.5*(h+.844),z,0,0,Math.atan2(h-.844,span));
        beam.box(P.panel,0,0,0,span,.141,.097,.017);
        beam.box(P.yellow,0,.068,0,span,.029,.147,.008);
        beam.cyl(P.metal,span*.5-.046,.102,0,.025,.035,6);
        g.cyl(P.silver,-1.677,.992,z,.026,.031,6);
    }
    // Torsion boxes between the wheels and the pump decks.
    g.box(P.shadow,-1.118,.63,1.832,.144,.237,4.861);
    g.box(P.shadow,-.474,.63,2.887,.154,.21,2.887);
    g.box(slate,-.826,.706,5.253,.477,.419,.691,.099);
    g.rod(P.rubber,[-1.384,.688,5.253],[.637,.688,5.253],.124,14);
    g.rod(P.metal,[-.814,.708,3.232],[-.814,.708,5.182],.069,12);
    for(const s of both) {
        g.cyl(P.metal,-.827+s*.168,.884,5.253,.036,.085,6);
        g.rod(P.gold,[-.824+s*.21,.68,5.18],[-.835+s*.197,.852,4.291],.049);
        g.rod(P.gold,[-.824+s*.21,.68,5.299],[-.835+s*.197,.852,6.224],.049);
    }
    g.box(P.yellow,.541,.781,5.269,.134,.227,2.117,.025);
    g.box(P.ochre,.529,.698,5.253,.271,.382,.55,.064);
    for(const z of [4.718,5.807]) {
        g.rod(P.silver,[.581,.871,z],[zipX(z)-.319,.853,z],.037,10);
        g.rod(P.panel,[.594,.871,z],[.796,.861,z],.072,10);
    }
}

function cabinet(g,ink) {
    const deck=g.at(-.876,1,6.834);
    deck.box(P.gold,0,0,0,1.225,.451,1.046,.083);
    deck.box(P.yellow,0,.212,0,1.263,.122,1.072,.059);
    deck.box(P.sun,0,.272,0,1.072,.03,.919,.013);
    for(const s of both) {
        deck.box(P.metal,s*.429,.311,.401,.116,.047,.082,.022);
        deck.box(P.rubber,s*.516,.101,-.51,.076,.159,.047,.018);
    }
    ink.at(-.876,1.293,6.834,-H).badge(0,0,0,.703,.703,decals.seal);
    const tank=g.at(.429,1.035,6.786);
    tank.box(oilBlue,0,0,0,1.038,.481,.944,.123);
    for(const s of both)tank.box(P.metal,s*.344,.017,0,.058,.519,.942,.027);
    tank.cyl(P.dark,0,.259,0,.143,.038,20);
    tank.cyl(P.amber,0,.302,0,.123,.063,16,.106);
    tank.box(P.red,0,.33,0,.159,.023,.054,.009);
    ink.at(-.26,1.163,7.599,-H).badge(0,0,0,2.254,.329,decals.stripes);
    g.rod(P.silver,[-.433,.678,7.873],[.831,.678,7.873],.027,10);
    g.rod(P.panel,[-.433,.678,7.873],[.343,.678,7.873],.065,10);
    g.box(P.gold,.794,1.14,7.711,.418,.192,.239,.031);
    g.rod(P.panel,[.934,1.142,7.698],[1.503,1.142,7.91],.063,8);
    g.bend(P.black,[[.396,1.201,7.207],[.626,1.236,7.479],[.917,1.245,7.5],[1.151,1.18,7.819]],.033);
}

function powerpack(g) {
    const bay=g.at(fanX,.951,fanZ);
    bay.box(P.yellow,0,0,0,1.093,.446,1.843,.105);
    bay.box(P.gold,0,.171,0,1.128,.063,1.86,.027);
    bay.cyl(P.rubber,0,.229,0,.446,.062,30);
    bay.at(0,.268,0,-H).torus(P.metal,0,0,0,.431,.031,32,8);
    for(const s of both) {
        for(let j=0;j<4;++j) {
            bay.box(slate,0,.234,s*(.536+j*.084),.731,.035,.056,.016);
        }
    }
    const motor=g.at(.11,.97,3.272);
    motor.box(oilBlue,0,0,0,.671,.414,1.441,.112);
    for(const s of both)motor.box(P.silver,0,.041,s*.424,.691,.429,.073,.029);
    motor.cyl(P.metal,0,.234,0,.188,.12,18,.16);
    motor.cyl(P.panel,0,.312,0,.136,.069,18);
    g.bend(P.dark,[[.319,.982,3.386],[.609,.962,3.615],[.686,.902,4.274],
        [.727,.777,4.634],[.921,.722,4.757]],.04,17);
    g.bend(slate,[[-1.367,1.033,2.441],[-1.558,1.106,2.674],
        [-1.548,1.128,3.414],[-1.107,1.108,3.646],[-.079,1.025,3.784]],.046,23);
    // A warm metal guard over the transverse hoses.
    g.box(P.panel,-1.106,.98,.358,.608,.254,1.573,.058);
    for(let j=0;j<5;++j) {
        const z=-.124+j*.249;
        g.at(-1.114,1.11,z,0,.75).box(P.dark,0,0,0,.301,.016,.085,.006);
    }
    g.bend(P.rubber,[[-1.545,.858,-2.151],[-1.481,.919,-1.515],
        [-1.487,.994,.947],[-1.111,.974,1.441]],.038,18);
    g.bend(P.amber,[[-1.403,.765,-2.002],[-1.261,.81,-1.534],
        [-1.345,.846,.909],[-1.267,.908,1.594]],.032,18);
}

function fanGeometry() {
    const fan=new Forge();
    for(let j=0;j<7;++j) {
        const leaf=fan.at(0,0,0,0,j*2*Math.PI/7);
        leaf.at(.217,.017,-.049,.19,.269).box(0xd7d1c1,0,0,0,.322,.031,.118,.015);
    }
    fan.cyl(P.shadow,0,.035,0,.103,.066,16,.073);
    fan.cyl(P.dark,0,.083,0,.043,.028,6);
    return fan.geometry();
}

export function openFrame(machine,finish,decal,bake) {
    const group=new T.Group();
    group.name='Open transfer frame';
    group.visible=false;
    machine.add(group);
    const cast=new Forge(),ink=new Forge();
    if(bake)cast.charts=[];
    tracks(cast);
    for(const s of both) {
        const yaw=s<0?Math.PI:0;
        const g=cast.at(0,0,0,0,yaw);
        girders(g);
        cabinet(g,ink.at(0,0,0,0,yaw));
        powerpack(g);
    }
    const section=cast.mount(group,finish,'Open section girders and drives');
    section.userData.section=true;
    ink.mount(group,decal,'Inspection stencils',null,false).receiveShadow=true;
    const rotors=new T.InstancedMesh(fanGeometry(),finish,2);
    rotors.userData.section=true;
    rotors.name='Pump cooling fans';
    rotors.receiveShadow=true;
    group.add(rotors);
    const matrix=new T.Matrix4();
    function turn(t) {
        for(let k=0;k<2;++k) {
            const side=2*k-1;
            matrix.makeRotationY(t*side);
            matrix.setPosition(side*fanX,fanY,side*fanZ);
            rotors.setMatrixAt(k,matrix);
        }
        rotors.instanceMatrix.needsUpdate=true;
    }
    turn(0);
    return function update(state,distance) {
        group.visible=!!state.cutaway;
        if(group.visible)turn(state.time*3.92+distance*1.708);
    };
}
