import * as T from 'three';

// Keep the hot glass and the surrounding haze on the same clock. Roof
// beacons have rotating reflectors. The light bar sweeps both ways from
// its middle, and the lower side markers flash in alternating pairs.
const optics=`
    uniform float uRun, uBeacon, uLamp, uBrake;
    vec3 filament(vec3 p, vec2 ray) {
        float side=sign(p.x*p.z);
        if(p.y>4.) {
            float phase=uRun*7.67+side*1.285;
            vec2 beam=vec2(sin(phase),cos(phase));
            float flash=pow(max(0.,dot(beam,ray)),7.);
            return uBeacon*vec3(1.,.36,.041)*(.59+flash*5.34);
        }
        if(p.y>3.3) {
            float reach=abs(p.x*sign(p.z)-.557);
            float travel=fract(uRun*1.16+.18);
            float beam=1.-smoothstep(.13,.52,abs(reach-travel*1.44+.26));
            return uBeacon*vec3(1.,.52,.081)*(.8+2.25*beam);
        }
        if(p.y>1.4) {
            float flash=smoothstep(-.22,.37,side*cos(uRun*7.67));
            return uBeacon*vec3(1.,.32,.029)*(.22+flash*3.14);
        }
        if(p.y>1.11) {
            return vec3(1.,.9,.65)*(.48+uLamp*(p.z<0.?3.5:1.07));
        }
        return p.z>0.?vec3(1.,.051,.014)*(uBrake*4.85+uLamp*.65):vec3(0.);
    }
`;
const lenses=`
    vec3 lensColor(vec3 p,vec3 tint) {
        if(p.y<1.4 && abs(p.z)<7.8) {
            if(abs(p.x)<1.77)return tint*1.97;
            float blink=smoothstep(-.22,.37,sign(p.x)*cos(uRun*7.67));
            return p.y>1.27?tint*(.56+1.7*blink*uBeacon):
                tint*(.74+.53*uLamp+uBrake*4.);
        }
        if(p.y>4.) {
            vec2 center=vec2(sign(p.x)*1.289,sign(p.z)*7.179);
            vec2 toRim=p.xz-center;
            vec2 ray=toRim/max(.0001,length(toRim));
            float ridge=.82+.18*sin(273.*p.y);
            float band=1.-smoothstep(.008,.06,abs(p.y-4.145));
            return tint*(.74*ridge)+filament(p,ray)*(.685+band)*ridge;
        }
        vec3 light=filament(p,vec2(0.));
        if(p.y>3.3) return tint*.32+light;
        if(p.y>1.4 || p.y<1.11) {
            vec2 d=p.y>1.4 ?
                vec2(abs(p.x)-1.486,p.y-1.654)/.073 :
                vec2(p.x-sign(p.z)*(p.x*p.z<0.?-1.476:.113),p.y-.981)/.087;
            float core=1.-smoothstep(.09,1.,dot(d,d));
            float glint=1.-smoothstep(.03,.183,length(d-vec2(-.24,.54)));
            return tint*(.37+core*.38)+light*(.54+core)+glint*.49;
        }
        return tint*.57+light;
    }
`;

// One batch of camera-facing quads. The housing and surrounding geometry
// still occlude them. No real point lights or extra full-screen passes.
function halos(parent,uniforms) {
    const points=[],normals=[],corners=[],sizes=[],indices=[];
    function quad(x,y,z,r) {
        const i=points.length/3;
        for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
            points.push(x,y,z);
            normals.push(0,0,Math.sign(z));
            corners.push(a,b);
            sizes.push(r);
        }
        indices.push(i,i+1,i+2,i,i+2,i+3);
    }
    for(const end of [-1,1]) for(const side of [-1,1]) {
        quad(side*1.289,4.145,end*7.179,.526);
        quad(side*1.486,1.654,end*8.006,.32);
        quad(end*(.557+side*.494),3.771,end*7.881,.35);
        const x=side<0?-1.476:.113;
        quad(end*x,1.227,end*7.992,.395);
        if(end===1)quad(x,.981,7.98,.339);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(corners,2));
    geo.setAttribute('radius',new T.Float32BufferAttribute(sizes,1));
    geo.setIndex(indices);
    const material=new T.ShaderMaterial({
        transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
        vertexShader:optics+`
            attribute float radius;
            varying vec2 vCorner;
            varying vec3 vLight;
            void main() {
                vec4 eye=modelViewMatrix*vec4(position,1.);
                vec3 observer=(vec4(-normalize(eye.xyz),0.)*modelViewMatrix).xyz;
                float facing=position.y>4.?1.:smoothstep(.13,.87,observer.z*sign(position.z));
                float d=length(eye.xyz);
                float near=smoothstep(.66,1.93,d)*(1.-smoothstep(32.,112.,d));
                vec2 dir=observer.xz/max(.001,length(observer.xz));
                vLight=filament(position,dir)*near*facing*(.29+.13*uLamp);
                vCorner=uv;
                eye.xy+=uv*radius*vec2(1.18,1.);
                eye.z+=position.y>4.?.126:.027;
                gl_Position=projectionMatrix*eye;
            }
        `,
        fragmentShader:`
            varying vec2 vCorner;
            varying vec3 vLight;
            void main() {
                float d=dot(vCorner,vCorner);
                float blur=(.48*exp(-3.84*d)+.52*exp(-12.7*d))*(1.-smoothstep(.65,1.,d));
                gl_FragColor=vec4(vLight*blur,1.);
                #include <colorspace_fragment>
            }
        `
    });
    const mesh=new T.Mesh(geo,material);
    mesh.name='Amber and work lamp glow';
    parent.add(mesh);
    return mesh;
}

export function truckLights(parent,lamps) {
    const uniforms={uRun:{value:0},uLamp:{value:0},uBrake:{value:0},uBeacon:{value:1}};
    const material=new T.MeshBasicMaterial({vertexColors:true});
    material.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,uniforms);
        shader.vertexShader='varying vec3 vLamp;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\nvLamp=position;'
        );
        shader.fragmentShader='varying vec3 vLamp;\n'+optics+lenses+shader.fragmentShader.replace(
            '#include <opaque_fragment>', 'outgoingLight=lensColor(vLamp,outgoingLight);\n#include <opaque_fragment>'
        );
    };
    lamps.mount(parent,material,'Work lights, LED arrows and rotating beacons',null,false);
    const halo=halos(parent,uniforms);
    return function update(state) {
        uniforms.uRun.value=state.time;
        uniforms.uLamp.value=state.lamps||0;
        uniforms.uBrake.value=state.result?1:(state.brake||0);
        uniforms.uBeacon.value=state.beacons?1:0;
        halo.visible=state.cam!=='cab' && state.cam!=='macro';
    };
}
