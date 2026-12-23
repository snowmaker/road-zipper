import * as T from 'three';

// The steel jacket folds over the two shoulders of the T. Two circular
// openings in the lid expose the denser, warmer concrete beneath it.
// Preserve smooth silhouettes at a distance with derivative-based filtering.
const surface=/*glsl*/`
  vec3 p = casing.xyz;
  vec3 b = abs(p);
  vec2 local = vec2(p.z,p.y + .52*p.x);
  vec2 grainUV = local+vec2(casing.w, .55*casing.w);
  float fleck = texture2D(aggregate,grainUV*2.22).b - .5;
  float brushed = texture2D(aggregate,grainUV*vec2(.095,1.73)).g - .5;
  float soft = texture2D(aggregate,grainUV*.084).r - .5;
  float inside = smoothstep(.80,.8117,p.y);
  vec3 edit = vec3(1.);
  float textureWeight = .099;
  if(inside > .0001){
    vec2 a = vec2(p.x,b.z-.239);
    float dist = length(a);
    float field = max(.00055,.75*fwidth(dist));
    float lip = 1.-smoothstep(.105-field,.105+field,dist);
    float stone = 1.-smoothstep(.097-field,.097+field,dist);
    float weld = 1.-smoothstep(.0011,.0011+max(.0045,fwidth(p.x)),b.x);
    float bright = 1.-smoothstep(.0016,.0016+max(.003,fwidth(p.x)),abs(p.x-.004));
    vec3 metal = vec3(1.-.36*weld+.13*bright);
    metal *= 1.-.32*exp(-65.*abs(.099-dist));
    metal = mix(metal,vec3(.35,.376,.412),lip);
    vec3 cement = vec3(1.03,.946,.826);
    cement *= .963+.196*fleck+.070*soft-.235*smoothstep(.084,.099,dist);
    edit=mix(edit,mix(metal,cement,stone),inside);
    textureWeight+=.133*stone;
  }
  // Countersunk holes and the short ribs on the low yellow reflector.
  float sideFace = smoothstep(.083,.105,b.x)*(1.-smoothstep(.481,.51,b.y));
  if(sideFace>.0001){
    float r = length(vec2(b.z-.403,b.y-.345));
    float aa = max(.001,.75*fwidth(r));
    float hole = 1.-smoothstep(.013-aa,.013+aa,r);
    float rim = 1.-smoothstep(.019-aa,.019+aa,r);
    edit *= 1.+.26*rim-.98*hole;
    float tape=smoothstep(.119,.129,b.y)*(1.-smoothstep(.271,.28,b.y));
    float rows=cos(b.y*448.)*(1.-smoothstep(.001,.011,fwidth(b.y)));
    edit *= 1.+tape*(.042*rows+.07*soft);
    edit *= 1.-.13*smoothstep(.394,.478,b.z);
  }
  edit *= 1. + textureWeight*fleck + .075*brushed + .088*soft;
  edit *= 1.-.122*(1.-smoothstep(0.,.104,p.y));
  // Subtle warm light bouncing from the yellow frame inside the machine.
  edit *= mix(vec3(1.),vec3(.645,.512,.41),beltShade);
  // One overhead strip for each group of three pairs of carriers.
  float lamp=mod(beltZ-.045+1.62642857,1.62642857)-.813214285;
  float radial=dot(vec2(p.x,lamp),vec2(p.x,lamp));
  float spot=exp(-radial*17.)*(1.-smoothstep(7.37,7.88,abs(beltZ)));
  edit += vec3(.76,.485,.21)*inspection*spot*inside;
  diffuseColor.rgb *= edit;
`;
export function galvanized(noise, inverse, lights) {
  const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.09});
  finish.onBeforeCompile=program=>{
    program.uniforms.inspection=lights;
    program.uniforms.aggregate={value:noise};
    program.uniforms.conveyor={value:inverse};
    program.vertexShader='uniform mat4 conveyor; varying vec4 casing; varying float beltShade; varying float beltZ;\n'+program.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      casing=vec4(position,instanceColor.x*31.2);
      vec3 localBelt=(conveyor*instanceMatrix*vec4(position,1.)).xyz;
      beltZ=localBelt.z;
      float under=1.-smoothstep(6.37,8.32,abs(localBelt.z));
      beltShade=under*(.57+.43*smoothstep(.39,.822,position.y))*(1.-smoothstep(.9,2.2,abs(localBelt.x)));
    `);
    program.fragmentShader='uniform float inspection; uniform sampler2D aggregate; varying vec4 casing; varying float beltShade; varying float beltZ;\n'+program.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+surface)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(.157,.091,.043)*spot*inside*inspection;
      `);
  };
  return finish;
}

// Project the diffuse contact of the steel foot onto the curved deck. Each
// instance follows its own recorded position after it leaves the machine.
export function footing(scene) {
  const geometry=new T.PlaneGeometry(.88,1.054).rotateX(-Math.PI/2);
  const finish=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 vPos;varying float power;
      void main(){
        vPos=uv*2.-1.;
        power=instanceColor.r;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 vPos; varying float power;
      void main(){
        float x=abs(vPos.x);
        float a=.24*(1.-smoothstep(.14,.99,x))+.40*(1.-smoothstep(.26,.53,x));
        gl_FragColor=vec4(.022,.015,.032,a*power*(1.-smoothstep(.89,1.,abs(vPos.y))));
        #include <colorspace_fragment>
      }`
  });
  const feet=new T.InstancedMesh(geometry,finish,116);
  feet.name='Median foot contact';
  feet.layers.set(1);
  feet.frustumCulled=false;feet.renderOrder=-2;
  const tint=new T.Color();
  feet.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(feet);
  return {
    set(j,matrix,lift) {
      feet.setMatrixAt(j,matrix);
      feet.setColorAt(j,tint.setScalar(.87-Math.min(.57,5.51*lift)));
    },
    flush(count){
      feet.count=count;
      feet.instanceMatrix.needsUpdate=feet.instanceColor.needsUpdate=true;
    }
  };
}
