import {DynamicDrawUsage} from 'three';
import {roadY,roadPoint,smooth} from '../road.js';
import {Form,point as V,steel} from './form.js';

const {red,dark,orange,lit,deep}=steel;
const sides=[-1,1],up=V(0,1,0);

// Flared sodium bowl, rolled lip, gasket and a shallow glass cover.
function bowl(f,glass,center,axis,detail=true) {
  const p=t=>center.clone().addScaledVector(axis,t);
  const profile=detail?[
    [-.209,.083,dark,.55],[-.165,.133,orange,.74],[-.139,.162,red,.78],
    [-.05,.237,orange,.86],[.061,.292,orange,.95],[.105,.294,lit,.89],
    [.112,.302,red,.63],[.155,.302,red,.93],[.169,.284,lit,.99],[.161,.262,deep,.74]
  ]:[
    [-.177,.107,red,.61],[.104,.292,orange,.96],[.155,.292,dark,.86]
  ];
  f.lathe(center,axis,profile,detail?14:8);
  f.rod(p(-.22),p(-.158),.108,red,7,.54,.78,true);
  glass.rod(p(.153),p(.197),.265,0xe5e9dc,detail?14:8,.71,.95,true,.22);
}

function standard(f,glass,station,side,offset,level) {
  const s=station+offset;
  const p=(h,x=0)=>roadPoint(s,side*13.18+x,h);
  const center=p(3.65),axis=V(center.x,level,-station).sub(center).normalize();
  f.rod(p(.19),p(3.034),.114,orange,8,.48,.91,false,.093);
  f.rod(p(.29),p(.5),.153,red,8,.43,.78,true,.146);
  // The curved yoke wraps either side of the lamp and pivots on two pins.
  f.lathe(p(2.94),up,[[0,.1,red],[.054,.113,orange],[.145,.113,orange],
    [.177,.105,red],[.197,.11,lit],[.233,.098,red]],8);
  for(const sign of sides) {
    f.tube([p(3.12,.041*sign),p(3.187,.082*sign),p(3.261,.177*sign),
      p(3.363,.251*sign),p(3.529,.311*sign),p(3.647,.322*sign)],.04,orange,6);
    f.rod(p(3.647,.222*sign),p(3.647,.365*sign),.063,dark,8,.61,.86,true);
    f.rod(p(3.647,.364*sign),p(3.647,.389*sign),.042,lit,6,.7,.93,true);
  }
  bowl(f,glass,center,axis);
}

// Each leg has six little amber globes over the narrow section of pavement.
function sconce(f,glass,foot,direction) {
  const p=(u,h)=>foot.clone().addScaledVector(direction,u).addScaledVector(up,h);
  f.prism(p(.069,.168),.261,.263,.261,red,.58,.91);
  f.beam(p(.09,.226),p(.392,.226),.098,.116,orange,.66,.87);
  f.rod(p(.39,.178),p(.39,.258),.139,red,8,.58,.91,true,.117);
  glass.rod(p(.39,-.164),p(.39,.173),.103,0xffdd94,8,.88,1);
  f.rod(p(.39,-.21),p(.39,-.158),.091,orange,8,.49,.91,true,.125);
}

function floodlights(station,housings,lenses,below,lowLenses) {
  const deck=roadY(station);
  for(const side of sides) {
    const wall=17.326*side;
    for(const dz of [-3,-1,1,3]) {
      sconce(housings,lenses,V(wall,deck+2.49,-station+dz),V(side,0,0));
    }
    for(const sign of sides) {
      sconce(housings,lenses,V(side*11.434,deck+2.49,-station+sign*5.329),V(0,0,sign));
      // The close pair aim high. The farther individual lights pick out
      // the stepped shoulders around the lowest horizontal portal.
      for(const [distance,level] of [[37.27,194],[38.12,154],[69.82,113]]) {
        standard(housings,lenses,station,side,sign*distance,level);
      }
      for(let i=0;i<3;i++) {
        const s=station+sign*(2+i)*640/84;
        const center=roadPoint(s,side*13.425,-8.45);
        const axis=V(center.x,16+11*i,-station).sub(center).normalize();
        const start=center.clone().addScaledVector(up,.67);
        below.beam(start,center,.181,.167,red,.57,.82);
        bowl(below,lowLenses,center,axis,false);
      }
    }
  }
}

// A broad wash on the fluted steel, baked once on the existing vertices.
// The shared material and draw calls stay unchanged as weather fades in.
function prepareWash(tower,station) {
  const {position,normal,color}=tower.geometry.attributes;
  color.setUsage(DynamicDrawUsage);
  const base=color.array.slice(),delta=new Uint8Array(base.length);
  const deck=roadY(station),plinth=station<0?12:7;
  for(let i=0;i<position.count;i++) {
    const y=position.getY(i);
    if(y<plinth+.4)continue;
    const axis=Math.abs(Math.abs(position.getX(i))-13.716);
    const facing=.38+.62*Math.abs(normal.getZ(i));
    const falloff=smooth(15,1,axis)*facing*(1-.6*Math.max(0,normal.getY(i)));
    const gain=falloff*(y<deck? .47+.47*smooth(plinth,deck,y) : 1-.63*smooth(108,223,y));
    const r=base[3*i],shade=.25+.75*r/255;
    delta[3*i]=Math.min(255-r,63*shade*gain);
    delta[3*i+1]=Math.min(255-base[3*i+1],22*shade*gain);
    delta[3*i+2]=Math.min(255-base[3*i+2],2*shade*gain);
  }
  let value=0;
  return brightness=>{
    const next=Math.round(brightness*72);
    if(next===value)return;
    value=next;
    for(let i=0;i<base.length;i++)color.array[i]=base[i]+Math.round(delta[i]*value/72);
    color.needsUpdate=true;
  };
}

export function towerLights(root,material,glass,tower,station) {
  const housings=new Form(),lenses=new Form(),below=new Form(),lowLenses=new Form();
  floodlights(station,housings,lenses,below,lowLenses);
  const upper=housings.emit(root,material,'tower floods '+station);
  const globes=lenses.emit(root,glass,'tower globes '+station);
  const lower=below.emit(root,material,'substructure floods '+station);
  const under=lowLenses.emit(root,glass,'substructure lenses '+station);
  const wash=prepareWash(tower,station);
  return function update(eye,s,brightness,zoom=1) {
    const d=Math.hypot(eye.x,eye.z+station,eye.y-64);
    upper.visible=globes.visible=d<245*zoom&&eye.y>33;
    upper.castShadow=Math.abs(station-s)<111;
    lower.visible=under.visible=d<260*zoom&&(eye.y<64||Math.abs(eye.x)>11);
    wash(brightness);
  };
}
