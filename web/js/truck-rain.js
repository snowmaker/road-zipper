import * as T from 'three';

// Angles of the actual parallel wiper arm, shared with the linkage.
export const armLength=1.077, home=.707, arc=1.342, blade=1.117;
export const hingeX=.507, hingeY=-.801, rake=.136;

// Use the same linkage for the cab's rain shader and the exterior coating.
export const wipeTrack=`
    vec2 track(vec2 p,float phase) {
        float angle=asin(clamp((p.x-${hingeX})/${armLength},-1.,1.));
        float y=${hingeY}+${armLength}*cos(angle);
        float u=(${home}-angle)/${arc};
        float edge=max(max(-u,u-1.),abs(p.y-y)-${blade*.5});
        float wiped=1.-smoothstep(-.004,.006,edge);
        float crossTime=acos(clamp(1.-2.*u,-1.,1.))*.15915494;
        float age=min(fract(phase-crossTime),fract(phase+crossTime));
        return vec2(mix(1.,.93*smoothstep(.015,.51,age),wiped),
            (1.-smoothstep(.001,.012,abs(edge)))*.18);
    }
    float paneY(float y) {
        return (y-2.543+.037*sin(${rake}))/cos(${rake});
    }
`;

// Drops live in pane coordinates. The clear swath follows the actual blade
// tip and heel. Solving the crank angle backwards tells us how long each
// patch of glass has been accumulating rain since the last pass.
export function rainOnGlass(parent,geometry) {
    const uniforms={uWet:{value:0},uPhase:{value:0},uTime:{value:0}};
    const material=new T.ShaderMaterial({
        transparent:true,depthWrite:false,side:T.BackSide,uniforms,
        vertexShader:`
            varying vec3 vPane;
            void main() {
                float side=abs(normal.x);
                vPane=vec3(mix(position.x*sign(position.z),position.z,side),position.y,side);
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }
        `,
        fragmentShader:`
            varying vec3 vPane;
            uniform float uWet,uPhase,uTime;
            ${wipeTrack}
            vec3 seed(vec2 cell) {
                vec3 a=fract(cell.xyx*vec3(.1437,.1171,.1235));
                a+=dot(a,a.yzx+19.532);
                return fract((a.xxy+a.yzz)*a.zyx);
            }
            vec4 bead(vec2 q, float aa) {
                float d=dot(q,q);
                float rim=smoothstep(.086,.95,d);
                float tip=length(q-vec2(-.23,.49));
                float sun=1.-smoothstep(.08,.48+aa*.16,tip);
                float sky=smoothstep(.07,.87,-q.y);
                float alpha=(.12+rim*.26+sun*.47+sky*.29)*(1.-smoothstep(1.-aa,1.+aa,d));
                vec3 tint=mix(vec3(.014,.033,.064),vec3(1.21,1.36,1.49),sun+sky*.68);
                return vec4(tint,alpha);
            }
            vec4 beads(vec2 p,float wet) {
                vec2 g=p/.034;
                vec3 k=seed(floor(g)+5.17);
                float alive=fract(uTime*.33+k.y*11.);
                float amount=smoothstep(.0,.13,alive)*(1.-smoothstep(.84,1.,alive));
                float drift=.122*smoothstep(.67,1.,alive);
                vec2 delta=fract(g)-.5-(k.yz-.5)*vec2(.635,.50);
                delta.y=(delta.y+drift-.062)*.795;
                float r=.069+.144*k.z*k.z;
                vec4 a=bead(delta/r,.069/r);
                a.a*=amount*smoothstep(k.x-.06,k.x+.08,wet*.93);
                return a;
            }
            vec4 streams(vec2 p,float wet) {
                float lane=p.x/.089;
                float rate=seed(vec2(floor(lane),.43)).y;
                float slide=uTime*(.21+.61*rate);
                vec2 g=vec2(lane,p.y/.283+slide+.093*sin(slide*5.26));
                vec3 k=seed(floor(g)-7.31);
                vec2 d=fract(g)-vec2(.5,.22)-(k.xy-.5)*vec2(.59,.24);
                d.x+=.015*sin(16.*p.y+lane*2.21);
                float r=.047+.076*k.y;
                vec4 a=bead(d*vec2(1.,1.985)/r,.026/r);
                float trail=(1.-smoothstep(.009,.031,abs(d.x)))*smoothstep(.023,.06,d.y);
                a.a+=.33*trail*(1.-smoothstep(.07,.49,d.y));
                a.a*=smoothstep(.02,.15,wet)*smoothstep(k.z-.045,k.z+.1,wet*.745);
                return a;
            }
            void main() {
                vec2 p=vec2(vPane.x,vPane.y-2.543);
                float damp=1.,line=0.;
                if(vPane.z<.5) {
                    p.y=paneY(vPane.y);
                    vec2 smudge=track(p,uPhase);
                    damp=smudge.x;
                    line=smudge.y;
                }
                float wet=damp*uWet;
                vec4 a=beads(p,wet),b=streams(p,wet);
                vec4 pixel=mix(a,b,step(a.a,b.a));
                float haze=.028+line+.154*wet;
                float alpha=pixel.a*uWet;
                vec3 c=mix(vec3(.49,.643,.77),pixel.rgb,alpha/(alpha+haze));
                gl_FragColor=vec4(c,alpha+haze*uWet);
                #include <colorspace_fragment>
            }
        `
    });
    const pane=new T.Mesh(geometry,material);
    pane.name='Windscreen rain and wiper tracks';
    pane.visible=false;
    pane.renderOrder=1;
    parent.add(pane);
    const toCab=new T.Matrix4();
    return function update(state,phase,camera) {
        const wet=state.wet??(state.weather==='rain'?1:0);
        pane.visible=state.cam==='cab' && wet>.005;
        if(camera?.userData){
            camera.userData.windowPhase=pane.visible?phase:-1;
            if(pane.visible){
                parent.updateWorldMatrix(true,false);
                camera.userData.toCab=toCab.copy(parent.matrixWorld).invert().multiply(camera.matrixWorld);
            }
        }
        uniforms.uWet.value=wet;
        uniforms.uTime.value=state.time;
        uniforms.uPhase.value=phase;
    };
}
