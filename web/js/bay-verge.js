// The high bank along the Presidio approach. Keep the tallest clumps clear
// of the sightline through the booths. Leaves are solid folded triangles.
import * as THREE from 'three';
import { roadPoint, seeded } from './road.js';
import { roadEdge } from './bridge/pavement.js';
import { vistaWalk } from './bridge/landings.js';
import { BayForms, TAU } from './bay-forms.js';

function tuft(b,rand,h,tint) {
  const blades=5+Math.floor(3*rand());
  for(let i=0;i<blades;i++) {
    const a=i*TAU/blades+.35*rand();
    const reach=(.27+.61*rand())*h, height=h*(.41+.68*rand());
    const width=(.12+.11*rand())*h;
    const leaf=b.at(0,0,0,a);
    const tip=[.12*h,height,reach,1.26];
    const foot=[-.17*width,-.15,.035,.39];
    const curl=[width,height*.37,reach*.34,.83];
    leaf.face(tint,[foot,curl,tip]);
    leaf.face(tint,[[.89*width,-.14,.07,.36],tip,curl]);
  }
}

function bloom(b,rand,color) {
  const h=rand()*.26+.61;
  const lupine=color===0x8275b1;
  const peak=b.at(.11,h,0,0,.28,-.19);
  b.face(0x65854e,[[-.03,-.09,0,.5],[.056,-.1,.02,.54],[.116,h,.01]]);
  b.face(0x67844a,[[0,.29,0],[.094,.24,0],[.36,.53,.09]]);
  if(lupine) {
    peak.tube(color,0,-.03,0,.076,.34,.019,4,.56,0xb9a4c7);
  } else {
    const rim=[[-.089,.101,-.056,1.22],[.074,.131,-.081,1.36],[.085,.119,.066,1.3],[-.063,.14,.091,1.31]];
    for(let i=0;i<4;i++) peak.face(color,[[0,-.024,0,.74],rim[i],rim[(i+1)%4]]);
    peak.face(0xffb420,rim.reverse());
  }
}

function trailFence(b,terrain,shade,cast) {
  let prev;
  for(let i=0;i<=34;i++) {
    const a=1781-i*4.26, r=-34.9-2.4*Math.sin(i*.29)-Math.max(0,1682-a)*.348;
    const {x,z}=roadPoint(-a,r);
    const y=terrain.heightAt(x,z);
    const post=b.at(x,y,z,.07*Math.cos(i),0,.056*Math.sin(2*i));
    post.box(0x8a6146,0,-.48,0,.207,1.87,.216,0xc69966,.43);
    post.box(0xad8b64,0,1.35,0,.21,.063,.222);
    if(prev) {
      for(const lift of [.59,1.13]) {
        b.rod(0x997455,[x+.03,y+lift,z],[prev.x+.03,prev.y+lift,prev.z],.086,.101,5);
      }
    }
    shade(x,z,1.7,2.4,.55);
    cast(x,y+.68,z,.2,.71,.24);
    prev={x,y,z};
  }
}

function plazaGarden(grass,solid,terrain,shade,cast,shrubs) {
  const r=seeded(1972);
  // Low railing at the overlook. The café side stays open.
  let previous;
  for(let i=0;i<=19;i++) {
    const z=1418.5+i*3.38, x=-64.21-.84*Math.sin(.43*i);
    const y=terrain.heightAt(x,z);
    const post=solid.at(x,y,z,.07*Math.sin(i));
    post.box(0x88654c,0,-.52,0,.199,1.74,.196,0xbb8b5a,.4);
    if(previous) for(const lift of [.51,1.03]) {
      solid.rod(0x956d4e,[x+.075,y+lift,z],[previous.x+.075,previous.y+lift,previous.z],.083,.086,4);
    }
    shade(x,z,1.34,1.81,.34);
    previous={x,y,z};
  }
  for(const [cx,cz,w,d,n] of [[-60.4,1421,3.1,8,9],[-60.2,1442,2.7,10,17],[-71,1459,6,12,11],
    [-59,1466,2,8,13],[-61,1499,4,13,12],[-67,1535,8,15,17],[-60,1553,3,9,11],
    [62,1424,5,12,13],[69,1458,9,11,12],[60,1483,3,6,14],[63,1518,5,9,16],[71,1548,11,17,14]]) {
    const orange=r()>.31;
    for(let i=0;i<n;i++) {
      const x=cx+(r()+r()-1)*w,z=cz+(r()+r()-1)*d;
      const y=terrain.heightAt(x,z);
      if(i%5===1) shrubs.push([x,z,.74+r()*1.33]);
      else {
        const v=grass.at(x,y,z,TAU*r());
        tuft(v,r,.57+r()*.56,i%2 ? 0x77935f : 0x9ca654);
        if(r()<.74) bloom(v,r,orange ? 0xff981a : 0x8275b1);
        shade(x,z,.91,1.39,.38);
      }
    }
  }
}

// The ground falls away on the outside of the Vista Point footpath.
// Scatter drifts along its curve, leaving gaps for views across the bay.
function walkGarden(b,terrain,shade,cast,shrubs) {
  const rand=seeded(1995);
  const path=vistaWalk();
  const greens=[0x729459,0xa6aa60,0x537963,0x688964,0x699a70];
  const flowers=[0xff8e16,0xffa323,0xffbd1f,0x8275b1];
  for(let i=0;i<path.length;i++) {
    const {outside:a,inside:c}=path[i];
    shade(a.x,a.z,2.12,2.66,.84);
    shade(c.x,c.z,2.03,2.66,.76);
    cast(a.x,a.y-.29,a.z,.83,.29,1.23);
    if(i<9||i>path.length-3) continue;
    const dx=(a.x-c.x)/2.2,dz=(a.z-c.z)/2.2;
    const offset=1.38+1.27*(1+Math.sin(i*.94));
    const gap=i===12||i===17||i===18||i===23||i===25;
    if(!gap) {
      const x=a.x+dx*offset,z=a.z+dz*offset;
      const size=Math.min(offset*.84,.59+rand()*1.35);
      shrubs.push([x,z,size]);
      if(i%3===0) shrubs.push([x+size*.33,z+size*1.21,size*.71]);
    }
    if(i%3!==0&&!gap) continue;
    const tint=flowers[(i*13)%4];
    for(let k=0;k<8;k++) {
      const side=.64+rand()*(gap ? 2.61 : 1.52),along=(rand()-.5)*2.77;
      const x=a.x+dx*side+dz*along,z=a.z+dz*side-dx*along;
      const base=b.at(x,terrain.heightAt(x,z),z,rand()*TAU);
      tuft(base,rand,.33+rand()*.45,greens[k%5]);
      if(k%3!==0) bloom(base,rand,tint);
      shade(x,z,.86,1.22,.44);
    }
  }
  shrubs.push([9.8,-1318,2.76],[11.5,-1318.9,2.41],[7.1,-1316.8,1.66],
    [18,-1326,2.6],[21.8,-1324.1,1.41],[20.7,-1326.1,1.99],
    [33.7,-1334.1,1.73],[35.5,-1333.1,1.41],[37.8,-1331.7,1.88]);
}

export function shoulders(group,terrain,shade,cast,culling) {
  const rand=seeded(1898), pick=list=>list[(rand()*list.length)|0];
  const leaves=[0x6f915f,0x85a85b,0x87a265,0xa8ac60,0x7a9c6a,0xd2b774,0x9a9e57];
  const flowers=[0xff921f,0xe98314,0xffcc46,0x8275b1];
  const breeze={value:0};
  const shrubs=[];
  function verge(south) {
    const b=new BayForms(), sturdy=new BayForms();
    if(south) trailFence(sturdy,terrain,shade,cast);
    function patch(a,u,w,d,count,tall=1) {
      const hue=pick(flowers), leaf=pick(leaves);
      for(let j=0;j<count;j++) {
        const s=(south ? -1 : 1)*(a+(rand()+rand()-1)*d);
        const xoff=u+(rand()+rand()-1)*w;
        if(Math.abs(xoff)<roadEdge(s)+2.07) continue;
        const {x,z}=roadPoint(s,xoff);
        const y=terrain.heightAt(x,z);
        const bush=b.at(x,y,z,rand()*TAU);
        const h=tall*(.41+rand()*.51);
        tuft(bush,rand,h,rand()<.54 ? leaf : pick(leaves));
        if(rand()<.36) {
          bloom(bush,rand,hue);
          if(rand()<.53) bloom(bush.at(.244,-.08,.14,2.1),rand,hue);
        }
        shade(x,z,1+h,.82+h,.45);
      }
    }
    function sage(a,u,radius) {
      const {x,z}=roadPoint(south ? -a : a,u);
      const y=terrain.heightAt(x,z);
      for(let k=0;k<4;k++) {
        const h=radius*(.53+.44*rand());
        const xx=x+Math.cos(k*TAU/4)*radius*.72, zz=z+Math.sin(k*TAU/4)*radius*.72;
        sturdy.ellipsoid(k%2 ? 0x85a075 : 0x6c8e69,xx,terrain.heightAt(xx,zz)+.06*h,zz,
          .82*h,.78*h,.89*h,7,4,.162);
      }
      shade(x,z,2.1*radius,1.99*radius,.83);
      cast(x,y+.33*radius,z,radius*1.16,radius*.71,radius*1.17);
    }
    if (south) {
      plazaGarden(b,sturdy,terrain,shade,cast,shrubs);
      for(const [s,r,h] of [[1753,-24,1.46],[1748,-22,1.44],[1745,-18,1.03],[1731,-27,1.89],
        [1724,-18,1.34],[1717,-23,.94],[1698,-31,1.67],[1671,-14.8,1.42],[1632,-28,1.67],
        [1777,16,.87],[1758,14.9,.83],[1741,18,1.04],[1708,22,1.63],[1657,23,1.93]]) sage(s,r,h);
      for(const [s,u,w,d,n] of [[1754,-19,5.5,9,26],[1741,-29,7,11,23],[1733,-17,3.2,9,31],
        [1723,-25,6,11,26],[1711,-14.7,2.4,14,23],[1695,-24,6,16,17],[1677,-22,8,12,13],
        [1651,-17,4,14,18],[1633,-33,10,15,19],[1776,14.5,1.73,7.9,19],[1767,18.2,3.66,9,21],
        [1742,14.4,2,15,24],[1726,22,6,14,27],[1704,14.8,2.4,9,19],[1678,17,5,14,21],
        [1653,24,7,12,15],[1631,26,8,11,12]]) patch(s,u,w,d,n,1.1);
      for(let i=0;i<14;i++) patch(1644+10*i,-32-rand()*8,6,14,10,1.43);
    } else {
      walkGarden(b,terrain,shade,cast,shrubs);
      for(let i=0;i<21;i++) {
        const a=1415+i*18;
        patch(a,(i%2 ? -1 : 1)*(15+rand()*6),5,15,12);
        if(i%3===1) sage(a+12,-16-rand()*4,1.12+rand()*.64);
      }
    }
    const name=south ? 'Presidio' : 'Marin';
    const low=sturdy.mesh(group,name+' · sage and trail');
    const grass=b.mesh(group,name+' · poppies, lupines and grass',false,true);
    const pos=grass.geometry.attributes.position;
    const flex=new Float32Array(pos.count);
    for(let i=0;i<pos.count;i++) {
      const h=pos.getY(i)-terrain.heightAt(pos.getX(i),pos.getZ(i));
      flex[i]=Math.min(1.31,Math.max(0,h));
    }
    grass.geometry.setAttribute('flex',new THREE.BufferAttribute(flex,1));
    grass.material.onBeforeCompile = shader => {
      shader.uniforms.breeze=breeze;
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>',`#include <common>
          attribute float flex;
          uniform float breeze;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          float phase = (.93*position.z-.43*position.x) - 2.1*breeze;
          transformed.x += flex*flex*(.043 + .074*sin(phase) + .019*cos(.34*phase+.43*breeze));`);
    };
    culling.tiles(low,54,360);
    culling.tiles(grass,27,157,.32);
  }
  verge(true);
  verge(false);
  return {shrubs,update(state) {
    breeze.value=state.time;
  }};
}
