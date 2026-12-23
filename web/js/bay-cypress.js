// A coastal cypress grows away from the Pacific. Bend the stem, fan out
// successive branches and flatten the windward crown into overlapping pads.
import * as THREE from 'three';
import { seeded, clamp, mix } from './road.js';
import { projectRoad } from './bay-terrain.js';
import { TAU } from './bay-forms.js';

const greens=[0x476f56,0x527c58,0x6a894f,0x537951,0x356453,0x537559];
const axis=new THREE.Vector3(0,0,1), tangent=new THREE.Vector3(), side=new THREE.Vector3();
const up=new THREE.Vector3(), n=new THREE.Vector3(), ink=new THREE.Color();

// Smooth rings keep the trunk continuous through bends, down to the roots.
function wood(b,center,path,radii,sides,tint) {
  ink.set(tint);
  for(let i=0;i<path.length;i++) {
    const ahead=path[Math.min(i+1,path.length-1)], back=path[Math.max(0,i-1)];
    tangent.set(ahead[0]-back[0],ahead[1]-back[1],ahead[2]-back[2]).normalize();
    side.crossVectors(tangent,axis).normalize();
    if(side.lengthSq()<.2)side.set(1,0,0);
    up.crossVectors(side,tangent).normalize();
    const first=b.xyz.length/3;
    for(let j=0;j<sides;j++) {
      const a=j*TAU/sides, r=radii[i]*(.976+.061*Math.cos(3*a+i*.5));
      n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a));
      const c=(.68+.32*i/(path.length-1))*(.96+.14*Math.sin(3*a+i*.13));
      b.xyz.push(center[0]+path[i][0]+n.x*r,center[1]+path[i][1]+n.y*r,center[2]+path[i][2]+n.z*r);
      b.norm.push(n.x,n.y,n.z);
      b.rgb.push(ink.r*c,ink.g*c,ink.b*c);
      if(i===0)continue;
      const a0=first+j, a1=first+(j+1)%sides;
      b.indices.push(a0-sides,a0,a1,a0-sides,a1,a1-sides);
    }
  }
}

export function plantCypress({trunks,crowns,sections,terrain,shade,cast},x,z,h) {
  const y=terrain.heightAt(x,z);
  if(y<1.75)return;
  const random=seeded((Math.round(x*71)^Math.round(z*3713)^Math.round(h*179))>>>0);
  const [s,u]=projectRoad(x,z);
  const spread=Math.abs(s)>1320 ? clamp((Math.abs(u)-12.7)/(.77*h),.53,1) : 1;
  const center=[x,y,z], marks=[trunks.indices.length], first=crowns.length;
  const tint=greens[(greens.length*random())|0];
  const drift=h*(.074+random()*.22)*spread, lean=h*(random()-.5)*.374;
  const twist=(random()-.5)*h*.124;
  const point=t=>[t*drift+twist*Math.sin(t*6.21),h*t,t*lean+.55*twist*Math.sin(t*4.49)];
  const stem=[[0,-1.4,0],[0,0,0],point(.174),point(.353),point(.49),point(.678),point(.851)];
  wood(trunks,center,stem,[.051,.051,.036,.031,.026,.021,.014].map(v=>v*h),7,0x87614c);
  const angle=random()*TAU;
  for(let i=0;i<3;i++) {
    const a=angle+TAU/3*i, r=h*(.07+.055*random());
    const dx=Math.cos(a)*r, dz=Math.sin(a)*r;
    const dy=terrain.heightAt(x+dx,z+dz)-y;
    wood(trunks,center,[[dx,dy-.21,dz],[dx*.46,.28+dy*.39,dz*.46],point(.083)],
      [h*.011,h*.021,h*.036],5,0x785a40);
  }

  function pad(p,w,height,depth,a) {
    crowns.push([x+p[0],y+p[1],z+p[2],h*w*spread,h*height,h*depth*spread,
      a,tint,(random()-.41)*.26]);
  }
  const top=point(.869);
  pad(top,.342,.139,.283,angle*.3);
  pad([top[0]+.092*h*spread,top[1]+.074*h,top[2]-.13*h],.218,.104,.19,-.35);

  const tips=[];
  for(let j=0;j<3;j++) {
    const start=stem[j+2], bearing=angle+j*2.28+random()*.46;
    const rise=(.49+.115*j+.093*random())*h;
    const arm=(.277+.129*random())*h*(1-.068*j);
    const tip=[.73*drift+Math.cos(bearing)*arm*spread,rise,.81*lean+Math.sin(bearing)*arm];
    const knee=[mix(start[0],tip[0],.28),mix(start[1],tip[1],.36),mix(start[2],tip[2],.21)];
    const wrist=[mix(knee[0],tip[0],.69),mix(knee[1],tip[1],.54),mix(knee[2],tip[2],.74)];
    const twig=[mix(knee[0],tip[0],.55),tip[1]+.081*h,mix(knee[2],tip[2],.48)];
    wood(trunks,center,[start,knee,wrist,tip],[h*.024,h*.02,h*.013,h*.007],5,0x8b6850);
    wood(trunks,center,[knee,[knee[0],wrist[1],wrist[2]],twig],[h*.013,h*.012,h*.006],4,0x896249);
    pad([tip[0],tip[1]+.04*h,tip[2]],.247+random()*.076,.073+random()*.049,.202,-bearing);
    pad(twig,.178+random()*.058,.091+random()*.04,.167,bearing);
    tips.push(tip);
  }
  // Keep silhouettes legible from the towers, with a simpler trunk in
  // the distance. Only one set of indices is drawn per tree.
  marks.push(trunks.indices.length);
  const proxy=trunks.at(x,y,z);
  proxy.rod(0x6a4836,stem[0],stem[3],h*.048,h*.029,4);
  proxy.rod(0x785744,stem[3],top,h*.031,h*.013,4);
  for(let j=0;j<3;j++)proxy.rod(0x785643,stem[j+2],tips[j],h*.019,h*.009,3);
  marks.push(trunks.indices.length);
  proxy.rod(0x694738,stem[0],top,h*.052,h*.029,3);
  marks.push(trunks.indices.length);
  sections.push({x,y,z,h,marks});

  shade(x+drift*.56,z+lean*.38,h*.68,h*.57,.48);
  shade(x,z,h*.19,h*.2,1.24);
  for(let k=2;k<=5;k++) {
    const p=stem[k];
    cast(x+p[0],y+p[1],z+p[2],h*.053,h*.087,h*.058);
  }
  for(let i=first;i<crowns.length;i++)cast(...crowns[i].slice(0,6));
}
