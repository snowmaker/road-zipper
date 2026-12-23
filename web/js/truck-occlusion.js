// One shared offline visibility field. The unwrapped panels use a small
// grayscale map. Curved and moving components carry baked vertex colors.
import * as T from 'three';
import {bakes} from './truck-occlusion-data.js';

export function bakeParts(root) {
    const list=[], used=new Set();
    root.traverse(m=>{
        if(!m.isMesh || !m.material.isMeshStandardMaterial || m.material.transparent) return;
        if (m.name.includes('long shot')||used.has(m.geometry)) return;
        used.add(m.geometry);
        list.push(m);
    });
    return list;
}

export function ambient(root) {
    const parts=bakeParts(root);
    const paints=[];
    for (let j=0; j<parts.length; ++j) {
        const m=parts[j],attr=m.geometry.attributes;
        // The same Walt head now occupies either seat. Its vertex bake is
        // local to the hat, hair and headset, so both copies can share it.
        const pickup=m.name==='North cab • Walt';
        const info=pickup?bakes.find(b=>b.label==='South cab • Walt'):bakes[j];
        if(!info||(!pickup&&info.label!==m.name)||info.n!==attr.position.count)continue;
        const weights=atob(info.data), colors=attr.color.array;
        const strength=info.label==='Safety yellow body and controls'?.68:
            /cab •|grip|Expression/.test(info.label)?.395:.567;
        for(let i=0; i<weights.length; ++i) {
            const d=weights.charCodeAt(i)*strength/255;
            colors[i*3]*=1-.87*d;
            colors[i*3+1]*=1-d;
            colors[i*3+2]*=1-1.101*d;
        }
        if(!info.charts || typeof Image==='undefined') continue;
        const uv=new T.BufferAttribute(new Float32Array(2*info.n),2);
        for(let i=0; i<info.n; ++i) uv.setXY(i,.016,.98);
        const records=atob(info.charts);
        const read=o=>records.charCodeAt(o) | records.charCodeAt(o+1)<<8;
        for(let i=0; i<records.length; i+=8) {
            const id=read(i)+read(i+2)*65536;
            uv.setXY(id,read(i+4)/65535,1-read(i+6)/65535);
        }
        m.geometry.setAttribute('uv',uv);
        const finish=m.material.clone();
        m.material=finish;
        paints.push(finish);
    }
    if(paints.length) new T.TextureLoader().load(new URL('../assets/truck-contact.png',import.meta.url).href, texture=>{
        texture.anisotropy=4;
        for(const finish of paints) {
            finish.map=texture;
            finish.needsUpdate=true;
        }
    });
}
