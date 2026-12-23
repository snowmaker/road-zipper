// A small convex view of the lane that has just passed the driver's
// window. Project the road and the real traffic into the glass's angular
// field. This keeps the mirror live without a second render of the world.
import * as T from 'three';
import {roundRect} from './truck-forge.js';
import {roadPoint,roadStride,smooth} from './road.js';
import {models} from './vehicles.js';
import {tollLaneX,roadEdge} from './bridge/pavement.js';

const width=176,height=344;
const glassW=.179,glassH=.354;
const palettes={
    sunny:['#67afdb','#ffdfae','#80948a','#4e4c55','#c54f36'],
    golden:['#c8798a','#ffc06a','#8a6167','#513e4b','#a43d31'],
    rain:['#455771','#a5b4c5','#566a74','#363947','#8c4743'],
    fog:['#849caf','#dcd4cf','#95a2ad','#55565f','#a45b47']
};

function surface() {
    const outline=roundRect(0,0,glassW,glassH,.024,5);
    const geo=new T.ShapeGeometry(new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y))));
    const {position:p,uv}=geo.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/glassW,.5+p.getY(i)/glassH);
    return geo;
}

function reflection(ctx) {
    const local=new T.Matrix4(),eye=new T.Vector3(),v=new T.Vector3();
    const colours=new WeakMap(),visible=[];
    const fog=(x,a)=>'rgba(183,199,211,'+(x*a)+')';
    const fill=(x,y,w,h,colour)=>{
        ctx.fillStyle=colour;
        ctx.fillRect(x,y,w,h);
    };
    function path(points,colour,stroke=0) {
        ctx.beginPath();
        ctx.moveTo(points[0][0],points[0][1]);
        for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
        if(stroke) {
            ctx.lineWidth=stroke;
            ctx.strokeStyle=colour;
            ctx.stroke();
        } else {
            ctx.closePath();
            ctx.fillStyle=colour;
            ctx.fill();
        }
    }
    ctx.lineJoin=ctx.lineCap='round';
    let axis,level,wet;
    // Equiangular compression near the rim of the convex glass.
    function project(s,x,y) {
        roadPoint(s,x,y,v).applyMatrix4(local).sub(eye);
        const z=Math.max(.28,v.z);
        return [axis+212*Math.atan2(v.x,z),
            level-291*Math.atan2(v.y,Math.hypot(z,v.x*.44))];
    }
    // Reflect a lamp below the road plane. A soft streak and several
    // short glints suggest the ripples in the wet deck.
    function reflectionStreak([x,y],radius,color,power) {
        if(power<.001||x< -radius||x>width+radius||y>height+4*radius)return;
        const alpha=ctx.globalAlpha;
        const r=Math.min(14,Math.max(.84,radius));
        ctx.globalAlpha=alpha*power*wet*.22;
        path([[x,y-2.36*r],[x,y+2.9*r]],color,r*2.27);
        for(let j=-2;j<=2;j++) {
            const spread=1.08-.113*j*j;
            const v=y+r*j*.91;
            ctx.globalAlpha=alpha*power*wet*spread*.51;
            path([[x-spread*r,v],[x+r*spread*.71,v+r*.096]],color,r*.66);
        }
        ctx.globalAlpha=alpha;
    }
    function background(q,colours,origin,distortion) {
        const [high,sky,hill,road,red]=colours;
        const gradient=ctx.createLinearGradient(0,0,0,level);
        gradient.addColorStop(0,high);
        gradient.addColorStop(1,sky);
        fill(0,0,width,height,gradient);
        path([[0,level-6],[31,level-16],[67,level-12],[93,level-21],
            [117,level-11],[width,level-7],[width,level+12],[0,level+12]],hill);
        fill(0,level,width,height,road);
        if(wet>.005) {
            const film=ctx.createLinearGradient(0,level,0,height);
            film.addColorStop(0,'rgba(189,213,229,'+.36*wet+')');
            film.addColorStop(.33,'rgba(143,171,196,'+.19*wet+')');
            film.addColorStop(1,'rgba(109,147,174,'+.07*wet+')');
            fill(0,level,width,height,film);
        }
        for(const s of [-640,640]) {
            const depth=(origin-s)*distortion;
            if(depth<4||depth>930)continue;
            const wide=project(s,1.25,0)[0]-project(s,-1.25,0)[0];
            for(const x of [-13.6,13.6])path([project(s,x,0),project(s,x,166)],red,wide*1.6);
            for(const y of [34,57,81,112,141,164])path([project(s,-13.6,y),project(s,13.6,y)],red,wide);
        }
        // Match the twelve-metre lane paint, the shoulder, and the orange
        // lamp posts. The booths spread the lanes as on the real approach.
        for(let s=12*Math.floor(origin/12);s>origin-114;s-=12) {
            const thick=Math.max(.65,29/Math.max(2,origin-s));
            for(const x of [-3.05,-6.1]) {
                const lane=tollLaneX(s,x,q.flipped);
                path([project(s+1.56,lane,0),project(s-1.56,lane,0)],'#ddd1c2',thick);
            }
        }
        const edge=[],rail=[],top=[];
        for(const distance of [5,10,14,19,25,32,43,58,82,116,164,218]) {
            const s=origin-distance/distortion,x=-roadEdge(s);
            edge.push(project(s,x+.42,0));
            rail.push(project(s,x,.13));
            top.push(project(s,x,1.42));
        }
        path(edge,'#dcc2a6',1.45);
        path([...rail,...top.reverse()],red);
        path(top,'#ff9673',1.34);
        const spacing=30.47619;
        for(let i=Math.floor(origin/spacing-.5);i*spacing>origin-205;i--) {
            const s=(i+.5)*spacing;
            if(Math.abs(s+1510)<90)continue;
            const x=-roadEdge(s);
            const stroke=Math.max(.7,45/Math.max(2,origin-s));
            if(wet>.005)reflectionStreak(project(s,x+1.7,-8.1),stroke*4.81,'#ffd79e',.77*q.lamps);
            path([project(s,x,.89),project(s,x,7.6),project(s,x+.28,8.1),
                project(s,x+1.84,8.1)],red,stroke);
            path([project(s,x+1.46,8.1),project(s,x+1.94,8.1)],q.lamps>.35?'#ffe6b8':'#574142',stroke*1.63);
        }
    }
    function vehicle({car:shell,s,d},q,mist) {
        const m=models[shell.type]||models[0];
        const x=tollLaneX(s,shell.x,q.flipped)+.082*Math.sin(q.time*.84+shell.offset);
        const p=(u,y,z)=>project(s-z,x+m.w*u,y);
        const front=m.half,back=-m.half;
        const [left]=p(-1,0,back),[right]=p(1,0,front);
        if(left>width+6||right<-6)return;
        if(!colours.has(shell.color))colours.set(shell.color,shell.color.getStyle());
        const body=colours.get(shell.color);
        const air=smooth(7,88,d);
        ctx.globalAlpha=(1-.42*air)*(1-mist*smooth(4,53,d)*.91);
        const tire='#222432',window='#374356';
        const belt=m.belt,roof=m.roof;
        const cut=back+m.c+(.15+shell.type*.04);
        const seam=p(.99,belt,back);
        if(wet>.005)for(const sign of [-1,1])
            reflectionStreak(p(.76*sign,.13-belt,back),59/d,'#ff6145',.46+.53*q.lamps);
        path([p(-1.16,.04,back),p(-1.16,.04,front),p(1.09,.04,front),p(1.09,.04,back)],'#242436');
        path([p(.87,.13,back),p(.89,.13,front),p(1,belt,front),seam],body);
        path([p(1,belt,back),p(.73,roof,cut),p(.73,roof,front-.56),
            p(.96,belt,front-.14)],window);
        path([seam,p(.73,roof,cut),p(.73,roof,front-.56)],body,Math.max(.9,12/d));
        path([p(.83,.16,back),p(.83,.16,front),p(1,belt,front),
            p(.73,roof,front-.56),p(.73,roof,cut),seam],'rgba(21,28,47,.42)');
        path([p(-1,.21,back),p(-1,belt,back),p(-.73,roof,cut),p(.73,roof,cut),
            seam,p(1,.21,back)],body);
        path([p(-.84,belt+.062,back),p(-.68,roof-.085,cut),p(.68,roof-.085,cut),
            p(.84,belt+.062,back)],window);
        path([p(-.6,roof-.096,cut),p(.54,roof-.096,cut)],'#91a7b4',Math.max(.72,9/d));
        const strip=(a,b,y,colour,w)=>path([p(a,y,back),p(b,y,back)],colour,Math.max(.61,w/d));
        strip(-.94,.94,.29,tire,22);
        strip(-.24,.24,.51,'#fff4c9',23);
        for(const sign of [-1,1]) {
            strip(.7*sign,.85*sign,.173,tire,34);
            strip(.63*sign,.92*sign,belt-.144,'#7a2430',38);
            strip(.67*sign,.89*sign,belt-.12,q.lamps>.3?'#ff634a':'#e94934',24);
        }
        ctx.globalAlpha=1;
    }
    // Use the same angular compression for the visible shoulder of 471.
    // The hatch, long top rail and seal take their shape from the actual
    // side panel, severely foreshortened at this angle.
    function shoulder() {
        if(axis>width+2)return;
        const p=(z,y,side=1.765)=>{
            const d=Math.max(.1,z-eye.z),x=-eye.x-side;
            return [axis+212*Math.atan2(x,d),level-291*Math.atan2(y-eye.y,Math.hypot(d,x*.44))];
        };
        const rail=y=>[-6.115,-5,-3.4,-2,0,2.4,6.115].map(z=>p(z,y));
        const top=rail(3.94),sill=rail(1.47);
        path([p(-7.32,1.47),...top,p(7.72,1.47),...sill.reverse()],wet>.41?'#d3a03d':'#efb53f');
        path([p(-7.31,1.45),p(-6.1,3.94)],'#ffedaf',3.8);
        path(top,'#fff0a8',2.4);
        for(const z of [-5.82,-4.395,-2.97,-1.545])
            path([p(z,3.87),p(z,1.49)],'#b07a32',1.17);
        path([p(-4.97,3.62),p(-5.695,3.3),p(-5.695,2.79),p(-4.97,2.41),
            p(-4.4,2.81),p(-4.4,3.21)],'#af4834');
        path([p(-5.112,3.392),p(-5.17,2.71)],'#f9e6bd',2.5);
        path([...sill,p(-7.32,1.47),p(-6.6,1.25),p(-4.75,1.25),p(-1.39,1.13),
            p(-.93,.52),p(4.37,.52),p(5.12,1.38),p(7.71,1.39)],'#6e4d35');
        path(sill,'#ce8e32',3.65);
        for(const z of [-5.5,-4.33,-3.13,-2.09,-1.2])
            path([p(z,1.27),p(z,1.04)],'#c99132',1.8);
    }
    return function draw(q,dt,cars,parent,glass,hit) {
        parent.updateWorldMatrix(true,false);
        local.copy(parent.matrixWorld).invert();
        eye.setFromMatrixPosition(glass.matrix);
        axis=138+198*hit;
        level=114;
        wet=q.wet??(q.weather==='rain'?1:0);
        ctx.globalAlpha=1;
        const station=q.s??0;
        const distortion=roadStride(station);
        const origin=station-eye.z/distortion;
        const weather=q.weather||'sunny';
        const mist=weather==='fog'?.9:weather==='rain'?.48:.08;
        background(q,palettes[weather]||palettes.sunny,origin,distortion);
        visible.length=0;
        if(cars)for(const car of cars) {
            if(car.j>2)continue;
            // Traffic advances later in the frame. Predict this tick so
            // a bumper leaving the window enters the glass in sync.
            const s=car.s+dt*car.v*car.dir;
            const d=(origin-s)*distortion;
            if(d>-.73&&d<116)visible.push({car,s,d:Math.max(1.44,d)});
        }
        visible.sort((a,b)=>b.d-a.d);
        for(const item of visible)vehicle(item,q,mist);
        fill(0,0,width,height,fog(mist,weather==='fog'?.73:weather==='rain'?.51:.24));
        shoulder();
        if(weather==='fog')fill(0,0,width,height,fog(mist,.28));
        path([[0,0],[width*.84,0],[0,height*.57]],'rgba(242,246,255,.13)');
        fill(0,0,width,height,'rgba(135,188,210,.12)');
    };
}

export function convexMirror(parent,fixture) {
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const draw=reflection(canvas.getContext('2d'));
    const map=new T.CanvasTexture(canvas);
    map.name='Convex view of the outer three lanes';
    map.colorSpace=T.SRGBColorSpace;
    map.generateMipmaps=false;
    map.minFilter=T.LinearFilter;
    const material=new T.MeshBasicMaterial({map});
    const glass=new T.Mesh(surface(),material);
    glass.name='Driver side convex mirror';
    glass.matrixAutoUpdate=false;
    glass.visible=false;
    parent.add(glass);
    const layer=fixture.matrix.clone().multiply(new T.Matrix4().makeRotationY(Math.PI).setPosition(0,0,-.076));
    return function update(state,dt,cars,placement,hit) {
        glass.visible=state.cam==='cab';
        if(!glass.visible)return;
        glass.matrix.multiplyMatrices(placement,layer);
        glass.matrixWorldNeedsUpdate=true;
        draw(state,dt,cars,parent,glass,hit);
        map.needsUpdate=true;
    };
}
