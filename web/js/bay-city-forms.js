// Filter the repeating window bays to their average color as they recede.
// This keeps the skyline stable in the water and costs one mesh per district.
import * as THREE from 'three';
import { BayForms } from './bay-forms.js';

export const HOUSE=1,OFFICE=2,LIMESTONE=3,WAREHOUSE=4;
const spacing=[[0,0],[3.48,3.41],[4.36,4.46],[3.23,4.42],[6.11,5.43]];

export class Buildings extends BayForms {
  constructor() {
    super();
    this.walls=[];
  }

  facades(style,x=0,y=0,z=0,yaw=0) {
    const b=this.at(x,y,z,yaw);
    b.style=style;
    return b;
  }

  face(paint,points) {
    const start=this.xyz.length/3;
    super.face(paint,points);
    const end=this.xyz.length/3;
    if(this.style && end>start && Math.abs(this.norm[3*start+1])<.51) {
      this.walls.push([start,end,this.style]);
    }
  }

  geometry() {
    const geo=super.geometry();
    const uv=new Float32Array(geo.attributes.position.count*4);
    for(const [start,end,style] of this.walls) {
      const nx=this.norm[3*start],nz=this.norm[3*start+2];
      const lateral=i=>-nz*this.xyz[3*i]+nx*this.xyz[3*i+2];
      let low=Infinity,high=-Infinity,top=-Infinity,bottom=Infinity;
      for(let i=start;i<end;i++) {
        const u=lateral(i),v=this.xyz[3*i+1];
        low=Math.min(low,u);high=Math.max(high,u);
        top=Math.max(top,v);bottom=Math.min(bottom,v);
      }
      if(high-low<1.98 || top-bottom<2.6)continue;
      const [width,height]=spacing[style];
      const cols=Math.max(1,Math.round((high-low)/width));
      const scale=cols/(high-low);
      const shade=Math.sin(.116*low+.291*top+.059*high);
      for(let i=start;i<end;i++) {
        uv[4*i]=(lateral(i)-low)*scale;
        uv[4*i+1]=(top-this.xyz[3*i+1])/height;
        uv[4*i+2]=style;
        uv[4*i+3]=shade;
      }
    }
    geo.setAttribute('bayWall',new THREE.BufferAttribute(uv,4));
    return geo;
  }

  mesh(group,name) {
    const mesh=super.mesh(group,name);
    mesh.material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>',`#include <common>
          attribute vec4 bayWall;
          varying vec4 wall;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          wall=bayWall;`);
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>',`#include <common>
          varying vec4 wall;`)
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec2 aa=max(fwidth(wall.xy),vec2(.0003));
          if(wall.z>.5) {
            bool house=wall.z<1.5;
            bool glass=wall.z>1.5&&wall.z<2.5;
            bool limestone=wall.z>2.5&&wall.z<3.5;
            vec2 cell=abs(fract(wall.xy)-.5);
            vec2 pane=house?vec2(.211,.262):glass?vec2(.437,.351):
              limestone?vec2(.262,.187):vec2(.381,.156);
            vec2 edge=1.-smoothstep(pane-.57*aa,pane+.57*aa,cell);
            vec2 fade=smoothstep(vec2(.36),vec2(.97),aa);
            vec2 filtered=mix(edge,2.*pane,fade);
            float windowArea=filtered.x*filtered.y;
            float vertical=sin(1.454*floor(wall.x)+wall.w);
            float level=sin(1.8*floor(wall.y));
            float pattern=1.+.22*vertical*(1.-fade.x)+.12*level*(1.-fade.y);
            float reflection=.5+.5*cos(.33*wall.x+.71*wall.w+.094*wall.y);
            vec3 color=diffuseColor.rgb;
            if(glass) {
              vec3 sky=mix(vec3(.048,.108,.195),vec3(.238,.361,.531),reflection);
              sky*=.84+.2*wall.w;
              color=mix(color,sky*pattern,.68*windowArea);
              color*=.78+.24*filtered.y;
            } else {
              vec3 paneColor=mix(vec3(.039,.068,.092),vec3(.127,.228,.285),reflection);
              color=mix(color,paneColor*pattern,.87*windowArea);
              float band=1.-smoothstep(.07,.14+aa.y,wall.y);
              color*=1.-.12*band*(1.-fade.y);
              if(house)color*=.95+.08*filtered.y;
            }
            diffuseColor.rgb=color;
          }`);
    };
    return mesh;
  }
}
