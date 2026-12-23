// Both operators wear the District cap and one-ear radio. Keep expressions
// readable through a tinted pane even at the size of a chase shot.
import * as T from 'three';
import {Forge,paint as P,H} from './truck-forge.js';
import {smooth} from './road.js';

const both=[-1,1];
const pulse=(a,b,c,d,t)=>smooth(a,b,t)*smooth(d,c,t);

function cap(g) {
    g.ball(0x28425f,0,.211,-.033,.294,.17,.307,32);
    g.ball(0x182a45,0,.157,.131,.276,.031,.279,30);
    g.ball(0x365b7d,0,.172,.148,.288,.031,.269,32);
    // Piping on the peak and a small enamel suspension bridge badge.
    g.bend(0x527394,[[-.229,.174,.307],[-.144,.169,.378],
        [0,.166,.413],[.144,.169,.378],[.229,.174,.307]],.005,18);
    g.disc(0xffc566,0,.248,.268,.053,.016,24);
    g.disc(0x243550,0,.248,.277,.044,.008,22);
    for(const s of both) {
        g.box(P.sun,s*.018,.249,.282,.005,.054,.003);
        g.box(P.sun,s*.011,.249,.282,.004,.054,.003);
    }
    g.box(P.sun,0,.242,.282,.062,.005,.003);
    g.bend(P.sun,[[-.034,.246,.283],[-.015,.27,.283],
        [0,.255,.283],[.015,.27,.283],[.034,.246,.283]],.002,12,5);
    g.cyl(0x1d364d,0,.379,-.027,.026,.017,12,.021);
}

function skinAndHair(g,skin,blush,hair) {
    g.ball(skin,0,0,0,.268,.289,.252,38);
    const warm=new T.Color(blush);
    for(let i=0;i<g.xyz.length;i+=3) {
        if(g.xyz[i+2]<.056)continue;
        const cheekX=(Math.abs(g.xyz[i])-.157)/.065;
        const cheekY=(g.xyz[i+1]+.05)/.049;
        const d=.81*Math.exp(-cheekX*cheekX-cheekY*cheekY);
        g.rgb[i]+=(warm.r-g.rgb[i])*d;
        g.rgb[i+1]+=(warm.g-g.rgb[i+1])*d;
        g.rgb[i+2]+=(warm.b-g.rgb[i+2])*d;
    }
    g.ball(hair,0,.083,-.069,.276,.174,.224,24);
    g.ball(hair,-.175,.144,.102,.081,.051,.099,20);
    g.ball(hair,-.219,.098,.088,.046,.056,.061,16);
    g.ball(blush,0,-.037,.241,.058,.051,.057,20);
    g.ball(0xffd598,-.014,-.023,.291,.015,.009,.006,12);
    for(const s of both) {
        g.ball(skin,s*.248,-.014,-.022,.056,.071,.053,16);
        g.ball(blush,s*.268,-.014,.01,.023,.036,.017,14);
        g.ball(hair,s*.23,.056,.056,.039,.086,.045,16);
        g.at(s*.047,-.094,.227,0,0,-s*.242).ball(hair,0,0,0,.06,.025,.022,16);
        g.at(s*.077,-.103,.212,0,0,-s*.104).ball(hair,0,0,0,.036,.015,.017,14);
    }
    // Radio earpiece and curved wire. The tip sits clear of the mouth.
    const ear=g.at(.294,0,0,0,H);
    ear.disc(0x1e283b,0,0,0,.079,.039,18);
    ear.disc(0x968f85,0,0,.024,.056,.018,18);
    ear.disc(0x27364d,0,0,.038,.043,.015,16);
    g.bend(0x1c2331,[[.311,-.043,.019],[.283,-.096,.122],
        [.246,-.119,.204],[.189,-.12,.234]],.009,14,8);
    g.at(.167,-.12,.241,0,.2).ball(0x213043,0,0,0,.041,.02,.021,14);
}

function expression(head,paint,hair) {
    const g=new Forge(),span={};
    const feature=(id,fn)=>{
        const first=g.xyz.length;
        fn();
        span[id]=[first,g.xyz.length];
    };
    feature('brows',()=>{
        for(const s of both) {
            g.bend(hair,[[s*.052,.101,.228],[s*.102,.105,.213],
                [s*.151,.092,.19]],.012,10,8);
            g.ball(hair,s*.052,.101,.228,.014,.012,.012,10);
            g.ball(hair,s*.151,.092,.19,.012,.011,.011,10);
        }
    });
    feature('eyes',()=>{
        for(const s of both)g.ball(0xfff7e3,s*.102,.022,.228,.047,.058,.028,18);
    });
    feature('irises',()=>{
        for(const s of both) {
            const x=s*.102;
            g.ball(0x473037,x-s*.002,.017,.247,.029,.04,.016,16);
            g.ball(0x241e2e,x-s*.002,.017,.255,.024,.034,.013,14);
            g.ball(0xfffcf4,x-.009,.034,.267,.009,.011,.006,10);
            g.ball(0xfff1ce,x+.012,.006,.266,.004,.004,.003,8);
        }
    });
    feature('lids',()=>{
        for(const s of both) {
            const x=s*.102;
            g.bend(hair,[[x-s*.034,.054,.245],[x,.076,.243],[x+s*.036,.053,.239]],.0045,10);
        }
    });
    feature('smile',()=>{
        g.plate(0x542932,[[-.071,-.126],[-.039,-.135],[0,-.139],[.035,-.135],
            [.073,-.122],[.055,-.137],[.033,-.149],[0,-.155],[-.032,-.151],
            [-.058,-.139]],.223,.005,.0014);
        g.plate(0xffd5ab,[[-.045,-.135],[0,-.139],[.041,-.134],[.027,-.139],
            [0,-.143],[-.024,-.141]],.228,.002);
    });
    const mesh=g.mount(head,paint,'Expression',()=>1.107,false);
    mesh.receiveShadow=true;
    const geo=mesh.geometry;
    const morph=fn=>{
        const attr=geo.attributes.position.clone();
        const a=attr.array;
        fn((key,apply)=>{
            const [begin,end]=span[key];
            for(let i=begin;i<end;i+=3) {
                const p=apply(a[i],a[i+1],a[i+2]);
                a[i]=p[0]; a[i+1]=p[1];a[i+2]=p[2];
            }
        });
        return attr;
    };
    geo.morphAttributes.position=[
        morph(edit=>{
            const shut=(x,y,z)=>[x,.018+(y-.018)*.025,z-.017];
            edit('eyes',shut);
            edit('irises',shut);
            edit('lids',(x,y,z)=>[x,.019-(y-.053)*.25,.255+(z-.232)*.11]);
            edit('brows',(x,y,z)=>[x,y-.009,z+.004]);
        }),
        morph(edit=>{
            edit('smile',(x,y,z)=>[x*1.12,-.134+(y+.135)*1.86,z+.003]);
            edit('brows',(x,y,z)=>[x,y+.018,z-.006]);
        }),
        morph(edit=>{
            edit('smile',(x,y,z)=>[x*.866,y+.012-.32*Math.abs(x),z+.003]);
            edit('brows',(x,y,z)=>{
                const lift=.043-.409*Math.abs(x);
                return [x,y+lift,z-lift*.42];
            });
        }),
        morph(edit=>edit('irises',(x,y,z)=>[x+.009,y,z])),
        morph(edit=>edit('irises',(x,y,z)=>[x,y-.008,z]))
    ];
    mesh.updateMorphTargets();
    return mesh.morphTargetInfluences;
}

export function buildFace(parent,paint,front,skin) {
    const g=new Forge();
    const hair=0x533029;
    skinAndHair(g,skin,0xed8566,hair);
    cap(g);
    const head=g.mount(parent,paint,front?'North cab • Walt':'South cab • Walt',
        (x,y,z)=>1.075+.095*smooth(-.11,.21,z));
    return animateFace(head,expression(head,paint,hair),front);
}

// The five expression weights are blink, smile, concern and two gaze axes.
// The pose and timing belong to the seat, independent of the face mesh.
export function animateFace(head,features,front,{height=0,tilt=0,yaw=0,pitch=0}={}) {
    head.position.set(.592,2.741+height,6.538);
    return function animate(state,inside,wave,jolt) {
        head.visible=!inside;
        if(inside)return;
        const t=state.time,steer=(front?-1:1)*(state.steer||0);
        const clock=t+(front?1.713:0);
        // The two operators check their mirrors and instruments at different
        // moments. A quick involuntary blink follows a brush with traffic.
        const mirror=pulse(3.04,3.41,3.76,4.16,clock%10.7)*(1-wave);
        const glance=pulse(8.1,8.4,8.73,9.09,clock%13.4)*(1-wave);
        const concern=Math.max(smooth(.53,.93,state.strain||0),state.impact||0)*(1-.8*wave);
        const blink=pulse(2.74,2.833,2.877,3.006,clock%4.51);
        const hit=pulse(.36,.59,.74,.993,state.impact||0);
        features[0]=Math.max(blink,hit);
        features[1]=wave;
        features[2]=concern;
        // Focus shifts just before the head turns to a mirror or readout.
        const side=pulse(2.934,3.064,3.67,3.956,clock%10.7);
        const down=pulse(7.995,8.103,8.662,8.92,clock%13.4);
        const focus=1-features[0];
        features[3]=focus*((1-wave)*(.84*side-.56*down+.32*steer)-.66*wave);
        features[4]=focus*((1-wave)*down-.37*wave);
        const idle=.005*Math.sin(clock*2.44);
        head.position.y=2.741+height+idle+.0076*jolt+wave*.012;
        head.position.x=.592+steer*.018+mirror*.019-wave*.022;
        head.rotation.set(
            pitch+.026*Math.sin(clock*1.153)-.066*glance-.043*wave+.027*concern+.011*jolt,
            yaw+.064*Math.sin(clock*.867)+.369*mirror-.335*glance-wave*(state.portrait?.193:.374)+steer*.098,
            tilt+.025*Math.sin(clock*.961)+wave*.108-steer*.047-.056*mirror,'YXZ'
        );
    };
}
