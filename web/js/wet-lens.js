import {wipeTrack,rake} from './truck-rain.js';

// Water on the outside of the lens bends the rays through the resolved
// scene. In the cab, intersect the actual sloped window in truck space.
// The wiper, the small beads painted on the glass and the refractive drops
// share the same linkage phase. A depth test keeps the instruments dry.
export const rainLens=`
  uniform mat4 eyeToCab;
  uniform vec3 lensWet; // falling time, amount on the lens, wiper phase (-1 outside)
  ${wipeTrack}
  vec3 dropSeed(vec2 cell){
    vec3 r=fract(cell.xyx*vec3(.0971,.1031,.1099));
    r+=dot(r,r.yzx+31.13);
    return fract((r.xxy+r.yzz)*r.zyx);
  }
  vec4 beadField(vec2 grid,float rate,float water){
    vec2 cell=floor(grid);
    vec3 rand=dropSeed(cell);
    float life=fract(rate*(.26+.39*rand.x)+rand.z*14.);
    float fall=smoothstep(.30+.26*rand.x,.99,life);
    vec2 center=vec2(.22+.56*rand.y,.51+.23*rand.x-.44*fall);
    vec2 d=fract(grid)-center;
    d.x+=.018*sin(17.2*d.y+rand.x*11.)*fall;
    float sweep=smoothstep(.0,.11,life)*(1.-smoothstep(.76,.995,life));
    float radius=(.057+.137*rand.z*rand.z)*(.36+.64*sweep);
    float alive=smoothstep(rand.x*.69-.04,rand.x*.69+.24,water)*sweep;
    vec2 n=d*vec2(1.,.88-.13*fall)/radius;
    float pearl=1.-smoothstep(.63,1.16,dot(n,n));
    float trail=(1.-smoothstep(.003,.032,abs(d.x)))*smoothstep(.03,.12,d.y)
                *(1.-smoothstep(.13,.51,d.y))*fall;
    return vec4(n,pearl*alive,trail*alive);
  }
  vec3 wetCamera(vec3 rgb,vec3 bloom){
    vec2 pane;
    float damp=lensWet.y;
    float aspect=plane.x/plane.y;
    if(lensWet.z>=0.){
      vec3 ray=mat3(eyeToCab)*vec3((vUv*2.-1.)*plane,-1.);
      vec3 eye=eyeToCab[3].xyz;
      vec3 normal=vec3(0.,-${Math.sin(rake)},sign(eye.z)*${Math.cos(rake)});
      float approach=dot(normal,ray);
      if(approach<=.001)return rgb;
      float reach=(${7.703*Math.cos(rake)-2.543*Math.sin(rake)+.037}-dot(normal,eye))/approach;
      if(reach<=0.||reach>eyeDepth(vUv)+.015)return rgb;
      vec3 point=eye+ray*reach;
      pane=vec2(point.x*sign(eye.z),paneY(point.y));
      float frame=min(abs(pane.x-.543)-.72,abs(pane.x+.861)-.364);
      if(frame>0.||abs(pane.y-.028)>.70)return rgb;
      damp*=track(pane,lensWet.z).x;
      pane*=.58;
    }else{
      pane=(vUv-.5)*vec2(aspect,1.);
      damp*=.63+.37*smoothstep(.07,.43,length(pane));
    }
    vec4 a=beadField(pane*11.7+7.3,lensWet.x,damp);
    vec4 b=beadField(pane*24.6-1.1,lensWet.x*1.25,damp);
    vec4 bead=a.z>b.z?a:b;
    vec2 ratio=vec2(1./aspect,1.);
    if(bead.z>.002){
      vec2 n=bead.xy;
      vec2 ray=ratio*(vec2(n.x,-n.y)*.028+vec2(.0,.005));
      vec3 refracted=texture2D(picture,vUv-ray).rgb;
      float rim=smoothstep(.32,.92,dot(n,n));
      float fleck=1.-smoothstep(.08,.44,length(n-vec2(-.24,.47)));
      float shine=smoothstep(.16,.91,-n.y);
      refracted*=.77-rim*.5;
      refracted+=vec3(.75,.897,1.)*(.045+.61*fleck+.26*shine);
      rgb=mix(rgb,refracted,.77*bead.z);
    }
    rgb+=vec3(.139,.164,.19)*(a.w+.55*b.w);
    return rgb+.11*damp*bloom;
  }
`;
