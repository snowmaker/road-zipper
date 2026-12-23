// Wide, soft glints from the actual lane paint and cables on the exterior
// panes. Track a moving tangent plane in pavement coordinates. Reflection
// fades within a few car lengths, well before the bends leave this plane.
import {Matrix4,Vector2} from 'three';
import {roadX,roadY,roadDX,roadSlope,clamp} from './road.js';

export function paneFrame() {
    const frame=new Matrix4(),light=new Vector2();
    function update(q) {
        const s=q.s??0,x=roadX(s),dx=roadDX(s);
        const k=1/(1+dx*dx),a=Math.sqrt(k),g=roadSlope(s);
        const z=(s+x*dx)*k;
        // World position to lateral distance, height above the lane, station.
        frame.set(
            a,0,dx*a,(s*dx-x)*a,
            -g*dx*k,1,g*k,g*z-roadY(s),
            dx*k,0,-k,s-z,
            0,0,0,1
        );
        const sea=q.marine||0;
        light.set(clamp(((q.lamps||0)-(q.wet||0)-sea)/.65),sea);
    }
    return {uniforms:{uPaneFrame:{value:frame},uTwilight:{value:light}},update};
}

export const paneHeader=`
    uniform mat4 uPaneFrame;
    varying vec3 vPane;
`;
export const panePosition=`
    vPane=(uPaneFrame*modelMatrix*vec4(transformed,1.)).xyz;
`;
export const paneGlints=`
    uniform vec2 uTwilight;
    float shineLine(float d,float width,float blur) {
        float edge=1.-smoothstep(width-.39*blur,width+blur,abs(d));
        return edge*min(1.,1.41*width/blur);
    }
    vec3 deckGlint(vec3 shine,float eyeDistance) {
        vec3 r=mat3(uPaneFrame)*shine;
        float t=vPane.y/max(.049,-r.y);
        vec2 atRoad=vPane.xz+r.xz*t;
        // In the close portraits focus sits behind the pane. Spread the
        // reflected streaks so they cannot obscure the operator's eyes.
        float portrait=1.-smoothstep(2.6,7.,eyeDistance);
        float width=.021+.016*t+min(.29,.53*fwidth(atRoad.x))+.096*portrait;
        float weight=(1.-smoothstep(10.,22.,t))*(1.-smoothstep(8.4,9.9,abs(atRoad.x)));
        float blue=shineLine(atRoad.x-1.525,.084,width);
        float marks=shineLine(mod(atRoad.x+1.525,3.05)-1.525,.068,width)*
            shineLine(mod(atRoad.y+6.,12.)-6.,1.56,.39+2.2*width)*
            smoothstep(62.,106.,abs(atRoad.y+1510.));
        vec3 glint=(vec3(.083,.073,.057)*marks+vec3(.013,.042,.074)*blue)*weight;
        // Top tube of the handrail and the arch of the suspension cable.
        float side=sign(r.x),crossing=1./max(.026,abs(r.x));
        float gate=(9.86-side*vPane.x)*crossing;
        vec2 rail=vPane.yz+r.yz*gate;
        float span=smoothstep(-1420.,-1387.,rail.y)*(1.-smoothstep(1296.,1347.,rail.y));
        float tube=shineLine(rail.x-1.39,.13,.11+.019*gate)*span;
        float reach=(13.716-side*vPane.x)*crossing;
        vec2 steel=vPane.yz+r.yz*reach;
        float suspended=clamp(abs(steel.y)/640.,0.,1.);
        float loop=5.34+154.71*suspended*suspended;
        float cable=shineLine(steel.x-loop,.51,.081+.013*reach)*
            (1.-smoothstep(618.,640.,abs(steel.y)));
        float warm=(tube+cable)*(1.-smoothstep(29.,73.,gate));
        return (glint+vec3(.084,.022,.004)*warm)*(1.-.417*portrait);
    }
`;
export const windowGloss=`
    float slash=shine.y-.41*shine.x;
    float band=smoothstep(-.15,-.14,slash)-smoothstep(.015,.02,slash);
    float dusk=uTwilight.x,mist=uTwilight.y;
    vec3 tint=mix(vec3(.016,.021,.034),vec3(.134,.212,.303),sky);
    tint+=dusk*mix(vec3(.012,.002,-.005),vec3(.094,.011,-.078),sky);
    vec3 glint=deckGlint(shine,length(vViewPosition))*(1.-.67*mist-.51*film);
    outgoingLight=.42*outgoingLight+tint+glint+band*.032+film*.44*spark*spark;
    diffuseColor.a=clamp(diffuseColor.a+.28*grazing+.11*film*length(slope),0.,.92);
`;
