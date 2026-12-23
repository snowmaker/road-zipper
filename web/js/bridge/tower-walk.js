import * as T from 'three';
import {roadY} from '../road.js';
import {Form,point as V,steel} from './form.js';

const {orange,red,lit,dark,deep}=steel;
const signs=[-1,1],axisY=V(0,1,0);
const cap=new T.Color(0xda532e),shaft=new T.Color(0x973827);

// A small painted dome. Its shaded perimeter blends into the girder when
// it projects to less than a pixel. No separate meshes for the rivet rows.
function rivet(f,point,normal,width) {
  const first=f.vertices.length/3;
  const u=V(normal.z,0,-normal.x);
  f.vertex(point.clone().addScaledVector(normal,.021),normal,cap,1.09);
  for(let j=0;j<6;j++) {
    const angle=j*Math.PI/3;
    const radial=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(axisY,Math.sin(angle));
    const base=point.clone().addScaledVector(radial,width).addScaledVector(normal,.0025);
    const direction=radial.addScaledVector(normal,.65).normalize();
    f.vertex(base,direction,shaft,.79);
    f.indices.push(first,first+1+j,first+1+(j+1)%6);
  }
}

function skirting(f,s,side) {
  const x=side*13.802,z=-s,y=roadY(s);
  f.box(x,y+.054,z,7.71,.364,11.54,0xb6947d,.47,.89);
  f.box(x,y+.253,z,7.606,.054,11.427,0xe1c9ab,.64,.97);
  f.box(x,y+.33,z,7.448,.136,11.276,red,.41,.86);
  f.box(x,y+.394,z,7.501,.048,11.312,lit,.71,.96);
}

function plateSeams(f,s,side) {
  const x=side*13.716,z=-s,y=roadY(s);
  for(const face of signs) {
    const axis=V(0,0,face);
    const position=(u,h)=>V(x+u,y+h,z+face*5.525);
    for(const sign of signs) {
      for(const distance of [.966,1.166])for(let j=0;j<15;j++)
        rivet(f,position(sign*distance,.556+.184*j),axis,.031);
      for(let j=0;j<5;j++)
        rivet(f,position(sign*(.098+.18*j),2.793),axis,.031);
    }
    f.prism(position(0,2.703),3.438,.017,.022,red,.69,.81);
    const wall=side*face,normal=V(wall,0,0);
    const at=(u,h)=>V(x+3.71*wall,y+h,z+u);
    for(const u of [-2.76,-2.56,-.692,.692,2.56,2.76])for(let j=0;j<15;j++)
      rivet(f,at(u,.537+.187*j),normal,.031);
    for(let j=-11;j<=11;j++) {
      if(Math.abs(j)===3)continue;
      rivet(f,at(j*.202,2.876),normal,.03);
    }
    f.prism(at(0,2.79),.024,.017,5.92,red,.64,.9);
  }
}

// Recessed painted service hatch with a shallow louver and a rounded handle.
function hatch(f,s,side) {
  const deck=roadY(s);
  const at=(x,h,z=0)=>V((17.43+x)*side,deck+h,-s+z*side);
  const box=(x,h,z,w,t,d,col,low=.65,high=.98)=>f.prism(at(x,h,z),w,t,d,col,low,high);
  box(.001,1.333,0,.031,1.94,1.062,deep);
  box(.022,1.341,0,.031,1.862,.979,0xc64829,.58,1);
  box(.041,1.834,0,.013,.524,.677,dark,.48,.78);
  for(let j=0;j<6;j++) {
    const h=1.608+j*.085;
    f.beam(at(.063,h,-.322),at(.063,h,.322),.069,.044,orange,.78,.97);
  }
  for(const h of [.665,2.059]) {
    box(.047,h,.438,.048,.124,.201,red);
    f.rod(at(.071,h-.079,.487),at(.071,h+.079,.487),.039,lit,7,.68,1,true);
  }
  f.tube([at(.029,1.184,-.399),at(.084,1.184,-.398),at(.113,1.184,-.375),
    at(.113,1.184,-.221),at(.086,1.184,-.193),at(.029,1.184,-.192)],.023,deep,6);
}

// Original relief for the east promenade. The lettering and small bridge
// picture are drawn at the same scale, then sampled together at distance.
function dedication(station) {
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=384;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#38423c';ctx.fillRect(0,0,640,384);
  ctx.textAlign='center';
  function relief(offset,color) {
    ctx.save();ctx.translate(0,offset);
    ctx.fillStyle=ctx.strokeStyle=color;
    const line=(x1,y1,x2,y2,w)=>{
      ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    };
    ctx.font='bold 43px Georgia,serif';
    ctx.fillText('GOLDEN GATE BRIDGE',320,65,568);
    line(38,82,602,82,3);
    for(const x of [193,447]) {
      for(const sign of signs)ctx.fillRect(x+sign*13-4,101,8,125);
      for(const h of [104,126,153,184,211])line(x-12,h,x+12,h,7);
      line(x-23,226,x+23,226,6);
    }
    const height=x=>x<193?193-.55*(x-42):x>447?193-.55*(598-x):171-61*((x-320)/127)**2;
    for(let x=44;x<=596;x+=12)line(x,height(x),x,194,2.55);
    for(let x=42;x<598;x+=4)line(x,height(x),x+4,height(x+4),5);
    line(40,196,600,196,8);
    for(const side of signs)for(let j=0;j<3;j++) {
      const u=320+side*(29+j*28);
      line(u-10,216,u,212,3);
      line(u,212,u+10,216,3);
    }
    ctx.font='bold 51px Georgia,serif';
    ctx.fillText(station<0?'SOUTH TOWER':'NORTH TOWER',320,289,520);
    ctx.font='bold 36px Georgia,serif';ctx.fillText('1937',320,347);
    for(const side of signs) {
      line(320+side*67,334,320+side*245,334,4);
      line(320+side*74,342,320+side*213,342,2);
    }
    ctx.restore();
  }
  relief(4,'#1b231f');relief(0,'#ebc27d');
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

function plaque(root,framing,station) {
  const point=(d,u=0,h=0)=>V(13.716+u,roadY(station)+1.483+h,-station+d);
  const bronze=0x756044,brass=0xc49d60;
  framing.prism(point(5.563),1.963,1.288,.092,0x453933,.52,.96);
  framing.prism(point(5.627),1.913,1.235,.091,bronze,.67,1.02);
  framing.prism(point(5.663),1.852,1.169,.064,brass,.76,.98);
  framing.prism(point(5.694),1.786,1.082,.029,0x38423c,.73,.96);
  for(const i of signs)for(const j of signs) {
    const bolt=d=>point(d,i*.923,j*.573);
    framing.rod(bolt(5.657),bolt(5.695),.031,brass,7,.62,1,true,.022);
  }
  const label=new T.Mesh(new T.PlaneGeometry(1.78,1.068),
    new T.MeshLambertMaterial({map:dedication(station),emissive:0x100b04,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  label.name='Golden Gate / '+(station<0?'south':'north')+' tower plaque';
  label.position.copy(point(5.715));
  label.receiveShadow=true;
  root.add(label);
  return label;
}

export function towerWalk(root,material,shaft,station) {
  const fittings=new Form(),close=[];
  for(const side of signs) {
    skirting(shaft,station,side);
    hatch(fittings,station,side);
    const rivets=new Form();
    plateSeams(rivets,station,side);
    close.push(rivets.emit(root,material,'rivets '+station+' '+side));
  }
  const label=plaque(root,fittings,station);
  const trim=fittings.emit(root,material,'promenade '+station);
  const center=V(0,roadY(station)+1.6,-station);
  return (eye,s,brightness,zoom=1)=>{
    trim.visible=center.distanceTo(eye)<198*zoom;
    label.visible=trim.visible&&eye.z>label.position.z;
    for(const mesh of close)mesh.visible=mesh.geometry.boundingSphere.center.distanceTo(eye)<44*zoom;
  };
}
