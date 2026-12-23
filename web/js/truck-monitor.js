// The live guide is a physical monitor on the hatch pillar. Its small plan
// view scrolls the actual offsets retained by the road simulation, including
// uneven placements. Nothing is rendered from a second scene camera.
import * as T from 'three';
import {PITCH, clamp} from './road.js';
import {blockS, offset as laydownOffset} from './drive.js';
import {paint as P} from './truck-forge.js';
import {meterReading} from './conditions.js';

const x=-.076,y=3.033,z=7.524,tilt=.127,yaw=2.853;

function casting(shell) {
    shell.box(P.black,-.312,3.244,7.696,.114,.218,.065,.025);
    shell.rod(P.metal,[-.312,3.241,7.68],[-.16,3.241,7.525],.023);
    shell.rod(P.rubber,[-.16,3.241,7.525],[-.16,3.086,7.525],.026);
    shell.rod(P.black,[-.115,3.253,7.724],[-.07,3.124,7.558],.009);
    const frame=shell.at(x,y,z,tilt,yaw);
    frame.box(0x313744,0,0,0,.336,.202,.048,.019);
    frame.box(0x161c23,0,0,.017,.319,.186,.026,.012);
    frame.box(P.black,0,.008,.027,.302,.159,.01,.004);
    for (let i=-1; i<2; ++i)frame.box(0x545664,.091+.021*i,-.081,.033,.013,.008,.003);
    frame.disc(0x75d691,-.129,-.081,.033,.005,.004);
}

function draw(ctx,q) {
    const offset=meterReading(q,laydownOffset(q));
    const inches=Math.abs(offset/.0254).toFixed(1);
    const sign=inches==='0.0'?'':offset>0?'+':'−';
    const print=(value,x,y,size,color,width)=>{
        ctx.fillStyle=color;
        ctx.font='bold '+size+'px Arial,sans-serif';
        const used=Math.min(ctx.measureText(value).width,width);
        ctx.fillText(value,x,y,width);
        return x+used;
    };
    ctx.fillStyle='#142332';
    ctx.fillRect(0,0,480,248);
    const amber='#ffcb57';
    print(q.weather==='fog'?'DELAYED':'LAYDOWN',20,42,32,'#96d8ef',198);
    if(offset===null)print('NO SIGNAL',18,109,36,amber,198);
    else{
      const right=print(sign+inches,18,117,inches.length>3?53:60,amber,146);
      print('IN',right+13,117,33,amber,42);
    }
    ctx.fillStyle='#3d5561';
    ctx.fillRect(19,149,200,3);
    const unit=print((q.mph||0).toFixed(1),20,218,60,'#e7f4fb',104);
    print('MPH',unit+11,218,32,'#99bcc9',85);
    // A centered blue datum under a yellow pointer. The newest block is
    // always at the top, with the seven preceding blocks trailing below.
    const center=360,at=m=>center+clamp(m,-.89,.89)*99;
    ctx.fillStyle='#203442';
    ctx.fillRect(237,0,243,248);
    ctx.fillStyle='#325261';
    for(let j=-2;j<=2;++j)ctx.fillRect(center+j*48-1,0,2,248);
    for(let j=0;j<6;++j)ctx.fillRect(238,18+45*j,242,2);
    ctx.fillStyle='#275577';
    ctx.fillRect(center-14,0,28,248);
    if(offset===null){
        ctx.fillStyle='#8ba6ae42';
        for(let i=0;i<248;i+=7)ctx.fillRect(238,i,242,2);
        return;
    }
    const count=q.sensor?.block??q.blocks;
    if(count && q.deposits) {
        const age=q.sensor?0:clamp((q.s-8.1-blockS(count-1))/PITCH);
        for(let i=0;i<Math.min(8,count);++i) {
            const j=count-1-i;
            const h=at(q.deposits[j]);
            const next=i===0?at(offset):at(q.deposits[j+1]);
            ctx.save();
            ctx.translate(h,26+(i+age)*31);
            ctx.rotate(Math.atan2(next-h,31));
            ctx.fillStyle='#bdbdb2';
            ctx.fillRect(-15,-14,30,28);
            ctx.fillStyle='#f5eed9';
            ctx.fillRect(-11,-14,22,28);
            ctx.fillStyle='#847f7c';
            ctx.fillRect(-5,-3,10,6);
            ctx.restore();
        }
    }
    ctx.fillStyle='#50caff';
    ctx.fillRect(center-3,0,6,248);
    ctx.fillStyle='#101d2b';
    ctx.fillRect(237,0,243,34);
    const cursor=at(offset);
    ctx.fillStyle=amber;
    ctx.beginPath();
    ctx.moveTo(cursor-18,8);ctx.lineTo(cursor+18,8);
    ctx.lineTo(cursor,34);ctx.fill();
}

export function monitor(parent,shell,front) {
    casting(shell);
    if(!front)return null;
    const canvas=document.createElement('canvas');
    canvas.width=480; canvas.height=248;
    const ctx=canvas.getContext('2d');
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    const screen=new T.Mesh(new T.PlaneGeometry(.296,.153),new T.MeshBasicMaterial({map:texture}));
    screen.name='Laydown monitor';
    screen.position.set(x,y,z);
    screen.rotation.set(tilt,yaw,0,'YXZ');
    screen.translateY(.008);
    screen.translateZ(.0335);
    screen.visible=false;
    parent.add(screen);
    let previous=-1,weather='';
    return state=>{
        screen.visible=state.cam==='cab';
        if(!screen.visible) {previous=-1;return;}
        if(weather===state.weather && state.time>=previous && state.time-previous<.05)return;
        weather=state.weather;
        previous=state.time;
        draw(ctx,state);
        texture.needsUpdate=true;
    };
}
