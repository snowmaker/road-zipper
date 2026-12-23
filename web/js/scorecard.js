import {BLOCKS} from './road.js';
import {score,CLEAN_LIMIT} from './drive.js';
import {clock,format} from './instruments.js';
import {skyOptions,icon} from './icons.js';
import {worstBlock} from './inspection.js';
import {summary} from './challenges.js';
import {drivers,operator,cabTile} from './drivers.js';
import {weatherName} from './conditions.js';

const ink='#102338',cream='#fff9e9',sun='#ffca32',blue='#67d6ff',muted='#b8cddd',amber='#ff9754';
let atlas;
// The art stays out of the first load and off the live render path.
async function pictures(){
  if(!atlas){
    atlas=new Image();
    atlas.src=new URL('../assets/shift.webp',import.meta.url).href;
  }
  const logo=document.querySelector('#load img');
  const faces=document.getElementById('driver-faces');
  await Promise.all([atlas.decode(),logo.decode(),faces.decode(),document.fonts.load('italic 900 148px Barlow'),
    document.fonts.load('750 40px Outfit')]);
  return [atlas,logo,faces];
}

function trace(ctx,q,x,y,width,height){
  // One point per real landing, in metres. Scale the blue tolerance band
  // with the largest excursion so a long, clean run still shows detail.
  const peak=Math.abs(q.deposits[worstBlock(q)]||0);
  const scale=height*.46/Math.max(.22,peak);
  const band=CLEAN_LIMIT*scale,mid=y+height/2;
  ctx.save();
  ctx.fillStyle='#1b3b55';
  ctx.fillRect(x,mid-band,width,2*band);
  ctx.strokeStyle='#47708b';ctx.lineWidth=2;
  ctx.setLineDash([7,6]);ctx.beginPath();ctx.moveTo(x,mid);ctx.lineTo(x+width,mid);ctx.stroke();
  ctx.setLineDash([]);
  const path=new Path2D();
  for(let i=0;i<q.placed;i++){
    const px=x+width*i/Math.max(1,q.placed-1);
    const py=mid-q.deposits[i]*scale;
    path.lineTo(px,py);
    if(q.placed===1)path.lineTo(x+width,py);
  }
  ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=4.5;ctx.strokeStyle=blue;
  ctx.stroke(path);
  ctx.beginPath();
  ctx.rect(x-3,y-3,width+6,height/2-band+3);
  ctx.rect(x-3,mid+band,width+6,height/2-band+3);
  ctx.clip();ctx.strokeStyle='#ffac57';ctx.stroke(path);
  ctx.restore();
  // Echo the dispatch flags from Inspect wall at each recorded block.
  for(const [,i,award] of q.dispatchLog||[]){
    const px=x+width*i/Math.max(1,q.placed-1);
    ctx.fillStyle=award?'#77e3c1':amber;
    ctx.beginPath();ctx.moveTo(px-6,y);ctx.lineTo(px+6,y);
    ctx.lineTo(px+6,y+6);ctx.lineTo(px,y+13);ctx.lineTo(px-6,y+6);
    ctx.closePath();ctx.fill();
  }
}

function lane(ctx,x,y,south){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle=south?sun:blue;
  ctx.beginPath();ctx.roundRect(-20,-20,40,40,9);ctx.fill();
  ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=4.4;
  ctx.strokeStyle=ink;ctx.beginPath();
  if(south)ctx.rotate(Math.PI);
  ctx.moveTo(0,10);ctx.lineTo(0,-10);
  ctx.moveTo(-9,-1);ctx.lineTo(0,-10);ctx.lineTo(9,-1);
  ctx.stroke();ctx.restore();
}

export async function printCard(q){
  const [stills,logo,faces]=await pictures(),canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1350;
  const c=canvas.getContext('2d',{alpha:false});
  const win=q.result==='complete',r=score(q);
  const sky=['sunny','golden','fog','rain'].indexOf(q.weather);
  const driver=operator(q.driver),seat=drivers.indexOf(driver);
  c.fillStyle=ink;c.fillRect(0,0,1080,1350);
  c.drawImage(stills,sky%2*1080,Math.floor(sky/2)*608,1080,608,0,0,1080,608);
  if(seat){
    // Each tile includes eight spare pixels around the windshield to
    // keep its edges free of color from neighboring tiles.
    const {x,y,size,columns}=cabTile,i=sky*(drivers.length-1)+seat-1,w=size-16;
    c.drawImage(stills,(i%columns)*size+8,1216+Math.floor(i/columns)*size+8,w,w,x+8,y+8,w,w);
  }
  const shade=c.createRadialGradient(80,20,10,80,20,487);
  shade.addColorStop(0,'#0c2036a0');shade.addColorStop(1,'#0c203600');
  c.fillStyle=shade;c.fillRect(0,0,620,530);
  const fade=c.createLinearGradient(0,450,0,608);
  fade.addColorStop(0,'#10233800');fade.addColorStop(1,ink);
  c.fillStyle=fade;c.fillRect(0,450,1080,159);
  const font=(size,weight=700)=>weight===900?'italic 900 '+size+'px Barlow':weight+' '+size+'px Outfit';
  function text(s,x,y,size,color=cream,weight=700,align='left',space=0){
    c.font=font(size,weight);c.fillStyle=color;c.textAlign=align;
    c.letterSpacing=space+'px';c.fillText(s,x,y);
    return c.measureText(s).width;
  }
  function rule(y){c.fillStyle='#365166';c.fillRect(64,y,952,2)}
  text('GOLDEN GATE BRIDGE',65,72,25,cream,760,'left',4.2);
  c.drawImage(logo,53,85,395,116);
  // The saved print uses the same portrait as its archived report.
  c.font=font(32,680);
  const size=faces.naturalHeight;
  c.fillStyle='#102338e8';
  c.beginPath();c.roundRect(59,481,124+c.measureText(driver.name).width,90,45);c.fill();
  c.save();c.beginPath();c.arc(104,526,38,0,Math.PI*2);c.clip();
  c.drawImage(faces,size*seat,0,size,size,66,488,76,76);c.restore();
  text(driver.name,155,537,32,cream,680);
  text(win?'SHIFT REPORT':'HINGE OVERLOAD',64,655,30,win?sun:amber,720,'left',4);
  if(r.conditions>0)text('+'+format(r.conditions)+' weather pts',755,655,27,muted,600,'right');
  const w=text(format(r.points),59,797,163,cream,900,'left',1.5);
  text('PTS',80+w,794,41,muted,750);
  const trip=summary(q);
  text(format(q.placed)+(win?'':' of '+format(BLOCKS))+' blocks moved',65,trip?842:858,35,cream,550);
  if(trip){
    const line=trip.list+(trip.total?'   /   '+trip.cleared+' of '+trip.total+' cleared':'');
    c.font=font(25,550);
    text(line,65,880,Math.min(25,25*928/c.measureText(line).width),muted,550);
  }
  const cx=901,cy=741;
  c.fillStyle=win?sun:amber;c.beginPath();c.arc(cx,cy,114,0,2*Math.PI);c.fill();
  c.strokeStyle=ink;c.lineWidth=4;c.beginPath();c.arc(cx,cy,103,0,2*Math.PI);c.stroke();
  if(win){
    text('GRADE',cx,701,22,ink,800,'center',2.6);
    text(r.grade,cx-5,807,r.grade.length>1?120:136,ink,900,'center');
  }else{
    const percent=Math.floor(100*q.placed/BLOCKS);
    text(percent+'%',cx-4,759,percent>99?82:98,ink,900,'center');
    text('MOVED',cx,800,23,ink,780,'center',1.5);
  }
  rule(899);
  text('WALL ALIGNMENT',64,951,25,muted,720,'left',2.4);
  text(Math.round(100*q.clean/Math.max(1,q.placed))+'% on line',1016,951,32,blue,700,'right');
  trace(c,q,65,970,950,108);
  rule(1096);
  const stats=[
    [64,'Time',clock(q.elapsed)], [287,'Smoothness',Math.round(r.smoothness*100)+'%'],
    [592,'Best streak',format(q.longest)], [868,'Mirrors',format(q.donations)]
  ];
  for(const [x,label,value] of stats){
    text(label,x,1153,29,muted,540);
    text(value,x,1216,57,cream,730);
  }
  rule(1254);
  for(let i=0;i<6;i++)lane(c,84+i*50,1301,i<(win?4:3));
  text(win?'4 lanes southbound':'3 lanes southbound',388,1312,30,cream,600);
  const conditions=weatherName(q);
  text(conditions||skyOptions[q.weather][1],1016,1312,30,conditions?sun:muted,600,'right');
  return canvas;
}

export function attachSave(q,button){
  const original=button.innerHTML;
  let reset;
  button.onclick=async()=>{
    if(button.disabled)return;
    button.disabled=true;
    clearTimeout(reset);
    button.innerHTML=icon('download')+'Saving…';
    try{
      const card=await printCard(q);
      const blob=await new Promise(resolve=>card.toBlob(resolve,'image/png'));
      if(!blob)throw Error('Empty card');
      const link=document.createElement('a');
      const url=URL.createObjectURL(blob);
      const {grade,points}=score(q);
      link.download='ZIPPER-'+(q.result==='complete'?grade:'shift')+'-'+points+'.png';
      link.href=url;document.body.appendChild(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      button.innerHTML=icon('check')+'Saved';
    }catch{
      atlas=null;button.innerHTML=icon('download')+'Try again';
    }finally{
      button.disabled=false;
      reset=setTimeout(()=>button.innerHTML=original,2750);
    }
  };
}
