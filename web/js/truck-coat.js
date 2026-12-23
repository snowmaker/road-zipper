import * as T from 'three';
import {seeded, smooth} from './road.js';
import {wipeTrack} from './truck-rain.js';
import {paneFrame,paneHeader,panePosition,paneGlints,windowGloss} from './truck-glass.js';

// A small tile shared across all of the painted surfaces. RG carry the
// powder-coat tint and its vertical runoff. BA are short droplet slopes.
function coatTile() {
    const N=256,random=seeded(471038);
    const bytes=new Uint8Array(N*N*4);
    function field(w,h) {
        const data=Float32Array.from({length:w*h},()=>random()*2-1);
        return (x,y)=>{
            const X=x*w/N,Y=y*h/N;
            const i=Math.floor(X),j=Math.floor(Y);
            const u=smooth(0,1,X-i),v=smooth(0,1,Y-j);
            const next=(i+1)%w,lo=j*w,hi=((j+1)%h)*w;
            return (data[lo+i]*(1-u)+data[lo+next]*u)*(1-v)
                +(data[hi+i]*(1-u)+data[hi+next]*u)*v;
        };
    }
    const a=field(4,4),b=field(9,9),c=field(23,23),d=field(81,81);
    const streak=field(54,4),mist=field(102,11);
    for(let y=0;y<N;++y)for(let x=0;x<N;++x) {
        const i=4*(y*N+x);
        const noise=.39*a(x,y)+.327*b(x,y)+.193*c(x,y)+.09*d(x,y);
        bytes[i]=128+Math.round(126*noise);
        bytes[i+1]=127+Math.round(76*streak(x,y)+38*mist(x,y)+12*(random()-.5));
        bytes[i+2]=bytes[i+3]=128;
    }
    for(let i=0;i<574;++i) {
        const cx=random()*N,cy=random()*N;
        const rx=.74+2.65*random()**3,ry=rx*(1.08+1.51*random()**4);
        for(let x=Math.floor(cx-rx);x<=cx+rx;++x)for(let y=Math.floor(cy-ry);y<=cy+ry;++y) {
            const dx=(x-cx)/rx,dy=(y-cy)/ry;
            const q=dx*dx+dy*dy;
            if(q>1)continue;
            const k=4*(((y+N)%N)*N+(x+N)%N);
            const f=125*(1-smooth(.76,1,q));
            bytes[k+2]=128+Math.round(dx*f);
            bytes[k+3]=128+Math.round(dy*f);
        }
    }
    const tile=new T.DataTexture(bytes,N,N,T.RGBAFormat);
    tile.name='District paint finish';
    tile.wrapS=tile.wrapT=T.RepeatWrapping;
    tile.minFilter=T.LinearMipmapLinearFilter;
    tile.magFilter=T.LinearFilter;
    tile.generateMipmaps=true;
    tile.needsUpdate=true;
    return tile;
}

const coordinates=`
    varying vec3 vCoatPos, vCoatNormal, vCoatType;
`;
const classify=`
    vCoatPos=position;
    vCoatNormal=normal;
    float yellow=smoothstep(.085,.412,color.r-color.b)*smoothstep(.034,.191,color.g-color.b);
    float rubber=1.-smoothstep(.033,.133,max(color.r,color.g));
    float exterior=max(max(smoothstep(1.466,1.669,abs(position.x)),
        smoothstep(7.426,7.724,abs(position.z))),smoothstep(3.77,3.951,position.y));
    vCoatType=vec3(yellow,rubber,mix(1.,exterior,uShell));
    #ifdef USE_INSTANCING
        // The wet film travels with each roller as it spins on its axle.
        // The guard plates shed most direct rain from these rubber parts.
        vCoatPos+=instanceMatrix[3].xyz;
        vCoatType.z*=mix(.36,1.,smoothstep(.744,.854,vCoatPos.y));
    #endif
`;
const readSurface=`
    vec3 dominant=abs(vCoatNormal);
    vec2 finishUV=dominant.z>dominant.x&&dominant.z>dominant.y ?
        vCoatPos.xy : dominant.x>dominant.y?vCoatPos.zy:vCoatPos.xz;
    vec4 detail=texture2D(uCoat,finishUV*1.93);
    vec2 slope=2.*(detail.ba-vec2(.50196));
    float film=uWet*vCoatType.z;
`;
const wipe=`
    if(uWet>.001 && dominant.z>.8) {
        vec2 p=vec2(vCoatPos.x*sign(vCoatPos.z),paneY(vCoatPos.y));
        vec2 smudge=track(p,uPhase);
        slope*=smudge.x;
        diffuseColor.a+=smudge.y*film*.42;
    }
`;
const enamel=`
    float yellow=vCoatType.x, rubber=vCoatType.y;
    vec2 baseTint=texture2D(uCoat,finishUV*.389).rg;
    float variation=dot(baseTint-.5,vec2(1.61,.25))+.37*(detail.r-.5);
    diffuseColor.rgb*=1.+yellow*variation*vec3(.099,.216,.443);
    diffuseColor.rgb*=1.+rubber*.103*variation;
    roughnessFactor=mix(roughnessFactor,.489+.064*variation,yellow);
    roughnessFactor=mix(roughnessFactor,.723+.061*variation,rubber);
    roughnessFactor=mix(roughnessFactor,.183+.114*rubber+.083*detail.g,film);
    diffuseColor.rgb*=1.-film*(.071+rubber*.19-.049*(detail.g-.5));
`;
const droplets=`
    if(uWet>.001) {
        vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);
        vec2 a=dFdx(finishUV),b=dFdy(finishUV);
        vec3 U=cross(Y,normal)*a.x+cross(normal,X)*b.x;
        vec3 V=cross(Y,normal)*a.y+cross(normal,X)*b.y;
        float size=inversesqrt(max(max(dot(U,U),dot(V,V)),1.e-15));
        normal=normalize(normal+.54*film*(U*slope.x+V*slope.y)*size);
    }
`;
const sheen=`
    vec3 ray=normalize(vViewPosition);
    vec3 shine=inverseTransformDirection(reflect(-ray,normal),viewMatrix);
    float grazing=pow(clamp(1.-abs(dot(normal,ray)),0.,1.),2.);
    float sky=smoothstep(-.18,.43,shine.y);
    float spark=max(0.,slope.y-.32*slope.x);
`;
const glaze=`
    vec3 setting=mix(vec3(.26,.219,.24),vec3(.69,.84,1.),sky);
    outgoingLight+=setting*vCoatType.z*(.009+.042*grazing)*yellow;
    // A longer path through yellow enamel filters the cool sky at grazing
    // angles. Keep broadside whites, wet reflections and chrome neutral.
    float hue=diffuseColor.g/max(.001,diffuseColor.r);
    float pigment=yellow*vCoatType.z*smoothstep(.355,.619,hue)*(1.-.86*film);
    float coated=pigment*(1.-smoothstep(.117,.368,outgoingLight.b));
    float lightness=smoothstep(.21,1.14,outgoingLight.r);
    float edgeColor=smoothstep(.19,.716,grazing);
    outgoingLight*=1.+coated*vec3(-.013,
        (.057+.024*lightness)*(1.-.237*edgeColor),
        -(.089+.281*lightness)*edgeColor);
    outgoingLight+=film*(setting*(.031+.165*grazing)+spark*spark*.22);
`;
const skyReturn=`
    // Warm reflected road light reaches the bottom of the cab in shade.
    // A broad, cooler strip of sky rolls around the top of the side panels.
    float paintY=vCoatPos.y;
    float backFace=smoothstep(.58,.96,abs(vCoatNormal.z));
    float flank=smoothstep(.67,.98,abs(vCoatNormal.x));
    float shortPath=1.-smoothstep(.29,.986,outgoingLight.r);
    float visibility=smoothstep(.045,.42,outgoingLight.r);
    float finishMask=pigment*visibility*uBounce;
    float highCoat=smoothstep(2.36,4.12,paintY);
    float lowCoat=1.-smoothstep(.88,2.69,paintY);
    float lip=pow(smoothstep(3.14,3.98,paintY),3.);
    float cowl=pow(1.-smoothstep(1.56,2.28,paintY),2.)*smoothstep(1.2,1.63,paintY);
    vec3 warm=vec3(.19,.073,.003)*shortPath*(.65+.4*backFace+.26*lowCoat);
    vec3 band=vec3(.094,.086,.091)*lip+vec3(.068,.051,.013)*cowl;
    vec3 diffuseSky=vec3(.024,.048,.081)*highCoat*(.43+.49*grazing);
    vec3 softRim=(band+diffuseSky)*(.5+.64*flank);
    outgoingLight*=1.+finishMask*vec3(.034,-.046,-.14)*lowCoat;
    outgoingLight+=finishMask*(warm+softRim);
`;

// Molded sidewall rings and a small paint witness. Expose the mark over
// an arc proportional to angular speed to suppress wheel strobing. At rest,
// the same expression reduces to a crisp pair of short orange strokes.
const rollerVertex=`
    vRoller=position;
    float height=(mat3(instanceMatrix)*position).y;
    float pinch=smoothstep(.079,.11,height);
    transformed.x+=.0014*pinch*sign(position.x);
`;
const rollerHeader=`
    uniform float uArc;
    varying vec3 vRoller;
    float sweep(float angle,float radius,float exposure) {
        float d=abs(angle);
        return clamp((min(d+radius,exposure)-max(d-radius,-exposure))/(2.*exposure),0.,1.);
    }
`;
const rollerSurface=`
    float r=length(vRoller.yz);
    float softness=max(.00021,.69*length(fwidth(vRoller.yz)));
    float rim=smoothstep(.038,.052,vRoller.x);
    float groove=1.-smoothstep(.0003,.0013+softness,abs(r-.0723));
    float bead=1.-smoothstep(.0003,.0016+softness,abs(r-.0756));
    float shoulder=1.-smoothstep(.0004,.0017+softness,abs(r-.1004));
    float angle=atan(vRoller.z,1.e-8-vRoller.y);
    float blur=softness/.087;
    float arc=max(.002,uArc*.5+blur);
    float ribs=cos(32.*angle+83.*r)*(1.-smoothstep(.012,.112,arc));
    float pressure=.83+.17*smoothstep(.058,.086,r);
    float ridges=.22*bead-.46*groove-.38*shoulder+.089*ribs*smoothstep(.1,.109,r);
    diffuseColor.rgb*=mix(1.,pressure+ridges*min(1.,.0028/softness),rim);
    float large=1.-smoothstep(.011,.012+softness,abs(r-.086));
    float small=1.-smoothstep(.003,.004+softness,abs(r-.094));
    float ink=large*sweep(angle,.071,arc);
    float dotInk=small*sweep(angle+.134,.029,arc);
    float load=min(1.,.018/softness)*rim;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.288,.031),load*ink);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.694,.203),load*dotInk);
`;

// The roof carries a warm inspection strip at every third crosshead.
// Project toward the nearest strip in truck space. Only the interior of
// the carrier and the steel tunnel receive light from below the covers.
const tunnelHeader=`
    varying vec4 vShaft;
    varying vec3 vShaftN;
`;
const tunnelVertex=`
    #ifdef USE_INSTANCING
        float interior=1.-smoothstep(.205,.252,position.x);
        vShaft=vec4((instanceMatrix*vec4(position,1.)).xyz,interior);
        vShaftN=mat3(instanceMatrix)*normal;
    #else
        vShaft=vec4(position,1.);
        vShaftN=normal;
    #endif
    vCoatType.z*=1.-vShaft.w;
`;
const tunnelLight=`
    float strip=clamp(floor((vShaft.z+7.273)/1.62643+.5),0.,9.);
    float zLamp=strip*1.62643-7.273;
    float uLamp=clamp((zLamp+7.)/14.,0.,1.);
    float xLamp=3.05*smoothstep(0.,1.,uLamp)-1.525;
    float yLamp=.997+.102*(1.-smoothstep(5.7,8.1,abs(zLamp-.046)));
    vec3 sideways=normalize(vec3(1.,0.,-1.30714*uLamp*(1.-uLamp)));
    vec3 beam=vec3(xLamp,yLamp,zLamp)-vShaft.xyz;
    beam-=sideways*clamp(dot(beam,sideways),-.061,.061);
    float d2=dot(beam,beam);
    float cosine=max(0.,dot(normalize(vShaftN),beam)*inversesqrt(max(1.e-5,d2)));
    float spread=exp2(-beam.z*beam.z*6.43);
    float direct=(.17+.83*cosine)*(.16+.84*smoothstep(-.05,.062,beam.y))
        *spread/(1.+d2*26.);
    float bounce=.094*spread*(.596+.404*smoothstep(-.057,.11,beam.y));
    float roof=smoothstep(-.016,.044,-beam.y);
    vec3 ambient=outgoingLight*mix(vec3(.348,.374,.466),vec3(.177,.211,.247),roof);
    vec3 glow=(diffuseColor.rgb*vec3(1.67,1.29,.748)+vec3(.145,.081,.043))*direct;
    glow+=(diffuseColor.rgb+vec3(.184,.109,.083))*bounce*vec3(1.,.694,.39);
    glow+=vec3(.204,.113,.073)*direct*pow(cosine,8.);
    outgoingLight=mix(outgoingLight,ambient+glow,vShaft.w);
`;

export function truckCoat(root,glass) {
    const uCoat={value:coatTile()},uWet={value:0},uPhase={value:0},uArc={value:0};
    const frame=paneFrame();
    const uBounce={value:1};
    const seen=new Set();
    root.traverse(obj=>{
        if(!obj.isMesh)return;
        const mat=obj.material;
        const glazing=mat===glass;
        if(!mat.isMeshStandardMaterial || !mat.vertexColors || seen.has(mat))return;
        if(obj.userData.operator || mat.userData.operator)return;
        seen.add(mat);
        const shell=obj.name==='Safety yellow body and controls';
        const roller=mat.userData.capstan;
        const throat=mat.userData.throat;
        mat.customProgramCacheKey=()=>glazing?'471 glass':shell?'471 body':roller?'471 capstan':throat?'471 throat':'471 enamel';
        mat.onBeforeCompile=shader=>{
            Object.assign(shader.uniforms,{uWet,uCoat,uPhase,uArc,uShell:{value:shell?1:0}});
            if(shell)shader.uniforms.uBounce=uBounce;
            if(glazing)Object.assign(shader.uniforms,frame.uniforms);
            const cap=glazing?paneHeader:roller?'varying vec3 vRoller;\n':throat?tunnelHeader:'';
            shader.vertexShader='uniform float uShell;\n'+coordinates+cap+shader.vertexShader.replace(
                '#include <begin_vertex>','#include <begin_vertex>\n'+classify+(glazing?panePosition:roller?rollerVertex:throat?tunnelVertex:'')
            );
            const header=(shell?'uniform float uBounce; ':'')+'uniform float uWet; uniform sampler2D uCoat;\n'+coordinates;
            const extra=glazing?'uniform float uPhase;\n'+wipeTrack+paneHeader+paneGlints:roller?rollerHeader:throat?tunnelHeader:'';
            shader.fragmentShader=header+extra+shader.fragmentShader
                .replace('#include <roughnessmap_fragment>',
                    '#include <roughnessmap_fragment>\n'+readSurface+(glazing?wipe:enamel)+(roller?rollerSurface:''))
                .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+droplets)
                .replace('#include <opaque_fragment>',sheen+(glazing?windowGloss:glaze)+(shell?skyReturn:'')
                    +(throat?tunnelLight:'')+'\n#include <opaque_fragment>');
        };
    });
    return (state,phase,stride)=>{
        uWet.value=state.wet??(state.weather==='rain'?1:0);
        uPhase.value=phase;
        uBounce.value=1.24*(1.-(state.lamps||0));
        uArc.value=Math.min(.815,Math.abs(state.speed||0)*stride*.021);
        frame.update(state);
    };
}
