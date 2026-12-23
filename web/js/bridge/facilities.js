import * as THREE from 'three';
import {roadPoint as at,roadDX,roadY} from '../road.js';
import {TOLL,roadEdge} from './pavement.js';
import {Form,point as V,steel as paint} from './form.js';
import {plazaFrontages,distantPlaza} from './plaza.js';
import {buildPatio} from './patio.js';

function panel(width,height,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=width; canvas.height=height;
  draw(canvas.getContext('2d'),width,height);
  const t=new THREE.CanvasTexture(canvas);
  t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=4;
  return t;
}

function screen(root,p,w,h,mat,angle,name) {
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
  m.name='Golden Gate / '+name;
  m.position.copy(p);
  m.rotation.y=angle;
  root.add(m);
  return m;
}

const letters={
  2:['11110','00001','00001','01110','10000','10000','11111'],
  3:['11110','00001','00001','01110','00001','00001','11110'],
  4:['00010','00110','01010','10010','11111','00010','00010'],
  L:['10000','10000','10000','10000','10000','10000','11111'],
  A:['01110','10001','10001','11111','10001','10001','10001'],
  N:['10001','10001','11001','10101','10011','10001','10001'],
  E:['11111','10000','10000','11110','10000','10000','11111'],
  S:['01111','10000','10000','01110','00001','00001','11110']
};
function lanetext(number,inline=false) {
  return panel(inline?672:528,inline?144:272,(ctx,w,h)=>{
    ctx.fillStyle='#202832'; ctx.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=8)for(let y=0;y<h;y+=8){
      ctx.fillStyle='#394147';
      ctx.beginPath();ctx.arc(x+4,y+4,2.72,0,Math.PI*2);ctx.fill();
    }
    ctx.shadowColor='#ff7500';
    ctx.shadowBlur=10;
    for(const [word,y0] of [[String(number),16],['LANES',inline?16:144]]) {
      let x0=inline?(word.length===1?40:168):(w-(word.length*6-1)*16)/2;
      for(const letter of word) {
        for(let row=0;row<7;row++)for(let col=0;col<5;col++) {
          if(letters[letter][row][col]==='0')continue;
          for(let i=0;i<2;i++)for(let j=0;j<2;j++) {
            ctx.fillStyle='#ffca60';
            ctx.beginPath();
            ctx.arc(x0+col*16+i*8+4,y0+row*16+j*8+4,3.38,0,Math.PI*2);
            ctx.fill();
          }
        }
        x0+=96;
      }
    }
  });
}

function route(city) {
  return panel(768,288,(ctx,w,h)=>{
    ctx.fillStyle='#1b7364'; ctx.fillRect(0,0,w,h);
    ctx.lineWidth=7; ctx.strokeStyle='#fff8df';
    ctx.beginPath();ctx.roundRect(11,11,w-22,h-22,16);ctx.stroke();
    ctx.textAlign='center'; ctx.fillStyle='#fff8e7';
    ctx.beginPath();ctx.moveTo(55,66);ctx.lineTo(95,55);ctx.lineTo(134,66);
    ctx.lineTo(174,55);ctx.lineTo(215,66);ctx.lineTo(211,164);
    ctx.quadraticCurveTo(209,200,134,227);ctx.quadraticCurveTo(59,200,59,164);
    ctx.closePath();ctx.fill();
    ctx.fillStyle='#23393a'; ctx.font='bold 75px sans-serif';ctx.fillText('101',134,168);
    ctx.fillStyle='#fff8e7';ctx.font='bold 44px sans-serif';ctx.fillText(city==='Marin'?'NORTH':'SOUTH',440,96);
    ctx.font='bold 76px sans-serif';ctx.fillText(city,435,193,360);
    ctx.beginPath();ctx.moveTo(684,209);ctx.lineTo(684,84);ctx.moveTo(643,125);
    ctx.lineTo(684,80);ctx.lineTo(725,125);ctx.lineWidth=14;ctx.stroke();
  });
}

function gantry(root,s,signal,north,south) {
  const f=new Form(),trim=new Form(),displays=[],{orange,red,dark}=paint;
  const group=new THREE.Group();
  group.position.copy(at(s,0));
  group.rotation.y=-Math.atan(roadDX(s));
  group.name='Golden Gate / indication gantry';
  root.add(group);
  const beams=new THREE.MeshLambertMaterial({vertexColors:true});
  for(const side of [-1,1]) {
    const x=side*10.24;
    f.box(x,.79,0,.89,1.92,1.38,0xc4b69f,.39,.98);
    f.box(x,1.81,0,.94,.14,1.42,0xedd6b4,.63,.96);
    for(const dz of [-.42,.42]) {
      f.rod(V(x,1.78,dz),V(x,8.23,dz),.184,red,10,.61,1,true);
      trim.rod(V(x,1.88,dz),V(x,2.13,dz),.258,dark,10,.52,.83,true);
      trim.rod(V(x,8.11,dz),V(x,8.23,dz),.208,orange,10,.72,1,true);
      f.rod(V(10.3,6.99+.425*side,dz),V(-10.3,6.99+.425*side,dz),.129,orange,8);
    }
    f.beam(V(x,5.26,0),V(x-side*1.42,6.61,0),.13,.16,red,.89,.65);
    for(let k=0;k<19;k++) {
      const a=k%2?.42:-.42;
      trim.beam(V(k*1.08-10.25,6.99+a,.42*side),V(k*1.08-9.17,6.99-a,.42*side),.108,.106,red);
    }
  }
  f.box(-4.575,7.34,0,7.28,3.92,1.12,0x344047,.76,.94);
  f.box(-4.575,9.33,0,7.47,.11,1.51,0x48575c);
  f.box(4.55,7.46,0,8.14,3.16,1.1,dark,.72,.94);
  for(const face of [-1,1]) {
    // Cabinet latches, status light and visor give the DOT display depth.
    for(const k of [-1,1]) {
      const x=-4.575+3.553*k;
      for(const y of [5.74,6.77,7.88,8.91]) {
        trim.rod(V(x,y,face*.556),V(x,y,face*.588),.044,0x9ba2a0,6,.6,.92,true);
      }
      if(face>0)trim.box(x,9.34,0,.187,.118,1.53,0x27313b,.78,.94);
    }
    trim.box(-4.575,5.475,face*.567,1.08,.058,.046,0x88939b);
    const angle=face===1?0:Math.PI;
    const led=screen(group,V(-4.575,7.34,face*.572),6.94,3.56,signal,angle,'lane count');
    const route=screen(group,V(4.55,7.46,face*.562),8.02,3.03,face===1?north:south,angle,'direction sign');
    displays.push({face,led,route});
  }
  const frame=f.indices.length;
  f.append(trim);
  const steel=f.emit(group,beams,'gantry steel',true);
  const normal=V(0,0,1).applyQuaternion(group.quaternion);
  const origin=normal.dot(group.position);
  return {
    finishSign:group.localToWorld(V(-4.575,7.34,.572)),
    update(eye,zoom) {
      // A cropped lens still needs the cabinet details at a distance.
      const distance=eye?group.position.distanceTo(eye)/zoom:0;
      steel.geometry.setDrawRange(0,distance<232?steel.geometry.index.count:frame);
      const offset=eye?normal.dot(eye)-origin:0;
      for(const {face,led,route} of displays)
        led.visible=route.visible=!eye||(distance<1250&&face*offset>.56);
    }
  };
}

// The small one-line signs face incoming traffic at opposite ends. The tall
// two-line board at the finish is visible from both sides of the gantry.
function approachBoard(root,s,side,deck,display) {
  const group=new THREE.Group(),f=new Form();
  const pole=0x842f25,brace=0xca482b,box=0x383f48;
  group.name='Golden Gate / '+(side>0?'northbound':'southbound')+' lane board';
  group.rotation.y=-Math.atan(roadDX(s));
  // Line up the displays with the adjacent lamp standards. Moving half a
  // bay forward would put a pole directly in front of the changing digit.
  const offset=roadEdge(s)+4.43;
  group.position.copy(at(s,side*offset));
  root.add(group);
  const stem=side*(13.53-offset);
  f.box(stem,-.16,0,.89,.83,1.19,brace,.61,.92);
  f.box(stem,.28,0,.82,.16,1.07,0xc69e7a,.69,.94);
  f.rod(V(stem,.32,0),V(stem,3.82,0),.185,pole,10,.54,.92,true);
  f.rod(V(stem,.32,0),V(stem,.67,0),.244,brace,10,.6,.9,true);
  for(const j of [-1,1]) {
    f.beam(V(stem,2.52,0),V(stem+j*1.22,3.64,0),.11,.14,brace);
    f.box(-side*3.62,4.21+j*.5,0,.28,.082,.148,pole,.61,.89);
    f.box(0,4.21+j*.49,-.369*side,6.8,.11,.12,pole,.56,.94);
    f.box(j*2.46,4.21,-.417*side,.109,1.57,.12,0x677073,.57,.91);
    f.box(j*1.54,4.21,-.377*side,.64,.56,.077,0x434e56,.62,.87);
    for(let k=-1;k<=1;k++)
      f.box(j*1.54,4.21+k*.11,-.421*side,.54,.047,.047,0x242d35,.85,.93);
  }
  f.box(0,4.21,0,7.07,1.71,.71,box,.68,.94);
  f.box(0,5.09,side*.086,7.18,.127,1.02,0x48535c,.82,.96);
  f.box(0,3.41,side*.361,6.87,.071,.094,0x252e36);
  f.emit(group,deck,'roadside sign cabinet',true);
  screen(group,V(0,4.21,side*.36),6.82,1.46,display,side>0?0:Math.PI,'approach lanes');
  return group;
}

function plaza(root,material) {
  const f=new Form(),trim=new Form(),z=-TOLL,y=roadY(TOLL);
  const canopy=new THREE.Group(),roof=new Form();
  canopy.name='Golden Gate / toll canopy';
  root.add(canopy);
  const {cream,stone,orange,red,dark}=paint;
  const windows=0x295061;
  const box=(x,h,p,w,t,d,c,a=.82,b=1)=>f.box(x,y+h,z+p,w,t,d,c,a,b);
  const detail=(x,h,p,w,t,d,c,a=.82,b=1)=>trim.box(x,y+h,z+p,w,t,d,c,a,b);
  const top=(x,h,p,w,t,d,c,a=.82,b=1)=>roof.box(x,y+h,z+p,w,t,d,c,a,b);
  const status=new Form(),fourthOpen=new Form(),fourthClosed=new Form();
  function sign(x,p,open,dir,changes=false,h=6.46) {
    top(x,h,p,3.55,.96,.23,0x27323c,.79,.98);
    top(x,h+.50,p,3.7,.075,.47,0x414147,.75,.87);
    const at=(dx,dy)=>V(x+dx,y+h+dy,z+p+dir*.146);
    if(open||changes) {
      const shape=changes?(open?fourthClosed:fourthOpen):status;
      shape.beam(at(0,.337),at(0,-.29),.137,.069,0x61ffc0);
      for(const q of [-1,1])shape.beam(at(q*.33,.035),at(0,-.297),.078,.13,0x61ffc0,1,1,.065);
    }
    if(!open||changes) {
      const shape=changes?(open?fourthOpen:fourthClosed):status;
      for(const q of [-1,1])shape.beam(at(q*.249,.273),at(-q*.249,-.273),.078,.13,0xf6512e,1,1,.05);
    }
    if(changes) {
      const rear=(dx,dy)=>V(x+dx,y+h+dy,z+p-dir*.146);
      for(const q of [-1,1])status.beam(rear(q*.249,.273),rear(-q*.249,-.273),.078,.13,0xf6512e,1,1,.05);
    }
  }
  // Keep reversible center lanes unobstructed for the wide transfer machine.
  top(0,5.95,0,66,.42,9.37,red,.63,.85);
  top(0,6.44,0,65.69,.78,9.14,orange,.7,.96);
  top(0,5.78,0,65.92,.14,9.51,dark,.6,.9);
  for(const dz of [-4.23,4.23]) top(0,5.59,dz,64.84,.35,.67,red,.55,.84);
  for(let j=-7;j<=7;j++) top(j*4.3,5.61,0,.262,.33,8.15,dark,.59,.86);
  top(0,6.97,0,66.4,.26,9.67,cream,.86,1);
  top(0,7.06,0,65.65,.22,8.86,0xb3a392);
  // Two low indicators share the reversible opening. Green follows the
  // open direction on each approach, leaving the other side a red cross.
  sign(-3.55,-4.74,false,-1,true,5.29);
  sign(1.525,4.74,true,1,true,5.29);
  for(let j=-7;j<=7;j++) {
    const x=j*4.3;
    top(x,7.18,0,.093,.071,8.69,cream,.73,.95);
    for(const dz of [-3.57,3.57]) {
      top(x,7.31,dz,1.66,.39,.81,0xb8aa9a,.59,.97);
      top(x,7.51,dz,1.71,.076,.881,cream,.73,.95);
      top(x,7.38,dz+Math.sign(dz)*.417,1.184,.154,.041,windows,.6,.88);
    }
  }
  for(const side of [-1,1]) {
    const x=8.60*side;
    box(x,2.77,0,.62,6.25,8.91,red,.55,.82);
    box(x,4.97,0,.91,1.57,9.22,dark,.82,.71);
    box(x,5.52,0,1.31,.83,9.36,orange,.8,.73);
    for(let j=0;j<6;j++) {
      const dx=(8.60+4.30*j)*side;
      const bottom=at(TOLL,dx).y-y;
      box(dx,bottom-.08,0,1.31,.69,17.6,stone,.36,.85);
      box(dx,bottom+.237,0,1.33,.128,17.65,cream,.54,.93);
      // Contact darkening on the narrow concrete top follows the bollards,
      // the reader cabinet and the base of the booth.
      const stops=[[0,.48],[2.06,.46],[2.66,.92],[5.11,.92],[5.88,.54],
        [6.42,.51],[6.86,.83],[7.43,.61],[7.92,.94],[8.82,.97]];
      for(const face of [-1,1]) {
        const v=(i,o)=>V(dx+face*i*.662,y+bottom+.308,z+face*o);
        for(let n=0;n<stops.length-1;n++) {
          const [a,ha]=stops[n],[b,hb]=stops[n+1];
          trim.quad(v(-1,a),v(-1,b),v(1,b),v(1,a),cream,ha,hb,hb,ha);
        }
      }
      box(dx,1.27,0,1.04,2.53,4.16,orange,.56,.95);
      box(dx,1.39,0,1.21,.137,4.38,cream,.63,.9);
      box(dx,2.15,0,1.09,1.39,4.26,windows,.63,1.05);
      box(dx,2.92,0,1.31,.26,4.59,cream,.54,.97);
      box(dx,4.31,0,.68,2.9,1.6,red,.89,.49);
      box(dx,4.86,0,.77,.17,1.69,orange,.61,.82);
      box(dx,5.36,0,1.16,.58,2.33,red,.74,.42);
      for(const sign of [-1,1]) {
        box(dx,1.98,sign*2.12,1.18,.106,.12,dark,.76,.94);
        for(const step of [-.52,.52])box(dx+step,2.21,sign*2.12,.12,1.48,.123,red,.82,.56);
        // Narrow strips of sky on the angled booth glass.
        const pane=(x,h)=>V(dx+sign*x,y+h,z+sign*2.134);
        trim.quad(pane(-.461,2.13),pane(.46,2.34),pane(.46,2.62),pane(-.461,2.41),
          0x517586,.61,.82,.93,.71);
        detail(dx,1.13,sign*2.088,.48,.211,.039,0xf3b96f,.74,.9);
        detail(dx,1.118,sign*2.113,.291,.051,.019,red);
        for(const k of [-1.26,0,1.26])
          detail(dx+.549*sign,2.11,k,.062,1.33,.069,red,.74,.58);
        detail(dx+.551*sign,2.53,0,.064,.051,4.29,0x719199,.71,.93);
        detail(dx+.545*sign,.674,0,.084,.105,4.21,red,.51,.74);
        detail(dx+.574*sign,1.137,0,.098,.394,.372,dark,.49,.76);
        detail(dx+.629*sign,1.14,0,.044,.203,.224,0xf2b865,.61,.88);
        detail(dx,4.77,sign*1.06,.62,.347,.64,red,.39,.84);
        const h=bottom+.76;
        const P=(y0,dz=7.42)=>V(dx,y+h+y0,z+dz*sign);
        f.rod(P(-.53),P(.56),.257,0xffb12f,10,.55,1,true);
        f.rod(P(.52),P(.66),.265,0x302f33,10,.61,.82,true);
        for(const k of [-.215,.197])f.rod(P(k),P(k+.172),.263,0x2a3243,10,.73,.97,true);
        box(dx,.742+bottom,sign*5.92,.724,.76,1.09,0x574746,.62,.89);
        box(dx,.881+bottom,sign*5.92,.749,.12,1.12,0xfbeac9,.66,.94);
      }
      if(j<5) {
        // West-side positions carry southbound lanes. Oncoming traffic sees
        // a red cross while the lane's own direction sees a down arrow.
        for(const dz of [-1,1]){
          const open=dz===side&&j<(side===1?2:3);
          sign(dx+2.15*side,dz*4.74,open,dz);
        }
      }
    }
  }
  const led=new THREE.MeshBasicMaterial({vertexColors:true});
  status.emit(canopy,led,'toll lane indicators',false,false);
  const arrow=fourthOpen.emit(canopy,led,'fourth southbound gate open',false,false);
  const cross=fourthClosed.emit(canopy,led,'fourth southbound gate closed',false,false);
  arrow.visible=false;
  const namePlate=panel(1536,128,(ctx,w,h)=>{
    ctx.fillStyle='#a63826';ctx.fillRect(0,0,w,h);
    ctx.font='bold 88px sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffedc5';
    ctx.fillText('GOLDEN GATE BRIDGE',w*.5,95,1140);
    for(const side of [-1,1])for(let j=-1;j<=1;j++) {
      ctx.fillRect(w*.5+side*579,h*.5+j*22,side*(124-28*Math.abs(j)),9);
    }
  });
  const gilding=new THREE.MeshLambertMaterial({map:namePlate,emissive:0x160801});
  for(const side of [-1,1])screen(canopy,V(0,y+6.34,z+side*4.798),15.18,1.13,gilding,side<0?Math.PI:0,'bridge name');
  for(const x of [-1.94,1.94]) {
    top(x,7.94,0,.49,1.96,.63,red);
  }
  roof.rod(V(0,y+9.23,z-1),V(0,y+9.23,z+1),2.17,red,32,.79,1,true);
  const clockMap=panel(384,384,(ctx,w,h)=>{
    ctx.translate(w*.5,h*.5);
    ctx.fillStyle='#fff3d5';
    ctx.beginPath();ctx.arc(0,0,186,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#9b4732';
    for(let j=0;j<12;j++) {
      ctx.fillRect(-7,-168,14,31);
      ctx.rotate(Math.PI/6);
    }
    ctx.fillStyle='#453934';
    ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.fill();
  });
  const dial=new THREE.MeshLambertMaterial({map:clockMap,alphaTest:.6});
  const hands=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
    new THREE.MeshLambertMaterial(),6);
  hands.name='Golden Gate / plaza clock hands';
  hands.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for(let j=0;j<6;j++)hands.setColorAt(j,new THREE.Color(j%3===2?0xbe482a:0x403336));
  const hand=new THREE.Matrix4(),center=V(0,0,0),scale=V(1,1,1);
  const rot=new THREE.Quaternion(),axisZ=V(0,0,1);
  canopy.add(hands);
  for(const side of [-1,1]) {
    screen(canopy,V(0,y+9.23,z+side*1.025),4.2,4.2,dial,side<0?Math.PI:0,'plaza clock');
  }
  plazaFrontages(f,trim);
  const closeCount=f.indices.length;
  distantPlaza(f);
  const booths=f.emit(root,material,'toll plaza',true);
  const body=booths.geometry;
  body.setDrawRange(0,closeCount);
  roof.emit(canopy,material,'plaza roof',true);
  const hardware=trim.emit(root,material,'toll details');
  return function updatePlaza(state,eye,zoom) {
    arrow.visible=!!state.flipped;
    cross.visible=!arrow.visible;
    canopy.visible=!state.cutaway;
    const range=eye?Math.hypot(eye.x,eye.y-y,eye.z-z):0;
    hardware.visible=range<181*zoom;
    if(range<375*zoom)body.setDrawRange(0,closeCount);
    else body.setDrawRange(closeCount,body.index.count-closeCount);
    const seconds=7*3600+(state.time||0)*(state.mode==='shift'?6.55:1);
    let j=0;
    for(const face of [-1,1]) {
      for(const [speed,length,width] of [[43200,1.19,.216],[3600,1.55,.141],[60,1.96,.047]]) {
        const angle=-face*seconds*Math.PI*2/speed,offset=length*.5-.153;
        rot.setFromAxisAngle(axisZ,angle);
        center.set(-offset*Math.sin(angle),y+9.23+offset*Math.cos(angle),z+face*(1.059+.042*(j%3)));
        hand.compose(center,rot,scale.set(width,length,.037));
        hands.setMatrixAt(j++,hand);
      }
    }
    hands.instanceMatrix.needsUpdate=true;
    if(!hands.boundingSphere)hands.boundingSphere=new THREE.Sphere(V(0,y+9.23,z),2.48);
  };
}

export function buildFacilities(root,material) {
  const updatePlaza=plaza(root,material);
  const updatePatio=buildPatio(root,material);
  const lanes=[null,null,null,lanetext(3),lanetext(4)];
  const signal=new THREE.MeshBasicMaterial({map:lanes[3],toneMapped:false});
  const routeMat=new THREE.MeshLambertMaterial({map:route('Marin')});
  const returnMat=new THREE.MeshLambertMaterial({map:route('San Francisco')});
  const finish=gantry(root,1802,signal,routeMat,returnMat);
  const short=[null,null,lanetext(2,true),lanetext(3,true),lanetext(4,true)];
  const nb=new THREE.MeshBasicMaterial({map:short[3],toneMapped:false});
  const sb=nb.clone();
  const approach=approachBoard(root,-45.5*640/21,1,material,nb);
  const viaduct=approachBoard(root,42.5*640/21,-1,material,sb);
  return {
    finishSign:finish.finishSign,
    update(state,eye,zoom=1) {
      finish.update(eye,zoom);
      updatePlaza(state,eye,zoom);
      updatePatio(eye,zoom);
      approach.visible=!eye||Math.abs(eye.z-approach.position.z)<634*zoom;
      viaduct.visible=!eye||Math.abs(eye.z-viaduct.position.z)<634*zoom;
      signal.map=lanes[state.flipped?4:3];
      nb.map=short[state.flipped?2:3];
      sb.map=short[state.flipped?4:3];
      // The amber bulbs catch in a short warm pulse when the lane opens.
      const flare=state.flipped?Math.exp(-3.7*(state.flipTime??state.finishTime??0)):0;
      signal.color.setRGB(1.04+flare*.58,1.01+flare*.32,1+flare*.06);
      nb.color.copy(signal.color);
      sb.color.copy(signal.color);
      return signal;
    }
  };
}
