import * as T from 'three';
import {clouds} from './clouds.js';
import {createSea} from './sea.js';
import {seeded, mix, smooth, roadX} from './road.js';

const profiles = {
  sunny: {zenith:0x47b2e0, band:0xffe7c8, cloud:0xfff0d5, fog:0xeee1d6, fogD:.000179, sun:0xffdcaa, intensity:3.09, sky:0xcce1ff, ground:0xffc8a6, fill:1.57, dir:[.85,.61,.165], water:0x118f92, lamps:0},
  golden:{zenith:0x778cc0, band:0xffb675, cloud:0xffd9a0, fog:0xffcc9f, fogD:.00057, sun:0xffae62, intensity:3.55, sky:0xb1c6ed, ground:0xed9991, fill:1.52, dir:[-.78,.31,-.47], water:0x386987, lamps:.65},
  fog:   {zenith:0x699cbd, band:0xe5e5df, cloud:0xffffff, fog:0xc2cfd4, fogD:.00084, sun:0xffe6c7, intensity:1.22, sky:0xd2dff7, ground:0xe3ac95, fill:1.94, dir:[.8,.45,-.31], water:0x5c8b99, lamps:1},
  rain:  {zenith:0x374969, band:0x8a9fb0, cloud:0xb9c4d0, fog:0x879eb4, fogD:.002, sun:0xffe0c7, intensity:.52, sky:0xa4c8f3, ground:0x9b776f, fill:1.86, dir:[.39,.52,.8], water:0x244365, lamps:1}
};
function noiseMap() {
  const side=256, data=new Uint8Array(side*side*4), rand=seeded(9941);
  for(let i=0;i<data.length;i++) data[i]=rand()*256;
  const tex=new T.DataTexture(data,side,side);
  tex.magFilter=T.LinearFilter; tex.minFilter=T.LinearMipMapLinearFilter;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.needsUpdate=true; return tex;
}

export function createAtmosphere(scene,renderer) {
  const hemi=new T.HemisphereLight(0xd4efff,0xf6b990,1.8);
  const sun=new T.DirectionalLight(0xffe1b9,2.6);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-30,right:30,bottom:-30,top:30,near:4,far:330});
  sun.shadow.normalBias=.022;
  sun.shadow.bias=-.00009;
  sun.shadow.radius=2;
  const rim=new T.DirectionalLight(0xffebd1,.76);
  rim.position.set(-.48,.55,-.93);
  scene.add(sun,sun.target,hemi,rim);
  scene.fog=new T.FogExp2(0xf1e3cc,.00043);
  const u={
    seconds:{value:0},sunDir:{value:new T.Vector3()}, weather:{value:0}, noiseMap:{value:noiseMap()},
    zenith:{value:new T.Color()},band:{value:new T.Color()},haze:{value:new T.Color()},cloud:{value:new T.Color()},sea:{value:new T.Color()},
    density:{value:.00043},sunColor:{value:new T.Color()},
  };
  const shared=`
    uniform vec3 sunDir,zenith,band,haze,cloud,sea,sunColor;
    uniform float seconds,weather,density;
    uniform sampler2D noiseMap;
    varying vec3 world;
    float n(vec2 p){return texture2D(noiseMap,p*(1./256.)).r;}
    float field(vec2 p){return .54*n(p)+.27*n(p*2.1)+.13*n(p*4.)+.06*n(p*8.3);}
  `;
  const sky = new T.Mesh(new T.SphereGeometry(7100,40,22),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, uniforms:u,
    vertexShader:`varying vec3 world;
      void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:shared+`
      void main(){
        vec3 d=normalize(world);
        float h=clamp(d.y,0.,1.);
        float light=max(0.,dot(d,sunDir));
        vec3 sky=mix(band,zenith,1.-exp(-7.87*h));
        vec2 uv=d.xz/(h+.025)*.95+vec2(.009*seconds,0.);
        float mass=field(uv);
        float cover=smoothstep(.48,.75,mass+weather*.12)*smoothstep(.04,.16,h)*(.092+weather*.69);
        vec3 cotton=mix(cloud*vec3(.71,.75,.84),cloud,smoothstep(.57,.77,mass));
        sky=mix(sky,cotton,cover*.96);
        sky+=sunColor*(pow(light,12.)*.21+pow(light,230.)*.35+smoothstep(.9994,.99965,light)*2.)*(1.-weather*.96);
        sky=mix(haze,sky,smoothstep(-.038,.045+weather*.29,d.y));
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=-200;
  sky.frustumCulled=false;
  scene.add(sky);
  clouds(scene,u);
  const sea=createSea(scene,renderer,u,shared);
  let last=null,baseDensity=scene.fog.density;
  const dir=new T.Vector3(), tint=new T.Color();
  const fade=(color,value,t)=>color.lerp(tint.setHex(value),t);
  function update(q,dt,camera,truck,focus) {
    if(q.mobile&&sun.shadow.mapSize.x>1024){
      sun.shadow.map?.dispose();sun.shadow.map=null;
      sun.shadow.mapSize.set(1024,1024);
      Object.assign(sun.shadow.camera,{left:-23,right:23,bottom:-23,top:23});
      sun.shadow.camera.updateProjectionMatrix();
    }
    const p=profiles[q.weather]||profiles.sunny, f=last && dt ? 1-Math.exp(-dt*3.4) : 1;
    last=p;
    fade(hemi.color,p.sky,f); fade(hemi.groundColor,p.ground,f);
    hemi.intensity=mix(hemi.intensity,p.fill,f);
    fade(sun.color,p.sun,f);
    sun.intensity=mix(sun.intensity,p.intensity,f);
    const wet=q.weather==='rain'?1:0;
    u.weather.value=mix(u.weather.value, q.weather==='fog'? .34:wet,f);
    q.marine=mix(q.marine??+(q.weather==='fog'),+(q.weather==='fog'),f);
    q.wet=mix(q.wet,wet,f);
    q.rain=q.wet;
    q.lamps=mix(q.lamps,p.lamps,f);
    rim.intensity=.73*(1.-.86*u.weather.value);
    fade(scene.fog.color,p.fog,f);
    // The deck and the channel are inside the bank. An elevated camera
    // looking down from the towers sees its moving upper surface instead.
    const position=camera.position;
    const bank=(1-smooth(87,156,position.y))*(1-smooth(42,114,Math.abs(position.x-roadX(-position.z))));
    q.lowFog=q.marine*bank;
    q.squall=q.wet*bank;
    baseDensity=mix(baseDensity,p.fogD,f);
    scene.fog.density=mix(mix(baseDensity,.0107,q.squall),.0282,q.lowFog);
    u.seconds.value=q.time;
    u.density.value=scene.fog.density;
    u.haze.value.copy(scene.fog.color);
    u.sunColor.value.copy(sun.color);
    for(const name of ['band','cloud','zenith']) fade(u[name].value,p[name],f);
    fade(u.sea.value,p.water,f);
    u.sunDir.value.lerp(dir.fromArray(p.dir).normalize(),f).normalize();
    sun.target.position.copy(focus||truck.position);
    sun.position.copy(sun.target.position).addScaledVector(u.sunDir.value,180);
    sky.position.copy(camera.position);
  }
  return {update,sun,hemi,noise:u.noiseMap.value,reflect:sea.prepare};
}
