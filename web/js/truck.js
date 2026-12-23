// Golden Gate District No. 471, built in meters from the supplied road
// footage and operator photographs. The two cabs and their running gear
// are rotated copies. Each operator sits over their own end of the ribbon.
import * as T from 'three';
import {roadStride} from './road.js';
import {shadowShape} from './shadow-shape.js';
import {moveWipers} from './wipers.js';
import {Forge, H, paint as P, roundRect, clearStock} from './truck-forge.js';
import {decals, paintAtlas} from './truck-paint.js';
import {conveyor} from './truck-conveyor.js';
import {guideGear} from './truck-guide.js';
import {buildCrew} from './truck-crew.js';
import {truckLOD, distantTruck, cabVisibility, bandAssemblies, wheelVisibility} from './truck-lod.js';
import {axlePaths, groundShadow, mirrorRig, wiperRig} from './truck-motion.js';
import {ambient} from './truck-occlusion.js';
import {truckLights} from './truck-lights.js';
import {openFrame} from './truck-section.js';
import {truckCoat} from './truck-coat.js';
import {rainOnGlass,rake,hingeX,hingeY} from './truck-rain.js';

const PI=Math.PI;
const both=[-1,1];

function steps(wall) {
    // Looking down through the access hatch one sees two anti-slip treads,
    // inner guide rails and an open stirrup hanging below the sill.
    const step=wall.at(-.898,.627,0);
    step.box(0x493332,0,.351,-.277,.618,.808,.042);
    for(const s of both) {
        step.box(P.ochre,.282*s,.329,-.121,.043,.79,.284);
        step.box(P.yellow,.258*s,-.166,-.011,.05,.308,.084,.01);
        step.disc(P.metal,.258*s,-.125,.066,.016,.017,6);
        step.box(P.gold,.233*s,.387,-.211,.051,.752,.064);
    }
    step.rod(P.silver,[-.235,.57,-.142],[.225,.082,-.142],.031,8);
    for(let i=0;i<3;++i) {
        const y=-.305+.342*i;
        step.box(P.yellow,0,y,0,.559,.052,.169,.011);
        step.box(P.dark,0,y+.026,.007,.479,.009,.114);
        for(let j=-4;j<=4;++j)step.box(P.ochre,.048*j,y+.031,.005,.016,.008,.078);
    }
}

function sideShell(g,ink) {
    // Port running gear and starboard transfer cutout meet beneath the
    // central door. Side hatches are separately pressed sheets.
    const wall=g.at(-1.703,0,0,0,-H);
    const lettering=ink.at(-1.792,0,0,0,-H);
    const arch=Array.from({length:13},(_,j)=>{
        const a=(j-6)*.098;
        return [5.253+.836*Math.sin(a),.626+.836*Math.cos(a)];
    });
    wall.plate(P.panel,[[-1.72,1.489],[-1.274,.501],[3.767,.501],[4.411,1.322],
        ...arch,[6.087,1.322],[6.862,.51],[7.803,.512],[7.84,1.518]],0,.122,.014,
        [roundRect(-.898,.977,.546,.731,.034,2)]);
    steps(wall);
    wall.plate(P.yellow,[[-7.748,1.437],[7.748,1.437],[6.115,3.941],[-6.115,3.941]],0,.068,.024);
    wall.box(P.panel,0,1.481,.038,15.363,.125,.04);
    for(const side of both) {
        wall.rod(P.sun,[side*7.735,1.473,.048],[side*6.149,3.927,.048],.032,8);
        wall.rod(P.gold,[side*7.741,1.453,.029],[side*6.148,3.943,.029],.047,8);
    }
    for(let j=-4; j<=4; ++j) {
        const x=j*1.426-.12;
        wall.box(P.gold,x,2.717,.061,.009,2.346,.003);
        wall.box(P.sun,x+.013,2.717,.061,.009,2.346,.003);
    }
    wall.box(P.gold,-.84,2.717,.064,1.399,2.245,.008);
    wall.box(P.yellow,-.84,2.717,.074,1.366,2.21,.013);
    wall.disc(P.silver,-.305,2.411,.101,.045,.032,10);
    wall.box(P.ochre,-.391,2.394,.095,.048,.199,.037,.014);
    wall.box(P.metal,-.393,2.404,.13,.033,.182,.044,.014);
    for(const d of both) {
        wall.cyl(P.shadow,-1.536,2.751+d*.772,.094,.036,.187,10);
        wall.cyl(P.metal,-1.536,2.751+d*.772,.094,.039,.034,10);
    }
    wall.box(P.sun,0,3.926,.058,12.287,.069,.042,.017);
    for(const x of [-5.72,5.72]) wall.box(P.silver,x,3.802,.085,.16,.048,.065,.018);
    lettering.badge(-5.063,3.048,0,1.374,1.374,decals.seal);
    lettering.badge(2.898,2.763,0,5.687,.894,decals.stripes);
    for(const x of [-6.342,6.461]) lettering.badge(x,1.687,0,.396,.211,decals.fleet);
    // Side marker stacks.
    for(const u of [-.262,7.293]) {
        wall.box(P.black,u,1.147,.091,.123,.22,.05,.019);
        wall.disc(P.red,u,1.097,.131,.046,.033);
        wall.disc(P.amber,u,1.201,.131,.046,.033);
    }
    // Inner sill and shaded wheel housing.
    g.box(P.dark,-1.044,1.407,5.261,1.128,.021,2.641,.009);
    g.box(P.rubber,-.772,.789,5.328,.104,.937,2.928);
    g.box(0x33303a,-1.304,.86,6.618,.723,.71,.077,.027);
    for(const side of both) {
        g.rod(P.dark,[-.965,.703,5.262],[-.908,1.188,5.262+side*.983],.056);
        const a=[-1.462,1.344,5.253+side*.992],b=[-1.253,.841,5.253+side*.792];
        const pin=[-.915,.841,5.253+side*.792];
        g.rod(P.dark,pin,[-.909,.739,5.253],.044);
        g.rod(P.dark,pin,b,.037);
        g.rod(P.metal,a,b,.037);
        g.rod(0xb1aaa0,a,[-1.331,1.012,5.253+side*.841],.073);
        g.rod(P.dark,b,[-1.283,.909,5.253+side*.826],.068);
        g.at(...b,0,-H).disc(P.metal,0,0,.013,.033,.109,8);
    }
    g.box(P.ochre,-1.012,.961,1.624,1.057,.831,4.514,.067);
    // A recessed service grille at the end of the equipment bay is just
    // visible past the last rollers from below the side skirt.
    const vent=g.at(-1.027,.973,-.636,0,PI);
    vent.box(0x573b31,0,0,0,.695,.457,.043,.016);
    vent.box(P.dark,0,0,.024,.621,.383,.021);
    for(let i=-2;i<=2;++i) {
        vent.at(0,i*.069,.044,-.49).box(0x72503a,0,0,0,.598,.048,.021);
    }
    for(const s of both) {
        vent.disc(P.metal,s*.321,.196,.029,.013,.018,6);
        vent.disc(P.metal,s*.321,-.196,.029,.013,.018,6);
    }
    g.box(P.shadow,-.707,.997,7.184,1.839,.921,1.239,.074);
    g.box(P.panel,-.677,.992,7.816,2.12,.912,.142,.049);
    g.box(P.yellow,.98,1.37,7.768,1.493,.251,.203,.034);
    // Exposed pickup servo, hoses and the axle beneath the cab.
    g.box(P.dark,-.732,.521,7.319,1.788,.189,.875,.051);
    g.rod(P.black,[-1.42,.688,5.253],[-.211,.688,5.253],.169,14);
    g.rod(0x504e52,[-1.071,.688,5.253],[-.513,.688,5.253],.191,14);
    for(const x of [-1.104,-.505]) {
        const axle=g.at(x,.688,5.253,0,H);
        axle.disc(0x424046,0,0,0,.243,.094,16);
        axle.disc(P.dark,0,0,.061,.21,.073,16);
    }
    g.rod(P.shadow,[-.506,.758,7.946],[-.389,.758,7.946],.071,10);
    g.rod(P.panel,[-.418,.758,7.946],[.347,.758,7.946],.057,12);
    g.rod(P.gold,[.329,.758,7.946],[.373,.758,7.946],.062,12);
    g.rod(P.silver,[.348,.758,7.946],[.926,.758,7.946],.022,10);
    g.rod(P.metal,[-.318,.676,7.937],[.927,.676,7.937],.016,10);
    g.box(P.yellow,-.428,.757,7.957,.185,.156,.138,.023);
    g.disc(P.ochre,-.419,.751,8.03,.039,.021,8);
    for(const s of both) {
        const x=.104+s*.151;
        g.disc(P.silver,x,.864,7.911,.028,.047,8);
        g.bend(P.black,[[x,.864,7.923],[x-.074,.784,8.027],
            [x-.16,.714,8.061],[-.41,.685+s*.018,7.981]],.013,10);
    }
    const tow=g.at(-1.492,.629,7.915);
    tow.disc(P.shadow,0,0,0,.099,.112,12);
    tow.disc(P.ochre,0,0,.061,.059,.021,12);
    tow.torus(P.sun,0,0,.069,.077,.021,16,6);
    tow.cyl(P.metal,0,-.056,.119,.014,.164,8);
    tow.disc(P.yellow,0,0,.087,.031,.068,8);
}

function cab(g,windows,ink,lights) {
    g.box(P.rubber,0,1.584,6.555,3.096,.073,2.173,.031);
    g.box(P.dark,0,2.81,5.472,3.113,2.28,.166,.078);
    const wind=g.at(0,2.543,7.703,rake);
    const apertures=[[-.861,.816],[.543,1.527]];
    const cut=apertures.map(([cx,w])=>roundRect(cx,.028,w,1.492,.128,6));
    wind.plate(P.yellow,roundRect(0,0,3.022,1.812,.063),0,.071,.024,cut);
    wind.plate(0x6d7e88,roundRect(0,0,3.022,1.812,.063),-.074,.015,.008,cut);
    for (const x of [-1.286,-.29,1.404]) wind.box(0x394651,x,0,-.083,.043,1.722,.024,.009);
    wind.rod(P.silver,[-.33,.282,-.126],[-.33,-.296,-.126],.017);
    for(const d of both) wind.rod(P.metal,[-.33,d*.283,-.073],[-.33,d*.283,-.125],.018);
    const windowFace=windows.at(0,2.543,7.703,rake);
    for(const [cx,w] of apertures) {
        const hole=roundRect(cx,.028,w-.087,1.402,.104,6);
        wind.plate(P.black,roundRect(cx,.028,w-.005,1.487,.127,6),.007,.156,.006,[hole]);
        windowFace.plate(0x486782,roundRect(cx,.028,w-.058,1.446,.11,6),.037);
    }
    // Front hatch, the horizontal lift handle, and the work number.
    const work=ink.at(0,2.543,7.703,rake);
    work.badge(-.223,-.807,.076,.276,.145,decals.fleet);
    for(const x of [-1.344,-.384]) wind.box(P.gold,x,.003,.064,.016,1.802,.018);
    wind.box(P.silver,-.861,-.81,.142,.488,.021,.026,.009);
    for(const x of [-1.101,-.621]) wind.rod(P.silver,[x,-.81,.142],[x,-.777,.046],.014);
    wind.box(P.metal,-.859,.024,-.081,.75,.033,.036,.012);
    for(const side of both) {
        const end=g.at(1.507*side,0,0,0,side*H);
        const facet=windows.at(1.507*side,0,0,0,side*H);
        const points=pts=>pts.map(([z,y])=>[-z*side,y]);
        const edge=points([[5.405,1.65],[7.556,1.65],[7.805,3.439],[7.473,3.923],[5.405,3.923]]);
        const cutout=points([[6.343,2.712],[7.472,2.712],[7.58,3.341],[7.313,3.807],[6.343,3.807]]);
        const opening=points([[6.394,2.769],[7.426,2.769],[7.516,3.327],[7.282,3.752],[6.394,3.752]]);
        end.plate(P.yellow,edge,0,.074,.018,[cutout]);
        end.plate(0x74828b,edge,-.072,.011,.009,[cutout]);
        end.plate(P.black,cutout,.015,.085,.008,[opening]);
        facet.plate(0x44617a,cutout,.036);
        end.box(P.rubber,-6.942*side,3.417,.047,1.122,.027,.042);
        end.box(P.rubber,-6.922*side,3.066,.047,.03,.683,.042);
        end.box(P.yellow,-5.924*side,2.743,.127,1.015,2.289,.17);
    }
    g.box(P.yellow,0,3.915,6.53,3.144,.115,1.927,.046);
    g.at(0,3.686,7.677,-.596).box(P.yellow,0,0,0,3.069,.624,.113,.046);
    g.at(0,3.622,7.577,-.596).box(0x465161,0,0,0,3.033,.622,.049,.016);
    g.box(0x56636b,0,3.829,6.53,3.114,.072,1.927);
    g.box(P.sun,0,3.959,7.459,3.075,.055,.134,.027);
    // LED directional bar.
    const bar=g.at(.557,3.719,7.804,-.596);
    const lit=lights.at(.557,3.719,7.804,-.596);
    bar.box(P.black,0,0,0,1.333,.128,.108,.018);
    for(const sign of both) for (const d of both) {
        const a=bar.at(sign*.664,0,0,0,0,d*sign*PI*.25);
        const b=lit.at(sign*.664,0,0,0,0,d*sign*PI*.25);
        a.box(P.black,-sign*.137,0,.002,.331,.132,.115,.019);
        b.box(0xffae22,-sign*.147,0,.067,.242,.067,.017);
    }
    for(let i=-2; i<=2; i++) lit.box(0xffc338,i*.187,0,.067,.163,.068,.024);
    // Twin amber roof beacons, work and brake lamps.
    for (const sign of both) {
        const x=sign*1.289;
        g.cyl(P.rubber,x,4.01,7.179,.143,.075,18);
        g.cyl(P.ochre,x,4.051,7.179,.123,.024,18,.117);
        lights.cyl(0xff930b,x,4.138,7.179,.116,.155,20,.094);
        g.cyl(P.sun,x,4.219,7.179,.095,.011,18,.083);
        g.box(P.yellow,sign*1.486,1.657,7.858,.247,.224,.196,.031);
        g.disc(P.black,sign*1.486,1.654,7.968,.094,.032,16);
        lights.disc(0xff7b0d,sign*1.486,1.654,7.991,.073,.023,14);
        ink.badge(sign*1.473,1.443,7.899,.207,.112,decals.flag);
    }
    for(const x of [-1.476,.113]) {
        g.box(P.black,x,1.226,7.902,.265,.225,.073,.026);
        g.box(P.metal,x,1.227,7.936,.234,.194,.031,.014);
        lights.box(0xfff0c4,x,1.227,7.965,.189,.144,.043,.021);
        g.disc(P.rubber,x,.981,7.915,.107,.048,14);
        lights.disc(P.red,x,.981,7.948,.087,.047,18,.081);
    }
    g.box(P.rubber,-.86,1.121,7.899,.579,.311,.067,.021);
    ink.badge(-.86,1.119,7.938,.533,.271,decals.plate);
    // One bent handrail turns under the bottom step. The upper treads sit
    // above and below the registration plate, as on No. 471.
    for(const side of both) {
        const x=-.86+side*.297;
        g.bend(P.yellow,[[x,1.467,7.857],[x,1.467,7.975],[x,1.447,8.039],
            [x,1.375,8.07],[x,1.252,8.07],[x,.588,8.07],[x,.484,8.07],
            [x-side*.025,.429,8.07],[x-side*.089,.405,8.07],[-.86,.405,8.07]],.029,20,8);
        g.rod(P.panel,[x,.524,8.064],[x,.559,7.836],.032,8);
        g.disc(P.gold,x,1.469,7.889,.057,.04,10);
    }
    for(const y of [.405,.676,.942,1.294]) {
        g.box(P.yellow,-.86,y,8.072,y<.5?.439:.589,.041,.079,.009);
        g.box(0x524848,-.86,y+.023,8.075,.417,.013,.066);
    }
    // The lightened webs protect each corner of the inclined windshield.
    for(const s of both) {
        const web=g.at(s*1.642,0,0,0,s*H);
        web.plate(P.yellow,[[7.178,1.493],[7.309,1.951],[7.927,1.754],
            [7.927,1.493]].map(([z,y])=>[-s*z,y]),0,.056,.009,
            [[7.424,.084],[7.629,.071],[7.812,.052]].map(([z,r])=>
                Array.from({length:14},(_,i)=>[-s*z+r*Math.cos(i*PI/7),
                    1.718-(z-7.424)*.21+r*Math.sin(i*PI/7)])));
        web.box(P.panel,-s*7.531,1.494,.004,.788,.042,.131,.009);
    }
    // The right-mounted wiper sits on a sloped windshield.
    wind.disc(P.black,hingeX,hingeY,.085,.052,.048);
}

// Five sections along the tread give each chevron a soft ridge. The ends
// roll onto the shoulder instead of floating above the curved sidewalls.
function tread() {
    const xyz=[],uv=[],index=[];
    for(const z of [-.217,-.153,0,.153,.217]) {
        const edge=Math.abs(z)/.217;
        const cx=-.057+edge*.119;
        const top=.692-.008*edge-.069*edge**5;
        const base=top-.059;
        const half=.048-.006*edge;
        const contour=[[-half,base],[half,base],[half,top-.011],
            [half-.012,top],[-half+.012,top],[-half,top-.011]];
        const start=xyz.length/3;
        for(const [d,r] of contour) {
            const x=cx+d;
            xyz.push(x,Math.sqrt(r*r-x*x),z);
            uv.push(x,z);
        }
        if(start)for(let i=1;i<=5;++i) {
            const a=start+i-6,b=start+(i+1)%6-6;
            index.push(a,b,a+6,b,b+6,a+6);
        }
        if(edge===1)for(let j=1;j<5;++j) {
            if(z<0)index.push(start,start+j+1,start+j);
            else index.push(start,start+j,start+j+1);
        }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
}

function wheelGeometry() {
    const tire=new Forge();
    const hub=tire.at(0,0,0,H);
    hub.profile(P.rubber,0,0,0,[[.302,-.238],[.496,-.261],[.568,-.232],
        [.634,-.162],[.651,-.043],[.651,.091],[.633,.165],[.584,.216],
        [.538,.243],[.489,.257],[.398,.259],[.366,.252],[.359,.257],
        [.342,.254],[.318,.224]],32);
    const lug=tread();
    for(let i=0;i<28;++i)tire.at(0,0,0,0,0,i*PI/14).add(lug,0x403944);
    tire.disc(P.black,0,0,-.025,.342,.449,32);
    hub.profile(P.yellow,0,0,0,[[.306,.185],[.342,.231],[.341,.255],
        [.331,.265],[.311,.265],[.299,.254],[.293,.231],[.251,.211],[.145,.211]],32);
    tire.disc(P.gold,0,0,.206,.274,.022,32);
    tire.disc(P.panel,0,0,.215,.256,.012,32);
    tire.disc(P.ochre,0,0,.222,.165,.011,24);
    tire.disc(P.yellow,0,0,.236,.153,.033,24,.129);
    tire.disc(P.panel,0,0,.253,.105,.014,24,.101);
    tire.disc(P.gold,0,0,.264,.033,.017,8);
    for(let i=0; i<8; ++i) {
        const nut=tire.at(0,0,0,0,0,i*PI/4);
        nut.disc(P.ochre,0,.207,.223,.034,.012,10);
        nut.disc(P.silver,0,.207,.244,.022,.031,6,.02);
    }
    return tire.geometry((x,y,z)=>{
        const r=Math.hypot(x,y);
        if(z<-.11)return .67;
        if(r<.335)return z<.229?.845:1.;
        if(r<.379)return .631;
        return r<.58?1.18:r<.653?.728:1.;
    });
}

// Match the tire shoulders and contact width at the resolution of the
// sun's shadow map. The real treads and the hub remain on the color pass.
function tireShadow() {
    const rim=new Forge();
    rim.at(0,0,0,H).profile(P.rubber,0,0,0,[[0,-.23],[.51,-.251],
        [.619,-.183],[.673,-.129],[.683,.09],[.665,.15],[.57,.226],
        [.49,.251],[0,.251]],24);
    return rim.geometry();
}

function runningGear(parent,finish,deck,shell,paths) {
    // The two driven pairs face opposite ways, sharing one indexed tire.
    const tires=new T.InstancedMesh(wheelGeometry(),finish,4);
    tires.name='Drive tire';
    tires.castShadow=tires.receiveShadow=true;
    tires.userData.shared=true;
    tires.instanceMatrix.setUsage(T.DynamicDrawUsage);
    tires.boundingSphere=new T.Sphere(new T.Vector3(0,.69,0),6.24);
    parent.add(tires);
    const poses=[],axle=new T.Matrix4();
    for(const sign of both)for(const x of [-1.394,-.213]) {
        const z=sign*5.253;
        poses.push({x:x*sign,z,sign,turn:new T.Matrix4(),motion:paths.tire(x*sign,.688,z,.692,.219)});
    }
    function update(state) {
        tires.visible=state.cam!=='cab'||!!state.cutaway;
        for(let j=0;j<poses.length;++j) {
            const {x,z,sign,motion,turn}=poses[j];
            const {angle,yaw}=motion();
            axle.makeRotationY(yaw-sign*H).setPosition(x,.688+deck(x,z),z);
            turn.makeRotationZ(sign*angle).premultiply(axle);
            tires.setMatrixAt(j,turn);
        }
        tires.instanceMatrix.needsUpdate=true;
    }
    update({});
    return {update,show:wheelVisibility(tires,poses,shell)};
}

function roof(g) {
    g.box(P.yellow,0,3.885,0,3.449,.132,12.257,.049);
    for(const sign of both) {
        const module=g.at(0,3.961,sign*4.231);
        module.box(P.gold,0,0,0,1.532,.067,1.087,.032);
        module.box(P.silver,0,.097,0,1.446,.171,1.025,.065);
        module.box(P.metal,-.251,.192,0,.802,.038,.771,.018);
        for(let i=-4; i<=4; ++i) module.box(P.rubber,-.251,.212,i*.073,.704,.022,.031);
        g.box(P.sun,sign*1.065,3.954,0,.048,.026,11.79,.011);
        for(const s of both) {
            const lug=g.at(s*1.626,3.956,sign*6.028,0,s*H);
            lug.box(P.gold,0,0,0,.202,.038,.098,.008);
            lug.torus(P.yellow,0,.058,0,.067,.024,16);
        }
    }
    for(let i=-2; i<=2; ++i) g.box(P.gold,0,3.954,i*1.422,3.274,.018,.018);
    g.cyl(P.dark,-.575,3.984,2.137,.138,.111);
    g.cyl(P.metal,-.575,4.102,2.137,.092,.277);
    g.rod(P.rubber,[-.575,4.242,2.132],[-.571,4.248,2.279],.098);
}

export function createTruck({bake=false}={}) {
    const root=new T.Group(), machine=new T.Group();
    root.name='Road Zipper • Golden Gate District 471';
    const shell=new T.Group(),trim=new T.Group();
    shell.name='Cabins and body';
    trim.name='District trim';
    root.add(trim);
    machine.add(shell);
    const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.083});
    const glass=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.432,roughness:.18,metalness:.13,depthWrite:false});
    const decal=new T.MeshStandardMaterial({map:paintAtlas(),transparent:true,alphaTest:.012,depthWrite:false,roughness:.58});
    const frame=new Forge(), lettering=new Forge(), cabinGlass=new Forge(), lamps=new Forge();
    if(bake) frame.charts=[];
    const crew=[], wipers=[], ends=[];
    const inside=finish.clone();
    inside.userData.operator=true;
    frame.box(P.yellow,0,1.495,0,3.468,.188,15.566,.034);
    roof(frame);
    const spin=conveyor(machine,frame,finish,lamps);
    const mirrors=mirrorRig(shell,frame,finish);
    const paths=axlePaths(root);
    const {shade,follow,height}=groundShadow(root);
    const guide=guideGear(machine,frame,finish,height,paths);
    const section=openFrame(machine,finish,decal,bake);
    for (const sign of both) {
        const front=sign<0, yaw=front?PI:0;
        const end=new T.Group();
        end.rotation.y=yaw;
        end.name=front?'Pickup cab':'Placement cab';
        shell.add(end);
        const g=frame.at(0,0,0,0,yaw);
        const ink=lettering.at(0,0,0,0,yaw);
        sideShell(g,ink);
        cab(g,cabinGlass.at(0,0,0,0,yaw),ink,lamps.at(0,0,0,0,yaw));
        const interior=new T.Group(),controls=new Forge();
        if(bake)controls.charts=[];
        interior.name='Cab fittings and operator';
        end.add(interior);
        ends.push({end,interior,sign});
        crew.push(buildCrew(interior,controls,ink,finish,front));
        controls.mount(interior,inside,'Cab controls and seats',(x,y,z,nx,ny)=>
            (.793+.259*Math.min(1,y/3.8))*(ny<-.72?.73:1));
        wipers.push(wiperRig(end,finish));
    }
    const blades={active:false,sweep:0,stroke:null,rigs:wipers};
    const rolling=runningGear(machine,finish,height,shell,paths);
    const seeInside=cabVisibility(ends);
    frame.mount(shell,finish.clone(),'Safety yellow body and controls',(x,y,z,nx,ny)=>{
        const rim= Math.min(1,y/3.8);
        const under= Math.abs(x)<1.59 && y<1.485 && Math.abs(z)<7.625 ? .711 : 1;
        return (.793+.259*rim)*under*(ny<-.72?.73:1);
    });
    const panes=cabinGlass.mount(shell,glass,'Tinted cab glass',null,false);
    const rain=rainOnGlass(shell,panes.geometry);
    const distant=distantTruck(finish);
    const bodyLOD=truckLOD(root,machine,distant,85,'Truck detail');
    const byLens=bodyLOD.update;
    bodyLOD.update=function(camera) {
        if(!shell.visible) { machine.visible=true; distant.visible=false; }
        else {
            byLens.call(this,camera);
            if(machine.visible)seeInside(camera,this.matrixWorld);
        }
        if(machine.visible)rolling.show(camera,this.matrixWorld);
    };
    lettering.mount(trim,decal,'District paint and markings',null,false).receiveShadow=true;
    const illuminate=truckLights(trim,lamps);
    if(!bake) {
        ambient(root);
        shadowShape(root.getObjectByName('Drive tire'),tireShadow());
        bandAssemblies(root);
    }
    const coat=bake?null:truckCoat(root,glass);
    clearStock();
    let travel=0;
    const eye=new T.Vector3();
    function update(state,dt,cars,camera,near) {
        // A photo can begin in either cab and end outside the truck. Use
        // the real eye to decide which operator and controls remain in shot.
        if(state.photo&&camera&&!state.cutaway) {
            root.worldToLocal(camera.getWorldPosition(eye));
            const side=Math.sign(eye.z),axial=Math.abs(eye.z);
            const inside=Math.abs(eye.x)<1.48&&eye.y>1.59&&eye.y<3.81&&
                axial>5.47&&axial<7.691+.136*(eye.y-2.543);
            if(inside||state.cam==='cab') {
                const close=Math.abs(eye.x*side-.52)<.518&&eye.y<3.214&&
                    axial>5.94&&axial<7.041;
                state={...state,cam:inside?'cab':'photo',seatView:inside&&close?side:0};
            }
        }
        const station=state.s??0;
        const stride=roadStride(station);
        const delta=station-state.prevS;
        const rolled=dt>0&&delta>0&&delta<=dt*32+.02?delta:(state.speed||0)*dt;
        travel+=rolled*stride;
        paths.move(state,dt,rolled*stride);
        // Recover phase from the exponential impulse. The suspended body
        // settles and rebounds while the ground wheels stay on the road.
        const k=state.knock||0;
        const jolt=k>.002?k*Math.sin(-2.347*Math.log(k)):0;
        const lift=-.0055*jolt;
        shell.position.y=trim.position.y=.56*lift;
        shell.rotation.x=trim.rotation.x=-.055*lift;
        shell.rotation.z=trim.rotation.z=.068*lift;
        shell.visible=trim.visible=!state.cutaway;
        shade.material.opacity=state.cutaway?.53:1;
        follow(state);
        section(state,travel);
        if(state.cutaway)machine.visible=true;
        mirrors(state,dt,cars,jolt);
        moveWipers(state.weather==='rain',dt,blades);
        const sweep=blades.sweep;
        for(const rig of wipers)rig.update(sweep);
        rain(state,sweep,camera);
        rolling.update(state);
        for (const animate of crew) animate(state,jolt);
        guide(state,travel,jolt,near,stride);
        spin(travel,state,stride);
        illuminate(state);
        if(coat)coat(state,sweep,stride);
    }
    const placement={interior:ends[1].interior,pose:crew[1]};
    return {root,update,blades,placement,cab:{pos:[-.568,2.869,-6.444],look:[-.528,1.38,-13.72],fov:66}};
}
