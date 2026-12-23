// A small seamless swatch woven at first use. Scatter broken, irregular
// two-tone rosettes on tan twill. Both seats share the same fabric.
import * as T from 'three';
import {Forge,paint as P} from './truck-forge.js';
import {seeded} from './road.js';

let fabric;
function leopard(){
  if(fabric)return fabric;
  const rand=seeded(522),w=512,h=256,pixels=new Uint8Array(w*h*4);
  const colors=[0xd49a63,0x965936,0x311d21,0x20151c].map(c=>[c>>16,(c>>8)&255,c&255]);
  function dot(x,y,t){
    const i=4*(((y+h)%h)*w+(x+w)%w);
    pixels.set(colors[t],i);
    pixels[i+3]=255;
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(i,j,0);
  for(let j=0;j<10;j++)for(let i=0;i<20;i++){
    const x=Math.floor(w*(i+j*.5+rand()*.29)/20),y=Math.floor(h*(j+rand()*.27)/10);
    const spin=rand()*6.28,big=rand()>.19,inner=big?.47+rand()*.21:0;
    const r=big?9+rand()*3:4+rand()*3,ink=rand()<.58?2:3;
    const gap=rand()<.51?.86:1;
    for(let a=-15;a<=15;a++)for(let b=-15;b<=15;b++){
      const theta=Math.atan2(a,b)+spin;
      const d=Math.hypot(.89*b,a+.22*b)/r+.147*Math.cos(3*theta)+.105*Math.sin(5*theta)+.046*rand();
      if(d<.99)dot(x+a,y+b,d<inner?1:Math.sin(theta*2)>gap?0:ink);
    }
    for(let a=-3;a<=3;a++)for(let b=-4;b<=4;b++)
      if(a*a+.61*b*b<7)dot(x+a+11,y+b+12,2);
  }
  const map=new T.DataTexture(pixels,w,h);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return fabric=map;
}

// All pieces follow the same visible chest and sleeve surface. Coordinates
// on the short sleeves use half the UV span to preserve the print scale.
function patch(g,tint,edge,layer){
  const xyz=[],uv=[],tri=[],rows=24,cols=8;
  for(let j=0;j<=rows;j++){
    for(let i=0;i<=cols;i++){
      const [x,y]=edge(i/cols,j/rows);
      const chest=-.027+.249*Math.sqrt(Math.max(0,1-(x/.364)**2-((y+.013)/.355)**2));
      const sleeve=-.015+.172*Math.sqrt(Math.max(0,1-((Math.abs(x)-.284)/.156)**2-((y-.063)/.165)**2));
      xyz.push(x,y,Math.max(chest,sleeve)+layer);
      uv.push(x*1.13,y*2.26);
      if(j<rows&&i<cols){
        const a=j*(cols+1)+i,b=a+cols+1;
        tri.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);geo.computeVertexNormals();
  g.add(geo,tint);
}

export function printSleeves(parent,paint,arms){
  const g=new Forge();
  g.cyl(0xffffff,0,.301,0,.132,.63,24,.118);
  const seam=g.uv.length;
  g.cyl(0xd5b196,0,.622,0,.119,.051,24,.118);
  for(let i=0;i<g.uv.length;i+=2){
    g.uv[i]*=.626;
    g.uv[i+1]*=i<seam?.46:.13;
  }
  const material=paint.clone();
  material.map=leopard();
  const sleeves=new T.InstancedMesh(g.geometry(null,true),material,2);
  sleeves.name='Short printed sleeves';
  sleeves.instanceMatrix=arms.instanceMatrix;
  sleeves.boundingSphere=arms.boundingSphere;
  sleeves.castShadow=sleeves.receiveShadow=true;
  parent.add(sleeves);
}

export function jumpsuit(parent,paint,fit){
  const cloth=new Forge(),seams=new Forge(),navy=fit.sleeve;
  cloth.ball(0xffffff,0,-.013,-.027,.364,.355,.249,48);
  const full=cloth.uv.length;
  seams.cyl(0xc58164,0,.29,0,.103,.18);
  seams.cyl(navy,0,.247,0,.168,.049,36);
  seams.cyl(fit.cuff,0,.271,0,.164,.007,36);
  patch(seams,navy,(u,v)=>[(u-.5)*(.185-.181*v),.256-.161*v],.004);
  patch(seams,0x35232a,(u,v)=>[(u-.5)*.015,.098-v*.342],.005);
  patch(seams,0xc29167,(u,v)=>[(u-.5)*.005,.1-v*.347],.007);
  for(const s of [-1,1]){
    const a=s*.284;
    cloth.ball(0xffffff,a,.063,-.015,.156,.165,.172,28);
    cloth.rod(0xeedbbb,[s*.154,-.273,.016],[s*.146,-.276,.453],.119,16);
    cloth.rod(0xffffff,[s*.146,-.276,.453],[s*.135,-.571,.529],.104,16);
    // Gold zipper edging on both sides of the open V.
    patch(seams,0x663f2c,(u,v)=>[s*(.006+.087*(1-v))+(u-.5)*.012,.249-.156*v],.009);
    patch(seams,0xc1a47e,(u,v)=>[s*(.002+.087*(1-v))+(u-.5)*.004,.248-.156*v],.01);
    const vest=(width,dy=0)=>(u,v)=>[s*(.199+.128*v-.115*v*v)+(u-.5)*width,.245-v*.465+dy];
    patch(seams,0xb1b735,vest(.14,-.006),.008);
    patch(seams,0xdeec48,vest(.132),.01);
    patch(seams,0xff6c1d,vest(.065),.013);
    patch(seams,0xfff5d9,vest(.031),.015);
  }
  for(let i=0;i<cloth.uv.length;i+=2){
    const ratio=i<full?1.59:.58;
    cloth.uv[i]*=ratio;cloth.uv[i+1]*=ratio;
  }
  seams.box(0xc9b28f,0,.094,.224,.018,.032,.013,.004);
  seams.box(0xede8d3,0,.079,.234,.012,.034,.006,.002);
  const mat=paint.clone();
  mat.map=leopard();
  const body=cloth.mount(parent,mat,'Leopard jumpsuit',(x,y,z)=>.92+.15*z-.28*Math.max(y,0));
  seams.mount(body,paint,'Open vest and zipper');
  body.position.set(.598,2.234,6.519);
  body.scale.x=fit.build;
  return body;
}
