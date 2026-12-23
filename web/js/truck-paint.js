// Paint stencils for the District machine. Coordinates within a single
// shared decal atlas. All artwork is drawn here, including the bridge.
import * as T from 'three';
const W=2048, H=1024;
const coords = {
    seal: [8,8,768,768],
    fleet: [800,8,384,205],
    stripes: [800,230,1216,190],
    flag: [1200,8,300,160],
    plate: [1520,8,360,188],
    cab: [800,438,380,166],
    logo: [1198,438,550,168],
    controls: [800,625,1216,384],
};
export const decals=Object.fromEntries(Object.entries(coords).map(([id,p])=>[id,p.map((n,i)=>n/(i%2?H:W))]));
export function paintAtlas() {
    const atlas = document.createElement('canvas');
    atlas.width=W; atlas.height=H;
    const ctx = atlas.getContext('2d');
    const path = (points,fill,stroke,width=1)=>{
        ctx.beginPath();
        for (const p of points) ctx.lineTo(...p);
        if (fill) { ctx.fillStyle=fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
    };
    const circle=(x,y,r,c)=>{
        ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    };
    const rect=(x,y,w,h,c)=>{
        ctx.fillStyle=c; ctx.fillRect(x,y,w,h);
    };
    function panel(id,func) {
        const [x,y,w,h]=coords[id];
        ctx.save(); ctx.translate(x,y); ctx.beginPath(); ctx.rect(0,0,w,h); ctx.clip();
        ctx.textAlign='center'; ctx.textBaseline='middle';
        func(w,h); ctx.restore();
    }
    panel('seal',()=>{
        ctx.translate(384,384);
        const red='#b43c32', white='#fff3db', deep='#7e282a';
        circle(0,0,383,white); circle(0,0,375,red);
        circle(0,0,290,deep); circle(0,0,282,white);
        ctx.save();
        ctx.beginPath(); ctx.arc(0,0,270,0,Math.PI*2); ctx.clip();
        const sky=ctx.createLinearGradient(0,-248,0,249);
        sky.addColorStop(0,'#8cbdd4'); sky.addColorStop(.69,'#fff3d3'); sky.addColorStop(.7,'#77acb5'); sky.addColorStop(1,'#d7ede4');
        rect(-270,-270,540,540,sky);
        path([[-270,18],[-180,46],[-145,35],[-40,101],[98,102],[187,71],[270,54],[270,140],[-270,122]],'#83a3a3');
        path([[-280,48],[279,155],[279,171],[-280,88]],deep);
        for (const [x,y,s] of [[160,0,.43],[-30,-252,1]]) {
            ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
            for (const dx of [-41,41]) {
                rect(dx-14,0,28,402,red);
                rect(dx-14,0,6,402,'#e26948');
                rect(dx+8,0,6,402,deep);
            }
            for (let i=0; i<5; i++) {
                rect(-36,i*75+17,72,22,red); rect(-36,i*75+31,72,8,deep);
            }
            ctx.restore();
        }
        for (const [offset,width] of [[0,7],[79,3]]) {
            const points=[];
            for (let x=-298; x<280; x++) {
                const mid=x+70-offset, y=mid>0 ? -210 + 300*(1-((mid-165)/165)**2) : -203 - mid*1.1;
                if (mid>228) continue;
                points.push([x,y]);
                if (x%22===0) rect(x,y,2.5,101+x*.19-y,red);
            }
            path(points,null,red,width);
        }
        ctx.restore();
        function arcLabel(text,start,end,size,side) {
            ctx.fillStyle=white; ctx.font='bold '+size+'px Georgia,serif';
            for(let j=0; j<text.length; j++) {
                ctx.save();
                ctx.rotate(start+(end-start)*j/(text.length-1));
                ctx.fillText(text[j],0,side*332);
                ctx.restore();
            }
        }
        arcLabel('GOLDEN GATE BRIDGE',-1.34,1.34,61,-1);
        arcLabel('HIGHWAY & TRANSPORTATION DISTRICT',1.23,-1.23,34,1);
        for (const dx of [-331,331]) {
            circle(dx,20,20,white); circle(dx,20,10,'#db8135');
        }
    });
    const ink='#202431';
    panel('fleet',(w,h)=>{
        ctx.fillStyle=ink; ctx.font='1000 250px Arial,sans-serif';
        ctx.translate(w/2,h*.59); ctx.transform(.84,0,-.095,1,0,0);
        ctx.fillText('471',0,0);
    });
    function zipMark() {
        const white='#fffbdd';
        ctx.lineJoin='round';
        path([[-203,-44],[-98,-44],[-62,-41],[-45,-35],[42,31],[67,39],[92,42],[195,42]],null,white,12);
        for (const j of [-188,-161,-134,122,149,176]) rect(j,j<0?-51:35,4,14,'#f0bc37');
        ctx.fillStyle=ink; ctx.font='1000 50px Arial,sans-serif';
        ctx.transform(1,0,-.14,1,0,0); ctx.fillText('ROAD   ZIPPER',0,4,405);
        ctx.font='bold 18px Arial,sans-serif'; ctx.fillText('BY LINDSAY',145,66);
    }
    panel('stripes',(w,h)=>{
        ctx.translate(w/2-45,h*.44);
        for(const sign of [-1,1]) for(let j=0; j<(sign>0?6:3); ++j) {
            const x=sign*(j*67+247);
            path([[x,-58],[x+sign*48,0],[x,58],[x+sign*28,58],[x+sign*76,0],[x+sign*28,-58]],'#e7dcb4');
        }
        zipMark();
    });
    panel('logo',(w,h)=>{ctx.translate(w*.5,h*.42); zipMark();});
    panel('flag',(w,h)=>{
        rect(0,0,w,h,'#fff7e8');
        for (let j=0; j<13; j+=2) rect(0,j*h/13,w,h/13,'#bf3b31');
        rect(0,0,w*.42,h*7/13,'#344569');
        for (let j=0; j<9; ++j) for (let i=0; i<6-j%2; ++i)
            circle(11+i*20+(j%2)*10,6+j*9,2.9,'#fff7e8');
    });
    panel('plate',(w,h)=>{
        rect(0,0,w,h,'#fbf3d8');
        ctx.fillStyle='#bc4034'; ctx.font='italic bold 37px serif';
        ctx.fillText('California',w*.5,h*.19);
        ctx.fillStyle='#2f3955'; ctx.font='bold 89px monospace';
        ctx.fillText('GGB471',w*.5,h*.62,w*.766);
    });
    panel('cab',(w,h)=>{
        rect(0,0,w,h,'#f3bb30');
        ctx.fillStyle=ink; ctx.font='1000 115px Arial,sans-serif';
        ctx.fillText('ZIP',w*.5,h*.56);
    });
    panel('controls',(w,h)=>{
        const labels=[
            ['FAN','RADIO','HEATER','WINDOW','WIPERS','LIGHTS'],
            ['ENGINE','BRAKE','LIFT','REAR CAB','FLASHERS','STOP']
        ];
        ctx.fillStyle='#f5f1d1';ctx.font='bold 23px Arial,sans-serif';
        for(let row=0;row<2;row++)for(let k=0;k<6;k++) {
            const x=w*(.5+(k-2.5)*.161/1.012),y=h*(.5-(.124-row*.169+.083)/.507);
            ctx.fillText(labels[row][k],x,y,w*.124);
        }
        ctx.font='bold 19px Arial,sans-serif';ctx.fillStyle='#bed5ce';
        ctx.fillText('GOLDEN GATE BRIDGE   •   BARRIER TRANSFER   •   CAB CONTROLS',w*.5,h*.892);
        for(let i=0;i<4;i++) {
            const u=i<2?15:w-15, v=(i%2===0)?15:h-15;
            circle(u,v,8,'#8b8f95');
            path([[u-4,v-4],[u+4,v+4]],null,'#292c33',3);
        }
    });
    const map=new T.CanvasTexture(atlas);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return map;
}
