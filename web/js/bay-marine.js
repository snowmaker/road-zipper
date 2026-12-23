import * as THREE from 'three';
import { BayForms, TAU } from './bay-forms.js';
import { smooth } from './road.js';

export const ivory=0xfff2d4, enamel=0xf8f5e6, brass=0xe7b158, steel=0xc4d3d3;
export const seal=0x273646, rubber=0x30323d, rail=0x909ca1, teak=0xad6d48;
export const windowBlue=0x25576c, alert=0xf16429;
const v=new THREE.Vector3(), n=new THREE.Vector3(), tangent=new THREE.Vector3();
const rise=new THREE.Vector3(), tint=new THREE.Color();

// A single indexed mesh per vessel. A small extra vertex attribute marks
// cloth and the articulated parts of the skipper for the close model.
export class Vessel extends BayForms {
  constructor() {
    super();
    this.motion=[];
  }

  get vertex() { return this.xyz.length/3; }

  paint(p,normal,color,gain=1) {
    v.fromArray(p).applyMatrix4(this.frame);
    n.copy(normal).transformDirection(this.frame);
    tint.set(color);
    this.xyz.push(v.x,v.y,v.z);
    this.norm.push(n.x,n.y,n.z);
    this.rgb.push(tint.r*gain,tint.g*gain,tint.b*gain);
  }

  // A strip with smoothly changing normals for curved hulls and sails.
  // A closed ring runs clockwise with the same vertex order as loft().
  skin(color,lower,upper,closed=true,weight) {
    const count=lower.length,first=this.vertex;
    for(let j=0;j<count;j++) {
      const before=closed ? (j+count-1)%count : Math.max(0,j-1);
      const after=closed ? (j+1)%count : Math.min(count-1,j+1);
      rise.fromArray(upper[j]).sub(v.fromArray(lower[j]));
      for(const row of [lower,upper]) {
        tangent.fromArray(row[after]).sub(v.fromArray(row[before]));
        n.crossVectors(rise,tangent).normalize();
        this.paint(row[j],n,color,row[j][3]??1);
        if(weight) this.motion.push([this.vertex-1,...weight(j,row===upper)]);
      }
      if(j<count-1 || closed) {
        const a=first+2*j, b=first+2*after;
        this.indices.push(a,a+1,b+1,a,b+1,b);
      }
    }
  }

  // Round all four deck corners without rounding the flat window planes.
  plate(color,x,y,z,w,h,d,r,top=true,ao=.78,bottom=false) {
    const outline=(v,gain) => {
      const points=[];
      for(let j=0;j<4;j++) {
        const a=(j-2)*TAU/4, px=x+(j===1||j===2 ? 1:-1)*(w*.5-r), pz=z+(j<2 ? -1:1)*(d*.5-r);
        for(let i=0;i<=2;i++) {
          const t=a+i*TAU/8;
          points.push([px+r*Math.cos(t),v,pz+r*Math.sin(t),gain]);
        }
      }
      return points;
    };
    this.loft(color,outline(y,ao),outline(y+h,1),top,bottom);
  }

  // Circular rim in the local XY plane, at the origin.
  ring(color,radius,thickness,bands=false,count=16,steps=5) {
    const first=this.vertex;
    for(let i=0;i<count;i++) {
      const a=i*TAU/count, x=Math.cos(a), y=Math.sin(a);
      const paint=bands && i%(count/4)===0 ? ivory : color;
      for(let j=0;j<steps;j++) {
        const u=j*TAU/steps, w=Math.cos(u), z=Math.sin(u);
        this.paint([x*(radius+w*thickness),y*(radius+w*thickness),z*thickness],
          n.set(x*w,y*w,z),paint,.92+.14*w);
        const next=(i+1)%count, top=(j+1)%steps;
        const p=first+i*steps+j,q=first+next*steps+j;
        this.indices.push(p,q,first+next*steps+top,p,first+next*steps+top,first+i*steps+top);
      }
    }
  }

  // Attach a small flapping burgee to a fixed halyard.
  burgee(color,x,y,z,w,h) {
    const lower=[], upper=[];
    for(let i=0;i<=9;i++) {
      const u=i/9, wave=.076*w*Math.sin(8.1*u)*u;
      lower.push([x-w*u,y-h*(1-.51*u),z+wave,.79]);
      upper.push([x-w*u,y-.47*h*u,z+wave,1]);
    }
    this.skin(color,lower,upper,false,i=>[.61*w*i,i/9,0,0]);
  }

  // For rigid containers the same four channels hold a panel ID, UV
  // coordinates and a paint variation. The corrugations are subpixel on
  // distant ships, so they are filtered in the fragment shader.
  panel(color,points,type,mark) {
    const first=this.vertex;
    this.face(color,points);
    for(let i=0;i<4;i++) this.motion.push([first+i,-type,+(i>=2),+(i===1||i===2),mark]);
  }

  decal(start) {
    for(let i=start;i<this.vertex;i++) this.motion.push([i,-4,0,0,0]);
  }

  // Move the geometry generated since the marker as one rigid piece.
  articulate(start,hand=false) {
    for(let i=start;i<this.vertex;i++) this.motion.push([i,0,0,+hand,+!hand]);
  }

  geometry() {
    const g=super.geometry(), weights=new Float32Array(this.vertex*4);
    for(const [i,a,b,c,d] of this.motion) {
      weights[i*4]=a;
      weights[i*4+1]=b;
      weights[i*4+2]=c;
      weights[i*4+3]=d;
    }
    g.setAttribute('rigging',new THREE.BufferAttribute(weights,4));
    g.computeBoundingBox();
    return g;
  }

  // Common geometry precedes the two detail ranges. Share the immutable
  // vertex buffers between views, retaining a short index list for each.
  levels(distant,close) {
    const shared=this.indices.length;
    distant();
    const end=this.indices.length;
    close();
    const near=this.geometry(), base=new THREE.BufferGeometry();
    for(const [name,attr] of Object.entries(near.attributes)) base.setAttribute(name,attr);
    base.setIndex(this.indices.slice(0,end));
    near.setIndex(this.indices.slice(0,shared).concat(this.indices.slice(end)));
    base.boundingBox=near.boundingBox.clone();
    return {base,near};
  }
}

export function deckFinish() {
  const time={value:0}, pose={value:new THREE.Vector4(1,0,1,0)};
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  material.name='Marine enamel and canvas';
  material.onBeforeCompile=shader=>{
    shader.uniforms.bayTime=time;
    shader.uniforms.skipper=pose;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 rigging;
        varying vec4 shippingPanel;
        uniform float bayTime;
        uniform vec4 skipper;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        mat2 arm=mat2(skipper.x,skipper.y,-skipper.y,skipper.x);
        mat2 head=mat2(skipper.z,skipper.w,-skipper.w,skipper.z);
        shippingPanel=rigging;
        if (rigging.x>=0. && rigging.z>.5) objectNormal.xy=arm*objectNormal.xy;
        if (rigging.x>=0. && rigging.w>.5) objectNormal.xz=head*objectNormal.xz;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if(rigging.x>.0) {
          float phase=rigging.y*7.15-bayTime*5.3;
          transformed.z+=rigging.x*(.027*sin(phase)+.009*sin(phase*2.23));
        }
        if(rigging.x>=0. && rigging.z>.5) {
          vec2 pivot=vec2(-5.22,2.475);
          transformed.xy=pivot+arm*(transformed.xy-pivot);
        }
        if(rigging.x>=0. && rigging.w>.5) {
          vec2 pivot=vec2(-5.2,-.21);
          transformed.xz=pivot+head*(transformed.xz-pivot);
        }`)
      .replace('#include <project_vertex>',`#include <project_vertex>
        if (rigging.x<-.5) {
          // Prevent the paint and underlying steel from fighting for
          // the same depth sample at the skyline camera's distance.
          float z=gl_Position.w;
          gl_Position.z-=z*min(.00000026,.164/max(1.,z*z));
        }`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec4 shippingPanel;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(shippingPanel.x<-.5 && shippingPanel.x> -3.5) {
          vec2 uv=shippingPanel.yz;
          vec2 aa=max(fwidth(uv),vec2(.001));
          vec2 edge=min(uv,1.-uv);
          bool doors=shippingPanel.x< -1.5 && shippingPanel.x> -2.5;
          float ribs=doors?6.:20.;
          float detail=1.-smoothstep(.12,.72,aa.x*ribs);
          vec2 frame=smoothstep(vec2(.014,.043)-aa*.6,vec2(.014,.043)+aa*.6,edge);
          float full=frame.x*frame.y;
          float pattern=cos(6.283185*uv.x*ribs);
          float shadow=mix(.51+.36*uv.y,.94+detail*(.139*pattern),full);
          diffuseColor.rgb*=shadow;
          if(doors) {
            float bolt=abs(fract(uv.x*4.)-.5);
            float metal=(1.-smoothstep(.029,.076+aa.x*2.,bolt))*detail;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.61,.52),.84*metal*frame.y);
            diffuseColor.rgb*=.51+.49*smoothstep(0.,.02+aa.x,abs(uv.x-.5));
          } else if(shippingPanel.x> -1.5) {
            vec2 area=abs(uv-vec2(.147,.645))-vec2(.077,.172);
            vec2 decal=1.-smoothstep(-aa*.5,aa*.5,area);
            float letter=abs(uv.y-.635)+.95*abs(uv.x-.14);
            vec3 label=mix(vec3(.96,.64,.23),vec3(.95,.937,.79),step(.47,shippingPanel.w));
            label*=1.-detail*.42*(1.-smoothstep(.052,.073,letter));
            diffuseColor.rgb=mix(diffuseColor.rgb,label,.92*decal.x*decal.y);
          }
        }`)
      .replace('#include <opaque_fragment>',`
      float seaRim=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      outgoingLight+=vec3(.093,.079,.057)*seaRim*seaRim*seaRim;
      #include <opaque_fragment>`);
  };
  return {material,update(state) {
    time.value=state.time;
    const u=state.wave||0;
    const greet=smooth(.09,.29,u)*(1-smooth(.71,1,u));
    const angle=greet*(1.54+.28*Math.sin(36*u));
    const gaze=.26+.59*Math.sin(.66*state.time)+greet*.78;
    pose.value.set(Math.cos(angle),Math.sin(angle),Math.cos(gaze),Math.sin(gaze));
  }};
}
