// The small passenger rides inside the glazing. A rigid chest keeps the
// paws on the seat while the head turns to follow the working truck.
import * as T from 'three';
import {Forge} from './truck-forge.js';
import {smooth,clamp} from './road.js';

export function passenger(){
  const f=new Forge();
  const fur=0xf0973d,shade=0xaf5528,cream=0xfff0cf,ear=0xffae94,nose=0x241925;
  f.ball(shade,0,-.205,.046,.139,.155,.116,10);
  f.ball(cream,0,-.204,-.027,.106,.152,.085,10);
  f.cyl(0xd61d27,0,-.143,-.007,.132,.043,18,.127);
  f.disc(0xffc02a,0,-.171,-.146,.024,.01,10);
  for(const x of [-.086,.086]){
    f.oval(cream,[x,-.213,-.044],[x,-.222,-.166],.043,8);
    f.ball(cream,x,-.218,-.186,.05,.044,.057,8);
  }

  const head=f.xyz.length/3;
  for(const s of [-1,1]){
    const side=points=>points.map(([x,y])=>[x*s,y]);
    const flap=f.at(0,0,.004,-.08,s*.22);
    flap.plate(fur,side([[.053,.084],[.055,.129],[.147,.219],[.167,.226],[.18,.214],[.189,.18],[.178,.093],[.153,.048],[.114,.044]]),0,.03,.012);
    flap.plate(ear,side([[.076,.116],[.152,.194],[.16,.192],[.163,.151],[.151,.101],[.124,.07]]),-.029,.01,.005);
  }
  f.ball(fur,0,0,0,.163,.148,.141,16);
  f.ball(cream,0,.002,-.03,.049,.145,.122,12);
  f.ball(cream,0,-.06,-.059,.154,.091,.101,12);
  f.ball(0x522d2b,0,-.085,-.137,.062,.047,.043,10);
  f.ball(0xff736d,.008,-.121,-.171,.031,.039,.016,10);
  for(const s of [-1,1]){
    f.ball(cream,.038*s,-.051,-.15,.057,.046,.051,10);
    f.ball(0xffdda5,.088*s,.061,-.11,.026,.013,.013,8);
  }
  f.ball(nose,0,-.021,-.201,.04,.029,.029,12);
  f.ball(0x9e7c7a,-.013,-.009,-.226,.014,.006,.005,6);
  const eyes=f.xyz.length/3;
  for(const s of [-1,1]){
    f.ball(0x482726,s*.078,.012,-.126,.03,.034,.021,12);
    f.ball(0x241925,s*.078,.014,-.135,.026,.028,.016,10);
    f.ball(0xfffef2,s*.078-.008,.026,-.15,.009,.009,.006,8);
  }
  const g=f.geometry((x,y,z)=>clamp(1.56+y*1.48-z*.69,.66,1.81));
  const joint=new Float32Array(g.attributes.position.count);
  joint.fill(3,head,eyes);joint.fill(4,eyes);
  g.setAttribute('joint',new T.BufferAttribute(joint,1));
  g.setAttribute('gesture',new T.InstancedBufferAttribute(new Float32Array(32*4),4).setUsage(T.DynamicDrawUsage));
  return g;
}

export function watch(mesh,c,q,d){
  const t=q.time,phase=c.offset;
  const near=smooth(21,4,Math.abs(d));
  const age=t-(q.lastHorn??-20);
  const sound=smooth(.04,.29,age)*(1-smooth(.52,1.32,age));
  const reply=q.shot?.car===c?q.shot.age-q.shot.reply:-1;
  const answer=smooth(.09,.44,reply)*(1-smooth(1.02,1.81,reply));
  const perk=Math.max(answer,near*Math.max(sound,Math.sin(Math.PI*q.wave)));
  const angle=.04+.405*near+.054*perk+.045*Math.sin(t*1.73+phase);
  const tilt=.065*Math.sin(t*3.2+phase)+near*.078+perk*.29;
  const blink=.94*smooth(.09,.014,Math.abs((t+phase)%3.84-3.14));
  mesh.geometry.attributes.gesture.setXYZ(mesh.count,angle,tilt,blink);
  return (c.type===1?.20:.229)+.004*Math.sin(t*7+phase)+.013*perk;
}
