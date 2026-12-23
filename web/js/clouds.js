import * as T from 'three';
import {touch} from './device.js';
import {seeded} from './road.js';

// Each formation was integrated through a lit density field in cloud-field.cpp.
// The first two channels store premultiplied scattering, B stores opacity.
export function clouds(scene, atmosphere) {
  // Each channel is field data. Preserve all three independently.
  const map=touch?new URL('../assets/cumulus-phone.webp',import.meta.url).href:
    new URL('../assets/cumulus.png',import.meta.url).href;
  const texture = new T.TextureLoader().load(map);
  const pos=[],uv=[],data=[],tri=[];
  const random=seeded(301);
  function cloud(angle,elevation,width,height,variant,opacity=1,speed=1) {
    const a=pos.length/3;
    const vx=variant%3,vy=3-Math.floor(variant/3);
    const flip=random()<.33;
    for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push((x-.5)*width,(y-.34)*height+elevation,0);
      uv.push((vx+(flip?1-x:x))/3,(vy+y)/4);
      data.push(angle,opacity,speed,flip?-1:1);
    }
    tri.push(a,a+1,a+2,a,a+2,a+3);
  }
  // Three winds aloft. Low banks mark the mouth of the bay, with larger
  // formations against open sky and high broken tufts over the headlands.
  for(let i=0;i<32;i++)cloud(i*.19635+random()*.11,.025+random()*.046,.165+random()*.26,.061+random()*.062,i%12,.39+random()*.3,.45);
  const fair=[
    [-1.48,.114,.447,.132,4],[-1.07,.162,.36,.153,6],[-.742,.091,.594,.192,8],
    [-.328,.152,.202,.084,3],[-.12,.085,.24,.079,2],[.324,.128,.53,.187,9],
    [.667,.11,.296,.089,10],[.966,.097,.417,.135,0],
    [1.446,.17,.518,.216,4],[1.977,.089,.38,.111,6],[2.314,.121,.344,.152,5],
    [2.697,.125,.433,.19,2],[3.151,.087,.338,.113,7],[3.64,.158,.612,.221,8],
    [4.22,.092,.454,.173,5],[4.496,.163,.246,.074,11],
  ];
  for(const p of fair)cloud(...p,.97);
  for(let i=0;i<10;i++)cloud((i+.36)*Math.PI*.2,.378+random()*.287,.28+random()*.65,.09+random()*.17,(i+6)%12,.82+random()*.15,1.42);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('bank',new T.Float32BufferAttribute(data,4));
  geo.setIndex(tri);
  const mat=new T.ShaderMaterial({
    uniforms:{...atmosphere,cloudData:{value:texture}},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float seconds;
      uniform vec3 sunDir;
      attribute vec4 bank;
      varying vec2 vP;
      varying vec4 vTint;
      void main(){
        float angle=bank.x+.00064*seconds*bank.z;
        vec3 right=vec3(cos(angle),0.,sin(angle));
        vec3 dir=vec3(right.z,position.y,-right.x)+right*position.x;
        vP=uv;
        vTint=vec4(bank.y,dot(right,sunDir)*bank.w,position.y,dot(normalize(dir),sunDir));
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*dir,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
      uniform sampler2D cloudData;
      uniform vec3 zenith,cloud,band,haze,sunColor;
      uniform float weather;
      varying vec2 vP;
      varying vec4 vTint;
      void main(){
        vec3 light=texture2D(cloudData,vP).rgb;
        float a=light.b;
        float l=mix(light.g,light.r,vTint.y*.48+.5)/max(.002,a);
        float scatter=clamp(.18+.85*l,0.,1.2);
        vec3 low=mix(zenith,band,.65)*vec3(.91,.72,.792);
        vec3 high=cloud*vec3(1.22,1.047,.99);
        vec3 sky=mix(low,high,scatter);
        sky=mix(sky,band,.24);
        sky+=(1.-a)*sunColor*.17+.25*sunColor*pow(max(vTint.w,0.),9.);
        sky=mix(sky,haze,weather*.56);
        float opacity=a*vTint.x*smoothstep(-.009,.052,vTint.z)*(1.-weather*.78);
        gl_FragColor=vec4(sky,opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Cloud streets';mesh.renderOrder=-100;
  mesh.frustumCulled=false;
  scene.add(mesh);
}
