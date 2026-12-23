// A tiny baked shadow atlas for the overlooks, far outside the truck's
// moving shadow map. Red stores diffuse occlusion, green and blue store
// sunny and evening light. The alpha channel is fine paving grain.
import * as THREE from 'three';
import { seeded, smooth } from './road.js';
import { BayForms } from './bay-forms.js';

// Ground displacement per meter above the pavement, from the two sun rigs.
export const BAY_SUN = [-.85/.61,-.165/.61], BAY_GOLD = [.78/.31,.47/.31];

export class Pavement extends BayForms {
  constructor(x, z, span, sunlight, size=512) {
    super();
    this.sunlight = sunlight;
    this.left = x;
    this.north = z;
    this.size = size;
    this.scale = size / span;
    this.pixels = new Uint8Array(size * size * 4);
    const rand = seeded(1957);
    for (let n=3; n<this.pixels.length; n+=4) this.pixels[n] = 255*rand();
  }

  // Project an oriented box down onto the asphalt. The footprint swept out
  // by the sun is a convex hexagon, bounded by three pairs of parallel edges.
  shadow(x, z, width, depth, height, contact = .54, blur = .45, bottom = 0) {
    const m = this.frame.elements;
    const ux = m[0], uz = m[2], vx = m[8], vz = m[10];
    const s = this.scale;
    const originX = (x*ux + z*vx + m[12] - this.left)*s;
    const originZ = (x*uz + z*vz + m[14] - this.north)*s;
    const w = width*.5*s, d = depth*.5*s;
    const pixels = this.pixels;
    const size = this.size;
    function sweep(layer, dx, dz, penumbra, strength) {
      if (!strength) return;
      const x = originX+dx*.5*(height+bottom)*s, z = originZ+dz*.5*(height+bottom)*s;
      dx *= .5*(height-bottom)*s;
      dz *= .5*(height-bottom)*s;
      const soft = Math.max(1.25, penumbra*s);
      const dist = Math.hypot(dx,dz);
      const nx = dist ? dz/dist : ux, nz = dist ? -dx/dist : uz;
      const l = w+Math.abs(dx*ux+dz*uz);
      const r = d+Math.abs(dx*vx+dz*vz);
      const k = w*Math.abs(ux*nx+uz*nz) + d*Math.abs(vx*nx+vz*nz);
      const rx = w*Math.abs(ux)+d*Math.abs(vx)+Math.abs(dx)+soft;
      const rz = w*Math.abs(uz)+d*Math.abs(vz)+Math.abs(dz)+soft;
      const startX = Math.max(0, Math.floor(x-rx)), endX = Math.min(size,x+rx);
      const startZ = Math.max(0, Math.floor(z-rz)), endZ = Math.min(size,z+rz);
      for (let j=startZ; j<endZ; j++) {
        const b = j+.5-z;
        for (let i=startX; i<endX; i++) {
          const a = i+.5-x;
          const edge = Math.max(Math.abs(ux*a+uz*b)-l, Math.abs(vx*a+vz*b)-r, Math.abs(nx*a+nz*b)-k);
          const value = strength * 255 * smooth(soft,-soft,edge);
          const slot = (j*size+i)*4+layer;
          if (value > pixels[slot]) pixels[slot] = value;
        }
      }
    }
    sweep(0,0,0,blur,contact);
    if (height <= 0) return;
    sweep(1,...BAY_SUN,.1+.05*height,.95);
    sweep(2,...BAY_GOLD,.12+.1*height,.91);
  }

  mesh(group, name) {
    const {size,sunlight}=this;
    const map = new THREE.DataTexture(this.pixels,size,size);
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 4;
    map.needsUpdate = true;
    const material = new THREE.MeshLambertMaterial({vertexColors:true,map});
    const mesh = super.mesh(group,name,false,false,material);
    const uv = new Float32Array(this.xyz.length/3*2);
    for (let i=0; i<this.xyz.length/3; i++) {
      uv[i*2] = (this.xyz[i*3]-this.left)*this.scale/size;
      uv[i*2+1] = (this.xyz[i*3+2]-this.north)*this.scale/size;
    }
    mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    material.onBeforeCompile = shader => {
      shader.uniforms.baySun = sunlight;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec2 baySun;')
        .replace('#include <map_fragment>', `
          vec4 ground = texture2D(map, vMapUv);
          float shade = dot(ground.gb,baySun);
          diffuseColor.rgb *= (1. - .81 * ground.r) * (.904 + .19 * ground.a)
             * mix(vec3(1.), vec3(.425,.502,.62), shade);
        `);
    };
    return mesh;
  }
}

// Simplified parked cars for the two overlooks. The short bevels on the
// fenders and tinted windscreens are visible even from the overhead camera.
export function parked(b, color, pavement, style = color % 3) {
  const lift = style === 2 ? .18 : 0, rear = style ? -1.84 : -1.42;
  const sill = .91 + lift, roof = 1.47 + lift;
  const tire = 0x302d32, window = 0x34505a;
  const outline = (y,w,l,b,gain=1) => [
    [-w+b,y,-l,gain],[w-b,y,-l,gain],[w,y,-l+b,gain],[w,y,l-b,gain],
    [w-b,y,l,gain],[-w+b,y,l,gain],[-w,y,l-b,gain],[-w,y,-l+b,gain]
  ];
  const base = outline(.32,.858,2,.19,.57), shoulder = outline(sill-.13,.94,2.09,.18);
  b.loft(color,base,shoulder,false);
  b.loft(color,shoulder,outline(sill,.889,2.01,.19));
  b.box(tire,0,.172,0,1.63,.27,3.82,false);
  const cabin = (y,w,back,front,gain) =>
    [[-w,y,back,gain],[w,y,back,gain],[w,y,front,gain],[-w,y,front,gain]];
  b.loft(window,cabin(sill-.016,.86,rear,1.16,.59),cabin(roof,.73,rear+.22,.52,1.53),color);
  b.loft(color,cabin(roof-.06,.758,rear+.179,.64,.8),cabin(roof+.06,.703,rear+.27,.49,1));
  for (const s of [-1,1]) {
    const u = .569*s;
    b.face(0xffefbb,[[u-.19,.573+lift,2.102],[u+.19,.573+lift,2.102],
      [u+.19,.75+lift,2.102],[u-.19,.75+lift,2.102]]);
    b.face(0xe45242,[[u+.17,.561+lift,-2.105],[u-.17,.561+lift,-2.105],
      [u-.17,.782+lift,-2.105],[u+.17,.782+lift,-2.105]]);
    const bar = [[s*.882,sill,-.33],[s*.749,roof,-.33],[s*.749,roof,-.22],[s*.882,sill,-.22]];
    b.face(color,s > 0 ? bar : bar.reverse());
    for (const z of [-1.29,1.31]) {
      const r = .33+lift*.26;
      for (const k of [1,.58]) {
        const wheel = [];
        for (let i=0; i<8; i++) {
          const a=i*Math.PI/4;
          wheel.push([s*(.968-.016*k),r+r*k*Math.cos(a),z+r*k*Math.sin(a)]);
        }
        b.face(k===1?tire:0xb9bab4,s>0 ? wheel : wheel.reverse());
      }
    }
  }
  pavement?.shadow(0,0,1.88,4.14,roof,.85,.57);
}
