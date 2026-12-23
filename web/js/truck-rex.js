// The sixth shift worker. All dimensions are metres in the same seat frame
// as the human crew, including the front and rear steering linkages.
import * as T from 'three';
import {Forge,H,paint as P} from './truck-forge.js';
import {smooth,mix} from './road.js';

const sides=[-1,1], green=0x6ccf8c, jade=0x248873, speckle=0x3dae79;
const cream=0xffe9ae, tooth=0xfff7d9, lip=0x4d2634, navy=0x203452, vest=0xd3e745;
const TAU=Math.PI*2;
const pulse=(lo,a,b,hi,t)=>smooth(lo,a,t)*smooth(hi,b,t);

// Shared vertex-colour geometry for the lofts, tape and claws.
function surface(points,indices) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(points.length/3*2),2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
}

// The snout has a broad square tip and round cheeks. Each station gives
// depth, half-width, crown and underside. A separate jaw hinges at the
// corners of the grin.
function muzzle(g,colour,stations) {
    const count=36,points=[],indices=[];
    for(const [z,rx,hi,lo,power=.76] of stations) {
        const n=points.length/3;
        const rounded=a=>Math.sign(a)*Math.abs(a)**power;
        for(let i=0;i<count;++i) {
            const a=TAU*i/count;
            points.push(rx*rounded(Math.cos(a)),mix(lo,hi,.5+.5*rounded(Math.sin(a))),z);
            if(n) {
                const j=n+i,k=n+(i+1)%count;
                indices.push(j-count,k-count,j,k-count,k,j);
            }
        }
    }
    const last=points.length/3-count;
    for(let i=1;i<count-1;++i)indices.push(0,i+1,i,last,last+i,last+i+1);
    g.add(surface(points,indices),colour);
}

function districtCap(head) {
    const g=head.at(-.019,.205,-.059,-.108,-.071,.086);
    g.ball(P.yellow,0,.035,0,.223,.156,.232,28);
    g.ball(P.shadow,0,.002,.025,.222,.046,.225,24);
    g.ball(navy,0,-.004,.136,.232,.027,.204,28);
    g.ball(0x324e73,0,.008,.136,.232,.024,.204,28);
    g.bend(P.sun,[[-.209,.006,.226],[-.145,.004,.296],[0,.004,.339],
        [.145,.004,.296],[.209,.006,.226]],.004,16);
    for(const s of sides) {
        const seam=[];
        for(let i=0;i<=8;++i) {
            const a=i*.19;
            seam.push([s*.136*Math.cos(a),.035+.156*Math.sin(a),.184*Math.cos(a)]);
        }
        g.bend(P.gold,seam,.0023,14);
    }
    g.cyl(navy,0,.192,0,.023,.018,14,.017);
    // Enamel bridge badge, navy on yellow.
    const badge=g.at(0,.097,.216,-.35);
    badge.disc(P.sun,0,0,0,.054,.014,24);
    badge.disc(navy,0,0,.009,.047,.009,24);
    for(const s of sides)badge.box(P.sun,s*.017,0,.015,.008,.056,.003);
    badge.box(P.sun,0,-.007,.015,.068,.005,.003);
    badge.bend(P.sun,[[-.036,-.002,.016],[-.017,.024,.016],[0,.011,.016],
        [.017,.024,.016],[.036,-.002,.016]],.0026,12);
}

function face(parent,paint,front) {
    const skull=new Forge();
    muzzle(skull,green,[
        [-.285,.002,.028,.024],[-.273,.087,.083,-.058],[-.235,.161,.146,-.128],
        [-.175,.225,.198,-.18],[-.086,.272,.232,-.198],[.006,.284,.236,-.17],
        [.074,.282,.225,-.11],[.133,.268,.203,-.063],[.176,.246,.169,-.049],
        [.218,.219,.111,-.059],[.254,.202,.069,-.074],[.3,.202,.054,-.085],
        [.353,.211,.062,-.092],[.393,.211,.064,-.097,.67],[.432,.2,.053,-.103,.65],
        [.459,.174,.033,-.101,.65],[.477,.143,.009,-.09,.67],[.486,.111,-.009,-.077],
        [.491,.067,-.024,-.062],[.492,.001,-.042,-.044]
    ]);
    const tint=new T.Color(),shade=new T.Color(jade),highlight=new T.Color(0xafe888);
    for(let i=0;i<skull.xyz.length;i+=3) {
        const x=Math.abs(skull.xyz[i]),y=skull.xyz[i+1],z=skull.xyz[i+2];
        const eyes=Math.exp(-(((x-.164)/.102)**2+((y-.11)/.1)**2));
        tint.set(green).lerp(shade,.76*eyes+.4*smooth(.03,-.18,z))
            .lerp(highlight,.44*smooth(.31,.458,z)*smooth(-.05,.05,y));
        tint.toArray(skull.rgb,i);
    }
    // Muzzle, paired nostrils and cheek scales.
    for(const s of sides) {
        const nose=skull.at(s*.108,.022,.465,-.55,s*.315,s*.24);
        nose.ball(0x96de84,0,0,-.006,.038,.029,.016,16);
        nose.ball(jade,0,0,.004,.027,.022,.01,14);
        nose.ball(0x163c38,0,0,.009,.021,.017,.008,14);
        skull.ball(speckle,s*.176,-.001,.444,.011,.009,.012,10);
        const cheek=skull.at(s*.242,.025,.18,0,s*1.086);
        cheek.ball(jade,.006*s,.005,.001,.021,.018,.008,12);
        cheek.ball(speckle,-.034*s,-.019,-.001,.013,.012,.008,10);
        cheek.ball(jade,.029*s,-.029,-.003,.01,.009,.009,10);
        // Orbital ridges rise clear of the snout when viewed from behind the glass.
        skull.ball(green,s*.152,.098,.174,.102,.116,.077,24);
        const ridge=[[s*.08,.167,.234],[s*.125,.196,.221],
            [s*.177,.196,.218],[s*.223,.164,.198]];
        skull.bend(jade,ridge,.011,10,8);
        for(const pt of [ridge[0],ridge[3]])skull.ball(jade,...pt,.011);
        // The folded lid underneath the eye is revealed by the blink.
        skull.bend(0x185641,[[s*.103,.106,.241],[s*.123,.115,.247],
            [s*.152,.118,.25],[s*.181,.115,.247],[s*.201,.106,.241]],.0044,12);
    }
    skull.ball(lip,0,-.103,.288,.169,.076,.172,28);
    // Tuck the roots into the snout at different depths. Rounded crowns
    // keep the teeth readable at the normal driver-camera distance.
    for(const s of sides) {
        for(const [x,z,y,w] of [[.047,.449,-.127,.019],[.124,.421,-.13,.023],
            [.165,.379,-.114,.018],[.171,.326,-.097,.015],[.17,.264,-.083,.014]]) {
            const t=skull.at(s*x,y,z,-.115,0,s*.096);
            t.profile(tooth,0,0,0,[[0,0],[.004,.001],[.006,.004],[w,.039],[w,.065]],12);
        }
    }
    districtCap(skull);
    // The intercom follows the cheek, stopping just behind the smile.
    const ear=skull.at(-.281,.024,-.01,0,-H);
    ear.disc(0x1e283b,0,0,0,.081,.043,20);
    ear.disc(0x968f85,0,0,.024,.059,.016,20);
    ear.disc(navy,0,0,.037,.046,.018,18);
    ear.disc(P.amber,0,0,.047,.015,.004,14);
    skull.bend(0x1c2331,[[-.305,-.029,.009],[-.292,-.081,.127],[-.269,-.118,.214],
        [-.24,-.119,.279]],.009,14,8);
    skull.at(-.228,-.111,.295,0,-.96).ball(0x213043,0,0,0,.041,.02,.022,14);
    const head=skull.mount(parent,paint,'Rex • District cap and muzzle',
        (x,y,z,nx,ny)=>.991+.19*smooth(-.19,.35,z)-.16*smooth(.1,-.8,ny));
    head.position.set(.602,2.738,6.54);
    const lower=new Forge();
    muzzle(lower,cream,[
        [-.061,.001,-.131,-.134],[-.035,.128,-.09,-.194],[.031,.207,-.069,-.218],
        [.093,.249,-.052,-.224],[.147,.258,-.043,-.224],[.194,.242,-.055,-.223],
        [.232,.21,-.074,-.221],[.296,.193,-.107,-.216],[.381,.195,-.124,-.213],
        [.422,.19,-.13,-.206],[.457,.16,-.14,-.194],[.471,.119,-.15,-.185],
        [.477,.075,-.155,-.181],[.48,.001,-.171,-.172]
    ]);
    lower.ball(0xdd6970,0,-.141,.412,.117,.021,.061,20);
    const jaw=lower.mount(head,paint,'Rex • smile',(x,y,z,nx,ny)=>.84+.26*smooth(-.4,.4,ny));
    jaw.geometry.translate(0,.06,-.112);
    jaw.position.set(0,-.06,.112);
    const eyes=new Forge(),pupils=new Forge();
    for(const s of sides) {
        const x=s*.15;
        const eye=eyes.at(x,0,.243,0,s*.29);
        eye.ball(0x197058,0,0,-.008,.079,.084,.04,22);
        eye.ball(0xfff5d6,0,0,0,.074,.079,.044,24);
        const iris=pupils.at(x-s*.007,-.003,.274,0,s*.173);
        iris.ball(0x673024,0,0,0,.053,.063,.02,20);
        iris.ball(0xf4a12f,0,-.002,.005,.05,.057,.019,20);
        iris.ball(0x231e30,0,.004,.013,.043,.052,.017,20);
        iris.ball(0xfffef7,-.013,.026,.029,.013,.015,.005,12);
        iris.ball(0xffe7ae,.015,-.021,.027,.006,.006,.004,10);
    }
    const lids=eyes.mount(head,paint,'Rex • blink',()=>1.19,false);
    const gaze=pupils.mount(lids,paint,'Rex • amber eyes',()=>1.26,false);
    lids.position.y=.111;
    return (state,inside,wave,jolt,press)=>{
        head.visible=!inside;
        if(inside)return;
        const t=state.time,steer=(state.steer||0)*(front?-1:1);
        const mirror=pulse(4,4.4,4.85,5.31,t%12.5)*(1-wave);
        const check=pulse(8.15,8.41,8.77,9.04,t%15.58)*(1-wave);
        const concern=Math.max(smooth(.55,.93,state.strain||0),state.impact||0);
        const blink=Math.max(pulse(2.74,2.833,2.877,3.006,t%4.51),pulse(.32,.54,.78,.99,state.impact||0));
        lids.scale.y=1-.964*blink-(.075*wave+.151*concern)*(1-blink);
        lids.visible=blink<.946;
        lids.position.z=-.026*blink;
        gaze.position.set(.012*mirror+wave*(state.portrait ? .002 : -.003)+.006*steer,
            -.012*check+wave*(state.portrait ? -.003 : .001),0);
        head.position.y=2.738+.006*Math.sin(2.4*t)+.015*jolt+.014*wave;
        head.position.x=.606+.019*steer+.014*mirror+.023*wave;
        head.rotation.set(.022*Math.sin(t*1.42)+.073*check-.034*wave-.046*press,
            .145+.042*Math.sin(t*.91)+.273*mirror-.169*check-(state.portrait ? .321 : .425)*wave+.096*steer,
            .02*Math.sin(2.06*t)+.1*wave-.053*steer-.051*mirror,'YXZ');
        jaw.rotation.x=.013+.008*Math.sin(t*2.92)+(.063+.013*Math.sin(t*8))*wave+.045*press;
    };
}

function uniform(parent,paint) {
    const g=new Forge();
    g.ball(navy,0,-.251,-.031,.297,.164,.233,20);
    g.ball(vest,0,-.018,0,.301,.345,.24,24);
    g.ball(green,0,.286,.018,.183,.225,.191,20);
    g.ball(cream,0,.308,.086,.138,.131,.124,20);
    g.cyl(navy,0,.228,0,.217,.052,24,.22);
    g.cyl(0x475a70,0,.252,0,.221,.012,24);
    for(const s of sides) {
        g.ball(navy,s*.154,-.261,.142,.145,.151,.29,16);
        g.rod(navy,[s*.154,-.267,.394],[s*.14,-.521,.479],.105);
        g.ball(vest,s*.222,.106,.038,.117,.13,.128,20);
        const armhole=g.at(s*.243,.089,.139,H);
        armhole.cyl(navy,0,0,0,.079,.053,18,.071);
        armhole.cyl(0xff883c,0,.024,0,.074,.011,18,.071);
    }
    // Tape follows the convex front of the vest.
    const bands=[[0,.014,0x77973d,.004]];
    for(const s of sides)bands.push([s,.074,0xff7727,.004],[s,.033,0xfff7cb,.006]);
    for(const [s,width,col,layer] of bands) {
        const p=[],ix=[];
        for(let j=0;j<=12;++j)for(const side of sides) {
            const x=s*(.103+.0053*j)+side*width*.5,y=.218-.031*j;
            const z=.24*Math.sqrt(1-(x/.301)**2-((y+.018)/.345)**2);
            p.push(x,y,z+layer);
            const a=j*2;
            if(j&&side>0)ix.push(a-2,a,a-1,a,a+1,a-1);
        }
        g.add(surface(p,ix),col);
    }
    g.at(0,.156,.213,-.432).box(navy,0,0,0,.024,.046,.015,.004);
    const body=g.mount(parent,paint,'Rex • reflective vest',(x,y)=>.93-.24*smooth(.04,.198,y));
    body.position.set(.6,2.239,6.638);
    return body;
}

// Two curved fingers on each paw. Local x points across the wheel, y is
// perpendicular to it and z follows the rim. Matching topology lets the
// fingers uncurl on the way to the horn button and the raised wave.
function claw(s,open) {
    const g=new Forge();
    g.ball(green,0,.056,0,.055,.033,.055,20);
    g.ball(green,-s*.005,.055,-.031,.041,.029,.044,14);
    g.ball(speckle,-s*.008,.085,-.03,.011,.005,.011,10);
    g.ball(jade,s*.018,.085,-.016,.008,.005,.008,10);
    for(const d of sides) {
        const pts=open?[[.014,.048],[.041,.047],[.073,.044],[.101,.035],[.119,.022]]:
            [[.012,.051],[.041,.039],[.048,.003],[.044,-.027],[.021,-.037]];
        const curve=new T.CatmullRomCurve3(pts.map(([x,y],i)=>
            new T.Vector3(x*s,y,d*(.023+i*(open ? .004 : .0006)))));
        const p=new T.Vector3(),t=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),r=new T.Vector3();
        const n=10,xyz=[],indices=[],colour=[];
        for(let i=0;i<=12;++i) {
            curve.getPoint(i/12,p);
            curve.getTangent(i/12,t);
            u.set(-t.y,t.x,0).normalize();
            v.crossVectors(t,u);
            const radius=.022-.007*(i/12)-.014*(i/12)**6;
            const c=new T.Color(i<9?green:tooth).multiplyScalar(1+.09*(i/12));
            for(let j=0;j<n;++j) {
                const a=j*TAU/n;
                r.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
                r.multiplyScalar(radius).add(p);
                xyz.push(r.x,r.y,r.z);
                colour.push(c.r,c.g,c.b);
                const k=i*n+j,l=i*n+(j+1)%n;
                if(i)indices.push(k-n,l-n,k,l-n,l,k);
            }
        }
        const tip=xyz.length/3-n;
        for(let j=1;j<n-1;++j)indices.push(tip,tip+j,tip+j+1);
        const offset=g.rgb.length;
        g.add(surface(xyz,indices),green);
        for(let j=0;j<colour.length;++j)g.rgb[offset+j]=colour[j];
    }
    return g.geometry(()=>1.132);
}

function arms(parent,paint) {
    const skin=new Forge();
    skin.cyl(green,0,.5,0,.048,1,12,.033);
    skin.ball(green,0,0,0,.048,.226,.048,12);
    skin.ball(green,0,1,0,.033,.168,.033,12);
    const pair=new T.InstancedMesh(skin.geometry((x,y)=>.82+.21*smooth(-.05,.95,y)),paint,4);
    pair.name='Rex • tiny arms';
    pair.castShadow=pair.receiveShadow=true;
    pair.instanceMatrix.setUsage(T.DynamicDrawUsage);
    pair.boundingSphere=new T.Sphere(new T.Vector3(.61,2.4,6.832),.96);
    parent.add(pair);
    const paw=sides.map(s=>{
        const g=claw(s,false);
        if(s<0){
            const other=claw(s,true).attributes;
            g.morphAttributes.position=[other.position];
            g.morphAttributes.normal=[other.normal];
        }
        const hand=new T.Mesh(g,paint);
        hand.name='Rex • two-finger grip';
        hand.castShadow=hand.receiveShadow=true;
        parent.add(hand);
        return hand;
    });
    const up=new T.Vector3(0,1,0),toward=new T.Vector3(0,0,1);
    const shoulder=new T.Vector3(),elbow=new T.Vector3(),wrist=new T.Vector3(),target=new T.Vector3();
    const axis=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion(),euler=new T.Euler(),m=new T.Matrix4();

    function bone(i,base,tip,size) {
        axis.subVectors(tip,base);
        scale.set(size,axis.length(),size);
        rot.setFromUnitVectors(up,axis.normalize());
        pair.setMatrixAt(i,m.compose(base,rot,scale));
    }
    return (wheel,state,wave)=>{
        const age=state.time-(state.lastHorn??-1);
        const reach=pulse(0,.184,.267,.48,age)*(1-wave);
        const tap=pulse(.157,.197,.247,.298,age)*(1-wave);
        if(wheel.morphTargetInfluences)wheel.morphTargetInfluences[0]=tap;
        for(let i=0;i<2;++i) {
            const s=sides[i],hand=paw[i];
            const rim=wheel.rotation.z-s*.209, pitch=wheel.rotation.x+H;
            rot.setFromAxisAngle(toward,-s*.209).premultiply(wheel.quaternion);
            hand.position.set(s*.274,0,0).applyQuaternion(rot).add(wheel.position);
            // Keep yaw unwrapped during the reach. Even at full lock
            // the sweep to the horn stays on the same side of the arm.
            const across=s<0?smooth(.29,.93,reach):0;
            hand.rotation.set(pitch,mix(rim,Math.PI,across),s*.84*(1-across));
            if(s<0) {
                const open=Math.max(wave,reach),raise=smooth(.32,.94,wave);
                hand.morphTargetInfluences[0]=smooth(.12,.66,open);
                hand.position.y+=.393*open*(1-open);
                if(reach) {
                    rot.setFromEuler(euler.set(pitch,Math.PI,0));
                    target.set(.109,.062-.006*tap,0).applyQuaternion(rot).add(wheel.position);
                    hand.position.lerp(target,across);
                }
                if(raise) {
                    const swing=(state.wave||0)*22.72;
                    target.set(.169+.036*Math.sin(swing),2.619+.014*Math.cos(swing),6.98);
                    hand.position.lerp(target,raise);
                    rot.setFromEuler(euler.set(-1.345,.089,-H+.381*Math.cos(swing),'ZXY'));
                    hand.quaternion.slerp(rot,raise);
                }
            }
            const extend=s<0?Math.max(reach,wave):0;
            shoulder.set(.6+s*.243,2.328,6.79);
            wrist.set(-s*(.005+.028*extend),.058-.014*extend,-.042*(1-extend)).applyQuaternion(hand.quaternion).add(hand.position);
            elbow.lerpVectors(shoulder,wrist,.46);
            elbow.x+=s*.053;
            elbow.y-=mix(.033-.035*smooth(.18,.82,-s*rim),.067,extend);
            bone(i,shoulder,elbow,1.08);
            bone(i+2,elbow,wrist,.82);
        }
        pair.instanceMatrix.needsUpdate=true;
        return tap;
    };
}

export function buildRex(parent,paint,front) {
    const torso=uniform(parent,paint),turn=face(parent,paint,front),reach=arms(parent,paint);
    return (wheel,state,inside,wave,jolt)=>{
        torso.visible=!inside;
        torso.scale.y=1+.011*Math.sin(state.time*2.1);
        const press=reach(wheel,state,wave);
        turn(state,inside,wave,jolt,press);
    };
}
