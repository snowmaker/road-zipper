import * as T from 'three';
import {GUIDE, PITCH, clamp, smooth} from './road.js';
import {ARRIVAL} from './drive.js';
import {Forge, H, paint as P, roundRect} from './truck-forge.js';

const both=[-1,1], PI=Math.PI;
const axleZ=8.821, axleY=.141, rollRadius=.103, shoeZ=8.056;

// Shallow chamfers on the hex heads catch the light at the low lenses.
function fastener(part,x,y,z,r,h) {
    const mount=part.at(x,y,z);
    mount.cyl(P.metal,0,r*.145,0,r*1.29,r*.29,14);
    const hex=Array.from({length:6},(_,i)=>[
        .91*r*Math.cos(i*PI/3),.91*r*Math.sin(i*PI/3)]);
    mount.at(0,r*.29+.5*h,0,-H).plate(P.silver,hex,0,h-r*.18,r*.09);
}

// The inlet is broad enough for an approaching T. The curved steel cheeks
// funnel the flange onto the horizontal guide tires inside the shoe.
function shoe(a) {
    for (const s of both) {
        const wall=a.at(s*.266,0,0,0,s*H);
        const outline=path=>path.map(([z,y])=>[-s*z,y]);
        wall.plate(P.yellow,outline([[-.466,.76],[-.425,.702],[.468,.702],
            [.468,1.048],[.421,1.086],[-.466,1.086]]),0,.094,.009,
            [outline([[.236,.776],[.245,.785],[.192,.9],[.176,.907],[.071,.907],
                [.056,.9],[.002,.786],[.01,.776]])]);
        wall.box(P.gold,0,.748,-.072,.771,.169,.013);
        wall.box(P.panel,0,.695,-.053,.908,.022,.185,.008);
        wall.box(P.panel,0,.572,-.052,.832,.019,.178,.008);
        fastener(a,s*.168,1.109,.319,.019,.012);
        wall.cyl(P.gold,s*.405,1.106,-.068,.034,.023,8);
        for(const z of [-.319,.322])wall.disc(P.shadow,z,1.012,.055,.016,.009,6);
    }
    a.box(P.yellow,0,1.026,-.004,.625,.168,.916,.021);
    // Rounded entry, with the throat unobstructed below for a block's eye.
    a.plate(P.sun,[[-.296,.721],[-.296,1.056],[-.265,1.082],[.265,1.082],
        [.296,1.056],[.296,.721],[.247,.721],[.247,.776],[.237,.821],
        [.212,.876],[.162,.919],[.104,.944],[.07,.951],[-.07,.951],
        [-.104,.944],[-.162,.919],[-.212,.876],[-.237,.821],[-.247,.776],[-.247,.721]],
        .471,.054,.011);
    a.box(P.ochre,0,1.108,.131,.06,.028,.223);
    // Fixed thrust bearing under the feeler arm. The dark inner ring is
    // recessed to show a little movement as the feelers ride over a joint.
    const bearing=a.at(0,1.11,.317);
    bearing.cyl(P.seam,0,.001,0,.098,.006,24);
    bearing.profile(P.panel,0,0,0,[[.096,.003],[.096,.009],[.09,.014],
        [.064,.014],[.061,.011],[.061,.008]],24);
    bearing.cyl(P.metal,0,.008,0,.063,.006,24);
    bearing.cyl(P.dark,0,.01,0,.056,.004,20);
    bearing.cyl(P.ochre,0,.018,0,.033,.017,16);
}

function fork(g) {
    // A sliding carriage picks up the shoe at the sprung trunnion.
    g.box(P.gold,GUIDE,1.166,shoeZ-.162,.367,.159,.486,.023);
    g.box(P.ochre,GUIDE,1.117,shoeZ-.129,.489,.043,.386,.012);
    // Slotted sloping strut and the twin cheeks of the height hinge.
    const slant=g.at(.953,1.114,7.967,0,.459,.553);
    slant.at(0,0,0,-H).plate(P.yellow,roundRect(0,0,.549,.232,.019),0,.063,.011,
        [roundRect(.007,0,.238,.109,.048)]);
    for(const s of both) {
        slant.box(P.panel,.004,-.054,s*.111,.57,.072,.024,.009);
        slant.cyl(P.gold,s*.211,.047,0,.019,.022,6);
    }
    const post=g.at(.727,0,8.073);
    post.box(P.yellow,0,.724,0,.167,.501,.169,.017);
    post.box(P.ochre,0,.977,0,.129,.011,.124);
    post.box(P.dark,0,.98,0,.112,.013,.109);
    post.disc(P.shadow,0,.884,.091,.034,.015);
    post.disc(P.ochre,0,.884,.105,.02,.02,6);
    post.rod(P.gold,[0,.884,.111],[0,.827,.111],.006,6);
    post.rod(P.metal,[-.126,.556,0],[.126,.556,0],.037,12);
    for (const s of both) {
        const plate=post.at(s*.09,0,0,0,H);
        plate.plate(P.panel,[[.072,.507],[.072,.921],[.054,.945],[-.071,.945],
            [-.071,.654],[-.42,.432],[-.511,.432],[-.511,.332],
            [-.353,.332],[-.048,.483],[.043,.483]],0,.029,.006);
        plate.disc(P.ochre,0,.556,s*.021,.056,.022,12);
        plate.disc(P.silver,0,.556,s*.035,.026,.016,6);
        plate.disc(P.metal,.012,.863,s*.027,.018,.023,6);
        for (let j=0;j<3;++j)plate.disc(P.gold,-.131-j*.102,.547-j*.062,s*.022,.014,.011,8);
    }
    post.box(P.yellow,0,.348,.46,.245,.092,.151,.014);
    post.cyl(P.sun,0,.395,.46,.083,.024);
    fastener(post,0,.407,.46,.024,.014);
    // Blue-line guide caster. The pivot follows the paint at local x=0.
    g.rod(P.yellow,[.734,.35,8.534],[0,.356,axleZ],.039,12);
    g.rod(P.panel,[.686,.35,8.552],[.58,.351,8.593],.047,12);
    g.cyl(P.gold,.413,.385,8.664,.019,.048,8);
    fastener(g,.413,.408,8.664,.015,.013);
    const hinge=g.at(0,0,axleZ);
    hinge.box(P.sun,0,.353,0,.167,.032,.144,.01);
    hinge.cyl(P.gold,0,.328,0,.079,.028,12);
    for(const s of both)fastener(hinge,s*.059,.368,.048,.011,.013);
    // Return hoses around the hydraulic pickup piston.
    g.bend(P.black,[[.383,.717,7.926],[.489,.631,7.897],[.603,.671,7.978],[.639,.791,8.076]],.012,11);
    g.bend(P.panel,[[.624,.791,8.065],[.523,.85,8.153],[.344,.858,8.061],[.333,.749,7.996]],.009,10);
}

function casterFork() {
    const part=new Forge(),hinge=part.at(0,-axleY,0);
    hinge.cyl(P.ochre,0,.302,0,.056,.029,16);
    hinge.cyl(P.dark,0,.319,0,.044,.022,16);
    for (const s of both) {
        const cheek=hinge.at(s*.056,0,0,0,H);
        cheek.plate(P.panel,[[-.039,.31],[.041,.31],[.026,.121],[-.027,.121]],0,.017,.004);
        cheek.disc(P.silver,0,.226,s*.012,.014,.012,6);
        cheek.disc(P.metal,0,axleY,s*.02,.023,.025,6);
    }
    return part.geometry();
}

function caster() {
    const part=new Forge();
    const rim=part.at(0,0,0,0,0,-H);
    // Two molded channels in the little wheel between the blue stripes.
    // Thirty sectors keep the tread in contact through the full rotation.
    rim.profile(0x3d3841,0,0,0,[[.071,-.039],[.105,-.037],[.131,-.03],
        [.139,-.024],[.142,-.018],[.142,-.013],[.137,-.0115],[.137,-.0085],
        [.142,-.007],[.142,.007],[.137,.0085],[.137,.0115],[.142,.013],
        [.142,.018],[.139,.024],[.131,.03],[.105,.037],[.071,.039]],30);
    rim.cyl(P.metal,0,0,0,.083,.084,18);
    for(const s of both) {
        rim.cyl(P.ochre,0,s*.045,0,.058,.017,16);
        rim.cyl(P.silver,0,s*.05,0,.024,.024,10);
        for(let i=0;i<4;++i) {
            const k=rim.at(0,s*.055,0,0,i*H);
            k.cyl(P.metal,0,0,.043,.008,.009,6);
        }
    }
    return part.geometry((x,y,z)=>{
        const r=Math.hypot(y,z);
        if(r>.136&&r<.138)return .43;
        if(r>.141)return 1.12;
        return r>.085?.91:1;
    });
}

function sensors() {
    const a=new Forge();
    a.box(P.sun,0,.013,.627,.046,.047,1.286,.009);
    a.profile(P.shadow,0,0,0,[[.035,-.009],[.047,-.003],[.047,.032],
        [.041,.039],[0,.039]],18);
    fastener(a,0,.039,0,.024,.019);
    a.box(P.yellow,0,.013,1.255,.359,.052,.052,.012);
    fastener(a,0,.044,1.255,.018,.017);
    a.box(P.panel,0,.013,1.255,.081,.063,.066,.009);
    for(const s of both) {
        a.rod(P.gold,[s*.135,.013,1.255],[s*.183,.013,1.255],.023,8,.018);
        // Plated right-angle ferrules connect the flexible measuring wires.
        a.bend(P.silver,[[s*.178,.013,1.255],[s*.193,.012,1.255],
            [s*.206,.004,1.255],[s*.209,-.014,1.255]],.014,6,8);
        a.cyl(P.metal,s*.209,-.017,1.255,.019,.014,8);
        a.cyl(P.black,s*.209,-.026,1.255,.016,.006,10);
        a.cyl(P.silver,s*.209,-.033,1.255,.015,.008,10);
        a.bend(0xaba69e,[[s*.209,-.024,1.255],[s*.204,-.098,1.255],
            [s*.196,-.221,1.224],[s*.186,-.383,1.168]],.011,9);
        a.cyl(P.black,s*.186,-.384,1.167,.013,.021,8);
    }
    return a.geometry();
}

function sideTire() {
    const rim=new Forge();
    rim.profile(0x413b43,0,0,0,[[.029,-.0505],[.096,-.0505],[rollRadius,-.042],
        [rollRadius,.042],[.096,.0505],[.029,.0505]],20);
    rim.box(P.ochre,0,0,rollRadius,.012,.066,.002);
    rim.cyl(P.metal,0,-.016,0,.031,.136,12);
    rim.cyl(P.seam,0,-.089,0,.020,.017,6);
    return rim.geometry();
}

// Read the center and tangent of the actual flanges near a shoe. Working in
// the machine's frame picks up road curvature, slope and recorded steering.
// Ease across each hinge so the spring moves continuously between units.
function guideTrack() {
    const pose=new T.Matrix4();
    const blocks=Array.from({length:7},()=>({x:0,z:0,slope:0,dx:0,dz:1,half:0}));
    let count=0;
    function read(near,relative,state,side,stride) {
        count=0;
        if(!near||!Number.isFinite(near.userData.firstBlock)||!Number.isFinite(state?.s))return;
        const center=Math.round((state.s-ARRIVAL-side*8.8/stride)/PITCH)-near.userData.firstBlock;
        for(let j=-3;j<=3;j++) {
            const i=center-side*j;
            if(i<0||i>=near.count)continue;
            near.getMatrixAt(i,pose);
            const m=pose.premultiply(relative).elements;
            if(Math.abs(m[10])<.25)continue;
            const b=blocks[count++];
            b.x=side*(m[12]+.716*m[4])-GUIDE;
            b.z=side*(m[14]+.716*m[6]);
            b.slope=m[8]/m[10];
            const span=Math.hypot(m[8],m[10]);
            b.dx=m[8]/span;
            b.dz=m[10]/span;
            b.half=.480*span;
        }
    }
    function at(z) {
        if(!count)return 0;
        let i=0;
        while(i<count-1&&blocks[i+1].z<z)i++;
        const a=blocks[i],x=a.x+a.slope*(z-a.z);
        if(z<a.z||i===count-1)return x*smooth(.93,.51,Math.abs(z-a.z));
        const b=blocks[i+1],y=b.x+b.slope*(z-b.z);
        return x+(y-x)*smooth(.36,.64,(z-a.z)/(b.z-a.z));
    }
    // Find the outside tangent of a round tire against each finite side of
    // the T neck. At a hinge the tire can touch either of its neighbors.
    function roller(sign,z,offset,c,s) {
        const width=.081,reach=rollRadius+.001;
        let edge=-Infinity,closest=Infinity;
        for(let i=0;i<count;++i) {
            const b=blocks[i],x=b.x-offset,y=b.z-shoeZ;
            const depth=z-x*s-y*c;
            if(Math.abs(depth)>b.half+.186)continue;
            closest=Math.min(closest,Math.abs(depth)-b.half);
            const dx=b.dx*c-b.dz*s,dz=b.dx*s+b.dz*c;
            const along=clamp((depth+sign*dx*(width+reach))/dz,-b.half,b.half);
            const gap=depth-along*dz+sign*dx*width;
            if(Math.abs(gap)>=reach)continue;
            edge=Math.max(edge,sign*(x*c-y*s+dx*along)+width*dz+Math.sqrt(reach*reach-gap*gap));
        }
        if(!Number.isFinite(edge))return sign*.186;
        const contact=smooth(.087,.041,closest);
        return sign*(.186+contact*clamp(edge-.186,-.065,.065));
    }
    return {read,at,roller};
}

export function guideGear(machine,frame,finish,deck,paths) {
    const cast=new Forge(),carriage=new Forge();
    if(frame.charts){cast.charts=[];carriage.charts=[];}
    const moving=(geometry,count,name)=>{
        const mesh=new T.InstancedMesh(geometry,finish,count);
        mesh.name=name;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.castShadow=mesh.receiveShadow=true;
        mesh.userData.shared=true;
        machine.add(mesh);
        return mesh;
    };
    const casters=moving(caster(),2,'Blue-line guide casters');
    const forks=moving(casterFork(),2,'Steering caster forks');
    const pointers=moving(sensors(),2,'Pivoting T feelers');
    const sideRollers=moving(sideTire(),12,'Inlet tires');
    shoe(carriage);
    const slides=moving(carriage.geometry(),2,'Articulated pickup shoes');
    const ends=[];
    for(const end of both) {
        const yaw=end<0?PI:0;
        const g=cast.at(0,0,0,0,yaw);
        fork(g);
        ends.push({side:end,base:g.matrix,motion:paths.tire(0,axleY,end*axleZ,.142,.48)});
    }
    cast.mount(machine,finish,'Caster forks and shoe supports').userData.shared=true;
    const matrix=new T.Matrix4(),pitch=new T.Matrix4(),slide=new T.Matrix4();
    const relative=new T.Matrix4(),track=guideTrack();
    function update(state,travel,jolt=0,near,stride=1) {
        if(near) {
            machine.updateWorldMatrix(true,false);
            near.updateWorldMatrix(true,false);
            relative.copy(machine.matrixWorld).invert().multiply(near.matrixWorld);
        }
        let n=0;
        for(let k=0;k<ends.length;++k) {
            const {side,base,motion}=ends[k];
            track.read(near,relative,state,side,stride);
            const entry=track.at(shoeZ-.233),exit=track.at(shoeZ+.233);
            const slideX=clamp(.25*(entry+exit)+.5*track.at(shoeZ),-.114,.114);
            const pivot=clamp(Math.atan2(exit-entry,.466),-.188,.188);
            // The longitudinal slot limits the throw at either end of the
            // steel cheek. The small tires take up the remaining movement.
            const stop=.128/Math.max(.128,Math.abs(slideX)+.51*Math.abs(pivot));
            const offset=stop*slideX,yaw=stop*pivot;
            slide.makeRotationY(yaw).setPosition(GUIDE+offset,0,shoeZ).premultiply(base);
            slides.setMatrixAt(k,slide);
            // Each boot has three opposed pairs of sprung, vertical-axis
            // tires. A few centimetres of float accommodate a sharp hinge.
            const c=Math.cos(yaw),s=Math.sin(yaw);
            for(const sign of both)for(let j=-1;j<=1;j++) {
                const z=j*.233,x=track.roller(sign,z,offset,c,s);
                matrix.makeRotationY(sign*side*travel/rollRadius+n*.913)
                    .setPosition(x,.633,z).premultiply(slide);
                sideRollers.setMatrixAt(n++,matrix);
            }
            // Follow the T with the long wire feelers. On a hard steering
            // correction they kick up before crossing a flange.
            const pivotX=offset+s*.317,pivotZ=shoeZ+c*.317;
            const initial=clamp(track.at(pivotZ+1.167),-.312,.312)-pivotX;
            const tip=pivotZ+Math.sqrt(1.167**2-initial**2);
            const target=track.at(tip);
            const aim=Math.asin((clamp(target,-.312,.312)-pivotX)/1.167);
            const bend=Math.abs((track.at(tip+.12)-track.at(tip-.12))/.24-aim);
            const raised=Math.max(smooth(.098,.153,Math.abs(target)),smooth(.166,.276,bend));
            pitch.makeRotationX((side>0?.011:-.005)*jolt-.196*raised);
            matrix.makeRotationY(aim).multiply(pitch).setPosition(GUIDE+pivotX,1.146,pivotZ);
            pointers.setMatrixAt(k,matrix.premultiply(base));
            const caster=motion();
            matrix.makeRotationY(caster.yaw).setPosition(0,axleY+deck(0,side*axleZ),axleZ);
            forks.setMatrixAt(k,matrix.premultiply(base));
            casters.setMatrixAt(k,matrix.multiply(pitch.makeRotationX(-side*caster.angle)));
        }
        slides.instanceMatrix.needsUpdate=true;
        pointers.instanceMatrix.needsUpdate=true;
        casters.instanceMatrix.needsUpdate=forks.instanceMatrix.needsUpdate=true;
        sideRollers.instanceMatrix.needsUpdate=true;
    }
    update(null,0);
    return update;
}
